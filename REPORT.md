# How much of popular open-source code did AI write? Study report

**Run:** 2026-11-26/27, history up to 2026-11-26. **Corrected:** 2026-12-01 (see *Corrections* at the end). **Repositories:** 62 popular, active projects across JS/TS, Python,
Go, Rust, Ruby, PHP, Java, C# and C/C++ (list in `repos.mjs`). They were chosen for reach, not because they are known to use AI.

**Method:** CodeArchy's own engine, so the numbers match what the Authorship lens shows:
- `classifyCommit` (`@codearchy/core`) credits a commit to an AI tool from the evidence the tools leave in git:
  `Co-authored-by:` trailers naming an AI tool (by its account or email), coding agents' bot accounts as authors, and tool
  markers ("Generated with Claude Code", Aider's `aider:`). Names that are also people's names (Claude, Devin, Jules) only
  count with the vendor's email or a bot account.
- **Tier 1 (commits):** every non-merge commit on the default branch since 2023-01-01. Commit-only clones, no source.
  Dependency and release bots (Dependabot, Renovate, github-actions, …) are left out of the denominator (29,247 commits).
- **Tier 2 (lines):** for 15 of the repos, how many of **today's** lines were last changed in an AI-attributed commit
  (`git blame` on the files AI commits touched, plus a line count of every other file the Map indexes).
- **Concentration:** per repo, how many people committing in 2026 have at least one AI-attributed commit, and the share of
  AI commits by the most active person. People were counted in memory only, and **no names or emails were stored**.

**Re-run it:** `node tier1-commits.mjs <dir>`, `node aggregate.mjs`, `node tier2-lines.mjs <dir>`,
`node concentration.mjs <dir>`. Results are in `results/` (JSON + CSV).

## It's a lower bound. Say so every time

Only work that leaves evidence in git is counted. Not counted:
- AI-assisted code committed without a trailer (most autocomplete, chat copy-paste, many tools' defaults).
- Trailers lost when a PR is squash-merged with a rewritten message.
- Lines from an AI commit later reformatted by a person (they count as the person's).

So a **0% does not mean a project doesn't use AI**. It means none of its history says so.
Projects with 0 in 2026 (Vue, Angular, Django) may simply squash or word commits differently.

## Findings

### 1. AI-attributed commits went from ~0 to a quarter of all commits in two years

| Quarter | Repos active | Commits | AI-attributed | Share (pooled) | Median repo | Repos with any |
|---|---:|---:|---:|---:|---:|---:|
| 2024-Q4 | 59 | 45,668 | 6 | 0.01% | 0% | 3 |
| 2025-Q1 | 59 | 49,600 | 19 | 0.04% | 0% | 10 |
| 2025-Q2 | 60 | 49,469 | 293 | 0.6% | 0% | 21 |
| 2025-Q3 | 60 | 54,658 | 984 | 1.8% | 0% | 29 |
| 2025-Q4 | 61 | 53,798 | 1,529 | 2.8% | 0.6% | 40 |
| 2026-Q1 | 62 | 66,535 | 6,138 | 9.2% | 2.7% | 54 |
| 2026-Q2 | 61 | 67,697 | 8,547 | 12.6% | 4.8% | 52 |
| 2026-Q3 | 60 | 80,720 | 14,816 | 18.4% | 4.9% | 54 |
| 2026-Q4* | 60 | 65,694 | 16,855 | **25.7%** | 4.6% | 48 |

\* to 26 November. Full table: `results/trend-by-quarter.csv`. 2023 had no AI-attributed commits at all.

- **2026 so far:** 46,360 of 280,677 commits (**16.5%**) carry AI evidence. 48 of the 62 repos are at 1% or more, and 20 are at 10% or more.
- **Pooled vs typical.** The pooled share is pulled up by a few very active projects with heavy agent use (VS Code,
  .NET, n8n, LiteLLM, Home Assistant). The **median** project is at about **5%**. Quote both.
- Commit volume grew too: 2026-Q3 had 50% more commits than 2025-Q3 across the same projects.

### 2. Two tools account for over 80% of it

AI-attributed commits in 2026 by tool: **Claude Code 45%**, **GitHub Copilot 37%** (coding agent, review suggestions,
Autofix), Devin 12% (almost all in one project), Cursor 4%, OpenAI Codex 1%, Gemini 0.5%, Cline 0.1%.

Each ecosystem tends to have one tool: Microsoft's repos (VS Code, TypeScript, .NET runtime, ASP.NET Core) are almost all Copilot. Elsewhere it's mostly Claude Code.

### 3. Where it's highest (2026, share of commits)

| Repository | AI share 2026 | Main tool |
|---|---:|---|
| pandas-dev/pandas | 58% | Claude Code |
| dotnet/runtime | 54% | Copilot |
| microsoft/vscode | 46% | Copilot |
| dotnet/aspnetcore | 39% | Copilot |
| n8n-io/n8n | 38% | Claude Code |
| BerriAI/litellm | 32% | Devin, Claude Code |
| continuedev/continue | 29% | Claude Code |
| storybookjs/storybook | 29% | Claude Code |
| gohugoio/hugo | 24% | Claude Code |
| microsoft/TypeScript | 23% | Copilot |
| home-assistant/core | 22% | Claude Code, Copilot |

At the other end, near 0% in 2026: rust-lang/rust, kubernetes, golang/go, tokio, terraform, fastapi, ollama, node, and 0 in Vue, Angular, Django.
All 62 are in `results/repos-2026.csv`.

### 4. It's concentrated in a few people

- Across the 62 repos, **14.6%** of the people who committed in 2026 have at least one AI-attributed commit (each person
  counted once per repo they contribute to).
- In the 37 repos with 50 or more AI commits in 2026, the single most active person made a **median 36%** of them, and in
  **13 repos one person made over half**. In some projects it's a maintainer's daily tool; in others (VS Code, n8n,
  Home Assistant) it's spread across hundreds of contributors.

### 5. How much of today's code came from AI commits (Tier 2)

For 15 of the repos: of the lines in the files the Map indexes **today**, how many were last changed in an AI-attributed
commit. Measured 2026-11-27 at each repo's current `main`. That's 40.5 million lines.

| Repository | Today's lines | From AI commits | Share | Main tool | Commit share 2026 (Tier 1) |
|---|---:|---:|---:|---|---:|
| microsoft/vscode | 5,646,231 | 2,621,391 | **46.4%** | Copilot | 45.9% |
| prisma/prisma | 1,496,200 | 669,898 | **44.8%** | Claude Code | 10.6% |
| BerriAI/litellm | 5,368,253 | 1,980,871 | **36.9%** | Devin, Claude Code | 31.8% |
| n8n-io/n8n | 5,402,786 | 1,768,380 | **32.7%** | Claude Code | 38.4% |
| storybookjs/storybook | 767,637 | 205,317 | 26.7% | Claude Code | 29.2% |
| pandas-dev/pandas | 765,654 | 143,856 | 18.8% | Claude Code | 58.0% |
| home-assistant/core | 4,456,275 | 690,400 | 15.5% | Claude Code, Copilot | 22.4% |
| grafana/grafana | 3,575,965 | 350,168 | 9.8% | Claude Code | 13.4% |
| oven-sh/bun | 6,437,612 | 453,549 | 7.0% | Claude Code | 10.9% |
| denoland/deno | 1,407,987 | 81,599 | 5.8% | Claude Code | 15.6% |
| vercel/next.js | 2,491,013 | 59,869 | 2.4% | Claude Code | 6.2% |
| python/cpython | 1,204,729 | 26,543 | 2.2% | Claude Code | 9.4% |
| rails/rails | 616,581 | 8,764 | 1.4% | Claude Code | 9.3% |
| facebook/react | 822,689 | 6,330 | 0.8% | Claude Code | 8.6% |
| expressjs/express | 22,046 | 3 | 0.0% | Cursor | 8.2% |
| **All 15 (pooled)** | **40,481,658** | **9,066,938** | **22.4%** | | |

- **Median repo: 9.8%** of today's lines were last changed in an AI-attributed commit. Pooled it's 22.4%, or **18.5% without VS Code**. Quote the median with the pooled figure, as in finding 1.
- **It's recent.** 96% of these lines come from 2026 commits and the rest from 2025.
- **By tool (share of AI lines):** Claude Code 47%, Copilot 32%, Devin 16% (almost all LiteLLM), Cursor 5%.
- **Lines and commits don't track each other.**
  - Where AI commits are small fixes and tests, the share of lines is much lower than the share of commits: pandas 19% of lines vs 58% of 2026 commits, cpython 2% vs 9%, Deno 6% vs 16%. Older code that nobody has touched also dilutes the line share.
  - Where AI commits rewrite whole areas, the line share is higher. prisma is 45% of lines vs 11% of commits: its `main` has a fresh history from October 2025, and its AI-attributed commits since 2026-Q3 (about 60% of them) changed much of that code.
- **VS Code's 46% is real, but read it carefully.**
  - Most of VS Code's squash-merged PRs carry `Co-authored-by: Copilot`, the coding agent's account.
  - A squash commit counts as co-authored for every line in it, even when Copilot wrote only part of the PR.
  - So this measures "last changed in a commit Copilot co-authored", not "written by Copilot". The same applies to every repo that squash-merges.
- **Same lower bound as Tier 1.** Lines from an AI commit that a person later touched (even to reformat them) count as the person's. A file renamed after its AI commit isn't blamed. Lines older than 2025-01-01 count as "before 2025".
- 0 files failed `git blame`. Clones carry history since 2025-01-01, except prisma, whose whole history is newer, so it was cloned in full. `tier2-lines.mjs` now handles a clone without a shallow file.

## What not to claim

- Not "X% of code is AI-written". Say "X% of commits carry evidence of an AI tool" or "X% of today's lines were last changed in a commit an AI tool co-authored".
- Not "project Y doesn't use AI". Say "no evidence in its history".
- No individual names, ever. The concentration numbers are anonymous on purpose.
- Not a quality judgement: the study says nothing about whether AI-attributed code is better or worse.

## Known gaps in the method (to fix in the product too)

- An Aider co-author line naming a Gemini model (`aider (vertex_ai/gemini-2.5-pro) <aider@aider.chat>`) was credited to
  Gemini, because `gemini` was matched before Aider's email domain (1 commit, in BerriAI/litellm). Fixed in CodeArchy 2.2.0 (#95),
  and the corrected results use the fix.
- "Copilot" includes Copilot Autofix and accepted review suggestions, as well as the coding agent. All of them are AI-written code, but they are different kinds of use.

## Corrections

**2026-12-01: tool vendors' staff were counted as their tool (188 commits).** CodeArchy's classifier (v2.1.x–2.2.0)
credited a co-author to a tool when the email was on the tool vendor's domain, even when the name didn't name the tool.
That also matched the vendor's own people co-authoring with their work address: 185 commits in cline/cline (16 people at
`cline.bot`) and 3 in BerriAI/litellm (one person at `all-hands.dev`, 2024-Q4). An audit of every AI-attributed commit
in all 62 repositories found no other case.

`classify.mjs` now requires a co-author on a vendor domain to name the tool (every real tool trailer in the study does,
e.g. `Cursor Agent <cursoragent@cursor.com>`). cline/cline and BerriAI/litellm were re-run with it on the same history
(up to each repository's original head), so every other repository's numbers are unchanged. What moved:

| | Before | After |
|---|---:|---|
| cline/cline, AI-attributed commits since 2023 | 494 | 316 (its own agent accounts, "Cline Evaluation", "Cline Agent", `cline-cloud[bot]`, still count) |
| cline/cline, 2026 share | 9.0% | 5.4% |
| All repos, 2026 | 46,482 (16.6%) | 46,360 (16.5%) |
| Median repo, 2026-Q4 | 5.2% | **4.6%** |
| Median repo, 2026-Q2 | 5.0% | 4.8% |
| People with an AI-attributed commit, 2026 | 14.7% | 14.6% |
| 2024-Q4 AI-attributed commits / repos with any | 9 / 4 | 6 / 3 |

The headline numbers (from ~0% to 25.7% pooled, median "about 5%", two tools over 80%, 13 repos where one person made
over half) are unchanged. Tier 2 isn't affected: cline/cline wasn't in it, and LiteLLM's three commits are from 2024.

