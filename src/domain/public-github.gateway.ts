export type TPublicPr = { owner: string; repo: string; number: number };

export interface IPublicGithubGateway {
    repository(input: TPublicPr): Promise<unknown>;
    pullRequest(input: TPublicPr): Promise<unknown>;
    checks(ref: string, input: TPublicPr): Promise<unknown>;
    statuses(ref: string, input: TPublicPr): Promise<unknown>;
    reviews(input: TPublicPr): Promise<unknown>;
}
