/**
 * Drawings for the components module, as SVG strings (lesson figures via {@html}, widgets, and quiz figures or
 * choices): diode family symbols, BJT symbols, the triode, rectifier traces and amplifier-class traces.
 * Colours come from CSS variables with fallbacks, as in waves/wave.ts.
 */
import { plotPath } from '../waves/wave';
import { collectorCurrent, SWING, TURN_ON } from '../waves/components-amp';

const INK = 'var(--ink, #1b2232)';
const INK2 = 'var(--ink-2, #475166)';
const MUTED = 'var(--muted, #6f778a)';
const LINE = 'var(--line-strong, #cbc2ad)';
const SURF = 'var(--surface, #fff)';
const SURF2 = 'var(--surface-2, #f1ede3)';
const BLUE = 'var(--series, #257de0)';
const BLUE_SOFT = 'var(--series-soft, #cfe3fa)';
const ORANGE = 'var(--series-2, #f47230)';
const SANS = 'font-family="var(--font-sans, sans-serif)"';
const MONO = 'font-family="var(--font-mono, monospace)"';

const r1 = (v: number) => Math.round(v * 10) / 10;
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const ln = (x1: number, y1: number, x2: number, y2: number, stroke = INK, w = 2, extra = '') =>
	`<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"${extra}/>`;
export const txt = (
	x: number,
	y: number,
	s: string,
	o: { size?: number; anchor?: string; weight?: number; fill?: string; mono?: boolean; raw?: boolean; italic?: boolean } = {}
) =>
	`<text x="${r1(x)}" y="${r1(y)}" font-size="${o.size ?? 12}" text-anchor="${o.anchor ?? 'middle'}" font-weight="${o.weight ?? 600}" fill="${o.fill ?? INK}"${o.italic ? ' font-style="italic"' : ''} ${o.mono ? MONO : SANS}>${o.raw ? s : esc(s)}</text>`;
/** "I_B" style label: a letter with a subscript (SVG tspan). */
export const subTxt = (main: string, sub: string) => `${esc(main)}<tspan baseline-shift="sub" font-size="72%">${esc(sub)}</tspan>`;
const svg = (w: number, h: number, body: string, label: string, maxWidth = w) =>
	`<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${maxWidth}px;display:block;margin:0 auto" role="img" aria-label="${esc(label)}">${body}</svg>`;
const poly = (pts: [number, number][], fill: string, stroke = 'none', w = 0) =>
	`<polygon points="${pts.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`;

/** A filled arrowhead with its tip at (x, y), pointing along (dx, dy). */
export function arrowHead(x: number, y: number, dx: number, dy: number, fill = INK, s = 7): string {
	const len = Math.hypot(dx, dy) || 1;
	const ux = dx / len;
	const uy = dy / len;
	return poly(
		[
			[x, y],
			[x - ux * s - uy * s * 0.55, y - uy * s + ux * s * 0.55],
			[x - ux * s + uy * s * 0.55, y - uy * s - ux * s * 0.55]
		],
		fill
	);
}

/** A line with an arrowhead at its end. */
export const arrow = (x1: number, y1: number, x2: number, y2: number, stroke = INK, w = 2, s = 7) =>
	ln(x1, y1, x2 - ((x2 - x1) / (Math.hypot(x2 - x1, y2 - y1) || 1)) * s * 0.6, y2 - ((y2 - y1) / (Math.hypot(x2 - x1, y2 - y1) || 1)) * s * 0.6, stroke, w) +
	arrowHead(x2, y2, x2 - x1, y2 - y1, stroke, s);

// ── the diode family ─────────────────────────────────────────────────────────

export type DiodeKind = 'diode' | 'zener' | 'led' | 'photo' | 'varicap';
export const DIODE_NAMES: Record<DiodeKind, string> = {
	diode: 'rectifier diode',
	zener: 'Zener diode',
	led: 'light-emitting diode (LED)',
	photo: 'photodiode',
	varicap: 'varicap diode'
};

/**
 * A diode symbol along a horizontal lead from 0 to len (local frame, lead at y = 0), anode on the left,
 * cathode bar on the right. `fill` colours the triangle (e.g. when conducting).
 */
export function diodeBody(kind: DiodeKind, len: number, o: { fill?: string; stroke?: string } = {}): string {
	const s = o.stroke ?? INK;
	const m = len / 2;
	const h = 11;
	const a = m - 9;
	const k = m + 9;
	const tail = kind === 'varicap' ? k + 7 : k;
	let out = ln(0, 0, a, 0, s) + ln(tail, 0, len, 0, s);
	out += poly(
		[
			[a, -h],
			[a, h],
			[k, 0]
		],
		o.fill ?? SURF,
		s,
		2
	);
	if (kind === 'zener') out += `<polyline points="${k - 5},${-h - 4} ${k},${-h} ${k},${h} ${k + 5},${h + 4}" fill="none" stroke="${s}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
	else out += ln(k, -h, k, h, s, 2.4);
	if (kind === 'varicap') out += ln(k + 7, -h, k + 7, h, s, 2.4);
	if (kind === 'led' || kind === 'photo') {
		for (const dx of [-2, 8]) {
			const [x1, y1, x2, y2] = kind === 'led' ? [m + dx - 4, -h - 3, m + dx + 6, -h - 15] : [m + dx + 7, -h - 17, m + dx - 2, -h - 5];
			out += arrow(x1, y1, x2, y2, s, 1.6, 6);
		}
	}
	return out;
}

/**
 * A stand-alone diode-family symbol (gallery cards and quiz figures). The accessible name says which diode it
 * is, unless `label` is given: quiz figures pass a neutral one so a screen reader doesn't read out the answer.
 */
export function diodeSymbolSvg(kind: DiodeKind, w = 120, h = 64, o: { labels?: boolean; label?: string } = {}): string {
	const lead = o.labels ? 22 : 8;
	let body = `<g transform="translate(${lead} ${h / 2 + 6})">${diodeBody(kind, w - 2 * lead)}</g>`;
	if (o.labels) body += txt(10, h / 2 + 10, 'A', { size: 13, weight: 800 }) + txt(w - 10, h / 2 + 10, 'K', { size: 13, weight: 800 });
	const label = o.label ?? `Circuit symbol: ${DIODE_NAMES[kind]}`;
	return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}" style="vertical-align:middle;max-width:100%">${body}</svg>`;
}

/** The symbol above a real diode, so the band can be matched to the bar. */
export function diodeAnatomySvg(): string {
	const W = 460;
	const H = 210;
	// symbol drawn 1.5× size: lead from x 130 to 330, bar at 130 + 75.5 × 1.5
	const bar = 130 + 75.5 * 1.5;
	let b = `<g transform="translate(130 62) scale(1.5)">${diodeBody('diode', 133.3)}</g>`;
	b += txt(118, 67, 'A', { size: 16, weight: 800, anchor: 'end' }) + txt(342, 67, 'K', { size: 16, weight: 800, anchor: 'start' });
	b += txt(200, 30, 'anode', { size: 12, fill: INK2 }) + txt(bar + 4, 30, 'cathode (the bar)', { size: 12, fill: INK2, anchor: 'start' });
	b += arrow(150, 100, 225, 100, BLUE, 2.5, 9) + txt(232, 120, 'conventional current, + to −', { size: 12, fill: BLUE, weight: 700, anchor: 'end' });
	// the real part, band lined up under the bar
	const y = 168;
	b += ln(60, y, 150, y, INK2, 3) + ln(270, y, 400, y, INK2, 3);
	b += `<rect x="150" y="${y - 17}" width="120" height="34" rx="8" fill="#22262e" stroke="${LINE}" stroke-width="1.5"/>`;
	b += `<rect x="${bar - 7}" y="${y - 17}" width="14" height="34" fill="#d5d8de"/>`;
	b += ln(bar, 82, bar, y - 21, MUTED, 1.2, ' stroke-dasharray="3 3"');
	b += txt(230, y + 36, 'a real diode: the painted band marks the cathode', { size: 12, fill: INK2 });
	return svg(W, H, b, 'Diode symbol: a triangle pointing at a bar. The triangle side is the anode, the bar is the cathode, and conventional current flows the way the triangle points. Below, a real diode whose painted band marks the cathode.', 440);
}

/** Zener shunt regulator: series resistor from the input, Zener across the output (cathode to +). */
export function zenerRegSvg(): string {
	const W = 460;
	const H = 200;
	const top = 50;
	const bot = 150;
	const zx = 290;
	let b = '';
	b += ln(30, top, 120, top) + `<rect x="120" y="${top - 9}" width="60" height="18" rx="2" fill="${SURF}" stroke="${INK}" stroke-width="2"/>` + ln(180, top, 430, top);
	b += ln(30, bot, 430, bot);
	b += `<circle cx="${zx}" cy="${top}" r="3.6" fill="${INK}"/><circle cx="${zx}" cy="${bot}" r="3.6" fill="${INK}"/>`;
	b += `<g transform="translate(${zx} ${bot}) rotate(-90) scale(1.25)">${diodeBody('zener', (bot - top) / 1.25)}</g>`;
	b += txt(150, top - 18, 'series resistor', { size: 12, fill: INK2 });
	b += txt(zx + 22, (top + bot) / 2 + 4, '5.1 V Zener', { size: 12, anchor: 'start', fill: INK2 });
	b += txt(36, top + 26, 'in: 9–12 V', { size: 12, anchor: 'start', weight: 700 }) + txt(36, top + 42, '(wobbly)', { size: 11, anchor: 'start', fill: MUTED });
	b += txt(424, top + 26, 'out: 5.1 V', { size: 12, anchor: 'end', weight: 700 }) + txt(424, top + 42, '(steady)', { size: 11, anchor: 'end', fill: MUTED });
	b += txt(20, top + 5, '+', { size: 16, weight: 800 }) + txt(20, bot + 5, '−', { size: 16, weight: 800 });
	b += txt(440, top + 5, '+', { size: 16, weight: 800 }) + txt(440, bot + 5, '−', { size: 16, weight: 800 });
	b += txt(230, bot + 32, 'fitted “backwards”: the Zener’s bar (cathode) faces +', { size: 12, fill: INK2 });
	return svg(W, H, b, 'Zener regulator: a resistor in series from the input, and a 5.1 volt Zener diode across the output with its cathode bar facing positive.', 440);
}

// ── transistors ──────────────────────────────────────────────────────────────

export type BjtType = 'npn' | 'pnp';

/**
 * A BJT symbol with its base on the left at (x, y): base lead → bar; collector up-right; emitter down-right
 * with the arrow (out for NPN, in for PNP). Returns the drawing and the terminal end points.
 */
export function bjtBody(type: BjtType, x: number, y: number, o: { stroke?: string; circle?: boolean } = {}) {
	const s = o.stroke ?? INK;
	const bx = x + 34;
	const c = { x: bx + 30, y: y - 42 };
	const e = { x: bx + 30, y: y + 42 };
	let out = '';
	if (o.circle !== false) out += `<circle cx="${bx + 14}" cy="${y}" r="30" fill="${SURF}" stroke="${s}" stroke-width="1.8"/>`;
	out += ln(x, y, bx, y, s) + ln(bx, y - 18, bx, y + 18, s, 3.5);
	out += ln(bx, y - 9, c.x, y - 26, s) + ln(c.x, y - 26, c.x, c.y, s);
	out += ln(bx, y + 9, e.x, y + 26, s) + ln(e.x, y + 26, e.x, e.y, s);
	// arrow on the emitter leg, at about 70 % along it
	const [ax, ay] = [bx + (e.x - bx) * 0.72, y + 9 + (26 - 9) * 0.72];
	const [dx, dy] = [e.x - bx, 26 - 9];
	out += type === 'npn' ? arrowHead(ax + 3, ay + 1.7, dx, dy, s, 9) : arrowHead(bx + 6, y + 12.4, -dx, -dy, s, 9);
	return { body: out, b: { x, y }, c, e };
}

/** NPN or PNP symbol with B/C/E labels, optionally with the three currents drawn on (NPN only). */
export function bjtSymbolSvg(type: BjtType, o: { w?: number; h?: number; labels?: boolean; currents?: boolean; label?: string } = {}): string {
	const W = o.w ?? 150;
	const H = o.h ?? 120;
	const t = bjtBody(type, 22, H / 2);
	let b = t.body;
	if (o.labels !== false) {
		b += txt(t.b.x - 4, t.b.y - 8, 'B', { size: 14, weight: 800, anchor: 'start' });
		b += txt(t.c.x + 8, t.c.y + 12, 'C', { size: 14, weight: 800, anchor: 'start' });
		b += txt(t.e.x + 8, t.e.y - 2, 'E', { size: 14, weight: 800, anchor: 'start' });
	}
	if (o.currents) {
		b += arrow(t.b.x - 18, t.b.y + 14, t.b.x + 14, t.b.y + 14, BLUE, 2, 7) + txt(t.b.x - 18, t.b.y + 32, subTxt('I', 'B'), { size: 13, anchor: 'start', fill: BLUE, raw: true, weight: 700, italic: true });
		b += arrow(t.c.x + 30, t.c.y - 2, t.c.x + 30, t.c.y + 26, BLUE, 2.5, 8) + txt(t.c.x + 38, t.c.y + 16, subTxt('I', 'C'), { size: 13, anchor: 'start', fill: BLUE, raw: true, weight: 700, italic: true });
		b += arrow(t.e.x + 30, t.e.y - 26, t.e.x + 30, t.e.y + 2, BLUE, 3, 8) + txt(t.e.x + 38, t.e.y - 8, subTxt('I', 'E'), { size: 13, anchor: 'start', fill: BLUE, raw: true, weight: 700, italic: true });
	}
	const name = type === 'npn' ? 'NPN transistor: the emitter arrow points out' : 'PNP transistor: the emitter arrow points in';
	return svg(W, H, b, o.label ?? `Circuit symbol: ${name}`, W);
}

// ── valves ───────────────────────────────────────────────────────────────────

/** A triode cut open, its four parts labelled. */
export function triodeCutawaySvg(): string {
	const W = 350;
	const H = 290;
	const RED = 'var(--bad, #c03a28)';
	let b = '';
	b += `<path d="M60 250 L60 70 Q60 22 130 22 Q200 22 200 70 L200 250 Z" fill="${SURF}" stroke="${INK2}" stroke-width="2"/>`;
	b += txt(130, 46, 'vacuum', { size: 11, fill: MUTED, italic: true });
	b += `<rect x="72" y="70" width="10" height="160" rx="2" fill="${INK2}"/><rect x="178" y="70" width="10" height="160" rx="2" fill="${INK2}"/>`;
	for (let yy = 78; yy <= 222; yy += 12) b += `<circle cx="104" cy="${yy}" r="2.2" fill="${ORANGE}"/><circle cx="156" cy="${yy}" r="2.2" fill="${ORANGE}"/>`;
	b += `<rect x="120" y="80" width="20" height="140" rx="3" fill="${BLUE_SOFT}" stroke="${BLUE}" stroke-width="2"/>`;
	let zz = 'M130 84';
	for (let i = 0; i < 9; i++) zz += ` L${i % 2 ? 125 : 135} ${92 + i * 14}`;
	b += `<path d="${zz}" fill="none" stroke="${RED}" stroke-width="2"/>`;
	for (const px of [90, 115, 145, 170]) b += ln(px, 250, px, 272, INK2, 3);
	for (const [ex, ey] of [
		[146, 110],
		[163, 128],
		[150, 176],
		[166, 200],
		[114, 120],
		[97, 136],
		[110, 196],
		[93, 182]
	])
		b += `<circle cx="${ex}" cy="${ey}" r="2.6" fill="${BLUE}"/>`;
	b += arrow(146, 152, 172, 152, BLUE, 1.6, 6) + arrow(114, 152, 88, 152, BLUE, 1.6, 6);
	const lab = (x: number, y: number, ty: number, s: string, fill: string) => ln(x, y, 226, ty, MUTED, 1) + txt(230, ty + 4, s, { size: 13, anchor: 'start', fill, weight: 700 });
	b += lab(184, 84, 70, 'anode (plate)', INK);
	b += lab(157, 113, 112, 'control grid', ORANGE);
	b += lab(139, 160, 154, 'cathode', BLUE);
	b += lab(133, 196, 196, 'heater', RED);
	b += txt(130, 286, 'cut open', { size: 12, fill: MUTED });
	return svg(W, H, b, 'A triode valve cut open: a heater inside the cathode sleeve, a wire-mesh control grid around it, and anode plates outside, all in a vacuum. Electrons leave the hot cathode and fly through the grid to the anode.', 350);
}

/** The triode's circuit symbol, the same four parts labelled. */
export function triodeSymbolSvg(): string {
	const W = 200;
	const H = 290;
	const RED = 'var(--bad, #c03a28)';
	let b = '';
	const cx = 110;
	const cy = 140;
	b += `<circle cx="${cx}" cy="${cy}" r="56" fill="${SURF}" stroke="${INK}" stroke-width="2"/>`;
	b += ln(cx - 22, cy - 30, cx + 22, cy - 30, INK, 3) + ln(cx, cy - 30, cx, cy - 90);
	b += ln(cx - 26, cy, cx + 26, cy, ORANGE, 2.4, ' stroke-dasharray="5 4"') + ln(cx - 26, cy, cx - 76, cy, ORANGE, 2);
	b += `<polyline points="${cx - 22},${cy + 24} ${cx - 22},${cy + 18} ${cx + 22},${cy + 18}" fill="none" stroke="${BLUE}" stroke-width="3"/>` + ln(cx - 22, cy + 24, cx - 22, cy + 76, BLUE);
	b += `<polyline points="${cx - 4},${cy + 76} ${cx + 6},${cy + 36} ${cx + 16},${cy + 76}" fill="none" stroke="${RED}" stroke-width="2"/>`;
	b += txt(cx + 8, cy - 76, 'anode', { size: 12, anchor: 'start' });
	b += txt(cx - 78, cy - 18, 'grid', { size: 12, anchor: 'start', fill: ORANGE });
	b += txt(cx - 28, cy + 90, 'cathode', { size: 12, anchor: 'end', fill: BLUE });
	b += txt(cx + 20, cy + 90, 'heater', { size: 12, anchor: 'start', fill: RED });
	b += txt(cx, 286, 'circuit symbol', { size: 12, fill: MUTED });
	return svg(W, H, b, 'Triode circuit symbol: anode plate at the top, dashed control grid across the middle, cathode below it and the heater underneath, inside a circle.', 200);
}

// ── transformer, amplifier, power supply ─────────────────────────────────────

/** Transformer symbol: two coils either side of two core lines. */
export function transformerSymbolSvg(): string {
	const W = 320;
	const H = 160;
	const coil = (x: number, flip: boolean) => {
		let d = `M${x} 45`;
		for (let i = 0; i < 4; i++) d += ` a 10 10 0 0 ${flip ? 0 : 1} 0 20`;
		return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2.2"/>`;
	};
	let b = coil(140, true) + coil(180, false);
	b += ln(156, 40, 156, 130, INK, 2.5) + ln(164, 40, 164, 130, INK, 2.5);
	b += ln(60, 45, 140, 45) + ln(60, 125, 140, 125) + ln(180, 45, 260, 45) + ln(180, 125, 260, 125);
	b += txt(85, 26, 'primary (in)', { size: 12, fill: INK2 }) + txt(235, 26, 'secondary (out)', { size: 12, fill: INK2 });
	b += txt(160, 152, 'iron core', { size: 11, fill: MUTED });
	return svg(W, H, b, 'Transformer symbol: a primary coil and a secondary coil either side of two straight lines, which stand for the iron core.', 300);
}

/** A small wave in, an amplifier triangle, a big copy out, powered from the supply. */
export function ampChainSvg(): string {
	const W = 520;
	const H = 170;
	const sine = (x0: number, w: number, a: number) =>
		`<path d="${plotPath((u) => Math.sin(2 * Math.PI * 2 * u), 0, 1, (u) => x0 + u * w, (v) => 75 - v * a, 120)}" fill="none" stroke="${BLUE}" stroke-width="2.4"/>`;
	let b = sine(20, 120, 14) + sine(370, 130, 48);
	b += arrow(150, 75, 198, 75, INK2, 2);
	b += poly(
		[
			[205, 30],
			[205, 120],
			[300, 75]
		],
		SURF,
		INK,
		2.5
	);
	b += arrow(300, 75, 360, 75, INK2, 2);
	b += arrow(252, 165, 252, 108, ORANGE, 2.5, 8) + txt(244, 160, 'energy from the DC supply', { size: 12, anchor: 'end', fill: ORANGE, weight: 700 });
	b += txt(80, 120, '2 W in', { size: 13, weight: 700 }) + txt(435, 160, '50 W out', { size: 13, weight: 700 });
	b += txt(238, 80, '×25', { size: 13, weight: 800, mono: true });
	return svg(W, H, b, 'Amplifier: a small 2 watt wave goes in, a bigger copy of 50 watts comes out. The extra energy comes from the DC power supply, not from the signal.', 500);
}

export type MiniWave = 'mains' | 'ac' | 'bumps' | 'ripple' | 'flat';
/** Tiny sketch of a voltage for the stages of a power supply. */
export function miniWaveSvg(kind: MiniWave): string {
	const W = 110;
	const H = 54;
	const mid = kind === 'mains' || kind === 'ac' ? 27 : 46;
	const X = (u: number) => 6 + u * 98;
	const f = {
		mains: (u: number) => 21 * Math.sin(4 * Math.PI * u),
		ac: (u: number) => 11 * Math.sin(4 * Math.PI * u),
		bumps: (u: number) => 30 * Math.abs(Math.sin(4 * Math.PI * u)),
		ripple: (u: number) => 26 + 3 * Math.abs(Math.cos(4 * Math.PI * u)) - 1.5,
		flat: () => 24
	}[kind];
	let b = ln(6, mid, 104, mid, LINE, 1.2);
	b += `<path d="${plotPath(f, 0, 1, X, (v) => mid - v, 120)}" fill="none" stroke="${BLUE}" stroke-width="2.2"/>`;
	return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" style="display:block;margin:0 auto">${b}</svg>`;
}

// ── rectifier traces (lesson and quiz) ───────────────────────────────────────

export type TraceKind = 'ac' | 'half' | 'full' | 'smoothed';
/** A bridge with a reservoir capacitor: tops up at every peak, sags steadily in between (sampled at u/400). */
const SMOOTH = (() => {
	const out: number[] = [];
	let vc = 1;
	for (let i = 0; i <= 800; i++) {
		vc = Math.max(Math.abs(Math.sin((2 * Math.PI * i) / 400)), vc - 0.3 / 400);
		out.push(vc);
	}
	return out;
})();
const TRACE_F: Record<TraceKind, (u: number) => number> = {
	ac: (u) => Math.sin(2 * Math.PI * u),
	half: (u) => Math.max(0, Math.sin(2 * Math.PI * u)),
	full: (u) => Math.abs(Math.sin(2 * Math.PI * u)),
	smoothed: (u) => SMOOTH[Math.max(0, Math.min(SMOOTH.length - 1, Math.round(u * 400)))]
};
export const TRACE_NAMES: Record<TraceKind, string> = {
	ac: 'a full sine wave, positive and negative',
	half: 'positive bumps with flat gaps between them',
	full: 'positive bumps with no gaps',
	smoothed: 'a nearly steady voltage with a small ripple'
};

/**
 * Voltage against time over two mains cycles (0–40 ms). With `input`, the AC in is drawn dashed behind. The
 * accessible name describes the shape unless `label` is given (quiz choices pass a neutral one).
 */
export function rectifierTraceSvg(kind: TraceKind, o: { w?: number; h?: number; input?: boolean; axes?: boolean; label?: string } = {}): string {
	const W = o.w ?? 240;
	const H = o.h ?? 120;
	const axes = o.axes ?? false;
	const x0 = axes ? 44 : 10;
	const x1 = W - 10;
	const mid = kind === 'ac' || o.input ? (H - (axes ? 22 : 0)) / 2 + 2 : H - (axes ? 30 : 14);
	const amp = kind === 'ac' || o.input ? mid - 12 : mid - 14;
	const X = (u: number) => x0 + ((x1 - x0) * u) / 2;
	const Y = (v: number) => mid - v * amp;
	let b = ln(x0, mid, x1, mid, LINE, 1.4);
	if (axes) {
		b += ln(x0, 8, x0, H - 24, LINE, 1.4);
		for (const ms of [0, 10, 20, 30, 40]) b += txt(X(ms / 20), H - 6, ms === 40 ? '40 ms' : `${ms}`, { size: 10, fill: MUTED, mono: true, anchor: ms === 40 ? 'end' : 'middle' });
		b += txt(x0 - 6, mid + 4, '0 V', { size: 10, fill: MUTED, anchor: 'end', mono: true });
	}
	if (o.input) b += `<path d="${plotPath(TRACE_F.ac, 0, 2, X, Y, 240)}" fill="none" stroke="${INK2}" stroke-opacity="0.45" stroke-width="1.6" stroke-dasharray="5 4"/>`;
	b += `<path d="${plotPath(TRACE_F[kind], 0, 2, X, Y, 360)}" fill="none" stroke="${BLUE}" stroke-width="2.6" stroke-linejoin="round"/>`;
	const label = o.label ?? `Voltage against time: ${TRACE_NAMES[kind]}`;
	return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}" style="max-width:100%;height:auto;display:block;margin:0 auto">${b}</svg>`;
}

// ── amplifier classes ────────────────────────────────────────────────────────

/** Bias for each class, matching the ClassBias widget's model. */
export const CLASS_BIAS = { A: 1.0, AB: 0.78, B: TURN_ON, C: 0.52 } as const;
export type ClassKey = keyof typeof CLASS_BIAS;

/** Output current over two cycles for a class, with the input drawn faintly above for timing. */
export function classOutputSvg(cls: ClassKey, o: { w?: number; h?: number; title?: boolean } = {}): string {
	const W = o.w ?? 300;
	const H = o.h ?? 160;
	const x0 = 12;
	const x1 = W - 12;
	const X = (deg: number) => x0 + ((x1 - x0) * deg) / 720;
	const bias = CLASS_BIAS[cls];
	const inMid = 34;
	const outBase = H - 14;
	const outH = H - 90;
	const outScale = outH / collectorCurrent(1.0 + SWING);
	let b = '';
	b += txt(x0, 12, 'input', { size: 11, fill: MUTED, anchor: 'start' });
	b += ln(x0, inMid, x1, inMid, LINE, 1);
	b += `<path d="${plotPath((d) => Math.sin((d * Math.PI) / 180), 0, 720, X, (v) => inMid - v * 14, 200)}" fill="none" stroke="${INK2}" stroke-opacity="0.5" stroke-width="1.6" stroke-dasharray="5 4"/>`;
	b += txt(x0, outBase - outH - 6, 'output current', { size: 11, fill: MUTED, anchor: 'start' });
	b += ln(x0, outBase, x1, outBase, LINE, 1.4);
	const f = (d: number) => collectorCurrent(bias + SWING * Math.sin((d * Math.PI) / 180));
	b += `<path d="${plotPath(f, 0, 720, X, (v) => outBase - v * outScale, 360)}" fill="none" stroke="${BLUE}" stroke-width="2.6" stroke-linejoin="round"/>`;
	if (o.title) b += txt(x1, 14, `Class ${cls}`, { size: 12, anchor: 'end', weight: 800 });
	return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="An amplifier's output current over two cycles of the input${o.title ? `: class ${cls}` : ''}" style="max-width:100%;height:auto;display:block;margin:0 auto">${b}</svg>`;
}
