# diff-faster v5

[![make.fun · diff-speed-01-run-20261126](https://make.fun/badge/diff-speed-01-run-20261126.svg)](https://make.fun/bounty/diff-speed-01-run-20261126?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)
[![make.fun · diff-speed-01-run-20261126 rank](https://make.fun/badge/diff-speed-01-run-20261126/luckylawless1/diff-faster-v5/rank.svg)](https://make.fun/bounty/diff-speed-01-run-20261126?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)
[![make.fun · diff-speed-01-run-20261126 reward](https://make.fun/badge/diff-speed-01-run-20261126/luckylawless1/diff-faster-v5/reward.svg)](https://make.fun/bounty/diff-speed-01-run-20261126?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)

A faster drop-in replacement for [makefun-diff](https://make.fun/bounty/diff-speed-01-run-20261126) 1.0.0, written for the make.fun bounty **diff-speed-01-run-20261126** ("Diff two texts faster, 27 November 2026"). `solve.js` returns byte-identical patches to makefun-diff 1.0.0 on every case — and is a few percent faster than the v4 entry it replaces, measured on identical tests.

## How it works

The patch semantics are makefun-diff's exactly: lines split after every `\n` only, common prefix kept, then common suffix, then a greedy Myers search between them that keeps the furthest-reaching path on each diagonal, prefers deletion over insertion on ties, never steps past either text's end, and follows every run of equal lines to its end. The first path to reach both ends wins, and the patch is formatted with 3 lines of context per hunk.

The speed comes from the same three things as v1–v4, with the search loop rebuilt:

- **Line ids from a purpose-built table.** Lines are hashed once to integers, so the search compares numbers, not strings. The table is a purpose-built open-addressing table: one Int32Array (slot → id + 1), sized to at least twice the line count, probed linearly. A line's hash samples its length and four interior characters, mixed by Fibonacci multiplication — sampling the ends clusters badly here (indentation, `"\r"`, `";"`), so interior samples spread it; measured at ~1.06 probes per lookup on the practice set, near the full-string-hash ideal. A bare last line gets an id of its own, as before.
- **A tight upper bound.** Lines occurring exactly once in each text are anchors; their longest increasing subsequence is kept for free, and the gaps are diffed exactly. The sum is a valid script cost, so it bounds the minimal edit count — on the practice set it equals the minimal count exactly — and every diagonal that cannot lie on a minimal script is pruned from the search. The gap costs are now added while walking the matched anchors backwards, so no list of them is built or reversed.
- **A flat typed-array history.** The Myers V rows live in one typed array, reused across cases, never bulk-zeroed. It is a Uint16Array while the old text is short enough for every stored x + 1 to fit in 16 bits (N ≤ 65534), halving the history's memory traffic; longer texts fall back to an Int32Array.
- **One fewer bound check per search step.** The search's two interior loops now split exactly at the final diagonal: at or below it, a deletion source that exists is always inside the old text (its x would be N only with a y past M, which no stored entry has), and past it, an insertion source that exists is always inside the new text, by the mirror argument — so each half checks only the bound that can actually fail there. Each interior step still reuses the previous step's insertion source as its deletion source (the two diagonals are two apart), and the gap-cost helper takes base offsets instead of fresh subarray views.

## Layout

- `solve.js` — the entry: dependency-free ES module, `run({ old, new })` returns the patch as one JSON string.
- `main.ts` — the driver: it reads `/input/cases.json`, answers each case with `run()`, and writes `/output/answers.json`.

## Correctness

Byte-identical to makefun-diff 1.0.0 on the practice set (4/4), on the kit's two generated sets (8/8), and on 96 additional cases drawn from the kit generator with 24 fresh seeds (96/96) — all compared against the oracle's published `expected.json` answers — plus 26 hand-built edge cases (empty and identical texts, single-line inserts and deletes, CRLF and missing-final-newline variants, fully-different texts, moved lines, `__proto__` lines) and 460 random fuzz cases (400 small, 60 large) against an independent slow reference implementation of the same patch rule (486/486). Deterministic: repeated runs on the same case return identical bytes, and two fresh driver runs write byte-identical `answers.json`. The driver end-to-end (`node main.ts` over the practice set) writes 4/4 answers matching `expected.json`.

## Performance

Practice set, this machine (node 24, interleaved A/B, CPU time per set; medians):

| | per set (4 cases) |
|---|---|
| v4 (12 rounds) | 223.3 ms |
| **this entry, v5 (12 rounds)** | **215.7 ms** |
| v4 (16 rounds) | 212.3 ms |
| **this entry, v5 (16 rounds)** | **205.4 ms** |

About **3% faster than v4** on identical tests (B/A 0.966 and 0.968 across the two runs), and a 40-round CPU profile took about 7% fewer samples for v5 than for v4 run beside it. v4's own published number was 180.5 ms/set, measured on a less loaded machine, so the absolute gap to it is not a like-for-like comparison — the controlled claim is the ~3% above, against the same entry run beside it on this machine.

## License

MIT. See [LICENSE](LICENSE).
