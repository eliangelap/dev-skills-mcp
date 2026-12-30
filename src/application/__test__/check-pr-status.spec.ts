import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CheckPrStatusUseCase } from '../check-pr-status.use.case.js';
import type { IPublicGithubGateway } from '../../domain/public-github.gateway.js';
const sha = 'a'.repeat(40), mergeSha = 'b'.repeat(40);
const timestamp = () => '2026-01-01T00:00:00.000Z';
function fixture(): IPublicGithubGateway {
    return { repository: async () => ({ private: false, visibility: 'public' }),
        pullRequest: async () => ({ state: 'open', draft: false, merged: false, mergeable: null,
            head: { sha }, merge_commit_sha: mergeSha }),
        checks: async (ref) => ({ total_count: 1, check_runs: [{
            name: 'Lint', status: ref === sha ? 'completed' : 'queued',
            conclusion: ref === sha ? 'success' : null }] }),
        statuses: async () => ({ total_count: 0, statuses: [] }),
        reviews: async () => [] };
}
test('separates head and synthetic merge checks; never guarantees merge eligibility', async () => {
    const result = await new CheckPrStatusUseCase(fixture(), timestamp).execute({ owner: 'example', repo: 'project', number: 10 });
    assert.equal(result.status, 'complete');
    assert.equal(result.head?.checks[0]?.conclusion, 'success');
    assert.equal(result.merge?.checks[0]?.status, 'queued');
    assert.equal(result.mergeable, null);
    assert.ok(result.limitations.includes('Does not establish merge authorization or branch protection.'));
});
test('never contacts PR endpoint for private or unknown visibility', async () => {
    const gateway = fixture();
    gateway.repository = async () => ({ private: true, visibility: 'private' });
    gateway.pullRequest = async () => { assert.fail('private data must not be fetched'); };
    assert.equal((await new CheckPrStatusUseCase(gateway, timestamp).execute({ owner: 'example', repo: 'project', number: 10 })).status, 'unavailable');
});
test('partial checks and rate limiting cannot be treated as success', async () => {
    const gateway = fixture();
    gateway.checks = async () => { throw new Error('rate limited'); };
    const result = await new CheckPrStatusUseCase(gateway, timestamp).execute({ owner: 'example', repo: 'project', number: 10 });
    assert.equal(result.status, 'partial');
    assert.equal(result.head?.status, 'unknown');
});
