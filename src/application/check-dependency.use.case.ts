import { z } from 'zod';
import type { IPublicDependencyGateway, TPackage } from '../domain/public-dependency.gateway.js';
import { validateDependencyInput } from './dependency-input.js';

type TDependencyInput = TPackage & { installed: string; candidate?: string };
const advisorySchema = z.object({
    id: z.string().regex(/^[A-Za-z0-9._-]{1,120}$/),
    aliases: z.array(z.string().regex(/^[A-Za-z0-9._-]{1,120}$/)).default([]),
    modified: z.string().datetime({ offset: true }).optional(),
    withdrawn: z.string().optional()
});
type TAdvisory = { id: string; aliases: string[]; modified: string | null; source: string };
type TObservation = { version: string; status: 'complete' | 'unpublished' | 'unknown'; advisories: TAdvisory[]; registry: string };

function registrySource(pkg: TPackage, version: string): string {
    if (pkg.ecosystem === 'npm') return 'https://registry.npmjs.org/' + encodeURIComponent(pkg.name) + '/' + encodeURIComponent(version);
    const [group = '', artifact = ''] = pkg.name.split(':');
    return 'https://repo.maven.apache.org/maven2/' + group.replaceAll('.', '/') + '/' +
        encodeURIComponent(artifact) + '/' + encodeURIComponent(version) + '/';
}

function compare(installed: TObservation, candidate: TObservation) {
    if (installed.status !== 'complete' || candidate.status !== 'complete') return { status: 'unknown' as const };
    const before = new Set(installed.advisories.map(item => item.id));
    const after = new Set(candidate.advisories.map(item => item.id));
    return { status: 'complete' as const,
        noLongerMatched: [...before].filter(id => !after.has(id)).sort(),
        stillMatched: [...before].filter(id => after.has(id)).sort(),
        newlyMatched: [...after].filter(id => !before.has(id)).sort() };
}

export class CheckDependencyUseCase {
    constructor(private readonly gateway: IPublicDependencyGateway, private readonly now: () => string) {}

    public async execute(input: TDependencyInput) {
        const pkg = { ecosystem: input.ecosystem, name: input.name };
        validateDependencyInput(pkg, input.candidate === undefined ? [input.installed] : [input.installed, input.candidate]);
        const installed = await this.observe(pkg, input.installed);
        const candidate = input.candidate === undefined ? undefined : await this.observe(pkg, input.candidate);
        return { package: pkg, observedAt: this.now(), installed,
            ...(candidate ? { candidate, comparison: compare(installed, candidate) } : {}),
            advisorySource: 'https://osv.dev/',
            limitations: ['No matching advisory is not proof of security.',
                'Comparisons use OSV advisory IDs, not a count of unique vulnerabilities.',
                'Direct exact versions only; no transitive dependency or compatibility assessment.'] };
    }

    private async observe(pkg: TPackage, version: string): Promise<TObservation> {
        const registry = registrySource(pkg, version);
        const base = { version, registry, advisories: [] };
        try {
            if (!await this.gateway.exists(pkg, version)) return { ...base, status: 'unpublished' };
            const rows = z.array(advisorySchema).parse(await this.gateway.advisories(pkg, version));
            const advisories = new Map<string, TAdvisory>();
            for (const row of rows) {
                if (!row.withdrawn) advisories.set(row.id, { id: row.id, aliases: row.aliases,
                    modified: row.modified ?? null, source: 'https://osv.dev/vulnerability/' + encodeURIComponent(row.id) });
            }
            return { ...base, status: 'complete', advisories: [...advisories.values()].sort((a, b) => a.id.localeCompare(b.id)) };
        } catch {
            return { ...base, status: 'unknown' };
        }
    }
}
