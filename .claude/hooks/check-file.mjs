// PostToolUse hook (Edit|Write|MultiEdit): enforces the 450-line file limit and runs ESLint
// on the edited file when the project has ESLint installed. Feedback goes back to Claude.
import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const MAX_LINES = 300;
const CODE_EXT = /\.(ts|tsx|js|jsx|mjs|cjs|css)$/i;
const LINT_EXT = /\.(ts|tsx|js|jsx|mjs|cjs)$/i;
const SKIP_DIRS = /[\\/](node_modules|\.next|dist|build|coverage|\.claude)[\\/]/;

function readStdin() {
  try {
    return JSON.parse(readFileSync(0, 'utf8') || '{}');
  } catch {
    return {};
  }
}

const input = readStdin();
const filePath = input?.tool_input?.file_path ?? input?.tool_response?.filePath;

if (!filePath || !CODE_EXT.test(filePath) || SKIP_DIRS.test(filePath) || !existsSync(filePath)) {
  process.exit(0);
}

const problems = [];

const lineCount = readFileSync(filePath, 'utf8').split(/\r?\n/).length;
if (lineCount > MAX_LINES) {
  problems.push(
    `${path.basename(filePath)} has ${lineCount} lines; the project limit is ${MAX_LINES}. ` +
      'Split it into smaller components, hooks or utils (see maison-code-standards).',
  );
}

const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
// Run ESLint's JS entry with this Node binary: no shell, so paths with spaces are safe.
const eslintEntry = path.join(projectDir, 'node_modules', 'eslint', 'bin', 'eslint.js');
if (LINT_EXT.test(filePath) && existsSync(eslintEntry)) {
  const result = spawnSync(process.execPath, [eslintEntry, '--no-warn-ignored', filePath], {
    cwd: projectDir,
    encoding: 'utf8',
    timeout: 60_000,
  });
  if (result.status !== 0) {
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`.trim().slice(0, 4000);
    problems.push(`ESLint reported problems in ${path.basename(filePath)}:\n${output}`);
  }
}

if (problems.length > 0) {
  process.stdout.write(JSON.stringify({ decision: 'block', reason: problems.join('\n\n') }));
}
process.exit(0);
