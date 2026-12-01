#!/usr/bin/env node
/**
 * The study's trend chart as PNGs for posts (16:9 and 1:1): pooled AI-attributed share per quarter (bars) and the
 * median project (line), on CodeArchy's dark surface. Colours validated with the dataviz validator (dark, #0c0e13).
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

function svg(W, H, pad) {
    const [L, R, T, B] = pad;
    const max = 30;
    const x0 = L, x1 = W - R, y0 = T, y1 = H - B;
    const step = (x1 - x0) / rows.length;
    const bw = Math.min(56, step - 8);
    const y = (v) => y1 - (v / max) * (y1 - y0);
    let g = '';
    for (const v of [0, 10, 20, 30]) g += `<line x1="${x0}" x2="${x1}" y1="${y(v)}" y2="${y(v)}" stroke="#242a35" stroke-width="1"/><text x="${x0 - 14}" y="${y(v) + 7}" text-anchor="end" class="ax">${v}%</text>`;
    rows.forEach((r, i) => {
        const cx = x0 + step * i + step / 2;
        const h = y1 - y(r.pooledShare);
        // 4px rounded top, square at the baseline.
        if (h > 0.5) {
            const rr = Math.min(4, h);
            g += `<path d="M ${cx - bw / 2} ${y1} V ${y1 - h + rr} Q ${cx - bw / 2} ${y1 - h} ${cx - bw / 2 + rr} ${y1 - h} H ${cx + bw / 2 - rr} Q ${cx + bw / 2} ${y1 - h} ${cx + bw / 2} ${y1 - h + rr} V ${y1} Z" fill="#7b8ff5"/>`;
        }
        const [yr, q] = r.quarter.split('-');
        g += `<text x="${cx}" y="${y1 + 34}" text-anchor="middle" class="ax">${q}${i === rows.length - 1 ? '*' : ''}</text>`;
        if (q === 'Q1' || i === 0) g += `<text x="${cx}" y="${y1 + 66}" text-anchor="middle" class="yr">${yr}</text>`;
    });
    const pts = rows.map((r, i) => [x0 + step * i + step / 2, y(r.medianRepoShare)]);
    g += `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="#e76624" stroke-width="3" stroke-linejoin="round"/>`;
    for (const [px, py] of pts) g += `<circle cx="${px}" cy="${py}" r="6" fill="#e76624" stroke="#0c0e13" stroke-width="2"/>`;
    const last = rows[rows.length - 1];
    const lx = pts[pts.length - 1][0];
    g += `<text x="${lx}" y="${y(last.pooledShare) - 16}" text-anchor="middle" class="lab">${last.pooledShare.toFixed(1)}%</text>`;
    g += `<text x="${lx + bw / 2 + 10}" y="${y(last.medianRepoShare) + 8}" class="lab2">${last.medianRepoShare.toFixed(1)}%</text>`;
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

const browser = await chromium.launch();
for (const [name, W, H, s] of [['trend.png', 1600, 900, 1], ['trend-square.png', 1080, 1080, 0.82]]) {
    const p = await browser.newPage({ viewport: { width: W, height: H } });
    await p.setContent(page(W, H, s), { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(here, name) });
    await p.close();
}
await browser.close();
console.log('charts →', here);
