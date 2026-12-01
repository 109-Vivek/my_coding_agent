import { readFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { tool } from 'ai';
import { z } from 'zod';
import { MAX_FILE_CHARS, PROJECT_ROOT, truncate } from './utils.ts';

export type ReadFileResult = {
  path: string;
  content?: string;
  error?: string;
};

// Reads a UTF-8 text file, restricted to the project directory.
export async function readProjectFile(filePath: string): Promise<ReadFileResult> {
  const resolved = resolve(PROJECT_ROOT, filePath);
  const relativePath = relative(PROJECT_ROOT, resolved);

  if (relativePath === '..' || relativePath.startsWith(`..${sep}`) || isAbsolute(relativePath)) {
    return { path: filePath, error: 'Access denied: path is outside the project directory.' };
  }

  try {
    const content = await readFile(resolved, 'utf8');
    return { path: relativePath, content: truncate(content, MAX_FILE_CHARS) };
  } catch (error) {
    return {
      path: filePath,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

// Makes readFile available to the model as a tool.
export const readFileTool = tool({
  description: 'Read a UTF-8 text file inside the project directory. Use relative paths.',
  inputSchema: z.object({
    path: z.string().describe('Relative path of the file to read, e.g. src/main.ts.'),
  }),
  execute: async ({ path }) => {
    console.error(`\nReading file: ${path}`);
    return readProjectFile(path);
  },
});
