import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createHttpServer } from '../http-server.js';
import { createToolServer } from '../tool-server.js';
import { CheckDependencyUseCase } from '../../application/check-dependency.use.case.js';
import { CheckPrStatusUseCase } from '../../application/check-pr-status.use.case.js';

test('real HTTP MCP initializes, advertises read-only tools and executes dependency comparison', async () => {
    const clock = () => '2026-01-01T00:00:00.000Z';
    const dependencies = new CheckDependencyUseCase({ exists: async () => true, advisories: async () => [] }, clock);
    const prs = new CheckPrStatusUseCase({ repository: async () => ({ private: true, visibility: 'private' }),
        pullRequest: async () => assert.fail('private repo'), checks: async () => [],
        statuses: async () => [], reviews: async () => [] }, clock);
    const server = createHttpServer(() => createToolServer({ dependencies, prs }), { allowedOrigins: [], requestsPerMinute: 30, domainChallenge: 'fixture-proof' });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    const url = 'http://127.0.0.1:' + address.port;
    const headers = { Accept: 'application/json, text/event-stream', 'Content-Type': 'application/json' };
    async function rpc(method: string, params: object) {
        const result = await fetch(url + '/mcp', { method: 'POST', headers,
            body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
        assert.equal(result.status, 200);
        return result.json();
    }
    try {
        const initialize = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1.0.0' } });
        assert.equal(initialize.result.serverInfo.name, 'dev-skills');
        const list = await rpc('tools/list', {});
        assert.deepEqual(list.result.tools.map((tool: { name: string }) => tool.name).sort(),
            ['check_dependency', 'check_pr_status', 'validate_branch_name', 'validate_commit_message']);
        assert.ok(list.result.tools.every((tool: { annotations: { readOnlyHint: boolean } }) => tool.annotations.readOnlyHint));
        const result = await rpc('tools/call', { name: 'check_dependency', arguments: {
            ecosystem: 'npm', name: 'example-package', installed: '1.0.0', candidate: '1.1.0' } });
        assert.equal(result.result.structuredContent.comparison.status, 'complete');
        assert.deepEqual(result.result.structuredContent.comparison.stillMatched, []);
        const privateResult = await rpc('tools/call', { name: 'check_pr_status', arguments: { owner: 'example', repo: 'project', number: 1 } });
        assert.equal(privateResult.result.structuredContent.status, 'unavailable');
        assert.equal((await fetch(url + '/health')).status, 200);
        const challenge = await fetch(url + '/.well-known/openai-apps-challenge');
        assert.equal(challenge.status, 200);
        assert.equal(await challenge.text(), 'fixture-proof');
        assert.equal((await fetch(url + '/mcp')).status, 405);
        assert.equal((await fetch(url + '/mcp', { method: 'POST', headers: { ...headers, Origin: 'https://example.invalid' },
            body: '{}' })).status, 403);
    } finally {
        server.closeAllConnections();
        await new Promise<void>(resolve => server.close(() => resolve()));
    }
});
