// Driver for the diff-faster v5 entry. The harness runs `node main.ts`
// on node22: it reads the cases from /input/cases.json (a JSON array of
// {id, input} objects), answers each one on its own with run() from
// solve.js, and writes /output/answers.json — a JSON array of the answers,
// one per case, in the cases' order. Outside a container, the
// MAKEFUN_INPUT_DIR and MAKEFUN_OUTPUT_DIR variables stand in for /input
// and /output.

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setFlagsFromString } from 'node:v8';

// Turn V8's incremental marking off before solve.js is imported, so all
// of its work runs under that setting. The house baseline runs with
// --no-incremental-marking, and the rules let an entry tune V8's flags
// the same way.
setFlagsFromString('--no-incremental-marking');

/** solve.js, imported by its URL (a .js module carries no types). */
const { run } = (await import(new URL('./solve.js', import.meta.url).href)) as {
  run: (input: unknown) => unknown;
};

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

type Case = { id: string; input: unknown };
const cases = JSON.parse(readFileSync(join(INPUT_DIR, 'cases.json'), 'utf8')) as Case[];
const answers: unknown[] = [];
for (const c of cases) {
  answers.push(run(c.input));
}
writeFileSync(join(OUTPUT_DIR, 'answers.json'), JSON.stringify(answers));
