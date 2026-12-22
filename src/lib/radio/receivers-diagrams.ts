/**
 * Receiver block diagrams as SVG strings, for the receivers lesson figures and the "name the missing block" questions.
 * Each diagram comes in two layouts: a row (signal flows left to right, for wide screens) and a column (top to
 * bottom, for phones). `diagramHtml` returns both plus a tiny media query that shows the right one.
 */

export type DiagramKind = 'superhet' | 'am' | 'double' | 'ssb' | 'fm' | 'direct' | 'hybrid';
export type Layout = 'row' | 'column';

interface Box {
	id: string;
	label: string[];
	/** a digital stage (drawn tinted) */
	digital?: boolean;
	/** small note beside the box, e.g. its frequency */
	note?: string;
}
interface Side extends Box {
	/** the main-chain box this one feeds */
	attach: string;
}
interface Spec {
	name: string;
	main: Box[];
	sides: Side[];
	/** AGC: fed from the signal just after `tap`, controls the gain of `to` */
	agc?: { tap: string; to: string[] };
	/** S-meter: driven by the AGC, or tapped straight off the signal after `tap` */
	smeter?: { from: 'agc' } | { from: 'tap'; tap: string };
}

const RF: Box = { id: 'rf', label: ['RF', 'amplifier'] };
const MIX: Box = { id: 'mixer', label: ['Mixer'] };
const IFF: Box = { id: 'filter', label: ['IF filter'] };
const IFA: Box = { id: 'ifamp', label: ['IF', 'amplifier'] };
const AFA: Box = { id: 'af', label: ['AF', 'amplifier'] };
const LO: Side = { id: 'lo', label: ['Local', 'oscillator'], attach: 'mixer' };

const SPECS: Record<DiagramKind, Spec> = {
	superhet: {
		name: 'superhet receiver',
		main: [RF, MIX, IFF, IFA, { id: 'det', label: ['Detector'] }, AFA],
		sides: [LO]
	},
	am: {
		name: 'AM superhet receiver',
		main: [RF, MIX, IFF, IFA, { id: 'det', label: ['Diode', 'detector'] }, AFA],
		sides: [LO]
	},
	double: {
		name: 'double-conversion superhet',
		main: [
			RF,
			{ id: 'mix1', label: ['1st', 'mixer'] },
			{ id: 'if1', label: ['1st IF filter', '+ amplifier'], note: '10.7 MHz' },
			{ id: 'mix2', label: ['2nd', 'mixer'] },
			{ id: 'if2', label: ['2nd IF filter', '+ amplifier'], note: '455 kHz' },
			{ id: 'det', label: ['Detector'] },
			AFA
		],
		sides: [
			{ id: 'vfo', label: ['Variable', 'oscillator'], attach: 'mix1' },
			{ id: 'fixed', label: ['Fixed', 'oscillator'], attach: 'mix2' }
		]
	},
	ssb: {
		name: 'SSB and CW receiver',
		main: [RF, MIX, IFF, IFA, { id: 'pd', label: ['Product', 'detector'] }, AFA],
		sides: [LO, { id: 'bfo', label: ['CIO / BFO'], attach: 'pd' }],
		agc: { tap: 'ifamp', to: ['rf', 'ifamp'] },
		smeter: { from: 'agc' }
	},
	fm: {
		name: 'FM receiver',
		main: [RF, MIX, IFF, IFA, { id: 'lim', label: ['Limiter'] }, { id: 'fmd', label: ['FM', 'detector'] }, AFA],
		sides: [LO],
		agc: { tap: 'ifamp', to: ['rf', 'ifamp'] },
		smeter: { from: 'tap', tap: 'ifamp' }
	},
	direct: {
		name: 'direct-sampling SDR receiver',
		main: [
			{ id: 'bpf', label: ['Band-pass', 'filter'] },
			{ id: 'adc', label: ['ADC'], digital: true },
			{ id: 'dsp', label: ['DSP'], digital: true },
			{ id: 'dds', label: ['DDS', 'or DAC'], digital: true },
			AFA
		],
		sides: []
	},
	hybrid: {
		name: 'hybrid SDR receiver',
		main: [
			RF,
			MIX,
			IFF,
			IFA,
			{ id: 'adc', label: ['ADC'], digital: true },
			{ id: 'dsp', label: ['DSP'], digital: true },
			{ id: 'dds', label: ['DDS', 'or DAC'], digital: true },
			AFA
		],
		sides: [LO]
	}
};

/** Slot ids of a diagram (main chain then side boxes), e.g. for picking a box to blank out. */
export function slots(kind: DiagramKind): string[] {
	const s = SPECS[kind];
	return [...s.main.map((b) => b.id), ...s.sides.map((b) => b.id)];
}

export interface DiagramOptions {
	/** replace this box's label with "?" (must be one of `slots(kind)`) */
	blank?: string;
	/** extra words for the aria-label */
	caption?: string;
	/** draw the AGC loop and the S-meter, where the receiver has them (default true) */
	controls?: boolean;
}

/** The spec to draw: without the AGC loop and S-meter when `controls` is off. Rejects a blank that is not a slot. */
function specFor(kind: DiagramKind, opts: DiagramOptions): Spec {
	if (opts.blank !== undefined && !slots(kind).includes(opts.blank)) throw new Error(`${kind} diagram has no box "${opts.blank}"`);
	const s = SPECS[kind];
	return opts.controls === false ? { ...s, agc: undefined, smeter: undefined } : s;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A line with a solid arrowhead at (x2, y2). */
function arrow(x1: number, y1: number, x2: number, y2: number, cls = 'rxd-ln') {
	const a = Math.atan2(y2 - y1, x2 - x1);
	const L = 7;
	const W = 4;
	const bx = x2 - L * Math.cos(a);
	const by = y2 - L * Math.sin(a);
	const p = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;
	const left = p(bx + W * Math.sin(a), by - W * Math.cos(a));
	const right = p(bx - W * Math.sin(a), by + W * Math.cos(a));
	return (
		`<line x1="${x1}" y1="${y1}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" class="${cls}"/>` +
		`<polygon points="${p(x2, y2)} ${left} ${right}" class="${cls}-h"/>`
	);
}

const line = (x1: number, y1: number, x2: number, y2: number) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="rxd-ln"/>`;

function boxSvg(b: Box, x: number, y: number, w: number, h: number, blank: boolean, small = false) {
	const cls = blank ? 'rxd-box rxd-blank' : b.digital ? 'rxd-box rxd-dig' : 'rxd-box';
	let out = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" class="${cls}"/>`;
	const cx = x + w / 2;
	if (blank) return out + `<text x="${cx}" y="${y + h / 2 + 7}" class="rxd-q" text-anchor="middle">?</text>`;
	const lines = b.label;
	const fs = small ? 11.5 : 12.5;
	const top = y + h / 2 - ((lines.length - 1) * (fs + 2)) / 2 + fs * 0.36;
	lines.forEach((t, i) => {
		out += `<text x="${cx}" y="${(top + i * (fs + 2)).toFixed(1)}" class="rxd-t" style="font-size:${fs}px" text-anchor="middle">${esc(t)}</text>`;
	});
	return out;
}

function antenna(x: number, y: number) {
	// mast with a V on top; (x, y) is the foot
	return `<g class="rxd-sym"><line x1="${x}" y1="${y}" x2="${x}" y2="${y - 22}"/><line x1="${x - 8}" y1="${y - 30}" x2="${x}" y2="${y - 20}"/><line x1="${x + 8}" y1="${y - 30}" x2="${x}" y2="${y - 20}"/></g>`;
}

function speaker(x: number, y: number, dir: 'right' | 'down') {
	// (x, y) is where the wire arrives
	if (dir === 'right')
		return `<g class="rxd-sym"><rect x="${x}" y="${y - 6}" width="7" height="12"/><polygon points="${x + 7},${y - 6} ${x + 17},${y - 13} ${x + 17},${y + 13} ${x + 7},${y + 6}"/></g>`;
	return `<g class="rxd-sym"><rect x="${x - 6}" y="${y}" width="12" height="7"/><polygon points="${x - 6},${y + 7} ${x - 13},${y + 17} ${x + 13},${y + 17} ${x + 6},${y + 7}"/></g>`;
}

function describe(s: Spec, opts: DiagramOptions) {
	const name = (b: Box) => (b.id === opts.blank ? 'a box marked with a question mark' : b.label.join(' '));
	const chain = s.main.map((b) => {
		const fed = s.sides.filter((x) => x.attach === b.id).map(name);
		return fed.length ? `${name(b)} (fed by ${fed.join(' and ')})` : name(b);
	});
	let t = `Block diagram of a ${s.name}: antenna, ${chain.join(', ')}, loudspeaker.`;
	if (s.agc) t += ' An AGC loop takes the signal after the IF amplifier and turns down the RF and IF amplifiers.';
	if (s.smeter)
		t += s.smeter.from === 'agc' ? ' The S-meter reads the AGC.' : ` The S-meter is tapped off after the IF amplifier${opts.blank === 'lim' ? '' : ', before the limiter'}.`;
	if (opts.caption) t += ' ' + opts.caption;
	return t;
}

/** One layout of a diagram as an SVG string. */
export function diagramSvg(kind: DiagramKind, layout: Layout, opts: DiagramOptions = {}): string {
	return layout === 'row' ? rowSvg(kind, opts) : columnSvg(kind, opts);
}

function rowSvg(kind: DiagramKind, opts: DiagramOptions): string {
	const s = specFor(kind, opts);
	const n = s.main.length;
	const BW = n >= 8 ? 72 : 78;
	const BH = 46;
	const G = 20;
	const top = s.agc ? 74 : 40;
	const x0 = 34;
	const bx = (i: number) => x0 + G + i * (BW + G);
	const idx = (id: string) => s.main.findIndex((b) => b.id === id);
	const midY = top + BH / 2;
	const hasBelow = s.sides.length > 0 || s.main.some((b) => b.note) || (s.smeter && s.smeter.from === 'tap');
	const sideY = top + BH + 34;
	const W = bx(n - 1) + BW + G + 30;
	const H = hasBelow ? sideY + 46 + 8 : top + BH + 14;
	let g = '';
	// antenna and first arrow
	g += antenna(x0 - 10, midY) + line(x0 - 10, midY, x0 - 4, midY) + arrow(x0 - 4, midY, bx(0), midY);
	s.main.forEach((b, i) => {
		g += boxSvg(b, bx(i), top, BW, BH, b.id === opts.blank, BW < 76);
		if (i < n - 1) g += arrow(bx(i) + BW, midY, bx(i + 1), midY);
		if (b.note) {
			const below = s.sides.some((x) => x.attach === b.id);
			g += `<text x="${bx(i) + BW / 2}" y="${below ? top - 6 : top + BH + 16}" class="rxd-note" text-anchor="middle">${esc(b.note)}</text>`;
		}
	});
	const last = bx(n - 1) + BW;
	g += line(last, midY, last + 12, midY) + speaker(last + 12, midY, 'right');
	for (const sd of s.sides) {
		const i = idx(sd.attach);
		const sx = bx(i) - 6;
		const sw = BW + 12;
		g += boxSvg(sd, sx, sideY, sw, 40, sd.id === opts.blank, true);
		g += arrow(bx(i) + BW / 2, sideY, bx(i) + BW / 2, top + BH);
	}
	if (s.agc) {
		const t = idx(s.agc.tap);
		const tapX = bx(t) + BW + G / 2;
		const ay = 14;
		const aw = 54;
		const ax = tapX - aw / 2;
		g += `<circle cx="${tapX}" cy="${midY}" r="2.5" class="rxd-dot"/>`;
		g += arrow(tapX, midY, tapX, ay + 28);
		g += `<rect x="${ax}" y="${ay}" width="${aw}" height="28" rx="6" class="rxd-box rxd-ctl"/><text x="${tapX}" y="${ay + 18.5}" class="rxd-t" text-anchor="middle">AGC</text>`;
		const xs = s.agc.to.map((id) => bx(idx(id)) + BW / 2);
		const lineY = ay + 14;
		g += line(ax, lineY, Math.min(...xs), lineY);
		for (const x of xs) g += arrow(x, lineY, x, top);
		if (s.smeter?.from === 'agc') {
			const mx = ax + aw + 22;
			g += arrow(ax + aw, lineY, mx, lineY);
			g += `<rect x="${mx}" y="${ay}" width="66" height="28" rx="6" class="rxd-box rxd-ctl"/><text x="${mx + 33}" y="${ay + 18.5}" class="rxd-t" text-anchor="middle">S-meter</text>`;
		}
	}
	if (s.smeter?.from === 'tap') {
		const t = idx(s.smeter.tap);
		const tapX = bx(t) + BW + G / 2;
		const mw = 66;
		g += `<circle cx="${tapX}" cy="${midY}" r="2.5" class="rxd-dot"/>`;
		g += arrow(tapX, midY, tapX, sideY);
		g += `<rect x="${tapX - mw / 2}" y="${sideY}" width="${mw}" height="28" rx="6" class="rxd-box rxd-ctl"/><text x="${tapX}" y="${sideY + 18.5}" class="rxd-t" text-anchor="middle">S-meter</text>`;
	}
	return wrap(g, W, H, 'row', describe(s, opts));
}

function columnSvg(kind: DiagramKind, opts: DiagramOptions): string {
	const s = specFor(kind, opts);
	const n = s.main.length;
	const BW = 150;
	const BH = 40;
	const G = 22;
	const x0 = s.agc ? 92 : 40;
	const y0 = 44;
	const by = (i: number) => y0 + G + i * (BH + G);
	const idx = (id: string) => s.main.findIndex((b) => b.id === id);
	const cx = x0 + BW / 2;
	const sideX = x0 + BW + 26;
	const SW = 118;
	const hasRight = s.sides.length > 0 || s.main.some((b) => b.note) || (s.smeter && s.smeter.from === 'tap');
	const W = hasRight ? sideX + SW + 8 : x0 + BW + 40;
	const H = by(n - 1) + BH + 34;
	let g = '';
	g += antenna(cx, y0 - 4) + line(cx, y0 - 4, cx, y0) + arrow(cx, y0, cx, by(0));
	s.main.forEach((b, i) => {
		g += boxSvg(b, x0, by(i), BW, BH, b.id === opts.blank);
		if (i < n - 1) g += arrow(cx, by(i) + BH, cx, by(i + 1));
		if (b.note) g += `<text x="${sideX}" y="${by(i) + BH / 2 + 4}" class="rxd-note">← ${esc(b.note)}</text>`;
	});
	const last = by(n - 1) + BH;
	g += line(cx, last, cx, last + 10) + speaker(cx, last + 10, 'down');
	for (const sd of s.sides) {
		const i = idx(sd.attach);
		g += boxSvg(sd, sideX, by(i), SW, BH, sd.id === opts.blank, true);
		g += arrow(sideX, by(i) + BH / 2, x0 + BW, by(i) + BH / 2);
	}
	if (s.agc) {
		const t = idx(s.agc.tap);
		const tapY = by(t) + BH + G / 2;
		const aw = 58;
		const ax = 8;
		const lineX = ax + aw / 2;
		g += `<circle cx="${cx}" cy="${tapY}" r="2.5" class="rxd-dot"/>`;
		g += arrow(cx, tapY, ax + aw, tapY);
		g += `<rect x="${ax}" y="${tapY - 14}" width="${aw}" height="28" rx="6" class="rxd-box rxd-ctl"/><text x="${lineX}" y="${tapY + 4.5}" class="rxd-t" text-anchor="middle">AGC</text>`;
		const ys = s.agc.to.map((id) => by(idx(id)) + BH / 2);
		g += line(lineX, tapY - 14, lineX, Math.min(...ys));
		for (const y of ys) g += arrow(lineX, y, x0, y);
		if (s.smeter?.from === 'agc') {
			const my = tapY + 40;
			g += arrow(lineX, tapY + 14, lineX, my);
			g += `<rect x="${ax - 2}" y="${my}" width="${aw + 4}" height="40" rx="6" class="rxd-box rxd-ctl"/><text x="${lineX}" y="${my + 17}" class="rxd-t" text-anchor="middle">S-</text><text x="${lineX}" y="${my + 32}" class="rxd-t" text-anchor="middle">meter</text>`;
		}
	}
	if (s.smeter?.from === 'tap') {
		const t = idx(s.smeter.tap);
		const tapY = by(t) + BH + G / 2;
		g += `<circle cx="${cx}" cy="${tapY}" r="2.5" class="rxd-dot"/>`;
		g += arrow(cx, tapY, sideX, tapY);
		g += `<rect x="${sideX}" y="${tapY - 14}" width="${SW}" height="28" rx="6" class="rxd-box rxd-ctl"/><text x="${sideX + SW / 2}" y="${tapY + 4.5}" class="rxd-t" text-anchor="middle">S-meter</text>`;
	}
	return wrap(g, W, H, 'column', describe(s, opts));
}

function wrap(body: string, w: number, h: number, layout: Layout, label: string) {
	const max = w;
	return `<svg viewBox="0 0 ${w} ${h}" class="rxd-svg rxd-${layout}" role="img" aria-label="${esc(label)}" style="width:100%;max-width:${max}px">${body}</svg>`;
}

/** Styles for the diagrams. Class names are prefixed, so it is safe for this to land on any page more than once. */
export const DIAGRAM_CSS =
	'.rxd-wrap{width:100%;display:flex;justify-content:center}' +
	'.rxd-svg{display:block;margin:0 auto;height:auto;overflow:visible}' +
	'.rxd-column{display:none}' +
	'@media (max-width:600px){.rxd-wrap .rxd-row{display:none}.rxd-wrap .rxd-column{display:block}}' +
	'.rxd-box{fill:var(--surface);stroke:var(--line-strong);stroke-width:1.5}' +
	'.rxd-dig{fill:var(--info-soft);stroke:var(--info)}' +
	'.rxd-ctl{fill:var(--surface-2)}' +
	'.rxd-blank{fill:var(--accent-soft);stroke:var(--accent);stroke-width:2;stroke-dasharray:5 3}' +
	'.rxd-t{font-family:var(--font-sans);font-weight:600;fill:var(--ink);font-size:12.5px}' +
	'.rxd-q{font:800 22px var(--font-sans);fill:var(--accent-ink)}' +
	'.rxd-note{font:700 11.5px var(--font-mono);fill:var(--accent-ink)}' +
	'.rxd-ln{stroke:var(--ink-2);stroke-width:1.6;fill:none}' +
	'.rxd-ln-h{fill:var(--ink-2)}' +
	'.rxd-dot{fill:var(--ink-2)}' +
	'.rxd-sym line,.rxd-sym rect,.rxd-sym polygon{stroke:var(--ink-2);stroke-width:1.6;fill:none}';

/**
 * Both layouts and their styles as one HTML string: the row on wide screens, the column under 600 px.
 * Use it with {@html} in the lesson, or as a question's `figure`.
 */
export function diagramHtml(kind: DiagramKind, opts: DiagramOptions = {}): string {
	return `<div class="rxd-wrap">${diagramSvg(kind, 'row', opts)}${diagramSvg(kind, 'column', opts)}<style>${DIAGRAM_CSS}</style></div>`;
}
