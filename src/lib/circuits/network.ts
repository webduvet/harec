/**
 * Series–parallel resistor networks: maths (equivalent resistance, collapsing groups) and an SVG schematic renderer.
 * The renderer returns a string, so the same drawing works in widgets ({@html}) and in quiz question figures.
 */
import { si } from '../quiz/format';

export type Leaf = { kind: 'r'; name: string; ohms: number; merged?: boolean; glow?: number; tag?: string };
export type Group = { kind: 's' | 'p'; parts: Net[] };
export type Net = Leaf | Group;

export const R = (name: string, ohms: number): Leaf => ({ kind: 'r', name, ohms });
export const S = (...parts: Net[]): Net => flatten({ kind: 's', parts });
export const P = (...parts: Net[]): Net => flatten({ kind: 'p', parts });

export const ohmsText = (v: number) => si(v, 'Ω', 3);

export function req(n: Net): number {
	if (n.kind === 'r') return n.ohms;
	if (n.kind === 's') return n.parts.reduce((a, p) => a + req(p), 0);
	return 1 / n.parts.reduce((a, p) => a + 1 / req(p), 0);
}

export function leaves(n: Net): Leaf[] {
	return n.kind === 'r' ? [n] : n.parts.flatMap(leaves);
}

/** Merge nested groups of the same kind and unwrap one-part groups. */
export function flatten(n: Net): Net {
	if (n.kind === 'r') return n;
	const parts = n.parts.map(flatten).flatMap((p) => (p.kind === n.kind ? (p as Group).parts : [p]));
	return parts.length === 1 ? parts[0] : { kind: n.kind, parts };
}

export function at(n: Net, path: number[]): Net {
	return path.reduce((node, i) => (node as Group).parts[i], n);
}

export function replaceAt(n: Net, path: number[], repl: Net): Net {
	if (path.length === 0) return repl;
	const g = n as Group;
	const [i, ...rest] = path;
	return flatten({ ...g, parts: g.parts.map((p, j) => (j === i ? replaceAt(p, rest, repl) : p)) });
}

/** Groups whose parts are all single resistors: the ones that can be simplified next. */
export function collapsible(n: Net, path: number[] = []): number[][] {
	if (n.kind === 'r') return [];
	if (n.parts.every((p) => p.kind === 'r')) return [path];
	return n.parts.flatMap((p, i) => collapsible(p, [...path, i]));
}

/** Short name for a merged resistor: R2 ∥ R3 → "R23", longer runs → "R1–5". */
export function mergedName(g: Group): string {
	const ids: number[] = [];
	for (const l of leaves(g)) {
		const range = /^R(\d+)–(\d+)$/.exec(l.name);
		const one = /^R(\d+)$/.exec(l.name);
		if (range) for (let i = +range[1]; i <= +range[2]; i++) ids.push(i);
		else if (one) ids.push(...(l.merged ? [...one[1]].map(Number) : [Number(one[1])]));
		else return 'R';
	}
	const sorted = [...new Set(ids)].sort((a, b) => a - b);
	const lo = sorted[0];
	const hi = sorted[sorted.length - 1];
	const contiguous = hi - lo + 1 === sorted.length;
	if (sorted.length >= 3 && contiguous) return `R${lo}–${hi}`;
	return hi < 10 ? `R${sorted.join('')}` : `R${lo}–${hi}`;
}

/** How a group's value is worked out, in words and numbers (for explanations). */
export function explainGroup(g: Group): string {
	const vals = g.parts.map((p) => req(p));
	const names = g.parts.map((p) => (p.kind === 'r' ? p.name : '…'));
	const total = req(g);
	if (g.kind === 's') return `${names.join(' + ')} = ${vals.map(ohmsText).join(' + ')} = ${ohmsText(total)}`;
	const equal = vals.every((v) => Math.abs(v - vals[0]) < 1e-9);
	if (equal) return `${vals.length} equal resistors in parallel: ${ohmsText(vals[0])} ÷ ${vals.length} = ${ohmsText(total)}`;
	if (vals.length === 2) {
		const [a, b] = vals;
		return `${names.join(' ∥ ')} = (${num(a)} × ${num(b)}) ÷ (${num(a)} + ${num(b)}) = ${ohmsText(total)}`;
	}
	return `1 ÷ (${vals.map((v) => `1/${num(v)}`).join(' + ')}) = ${ohmsText(total)}`;
}
const num = (v: number) => String(Number(v.toPrecision(4)));

// ── drawing ─────────────────────────────────────────────────────────────

export interface DrawOptions {
	/** IEC rectangle (default, used in Europe) or ANSI zig-zag */
	style?: 'iec' | 'ansi';
	/** draw a complete circuit with a battery of this voltage */
	battery?: number;
	/** show resistor values under the symbols (default true) */
	values?: boolean;
	/** group paths (joined with '.') to overlay with clickable hit areas */
	targets?: string[];
	/** accessible description */
	label?: string;
	/** max display width in px (the SVG scales down to fit) */
	maxWidth?: number;
}

const LEAF_W = 84;
const LEAF_H = 58;
const LEAF_MID = 28;
const RAIL = 16;
const VGAP = 4;

interface Laid {
	w: number;
	h: number;
	mid: number;
	render(x: number, y: number, out: string[], hits: { path: string; x: number; y: number; w: number; h: number }[]): void;
}

const ink = 'var(--ink, #222)';
const wire = (x1: number, y1: number, x2: number, y2: number) =>
	`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>`;
const dot = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${ink}"/>`;
const text = (x: number, y: number, s: string, kind: 'name' | 'value') =>
	`<text x="${x}" y="${y}" text-anchor="middle" style="font:${kind === 'name' ? '700 12px var(--font-sans, sans-serif)' : '600 11px var(--font-mono, monospace)'};fill:${kind === 'name' ? ink : 'var(--ink-2, #444)'}">${esc(s)}</text>`;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** A horizontal resistor symbol whose leads run from x to x + w at height y. */
export function resistorShape(x: number, y: number, w: number, style: 'iec' | 'ansi', fill = 'var(--surface, #fff)'): string {
	const body = 48;
	const l = x + (w - body) / 2;
	const r = l + body;
	const leads = wire(x, y, l, y) + wire(r, y, x + w, y);
	if (style === 'ansi') {
		const pts: string[] = [`${l},${y}`];
		const n = 6;
		for (let i = 0; i < n; i++) pts.push(`${l + ((i + 0.5) * body) / n},${y + (i % 2 ? 8 : -8)}`);
		pts.push(`${r},${y}`);
		return leads + `<polyline points="${pts.join(' ')}" fill="none" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>`;
	}
	return leads + `<rect x="${l}" y="${y - 8}" width="${body}" height="16" rx="1.5" fill="${fill}" stroke="${ink}" stroke-width="2"/>`;
}

function lay(n: Net, path: number[], o: Required<Pick<DrawOptions, 'style' | 'values'>>): Laid {
	if (n.kind === 'r') {
		return {
			w: LEAF_W,
			h: LEAF_H,
			mid: LEAF_MID,
			render(x, y, out) {
				const cy = y + LEAF_MID;
				if (n.glow && n.glow > 0.01) {
					out.push(
						`<ellipse cx="${x + LEAF_W / 2}" cy="${cy}" rx="${34}" ry="${18}" fill="#ff7a1a" opacity="${Math.min(0.75, 0.12 + n.glow * 0.6).toFixed(2)}" style="filter:blur(5px)"/>`
					);
				}
				out.push(resistorShape(x, cy, LEAF_W, o.style, n.merged ? 'var(--accent-soft, #fde7c8)' : undefined));
				out.push(text(x + LEAF_W / 2, cy - 13, n.name, 'name'));
				if (o.values) out.push(text(x + LEAF_W / 2, cy + 23, ohmsText(n.ohms), 'value'));
			}
		};
	}
	const kids = n.parts.map((p, i) => lay(p, [...path, i], o));
	if (n.kind === 's') {
		const mid = Math.max(...kids.map((k) => k.mid));
		const below = Math.max(...kids.map((k) => k.h - k.mid));
		const w = kids.reduce((a, k) => a + k.w, 0);
		return {
			w,
			h: mid + below,
			mid,
			render(x, y, out, hits) {
				let cx = x;
				for (const k of kids) {
					k.render(cx, y + mid - k.mid, out, hits);
					cx += k.w;
				}
				hits.push({ path: path.join('.'), x, y, w, h: mid + below });
			}
		};
	}
	const inner = Math.max(...kids.map((k) => k.w));
	const w = inner + 2 * RAIL;
	const mids: number[] = [];
	let yy = 0;
	for (const k of kids) {
		mids.push(yy + k.mid);
		yy += k.h + VGAP;
	}
	const h = yy - VGAP;
	const mid = (mids[0] + mids[mids.length - 1]) / 2;
	return {
		w,
		h,
		mid,
		render(x, y, out, hits) {
			const xl = x + RAIL / 2;
			const xr = x + w - RAIL / 2;
			out.push(wire(x, y + mid, xl, y + mid), wire(xr, y + mid, x + w, y + mid));
			out.push(wire(xl, y + mids[0], xl, y + mids[mids.length - 1]), wire(xr, y + mids[0], xr, y + mids[mids.length - 1]));
			let cy = y;
			kids.forEach((k, i) => {
				const cx = x + RAIL + (inner - k.w) / 2;
				out.push(wire(xl, y + mids[i], cx, y + mids[i]), wire(cx + k.w, y + mids[i], xr, y + mids[i]));
				k.render(cx, cy, out, hits);
				cy += k.h + VGAP;
				if (i > 0 && i < kids.length - 1) out.push(dot(xl, y + mids[i]), dot(xr, y + mids[i]));
			});
			if (!mids.some((m) => Math.abs(m - mid) < 0.5)) out.push(dot(xl, y + mid), dot(xr, y + mid));
			hits.push({ path: path.join('.'), x, y, w, h });
		}
	};
}

/** A cell/battery symbol, vertical, with + at the top, between y1 (top wire) and y2 (bottom wire) at x. */
function batteryShape(x: number, y1: number, y2: number, volts: number): string {
	const c = (y1 + y2) / 2;
	return [
		wire(x, y1, x, c - 9),
		wire(x, c + 9, x, y2),
		`<line x1="${x - 16}" y1="${c - 9}" x2="${x + 16}" y2="${c - 9}" stroke="${ink}" stroke-width="2.5"/>`,
		`<line x1="${x - 8}" y1="${c - 2}" x2="${x + 8}" y2="${c - 2}" stroke="${ink}" stroke-width="5"/>`,
		`<line x1="${x - 16}" y1="${c + 5}" x2="${x + 16}" y2="${c + 5}" stroke="${ink}" stroke-width="2.5"/>`,
		`<line x1="${x - 8}" y1="${c + 12}" x2="${x + 8}" y2="${c + 12}" stroke="${ink}" stroke-width="5"/>`,
		`<text x="${x + 20}" y="${c - 10}" style="font:700 12px var(--font-sans, sans-serif);fill:${ink}">+</text>`,
		`<text x="${x - 22}" y="${c + 4}" text-anchor="end" style="font:700 12px var(--font-mono, monospace);fill:${ink}">${esc(String(volts))} V</text>`
	].join('');
}

export function drawNetwork(n: Net, opts: DrawOptions = {}): string {
	const o = { style: opts.style ?? 'iec', values: opts.values ?? true };
	const laid = lay(n, [], o);
	const out: string[] = [];
	const hits: { path: string; x: number; y: number; w: number; h: number }[] = [];
	let W: number;
	let H: number;
	if (opts.battery !== undefined) {
		const NX = 118;
		const NY = 8;
		const top = NY + laid.mid;
		const bottom = NY + laid.h + 22;
		const rx = NX + laid.w + 22;
		const bx = 72;
		laid.render(NX, NY, out, hits);
		out.push(wire(bx, top, NX, top), wire(NX + laid.w, top, rx, top), wire(rx, top, rx, bottom), wire(rx, bottom, bx, bottom));
		out.push(batteryShape(bx, top, bottom, opts.battery));
		W = rx + 12;
		H = bottom + 10;
	} else {
		const pad = 6;
		laid.render(pad, pad, out, hits);
		W = laid.w + 2 * pad;
		H = laid.h + 2 * pad;
	}
	const targets = new Set(opts.targets ?? []);
	for (const h of hits) {
		if (!targets.has(h.path)) continue;
		out.push(
			`<rect class="net-target" data-path="${h.path}" x="${h.x - 3}" y="${h.y - 3}" width="${h.w + 6}" height="${h.h + 6}" rx="10"/>`
		);
	}
	const label = esc(opts.label ?? `Circuit with ${leaves(n).length} resistors`);
	// never blow small drawings up much beyond their natural size
	const max = `max-width:${opts.maxWidth ?? Math.round(W * 1.35)}px;`;
	return `<svg class="schematic" viewBox="0 0 ${W} ${H}" width="${W}" style="${max}width:100%;height:auto" role="img" aria-label="${label}">${out.join('')}</svg>`;
}

// ── individual symbols (for the symbols gallery and quiz options) ─────────

export type SymbolKind = 'resistor' | 'resistor-ansi' | 'pot' | 'pot-ansi' | 'variable' | 'cell' | 'junction' | 'crossing';

/** `label` is the screen-reader name; quiz uses pass a neutral one so it does not give the answer away. */
export function symbolSvg(kind: SymbolKind, w = 110, h = 56, label = `${kind} symbol`): string {
	const y = h / 2;
	const parts: string[] = [];
	const arrowHead = (x: number, yy: number, dx: number, dy: number) => {
		const len = Math.hypot(dx, dy);
		const ux = dx / len;
		const uy = dy / len;
		const s = 7;
		return `<polygon points="${x},${yy} ${x - ux * s - uy * s * 0.55},${yy - uy * s + ux * s * 0.55} ${x - ux * s + uy * s * 0.55},${yy - uy * s - ux * s * 0.55}" fill="${ink}"/>`;
	};
	switch (kind) {
		case 'resistor':
		case 'resistor-ansi':
			parts.push(resistorShape(4, y - 4, w - 8, kind === 'resistor' ? 'iec' : 'ansi'));
			break;
		case 'pot':
		case 'pot-ansi': {
			const yy = y - 8;
			parts.push(resistorShape(4, yy, w - 8, kind === 'pot' ? 'iec' : 'ansi'));
			const cx = w / 2;
			parts.push(wire(cx, h - 4, cx, yy + 13), arrowHead(cx, yy + 10, 0, -1));
			break;
		}
		case 'variable': {
			const yy = y - 2;
			parts.push(resistorShape(4, yy, w - 8, 'iec'));
			parts.push(wire(w / 2 - 22, yy + 16, w / 2 + 18, yy - 14), arrowHead(w / 2 + 22, yy - 17, 1, -0.75));
			break;
		}
		case 'cell': {
			const cx = w / 2;
			parts.push(wire(4, y, cx - 5, y), wire(cx + 5, y, w - 4, y));
			parts.push(`<line x1="${cx - 5}" y1="${y - 16}" x2="${cx - 5}" y2="${y + 16}" stroke="${ink}" stroke-width="2.5"/>`);
			parts.push(`<line x1="${cx + 5}" y1="${y - 8}" x2="${cx + 5}" y2="${y + 8}" stroke="${ink}" stroke-width="5"/>`);
			break;
		}
		case 'junction':
			parts.push(wire(4, y, w - 4, y), wire(w / 2, 4, w / 2, h - 4), dot(w / 2, y));
			break;
		case 'crossing':
			parts.push(wire(4, y, w - 4, y), wire(w / 2, 4, w / 2, h - 4));
			break;
	}
	return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label).replace(/"/g, '&quot;')}" style="vertical-align:middle">${parts.join('')}</svg>`;
}

/** Parse a typed resistance: "470", "4.7k", "4k7", "2R2", "1M", "1.5 kΩ", "330 ohm". Returns ohms or null. */
export function parseOhms(input: string): number | null {
	// 1,000 could be a thousand or one point zero: refuse rather than guess
	if (/^\s*[1-9]\d{0,2},\d{3}(?!\d)/.test(input)) return null;
	const s = input.trim().replace(/\s+/g, '').replace(/(ohms?|Ω)$/i, '').replace(',', '.');
	const m = /^(\d*\.?\d+)([kKMRr]?)(\d*)$/.exec(s);
	if (!m) return null;
	const [, a, p, b] = m;
	if (b && (!p || a.includes('.'))) return null;
	const v = parseFloat(b ? `${a}.${b}` : a);
	const factor = p === 'k' || p === 'K' ? 1e3 : p === 'M' ? 1e6 : 1;
	return Number.isFinite(v) ? v * factor : null;
}
