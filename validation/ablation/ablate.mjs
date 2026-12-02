#!/usr/bin/env node
/**
 * Same commits, three classifiers: v0 = CodeArchy 2.2.0 as released (v0.ts), v1 = v0 + the vendor-staff fix (v1.ts),
 * v2 = the classifier the study uses (CodeArchy 2.2.1, via ../../classify.mjs).
 *
 *   node validation/ablation/ablate.mjs                 recompute the table from ablation.json (no clones needed)
 *   node validation/ablation/ablate.mjs <clones-dir>    re-run all three classifiers over commit-only clones
 *                                                       (<clones-dir>/<owner>__<repo>.git, as tier1-commits.mjs makes them)
 * Node 22.18+ (it imports the .ts files directly).
 */
import { execFile } from 'node:child_process';
import * as fs from 'node:fs';
import { promisify } from 'node:util';
const here = (p) => new URL(p, import.meta.url).pathname;
const clones = process.argv[2];
let out;
if (clones) {
  const run = promisify(execFile);
  const { REPOS } = await import(here('../../repos.mjs'));
  const v0 = (await import(here('./v0.ts'))).classifyCommit;
  const v1 = (await import(here('./v1.ts'))).classifyCommit;
  const v2 = (await import(here('../../classify.mjs'))).classifyCommit;
  const US = '\x1f', RS = '\x1e';
  const MAINT = /^(dependabot|renovate|github-actions|greenkeeper|snyk-bot|pre-commit-ci|mergify|allcontributors|semantic-release-bot|changeset-bot|depfu|imgbot|web-flow)(\[bot\])?$/i;
  const quarter = (t) => { const d = new Date(t * 1000); return `${d.getUTCFullYear()}-Q${Math.floor(d.getUTCMonth() / 3) + 1}`; };
  out = {};
  for (const repo of REPOS) {
    const dir = `${clones}/${repo.replace('/', '__')}.git`;
    const { stdout } = await run('git', ['-C', dir, 'log', '--no-merges', '--since=2023-01-01', '--until=2026-11-27T00:00:00Z', `--format=%H${US}%ct${US}%an${US}%ae${US}%B${RS}`, 'HEAD'], { maxBuffer: 1 << 30 });
    const q = {};
    for (const rec of stdout.split(RS)) {
      const [h, t, an = '', ae = '', msg = ''] = rec.replace(/^\n/, '').split(US);
      if (!h || h.length < 40 || MAINT.test(an.trim())) continue;
      const c = { authorName: an, authorEmail: ae, message: msg };
      const k = quarter(Number(t));
      q[k] ??= { n: 0, v0: 0, v1: 0, v2: 0 };
      q[k].n++;
      if (v0(c)) q[k].v0++;
      if (v1(c)) q[k].v1++;
      if (v2(c)) q[k].v2++;
    }
    out[repo] = q;
    process.stdout.write('.');
  }
  fs.writeFileSync(here('./ablation.json'), JSON.stringify(out));
} else out = JSON.parse(fs.readFileSync(here('./ablation.json'), 'utf8'));

// As in aggregate.mjs: repositories with at least 20 commits in the quarter; the median of an even count is the mean of the middle two.
const med = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const rows = [];
console.log('quarter  pooled v0/v1/v2   median v0/v1/v2');
for (const k of ['2024-Q4', '2025-Q1', '2025-Q2', '2025-Q3', '2025-Q4', '2026-Q1', '2026-Q2', '2026-Q3', '2026-Q4']) {
  const rs = Object.values(out).map((q) => q[k]).filter((x) => x && x.n >= 20);
  const tot = rs.reduce((a, r) => a + r.n, 0);
  const p = (v) => +(100 * rs.reduce((a, r) => a + r[v], 0) / tot).toFixed(1);
  const m = (v) => +med(rs.map((r) => 100 * r[v] / r.n)).toFixed(1);
  rows.push([k, p('v0'), p('v1'), p('v2'), m('v0'), m('v1'), m('v2')]);
  console.log(k, p('v0'), p('v1'), p('v2'), '  ', m('v0'), m('v1'), m('v2'));
}
fs.writeFileSync(here('./ablation-trend.json'), JSON.stringify(rows));
const y = (repo, v) => { let n = 0, a = 0; for (const [k, x] of Object.entries(out[repo] ?? {})) if (k.startsWith('2026')) { n += x.n; a += x[v]; } return n ? (100 * a / n).toFixed(1) : '-'; };
console.log('\n2026 share v0/v1/v2');
for (const r of ['nodejs/node', 'mastra-ai/mastra', 'ggml-org/llama.cpp', 'cline/cline'])
  console.log(r.padEnd(22), y(r, 'v0'), y(r, 'v1'), y(r, 'v2'));
