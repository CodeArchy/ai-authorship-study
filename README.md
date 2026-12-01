# How much of popular open-source code did AI write?

Commits carrying evidence of an AI coding tool, in 62 popular open-source repositories, from 2023 to 26 November 2026.

![Commits with evidence of an AI coding tool, per quarter](charts/trend.png)

- AI-attributed commits went from **0.01% in 2024-Q4** to **25.7% of all commits in 2026-Q4** (all 62 repositories pooled).
- The **median** repository is at **4.6%**. A few very active projects with heavy agent use pull the pooled number up.
- **Claude Code (45%)** and **GitHub Copilot (37%)** account for over 80% of AI-attributed commits in 2026.
- In 13 of the 37 repositories with 50 or more AI-attributed commits in 2026, **one person made over half** of them.
- For 15 repositories, a median **9.8%** of today's lines were last changed in an AI-attributed commit.

The full write-up, with every table and its caveats, is [REPORT.md](REPORT.md).

## It's a lower bound

Nothing here guesses from code style. A commit counts only if git records an AI tool:

- a `Co-authored-by:` trailer naming the tool (Claude Code, Copilot, Cursor, Codex, Gemini, Devin, …);
- a coding agent's bot account as the author (Copilot's coding agent, Devin, Jules, …);
- a marker the tool adds ("Generated with Claude Code", Aider's `aider:` prefix).

Autocomplete, chat copy-paste, tools that add no trailer, and squash-merges that drop trailers are all invisible.
**0% means "no evidence in the history", not "no AI".**

## What's here

| Path | What it is |
|---|---|
| [REPORT.md](REPORT.md) | Method, findings, what not to claim, known gaps, corrections |
| [repos.mjs](repos.mjs) | The 62 repositories |
| [classify.mjs](classify.mjs) | The commit classifier: CodeArchy's `classifyCommit`, plus the one correction described in REPORT.md |
| [tier1-commits.mjs](tier1-commits.mjs) | Tier 1: every non-merge commit on the default branch since 2023-01-01, per quarter and tool |
| [aggregate.mjs](aggregate.mjs) | Summaries of Tier 1: the trend, the per-repository table |
| [concentration.mjs](concentration.mjs) | How many people use AI tools, and how concentrated it is (counts only) |
| [tier2-lines.mjs](tier2-lines.mjs) | Tier 2: `git blame` on 15 repositories, today's lines last changed in an AI-attributed commit |
| [charts/](charts) | The trend chart and its script |
| `results/tier1.json` | Per repository: commits, AI-attributed commits per quarter and tool, and up to 3 example commits per tool (hash, subject, the evidence that matched) |
| `results/summary.json`, `trend-by-quarter.csv`, `repos-2026.csv` | Output of `aggregate.mjs` |
| `results/concentration-2026.json` | Output of `concentration.mjs` |
| `results/tier2.json` | Output of `tier2-lines.mjs` |

**No names or email addresses of people are stored.** People are counted by email in memory only. The example
commits show the tool's own co-author line (for example `Co-authored-by: Copilot <…+Copilot@users.noreply.github.com>`).

## Re-run it

You need Node.js 22.18 or newer, pnpm, git, and a few GB of disk for the clones. Tier 1 clones commits only (`--filter=tree:0`).

```bash
# 1. CodeArchy, whose classifier this uses, built, next to this repository
git clone --branch v2.2.0 https://github.com/CodeArchy/codearchy.git
(cd codearchy && pnpm install && pnpm build)

# 2. This repository
git clone https://github.com/CodeArchy/ai-authorship-study.git
cd ai-authorship-study

# 3. Run (set CODEARCHY_DIR if codearchy isn't at ../codearchy)
node tier1-commits.mjs ../clones          # writes results/tier1.json
node aggregate.mjs                        # summary.json and the CSVs
node concentration.mjs ../clones          # concentration-2026.json
node tier2-lines.mjs ../clones-full       # Tier 2 (full clones since 2025, one at a time, slow)
```

`tier1-commits.mjs` and `tier2-lines.mjs` keep what's already in `results/` and only measure repositories that are missing,
so move `results/` aside for a fresh run. A fresh run includes history after 26 November 2026, so the latest quarter will
differ. To compare with the original classifier, set `STUDY_NO_CORRECTION=1`.

## Corrections

If you maintain one of these projects and think a number is wrong, please [open an issue](https://github.com/CodeArchy/ai-authorship-study/issues).
Corrections are listed at the end of [REPORT.md](REPORT.md). The first one (2026-12-01) removed 188 commits where a tool
vendor's own staff had been counted as the tool. The same fix is going into CodeArchy itself
([#102](https://github.com/CodeArchy/codearchy/pull/102)). With a CodeArchy version that has it, `classify.mjs`'s
correction changes nothing.

## Cite

Use GitHub's **Cite this repository** button (from [CITATION.cff](CITATION.cff)), or the DOI on the Zenodo record.

## Licence

The scripts are [MIT](LICENSE). The data, charts and report are [CC BY 4.0](LICENSE-DATA.md): use them for anything, with credit.

The classifier is from [CodeArchy](https://github.com/CodeArchy/codearchy), an open-source architecture map whose
Authorship lens shows the same evidence for your own repository.
