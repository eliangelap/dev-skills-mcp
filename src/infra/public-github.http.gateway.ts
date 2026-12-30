import type { IPublicGithubGateway, TPublicPr } from '../domain/public-github.gateway.js';
import type { PublicHttpClient } from './public-http-client.js';

export class PublicGithubHttpGateway implements IPublicGithubGateway {
    constructor(private readonly http: PublicHttpClient) {}

    public repository(input: TPublicPr) { return this.get(input, ''); }
    public pullRequest(input: TPublicPr) { return this.get(input, '/pulls/' + input.number); }
    public checks(ref: string, input: TPublicPr) {
        return this.get(input, '/commits/' + encodeURIComponent(ref) + '/check-runs?filter=latest&per_page=100');
    }
    public statuses(ref: string, input: TPublicPr) {
        return this.get(input, '/commits/' + encodeURIComponent(ref) + '/status?per_page=100');
    }
    public reviews(input: TPublicPr) { return this.get(input, '/pulls/' + input.number + '/reviews?per_page=100'); }

    private get(input: TPublicPr, suffix: string) {
        return this.http.json('https://api.github.com/repos/' + encodeURIComponent(input.owner) + '/' +
            encodeURIComponent(input.repo) + suffix, {
            headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28',
                'User-Agent': 'dev-skills-mcp' }
        });
    }
}
