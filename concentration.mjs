#!/usr/bin/env node
/**
 * Who uses AI tools, in aggregate only: per repository, in 2026, how many people committed, how many of them
 * have at least one AI-attributed commit, and what share of the AI commits the most active one made.
 * People are counted by author email, in memory only: no name or email is written anywhere.
 * Bot-authored commits (coding agents' own accounts, dependency bots) are left out of "people".
 *
 *   node concentration.mjs <tier-1 clones dir>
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
const clones = path.resolve(process.argv[2]);
const US = '\x1f';
const RS = '\x1e';
const out = {};
for (const repo of REPOS) {
    const dir = path.join(clones, repo.replace('/', '__') + '.git');
    if (!fs.existsSync(dir)) continue;
    const { stdout } = await run('git', ['-C', dir, 'log', '--no-merges', '--since=2026-01-01', `--until=${process.env.STUDY_UNTIL ?? '2026-11-27T00:00:00Z'}`, `--format=%an${US}%ae${US}%B${RS}`, 'HEAD'], { maxBuffer: 1 << 30 });
    const people = new Map(); // email → AI commits
    let aiByPeople = 0;
    let aiByBots = 0;
    for (const record of stdout.split(RS)) {
        const [name = '', email = '', message = ''] = record.replace(/^\n/, '').split(US);
        if (!name && !email) continue;
        const bot = /\[bot\]/i.test(name) || /\[bot\]@/i.test(email);
        const ai = !!classifyCommit({ authorName: name, authorEmail: email, message });
        if (bot) {
            if (ai) aiByBots++;
            continue;
        }
        const id = email.toLowerCase() || name.toLowerCase();
        people.set(id, (people.get(id) ?? 0) + (ai ? 1 : 0));
        if (ai) aiByPeople++;
    }
    const counts = [...people.values()];
    const users = counts.filter((n) => n > 0).sort((a, b) => b - a);
    out[repo] = {
        people2026: counts.length,
        peopleWithAICommit: users.length,
        shareOfPeopleUsingAI: +((100 * users.length) / Math.max(1, counts.length)).toFixed(1),
        aiCommitsByPeople: aiByPeople,
        aiCommitsByAgentAccounts: aiByBots,
        topPersonShareOfAICommits: aiByPeople ? +((100 * users[0]) / aiByPeople).toFixed(1) : 0,
        top3ShareOfAICommits: aiByPeople ? +((100 * users.slice(0, 3).reduce((a, b) => a + b, 0)) / aiByPeople).toFixed(1) : 0,
    };
}
fs.writeFileSync(path.join(here, 'results/concentration-2026.json'), JSON.stringify(out, null, 2));
const rows = Object.entries(out).filter(([, r]) => r.aiCommitsByPeople + r.aiCommitsByAgentAccounts >= 50);
console.table(Object.fromEntries(rows));
const all = Object.values(out);
const sum = (k) => all.reduce((a, r) => a + r[k], 0);
console.log(`people committing in 2026: ${sum('people2026')}; with ≥1 AI-attributed commit: ${sum('peopleWithAICommit')} (${((100 * sum('peopleWithAICommit')) / sum('people2026')).toFixed(1)}%), counted per repository`);
const top = rows.map(([, r]) => r.topPersonShareOfAICommits).sort((a, b) => a - b);
console.log(`repos with ≥50 AI commits in 2026: ${rows.length}; median share of AI commits by the single most active person: ${top[Math.floor(top.length / 2)]}%; repos where one person made over half: ${top.filter((x) => x > 50).length}`);
