import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PublicDependencyHttpGateway } from '../public-dependency.http.gateway.js';
import { PublicGithubHttpGateway } from '../public-github.http.gateway.js';
import { PublicHttpClient } from '../public-http-client.js';

test('queries exact published npm versions and all bounded OSV pages', async () => {
    const seen: string[] = [];
    const fakeFetch: typeof fetch = async (input, init) => {
        const url = String(input); seen.push(url);
        assert.equal(init?.redirect, 'error');
        if (url.startsWith('https://registry.npmjs.org/')) return Response.json({ name: '@example/pkg', version: '1.0.0' });
        const request = JSON.parse(String(init?.body));
        assert.deepEqual(request.package, { ecosystem: 'npm', name: '@example/pkg' });
        return request.page_token ? Response.json({ vulns: [{ id: 'B' }] }) :
            Response.json({ vulns: [{ id: 'A' }], next_page_token: 'next-page' });
    };
    const gateway = new PublicDependencyHttpGateway(new PublicHttpClient(fakeFetch));
    const pkg = { ecosystem: 'npm' as const, name: '@example/pkg' };
    assert.equal(await gateway.exists(pkg, '1.0.0'), true);
    assert.deepEqual(await gateway.advisories(pkg, '1.0.0'), [{ id: 'A' }, { id: 'B' }]);
    assert.equal(seen[0], 'https://registry.npmjs.org/%40example%2Fpkg/1.0.0');
});
test('uses the exact Maven Central POM and distinguishes unavailable from not found', async () => {
    const gateway = new PublicDependencyHttpGateway(new PublicHttpClient(async (input, init) => {
        assert.equal(String(input), 'https://repo.maven.apache.org/maven2/org/example/demo/1.0/demo-1.0.pom');
        assert.equal(init?.method, 'HEAD');
        return new Response(null, { status: 404 });
    }));
    assert.equal(await gateway.exists({ ecosystem: 'Maven', name: 'org.example:demo' }, '1.0'), false);
    const unavailable = new PublicDependencyHttpGateway(new PublicHttpClient(async () => new Response(null, { status: 429 })));
    await assert.rejects(unavailable.exists({ ecosystem: 'npm', name: 'example' }, '1.0.0'));
});
test('does not report an empty response on a truncated OSV result', async () => {
    const gateway = new PublicDependencyHttpGateway(new PublicHttpClient(async () =>
        Response.json({ vulns: [], next_page_token: 'more' })));
    await assert.rejects(gateway.advisories({ ecosystem: 'npm', name: 'example' }, '1.0.0'));
});
test('HTTP client disallows non-allowlisted hosts and enforces response limit', async () => {
    const http = new PublicHttpClient(async () => assert.fail('unapproved host'));
    await assert.rejects(http.request('https://example.invalid/'));
    const large = new PublicHttpClient(async () => new Response('x'.repeat(2_100_000)));
    await assert.rejects(large.json('https://api.osv.dev/v1/query'));
});
test('public GitHub requests do not use authorization or arbitrary hosts', async () => {
    const fakeFetch: typeof fetch = async (input, init) => {
        assert.equal(String(input), 'https://api.github.com/repos/example/project/pulls/42');
        assert.equal(new Headers(init?.headers).has('authorization'), false);
        return Response.json({ state: 'open' });
    };
    const gateway = new PublicGithubHttpGateway(new PublicHttpClient(fakeFetch));
    assert.deepEqual(await gateway.pullRequest({ owner: 'example', repo: 'project', number: 42 }), { state: 'open' });
});
