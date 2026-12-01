#!/usr/bin/env node
/**
 * Tier 1: which commits AI coding tools made or co-authored, per repository and quarter.
 *
 * Uses CodeArchy's own classifier (`classifyCommit` in @codearchy/core): the evidence the
 * Authorship lens uses (Co-authored-by trailers naming an AI tool, coding-agent bot authors,
 * tool markers such as "Generated with Claude Code"). It is a LOWER BOUND: work done with an
 * AI tool that leaves no trace in git is counted as not-AI.
 *
 * Clones are commit-only (`--filter=tree:0`, history since SINCE), so no source is downloaded.
 *
 *   node tier1-commits.mjs <clonesDir> [<outFile>]
 */
import { execFile } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { REPOS } from './repos.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
import { classifyCommit } from './classify.mjs';
const run = promisify(execFile);

const SINCE = '2023-01-01';
// The end of the window (exclusive): commits dated before it. Override with STUDY_UNTIL.
const UNTIL = process.env.STUDY_UNTIL ?? '2026-11-27T00:00:00Z';
const clones = path.resolve(process.argv[2] ?? 'clones');
const outFile = path.resolve(process.argv[3] ?? path.join(here, 'results/tier1.json'));
fs.mkdirSync(clones, { recursive: true });
fs.mkdirSync(path.dirname(outFile), { recursive: true });

// Dependency and release bots: neither a person nor an AI assistant, so they leave the denominator.
const MAINTENANCE_BOT = /^(dependabot|renovate|github-actions|greenkeeper|snyk-bot|pre-commit-ci|mergify|allcontributors|semantic-release-bot|changeset-bot|depfu|imgbot|web-flow)(\[bot\])?$/i;

const US = '\x1f';
const RS = '\x1e';
const quarter = (t) => {
    const d = new Date(t * 1000);
    return `${d.getUTCFullYear()}-Q${Math.floor(d.getUTCMonth() / 3) + 1}`;
};

async function clone(repo) {
    const dir = path.join(clones, repo.replace('/', '__') + '.git');
    if (fs.existsSync(path.join(dir, 'HEAD'))) {
        await run('git', ['-C', dir, 'fetch', '--quiet', '--filter=tree:0', `--shallow-since=${SINCE}`, 'origin'], { maxBuffer: 1 << 26 }).catch(() => undefined);
        return dir;
    }
    await run('git', ['clone', '--quiet', '--bare', '--single-branch', '--no-tags', '--filter=tree:0', `--shallow-since=${SINCE}`, `https://github.com/${repo}.git`, dir], { maxBuffer: 1 << 26, timeout: 30 * 60_000 });
    return dir;
}

async function analyse(repo) {
    const started = Date.now();
    const dir = await clone(repo);
    const { stdout } = await run('git', ['-C', dir, 'log', '--no-merges', `--since=${SINCE}`, `--until=${UNTIL}`, `--format=%H${US}%ct${US}%an${US}%ae${US}%B${RS}`, 'HEAD'], { maxBuffer: 1 << 30 });
    const byQuarter = {};
    const agents = {};
    const samples = {};
    let total = 0;
    let ai = 0;
    let maintenance = 0;
    for (const record of stdout.split(RS)) {
        const [hash, time, authorName = '', authorEmail = '', message = ''] = record.replace(/^\n/, '').split(US);
        if (!hash || hash.length < 40) continue;
        if (MAINTENANCE_BOT.test(authorName.trim())) {
            maintenance++;
            continue;
        }
        const q = quarter(Number(time));
        byQuarter[q] ??= { commits: 0, ai: 0, agents: {} };
        byQuarter[q].commits++;
        total++;
        const a = classifyCommit({ authorName, authorEmail, message });
        if (!a) continue;
        ai++;
        byQuarter[q].ai++;
        byQuarter[q].agents[a.agent] = (byQuarter[q].agents[a.agent] ?? 0) + 1;
        agents[a.agent] = (agents[a.agent] ?? 0) + 1;
        // A few examples per agent, so a reader can check the evidence (subject + what matched).
        samples[a.agent] ??= [];
        if (samples[a.agent].length < 3) samples[a.agent].push({ commit: hash.slice(0, 12), subject: message.split('\n')[0].slice(0, 100), evidence: a.evidence });
    }
    const headDate = (await run('git', ['-C', dir, 'log', '-1', `--until=${UNTIL}`, '--format=%cI', 'HEAD'])).stdout.trim();
    return { repo, since: SINCE, until: UNTIL, head: headDate, commits: total, aiCommits: ai, maintenanceBotCommits: maintenance, agents, byQuarter, samples, seconds: Math.round((Date.now() - started) / 1000) };
}

const results = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, 'utf8')) : {};
const todo = REPOS.filter((r) => !results[r] || results[r].error);
let next = 0;
async function worker() {
    while (next < todo.length) {
        const repo = todo[next++];
        try {
            results[repo] = await analyse(repo);
            const r = results[repo];
            console.log(`${repo.padEnd(32)} ${String(r.commits).padStart(7)} commits  ${String(r.aiCommits).padStart(6)} AI  (${((100 * r.aiCommits) / Math.max(1, r.commits)).toFixed(1)}%)  ${r.seconds}s`);
        } catch (e) {
            results[repo] = { repo, error: String(e.message ?? e).slice(0, 300) };
            console.log(`${repo.padEnd(32)} ERROR ${results[repo].error}`);
        }
        fs.writeFileSync(outFile, JSON.stringify(results, null, 2));
    }
}
await Promise.all(Array.from({ length: 4 }, worker));
console.log(`done: ${Object.keys(results).length} repositories → ${outFile}`);
