import { CheckDependencyUseCase } from '../application/check-dependency.use.case.js';
import { CheckPrStatusUseCase } from '../application/check-pr-status.use.case.js';
import { PublicHttpClient } from '../infra/public-http-client.js';
import { PublicDependencyHttpGateway } from '../infra/public-dependency.http.gateway.js';
import { PublicGithubHttpGateway } from '../infra/public-github.http.gateway.js';
import { createToolServer } from './tool-server.js';
import { createHttpServer } from './http-server.js';

const http = new PublicHttpClient();
const now = () => new Date().toISOString();
const dependencies = new CheckDependencyUseCase(new PublicDependencyHttpGateway(http), now);
const prs = new CheckPrStatusUseCase(new PublicGithubHttpGateway(http), now);
const port = Number(process.env.PORT ?? '3000');
const requestsPerMinute = Number(process.env.REQUESTS_PER_MINUTE ?? '90');
if (!Number.isInteger(port) || port < 1 || port > 65535 || !Number.isSafeInteger(requestsPerMinute) || requestsPerMinute < 1)
    throw new RangeError('Invalid server configuration.');
const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? '').split(',').map(value => value.trim()).filter(Boolean);
const domainChallenge = process.env.OPENAI_DOMAIN_CHALLENGE;
if (domainChallenge && !/^[!-~]{1,1024}$/.test(domainChallenge))
    throw new RangeError('Invalid domain verification configuration.');
const server = createHttpServer(() => createToolServer({ dependencies, prs }), {
    allowedOrigins, requestsPerMinute, ...(domainChallenge ? { domainChallenge } : {})
});
server.listen(port, '0.0.0.0');
process.once('SIGTERM', () => server.close());
process.once('SIGINT', () => server.close());
