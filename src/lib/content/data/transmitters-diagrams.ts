import { abbrTitle, splitAbbr } from '../glossary';

/**
 * Transmitter block diagrams for the transmitters module: one spec per diagram, shared by the lesson figures, the
 * "name the missing block" questions and the TxBuilder widget, so all three always agree.
 * `diagramHtml` draws a spec twice, as a row (wide screens) and as a column (phones), with a tiny media query.
 */

export type TxKind = 'cw' | 'ssb' | 'fm' | 'sdr-full' | 'sdr-hybrid' | 'station';

export interface Stage {
	id: string;
	/** the block's name, as on a tile */
	label: string;
	/** how to break the name over lines in a drawing */
	lines?: string[];
	/** a fixed block the student never has to place (microphone, transceiver, switch) */
	anchor?: boolean;
	/** a digital stage (drawn tinted) */
	digital?: boolean;
}

export interface SideStage extends Stage {
	/** the main-chain block this one is joined to */
	attach: string;
	/** drawn above or below that block in the row layout */
	pos: 'above' | 'below';
	/** 'in': it feeds the main block; 'out': the main block feeds it */
	dir: 'in' | 'out';
}

export interface TxSpec {
	kind: TxKind;
	/** for sentences: "a CW transmitter" */
	name: string;
	/** short tab label */
	tab: string;
	main: Stage[];
	sides: SideStage[];
	/** tiles that belong to no slot in this diagram */
	decoys: string[];
	/** one line per slot: why the right block goes there (shown when a slot is wrong) */
	reasons: Record<string, string>;
	/** slots whose blocks may be swapped and still be right */
	swaps?: [string, string][];
}

const MIC: Stage = { id: 'mic', label: 'Microphone', anchor: true };
const SPEECH: Stage = {
	id: 'speech',
	label: 'Speech amplifier',
	lines: ['Speech', 'amplifier']
};
const LINEAR: Stage = {
	id: 'linear',
	label: 'Linear amplifier',
	lines: ['Linear', 'amplifier']
};
const BPF: Stage = {
	id: 'bpf',
	label: 'Band-pass filter',
	lines: ['Band-pass', 'filter']
};

const SDR_REASONS: Record<string, string> = {
	speech: 'The speech amplifier comes first: it raises the microphone’s tiny audio before anything else.',
	adc: 'The ADC turns the amplified audio into numbers, so it sits just before the DSP.',
	dsp: 'The DSP does the modulating, in software, between the ADC and the DDS.',
	dds: 'The DDS turns the DSP’s numbers back into a real wave.',
	bpf: 'The band-pass filter cleans up the converted signal just before the final amplifier.',
	linear: 'The linear amplifier is always last before the antenna: software can’t make power.'
};

export const TX_DIAGRAMS: Record<TxKind, TxSpec> = {
	cw: {
		kind: 'cw',
		name: 'CW transmitter',
		tab: 'CW',
		main: [
			{ id: 'mo', label: 'Master oscillator', lines: ['Master', 'oscillator'] },
			{ id: 'buffer', label: 'Buffer/driver', lines: ['Buffer /', 'driver'] },
			{ id: 'pa', label: 'Power amplifier', lines: ['Power', 'amplifier'] }
		],
		sides: [
			{
				id: 'key',
				label: 'Morse key',
				lines: ['Morse key'],
				attach: 'buffer',
				pos: 'below',
				dir: 'in'
			}
		],
		decoys: ['Balanced modulator', 'Frequency multiplier'],
		reasons: {
			mo: 'The master oscillator comes first: it makes the carrier and runs all the time.',
			buffer: 'The buffer/driver sits between the oscillator and the amplifier, so keying can’t pull the oscillator off frequency.',
			pa: 'The power amplifier comes last, after the keyed buffer/driver, and raises the power to 5–100 W.',
			key: 'The Morse key switches the buffer/driver, never the oscillator itself.'
		}
	},
	ssb: {
		kind: 'ssb',
		name: 'SSB transmitter',
		tab: 'SSB',
		main: [
			MIC,
			SPEECH,
			{
				id: 'balmod',
				label: 'Balanced modulator',
				lines: ['Balanced', 'modulator']
			},
			{ id: 'filter', label: 'Filter', lines: ['Filter'] },
			{ id: 'mixer', label: 'Mixer', lines: ['Mixer'] },
			LINEAR
		],
		sides: [
			{
				id: 'osc',
				label: 'Oscillator',
				lines: ['Oscillator'],
				attach: 'balmod',
				pos: 'above',
				dir: 'in'
			},
			{
				id: 'vfo',
				label: 'VFO',
				lines: ['VFO'],
				attach: 'mixer',
				pos: 'below',
				dir: 'in'
			}
		],
		decoys: ['Frequency multiplier', 'DDS'],
		reasons: {
			speech: 'The speech amplifier comes straight after the microphone.',
			balmod: 'The balanced modulator mixes the audio with the fixed oscillator: both sidebands, no carrier.',
			filter: 'The filter comes straight after the balanced modulator: it removes one sideband at the fixed IF.',
			mixer: 'The mixer moves the finished SSB signal from the IF to the band, so it comes after the filter.',
			linear: 'The linear amplifier comes last: it makes the finished signal strong without distorting it.',
			osc: 'The fixed oscillator feeds the balanced modulator: it sets the IF.',
			vfo: 'The VFO feeds the mixer: it sets the final frequency.'
		}
	},
	fm: {
		kind: 'fm',
		name: 'FM transmitter',
		tab: 'FM',
		main: [
			MIC,
			SPEECH,
			{ id: 'mod', label: 'Modulator', lines: ['Modulator'] },
			{ id: 'osc', label: 'Oscillator', lines: ['Oscillator'] },
			{
				id: 'mult',
				label: 'Frequency multiplier',
				lines: ['Frequency', 'multiplier']
			},
			{ id: 'pa', label: 'Power amplifier', lines: ['Power', 'amplifier'] }
		],
		sides: [],
		decoys: ['Balanced modulator', 'Morse key'],
		reasons: {
			speech: 'The speech amplifier comes straight after the microphone.',
			mod: 'The modulator takes the audio and uses it to swing the oscillator’s frequency.',
			osc: 'The oscillator comes after the modulator that controls it, and runs at a fraction of the output frequency.',
			mult: 'The frequency multiplier carries the low oscillator frequency up to VHF or UHF.',
			pa: 'The power amplifier comes last; for FM it can be an efficient class C.'
		}
	},
	'sdr-full': {
		kind: 'sdr-full',
		name: 'fully digital SDR transmitter',
		tab: 'SDR: fully digital',
		main: [
			MIC,
			SPEECH,
			{ id: 'adc', label: 'ADC', lines: ['ADC'], digital: true },
			{ id: 'dsp', label: 'DSP', lines: ['DSP'], digital: true },
			{ id: 'dds', label: 'DDS', lines: ['DDS'], digital: true },
			BPF,
			LINEAR
		],
		sides: [],
		decoys: ['Frequency converter', 'Balanced modulator'],
		reasons: {
			...SDR_REASONS,
			dds: 'The DDS turns the DSP’s numbers into a real RF wave, straight at the output frequency.'
		}
	},
	'sdr-hybrid': {
		kind: 'sdr-hybrid',
		name: 'hybrid SDR transmitter',
		tab: 'SDR: hybrid',
		main: [
			MIC,
			SPEECH,
			{ id: 'adc', label: 'ADC', lines: ['ADC'], digital: true },
			{ id: 'dsp', label: 'DSP', lines: ['DSP'], digital: true },
			{ id: 'dds', label: 'DDS', lines: ['DDS'], digital: true },
			{
				id: 'conv',
				label: 'Frequency converter',
				lines: ['Frequency', 'converter']
			},
			BPF,
			LINEAR
		],
		sides: [],
		decoys: ['Balanced modulator', 'Morse key'],
		reasons: {
			...SDR_REASONS,
			dds: 'The DDS turns the DSP’s numbers into a real wave, at a low IF.',
			conv: 'The frequency converter (a mixer or multiplier) moves the low IF from the DDS up to the band.'
		}
	},
	station: {
		kind: 'station',
		name: 'HF station',
		tab: 'HF station',
		main: [
			{ id: 'trx', label: 'Transceiver', lines: ['Transceiver'], anchor: true },
			{ id: 'amp', label: 'Linear amplifier', lines: ['Linear', 'amplifier'] },
			{ id: 'swr', label: 'SWR bridge', lines: ['SWR', 'bridge'] },
			{ id: 'lpf', label: 'Low-pass filter', lines: ['Low-pass', 'filter'] },
			{ id: 'switch', label: 'Switch', lines: ['Switch'], anchor: true },
			{
				id: 'atu',
				label: 'Antenna tuner (ATU)',
				lines: ['Antenna', 'tuner (ATU)']
			}
		],
		sides: [
			{
				id: 'dummy',
				label: 'Dummy load',
				lines: ['Dummy', 'load'],
				attach: 'switch',
				pos: 'below',
				dir: 'out'
			}
		],
		decoys: ['Frequency multiplier', 'Balanced modulator'],
		reasons: {
			amp: 'The linear amplifier comes straight after the transceiver, so everything after it sees the full power.',
			swr: 'The SWR bridge sits on the 50 Ω side, after the amplifier (before or after the low-pass filter).',
			lpf: 'The amplifier makes harmonics too, so the low-pass filter must come after it.',
			atu: 'The tuner belongs on the antenna side, after the filter and the meter.',
			dummy: 'The dummy load hangs off the switch, so you can tune up without radiating.'
		},
		swaps: [['swr', 'lpf']]
	}
};

export const TX_KINDS = Object.keys(TX_DIAGRAMS) as TxKind[];

/** Every block a student places (anchors excluded): main chain first, then side blocks. */
export function slotsOf(kind: TxKind): (Stage | SideStage)[] {
	const s = TX_DIAGRAMS[kind];
	return [...s.main, ...s.sides].filter((b) => !b.anchor);
}

/** The labels of the main chain, in signal order (anchors included). */
export function chainLabels(kind: TxKind): string[] {
	return TX_DIAGRAMS[kind].main.map((b) => b.label);
}

/** Label of any block of a diagram. */
export function labelOf(kind: TxKind, id: string): string {
	const s = TX_DIAGRAMS[kind];
	return [...s.main, ...s.sides].find((b) => b.id === id)?.label ?? id;
}

/** Is `label` right for slot `id` (allowing the swaps a diagram permits, given what sits in the partner slot)? */
export function slotAccepts(kind: TxKind, id: string, label: string, placed: Record<string, string | undefined> = {}): boolean {
	const s = TX_DIAGRAMS[kind];
	if (labelOf(kind, id) === label) return true;
	for (const [a, b] of s.swaps ?? []) {
		const other = id === a ? b : id === b ? a : null;
		if (!other) continue;
		// the pair may be swapped, but only as a pair
		if (labelOf(kind, other) === label && placed[other] === labelOf(kind, id)) return true;
	}
	return false;
}

// ── Drawing ─────────────────────────────────────────────────────────

export interface DiagramOptions {
	/** replace this block's name with "?" */
	blank?: string;
	/** outline this block in orange, with a small note beside it */
	highlight?: { id: string; note: string };
	/** extra words for the aria-label */
	caption?: string;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f1 = (v: number) => v.toFixed(1);

function arrow(x1: number, y1: number, x2: number, y2: number) {
	const a = Math.atan2(y2 - y1, x2 - x1);
	const L = 7;
	const W = 4;
	const bx = x2 - L * Math.cos(a);
	const by = y2 - L * Math.sin(a);
	const p = (x: number, y: number) => `${f1(x)},${f1(y)}`;
	return (
		`<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(bx)}" y2="${f1(by)}" class="txd-ln"/>` +
		`<polygon points="${p(x2, y2)} ${p(bx + W * Math.sin(a), by - W * Math.cos(a))} ${p(bx - W * Math.sin(a), by + W * Math.cos(a))}" class="txd-hd"/>`
	);
}

function box(b: Stage, x: number, y: number, w: number, h: number, opts: DiagramOptions) {
	const blank = b.id === opts.blank;
	const hl = opts.highlight?.id === b.id;
	const cls = ['txd-box', blank ? 'txd-blank' : b.anchor ? 'txd-anchor' : b.digital ? 'txd-dig' : '', hl ? 'txd-hl' : ''].filter(Boolean).join(' ');
	let out = `<rect x="${f1(x)}" y="${f1(y)}" width="${w}" height="${h}" rx="6" class="${cls}"/>`;
	const cx = x + w / 2;
	if (blank) return out + `<text x="${f1(cx)}" y="${f1(y + h / 2 + 8)}" class="txd-q" text-anchor="middle">?</text>`;
	const lines = b.lines ?? [b.label];
	const fs = 12.5;
	const top = y + h / 2 - ((lines.length - 1) * (fs + 2)) / 2 + fs * 0.36;
	lines.forEach((t, i) => {
		out += `<text x="${f1(cx)}" y="${f1(top + i * (fs + 2))}" class="${b.anchor ? 'txd-t txd-ta' : 'txd-t'}" text-anchor="middle">${esc(t)}</text>`;
	});
	// hovering a box whose name holds an abbreviation spells it out
	const tips = splitAbbr(b.label)
		.filter((r) => r.abbr)
		.map((r) => `${r.abbr}: ${abbrTitle(r.abbr!)}`);
	return tips.length ? `<g><title>${esc(tips.join(' '))}</title>${out}</g>` : out;
}

function antenna(x: number, y: number) {
	// (x, y) is the foot of the mast
	return `<g class="txd-sym"><line x1="${x}" y1="${y}" x2="${x}" y2="${y - 24}"/><line x1="${x - 9}" y1="${y - 33}" x2="${x}" y2="${y - 22}"/><line x1="${x + 9}" y1="${y - 33}" x2="${x}" y2="${y - 22}"/></g>`;
}

function describe(s: TxSpec, opts: DiagramOptions) {
	const name = (b: Stage) => (b.id === opts.blank ? 'a box marked with a question mark' : b.label);
	const chain = s.main.map((b) => {
		const ins = s.sides.filter((x) => x.attach === b.id && x.dir === 'in').map(name);
		const outs = s.sides.filter((x) => x.attach === b.id && x.dir === 'out').map(name);
		let t = name(b);
		if (ins.length) t += ` (fed by ${ins.join(' and ')})`;
		if (outs.length) t += ` (which can switch to ${outs.join(' and ')})`;
		return t;
	});
	let t = `Block diagram of a ${s.name}: ${chain.join(', then ')}, then the antenna.`;
	if (opts.highlight) t += ` ${labelOf(s.kind, opts.highlight.id)} is highlighted: ${opts.highlight.note}.`;
	if (opts.caption) t += ' ' + opts.caption;
	return t;
}

function rowSvg(s: TxSpec, opts: DiagramOptions): string {
	const n = s.main.length;
	const BW = n >= 8 ? 76 : n >= 7 ? 82 : 92;
	const BH = 46;
	const G = n >= 8 ? 18 : 22;
	const above = s.sides.some((x) => x.pos === 'above') || !!opts.highlight;
	const below = s.sides.some((x) => x.pos === 'below');
	const SBH = 36;
	const top = above ? 14 + SBH + 26 : 14;
	const x0 = 8;
	const bx = (i: number) => x0 + i * (BW + G);
	const idx = (id: string) => s.main.findIndex((b) => b.id === id);
	const midY = top + BH / 2;
	const last = bx(n - 1) + BW;
	const antX = last + 30;
	const W = antX + 16;
	const H = top + BH + (below ? 26 + SBH + 8 : 10);
	let g = '';
	s.main.forEach((b, i) => {
		g += box(b, bx(i), top, BW, BH, opts);
		if (i < n - 1) g += arrow(bx(i) + BW, midY, bx(i + 1), midY);
	});
	g += `<line x1="${last}" y1="${midY}" x2="${antX}" y2="${midY}" class="txd-ln"/>` + antenna(antX, midY);
	for (const sd of s.sides) {
		const i = idx(sd.attach);
		const cx = bx(i) + BW / 2;
		const sw = Math.max(BW, 74);
		const sy = sd.pos === 'above' ? top - 26 - SBH : top + BH + 26;
		g += box(sd, cx - sw / 2, sy, sw, SBH, opts);
		const near = sd.pos === 'above' ? top : top + BH; // edge of the main box
		const far = sd.pos === 'above' ? sy + SBH : sy; // edge of the side box
		g += sd.dir === 'in' ? arrow(cx, far, cx, near) : arrow(cx, near, cx, far);
	}
	if (opts.highlight) {
		const i = idx(opts.highlight.id);
		if (i >= 0) g += `<text x="${f1(bx(i) + BW / 2)}" y="${top - 10}" class="txd-note" text-anchor="middle">${esc(opts.highlight.note)}</text>`;
	}
	return wrap(g, W, H, 'row', describe(s, opts));
}

function columnSvg(s: TxSpec, opts: DiagramOptions): string {
	const n = s.main.length;
	const BW = 150;
	const BH = 40;
	const G = 20;
	const x0 = 10;
	const y0 = 8;
	const by = (i: number) => y0 + i * (BH + G);
	const idx = (id: string) => s.main.findIndex((b) => b.id === id);
	const cx = x0 + BW / 2;
	const sideX = x0 + BW + 30;
	const SW = 118;
	const right = s.sides.length > 0 || !!opts.highlight;
	const W = right ? sideX + SW + 6 : x0 + BW + 60;
	const last = by(n - 1) + BH;
	const H = last + 46;
	let g = '';
	s.main.forEach((b, i) => {
		g += box(b, x0, by(i), BW, BH, opts);
		if (i < n - 1) g += arrow(cx, by(i) + BH, cx, by(i + 1));
	});
	g += `<line x1="${cx}" y1="${last}" x2="${cx}" y2="${last + 40}" class="txd-ln"/>` + antenna(cx, last + 40);
	g += `<text x="${cx + 16}" y="${last + 30}" class="txd-small">antenna</text>`;
	for (const sd of s.sides) {
		const i = idx(sd.attach);
		const y = by(i) + BH / 2;
		g += box(sd, sideX, by(i), SW, BH, opts);
		g += sd.dir === 'in' ? arrow(sideX, y, x0 + BW, y) : arrow(x0 + BW, y, sideX, y);
	}
	if (opts.highlight) {
		const i = idx(opts.highlight.id);
		if (i >= 0) g += `<text x="${sideX}" y="${by(i) + BH / 2 + 4}" class="txd-note">← ${esc(opts.highlight.note)}</text>`;
	}
	return wrap(g, W, H, 'column', describe(s, opts));
}

function wrap(body: string, w: number, h: number, layout: 'row' | 'column', label: string) {
	return `<svg viewBox="0 0 ${f1(w)} ${f1(h)}" class="txd-svg txd-${layout}" role="img" aria-label="${esc(label)}" style="width:100%;max-width:${Math.round(w)}px">${body}</svg>`;
}

/** Styles for the diagrams. Class names are prefixed, so it is safe for this to land on a page more than once. */
export const DIAGRAM_CSS =
	'.txd-wrap{width:100%;display:flex;justify-content:center}' +
	'.txd-svg{display:block;margin:0 auto;height:auto;overflow:visible}' +
	'.txd-column{display:none}' +
	'@media (max-width:640px){.txd-wrap .txd-row{display:none}.txd-wrap .txd-column{display:block}}' +
	'.txd-box{fill:var(--surface);stroke:var(--line-strong);stroke-width:1.5}' +
	'.txd-anchor{fill:var(--surface-3);stroke:var(--line-strong)}' +
	'.txd-dig{fill:var(--info-soft);stroke:var(--info)}' +
	'.txd-hl{stroke:var(--series-2);stroke-width:3}' +
	'.txd-blank{fill:var(--accent-soft);stroke:var(--accent);stroke-width:2;stroke-dasharray:5 3}' +
	'.txd-t{font-family:var(--font-sans);font-weight:600;fill:var(--ink);font-size:12.5px}' +
	'.txd-ta{fill:var(--ink-2);font-weight:500}' +
	'.txd-q{font:800 22px var(--font-sans);fill:var(--accent-ink)}' +
	'.txd-note{font:700 11.5px var(--font-sans);fill:var(--series-2)}' +
	'.txd-small{font:500 11px var(--font-sans);fill:var(--muted)}' +
	'.txd-ln{stroke:var(--ink-2);stroke-width:1.6;fill:none}' +
	'.txd-hd{fill:var(--ink-2)}' +
	'.txd-sym line{stroke:var(--ink-2);stroke-width:1.8;fill:none}';

/** Both layouts and their styles as one HTML string. Use it with {@html} in a lesson, or as a question's `figure`. */
export function diagramHtml(kind: TxKind, opts: DiagramOptions = {}): string {
	const s = TX_DIAGRAMS[kind];
	return `<div class="txd-wrap">${rowSvg(s, opts)}${columnSvg(s, opts)}<style>${DIAGRAM_CSS}</style></div>`;
}
