#!/usr/bin/env node
/**
 * Tier 2: how many of TODAY's lines were last changed in a commit an AI tool made or co-authored.
 *
 * The same pieces, and the same shortcut, as CodeArchy's Authorship lens: the files the Map indexes
 * (`discover` with the default languages and excludes); commits classified by `classifyCommit`;
 * `git blame --incremental` (parsed by `parseBlame`) only on the files AI commits touched (no other
 * file can hold an AI line); every other file's lines counted from the file itself. Clones carry history since SINCE (shallow): lines older than that
 * blame to the shallow boundary and count as "before SINCE" (AI tools left almost no trace before
 * 2025, see tier 1). One repository at a time; each clone is deleted after it is measured.
 *
 *   node tier2-lines.mjs <clonesDir> [owner/repo …]
 */
import { execFile } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
import { classifyCommit, DEFAULT_LANGUAGE_IDS, DEFAULT_EXCLUDE_PATTERNS, CODEARCHY } from './classify.mjs';
const pkgs = path.join(CODEARCHY, 'packages');
const { discover, parseBlame } = await import(path.join(pkgs, 'platform-node/dist/index.js'));
const run = promisify(execFile);

const SINCE = '2025-01-01';
// Measure each repository at its last commit before this (override with STUDY_UNTIL), as Tier 1's window ends there.
const UNTIL = process.env.STUDY_UNTIL ?? '2026-11-27T00:00:00Z';
const DEFAULT = ['expressjs/express', 'pandas-dev/pandas', 'n8n-io/n8n', 'BerriAI/litellm', 'storybookjs/storybook', 'microsoft/vscode', 'home-assistant/core', 'grafana/grafana', 'denoland/deno', 'prisma/prisma', 'oven-sh/bun', 'rails/rails', 'python/cpython', 'vercel/next.js', 'facebook/react'];
const clones = path.resolve(process.argv[2] ?? 'clones-full');
const repos = process.argv.slice(3).length ? process.argv.slice(3) : DEFAULT;
const outFile = path.join(here, 'results/tier2.json');
fs.mkdirSync(clones, { recursive: true });
const results = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, 'utf8')) : {};
const US = '\x1f';
const RS = '\x1e';

async function measure(repo) {
    const started = Date.now();
    const dir = path.join(clones, repo.replace('/', '__'));
    fs.rmSync(dir, { recursive: true, force: true });
    // Git LFS objects are binary assets, never source: skip them (and work without git-lfs installed).
    await run('git', ['-c', 'filter.lfs.smudge=', '-c', 'filter.lfs.process=', '-c', 'filter.lfs.required=false', 'clone', '--quiet', '--single-branch', '--no-tags', `--shallow-since=${SINCE}`, `https://github.com/${repo}.git`, dir], { maxBuffer: 1 << 26, timeout: 60 * 60_000 });
    const at = (await run('git', ['-C', dir, 'rev-list', '-1', `--before=${UNTIL}`, 'HEAD'])).stdout.trim();
    await run('git', ['-c', 'filter.lfs.smudge=', '-c', 'filter.lfs.process=', '-c', 'filter.lfs.required=false', '-C', dir, 'checkout', '--quiet', at]);
    const head = (await run('git', ['-C', dir, 'log', '-1', '--format=%H %cI'])).stdout.trim();
    // A repository whose whole history is newer than SINCE clones in full, with no shallow file.
    const shallowFile = path.join(dir, '.git/shallow');
    const shallow = new Set(fs.existsSync(shallowFile) ? fs.readFileSync(shallowFile, 'utf8').split('\n').filter(Boolean) : []);

    // Every commit in the window, classified once.
    const { stdout } = await run('git', ['-C', dir, 'log', `--format=%H${US}%ct${US}%an${US}%ae${US}%B${RS}`, 'HEAD'], { maxBuffer: 1 << 30 });
    const commits = new Map();
    for (const record of stdout.split(RS)) {
        const [hash, time, authorName = '', authorEmail = '', message = ''] = record.replace(/^\n/, '').split(US);
        if (!hash || hash.length < 40) continue;
        const a = shallow.has(hash) ? undefined : classifyCommit({ authorName, authorEmail, message });
        commits.set(hash, { year: shallow.has(hash) ? 'before' : new Date(Number(time) * 1000).getUTCFullYear(), agent: a?.agent });
    }

    // The files the Map indexes.
    const d = await discover(dir, { languages: DEFAULT_LANGUAGE_IDS, excludePatterns: DEFAULT_EXCLUDE_PATTERNS, maxFiles: 0 });
    const files = d.sourceFiles;
    // The files AI commits touched, by the names those commits used. A file renamed after its AI commit
    // isn't blamed, so its AI lines are missed: one more way this is a lower bound.
    const aiHashes = [...commits].filter(([, c]) => c.agent).map(([h]) => h);
    const touched = new Set();
    for (let i = 0; i < aiHashes.length; i += 200) {
        const names = (await run('git', ['-C', dir, 'log', '--no-walk=unsorted', '--name-only', '--format=', '-z', ...aiHashes.slice(i, i + 200)], { maxBuffer: 1 << 28 })).stdout;
        for (const n of names.split('\0')) if (n.trim()) touched.add(n.trim());
    }
    const t = { files: files.length, blamedFiles: 0, lines: 0, aiLines: 0, aiByYear: {}, agents: {}, topDirs: {} };
    let next = 0;
    let failed = 0;
    const worker = async () => {
        while (next < files.length) {
            const file = files[next++];
            const top = file.includes('/') ? file.split('/')[0] : '(root)';
            t.topDirs[top] ??= { lines: 0, ai: 0 };
            if (!touched.has(file)) {
                try {
                    const text = await fs.promises.readFile(path.join(dir, file), 'utf8');
                    const n = text.length ? text.split('\n').length - (text.endsWith('\n') ? 1 : 0) : 0;
                    t.lines += n;
                    t.topDirs[top].lines += n;
                } catch {
                    failed++;
                }
                continue;
            }
            let out;
            try {
                out = (await run('git', ['-C', dir, 'blame', '--incremental', '--', file], { maxBuffer: 1 << 28 })).stdout;
            } catch {
                failed++;
                continue;
            }
            t.blamedFiles++;
            const { runs } = parseBlame(out);
            for (const r of runs) {
                const c = commits.get(r.commit) ?? { year: 'before' };
                t.lines += r.count;
                t.topDirs[top].lines += r.count;
                if (c.agent) {
                    t.aiLines += r.count;
                    t.aiByYear[c.year] = (t.aiByYear[c.year] ?? 0) + r.count;
                    t.agents[c.agent] = (t.agents[c.agent] ?? 0) + r.count;
                    t.topDirs[top].ai += r.count;
                }
            }
        }
    };
    await Promise.all(Array.from({ length: 8 }, worker));
    fs.rmSync(dir, { recursive: true, force: true });
    const share = (a, b) => +((100 * a) / Math.max(1, b)).toFixed(2);
    return {
        repo, head, since: SINCE, ...t, blameFailed: failed,
        aiShareOfAllLines: share(t.aiLines, t.lines),
        minutes: +((Date.now() - started) / 60000).toFixed(1),
    };
}

for (const repo of repos) {
    if (results[repo] && !results[repo].error) continue;
    try {
        results[repo] = await measure(repo);
        const r = results[repo];
        console.log(`${repo.padEnd(28)} ${String(r.files).padStart(6)} files ${String(r.lines).padStart(9)} lines  AI ${r.aiShareOfAllLines}% of today's lines (${r.blamedFiles} files blamed)  (${r.minutes} min)`);
    } catch (e) {
        results[repo] = { repo, error: String(e.message ?? e).slice(0, 300) };
        console.log(`${repo.padEnd(28)} ERROR ${results[repo].error}`);
    }
    fs.writeFileSync(outFile, JSON.stringify(results, null, 2));
}
console.log('done');
