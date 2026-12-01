import { spawn } from 'node:child_process';
import { tool } from 'ai';
import { z } from 'zod';
import { COMMAND_TIMEOUT_MS, PROJECT_ROOT, truncate } from './utils.ts';

export type BashResult = {
  stdout: string;
  stderr: string;
  exitCode: number | null;
};

// Runs a bash command in the current project directory.
export function runBash(command: string): Promise<BashResult> {
  return new Promise((resolve, reject) => {
    const child = spawn('bash', ['-lc', command], {
      cwd: PROJECT_ROOT,
      timeout: COMMAND_TIMEOUT_MS,
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk: Buffer | string) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk: Buffer | string) => {
      stderr += chunk.toString();
    });

    child.on('error', reject);
    child.on('close', (exitCode) => {
      resolve({
        stdout: truncate(stdout),
        stderr: truncate(stderr),
        exitCode,
      });
    });
  });
}

// Makes runBash available to the model as a tool.
export const bashTool = tool({
  description: 'Run a bash command in the project directory. Returns stdout, stderr and the exit code.',
  inputSchema: z.object({
    command: z.string().describe('The bash command to execute.'),
  }),
  execute: async ({ command }) => {
    console.error(`\n$ ${command}`);
    return runBash(command);
  },
});
