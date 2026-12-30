import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CheckDependencyUseCase } from '../check-dependency.use.case.js';
import type { IPublicDependencyGateway } from '../../domain/public-dependency.gateway.js';

const timestamp = () => '2026-01-01T00:00:00.000Z';
const advisory = (id: string) => ({ id, aliases: [], modified: '2025-12-01T00:00:00Z' });
test('compares exact versions and does not assume a candidate fixes everything', async () => {
    const gateway: IPublicDependencyGateway = { exists: async () => true,
        advisories: async (_, version) => version === '1.0.0' ? [advisory('GHSA-example-a'), advisory('GHSA-example-b')]
            : [advisory('GHSA-example-b'), advisory('GHSA-example-c')] };
    const actual = await new CheckDependencyUseCase(gateway, timestamp).execute({
        ecosystem: 'npm', name: 'example-package', installed: '1.0.0', candidate: '1.1.0' });
    assert.equal(actual.comparison?.status, 'complete');
    assert.deepEqual(actual.comparison?.noLongerMatched, ['GHSA-example-a']);
    assert.deepEqual(actual.comparison?.stillMatched, ['GHSA-example-b']);
    assert.deepEqual(actual.comparison?.newlyMatched, ['GHSA-example-c']);
});
test('unpublished release is never reported as clean', async () => {
    const gateway: IPublicDependencyGateway = { exists: async () => false,
        advisories: async () => { assert.fail('OSV must not run for unpublished version'); } };
    const actual = await new CheckDependencyUseCase(gateway, timestamp).execute({
        ecosystem: 'npm', name: 'example-package', installed: '1.0.0' });
    assert.equal(actual.installed.status, 'unpublished');
});
test('failed provider produces unknown and no comparison', async () => {
    const gateway: IPublicDependencyGateway = { exists: async () => true,
        advisories: async (_, version) => { if (version === '1.1.0') throw new Error('timeout'); return []; } };
    const actual = await new CheckDependencyUseCase(gateway, timestamp).execute({
        ecosystem: 'npm', name: 'example-package', installed: '1.0.0', candidate: '1.1.0' });
    assert.equal(actual.installed.status, 'complete');
    assert.equal(actual.candidate?.status, 'unknown');
    assert.equal(actual.comparison?.status, 'unknown');
});
test('rejects invalid versions and paths before contacting providers', async () => {
    const gateway: IPublicDependencyGateway = { exists: async () => { assert.fail('no request'); },
        advisories: async () => { assert.fail('no request'); } };
    const useCase = new CheckDependencyUseCase(gateway, timestamp);
    await assert.rejects(useCase.execute({ ecosystem: 'npm', name: 'example-package', installed: '^1.0.0' }));
    await assert.rejects(useCase.execute({ ecosystem: 'Maven', name: '../x:y', installed: '1.0' }));
});
