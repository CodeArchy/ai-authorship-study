# How much of popular open-source code did AI write? Study report

**Window:** non-merge commits on each default branch dated 2023-01-01 up to 2026-11-27 (exclusive), so history to the end
of 26 November 2026. **Version:** results v2 (2026-12-01), after a hand validation of the classifier changed it. See
*Validation and corrections* at the end. **Repositories:** 62 popular, active projects across JS/TS, Python, Go, Rust,
Ruby, PHP, Java, C# and C/C++ (list in `repos.mjs`). They were chosen for reach, not because they are known to use AI.

## Method

The classifier is CodeArchy's own (`classifyCommit` in `@codearchy/core`, the version merged in
[CodeArchy PR #102](https://github.com/CodeArchy/codearchy/pull/102), commit `8682cd0`), so the numbers match what its Authorship lens
shows. It credits a commit to an AI tool only from evidence written into git:

- a `Co-authored-by:` trailer naming the tool by its account, its no-reply address, or its name with the vendor's domain
  or a bot account (`Claude <noreply@anthropic.com>`, `Copilot <…+Copilot@users.noreply.github.com>`);
- a coding agent's bot account as the author (`copilot-swe-agent[bot]`, `devin-ai-integration[bot]`);
- a declaration trailer: `Assisted-by:` (the Linux kernel's convention, also used by Node.js and llama.cpp contributors), `Made-with:` or `AI-assisted:`,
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
| 2025-Q3 | 60 | 54,658 | 1,260 | 2.3% | 0.04% | 30 |
| 2025-Q4 | 61 | 53,798 | 1,929 | 3.6% | 0.7% | 40 |
| 2026-Q1 | 62 | 66,548 | 7,113 | 10.7% | 3.4% | 54 |
| 2026-Q2 | 61 | 67,705 | 9,723 | 14.4% | 5.4% | 54 |
| 2026-Q3 | 60 | 80,737 | 17,289 | 21.4% | 7.3% | 55 |
| 2026-Q4* | 60 | 65,966 | 18,925 | **28.7%** | **9.3%** | 50 |

\* to 26 November. Full table: `results/trend-by-quarter.csv`. 2023 had 2 AI-attributed commits (Aider, in LiteLLM); 2024 had 9.

- **2026 so far:** 53,054 of 280,987 commits (**18.9%**) carry AI evidence. (The quarterly table leaves out repository-quarters with fewer than 20 commits, 31 commits and 4 AI-attributed in 2026, so its rows sum to 280,956 and 53,050.) 50 of the 62 repos are at 1% or more, and 23 are at 10% or more.
- **Pooled vs typical.** A few very active projects with heavy agent use (VS Code, .NET, n8n, LiteLLM, Home Assistant)
  pull the pooled share up. The **median** project is at about **9%** in the latest quarter. Quote both.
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
pydantic; 1 commit in Spring Boot; and none in Vue or Django. All 62 are in `results/repos-2026.csv`.

### 4. It's concentrated in a few people

- Across the 62 repos, **16.9%** of the people who committed in 2026 have at least one AI-attributed commit (each person
  counted once per repo they contribute to).
- In the 41 repos with 50 or more AI commits in 2026, the single most active person made a **median 36%** of them, and in
  **13 repos one person made over half**. In some projects it's a maintainer's daily tool; in others (VS Code, n8n,
  Home Assistant) it's spread across hundreds of contributors.

### 5. How much of today's code came from AI commits (Tier 2)

For 15 of the repos: of the lines in the files the Map indexes at each repo's last commit before the cutoff, how many
were last changed in an AI-attributed commit. That's 40.5 million lines.

| Repository | Today's lines | From AI commits | Share | Main tools | Commit share 2026 (Tier 1) |
|---|---:|---:|---:|---|---:|
| microsoft/vscode | 5,645,970 | 2,621,193 | **46.4%** | Copilot, Claude Code | 46.0% |
| prisma/prisma | 1,490,951 | 669,435 | **44.9%** | Claude Code, Cursor | 10.9% |
| BerriAI/litellm | 5,368,016 | 2,017,460 | **37.6%** | Devin, Claude Code | 34.3% |
| n8n-io/n8n | 5,402,786 | 1,872,107 | **34.7%** | Claude Code, Cursor | 39.4% |
| storybookjs/storybook | 767,632 | 212,218 | 27.6% | Claude Code, Cursor | 30.1% |
| pandas-dev/pandas | 765,654 | 143,856 | 18.8% | Claude Code | 58.0% |
| home-assistant/core | 4,456,275 | 692,139 | 15.5% | Claude Code, Copilot | 22.4% |
| grafana/grafana | 3,575,438 | 381,329 | 10.7% | Claude Code, Cursor | 14.6% |
| oven-sh/bun | 6,437,071 | 538,446 | 8.4% | Claude Code, Cursor | 11.0% |
| denoland/deno | 1,407,987 | 81,700 | 5.8% | Claude Code, Copilot | 15.6% |
| vercel/next.js | 2,491,013 | 60,966 | 2.4% | Claude Code, Cursor | 6.3% |
| python/cpython | 1,204,729 | 26,574 | 2.2% | Claude Code, Copilot | 9.5% |
| rails/rails | 616,581 | 9,167 | 1.5% | Claude Code, Copilot | 10.0% |
| facebook/react | 822,689 | 6,951 | 0.8% | Claude Code, Amp | 8.8% |
| expressjs/express | 22,046 | 3 | 0.0% | Cursor | 8.2% |
| **All 15 (pooled)** | **40,474,838** | **9,333,544** | **23.1%** | | |

- **Median repo: 10.7%** of today's lines were last changed in an AI-attributed commit. Pooled it's 23.1%, or **19.3% without VS Code**. Quote the median with the pooled figure, as in finding 1.
- **It's recent.** 95% of these lines come from 2026 commits and the rest from 2025.
- **By tool (share of AI lines):** Claude Code 46%, Copilot 31%, Devin 16% (almost all LiteLLM), Cursor 5%, cubic 2%.
- **Lines and commits don't track each other.**
  - Where AI commits are small fixes and tests, the share of lines is much lower than the share of commits: pandas 19% of lines vs 58% of 2026 commits, cpython 2% vs 9%, Deno 6% vs 16%, Rails 1.5% vs 10%. Older code that nobody has touched also dilutes the line share.
  - Where AI commits rewrite whole areas, the line share is higher. prisma is 45% of lines vs 11% of commits: its `main` has a fresh history from October 2025, and its AI-attributed commits since 2026-Q3 changed much of that code.
- **VS Code's 46% is real, but read it carefully.**
  - Most of VS Code's squash-merged PRs carry `Co-authored-by: Copilot`, the coding agent's account.
  - A squash commit counts as co-authored for every line in it, even when Copilot wrote only part of the PR.
  - So this measures "last changed in a commit Copilot co-authored", not "written by Copilot". The same applies to every repo that squash-merges.
- **Same lower bound as Tier 1.** Lines from an AI commit that a person later touched (even to reformat them) count as the person's. A file renamed after its AI commit isn't blamed. Lines older than 2025-01-01 count as "before 2025".
- 0 files failed `git blame`. Clones carry history since 2025-01-01, except prisma, whose whole history is newer, so it was cloned in full.
- Compared with v1, the corrected classifier moved Tier 2 little (median 9.8% → 10.7%): the repos it changed most (Node.js, Mastra, llama.cpp) aren't among these 15.

## What not to claim

- Not "X% of code is AI-written". Say "X% of commits carry evidence of an AI tool" or "X% of today's lines were last changed in a commit an AI tool co-authored".
- Not "project Y doesn't use AI". Say "no evidence in its history".
- No individual names, ever. The concentration numbers are anonymous on purpose.
- Not a quality judgement: the study says nothing about whether AI-attributed code is better or worse.
- Not "open source as a whole". The 62 are popular projects, and 13 of them build AI or LLM tools (Cline, Continue,
  Codex, Gemini CLI, Mastra, LiteLLM, Ollama, LangChain, LlamaIndex, Vercel AI SDK, llama.cpp, Open WebUI,
  Transformers). They move the headline little: without them, 2026-Q4 is 30.3% pooled and 8.4% median (all 62: 28.7%
  and 9.3%); without Cline, Continue, Codex, Gemini CLI, Mastra, LiteLLM and Ollama alone, 28.3% and 9.3%. (`sensitivity.mjs` → `results/sensitivity.json`.)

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
| 2026-Q4 median repo | 4.9% | 4.5% | **9.3%** |
| 2026, all commits | 16.6% | 16.5% | **18.9%** |
| nodejs/node, 2026 | 0.5% | 0.5% | **21.7%** |
| ggml-org/llama.cpp, 2026 | 0.7% | 0.7% | 11.7% |
| mastra-ai/mastra, 2026 | 10.0% | 10.0% | 40.5% |
| cline/cline, 2026 | 9.0% | 5.4% | 6.8% |

An earlier version of this report (first published 2026-12-01) used the released classifier, with history up to each
repo's head on 26 November; the correction on 2026-12-01 first removed the vendor-staff commits only. Both are superseded by v2.

**Correction, 2026-12-02: the median.** With an even number of repositories, `aggregate.mjs` took the upper of the two
middle values instead of their mean. The true median is a little lower: 2026-Q4 **9.3%** (was reported as 10.2%), and
4.9% / 4.5% for the earlier classifiers (reported as 5.2% / 4.6%). Pooled shares, per-repository shares and every other
number are unchanged. Found while reviewing the paper.
