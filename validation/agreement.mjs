#!/usr/bin/env node
/**
 * Cohen's kappa between the author's labels and the classifier-side labels, for the 80-commit agreement sheet.
 *   node validation/agreement.mjs                                 the independent labels (the paper's figure)
 *   node validation/agreement.mjs agreement-after-discussion.csv  after discussing disagreements (not independent)
 * agreement-key.json maps each sheet row to its sample: ["P", i] = precision-sample.csv row i, ["R", i] = recall-sample.csv.
 * Prose-only declarations ("missed-prose") count as "uncertain", as the labelling guide says; a missed structured trace is "ai-trace".
 */
import * as fs from 'node:fs';
const here = (p) => new URL(p, import.meta.url).pathname;
const csv = (f) => {
  const [head, ...lines] = fs.readFileSync(here(f), 'utf8').trim().split('\n').map((l) => {
    const cells = []; let cur = '', q = false;
    for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { cells.push(cur); cur = ''; } else cur += ch; }
    return [...cells, cur];
  });
  return lines.map((c) => Object.fromEntries(head.map((h, i) => [h, c[i] ?? ''])));
};
const key = JSON.parse(fs.readFileSync(here('agreement-key.json'), 'utf8'));
const P = csv('precision-sample.csv'), R = csv('recall-sample.csv');
const sheet = csv(process.argv[2] ?? 'agreement-independent.csv');
const norm = (l) => ({ 'missed-structured': 'ai-trace', 'missed-prose': 'uncertain' })[l] ?? l;
const pairs = [];
sheet.forEach((row, n) => {
  const [src, i] = key[n];
  const s = (src === 'P' ? P : R).find((r) => r.i === String(i));
  if (!row.link.includes(s.commit)) { console.log(`row ${row.item}: link doesn't match its sample commit, skipped`); return; }
  pairs.push([src === 'P' ? 'ai-trace' : norm(s.label), Object.values(row)[2].trim()]);
});
const kappa = (ps) => {
  const n = ps.length, po = ps.filter(([a, b]) => a === b).length / n;
  const cats = new Set(ps.flat()), ca = {}, cb = {};
  for (const [a, b] of ps) { ca[a] = (ca[a] ?? 0) + 1; cb[b] = (cb[b] ?? 0) + 1; }
  const pe = [...cats].reduce((s, c) => s + (ca[c] ?? 0) * (cb[c] ?? 0), 0) / n / n;
  return { n, agree: ps.filter(([a, b]) => a === b).length, kappa: +((po - pe) / (1 - pe)).toFixed(2) };
};
console.log('all items:', kappa(pairs));
console.log('both certain:', kappa(pairs.filter((p) => !p.includes('uncertain'))));
