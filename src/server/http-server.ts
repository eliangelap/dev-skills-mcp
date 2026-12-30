import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

type TOptions = { allowedOrigins: string[]; requestsPerMinute: number; domainChallenge?: string };
const MAX_BODY = 65_536;
const MAX_CONCURRENT = 8;

function json(res: ServerResponse, status: number, body: object) {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(JSON.stringify(body));
}
function protocolError(res: ServerResponse, status: number, message: string) {
    json(res, status, { jsonrpc: '2.0', error: { code: status === 400 ? -32700 : -32000, message }, id: null });
}

async function parseBody(req: IncomingMessage): Promise<unknown> {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const part of req) {
        const chunk = Buffer.isBuffer(part) ? part : Buffer.from(part as string);
        size += chunk.length;
        if (size > MAX_BODY) throw new RangeError('Request too large');
        chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
}

export function createHttpServer(makeTools: () => McpServer, options: TOptions) {
    let bucketStart = Date.now();
    let requests = 0;
    let concurrent = 0;

    async function handle(req: IncomingMessage, res: ServerResponse) {
        if (req.url === '/.well-known/openai-apps-challenge' && req.method === 'GET') {
            if (!options.domainChallenge) return json(res, 404, { error: 'Not found' });
            res.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
            res.end(options.domainChallenge);
            return;
        }
        if (req.url === '/health' && req.method === 'GET') return json(res, 200, { status: 'ok' });
        if (req.url !== '/mcp') return json(res, 404, { error: 'Not found' });
        if (req.method !== 'POST') {
            res.setHeader('Allow', 'POST');
            return protocolError(res, 405, 'Method not allowed');
        }
        const origin = req.headers.origin;
        if (origin && !options.allowedOrigins.includes(origin)) return protocolError(res, 403, 'Origin not allowed');
        if (!req.headers['content-type']?.toLowerCase().startsWith('application/json'))
            return protocolError(res, 415, 'Content-Type must be application/json');
        if (Number(req.headers['content-length']) > MAX_BODY) return protocolError(res, 413, 'Request too large');
        if (Date.now() - bucketStart >= 60_000) { bucketStart = Date.now(); requests = 0; }
        if (requests >= options.requestsPerMinute || concurrent >= MAX_CONCURRENT) {
            res.setHeader('Retry-After', '60');
            return protocolError(res, 429, 'Request limit reached');
        }
        requests++;
        concurrent++;
        let tools: McpServer | undefined;
        try {
            const body = await parseBody(req);
            tools = makeTools();
            const transport = new StreamableHTTPServerTransport({ enableJsonResponse: true });
            await tools.connect(transport);
            await transport.handleRequest(req, res, body);
        } catch (error) {
            if (!res.headersSent) {
                if (error instanceof SyntaxError) protocolError(res, 400, 'Invalid JSON');
                else if (error instanceof RangeError) protocolError(res, 413, 'Request too large');
                else protocolError(res, 500, 'Request failed');
            }
        } finally {
            concurrent--;
            await tools?.close().catch(() => undefined);
        }
    }

    const server = createServer((req, res) => { void handle(req, res).catch(() => { if (!res.headersSent) protocolError(res, 500, 'Request failed'); }); });
    server.requestTimeout = 20_000;
    server.headersTimeout = 10_000;
    return server;
}
