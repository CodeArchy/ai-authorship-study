# How much of popular open-source code did AI write? Study report

**Window:** non-merge commits on each default branch dated 2023-01-01 up to 2026-11-27 (exclusive), so history to the end
of 26 November 2026. **Version:** results v2 (2026-12-01), after a hand validation of the classifier changed it. See
*Validation and corrections* at the end. **Repositories:** 62 popular, active projects across JS/TS, Python, Go, Rust,
Ruby, PHP, Java, C# and C/C++ (list in `repos.mjs`). They were chosen for reach, not because they are known to use AI.

## Method

The classifier is CodeArchy's own (`classifyCommit` in `@codearchy/core`, the version in
[CodeArchy PR #102](https://github.com/CodeArchy/codearchy/pull/102)), so the numbers match what its Authorship lens
shows. It credits a commit to an AI tool only from evidence written into git:

- a `Co-authored-by:` trailer naming the tool by its account, its no-reply address, or its name with the vendor's domain
  or a bot account (`Claude <noreply@anthropic.com>`, `Copilot <…+Copilot@users.noreply.github.com>`);
- a coding agent's bot account as the author (`copilot-swe-agent[bot]`, `devin-ai-integration[bot]`);
- a declaration trailer: `Assisted-by:` (the convention of the Linux kernel and Node.js), `Made-with:` or `AI-assisted:`,
  when its value names a tool or a model;
- a marker the tool adds ("Generated with Claude Code", Aider's `aider:`, "Made by [Open SWE]");
- a link to an agent session (`claude.ai/code/session_…`, `chatgpt.com/codex/tasks/…`, Amp threads, OpenCode, Devin, Jules).

Accepted suggestions from AI code reviewers (Copilot, CodeRabbit, Greptile, cubic, Ellipsis, Codeflash) add a co-author
line and count. Reviewers other than Copilot are 1.1% of 2026's AI-attributed commits.

Guards against counting people: names that are also people's names (Claude, Devin, Jules) need the vendor's domain or a
bot account; names that are common words (Amp, Continue, Factory) must be the whole account name; and a co-author on a
vendor's domain counts only if it names the tool or uses a no-reply address, so a vendor's own staff aren't their product.

- **Tier 1 (commits):** every commit in the window, commit-only clones (no source). Dependency and release bots
  (Dependabot, Renovate, github-actions, …) are left out (29,249 commits).
- **Tier 2 (lines):** for 15 of the repos, at the last commit before the cutoff, how many of **today's** lines were last
  changed in an AI-attributed commit (`git blame` on the files AI commits touched, plus a line count of every other file
  the Map indexes).
- **Concentration:** per repo, how many people committing in 2026 have at least one AI-attributed commit, and the share of
  AI commits by the most active person. People were counted in memory only, and **no names or emails were stored**.
- **Shares:** "pooled" is all repos' commits together; "median" is the median repo, over repos with at least 20 commits
  that quarter. A few very active projects pull the pooled number up, so quote both.

## It's a lower bound. Say so every time

Only work that leaves evidence in git is counted. Not counted:
- AI-assisted code committed with no trailer, marker or link (most autocomplete, chat copy-paste, many tools' defaults).
- AI help declared only in prose ("I used Codex to find this"): about 1% of non-attributed 2026 commits in a hand-checked sample.
- Trailers lost when a PR is squash-merged with a rewritten message.
- Lines from an AI commit later reformatted by a person (they count as the person's).
- Projects' own bots whose AI use isn't declared (e.g. `ai-sdk-factory[bot]` in vercel/ai). Counting all of them would add at most about one point to the 2026 share.

So a **0% does not mean a project doesn't use AI**. It means none of its history says so. Some projects forbid the trailers.

## Findings

### 1. AI-attributed commits went from ~0 to more than a quarter of all commits in two years

| Quarter | Repos active | Commits | AI-attributed | Share (pooled) | Median repo | Repos with any |
|---|---:|---:|---:|---:|---:|---:|
| 2024-Q4 | 59 | 45,668 | 6 | 0.01% | 0% | 3 |
| 2025-Q1 | 59 | 49,600 | 56 | 0.1% | 0% | 12 |
| 2025-Q2 | 60 | 49,469 | 401 | 0.8% | 0% | 22 |
| 2025-Q3 | 60 | 54,658 | 1,260 | 2.3% | 0.1% | 30 |
| 2025-Q4 | 61 | 53,798 | 1,929 | 3.6% | 0.7% | 40 |
| 2026-Q1 | 62 | 66,548 | 7,113 | 10.7% | 3.7% | 54 |
| 2026-Q2 | 61 | 67,705 | 9,723 | 14.4% | 5.4% | 54 |
| 2026-Q3 | 60 | 80,737 | 17,289 | 21.4% | 8.6% | 55 |
| 2026-Q4* | 60 | 65,966 | 18,925 | **28.7%** | **10.2%** | 50 |

\* to 26 November. Full table: `results/trend-by-quarter.csv`. 2023 had 2 AI-attributed commits (Aider, in LiteLLM); 2024 had 9.

- **2026 so far:** 53,054 of 280,987 commits (**18.9%**) carry AI evidence. 50 of the 62 repos are at 1% or more, and 23 are at 10% or more.
- **Pooled vs typical.** A few very active projects with heavy agent use (VS Code, .NET, n8n, LiteLLM, Home Assistant)
  pull the pooled share up. The **median** project is at about **10%** in the latest quarter. Quote both.
- Commit volume grew too: 2026-Q3 had 48% more commits than 2025-Q3 across the same projects.

### 2. Two tools account for almost three quarters of it

AI-attributed commits in 2026 by tool: **Claude Code 40.8%**, **GitHub Copilot 32.4%** (coding agent, accepted review
suggestions, Autofix), Devin 10.5% (almost all in LiteLLM), Mastra Code 7.0% (in Mastra's own repo), Cursor 4.1%,
OpenAI Codex 1.7%; every other tool is under 1% (OpenCode, Greptile, Gemini, Pi, CodeRabbit, cubic, Amp, Continue, Factory, …).
Tool names come from the trailer: an `Assisted-by:` naming only a model ("openai:gpt-5.5") counts as "an AI tool" (0.4%).

Each ecosystem tends to have one tool: Microsoft's repos (VS Code, TypeScript, .NET runtime, ASP.NET Core) are almost all Copilot. Elsewhere it's mostly Claude Code.

### 3. Where it's highest (2026, share of commits)

| Repository | AI share 2026 | Main tools |
|---|---:|---|
| pandas-dev/pandas | 58.0% | Claude Code |
| dotnet/runtime | 53.8% | Copilot |
| microsoft/vscode | 46.0% | Copilot |
| mastra-ai/mastra | 40.5% | Mastra Code, Claude Code, Devin |
| n8n-io/n8n | 39.4% | Claude Code, Cursor, cubic |
| dotnet/aspnetcore | 39.3% | Copilot |
| continuedev/continue | 36.5% | Claude Code, Continue |
| BerriAI/litellm | 34.3% | Devin, Claude Code, Cursor |
| storybookjs/storybook | 30.1% | Claude Code |
| gohugoio/hugo | 23.5% | Claude Code |
| microsoft/TypeScript | 23.4% | Copilot |
| vitest-dev/vitest | 23.3% | Claude Code, Codex, OpenCode |
| home-assistant/core | 22.4% | Claude Code, Copilot |
| nodejs/node | 21.7% | Codex, OpenCode, Claude Code (almost all via `Assisted-by:`) |

At the other end, under 1% in 2026: rust-lang/rust, angular, tokio, terraform, kubernetes, fastapi, golang/go, ollama,
pydantic; and 0 in Vue, Django and Spring Boot. All 62 are in `results/repos-2026.csv`.

### 4. It's concentrated in a few people

- Across the 62 repos, **16.9%** of the people who committed in 2026 have at least one AI-attributed commit (each person
  counted once per repo they contribute to).
- In the 41 repos with 50 or more AI commits in 2026, the single most active person made a **median 36%** of them, and in
  **13 repos one person made over half**. In some projects it's a maintainer's daily tool; in others (VS Code, n8n,
  Home Assistant) it's spread across hundreds of contributors.

### 5. How much of today's code came from AI commits (Tier 2)

**Being re-run with the corrected classifier at the 26 November cutoff.** The v1 figures (median 9.8% of today's lines,
pooled 22.4%) will be replaced here.

## What not to claim

- Not "X% of code is AI-written". Say "X% of commits carry evidence of an AI tool" or "X% of today's lines were last changed in a commit an AI tool co-authored".
- Not "project Y doesn't use AI". Say "no evidence in its history".
- No individual names, ever. The concentration numbers are anonymous on purpose.
- Not a quality judgement: the study says nothing about whether AI-attributed code is better or worse.

## Validation and corrections

The classifier was checked by hand before these results were published (labels by an AI assistant under the author's
direction; an independent check by the author is in progress).

**Round 1, the classifier as released in CodeArchy ≤ 2.2.0:**
- **Vendor staff counted as tools (188 commits).** A co-author on a tool vendor's domain was credited to the tool even
  when it was a person: 185 commits in cline/cline (16 people at `cline.bot`) and 3 in BerriAI/litellm (one person at `all-hands.dev`).
- **Missed conventions (≈7,000 commits).** `Assisted-by:` trailers (Node.js, llama.cpp: ≈1,430), Mastra Code (≈3,150),
  `Made-with: Cursor` (426), agent session links (≈300), and agents and AI reviewers the classifier didn't know.
- Precision on a random 400 attributed commits was 400/400 apart from these.

**Round 2, the classifier used here:** precision 400/400 on a fresh random sample (95% CI 99.05–100%); a review of all 335
distinct evidence patterns over 56,723 attributed commits found 5 false positives and 116 uncertain (101 of them one
identity, "Cline Evaluation", in Cline's repo). Recall: in a fresh random 400 non-attributed 2026 commits, 1 structured
trace was missed (`Co-authored-by: Warp`, twice in the whole data) and 3 declared AI help in prose only, so ≈98.9% of
structured traces are found (≈96% of all declarations).

**What changed (same commits, three classifiers):**

| | As released (≤2.2.0) | + staff fix | As used (v2) |
|---|---:|---:|---:|
| 2026-Q4 pooled | 25.7% | 25.7% | **28.7%** |
| 2026-Q4 median repo | 5.2% | 4.6% | **10.2%** |
| 2026, all commits | 16.6% | 16.5% | **18.9%** |
| nodejs/node, 2026 | 0.5% | 0.5% | **21.7%** |
| ggml-org/llama.cpp, 2026 | 0.7% | 0.7% | 11.7% |
| mastra-ai/mastra, 2026 | 10.0% | 10.0% | 40.5% |
| cline/cline, 2026 | 9.0% | 5.4% | 6.8% |

An earlier version of this report (first published 2026-12-01) used the released classifier, with history up to each
repo's head on 26 November; the correction on 2026-12-01 first removed the vendor-staff commits only. Both are superseded by v2.
