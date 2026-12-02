#!/usr/bin/env node
/**
 * The study's trend chart as PNGs for posts (16:9 and 1:1): pooled AI-attributed share per quarter (bars) and the
 * median project (line), on CodeArchy's dark surface. Colours validated with the dataviz validator (dark, #0c0e13).
 * Also trend-print.pdf (vector) and trend-print.png: the same plot on white for papers and print, without the title
 * and footnote (the figure caption carries them). Print colours validated on #ffffff.
 *   npm i playwright && npx playwright install chromium
 *   INTER_WOFF2=/path/to/inter-latin-wght-normal.woff2 node charts/render-chart.mjs   (the font is optional)
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(path.join(process.cwd(), 'noop.js'))('playwright');
const summary = JSON.parse(fs.readFileSync(path.join(here, '../results/summary.json'), 'utf8'));
const rows = summary.trend.filter((t) => t.quarter >= '2024-Q1');
// Inter (variable, latin) if you point INTER_WOFF2 at it; otherwise the system sans-serif.
const font = process.env.INTER_WOFF2 ? `data:font/woff2;base64,${fs.readFileSync(process.env.INTER_WOFF2).toString('base64')}` : '';

const DARK = { grid: '#242a35', bar: '#7b8ff5', line: '#e76624', ring: '#0c0e13' };
const LIGHT = { grid: '#e3e5ea', bar: '#5368e0', line: '#c2500e', ring: '#ffffff' };

function svg(W, H, pad, c = DARK, k = 1) {
    const [L, R, T, B] = pad;
    const max = 30;
    const x0 = L, x1 = W - R, y0 = T, y1 = H - B;
    const step = (x1 - x0) / rows.length;
    const bw = Math.min(56, step - 8);
    const y = (v) => y1 - (v / max) * (y1 - y0);
    let g = '';
    for (const v of [0, 10, 20, 30]) g += `<line x1="${x0}" x2="${x1}" y1="${y(v)}" y2="${y(v)}" stroke="${c.grid}" stroke-width="1"/><text x="${x0 - 14 * k}" y="${y(v) + 7}" text-anchor="end" class="ax">${v}%</text>`;
    rows.forEach((r, i) => {
        const cx = x0 + step * i + step / 2;
        const h = y1 - y(r.pooledShare);
        // 4px rounded top, square at the baseline.
        if (h > 0.5) {
            const rr = Math.min(4, h);
            g += `<path d="M ${cx - bw / 2} ${y1} V ${y1 - h + rr} Q ${cx - bw / 2} ${y1 - h} ${cx - bw / 2 + rr} ${y1 - h} H ${cx + bw / 2 - rr} Q ${cx + bw / 2} ${y1 - h} ${cx + bw / 2} ${y1 - h + rr} V ${y1} Z" fill="${c.bar}"/>`;
        }
        const [yr, q] = r.quarter.split('-');
        g += `<text x="${cx}" y="${y1 + 34 * k}" text-anchor="middle" class="ax">${q}${i === rows.length - 1 ? '*' : ''}</text>`;
        if (q === 'Q1' || i === 0) g += `<text x="${cx}" y="${y1 + 66 * k}" text-anchor="middle" class="yr">${yr}</text>`;
    });
    const pts = rows.map((r, i) => [x0 + step * i + step / 2, y(r.medianRepoShare)]);
    g += `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${c.line}" stroke-width="${3 * k}" stroke-linejoin="round"/>`;
    for (const [px, py] of pts) g += `<circle cx="${px}" cy="${py}" r="${6 * k}" fill="${c.line}" stroke="${c.ring}" stroke-width="${2 * k}"/>`;
    const last = rows[rows.length - 1];
    const lx = pts[pts.length - 1][0];
    g += `<text x="${lx}" y="${y(last.pooledShare) - 16 * k}" text-anchor="middle" class="lab">${last.pooledShare.toFixed(1)}%</text>`;
    g += `<text x="${lx + bw / 2 + 10 * k}" y="${y(last.medianRepoShare) + 8 * k}" class="lab2">${last.medianRepoShare.toFixed(1)}%</text>`;
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg>`;
}

const page = (W, H, s) => `<!doctype html><meta charset="utf-8"><style>
${font ? `@font-face{font-family:Inter;src:url(${font}) format("woff2");font-weight:100 900}` : ''}
*{margin:0;box-sizing:border-box} body{width:${W}px;height:${H}px;background:#0c0e13;color:#eceef3;font-family:Inter,sans-serif;padding:${56 * s}px ${64 * s}px;display:flex;flex-direction:column;gap:${18 * s}px}
h1{font-size:${46 * s}px;font-weight:750;letter-spacing:-.03em;line-height:1.1} h1 em{font-style:normal;color:#8ea2ff}
.sub{font-size:${24 * s}px;color:#c9ceda} .legend{display:flex;gap:${28 * s}px;font-size:${22 * s}px;color:#c9ceda;align-items:center}
.sw{display:inline-block;width:${18 * s}px;height:${18 * s}px;border-radius:4px;background:#7b8ff5;margin-right:10px;vertical-align:-2px}
.ln{display:inline-block;width:${28 * s}px;height:3px;background:#e76624;margin-right:10px;vertical-align:5px;position:relative}
.ln::after{content:"";position:absolute;left:50%;top:50%;width:12px;height:12px;border-radius:50%;background:#e76624;transform:translate(-50%,-50%)}
.ax{fill:#9aa3b5;font-size:${21 * s}px} .yr{fill:#c9ceda;font-size:${21 * s}px;font-weight:600} .lab{fill:#eceef3;font-size:${28 * s}px;font-weight:700} .lab2{fill:#eceef3;font-size:${24 * s}px;font-weight:650}
.foot{font-size:${17 * s}px;color:#9aa3b5;line-height:1.4;margin-top:auto} .foot b{color:#c9ceda;font-weight:600}
</style><body>
<h1>Commits with evidence of an <em>AI coding tool</em></h1>
<div class="sub">62 popular open-source repositories, share of all commits per quarter</div>
<div class="legend"><span><span class="sw"></span>All 62 repositories (pooled)</span><span><span class="ln"></span>Median repository</span></div>
${svg(W - 128 * s, H * (W > H ? 0.56 : 0.6), [70 * s, 96 * s, 40 * s, 80 * s])}
<div class="foot"><b>Lower bound:</b> counts only what git records (Co-authored-by and Assisted-by trailers, agent bot accounts, tool markers, session links). 2023: 2 commits. *Q4 2026 to 26 Nov.<br>Measured with CodeArchy's open-source authorship engine · codearchy.com</div>
</body>`;

// Print: white surface, text in near-black inks, legend kept (two series), no title or footnote.
const PW = 1000, PH = 470;
const printPage = `<!doctype html><meta charset="utf-8"><style>
${font ? `@font-face{font-family:Inter;src:url(${font}) format("woff2");font-weight:100 900}` : ''}
@page{size:${PW}px ${PH}px;margin:0}
*{margin:0;box-sizing:border-box} body{width:${PW}px;height:${PH}px;background:#fff;color:#1c1f26;font-family:Inter,sans-serif;padding:14px 8px 0;display:flex;flex-direction:column;gap:6px}
.legend{display:flex;gap:26px;font-size:17px;color:#1c1f26;align-items:center;padding-left:62px}
.sw{display:inline-block;width:14px;height:14px;border-radius:3px;background:${LIGHT.bar};margin-right:8px;vertical-align:-2px}
.ln{display:inline-block;width:24px;height:2.5px;background:${LIGHT.line};margin-right:8px;vertical-align:4px;position:relative}
.ln::after{content:"";position:absolute;left:50%;top:50%;width:9px;height:9px;border-radius:50%;background:${LIGHT.line};transform:translate(-50%,-50%)}
.ax{fill:#4a5060;font-size:16px} .yr{fill:#1c1f26;font-size:16px;font-weight:600} .lab{fill:#1c1f26;font-size:19px;font-weight:700} .lab2{fill:#1c1f26;font-size:17px;font-weight:650}
</style><body>
<div class="legend"><span><span class="sw"></span>All 62 repositories (pooled)</span><span><span class="ln"></span>Median repository</span></div>
${svg(PW - 16, PH - 44, [58, 64, 24, 60], LIGHT, 0.72)}
</body>`;

const browser = await chromium.launch();
{
    const p = await browser.newPage({ viewport: { width: PW, height: PH }, deviceScaleFactor: 3 });
    await p.setContent(printPage, { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(here, 'trend-print.png') });
    await p.pdf({ path: path.join(here, 'trend-print.pdf'), width: `${PW}px`, height: `${PH}px`, printBackground: true, pageRanges: '1' });
    await p.close();
}
for (const [name, W, H, s] of [['trend.png', 1600, 900, 1], ['trend-square.png', 1080, 1080, 0.82]]) {
    const p = await browser.newPage({ viewport: { width: W, height: H } });
    await p.setContent(page(W, H, s), { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(here, name) });
    await p.close();
}
await browser.close();
console.log('charts →', here);
