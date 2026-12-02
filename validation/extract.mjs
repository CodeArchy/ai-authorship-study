// Extract everything the hand-check needs, from the study's clones, on the study's history (≤ each repo's original head).
import { execFile } from 'node:child_process';
import * as fs from 'node:fs';
import { promisify } from 'node:util';
const run = promisify(execFile);
const S = process.argv[2], STUDY = process.argv[3];
process.env.CODEARCHY_DIR ??= new URL('../../codearchy', import.meta.url).pathname; // a CodeArchy checkout
const { classifyCommit } = await import(`${STUDY}/classify.mjs`);
const { REPOS } = await import(`${STUDY}/repos.mjs`);
const t1 = JSON.parse(fs.readFileSync(`${STUDY}/results/tier1.json`, 'utf8'));
const US = '\x1f', RS = '\x1e';
const MAINT = /^(dependabot|renovate|github-actions|greenkeeper|snyk-bot|pre-commit-ci|mergify|allcontributors|semantic-release-bot|changeset-bot|depfu|imgbot|web-flow)(\[bot\])?$/i;
const quarter = (t) => { const d = new Date(t * 1000); return `${d.getUTCFullYear()}-Q${Math.floor(d.getUTCMonth() / 3) + 1}`; };
// AI-ish signals the classifier does NOT recognise: searched in every non-attributed commit.
const SWEEP = [
  ['coauthor-unknown-ai', /^co-authored-by:.*\b(gpt|chatgpt|openai|sonnet|opus|haiku|anthropic|llm|ai assistant|ai agent|amp|ampcode|warp|kiro|junie|roo|roo-?code|opencode|qwen|deepseek|tabnine|codeium|cody|sourcegraph|augment|continue|zed agent|kilo|goose|mistral|grok|llama|bolt|lovable|replit|v0|factory|droid|codegen|sweep|codium|qodo|coderabbit|ellipsis|mentat|gptengineer|smol|crush|trae|qoder|mastra|bot)\b/im],
  ['generated-by', /^(🤖\s*)?(generated|created|written|authored|co-?authored|produced|assisted)\s+(with|by|using)\b.*\b(ai|gpt|chatgpt|openai|claude|copilot|cursor|codex|gemini|llm|amp|warp|kiro|junie|windsurf|cline|aider|devin|qwen|deepseek|agent)\b/im],
  ['assisted-by-trailer', /^(assisted-by|ai-assisted|ai-generated|generated-by|co-developed-by|made-with|ai-agent|tool):/im],
  ['robot-emoji-line', /^🤖/m],
  ['tool-url', /(claude\.ai\/code|claude\.com\/claude-code|chatgpt\.com\/codex|cursor\.com\/agents|ampcode\.com|app\.devin\.ai|jules\.google|copilot-workspace|warp\.dev|kiro\.dev|opencode\.ai)/i],
];
let seed = 20261201; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const aiAll = [], non2026 = [], sweep = [];
let nonCount = 0, nonCount2026 = 0;
for (const repo of REPOS) {
  const o = t1[repo]; const dir = `${S}/audit/clones/${repo.replace('/', '__')}.git`;
  const { stdout } = await run('git', ['-C', dir, 'log', '--no-merges', '--since=2023-01-01', `--until=${o.head}`, `--format=%H${US}%ct${US}%an${US}%ae${US}%B${RS}`, 'HEAD'], { maxBuffer: 1 << 30 });
  for (const rec of stdout.split(RS)) {
    const [h, t, an = '', ae = '', msg = ''] = rec.replace(/^\n/, '').split(US); if (!h || h.length < 40) continue;
    if (MAINT.test(an.trim())) continue;
    const a = classifyCommit({ authorName: an, authorEmail: ae, message: msg });
    const q = quarter(Number(t));
    if (a) { aiAll.push({ repo, h, q, agent: a.agent, evidence: a.evidence, an, ae, msg: msg.slice(0, 4000) }); continue; }
    nonCount++;
    const hits = SWEEP.filter(([, re]) => re.test(msg)).map(([k]) => k);
    if (hits.length) sweep.push({ repo, h, q, hits, an, ae, msg: msg.slice(0, 4000) });
    if (q.startsWith('2026')) { nonCount2026++; // reservoir sample of 400
      if (non2026.length < 400) non2026.push({ repo, h, q, an, ae, msg: msg.slice(0, 4000) });
      else { const j = Math.floor(rnd() * nonCount2026); if (j < 400) non2026[j] = { repo, h, q, an, ae, msg: msg.slice(0, 4000) }; } }
  }
  process.stdout.write('.');
}
// Seeded sample of 400 AI-attributed commits.
const idx = aiAll.map((_, i) => i); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
const aiSample = idx.slice(0, 400).map((i) => aiAll[i]);
// Distinct evidence patterns (digits → #), with counts.
const pat = {}; for (const c of aiAll) { const k = `${c.agent} | ${c.evidence.toLowerCase().replace(/\d+/g, '#')}`; (pat[k] ??= { n: 0, ex: c }).n++; }
fs.writeFileSync(`${S}/validate/ai-sample.json`, JSON.stringify(aiSample));
fs.writeFileSync(`${S}/validate/non-sample.json`, JSON.stringify(non2026));
fs.writeFileSync(`${S}/validate/sweep.json`, JSON.stringify(sweep));
fs.writeFileSync(`${S}/validate/patterns.json`, JSON.stringify(Object.entries(pat).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => ({ k, n: v.n, repo: v.ex.repo, h: v.ex.h }))));
console.log(`\nAI ${aiAll.length}, non-AI ${nonCount} (2026: ${nonCount2026}), sweep hits ${sweep.length}, distinct patterns ${Object.keys(pat).length}`);
