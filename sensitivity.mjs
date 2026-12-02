#!/usr/bin/env node
/**
 * Sensitivity of the headline to the AI-tool projects in the sample: 2026-Q4 pooled and median share, and the 2026
 * pooled share, with all 62 repositories, without seven AI coding tools, agent frameworks and model gateways, and without
 * all thirteen repositories that build AI or LLM tools. Same rules as aggregate.mjs (repositories with at least 20
 * commits in the quarter; the median of an even count is the mean of the middle two). Reads results/tier1.json and
 * writes results/sensitivity.json.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const t1 = JSON.parse(fs.readFileSync(path.join(here, 'results/tier1.json'), 'utf8'));
const repos = Object.entries(t1).filter(([, r]) => !r.error);

const SEVEN = ['cline/cline', 'continuedev/continue', 'openai/codex', 'google-gemini/gemini-cli', 'mastra-ai/mastra', 'BerriAI/litellm', 'ollama/ollama'];
const THIRTEEN = [...SEVEN, 'langchain-ai/langchain', 'run-llama/llama_index', 'vercel/ai', 'ggml-org/llama.cpp', 'open-webui/open-webui', 'huggingface/transformers'];

const pct = (a, b) => (b ? (100 * a) / b : 0);
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

function measure(exclude) {
    const keep = repos.filter(([name]) => !exclude.includes(name));
    const q4 = keep.map(([, r]) => r.byQuarter['2026-Q4']).filter((x) => x && x.commits >= 20);
    let n = 0, a = 0;
    for (const [, r] of keep) for (const [q, x] of Object.entries(r.byQuarter)) if (q.startsWith('2026')) { n += x.commits; a += x.ai; }
    return {
        repositories: keep.length,
        q4Repositories: q4.length,
        q4Pooled: +pct(q4.reduce((s, x) => s + x.ai, 0), q4.reduce((s, x) => s + x.commits, 0)).toFixed(1),
        q4Median: +median(q4.map((x) => pct(x.ai, x.commits))).toFixed(1),
        pooled2026: +pct(a, n).toFixed(1),
    };
}

const out = {
    all: measure([]),
    withoutSeven: { excluded: SEVEN, ...measure(SEVEN) },
    withoutThirteen: { excluded: THIRTEEN, ...measure(THIRTEEN) },
};
fs.writeFileSync(path.join(here, 'results/sensitivity.json'), JSON.stringify(out, null, 2) + '\n');
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(16), `2026-Q4 pooled ${v.q4Pooled}%, median ${v.q4Median}% (${v.q4Repositories} repos); 2026 pooled ${v.pooled2026}%`);
