import type { ToolSet } from 'ai';
import { bashTool, runBash } from './bash.ts';
import { readFileTool, readProjectFile } from './readFile.ts';

export const tools = {
  runBash: bashTool,
  readFile: readFileTool,
} satisfies ToolSet;

export { bashTool, runBash, readFileTool, readProjectFile };
export type { BashResult } from './bash.ts';
export type { ReadFileResult } from './readFile.ts';
