import { InputError } from '../domain/errors.js';

type TBranchInput = { kind: 'bug' | 'enhancement'; issueNumber: number; title: string; existingName?: string };

export function validateBranchName(input: TBranchInput) {
    if (!Number.isSafeInteger(input.issueNumber) || input.issueNumber < 1 ||
        input.title.length > 4096 || !['bug', 'enhancement'].includes(input.kind)) {
        throw new InputError('Informe um tipo suportado, número positivo e título de issue.');
    }
    const prefix = input.kind === 'bug' ? 'hotfix' : 'feature';
    const slug = input.title.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64).replace(/-+$/g, '') || 'issue';
    const suggested = prefix + '/' + input.issueNumber + '-' + slug;
    const pattern = new RegExp('^' + prefix + '/' + input.issueNumber + '-[a-z0-9]+(?:-[a-z0-9]+)*$');
    const valid = input.existingName === undefined ? null :
        pattern.exec(input.existingName)?.[0] === input.existingName && input.existingName.length <= prefix.length + 2 + String(input.issueNumber).length + 64;
    return { suggested, valid };
}

export function validateCommitMessage(message: string) {
    const [subject = ''] = message.split(/\r?\n/);
    const valid = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-zA-Z0-9._/-]+\))?!?: \S.*$/.test(subject);
    const issues = [];
    if (!valid) issues.push('Use type(scope): description, with optional ! for breaking changes.');
    if (subject.length > 72) issues.push('Keep the commit subject within 72 characters (recommended).');
    if (!subject.length) issues.push('Commit subject is required.');
    return { valid, issues, example: 'fix(parser): correct signature handling' };
}
