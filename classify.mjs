/**
 * CodeArchy's commit classifier (`classifyCommit` in @codearchy/core), from the CodeArchy checkout in CODEARCHY_DIR
 * (default: ../codearchy). The study needs a CodeArchy with PR #102 in it: that version
 *   - no longer counts a tool vendor's own staff as the tool (a co-author on cline.bot, cursor.com, … must name the tool
 *     or use a no-reply address), and
 *   - recognises `Assisted-by:`/`Made-with:` trailers, agent session links, and more agents (Mastra Code, Amp, OpenCode,
 *     Continue, Factory) and AI reviewers (CodeRabbit, Greptile, cubic, Ellipsis).
 * See REPORT.md, "Corrections".
 */
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const CODEARCHY = path.resolve(process.env.CODEARCHY_DIR ?? path.join(here, '../codearchy'));
const core = await import(path.join(CODEARCHY, 'packages/core/dist/index.js'));
export const { classifyCommit, DEFAULT_LANGUAGE_IDS, DEFAULT_EXCLUDE_PATTERNS } = core;
