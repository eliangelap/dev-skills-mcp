import { UpstreamError } from '../domain/errors.js';

const hosts = new Set(['registry.npmjs.org', 'repo.maven.apache.org', 'api.osv.dev', 'api.github.com']);
const MAX_BYTES = 2_000_000;
const TIMEOUT_MS = 8000;

export class PublicHttpClient {
    constructor(private readonly fetchImpl: typeof fetch = fetch) {}

    public async request(url: string, init: RequestInit = {}): Promise<Response> {
        const parsed = new URL(url);
        if (parsed.protocol !== 'https:' || !hosts.has(parsed.hostname) || parsed.port ||
            parsed.username || parsed.password || parsed.hash) throw new UpstreamError('unavailable');
        const response = await this.fetchImpl(parsed, { ...init, redirect: 'error',
            signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (response.status !== 404 && !response.ok) {
            await response.body?.cancel();
            throw new UpstreamError('unavailable');
        }
        return response;
    }

    public async json(url: string, init: RequestInit = {}): Promise<unknown> {
        const response = await this.request(url, init);
        return this.readJson(response);
    }

    public async readJson(response: Response): Promise<unknown> {
        if (!response.ok || !response.body || Number(response.headers.get('content-length')) > MAX_BYTES) {
            await response.body?.cancel();
            throw new UpstreamError('invalid-response');
        }
        const reader = response.body.getReader();
        const chunks: Uint8Array[] = [];
        let size = 0;
        try {
            for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                size += value.byteLength;
                if (size > MAX_BYTES) throw new UpstreamError('truncated');
                chunks.push(value);
            }
            return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
        } finally {
            await reader.cancel().catch(() => undefined);
            reader.releaseLock();
        }
    }
}
