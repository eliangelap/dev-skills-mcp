import { InputError } from '../domain/errors.js';
import type { TPackage } from '../domain/public-dependency.gateway.js';

const npmName = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;
const mavenName = /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*:[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/;
const npmVersion = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const mavenVersion = /^[A-Za-z0-9][A-Za-z0-9._+-]{0,79}$/;

export function validateDependencyInput(pkg: TPackage, versions: string[]): void {
    if (pkg.name.length > 214 || !['npm', 'Maven'].includes(pkg.ecosystem))
        throw new InputError('Ecosistema ou nome inválido.');
    const validName = pkg.ecosystem === 'npm' ? npmName.test(pkg.name) : mavenName.test(pkg.name);
    if (!validName || pkg.name.includes('..') || /\s/.test(pkg.name))
        throw new InputError('Informe o nome de um pacote público, não uma URL ou caminho.');
    const pattern = pkg.ecosystem === 'npm' ? npmVersion : mavenVersion;
    if (versions.some(version => version.length > 80 || !pattern.test(version) || version.includes('..') || /\s/.test(version)))
        throw new InputError('Informe versões exatas, não intervalos ou endereços.');
}
