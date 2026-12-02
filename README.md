# How much of popular open-source code did AI write?

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24748480.svg)](https://doi.org/10.5281/zenodo.24748480)

Commits carrying evidence of an AI coding tool, in 62 popular open-source repositories, from 2023 to 26 November 2026.

![Commits with evidence of an AI coding tool, per quarter](charts/trend.png)

- AI-attributed commits went from **0.01% in 2024-Q4** to **28.7% of all commits in 2026-Q4** (all 62 repositories pooled).
- The **median** repository is at **9.3%**. A few very active projects with heavy agent use pull the pooled number up.
- **Claude Code (41%)** and **GitHub Copilot (32%)** account for almost three quarters of AI-attributed commits in 2026.
- In 13 of the 41 repositories with 50 or more AI-attributed commits in 2026, **one person made over half** of them.
- For 15 repositories, a median **10.7%** of today's lines were last changed in an AI-attributed commit (23.1% pooled, over 40.5 million lines).
- The classifier was **validated by hand** (precision 400/400 on a random sample, ≈99% recall of structured traces), and
  the validation changed the numbers. See [REPORT.md](REPORT.md#validation-and-corrections).

The full write-up, with every table and its caveats, is [REPORT.md](REPORT.md).

## It's a lower bound

Nothing here guesses from code style. A commit counts only if git records an AI tool:

- a `Co-authored-by:` trailer naming the tool (Claude Code, Copilot, Cursor, Codex, Gemini, Devin, Mastra Code, OpenCode, Amp, …);
- a coding agent's bot account as the author (Copilot's coding agent, Devin, Jules, Factory, Open SWE, …);
- an `Assisted-by:`, `Made-with:` or `AI-assisted:` trailer naming a tool or a model (the Linux kernel asks for `Assisted-by:`, and Node.js and llama.cpp contributors use it);
- a marker the tool adds ("Generated with Claude Code", Aider's `aider:` prefix) or a link to an agent session.

Autocomplete, chat copy-paste, tools that add no trailer, AI help mentioned only in prose, and squash-merges that drop
trailers are all invisible.
**0% means "no evidence in the history", not "no AI".**

## What's here

| Path | What it is |
|---|---|
| [REPORT.md](REPORT.md) | Method, findings, what not to claim, known gaps, corrections |
| [repos.mjs](repos.mjs) | The 62 repositories |
| [classify.mjs](classify.mjs) | Loads the commit classifier: CodeArchy's `classifyCommit` |
| [tier1-commits.mjs](tier1-commits.mjs) | Tier 1: every non-merge commit on the default branch since 2023-01-01, per quarter and tool |
| [aggregate.mjs](aggregate.mjs) | Summaries of Tier 1: the trend, the per-repository table |
| [sensitivity.mjs](sensitivity.mjs) | The headline without the AI-tool projects in the sample (`results/sensitivity.json`) |
| [concentration.mjs](concentration.mjs) | How many people use AI tools, and how concentrated it is (counts only) |
| [tier2-lines.mjs](tier2-lines.mjs) | Tier 2: `git blame` on 15 repositories, today's lines last changed in an AI-attributed commit |
| [charts/](charts) | The trend chart and its script |
| [validation/](validation) | The hand validation: labelled samples, the 80-commit agreement check (`agreement.mjs` computes κ), and the ablation (`ablation/ablate.mjs`). See [VALIDATION.md](validation/VALIDATION.md) |
| `results/tier1.json` | Per repository: commits, AI-attributed commits per quarter and tool, and up to 3 example commits per tool (hash, subject, the evidence that matched) |
| `results/summary.json`, `trend-by-quarter.csv`, `repos-2026.csv` | Output of `aggregate.mjs` |
| `results/concentration-2026.json` | Output of `concentration.mjs` |
| `results/tier2.json` | Output of `tier2-lines.mjs` |

**No names or email addresses of people are stored.** People are counted by email in memory only. The example
commits show the tool's own co-author line (for example `Co-authored-by: Copilot <…+Copilot@users.noreply.github.com>`).

## Re-run it

You need Node.js 22.18 or newer, pnpm, git, and a few GB of disk for the clones. Tier 1 clones commits only (`--filter=tree:0`).

```bash
# 1. CodeArchy, whose classifier this uses, built, next to this repository.
#    The results were made with the classifier as merged in PR #102 (commit 8682cd0, released in 2.2.1).
git clone https://github.com/CodeArchy/codearchy.git
(cd codearchy && git checkout 8682cd0 && pnpm install && pnpm build)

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
so move `results/` aside for a fresh run. Every script stops at the same cutoff, commits dated before 27 November 2026;
set `STUDY_UNTIL` (an ISO date) to move it. A commit dated before the cutoff can still reach a default branch later, so a
later clone can add a few commits to past quarters.

## Corrections

If you maintain one of these projects and think a number is wrong, please [open an issue](https://github.com/CodeArchy/ai-authorship-study/issues).
The validation and every correction are at the end of [REPORT.md](REPORT.md#validation-and-corrections). In short: the
classifier as first released counted tool vendors' own staff as their tools (188 commits) and missed conventions such as
`Assisted-by:` (≈7,000 commits). Both are fixed in CodeArchy ([#102](https://github.com/CodeArchy/codearchy/pull/102)),
and these results use the fix.
On 2026-12-02 the median was corrected: for an even number of repositories it had taken the upper of the two middle
values (2026-Q4: 9.3%, first reported as 10.2%). Nothing else changed.

## Cite

Archived on Zenodo: **[10.5281/zenodo.24748480](https://doi.org/10.5281/zenodo.24748480)** (always the latest version;
v1.1.1 is [10.5281/zenodo.24756068](https://doi.org/10.5281/zenodo.24756068)). Or use GitHub's **Cite this repository**
button (from [CITATION.cff](CITATION.cff)).

> Yinusa, I. K. (2026). *AI-attributed commits in 62 popular open-source repositories, 2023–2026: data and scripts*
> (v1.1.1) [Data set]. Zenodo. https://doi.org/10.5281/zenodo.24756068

v1.0.0 ([10.5281/zenodo.24748481](https://doi.org/10.5281/zenodo.24748481)) reported the median incorrectly; use v1.1.0 or later.

## Licence

The scripts are [MIT](LICENSE). The data, charts and report are [CC BY 4.0](LICENSE-DATA.md): use them for anything, with credit.

The classifier is from [CodeArchy](https://github.com/CodeArchy/codearchy), an open-source architecture map whose
Authorship lens shows the same evidence for your own repository.
