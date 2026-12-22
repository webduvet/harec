/**
 * Static SVG figures for the Modulation & Modes lesson and question bank. Plain strings, so the same drawing
 * works in a lesson ({@html}) and in a quiz figure. Colours come from CSS variables, with fallbacks.
 */
import { plotPath } from './wave';
import { besselJ } from './modulation-math';

const INK = 'var(--ink, #1b2232)';
const MUTED = 'var(--muted, #6f778a)';
const LINE = 'var(--line-strong, #cbc2ad)';
const BLUE = 'var(--series, #257de0)';
const ORANGE = 'var(--series-2, #f47230)';
const SOFT = 'var(--series-soft, #cfe3fa)';
const SANS = 'font-family="var(--font-sans, sans-serif)"';
const MONO = 'font-family="var(--font-mono, monospace)"';

const HALO = ' paint-order="stroke" stroke="var(--surface-2, #f1ede3)" stroke-width="4" stroke-linejoin="round"';

type TextOpts = { size?: number; anchor?: string; fill?: string; bold?: boolean; mono?: boolean; halo?: boolean };
const text = (x: number, y: number, s: string, o: TextOpts = {}) =>
	`<text x="${x}" y="${y}" font-size="${o.size ?? 12}" text-anchor="${o.anchor ?? 'start'}" fill="${o.fill ?? INK}"${o.bold ? ' font-weight="700"' : ''}${o.halo ? HALO : ''} ${o.mono ? MONO : SANS}>${s}</text>`;
/** a bold name followed by a muted note on the same line: "ASK · on / off" */
const named = (x: number, y: number, name: string, note: string, size: number) =>
	`<text x="${x}" y="${y}" font-size="${size}"${HALO} ${SANS}><tspan font-weight="700" fill="${INK}">${name}</tspan><tspan fill="${MUTED}"> · ${note}</tspan></text>`;
const svg = (w: number, h: number, label: string, body: string, maxWidth = w) =>
	`<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${maxWidth}px;display:block" role="img" aria-label="${label}">${body}</svg>`;

/**
 * Lesson figures come in two layouts: the default one for wide screens, and `narrow: true`, drawn for a phone
 * (about 300 px across): fewer things side by side, labels above rather than beside, and bigger text.
 */
export interface FigOpts {
	narrow?: boolean;
}

// ── keying: one bit pattern sent three ways ─────────────────────────────

/** Data bits 1 0 1 1 0 as a square wave, then the same bits sent as ASK (on/off), FSK (two tones) and PSK (phase flips). */
export function keyingFigSvg(opts: FigOpts = {}): string {
	const narrow = !!opts.narrow;
	const bits = [1, 0, 1, 1, 0];
	const W = narrow ? 340 : 640;
	const x0 = narrow ? 12 : 96;
	const x1 = narrow ? 330 : 624;
	const per = (x1 - x0) / bits.length;
	const X = (u: number) => x0 + u * per; // u counts bits
	const bitAt = (u: number) => bits[Math.min(bits.length - 1, Math.max(0, Math.floor(u)))];
	const names = [
		['data', 'the bits to send'],
		['ASK', 'on / off'],
		['FSK', 'two tones'],
		['PSK', 'phase flips']
	];
	// wide: names on the left of each row; narrow: names above each row
	const rows = names.map(([name, sub], i) => ({ name, sub, y: narrow ? 70 + i * 74 : 44 + i * 68 }));
	const H = narrow ? 318 : 284;
	const amp = narrow ? 18 : 22;
	const parts: string[] = [];
	// bit boundaries
	for (let i = 0; i <= bits.length; i++) parts.push(`<line x1="${X(i)}" y1="${narrow ? 22 : 16}" x2="${X(i)}" y2="${H - 8}" stroke="${LINE}" stroke-dasharray="3 4"/>`);
	bits.forEach((b, i) => parts.push(text(X(i + 0.5), narrow ? 17 : 14, String(b), { anchor: 'middle', bold: true, size: narrow ? 15 : 13, mono: true })));
	for (const r of rows) {
		if (narrow) parts.push(named(x0, r.y - 30, r.name, r.sub, 14));
		else {
			parts.push(text(8, r.y - 2, r.name, { bold: true, size: 13 }));
			parts.push(text(8, r.y + 13, r.sub, { size: 10.5, fill: MUTED }));
		}
	}
	// data: square wave
	const dy = rows[0].y;
	const sq = narrow ? 12 : 14;
	let d = '';
	bits.forEach((b, i) => {
		const y = b ? dy - sq : dy + sq;
		d += `${i ? 'L' : 'M'}${X(i)} ${y}L${X(i + 1)} ${y}`;
	});
	parts.push(`<path d="${d}" fill="none" stroke="${ORANGE}" stroke-width="2.5"/>`);
	const N = 1400;
	// ASK: 5 carrier cycles per bit while the bit is 1
	parts.push(
		`<path d="${plotPath((u) => bitAt(u) * Math.sin(2 * Math.PI * 5 * u), 0, bits.length, X, (v) => rows[1].y - v * amp, N)}" fill="none" stroke="${BLUE}" stroke-width="1.8"/>`
	);
	// FSK: 7 cycles per bit for a 1, 4 for a 0, with no jumps in the wave (the phase carries on)
	const fskPhase: number[] = [0];
	for (let i = 1; i <= N; i++) {
		const u = (bits.length * (i - 0.5)) / N;
		fskPhase.push(fskPhase[i - 1] + (2 * Math.PI * (bitAt(u) ? 7 : 4) * bits.length) / N);
	}
	parts.push(
		`<path d="${plotPath((u) => Math.sin(fskPhase[Math.round((u / bits.length) * N)]), 0, bits.length, X, (v) => rows[2].y - v * amp, N)}" fill="none" stroke="${BLUE}" stroke-width="1.8"/>`
	);
	// PSK: same frequency; a 0 is sent upside down (180°), so the wave flips wherever the bit changes
	parts.push(
		`<path d="${plotPath((u) => (bitAt(u) ? 1 : -1) * Math.sin(2 * Math.PI * 5 * u), 0, bits.length, X, (v) => rows[3].y - v * amp, N)}" fill="none" stroke="${BLUE}" stroke-width="1.8"/>`
	);
	return svg(
		W,
		H,
		'The bits 1 0 1 1 0 sent three ways. ASK: the carrier is on for a 1 and off for a 0. FSK: a higher tone for a 1 and a lower tone for a 0. PSK: the same tone, flipped upside down wherever the bit changes.',
		parts.join(''),
		narrow ? 430 : W
	);
}

// ── AM envelope ─────────────────────────────────────────────────────────

/** An AM signal at 50 %: carrier 2 V, envelope from 1 V to 3 V, with the measurements marked. */
export function amEnvelopeFigSvg(opts: FigOpts = {}): string {
	const narrow = !!opts.narrow;
	const W = narrow ? 360 : 640;
	const H = narrow ? 300 : 250;
	const x0 = narrow ? 34 : 40;
	const x1 = narrow ? 214 : 470;
	const mid = narrow ? 140 : 125;
	const k = narrow ? 40 : 34; // px per volt
	const big = narrow ? 13.5 : 12;
	const small = narrow ? 12.5 : 10.5;
	const id = narrow ? 'amfig-ah-n' : 'amfig-ah';
	const X = (u: number) => x0 + (x1 - x0) * u;
	const Y = (v: number) => mid - v * k;
	const m = 0.5;
	const carrier = 2;
	const env = (u: number) => carrier * (1 + m * Math.sin(2 * Math.PI * 2 * u));
	const rf = (u: number) => env(u) * Math.sin(2 * Math.PI * (narrow ? 24 : 36) * u);
	const parts: string[] = [];
	parts.push(`<line x1="${x0}" y1="${mid}" x2="${x1 + 8}" y2="${mid}" stroke="${LINE}" stroke-width="1.5"/>`);
	parts.push(text(x0 - 6, mid + 4, '0 V', { anchor: 'end', size: small, fill: MUTED, mono: true }));
	parts.push(`<path d="${plotPath(rf, 0, 1, X, Y, 1600)}" fill="none" stroke="${BLUE}" stroke-width="1.3" stroke-opacity="0.85"/>`);
	parts.push(`<path d="${plotPath(env, 0, 1, X, Y, 300)}" fill="none" stroke="${ORANGE}" stroke-width="2.5" stroke-dasharray="7 4"/>`);
	parts.push(`<path d="${plotPath((u) => -env(u), 0, 1, X, Y, 300)}" fill="none" stroke="${ORANGE}" stroke-width="2.5" stroke-dasharray="7 4"/>`);
	// guide lines to the labels on the right
	const guide = (v: number, dash: string, colour: string, w = 1.2) =>
		`<line x1="${x0}" y1="${Y(v)}" x2="${x1 + 24}" y2="${Y(v)}" stroke="${colour}" stroke-width="${w}" stroke-dasharray="${dash}"/>`;
	parts.push(guide(3, '2 4', MUTED));
	parts.push(guide(1, '2 4', MUTED));
	parts.push(guide(2, '9 5', INK, 1.4));
	parts.push(guide(-2, '9 5', INK, 1.4));
	const lx = x1 + 30;
	parts.push(text(lx, Y(3) + 4, 'V max = 3 V', { bold: true, size: big }));
	parts.push(text(lx, Y(2) + 4, narrow ? 'carrier = 2 V' : 'carrier level = 2 V', { bold: true, size: big }));
	parts.push(text(lx, Y(2) + 4 + small + 3, '(no audio)', { size: small, fill: MUTED }));
	parts.push(text(lx, Y(1) + 4, 'V min = 1 V', { bold: true, size: big }));
	parts.push(text(lx, Y(-2) + 4, 'carrier level', { size: small, fill: MUTED }));
	// swing arrow beside the plot, between the carrier level and V max
	const xp = x1 + 14;
	parts.push(
		`<defs><marker id="${id}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${INK}"/></marker></defs>`
	);
	parts.push(`<line x1="${xp}" y1="${Y(2) - 2}" x2="${xp}" y2="${Y(3) + 3}" stroke="${INK}" stroke-width="2" marker-start="url(#${id})" marker-end="url(#${id})"/>`);
	parts.push(text(xp + 16, Y(2.5) + 4, 'swing = 1 V', { size: narrow ? 12.5 : 11.5, bold: true, fill: MUTED }));
	parts.push(text(narrow ? X(0.5) : X(0.62), H - 8, 'envelope (outline) = the audio', { size: narrow ? 13.5 : 11.5, fill: ORANGE, bold: true, anchor: 'middle' }));
	return svg(
		W,
		H,
		'An AM signal at 50 % modulation. The dashed outline, the envelope, follows the audio. It rises to 3 volts and falls to 1 volt around a carrier level of 2 volts, so it swings 1 volt either way.',
		parts.join(''),
		narrow ? 440 : W
	);
}

// ── FM: audio, frequency, and the wave itself ───────────────────────────

/** Audio tone, the frequency swinging ±2.5 kHz around the carrier, and the RF wave squeezing and stretching. */
export function fmFigSvg(opts: FigOpts = {}): string {
	const narrow = !!opts.narrow;
	const W = narrow ? 360 : 640;
	const x0 = narrow ? 70 : 190;
	const x1 = narrow ? 350 : 620;
	const X = (u: number) => x0 + (x1 - x0) * u;
	const A = 2; // audio cycles across
	const sm = narrow ? 12.5 : 10.5;
	const parts: string[] = [];
	// wide: row names on the left; narrow: above each row
	const label = (y: number, a: string, b: string, above: number) => {
		if (narrow) parts.push(named(8, y - above, a, b, 13.5));
		else {
			parts.push(text(8, y - 2, a, { bold: true, size: 12.5 }));
			parts.push(text(8, y + 13, b, { size: 10.5, fill: MUTED }));
		}
	};
	// 1: audio
	const y1 = narrow ? 50 : 40;
	label(y1, 'audio', 'the message', 32);
	parts.push(`<line x1="${x0}" y1="${y1}" x2="${x1}" y2="${y1}" stroke="${LINE}"/>`);
	parts.push(`<path d="${plotPath((u) => Math.sin(2 * Math.PI * A * u), 0, 1, X, (v) => y1 - v * (narrow ? 18 : 22), 300)}" fill="none" stroke="${ORANGE}" stroke-width="2.5"/>`);
	// 2: frequency right now
	const y2 = narrow ? 150 : 128;
	label(y2, 'frequency now', 'the carrier ± the swing', 60);
	parts.push(`<line x1="${x0}" y1="${y2}" x2="${x1}" y2="${y2}" stroke="${INK}" stroke-width="1.2" stroke-dasharray="9 5"/>`);
	parts.push(`<line x1="${x0}" y1="${y2 - 30}" x2="${x1}" y2="${y2 - 30}" stroke="${MUTED}" stroke-dasharray="2 4"/>`);
	parts.push(`<line x1="${x0}" y1="${y2 + 30}" x2="${x1}" y2="${y2 + 30}" stroke="${MUTED}" stroke-dasharray="2 4"/>`);
	parts.push(`<path d="${plotPath((u) => Math.sin(2 * Math.PI * A * u), 0, 1, X, (v) => y2 - v * 30, 300)}" fill="none" stroke="${BLUE}" stroke-width="2.5"/>`);
	parts.push(text(x0 - 6, y2 - 26, '+2.5 kHz', { anchor: 'end', size: sm, mono: true, fill: MUTED }));
	parts.push(text(x0 - 6, y2 + 4, 'carrier', { anchor: 'end', size: sm, fill: MUTED }));
	parts.push(text(x0 - 6, y2 + 34, '−2.5 kHz', { anchor: 'end', size: sm, mono: true, fill: MUTED }));
	if (narrow) parts.push(text(X(0.125) - 22, y2 - 38, 'peak deviation', { size: 12.5, bold: true }));
	else parts.push(text(X(0.125), y2 - 36, 'peak deviation', { anchor: 'middle', size: 11, bold: true }));
	// 3: the RF wave (swing exaggerated so the squeezing shows)
	const y3 = narrow ? 262 : 222;
	label(y3, 'radio wave', 'swing exaggerated', 50);
	const C = narrow ? 18 : 24;
	const D = narrow ? 7 : 9;
	const ra = narrow ? 20 : 24;
	const rf = (u: number) => Math.sin(2 * Math.PI * (C * u - (D / (2 * Math.PI * A)) * Math.cos(2 * Math.PI * A * u)));
	parts.push(`<path d="${plotPath(rf, 0, 1, X, (v) => y3 - v * ra, 1600)}" fill="none" stroke="${BLUE}" stroke-width="1.6"/>`);
	parts.push(`<line x1="${x0}" y1="${y3 - ra}" x2="${x1}" y2="${y3 - ra}" stroke="${MUTED}" stroke-dasharray="2 4"/>`);
	parts.push(`<line x1="${x0}" y1="${y3 + ra}" x2="${x1}" y2="${y3 + ra}" stroke="${MUTED}" stroke-dasharray="2 4"/>`);
	if (narrow) {
		parts.push(text(W / 2, y3 + ra + 22, 'same height: only the spacing of the cycles changes', { anchor: 'middle', size: 12.5, fill: MUTED }));
		parts.push(text(X(0.125), y3 - ra - 6, 'squeezed = higher', { anchor: 'middle', size: 12.5, bold: true, halo: true }));
		parts.push(text(x1, y3 - ra - 6, 'stretched = lower', { anchor: 'end', size: 12.5, bold: true, halo: true }));
	} else {
		parts.push(text(X(0.5), y3 + 42, 'same height all the way: only the spacing of the cycles changes', { anchor: 'middle', size: 11.5, fill: MUTED }));
		parts.push(text(X(0.125), y3 - 30, 'squeezed = higher', { anchor: 'middle', size: 10.5, bold: true }));
		parts.push(text(X(0.375), y3 - 30, 'stretched = lower', { anchor: 'middle', size: 10.5, bold: true }));
	}
	return svg(
		W,
		narrow ? 312 : 272,
		'FM. Top: the audio tone. Middle: the transmitted frequency follows the audio, swinging up to 2.5 kilohertz above and below the carrier. Bottom: the radio wave keeps the same height, its cycles squeezed closer together where the frequency is high and stretched apart where it is low.',
		parts.join(''),
		narrow ? 440 : W
	);
}

// ── RTTY on a waterfall ─────────────────────────────────────────────────

/** A small waterfall: two tracks 170 Hz apart, the signal hopping between them (mark and space). */
export function rttyFigSvg(opts: FigOpts = {}): string {
	const narrow = !!opts.narrow;
	const W = narrow ? 330 : 420;
	const H = narrow ? 262 : 230;
	const sx0 = narrow ? 14 : 60;
	const sx1 = narrow ? 266 : 360;
	const top = narrow ? 30 : 26;
	const rows = 22;
	const rh = narrow ? 8 : 7;
	const big = narrow ? 15 : 12;
	const small = narrow ? 13 : 11;
	const hz = (f: number) => sx0 + ((f + 200) / 400) * (sx1 - sx0); // −200…+200 Hz across the screen
	const pattern = '1101001110010110111001';
	const parts: string[] = [];
	parts.push(`<rect x="${sx0}" y="${top}" width="${sx1 - sx0}" height="${rows * rh}" rx="6" fill="var(--night, #141a27)"/>`);
	for (let r = 0; r < rows; r++) {
		const mark = pattern[r] === '1';
		const f = mark ? 85 : -85;
		const y = top + r * rh;
		parts.push(`<rect x="${hz(f) - 9}" y="${y + 0.5}" width="18" height="${rh - 1}" rx="2" fill="#ffb547" opacity="0.95"/>`);
		parts.push(`<rect x="${hz(-f) - 6}" y="${y + 1.5}" width="12" height="${rh - 3}" rx="2" fill="#2f6fb3" opacity="0.5"/>`);
	}
	const yb = top + rows * rh;
	parts.push(text(hz(-85), top - 8, 'space', { anchor: 'middle', bold: true, size: big }));
	parts.push(text(hz(85), top - 8, 'mark', { anchor: 'middle', bold: true, size: big }));
	// 170 Hz bracket
	const by = yb + 14;
	parts.push(`<line x1="${hz(-85)}" y1="${by}" x2="${hz(85)}" y2="${by}" stroke="${INK}" stroke-width="1.5"/>`);
	parts.push(`<line x1="${hz(-85)}" y1="${by - 5}" x2="${hz(-85)}" y2="${by + 5}" stroke="${INK}" stroke-width="1.5"/>`);
	parts.push(`<line x1="${hz(85)}" y1="${by - 5}" x2="${hz(85)}" y2="${by + 5}" stroke="${INK}" stroke-width="1.5"/>`);
	parts.push(text((hz(-85) + hz(85)) / 2, by + big + 4, '170 Hz apart', { anchor: 'middle', bold: true, size: big }));
	parts.push(text((sx0 + sx1) / 2, H - 4, 'frequency →', { anchor: 'middle', size: small, fill: MUTED }));
	parts.push(text(sx1 + 8, top + 10, 'now', { size: small, fill: MUTED }));
	parts.push(text(sx1 + 8, yb - 2, 'older', { size: small, fill: MUTED }));
	parts.push(`<line x1="${sx1 + 20}" y1="${top + 16}" x2="${sx1 + 20}" y2="${yb - 16}" stroke="${MUTED}" stroke-width="1.2"/>`);
	parts.push(`<path d="M${sx1 + 16} ${yb - 22}L${sx1 + 20} ${yb - 15}L${sx1 + 24} ${yb - 22}" fill="none" stroke="${MUTED}" stroke-width="1.2"/>`);
	return svg(
		W,
		H,
		'An RTTY signal on a waterfall: two narrow tracks 170 hertz apart, called mark and space. At every moment only one of them is lit, as the signal hops between the two tones.',
		parts.join(''),
		440
	);
}

// ── FT8: a ladder of eight tones ────────────────────────────────────────

/** Eight tones 6.25 Hz apart; each symbol lights one of them, so the signal climbs and drops like a staircase. */
export function ft8FigSvg(opts: FigOpts = {}): string {
	const narrow = !!opts.narrow;
	const W = narrow ? 344 : 600;
	const H = narrow ? 238 : 236;
	const x0 = narrow ? 62 : 78;
	const top = narrow ? 26 : 18;
	const cw = 26;
	const ch = 20;
	const symbols = [3, 1, 4, 0, 6, 5, 2, 7, 3, 3, 0, 5, 1, 6, 4, 2].slice(0, narrow ? 10 : 16);
	const parts: string[] = [];
	parts.push(`<rect x="${x0}" y="${top}" width="${symbols.length * cw}" height="${8 * ch}" rx="4" fill="var(--surface-3, #e8e2d4)"/>`);
	for (let t = 0; t < 8; t++) {
		const y = top + (7 - t) * ch;
		parts.push(`<line x1="${x0}" y1="${y}" x2="${x0 + symbols.length * cw}" y2="${y}" stroke="${LINE}"/>`);
		parts.push(text(x0 - 8, y + ch / 2 + 4, `tone ${t}`, { anchor: 'end', size: narrow ? 12.5 : 10.5, mono: true, fill: MUTED }));
	}
	let d = '';
	symbols.forEach((s, i) => {
		const x = x0 + i * cw;
		const y = top + (7 - s) * ch;
		parts.push(`<rect x="${x + 2}" y="${y + 3}" width="${cw - 4}" height="${ch - 6}" rx="3" fill="${BLUE}"/>`);
		d += `${i ? 'L' : 'M'}${x + cw / 2} ${y + ch / 2}`;
	});
	parts.push(`<path d="${d}" fill="none" stroke="${ORANGE}" stroke-width="1.5" stroke-dasharray="3 3"/>`);
	const yb = top + 8 * ch;
	if (narrow) {
		parts.push(text(8, top - 9, '↑ frequency', { size: 12.5, fill: MUTED }));
		parts.push(text(8, yb + 20, 'time → (one column = one symbol, 0.16 s)', { size: 12.5, fill: MUTED }));
		parts.push(text(8, yb + 42, '8 tones, 6.25 Hz apart = 50 Hz in all', { size: 13.5, bold: true }));
	} else {
		parts.push(text(x0 + (symbols.length * cw) / 2, yb + 18, 'time → (each column is one symbol, 0.16 s long)', { anchor: 'middle', size: 11.5, fill: MUTED }));
		const rx = x0 + symbols.length * cw + 12;
		parts.push(`<line x1="${rx}" y1="${top + 2}" x2="${rx}" y2="${yb - 2}" stroke="${INK}" stroke-width="1.5"/>`);
		parts.push(`<path d="M${rx - 4} ${top + 9}L${rx} ${top + 2}L${rx + 4} ${top + 9}" fill="none" stroke="${INK}" stroke-width="1.5"/>`);
		parts.push(text(rx + 6, top + 14, 'frequency', { size: 11, fill: MUTED }));
		parts.push(text(rx + 6, top + 70, '8 tones,', { size: 12, bold: true }));
		parts.push(text(rx + 6, top + 86, '6.25 Hz', { size: 12, bold: true }));
		parts.push(text(rx + 6, top + 102, 'apart', { size: 12, bold: true }));
		parts.push(text(rx + 6, top + 128, '= 50 Hz', { size: 11, fill: MUTED }));
		parts.push(text(rx + 6, top + 142, 'in all', { size: 11, fill: MUTED }));
	}
	return svg(
		W,
		H,
		'FT8 as a ladder of eight tones, 6.25 hertz apart. Each column is one symbol: exactly one tone is lit, so the signal steps up and down the ladder as the symbols change.',
		parts.join(''),
		narrow ? 440 : W
	);
}

// ── PSK: phase flips ────────────────────────────────────────────────────

/** A steady tone whose phase flips by 180° twice; a faint dashed ghost shows how it would have carried on. */
export function pskFigSvg(opts: FigOpts = {}): string {
	const narrow = !!opts.narrow;
	const W = narrow ? 344 : 640;
	const H = narrow ? 196 : 190;
	const x0 = narrow ? 10 : 20;
	const x1 = narrow ? 334 : 620;
	const mid = narrow ? 80 : 92;
	const amp = narrow ? 40 : 46;
	const X = (u: number) => x0 + (x1 - x0) * u;
	const flips = [0.36, 0.69];
	const sign = (u: number) => (flips.filter((f) => u >= f).length % 2 ? -1 : 1);
	const cycles = narrow ? 6.5 : 9.5;
	const parts: string[] = [];
	parts.push(`<line x1="${x0}" y1="${mid}" x2="${x1}" y2="${mid}" stroke="${LINE}" stroke-width="1.2"/>`);
	parts.push(
		`<path d="${plotPath((u) => -sign(u) * Math.sin(2 * Math.PI * cycles * u), flips[0], 1, X, (v) => mid - v * amp, 600)}" fill="none" stroke="${MUTED}" stroke-width="1.5" stroke-dasharray="3 4" stroke-opacity="0.8"/>`
	);
	parts.push(
		`<path d="${plotPath((u) => sign(u) * Math.sin(2 * Math.PI * cycles * u), 0, 1, X, (v) => mid - v * amp, 1200)}" fill="none" stroke="${BLUE}" stroke-width="2.5"/>`
	);
	for (const f of flips) {
		parts.push(`<line x1="${X(f)}" y1="${mid - amp - (narrow ? 18 : 22)}" x2="${X(f)}" y2="${mid + amp + 8}" stroke="${ORANGE}" stroke-width="2" stroke-dasharray="6 4"/>`);
		parts.push(text(X(f), mid - amp - (narrow ? 24 : 28), narrow ? 'flip 180°' : 'phase flip = 180°', { anchor: 'middle', size: narrow ? 13.5 : 11.5, bold: true, fill: INK }));
	}
	if (narrow) {
		parts.push(text(x1, mid + amp + 24, 'dashed: how it would have gone on', { anchor: 'end', size: 12, fill: MUTED }));
		parts.push(text(W / 2, H - 26, 'same height, same frequency: only the', { anchor: 'middle', size: 12.5, fill: MUTED }));
		parts.push(text(W / 2, H - 8, 'timing of the wave jumps by half a cycle', { anchor: 'middle', size: 12.5, fill: MUTED }));
	} else {
		parts.push(text(X(0.5), H - 8, 'same height, same frequency: only the timing of the wave jumps by half a cycle', { anchor: 'middle', size: 11.5, fill: MUTED }));
		parts.push(text(X(0.85), mid + amp + 24, 'dashed: how it would have gone on', { anchor: 'middle', size: 10.5, fill: MUTED }));
	}
	return svg(
		W,
		H,
		'A PSK signal: a steady tone that suddenly flips upside down, a 180 degree phase jump, at two moments. A faint dashed line shows how the wave would have carried on without the flip.',
		parts.join(''),
		narrow ? 440 : W
	);
}

// ── averaged spectra of the common modes, for quiz figures ──────────────

export type ModeKind = 'am' | 'usb' | 'lsb' | 'fm' | 'cw' | 'rtty' | 'ft8' | 'psk31';

const gauss = (f: number, c: number, w: number) => Math.exp(-0.5 * ((f - c) / w) ** 2);
const smoothStep = (x: number, a: number, b: number) => (x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a));
/** a band of speech: strongest near the low end, fading towards the top, soft edges (all in kHz) */
const voice = (a: number) => (a < 0.2 || a > 2.9 ? 0 : smoothStep(a, 0.2, 0.35) * (1 - smoothStep(a, 2.6, 2.9)) * (0.85 - 0.3 * ((a - 0.3) / 2.4)));
const ripple = (f: number) => 0.06 * Math.sin(f * 7.3) + 0.04 * Math.sin(f * 17.9 + 1);

/** Span (low, high) of the frequency axis, in Hz relative to the dial, and its tick step. */
const SPANS: Record<ModeKind, [number, number, number]> = {
	am: [-5000, 5000, 1000],
	usb: [-4000, 4000, 1000],
	lsb: [-4000, 4000, 1000],
	fm: [-12000, 12000, 4000],
	cw: [-500, 500, 250],
	rtty: [-500, 500, 250],
	ft8: [0, 3000, 500],
	psk31: [-250, 250, 100]
};

/** Strength (0…1) of an averaged spectrum at f Hz from the dial. */
function modeLevel(kind: ModeKind, f: number): number {
	const k = f / 1000;
	switch (kind) {
		case 'usb':
			return voice(k) * (1 + ripple(k));
		case 'lsb':
			return voice(-k) * (1 + ripple(-k));
		case 'am':
			return Math.max(gauss(k, 0, 0.035), 0.55 * voice(Math.abs(k)) * (1 + ripple(Math.abs(k))));
		case 'fm': {
			let s = 0;
			for (let n = -6; n <= 6; n++) s = Math.max(s, Math.abs(besselJ(n, 1.7)) * gauss(k, n * 2, 0.09));
			return s * 1.35;
		}
		case 'cw':
			return 0.92 * gauss(f, 0, 22);
		case 'rtty':
			return 0.82 * Math.max(gauss(f, -85, 16), gauss(f, 85, 16));
		case 'psk31':
			return 0.8 * Math.max(gauss(f, -15.6, 6.5), gauss(f, 15.6, 6.5));
		case 'ft8': {
			const SIGS: [number, number][] = [
				[410, 0.75],
				[760, 0.45],
				[1120, 0.85],
				[1480, 0.35],
				[1830, 0.6],
				[2200, 0.5],
				[2560, 0.7]
			];
			return Math.max(0, ...SIGS.map(([c, a]) => a * smoothStep(f, c - 2, c + 6) * (1 - smoothStep(f, c + 44, c + 52))));
		}
	}
}

/** Human label for an axis value: "−2 kHz", "+500 Hz". */
function tickLabel(f: number, kHz: boolean): string {
	if (f === 0) return '0';
	const sign = f > 0 ? '+' : '−';
	return kHz ? `${sign}${Math.abs(f) / 1000}` : `${sign}${Math.abs(f)}`;
}

/**
 * Averaged spectrum of a mode around the dial frequency (dashed marker), with a labelled axis in Hz or kHz.
 * The aria-label describes the picture without naming the mode, so it can be used in "which mode is this?".
 * One layout serves wide and narrow screens: 380 units across, with text sized to stay readable on a phone.
 * `span` overrides the axis range and tick step (Hz), e.g. to draw two modes on the same scale side by side.
 */
export function modeSpectrumSvg(kind: ModeKind, opts: { maxWidth?: number; span?: [number, number, number] } = {}): string {
	const W = 380;
	const H = 198;
	const x0 = 22;
	const x1 = 360;
	const base = 140;
	const top = 36;
	const [lo, hi, step] = opts.span ?? SPANS[kind];
	const kHz = hi - lo >= 4000;
	const X = (f: number) => x0 + ((f - lo) / (hi - lo)) * (x1 - x0);
	const Y = (v: number) => base - v * (base - top);
	const n = 380;
	const noise = (i: number) => 0.035 + 0.018 * (Math.sin(i * 12.9898) * 43758.5453 - Math.floor(Math.sin(i * 12.9898) * 43758.5453));
	let d = '';
	for (let i = 0; i <= n; i++) {
		const f = lo + ((hi - lo) * i) / n;
		const v = Math.min(1, Math.max(noise(i), modeLevel(kind, f) + noise(i) * 0.5));
		d += `${i ? 'L' : 'M'}${X(f).toFixed(1)} ${Y(v).toFixed(1)}`;
	}
	const parts: string[] = [];
	parts.push(`<rect x="0" y="0" width="${W}" height="${H}" rx="8" fill="var(--surface-2, #f1ede3)"/>`);
	// the dial marker goes behind the trace, so a carrier line sitting exactly on the dial stays visible
	const xd = X(0);
	parts.push(`<line x1="${xd}" y1="${top - 12}" x2="${xd}" y2="${base}" stroke="${ORANGE}" stroke-width="2" stroke-dasharray="6 4" stroke-opacity="0.75"/>`);
	parts.push(`<path d="${d}L${x1} ${base}L${x0} ${base}Z" fill="${SOFT}" fill-opacity="0.85" stroke="none"/>`);
	parts.push(`<path d="${d}" fill="none" stroke="${BLUE}" stroke-width="2"/>`);
	parts.push(`<line x1="${x0}" y1="${base}" x2="${x1}" y2="${base}" stroke="${LINE}" stroke-width="1.5"/>`);
	// four-digit hertz labels ("+2500") are too long for every tick: label every other one
	const every = !kHz && Math.max(-lo, hi) >= 1000 ? 2 : 1;
	const first = Math.ceil(lo / step) * step;
	for (let f = first; f <= hi + 1e-9; f += step) {
		parts.push(`<line x1="${X(f)}" y1="${base}" x2="${X(f)}" y2="${base + 5}" stroke="${MUTED}"/>`);
		if (Math.round((f - first) / step) % every) continue;
		const t = tickLabel(f, kHz);
		const lastLong = f + step > hi + 1e-9 && t.length >= 5; // "+3000" at the right end would poke out of the picture
		parts.push(text(lastLong ? X(f) + 6 : X(f), base + 21, t, { anchor: lastLong ? 'end' : 'middle', size: 14, mono: true, fill: MUTED }));
	}
	parts.push(text((x0 + x1) / 2, base + 46, `offset from the dial frequency (${kHz ? 'kHz' : 'Hz'})`, { anchor: 'middle', size: 14, fill: MUTED }));
	parts.push(text(xd + (kind === 'ft8' ? 6 : 0), top - 17, 'dial', { anchor: kind === 'ft8' ? 'start' : 'middle', size: 14.5, bold: true }));
	parts.push(text(x1, top - 17, 'strength ↑', { size: 13.5, fill: MUTED, anchor: 'end' }));
	return svg(W, H, 'Spectrum of an unknown signal around the dial frequency: strength up the side, frequency across, the dial marked with a dashed line.', parts.join(''), opts.maxWidth ?? 440);
}
