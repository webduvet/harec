/**
 * Drawings for the resonance module, as SVG strings (usable in lessons via {@html}, in widgets, and as quiz
 * figures or choices). Colours come from CSS variables with fallbacks, as in waves/wave.ts.
 */
import { SLOTS, isShunt, type Board, type Part, type Slot } from './resonance-math';
import { plotPath } from '../waves/wave';

const INK = 'var(--ink, #1b2232)';
const INK2 = 'var(--ink-2, #475166)';
const MUTED = 'var(--muted, #6f778a)';
const LINE = 'var(--line-strong, #cbc2ad)';
const SURF = 'var(--surface, #fff)';
const BLUE = 'var(--series, #257de0)';
const BLUE_SOFT = 'var(--series-soft, #cfe3fa)';
const ORANGE = 'var(--series-2, #f47230)';
const AQUA = 'var(--series-3, #00b894)';
const SANS = 'font-family="var(--font-sans, sans-serif)"';
const MONO = 'font-family="var(--font-mono, monospace)"';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const ln = (x1: number, y1: number, x2: number, y2: number, stroke = INK, w = 2, extra = '') =>
	`<line x1="${r(x1)}" y1="${r(y1)}" x2="${r(x2)}" y2="${r(y2)}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"${extra}/>`;
const r = (v: number) => Math.round(v * 10) / 10;
const txt = (x: number, y: number, s: string, o: { size?: number; anchor?: string; weight?: number; fill?: string; mono?: boolean; raw?: boolean } = {}) =>
	`<text x="${r(x)}" y="${r(y)}" font-size="${o.size ?? 12}" text-anchor="${o.anchor ?? 'middle'}" font-weight="${o.weight ?? 600}" fill="${o.fill ?? INK}" ${o.mono ? MONO : SANS}>${o.raw ? s : esc(s)}</text>`;
/** "X_L" style label: a letter with a subscript (SVG tspan). */
export const subTxt = (main: string, sub: string) => `${esc(main)}<tspan baseline-shift="sub" font-size="75%">${esc(sub)}</tspan>`;
const svg = (w: number, h: number, body: string, label: string, maxWidth = w) =>
	`<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${maxWidth}px;display:block;margin:0 auto" role="img" aria-label="${esc(label)}">${body}</svg>`;

// ── component symbols, drawn along a horizontal line from (0,0) to (len,0) ─────────────

export type SymbolKind = 'coil' | 'coil-core' | 'coil-var' | 'cap' | 'cap-var' | 'cap-pol' | 'crystal' | 'res';

function arrowThrough(cx: number, cy: number, size = 20): string {
	const x1 = cx - size;
	const y1 = cy + size * 0.75;
	const x2 = cx + size;
	const y2 = cy - size * 0.75;
	const a = Math.atan2(y2 - y1, x2 - x1);
	const h = 7;
	const p1 = [x2 - h * Math.cos(a - 0.45), y2 - h * Math.sin(a - 0.45)];
	const p2 = [x2 - h * Math.cos(a + 0.45), y2 - h * Math.sin(a + 0.45)];
	return ln(x1, y1, x2 - 3 * Math.cos(a), y2 - 3 * Math.sin(a), INK, 1.8) + `<polygon points="${r(x2)},${r(y2)} ${r(p1[0])},${r(p1[1])} ${r(p2[0])},${r(p2[1])}" fill="${INK}"/>`;
}

/** Coil humps between x0 and x0 + 4·2·rad, bulging towards negative y. */
function humps(x0: number, rad = 5.5, n = 4): string {
	let d = `M${r(x0)} 0`;
	for (let i = 0; i < n; i++) d += ` a${rad} ${rad} 0 0 1 ${2 * rad} 0`;
	return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
}

/** One symbol drawn along a horizontal lead from 0 to len (local coordinates, lead at y = 0). */
export function symbolBody(kind: SymbolKind, len: number): string {
	const mid = len / 2;
	switch (kind) {
		case 'coil':
		case 'coil-core':
		case 'coil-var': {
			const bw = 44;
			const l = mid - bw / 2;
			let s = ln(0, 0, l, 0) + ln(l + bw, 0, len, 0) + humps(l);
			if (kind === 'coil-core') s += ln(l, -9, l + bw, -9, INK, 2) + ln(l, -13, l + bw, -13, INK, 2);
			if (kind === 'coil-var') s += arrowThrough(mid, -4, 20);
			return s;
		}
		case 'cap':
		case 'cap-var':
		case 'cap-pol': {
			const g = 4;
			let s = ln(0, 0, mid - g, 0) + ln(mid + g, 0, len, 0) + ln(mid - g, -13, mid - g, 13, INK, 3);
			if (kind === 'cap-pol') {
				s += `<path d="M${r(mid + g + 5)} -13 Q${r(mid + g - 1)} 0 ${r(mid + g + 5)} 13" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
				s += txt(mid - g - 9, -8, '+', { size: 14, weight: 800 });
			} else s += ln(mid + g, -13, mid + g, 13, INK, 3);
			if (kind === 'cap-var') s += arrowThrough(mid, 0, 17);
			return s;
		}
		case 'crystal': {
			return (
				ln(0, 0, mid - 11, 0) +
				ln(mid + 11, 0, len, 0) +
				ln(mid - 11, -12, mid - 11, 12, INK, 2.5) +
				ln(mid + 11, -12, mid + 11, 12, INK, 2.5) +
				`<rect x="${r(mid - 6)}" y="-11" width="12" height="22" rx="1" fill="${SURF}" stroke="${INK}" stroke-width="2"/>`
			);
		}
		case 'res': {
			const bw = 36;
			return ln(0, 0, mid - bw / 2, 0) + ln(mid + bw / 2, 0, len, 0) + `<rect x="${r(mid - bw / 2)}" y="-7" width="${bw}" height="14" rx="1.5" fill="${SURF}" stroke="${INK}" stroke-width="2"/>`;
		}
	}
}

/** A stand-alone symbol (for galleries and quiz choices). */
export function partSymbolSvg(kind: SymbolKind, w = 120, h = 56): string {
	const names: Record<SymbolKind, string> = {
		coil: 'fixed coil',
		'coil-core': 'coil with a ferrite core',
		'coil-var': 'variable coil',
		cap: 'fixed capacitor',
		'cap-var': 'variable capacitor',
		'cap-pol': 'polarised (electrolytic) capacitor',
		crystal: 'quartz crystal',
		res: 'resistor'
	};
	const y = kind.startsWith('coil') ? h / 2 + 6 : h / 2;
	return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Circuit symbol: ${names[kind]}" style="vertical-align:middle"><g transform="translate(6 ${y})">${symbolBody(kind, w - 12)}</g></svg>`;
}

// ── parts on the filter ladder ──────────────────────────────────────────────

/** Draw a bench part along a lead of length len (local frame). Parallel LC needs about ±20 px of height. */
function partBody(p: Part, len: number): string {
	const mid = len / 2;
	switch (p) {
		case 'empty':
			return '';
		case 'coil':
			return symbolBody('coil', len);
		case 'cap':
			return symbolBody('cap', len);
		case 'res':
			return symbolBody('res', len);
		case 'seriesLC': {
			// coil then capacitor, one after the other
			const a = mid - 30;
			return (
				ln(0, 0, a, 0) +
				humps(a, 5, 4) +
				ln(a + 40, 0, mid + 14, 0) +
				ln(mid + 14, -12, mid + 14, 12, INK, 3) +
				ln(mid + 21, -12, mid + 21, 12, INK, 3) +
				ln(mid + 21, 0, len, 0)
			);
		}
		case 'parallelLC': {
			// two branches side by side: coil on one, capacitor on the other
			const a = mid - 30;
			const b = mid + 30;
			const up = -17;
			const dn = 17;
			return (
				ln(0, 0, a, 0) +
				ln(b, 0, len, 0) +
				ln(a, up, a, dn) +
				ln(b, up, b, dn) +
				`<circle cx="${r(a)}" cy="0" r="3.2" fill="${INK}"/><circle cx="${r(b)}" cy="0" r="3.2" fill="${INK}"/>` +
				ln(a, up, mid - 20, up) +
				`<g transform="translate(${r(mid - 20)} ${up})">${humps(0, 5, 4)}</g>` +
				ln(mid + 20, up, b, up) +
				ln(a, dn, mid - 4, dn) +
				ln(mid - 4, dn - 10, mid - 4, dn + 10, INK, 3) +
				ln(mid + 4, dn - 10, mid + 4, dn + 10, INK, 3) +
				ln(mid + 4, dn, b, dn)
			);
		}
	}
}

export const PART_NAME: Record<Part, string> = {
	empty: 'nothing',
	coil: 'coil',
	cap: 'capacitor',
	res: 'resistor',
	seriesLC: 'series LC',
	parallelLC: 'parallel LC'
};
const PART_TAG: Partial<Record<Part, string>> = { coil: 'L', cap: 'C', res: 'R' };

/** Geometry of the bench drawing, shared with widgets that overlay buttons on it. */
export const LADDER = {
	W: 600,
	H: 214,
	top: 52,
	bottom: 166,
	srcX: 46,
	loadX: 556,
	/** shunt slots: x of the vertical branch; series slots: [x1, x2] along the top line */
	slot: { P0: 124, S1: [170, 282], P1: 328, S2: [374, 486] } as { P0: number; S1: [number, number]; P1: number; S2: [number, number] }
};

/** Bounding box of a slot in viewBox units (for hit areas). */
export function slotBox(s: Slot): { x: number; y: number; w: number; h: number } {
	const L = LADDER;
	if (isShunt(s)) {
		const x = L.slot[s as 'P0' | 'P1'];
		return { x: x - 30, y: L.top + 8, w: 60, h: L.bottom - L.top - 16 };
	}
	const [x1, x2] = L.slot[s as 'S1' | 'S2'];
	return { x: x1, y: L.top - 30, w: x2 - x1, h: 60 };
}

export interface LadderOpts {
	/** draw slot outlines for empty slots and labels (for the interactive bench) */
	bench?: boolean;
	/** slot to highlight (selected in the bench) */
	selected?: Slot | null;
	/** label the parts L, C, R */
	tags?: boolean;
	/** show "source" / "load" / "return path" captions */
	captions?: boolean;
	label?: string;
	maxWidth?: number;
	/** draw the signal's route at the tuned frequency: through the part to the load, or back via the shortcut */
	route?: 'to-load' | 'shortcut' | 'blocked' | null;
	/** crop the empty right-hand part (static figures with only S1/P1) */
	compact?: boolean;
	/** larger labels, for figures shown small (quiz questions, lesson galleries) so they stay readable on a phone */
	bigLabels?: boolean;
}

/** A source on the left, a load on the right, the signal path along the top, the return path along the bottom. */
export function ladderSvg(board: Board, o: LadderOpts = {}): string {
	const L = LADDER;
	const out: string[] = [];
	const { top, bottom } = L;
	const midY = (top + bottom) / 2;
	const loadX = o.compact ? 420 : L.loadX;
	const W = o.compact ? 470 : L.W;
	/** label scale: the full-width drawing is shrunk more, so its labels grow more */
	const k = o.bigLabels ? (o.compact ? 1.25 : 1.5) : 1;
	// highlight the selected slot first, behind everything
	if (o.selected) {
		const b = slotBox(o.selected);
		out.push(`<rect x="${b.x - 4}" y="${b.y - 4}" width="${b.w + 8}" height="${b.h + 8}" rx="10" fill="var(--accent-soft, #fcead2)" stroke="var(--accent, #d9730d)" stroke-width="2"/>`);
	}
	// source
	out.push(ln(L.srcX, top, L.srcX, midY - 17), ln(L.srcX, midY + 17, L.srcX, bottom));
	out.push(`<circle cx="${L.srcX}" cy="${midY}" r="17" fill="${SURF}" stroke="${INK}" stroke-width="2"/>`);
	out.push(`<path d="M${L.srcX - 9} ${midY} q4.5 -9 9 0 t9 0" fill="none" stroke="${INK}" stroke-width="2"/>`);
	// top line, broken by series slots that hold a part
	let x = L.srcX;
	const seriesParts: [Slot, number, number][] = [];
	for (const s of ['S1', 'S2'] as const) {
		const [x1, x2] = L.slot[s];
		const p = board[s] ?? 'empty';
		if (o.compact && s === 'S2') continue;
		if (p !== 'empty') {
			out.push(ln(x, top, x1, top));
			seriesParts.push([s, x1, x2]);
			x = x2;
		}
	}
	out.push(ln(x, top, loadX, top));
	out.push(ln(L.srcX, bottom, loadX, bottom));
	for (const [s, x1, x2] of seriesParts) {
		const p = board[s]!;
		out.push(`<g transform="translate(${x1} ${top})">${partBody(p, x2 - x1)}</g>`);
		if (o.tags && PART_TAG[p]) out.push(txt((x1 + x2) / 2, top - (p === 'coil' ? 18 : 20), PART_TAG[p]!, { size: 13 * k, weight: 700 }));
	}
	// shunt parts, from the top line down to the return line
	for (const s of ['P0', 'P1'] as const) {
		const p = board[s] ?? 'empty';
		const sx = L.slot[s];
		if (p === 'empty') continue;
		out.push(`<circle cx="${sx}" cy="${top}" r="3.4" fill="${INK}"/><circle cx="${sx}" cy="${bottom}" r="3.4" fill="${INK}"/>`);
		out.push(`<g transform="translate(${sx} ${top}) rotate(90)">${partBody(p, bottom - top)}</g>`);
		if (o.tags && PART_TAG[p]) out.push(txt(sx + (p === 'coil' ? -22 - 3 * (k - 1) : 22 + 3 * (k - 1)), midY + 5 * k, PART_TAG[p]!, { size: 13 * k, weight: 700, anchor: 'middle' }));
	}
	// load
	out.push(`<rect x="${loadX - 8}" y="${midY - 20}" width="16" height="40" rx="1.5" fill="${SURF}" stroke="${INK}" stroke-width="2"/>`);
	out.push(ln(loadX, top, loadX, midY - 20), ln(loadX, midY + 20, loadX, bottom));
	if (o.captions !== false) {
		out.push(txt(L.srcX, top - 14, 'source', { size: 12 * k, fill: INK2 }));
		out.push(txt(loadX, top - 14, 'load', { size: 12 * k, fill: INK2 }));
		out.push(txt((L.srcX + loadX) / 2, bottom + 17 + 3 * k, 'return path (back to the source)', { size: 11 * k, fill: MUTED, weight: 500 }));
	}
	// empty slot placeholders for the bench
	if (o.bench) {
		for (const s of SLOTS) {
			const b = slotBox(s);
			const p = board[s] ?? 'empty';
			if (p === 'empty')
				out.push(`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="8" fill="none" stroke="${MUTED}" stroke-width="1.5" stroke-dasharray="4 4"/>`);
			const lbl = isShunt(s) ? 'across' : 'in line';
			const ly = isShunt(s) ? bottom + 36 : top - 36;
			out.push(txt(b.x + b.w / 2, ly, lbl, { size: 11, fill: MUTED, weight: 600 }));
		}
	}
	if (o.route) out.push(routeArrows(board, o.route, loadX));
	const label = o.label ?? describeBoard(board);
	return `<svg viewBox="0 0 ${W} ${L.H + (o.bench ? 14 : 0)}" width="100%" style="max-width:${o.maxWidth ?? W}px;display:block;margin:0 auto" role="img" aria-label="${esc(label)}">${out.join('')}</svg>`;
}

/** Orange arrows showing where the tuned-frequency signal goes (for the single-LC bench). */
function routeArrows(board: Board, route: 'to-load' | 'shortcut' | 'blocked', loadX: number): string {
	const L = LADDER;
	const y = L.top - 36;
	const dash = ' stroke-dasharray="7 5" marker-end="url(#rt-ah)"';
	const a = (x1: number, y1: number, x2: number, y2: number) => ln(x1, y1, x2, y2, ORANGE, 3.5, dash);
	let s = `<defs><marker id="rt-ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="${ORANGE}"/></marker></defs>`;
	if (route === 'to-load') {
		s += a(L.srcX + 24, y, loadX - 12, y);
		s += txt((L.srcX + loadX) / 2, y + 16, 'reaches the load', { size: 12, fill: ORANGE, weight: 800 });
	} else if (route === 'shortcut' && board.P1 && board.P1 !== 'empty') {
		const sx = L.slot.P1;
		s += ln(L.srcX + 24, y, sx - 30, y, ORANGE, 3.5, ' stroke-dasharray="7 5"');
		s += a(sx - 30, y, sx - 30, L.bottom - 10);
		s += txt(sx - 38, (L.top + L.bottom) / 2 + 4, 'shortcut home', { size: 12, fill: ORANGE, weight: 800, anchor: 'end' });
	} else if (route === 'blocked') {
		const [x1] = L.slot.S1;
		s += a(L.srcX + 24, y, x1 - 4, y);
		s += ln(x1 + 6, y - 8, x1 + 20, y + 6, ORANGE, 3.5) + ln(x1 + 20, y - 8, x1 + 6, y + 6, ORANGE, 3.5);
		s += txt(x1 + 28, y + 5, 'blocked', { size: 12, fill: ORANGE, weight: 800, anchor: 'start' });
	}
	return s;
}

export function describeBoard(board: Board): string {
	const parts = SLOTS.filter((s) => (board[s] ?? 'empty') !== 'empty').map((s) => `${PART_NAME[board[s]!]} ${isShunt(s) ? 'across the line' : 'in the line'}`);
	return parts.length ? `Filter circuit: ${parts.join(', then ')}, between a source and a load` : 'A source connected straight to a load, no filter';
}

// ── response sketches ───────────────────────────────────────────────────────

export type ShapeKind = 'low-pass' | 'high-pass' | 'band-pass' | 'band-stop';

/** An idealised frequency response: amplitude up, frequency across. */
export function responseSketchSvg(kind: ShapeKind, o: { caption?: boolean; maxWidth?: number } = {}): string {
	const W = 200;
	const H = o.caption === false ? 120 : 140;
	const x0 = 26;
	const x1 = 186;
	const y0 = 100;
	const yT = 26;
	const lowY = 92;
	const X = (u: number) => x0 + (x1 - x0) * u;
	const pts: [number, number][] = {
		'low-pass': [
			[0, 1],
			[0.42, 1],
			[0.56, 0],
			[1, 0]
		],
		'high-pass': [
			[0, 0],
			[0.44, 0],
			[0.58, 1],
			[1, 1]
		],
		'band-pass': [
			[0, 0],
			[0.3, 0],
			[0.4, 1],
			[0.6, 1],
			[0.7, 0],
			[1, 0]
		],
		'band-stop': [
			[0, 1],
			[0.3, 1],
			[0.4, 0],
			[0.6, 0],
			[0.7, 1],
			[1, 1]
		]
	}[kind] as [number, number][];
	const Y = (v: number) => lowY - (lowY - yT) * v;
	const d = pts.map(([u, v], i) => `${i ? 'L' : 'M'}${r(X(u))} ${r(Y(v))}`).join(' ');
	const area = `${d} L${r(X(1))} ${y0} L${r(X(0))} ${y0} Z`;
	let s = '';
	s += `<path d="${area}" fill="${BLUE_SOFT}" opacity="0.8"/>`;
	s += ln(x0, y0, x1 + 6, y0, LINE, 1.5) + ln(x0, y0, x0, yT - 10, LINE, 1.5);
	s += `<path d="${d}" fill="none" stroke="${BLUE}" stroke-width="2.5" stroke-linejoin="round"/>`;
	s += txt(x0 - 10, yT - 2, 'A', { size: 12, weight: 700, fill: MUTED });
	s += txt(x1 + 8, y0 + 14, 'f', { size: 12, weight: 700, fill: MUTED });
	if (o.caption !== false) s += txt(W / 2, H - 8, kind, { size: 14, weight: 700 });
	return svg(W, H, s, `Frequency response sketch: ${kind}. Amplitude up, frequency across.`, o.maxWidth ?? 200);
}

/** Impedance against frequency for an LC circuit: a dip (series LC) or a peak (parallel LC). */
export function impedanceSketchSvg(kind: 'series' | 'parallel'): string {
	const W = 260;
	const H = 160;
	const x0 = 34;
	const x1 = 240;
	const y0 = 124;
	const X = (u: number) => x0 + (x1 - x0) * u;
	const Y = (v: number) => y0 - 96 * v;
	const peak = (u: number) => 1 / Math.sqrt(1 + (14 * (u - 0.5)) ** 2);
	const shape = kind === 'series' ? (u: number) => 1 - 0.93 * peak(u) : (u: number) => 0.04 + 0.93 * peak(u);
	let s = ln(x0, y0, x1 + 6, y0, LINE, 1.5) + ln(x0, y0, x0, 16, LINE, 1.5);
	s += ln(X(0.5), y0, X(0.5), 20, MUTED, 1.2, ' stroke-dasharray="3 4"');
	s += `<path d="${plotPath(shape, 0, 1, X, Y, 160)}" fill="none" stroke="${BLUE}" stroke-width="2.5"/>`;
	s += txt(x0 - 8, 20, 'Z', { size: 13, weight: 700, fill: MUTED, anchor: 'end' });
	s += txt(x1 + 4, y0 + 15, 'f', { size: 13, weight: 700, fill: MUTED });
	s += txt(X(0.5), y0 + 15, subTxt('f', 'res'), { size: 12, fill: MUTED, raw: true });
	const note = kind === 'series' ? 'lowest at resonance' : 'highest at resonance';
	s += txt(X(0.5) + 8, 22, note, { size: 11, fill: INK2, anchor: 'start' });
	return svg(W, H, s, `Impedance of a ${kind} LC circuit against frequency: ${note}`, 260);
}

// ── a realistic band-pass response with its anatomy labelled ────────────────

export function bandpassAnatomySvg(): string {
	const W = 620;
	const H = 270;
	const x0 = 68;
	const x1 = 600;
	const y0 = 212;
	const yTop = 40;
	const X = (u: number) => x0 + (x1 - x0) * u;
	const Y = (v: number) => y0 - (y0 - yTop) * v;
	// 3-pole Butterworth-like shape around u = 0.5, half-power half-width 0.1
	const uEdge = 0.1;
	const g = (u: number) => 1 / Math.sqrt(1 + ((u - 0.5) / uEdge) ** 6);
	const curve = plotPath(g, 0, 1, X, Y, 300);
	const u60 = uEdge * Math.pow(1110, 1 / 6); // where the curve has all but vanished (about 3 % of the voltage)
	let s = '';
	// zones
	const band = (u1: number, u2: number, fill: string, op: number) =>
		`<rect x="${r(X(u1))}" y="${yTop - 8}" width="${r(X(u2) - X(u1))}" height="${r(y0 - yTop + 8)}" fill="${fill}" opacity="${op}"/>`;
	s += band(0.5 - uEdge, 0.5 + uEdge, BLUE_SOFT, 0.7);
	s += band(0.5 - u60, 0.5 - uEdge, 'var(--surface-3, #e8e2d4)', 0.7);
	s += band(0.5 + uEdge, 0.5 + u60, 'var(--surface-3, #e8e2d4)', 0.7);
	s += ln(x0, y0, x1, y0, LINE, 1.5) + ln(x0, y0, x0, yTop - 14, LINE, 1.5);
	s += ln(x0, Y(Math.SQRT1_2), x1, Y(Math.SQRT1_2), ORANGE, 2, ' stroke-dasharray="7 5"');
	s += ln(x0 - 4, Y(1), x0, Y(1), MUTED, 1.5);
	s += txt(x0 - 8, Y(1) + 4, '1', { size: 11, anchor: 'end', fill: MUTED, mono: true });
	s += txt(x0 - 8, Y(Math.SQRT1_2) + 4, '0.707', { size: 11, anchor: 'end', fill: ORANGE, mono: true, weight: 700 });
	s += txt(x0 - 8, y0 + 4, '0', { size: 11, anchor: 'end', fill: MUTED, mono: true });
	s += `<path d="${curve}" fill="none" stroke="${BLUE}" stroke-width="2.5"/>`;
	s += txt(x1, Y(Math.SQRT1_2) - 7, 'half power', { size: 12, anchor: 'end', fill: ORANGE, weight: 700 });
	// bandwidth bracket
	const yb = Y(Math.SQRT1_2) + 22;
	s += ln(X(0.5 - uEdge), Y(Math.SQRT1_2), X(0.5 - uEdge), yb + 4, INK, 1.2, ' stroke-dasharray="2 3"');
	s += ln(X(0.5 + uEdge), Y(Math.SQRT1_2), X(0.5 + uEdge), yb + 4, INK, 1.2, ' stroke-dasharray="2 3"');
	s += `<defs><marker id="bpa-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${INK}"/></marker></defs>`;
	s += ln(X(0.5 - uEdge) + 2, yb, X(0.5 + uEdge) - 2, yb, INK, 1.8, ' marker-start="url(#bpa-ah)" marker-end="url(#bpa-ah)"');
	s += txt(X(0.5), yb + 17, 'bandwidth B', { size: 13, weight: 800 });
	s += txt(X(0.5), yTop - 14, 'passband', { size: 12, weight: 700, fill: BLUE });
	s += txt(X(0.5 - (uEdge + u60) / 2), y0 - 70, 'transition', { size: 11, fill: INK2 });
	s += txt(X(0.5 - (uEdge + u60) / 2), y0 - 56, 'band', { size: 11, fill: INK2 });
	s += txt(X(0.5 + (uEdge + u60) / 2), y0 - 70, 'transition', { size: 11, fill: INK2 });
	s += txt(X(0.5 + (uEdge + u60) / 2), y0 - 56, 'band', { size: 11, fill: INK2 });
	s += txt((x0 + X(0.5 - u60)) / 2, y0 - 22, 'stopband', { size: 12, fill: INK2, weight: 700 });
	s += txt((x1 + X(0.5 + u60)) / 2, y0 - 22, 'stopband', { size: 12, fill: INK2, weight: 700 });
	s += ln(X(0.5), y0, X(0.5), y0 + 5, MUTED, 1.5);
	s += txt(X(0.5), y0 + 19, subTxt('f', 'res'), { size: 12, fill: MUTED, raw: true });
	s += txt(x1, y0 + 19, 'frequency →', { size: 12, fill: MUTED, anchor: 'end' });
	s += `<text x="12" y="${(y0 + yTop) / 2}" font-size="12" fill="${MUTED}" text-anchor="middle" transform="rotate(-90 12 ${(y0 + yTop) / 2})" ${SANS}>amplitude (voltage)</text>`;
	return svg(W, H, s, 'A real band-pass response: the passband between the two half-power points (0.707 of the peak voltage) is the bandwidth B; on each side a transition band slopes down into a stopband.', 620);
}

// ── reactance against frequency ─────────────────────────────────────────────

/** Two small charts: a coil's reactance rising with frequency and a capacitor's falling. */
export function reactanceChartsSvg(): string {
	const W = 620;
	const H = 220;
	const panel = (ox: number, kind: 'L' | 'C') => {
		const x0 = ox + 46;
		const x1 = ox + 278;
		const y0 = 170;
		const yT = 30;
		const X = (f: number) => x0 + (x1 - x0) * (f / 30);
		const Y = (v: number) => y0 - (y0 - yT) * (v / 400);
		const fn = kind === 'L' ? (f: number) => 2 * Math.PI * f * 2 : (f: number) => 1 / (2 * Math.PI * f * 1e6 * 100e-12);
		const f0 = kind === 'L' ? 0 : 1 / (2 * Math.PI * 1e6 * 100e-12 * 400);
		const d = plotPath(fn, Math.max(f0, 0.0001), 30, X, (v) => Y(Math.min(v, 400)), 200);
		let s = ln(x0, y0, x1, y0, LINE, 1.5) + ln(x0, y0, x0, yT - 8, LINE, 1.5);
		for (const v of [0, 100, 200, 300, 400]) {
			s += ln(x0 - 4, Y(v), x0, Y(v), MUTED, 1.2);
			s += txt(x0 - 7, Y(v) + 4, String(v), { size: 10, anchor: 'end', fill: MUTED, mono: true });
		}
		for (const f of [0, 10, 20, 30]) {
			s += ln(X(f), y0, X(f), y0 + 4, MUTED, 1.2);
			s += txt(X(f), y0 + 16, String(f), { size: 10, fill: MUTED, mono: true });
		}
		s += txt((x0 + x1) / 2, y0 + 34, 'frequency (MHz)', { size: 11, fill: MUTED });
		s += `<text x="${ox + 12}" y="${(y0 + yT) / 2}" font-size="11" fill="${MUTED}" text-anchor="middle" transform="rotate(-90 ${ox + 12} ${(y0 + yT) / 2})" ${SANS}>reactance (Ω)</text>`;
		s += `<path d="${d}" fill="none" stroke="${kind === 'L' ? BLUE : ORANGE}" stroke-width="2.5"${kind === 'C' ? ' stroke-dasharray="8 5"' : ''}/>`;
		const title = kind === 'L' ? `Coil (2 µH): ${subTxt('X', 'L')} rises` : `Capacitor (100 pF): ${subTxt('X', 'C')} falls`;
		s += txt((x0 + x1) / 2, 16, title, { size: 13, weight: 700, raw: true });
		if (kind === 'C') s += txt(x0 + 24, yT + 4, '← huge at low frequencies', { size: 10, fill: ORANGE, anchor: 'start', weight: 700 });
		return s;
	};
	return svg(W, H, panel(0, 'L') + panel(310, 'C'), 'Two charts. Left: the reactance of a 2 microhenry coil rises in a straight line from zero as frequency goes up. Right: the reactance of a 100 picofarad capacitor is huge at low frequency and falls as frequency goes up.', 620);
}

// ── capacitor: what sets the capacitance ────────────────────────────────────

export function capFactorsSvg(): string {
	const W = 640;
	const H = 200;
	const plate = (x: number, y: number, w: number, h: number) =>
		`<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" rx="2" fill="${INK2}" opacity="0.85"/>`;
	/** a capacitor seen from the side: two plates `len` tall, `gap` apart, optional dielectric slab */
	const cap = (cx: number, cy: number, len: number, gap: number, slab = false) => {
		let s = '';
		if (slab) s += `<rect x="${r(cx - gap / 2)}" y="${r(cy - len / 2)}" width="${r(gap)}" height="${r(len)}" fill="${AQUA}" opacity="0.35"/>`;
		s += plate(cx - gap / 2 - 5, cy - len / 2, 5, len) + plate(cx + gap / 2, cy - len / 2, 5, len);
		s += ln(cx - gap / 2 - 5, cy, cx - gap / 2 - 22, cy, INK, 2) + ln(cx + gap / 2 + 5, cy, cx + gap / 2 + 22, cy, INK, 2);
		return s;
	};
	const arrow = (x1: number, x2: number, y: number) =>
		ln(x1, y, x2 - 6, y, MUTED, 2) + `<polygon points="${x2},${y} ${x2 - 8},${y - 5} ${x2 - 8},${y + 5}" fill="${MUTED}"/>`;
	const panel = (ox: number, title: string, a: string, b: string) =>
		txt(ox + 105, 22, title, { size: 13, weight: 700 }) + a + arrow(ox + 88, ox + 122, 100) + b + txt(ox + 45, 182, 'less C', { size: 11, fill: MUTED }) + txt(ox + 165, 182, 'more C', { size: 11, fill: ORANGE, weight: 700 });
	let s = '';
	s += panel(0, 'Bigger plates', cap(45, 100, 50, 18), cap(165, 100, 110, 18));
	s += panel(215, 'Plates closer', cap(260, 100, 80, 34), cap(380, 100, 80, 10));
	s += panel(430, 'Better dielectric', cap(475, 100, 80, 20), cap(595, 100, 80, 20, true));
	s += txt(595, 154, 'mica, plastic…', { size: 10, fill: INK2 });
	s += txt(475, 154, 'air', { size: 10, fill: INK2 });
	return svg(W, H, s, 'Three ways to get more capacitance: bigger plates, plates closer together, or a better dielectric between them instead of air.', 640);
}

// ── series and parallel LC on their own ─────────────────────────────────────

export function lcPairSvg(kind: 'series' | 'parallel'): string {
	const W = 200;
	const H = kind === 'series' ? 80 : 104;
	const body = `<g transform="translate(10 ${H / 2})">${partBody(kind === 'series' ? 'seriesLC' : 'parallelLC', W - 20)}</g>`;
	const lab =
		kind === 'series'
			? txt(W / 2 - 10, H / 2 - 17, 'L', { size: 12, weight: 700 }) + txt(W / 2 + 17.5, H / 2 - 18, 'C', { size: 12, weight: 700 })
			: txt(W / 2, H / 2 - 32, 'L', { size: 12, weight: 700 }) + txt(W / 2, H / 2 + 44, 'C', { size: 12, weight: 700 });
	return svg(W, H, body + lab, kind === 'series' ? 'Series LC circuit: a coil and a capacitor one after the other' : 'Parallel LC circuit: a coil and a capacitor side by side', 220);
}
