export type TPackage = { ecosystem: 'npm' | 'Maven'; name: string };

export interface IPublicDependencyGateway {
    exists(pkg: TPackage, version: string): Promise<boolean>;
    advisories(pkg: TPackage, version: string): Promise<unknown[]>;
}
