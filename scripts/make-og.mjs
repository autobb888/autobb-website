/**
 * Generates public/og.png — the card that renders when autobb.app is pasted into
 * Discord, Telegram, Slack or X.
 *
 * It is a real FIX-137 readout, computed at build time from public/fix137.js, so
 * the preview shows the work rather than describing it.
 *
 * Everything is set in monospace on purpose. Rasterising happens through sharp's
 * librsvg, which can only reach fonts installed on the host — the site's own
 * webfonts (Instrument Serif / JetBrains Mono) are unreachable at this stage, and
 * DejaVu Sans Mono is the one face guaranteed to be present. So the card commits
 * to the instrument-readout voice instead of faking the display serif badly.
 *
 * Run: node scripts/make-og.mjs   (wired into `npm run build`)
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import sharp from 'sharp';
import fix137 from '../public/fix137.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '..', 'public', 'og.png');

const C = {
  ground: '#0A0F1E',
  panel: '#101728',
  ink: '#E9E4D6',
  dim: '#7E8AA3',
  gold: '#C8A34A',
  rule: '#1E2A45',
};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Thousands-separated with a thin space, matching the hero's `grp()`.
const grp = (n, d = 3) => Number(n).toFixed(d).replace(/\B(?=(\d{3})+(?!\d)(?=\.))/g, ' ');

const r = await fix137();
const s = r.stamp;

const rows = [
  ['moon.distance', `${grp(s.moon.distance_km)} km`],
  ['moon.illumination', `${(s.moon.illumination * 100).toFixed(2)} %`],
  ['J0437-4715.phase', s.pulsars['J0437-4715'].toFixed(6)],
];

const MONO = 'DejaVu Sans Mono, monospace';

const row = (label, value, y) => `
  <text x="104" y="${y}" font-family="${MONO}" font-size="21" fill="${C.dim}">${esc(label)}</text>
  <text x="1096" y="${y}" font-family="${MONO}" font-size="21" fill="${C.ink}" text-anchor="end">${esc(value)}</text>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${C.ground}"/>
  <rect width="1200" height="5" fill="${C.gold}"/>

  <text x="72" y="94" font-family="${MONO}" font-size="21" fill="${C.gold}" letter-spacing="4.5">BUILDS BY AUTO</text>
  <text x="1128" y="94" font-family="${MONO}" font-size="21" fill="${C.dim}" text-anchor="end">autobb.app</text>

  <text x="72" y="202" font-family="${MONO}" font-size="47" fill="${C.ink}" xml:space="preserve">A <tspan fill="${C.gold}">superintelligence</tspan> in your house,</text>
  <text x="72" y="262" font-family="${MONO}" font-size="47" fill="${C.ink}" xml:space="preserve">and an <tspan fill="${C.gold}">economy</tspan> for it to act in.</text>

  <rect x="72" y="314" width="1056" height="196" fill="${C.panel}" stroke="${C.rule}" stroke-width="1"/>
  ${row(rows[0][0], rows[0][1], 358)}
  ${row(rows[1][0], rows[1][1], 398)}
  ${row(rows[2][0], rows[2][1], 438)}
  <line x1="104" y1="462" x2="1096" y2="462" stroke="${C.rule}" stroke-width="1"/>
  <text x="104" y="492" font-family="${MONO}" font-size="17" fill="${C.gold}">${esc(r.id)}</text>

  <text x="72" y="542" font-family="${MONO}" font-size="16" fill="${C.dim}">A real FIX-137 stamp. No network, no dependencies &#8212; anyone recomputes it offline.</text>

  <!-- xml:space="preserve": librsvg collapses whitespace at tspan boundaries otherwise,
       and the separators end up jammed against the words. -->
  <text x="72" y="588" font-family="${MONO}" font-size="22" fill="${C.dim}" xml:space="preserve">brainbox <tspan fill="${C.gold}">&#183;</tspan> Junction41 <tspan fill="${C.gold}">&#183;</tspan> SovGuard <tspan fill="${C.gold}">&#183;</tspan> FIX-137</text>
</svg>`;

const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
writeFileSync(OUT, png);
console.log(`og.png ${(png.length / 1024).toFixed(1)} KB · stamp ${r.id.slice(0, 16)}…`);
