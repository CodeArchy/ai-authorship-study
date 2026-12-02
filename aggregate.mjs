#!/usr/bin/env node
/** Summaries of tier1.json for the write-up: trend by quarter, agents, per-repository 2026 share. */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const t1 = JSON.parse(fs.readFileSync(path.join(here, 'results/tier1.json'), 'utf8'));
const repos = Object.values(t1).filter((r) => !r.error);
const quarters = [...new Set(repos.flatMap((r) => Object.keys(r.byQuarter)))].sort();
const pct = (a, b) => (b ? (100 * a) / b : 0);

const trend = quarters.map((q) => {
    let commits = 0, ai = 0, active = 0, using = 0;
    const agents = {};
    const shares = [];
    for (const r of repos) {
        const x = r.byQuarter[q];
        if (!x || x.commits < 20) continue; // too few commits that quarter to give a share
        active++;
        commits += x.commits;
        ai += x.ai;
        if (x.ai > 0) using++;
        shares.push(pct(x.ai, x.commits));
        for (const [a, n] of Object.entries(x.agents)) agents[a] = (agents[a] ?? 0) + n;
    }
    shares.sort((a, b) => a - b);
    // The median of an even count is the mean of the two middle values.
    const m = shares.length >> 1;
    const median = !shares.length ? 0 : shares.length % 2 ? shares[m] : (shares[m - 1] + shares[m]) / 2;
    return { quarter: q, repos: active, commits, aiCommits: ai, pooledShare: +pct(ai, commits).toFixed(2), medianRepoShare: +median.toFixed(2), reposWithAnyAI: using, agents };
});

const YEAR = '2026';
const perRepo = repos.map((r) => {
    let c = 0, a = 0;
    const agents = {};
    for (const [q, x] of Object.entries(r.byQuarter)) if (q.startsWith(YEAR)) {
        c += x.commits;
        a += x.ai;
        for (const [k, n] of Object.entries(x.agents)) agents[k] = (agents[k] ?? 0) + n;
    }
    const top = Object.entries(agents).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, n]) => `${k} ${n}`).join(', ');
    return { repo: r.repo, commits2026: c, ai2026: a, share2026: +pct(a, c).toFixed(1), sinceShare: +pct(r.aiCommits, r.commits).toFixed(1), topAgents: top };
}).sort((x, y) => y.share2026 - x.share2026);

const agentTotals = {};
for (const r of repos) for (const [a, n] of Object.entries(r.agents)) agentTotals[a] = (agentTotals[a] ?? 0) + n;
const totals = { repos: repos.length, commits: repos.reduce((s, r) => s + r.commits, 0), aiCommits: repos.reduce((s, r) => s + r.aiCommits, 0), maintenanceBotCommits: repos.reduce((s, r) => s + r.maintenanceBotCommits, 0), agents: Object.fromEntries(Object.entries(agentTotals).sort((a, b) => b[1] - a[1])) };

fs.writeFileSync(path.join(here, 'results/summary.json'), JSON.stringify({ generatedAt: new Date().toISOString(), totals, trend, perRepo2026: perRepo }, null, 2));
// CSVs for charts and spreadsheets.
fs.writeFileSync(path.join(here, 'results/trend-by-quarter.csv'), ['quarter,repos,commits,ai_commits,pooled_share_pct,median_repo_share_pct,repos_with_any_ai', ...trend.map((t) => [t.quarter, t.repos, t.commits, t.aiCommits, t.pooledShare, t.medianRepoShare, t.reposWithAnyAI].join(','))].join('\n') + '\n');
fs.writeFileSync(path.join(here, 'results/repos-2026.csv'), ['repo,commits_2026,ai_commits_2026,ai_share_2026_pct,ai_share_since_2023_pct,top_agents', ...perRepo.map((r) => [r.repo, r.commits2026, r.ai2026, r.share2026, r.sinceShare, `"${r.topAgents}"`].join(','))].join('\n') + '\n');

console.log('TOTALS', JSON.stringify(totals));
console.table(trend.map(({ agents, ...t }) => t));
console.table(perRepo.slice(0, 62));
