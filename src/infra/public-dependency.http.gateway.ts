import { z } from 'zod';
import type { IPublicDependencyGateway, TPackage } from '../domain/public-dependency.gateway.js';
import { UpstreamError } from '../domain/errors.js';
import type { PublicHttpClient } from './public-http-client.js';

const MAX_PAGES = 3;
const osvPage = z.strictObject({ vulns: z.array(z.unknown()).optional(), next_page_token: z.string().optional() });

export class PublicDependencyHttpGateway implements IPublicDependencyGateway {
    constructor(private readonly http: PublicHttpClient) {}

    public async exists(pkg: TPackage, version: string): Promise<boolean> {
        if (pkg.ecosystem === 'Maven') {
            const [group = '', artifact = ''] = pkg.name.split(':');
            const prefix = 'https://repo.maven.apache.org/maven2/' + group.replaceAll('.', '/') + '/' +
                encodeURIComponent(artifact) + '/' + encodeURIComponent(version) + '/';
            const response = await this.http.request(prefix + encodeURIComponent(artifact + '-' + version) + '.pom', { method: 'HEAD' });
            await response.body?.cancel();
            return response.ok;
        }
        const response = await this.http.request('https://registry.npmjs.org/' + encodeURIComponent(pkg.name) + '/' + encodeURIComponent(version));
        if (response.status === 404) {
            await response.body?.cancel();
            return false;
        }
        const metadata = z.object({ name: z.string(), version: z.string() }).parse(await this.http.readJson(response));
        if (metadata.name !== pkg.name || metadata.version !== version) throw new UpstreamError('invalid-response');
        return true;
    }

    public async advisories(pkg: TPackage, version: string): Promise<unknown[]> {
        const results: unknown[] = [];
        let pageToken: string | undefined;
        for (let i = 0; i < MAX_PAGES; i++) {
            const data = await this.http.json('https://api.osv.dev/v1/query', { method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ package: pkg, version, ...(pageToken ? { page_token: pageToken } : {}) }) });
            const page = osvPage.parse(data);
            results.push(...(page.vulns ?? []));
            pageToken = page.next_page_token;
            if (!pageToken) return results;
        }
        throw new UpstreamError('truncated');
    }
}
