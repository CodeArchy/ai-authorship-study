/**
 * CodeArchy's commit classifier (`classifyCommit` in @codearchy/core), with one correction made after the first run.
 *
 * CodeArchy v2.1.x–2.2.0 credits a co-author to a tool when the email is on the tool vendor's domain
 * (cline.bot, cursor.com, all-hands.dev, …), even when the name doesn't name the tool. That also matches the vendor's
 * own staff co-authoring with their work address: 185 commits in cline/cline and 3 in BerriAI/litellm.
 * Here, a co-author line on a vendor domain counts only if its name (or the address before the @) names the tool,
 * as every real tool trailer in the study does ("Cursor Agent <cursoragent@cursor.com>", "openhands <openhands@all-hands.dev>").
 * Lines that fail that check are people, so they're dropped and the commit is classified again.
 * Set STUDY_NO_CORRECTION=1 to run the original classifier unchanged (to compare).
 */
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const CODEARCHY = path.resolve(process.env.CODEARCHY_DIR ?? path.join(here, '../codearchy'));
const core = await import(path.join(CODEARCHY, 'packages/core/dist/index.js'));
export const { DEFAULT_LANGUAGE_IDS, DEFAULT_EXCLUDE_PATTERNS } = core;

// The tool names in CodeArchy's AGENTS table (packages/core/src/authorship/commits.ts).
const TOOL_NAMES = {
    'claude-code': ['claude'], copilot: ['copilot', 'copilot-swe-agent'], cursor: ['cursor agent', 'cursoragent', 'cursor'],
    codex: ['codex', 'chatgpt-codex-connector'], 'gemini-cli': ['gemini', 'gemini-code-assist', 'gemini cli'], aider: ['aider'],
    devin: ['devin', 'devin-ai-integration'], jules: ['jules', 'google-labs-jules'], windsurf: ['windsurf', 'cascade'],
    openhands: ['openhands', 'openhands-agent'], 'amazon-q': ['amazon q', 'amazon-q-developer'], cline: ['cline'],
};

function hasWord(text, word) {
    for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) {
        const before = at === 0 ? ' ' : text[at - 1];
        const after = text[at + word.length] ?? ' ';
        if (!/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after)) return true;
    }
    return false;
}

/** A co-author line that the original classifier credits to a tool only because of its email domain. */
function domainOnly(line) {
    const hit = core.classifyCommit({ authorName: '', authorEmail: '', message: `x\n\n${line}` });
    if (!hit || !hit.evidence.startsWith('Co-authored-by:')) return false;
    const body = line.slice('co-authored-by:'.length).trim().toLowerCase();
    const lt = body.indexOf('<');
    const name = (lt < 0 ? body : body.slice(0, lt)).trim();
    const local = lt < 0 ? '' : body.slice(lt + 1).split('@')[0];
    return !(TOOL_NAMES[hit.agent] ?? []).some((n) => hasWord(name, n) || hasWord(local, n));
}

export function classifyCommit(c) {
    if (process.env.STUDY_NO_CORRECTION) return core.classifyCommit(c);
    const lines = c.message.split('\n');
    const kept = lines.filter((l) => !(l.trim().toLowerCase().startsWith('co-authored-by:') && domainOnly(l.trim())));
    return core.classifyCommit(kept.length === lines.length ? c : { ...c, message: kept.join('\n') });
}
