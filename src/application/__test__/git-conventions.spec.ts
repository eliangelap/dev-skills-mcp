import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateBranchName, validateCommitMessage } from '../git-conventions.js';

test('normalizes a bug branch without accents', () => {
    assert.deepEqual(validateBranchName({ kind: 'bug', issueNumber: 80, title: 'Correção de #define' }),
        { suggested: 'hotfix/80-correcao-de-define', valid: null });
});
test('validates and distinguishes prefixes', () => {
    assert.equal(validateBranchName({ kind: 'enhancement', issueNumber: 78, title: 'Renomear variáveis',
        existingName: 'feature/78-renomear-variaveis' }).valid, true);
    assert.equal(validateBranchName({ kind: 'enhancement', issueNumber: 78, title: 'Renomear variáveis',
        existingName: 'hotfix/78-renomear-variaveis' }).valid, false);
    assert.equal(validateBranchName({ kind: 'enhancement', issueNumber: 78, title: 'Renomear variáveis',
        existingName: 'feature/78-renomear-variaveis\n' }).valid, false);
});
test('strips malicious punctuation and produces a bounded slug', () => {
    const result = validateBranchName({ kind: 'bug', issueNumber: 1, title: '../$(echo) É'.repeat(80) });
    assert.match(result.suggested, /^hotfix\/1-[a-z0-9-]{1,64}$/);
    assert.ok(!result.suggested.endsWith('-'));
});
test('validates Conventional Commits including breaking changes', () => {
    assert.equal(validateCommitMessage('feat(parser)!: ✨ corrige assinatura').valid, true);
    assert.equal(validateCommitMessage('fix: corrige validação\n\nDetalhes.').valid, true);
    assert.equal(validateCommitMessage('mudança sem tipo').valid, false);
    assert.equal(validateCommitMessage('fix: ').valid, false);
});
