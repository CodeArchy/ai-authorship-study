# Classifier validation (2026-12-01)

Window: non-merge commits on the default branch, dated 2023-01-01 to 2026-11-27 (exclusive), maintenance bots excluded
(the same filter as Tier 1). Labels were made by Claude (an AI assistant) under the author's direction. The
second-rater check is `agreement-independent.csv` (below). Files with people's names stay out of this folder: only
commit hashes and labels are stored here.

**What a label means.** "ai-trace" = the commit's metadata records an AI tool's involvement (a co-author line, bot
author, declaration trailer, marker or session link written by or for the tool). It does **not** mean "the code was
written by AI": that can't be checked from metadata. Precision and recall here are about traces, the thing the study measures.

## Round 1: the classifier as released (CodeArchy ≤ 2.2.0)

| | Result |
|---|---|
| Distinct evidence patterns, all reviewed | 109, over 49,256 attributed commits |
| False positives found | **185 + 3 commits: a vendor's own staff counted as the tool** (cline.bot, all-hands.dev), found by audit before round 1; 3 more (a person's account named `cline-test`) |
| Precision, random 400 attributed | 400/400 (95% Wilson CI 99.05–100%) |
| Recall sample, random 400 non-attributed 2026 commits | **11 missed traces** (2.75%) + 6 uncertain: Mastra Code (7), `Assisted-by:` (2), `Made-with: Cursor` (1), a Claude Code session link (1) → `round1/recall-sample.csv` |
| Exhaustive sweep of all non-attributed commits | ≈7,000 missed traces: Mastra Code ≈3,150, `Assisted-by:` ≈1,430 (Node.js, llama.cpp), `Made-with: Cursor` 426, session links ≈300, Continue ≈230, Factory ≈160, OpenCode, Amp; AI reviewers' accepted suggestions ≈1,065 |

Effect of the round-1 gaps on headline numbers (v1 → v2, below): 2026-Q4 pooled 25.7% → 28.7%, median repository
4.5% → 9.3% (true median; first reported as 4.6% → 10.2%, see REPORT.md's 2026-12-02 correction), Node.js 2026 0.5% → 21.7%, llama.cpp 0.7% → 11.7%.

## Changes (CodeArchy PR #102)

1. A co-author on a vendor's domain counts only when it names the tool or uses a no-reply address.
2. New traces: `Assisted-by:`, `Made-with:`, `AI-assisted:` trailers; session links (Claude Code, Codex, Amp, OpenCode,
   Devin, Jules); "Made by [Open SWE]".
3. New tools: Mastra Code, OpenCode, Amp, Continue, Factory, Open SWE; AI reviewers CodeRabbit, Greptile, cubic,
   Ellipsis, Codeflash. Common-word names (Factory, Amp, Continue) must be the whole account name. That rule was added after
   `ai-sdk-factory[bot]` (Vercel's own bot, 495 commits in vercel/ai) matched "factory".

## Round 2: the final classifier (results v2)

| | Result |
|---|---|
| Attributed commits | 56,723; 335 distinct evidence patterns, all reviewed |
| Exhaustive review | **5 false positives** (2 × `mastra-platform <noreply@mastra.ai>`, Mastra's platform bot; 3 × `cline-test` on a person's account); **116 uncertain** (101 × "Cline Evaluation <cline@example.com>"; 15 × a person's name on a tool's address, e.g. `<noreply@anthropic.com>`) |
| Precision, random 400 (fresh sample) | **400/400** (CI 99.05–100%); 377 co-author trailers, 14 declaration trailers, 7 bot authors, 2 markers. Every co-author line sits in a trailer block or a squash-merge list |
| Precision bounds over the population | 99.99% if uncertain = correct; 99.79% if uncertain = wrong |
| Recall sample, fresh random 400 non-attributed 2026 | **1 missed structured trace** (`Co-authored-by: Warp <agent@warp.dev>`: 2 in the whole dataset) → 0.25% (CI 0.04–1.40%); **3 prose declarations** ("prepared with AI assistance (Claude, Codex)", "used Gemini to assist", "used Codex to find an optimization") → all declared 1.0% (CI 0.39–2.54%); 4 uncertain bot co-authors |
| Estimated recall, 2026 | structured traces: 53,050 / (53,050 + ≈570) ≈ **98.9%** (CI ≈ 94.3–99.8%); all declarations incl. prose ≈ **95.9%** (CI ≈ 90.2–98.4%) |
| Sensitivity: unverified bots excluded | `ai-sdk-factory` (vercel/ai), `linear-code` (n8n), `grafana-assistant-ops`, `dane-ai-mastra`, `robobun`, `divybot`, `zaniebot`: ≤ 668 co-authored + ≤ 2,160 authored commits in 2026 → at most ≈ +1.0 point on the 2026 share (18.9%) |

## Agreement check (2026-12-02)

The agreement sheet has 80 commits in random order: 40 from the precision sample, all 8 flagged recall items, and 32
random "no-trace" recall items. Open each link, label it `ai-trace`, `no-trace` or `uncertain` by the definition above,
**without** looking at `agreement-key.json` (hidden from the author while labelling). `agreement.mjs` computes Cohen's κ.

**First pass (2026-12-02): 44 ai-trace, 36 uncertain, 0 no-trace.** κ = 0.31, but it doesn't measure agreement:
"uncertain" was used for "I couldn't prove there's nothing", and with no `no-trace` labels κ can't be computed
meaningfully. Second pass: relabel only the `uncertain` rows with this guide.

**Second pass (2026-12-02), the result used in the paper.** Row 14's link had been overwritten by row 13's during
editing, so 79 usable items. Row 76 keeps its first-pass label (its content was discussed before the second pass).

| | |
|---|---|
| Identical labels | 70/79 = 88.6%, Cohen's κ = **0.79** (3 categories; prose-only declarations counted as `uncertain`, per the guide) |
| Both raters certain | 70/71 identical, κ = **0.97** |
| Sensitivity: prose as ai-trace / no-trace | κ = 0.81 / 0.83 |

Disagreements and adjudication (the κ above uses the independent labels, not these):

| Row | Classifier label | Author | Adjudicated |
|---|---|---|---|
| 5 n8n | no-trace | ai-trace | **no-trace**: no AI line; the commit is *about* n8n's AI feature |
| 11 bun (`robobun`), 75 uv (`zaniebot`) | uncertain | ai-trace | **uncertain**: profiles say only "Really busy" / "A bot for @zanieb" |
| 68 deno (`divybot`) | uncertain | no-trace | **uncertain**: a bot co-author line ("@littledivy's bot") |
| 55 mastra (`daneatmastra`) | uncertain | no-trace | **ai-trace**: the profile says "Dane - AI (Mastra) … your AI assistant and coding companion". A missed agent; already inside the unverified-bots bound |
| 31 uv, 56 rust | prose | no-trace | prose-only (not a structured trace) |
| 71 dotnet | prose | ai-trace | prose-only (not a structured trace) |
| 76 node | ai-trace | uncertain | **ai-trace**: `Assisted-by: GitHub Copilot` |

**After discussion (2026-12-02).** The author then revised 7 labels (rows 5, 11, 31, 56, 68, 71, 76), all towards
the adjudicated answer: 77/79 now agree (κ 0.95). This is a consensus, not an independent rating, so the paper's
agreement figure stays at κ = 0.79 and the consensus is reported separately. Still different: row 55 (Dane: author
no-trace, adjudicated ai-trace) and row 75 (`zaniebot`: author ai-trace, classifier uncertain).
`agreement-independent.csv` keeps the independent second-pass labels (`agreement-after-discussion.csv` holds the consensus).
Row 14 still points at row 13's commit.

**How to label one commit (about 30 seconds each).** On the commit page, expand the full message (the `…` button)
and look at the author and the lines at the bottom. Look only at this commit, not the repo or its pull request.

- `ai-trace` if **any** of these is there:
  - a `Co-authored-by:`, `Assisted-by:`, `Made-with:` or `AI-assisted:` line naming an AI tool or AI bot (Claude, Copilot, Cursor, Codex, Gemini, …);
  - the author is an AI agent's bot account (e.g. `copilot-swe-agent[bot]`);
  - a marker such as "🤖 Generated with Claude Code";
  - a link to an agent session (claude.ai/code/session_…, chatgpt.com/codex/tasks/…).
- `no-trace` if **none** of these is there. That's the normal answer: most commits have no such line. What the code
  is *about* doesn't count (a commit adding an AI feature, written by a person, is `no-trace`).
- `uncertain` **only** if there is such a line but you can't tell whether it's an AI tool (e.g. a co-author bot with
  a name you don't recognise), or the only mention is a sentence in the message ("I used Gemini to help"): write it in `note`.

## Files

- `precision-sample.csv`, `recall-sample.csv`: round 2 labels (`round1/`: round 1). Commit hashes and labels only.
- `agreement-independent.csv`: the author's independent labels (second pass) for the 80-commit check: **the paper's κ**.
  `agreement-after-discussion.csv`: the same sheet after discussing disagreements (not independent).
  `agreement-key.json`: which sample row each sheet row comes from (it was hidden from the author while labelling).
  `node validation/agreement.mjs` recomputes κ.
- `ablation/`: `v0.ts` (CodeArchy 2.2.0's classifier), `v1.ts` (v0 + the vendor-staff fix), `ablation.json` (per
  repository and quarter: commits and attributions under v0, v1, v2) and `ablate.mjs`, which rebuilds the ablation table
  from it, or from the clones.
- `extract.mjs` (round 1, per-repo original heads), `extract2.mjs` (round 2, fixed window): how the samples were drawn
  (seeded: 20261201). They read the study's clones and write samples to a folder you choose.
