import { fileURLToPath } from 'node:url';

export const PROJECT_ROOT = fileURLToPath(new URL('../../', import.meta.url));
export const MAX_OUTPUT_CHARS = 10_000;
export const MAX_FILE_CHARS = 20_000;
export const COMMAND_TIMEOUT_MS = 30_000;

export function truncate(output: string, maxChars = MAX_OUTPUT_CHARS): string {
  return output.length > maxChars
    ? `${output.slice(0, maxChars)}\n...[truncated]`
    : output;
}
