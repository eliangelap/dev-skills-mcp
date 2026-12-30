import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import type { CheckDependencyUseCase } from '../application/check-dependency.use.case.js';
import type { CheckPrStatusUseCase } from '../application/check-pr-status.use.case.js';
import { validateBranchName, validateCommitMessage } from '../application/git-conventions.js';
import { InputError } from '../domain/errors.js';

type TServices = { dependencies: CheckDependencyUseCase; prs: CheckPrStatusUseCase };
const external = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };
const local = { ...external, openWorldHint: false };

async function executeTool(run: () => Record<string, unknown> | Promise<Record<string, unknown>>): Promise<CallToolResult> {
    try {
        const result = await run();
        return { structuredContent: result, content: [{ type: 'text', text: JSON.stringify(result) }] };
    } catch (error) {
        return { isError: true, content: [{ type: 'text', text: error instanceof InputError
            ? error.message : 'Consulta indisponível; não foi possível confirmar o resultado.' }] };
    }
}

export function createToolServer({ dependencies, prs }: TServices) {
    const server = new McpServer({ name: 'dev-skills', version: '0.1.0' });
    server.registerTool('check_dependency', {
        title: 'Compare public dependency advisories',
        description: 'Check exact published npm or Maven versions against OSV. Optionally compare an installed and proposed version. Only public package coordinates; never send private packages, secrets or code. No matching advisories does not mean safe.',
        inputSchema: z.strictObject({ ecosystem: z.enum(['npm', 'Maven']), name: z.string().min(1).max(214),
            installed: z.string().min(1).max(80), candidate: z.string().min(1).max(80).optional() }),
        annotations: external,
    }, input => executeTool(() => dependencies.execute({ ecosystem: input.ecosystem, name: input.name,
        installed: input.installed, ...(input.candidate !== undefined ? { candidate: input.candidate } : {}) })));
    server.registerTool('validate_branch_name', {
        title: 'Validate branch naming',
        description: 'Suggest an ASCII branch name from a generic issue title and number; optionally validate a current name against hotfix/ or feature/ naming rules. Does not create or change branches. Do not send confidential titles.',
        inputSchema: z.strictObject({ kind: z.enum(['bug', 'enhancement']), issueNumber: z.number().int().positive(),
            title: z.string().min(1).max(512), existingName: z.string().max(160).optional() }), annotations: local,
    }, input => executeTool(() => validateBranchName({ kind: input.kind, issueNumber: input.issueNumber,
        title: input.title, ...(input.existingName !== undefined ? { existingName: input.existingName } : {}) })));
    server.registerTool('validate_commit_message', {
        title: 'Validate Conventional Commit',
        description: 'Validate a non-confidential Conventional Commit message against common commit types and subject conventions. Does not create commits; use fictitious examples, never include code or secrets.',
        inputSchema: z.strictObject({ message: z.string().min(1).max(512) }), annotations: local,
    }, ({ message }) => executeTool(() => validateCommitMessage(message)));
    server.registerTool('check_pr_status', {
        title: 'Inspect public GitHub pull request status',
        description: 'Read public GitHub PR metadata, head and synthetic merge checks, legacy statuses and review counts. Does not inspect private repositories, logs or source code. Does not merge or establish merge permission. Rate-limited upstream results may be incomplete.',
        inputSchema: z.strictObject({ owner: z.string().min(1).max(39), repo: z.string().min(1).max(100),
            number: z.number().int().positive() }), annotations: external,
    }, input => executeTool(() => prs.execute(input)));
    return server;
}
