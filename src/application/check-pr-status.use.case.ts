import { z } from 'zod';
import { InputError } from '../domain/errors.js';
import type { IPublicGithubGateway, TPublicPr } from '../domain/public-github.gateway.js';

const sha = z.string().regex(/^[a-f0-9]{40}$/i);
const prSchema = z.object({ state: z.enum(['open', 'closed']), draft: z.boolean(), merged: z.boolean(),
    mergeable: z.boolean().nullable(), head: z.object({ sha }), merge_commit_sha: sha.nullable() });
const checkSchema = z.object({ name: z.string().max(300), status: z.string(), conclusion: z.string().nullable() });
const statusSchema = z.object({ context: z.string().max(300), state: z.string() });
const reviewSchema = z.object({ state: z.string(), user: z.object({ login: z.string() }).nullable() });
type TCheck = z.infer<typeof checkSchema>;
type TLegacyStatus = z.infer<typeof statusSchema>;
type TChecks = { ref: string; status: 'complete' | 'unknown'; checks: TCheck[]; legacyStatuses: TLegacyStatus[] };

function verifyInput(input: TPublicPr) {
    if (/\s/.test(input.owner) || /\s/.test(input.repo) || !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(input.owner) ||
        !/^[A-Za-z0-9_.-]{1,100}$/.test(input.repo) || ['.', '..'].includes(input.repo) ||
        !Number.isSafeInteger(input.number) || input.number < 1) throw new InputError('Repositório ou número de PR inválido.');
}

function countReviews(rows: unknown) {
    const parsed = z.array(reviewSchema).parse(rows);
    if (parsed.length >= 100) return { status: 'unknown' as const };
    const latest = new Map<string, string>();
    for (const row of parsed) {
        if (row.user && ['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(row.state)) latest.set(row.user.login, row.state);
    }
    const values = [...latest.values()];
    return { status: 'complete' as const, approvals: values.filter(s => s === 'APPROVED').length,
        changesRequested: values.filter(s => s === 'CHANGES_REQUESTED').length };
}

const limitations = ['Does not establish merge authorization or branch protection.',
    'Does not establish whether all review threads are resolved.',
    'Head and synthetic merge ref are distinct; absent checks are not a pass.'];

export class CheckPrStatusUseCase {
    constructor(private readonly gateway: IPublicGithubGateway, private readonly now: () => string) {}

    public async execute(input: TPublicPr) {
        verifyInput(input);
        const base = { source: 'https://github.com/' + input.owner + '/' + input.repo + '/pull/' + input.number,
            observedAt: this.now(), limitations };
        try {
            const repo = z.object({ private: z.boolean(), visibility: z.string() }).parse(await this.gateway.repository(input));
            if (repo.private || repo.visibility !== 'public') return { ...base, status: 'unavailable' as const };
            const pr = prSchema.parse(await this.gateway.pullRequest(input));
            const distinctMergeRef = pr.state === 'open' && pr.merge_commit_sha && pr.merge_commit_sha !== pr.head.sha
                ? pr.merge_commit_sha : undefined;
            const [head, merge, reviews] = await Promise.all([this.checkRef(pr.head.sha, input),
                distinctMergeRef ? this.checkRef(distinctMergeRef, input) : Promise.resolve(undefined),
                this.reviewCounts(input)]);
            // Recheck refs to avoid treating a concurrent push or base update as current evidence.
            const fresh = prSchema.parse(await this.gateway.pullRequest(input));
            const unchanged = fresh.head.sha === pr.head.sha && fresh.merge_commit_sha === pr.merge_commit_sha &&
                fresh.state === pr.state && fresh.draft === pr.draft && fresh.merged === pr.merged;
            const complete = unchanged && head.status === 'complete' && (!merge || merge.status === 'complete') &&
                reviews.status === 'complete';
            return { ...base, status: complete ? 'complete' as const : 'partial' as const, unchanged,
                state: fresh.state, draft: fresh.draft, merged: fresh.merged, mergeable: unchanged ? fresh.mergeable : null,
                head, ...(merge ? { merge } : {}), reviews };
        } catch {
            return { ...base, status: 'unavailable' as const };
        }
    }

    private async checkRef(ref: string, input: TPublicPr): Promise<TChecks> {
        try {
            const [checksRaw, statusesRaw] = await Promise.all([this.gateway.checks(ref, input), this.gateway.statuses(ref, input)]);
            const checks = z.object({ total_count: z.number(), check_runs: z.array(checkSchema) }).parse(checksRaw);
            const statuses = z.object({ total_count: z.number(), statuses: z.array(statusSchema) }).parse(statusesRaw);
            const complete = checks.total_count === checks.check_runs.length && statuses.total_count === statuses.statuses.length;
            return { ref, status: complete ? 'complete' : 'unknown', checks: checks.check_runs, legacyStatuses: statuses.statuses };
        } catch {
            return { ref, status: 'unknown', checks: [], legacyStatuses: [] };
        }
    }

    private async reviewCounts(input: TPublicPr) {
        try { return countReviews(await this.gateway.reviews(input)); }
        catch { return { status: 'unknown' as const }; }
    }
}
