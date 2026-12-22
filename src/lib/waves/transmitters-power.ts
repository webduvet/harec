/**
 * Transmitter power maths for the transmitters module: PEP from a crest voltage, modulation and operational duty
 * cycles, efficiency and heat, and fixed (deterministic) power envelopes for each mode, so the DutyCycleLab widget,
 * the lesson figure and the question bank all share one table and one drawing.
 */
import { makeRng } from '../quiz/rng';

export type ModeId = 'ssb' | 'ssb-proc' | 'cw' | 'ft8' | 'fm' | 'rtty';

export interface Mode {
	id: ModeId;
	label: string;
	/** modulation duty factor: the mode's duty cycle as a decimal */
	duty: number;
	/** seconds of envelope shown in a plot */
	span: number;
}

export const MODES: Record<ModeId, Mode> = {
	ssb: { id: 'ssb', label: 'SSB voice', duty: 0.2, span: 3 },
	'ssb-proc': {
		id: 'ssb-proc',
		label: 'SSB + speech processor',
		duty: 0.4,
		span: 3
	},
	cw: { id: 'cw', label: 'CW', duty: 0.4, span: 3 },
	ft8: { id: 'ft8', label: 'FT8', duty: 0.42, span: 60 },
	fm: { id: 'fm', label: 'FM', duty: 1, span: 3 },
	rtty: { id: 'rtty', label: 'RTTY', duty: 1, span: 3 }
};
export const MODE_ORDER: ModeId[] = ['ssb', 'ssb-proc', 'cw', 'ft8', 'fm', 'rtty'];

/** The modulation duty cycles a candidate needs, in the lesson's table order. */
export const DUTY_TABLE: { mode: string; code: string; duty: string }[] = [
	{ mode: 'SSB voice, no processing', code: 'J3E', duty: '20 %' },
	{
		mode: 'SSB voice with a speech processor (compression)',
		code: 'J3E',
		duty: '40 %'
	},
	{ mode: 'CW', code: 'A1A', duty: '40 %' },
	{ mode: 'FT8', code: 'J2B', duty: '42 %' },
	{ mode: 'FM voice', code: 'F3E', duty: '100 %' },
	{
		mode: 'RTTY and most other data modes',
		code: 'F1B, J2B…',
		duty: 'up to 100 %'
	},
	{
		mode: 'AM with its full carrier',
		code: 'A3E',
		duty: 'up to 100 %, depends on the design'
	}
];

/** PEP into a resistive load from the peak RF voltage at the highest crest: (0.707 × V)² ÷ R = V² ÷ 2R. */
export function pepFromPeak(vPeak: number, ohms = 50): number {
	return (vPeak * vPeak) / (2 * ohms);
}

/** Average power: PEP × modulation duty factor × operational duty factor. */
export function averagePower(pep: number, duty: number, op = 1): number {
	return pep * duty * op;
}

/** Power taken from the supply for a given RF output and efficiency (0–1). */
export function supplyPower(pOut: number, eta: number): number {
	return pOut / eta;
}

/** Power turned into heat: supply power minus RF output. */
export function heatPower(pOut: number, eta: number): number {
	return pOut / eta - pOut;
}

/** Current drawn from a DC supply (13.8 V by default). */
export function supplyCurrent(pOut: number, eta: number, volts = 13.8): number {
	return pOut / eta / volts;
}

// ── Envelopes ─────────────────────────────────────────────────────────

/** Samples per envelope (over the mode's span). Each value is the instantaneous envelope power as a share of PEP (0…1). */
export const ENVELOPE_POINTS = 600;

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** CW: a fixed keying pattern in 60 ms units (20 WPM), exactly 20 units on in 50: 40 %. [on, off] pairs. */
const CW_PATTERN: [number, number][] = [
	[0, 2],
	[3, 1],
	[1, 1],
	[3, 1],
	[1, 3],
	[3, 1],
	[3, 1],
	[1, 1],
	[3, 7],
	[1, 1],
	[1, 11]
];

function cwEnvelope(): number[] {
	const units: number[] = [];
	for (const [on, off] of CW_PATTERN) {
		for (let i = 0; i < on; i++) units.push(1);
		for (let i = 0; i < off; i++) units.push(0);
	}
	const per = ENVELOPE_POINTS / units.length; // 12 samples per unit
	return Array.from({ length: ENVELOPE_POINTS }, (_, i) => units[Math.floor(i / per)]);
}

/** FT8: about 12.6 s of steady full power in each 30 s (send one 15 s slot, listen the next): 42 %. */
function ft8Envelope(): number[] {
	// 60 s in 600 samples = 0.1 s each; on from 0.5 s to 13.1 s and from 30.5 s to 43.1 s
	return Array.from({ length: ENVELOPE_POINTS }, (_, i) => ((i >= 5 && i < 131) || (i >= 305 && i < 431) ? 1 : 0));
}

/** The shape of a few spoken words (0…1, loudest syllable = 1), from a fixed seed. */
function speechShape(): number[] {
	const rng = makeRng(12);
	const dt = 3 / ENVELOPE_POINTS;
	const out = new Array<number>(ENVELOPE_POINTS).fill(0);
	let t = 0.08;
	const sylls: { a: number; b: number; amp: number }[] = [];
	while (t < 2.85) {
		const n = rng.int(2, 4);
		for (let k = 0; k < n && t < 2.85; k++) {
			const len = 0.11 + rng.next() * 0.15;
			sylls.push({
				a: t,
				b: Math.min(2.95, t + len),
				amp: 0.3 + rng.next() * 0.6
			});
			t += len + 0.015 + rng.next() * 0.04;
		}
		t += 0.12 + rng.next() * 0.22;
	}
	sylls[Math.min(3, sylls.length - 1)].amp = 1;
	for (const s of sylls) {
		for (let i = Math.floor(s.a / dt); i <= Math.ceil(s.b / dt) && i < ENVELOPE_POINTS; i++) {
			const u = (i * dt - s.a) / (s.b - s.a);
			if (u <= 0 || u >= 1) continue;
			const flutter = 0.88 + 0.12 * Math.cos(u * Math.PI * 7);
			out[i] = Math.max(out[i], s.amp * Math.sin(Math.PI * u) ** 1.2 * flutter);
		}
	}
	const peak = Math.max(...out);
	return out.map((v) => v / peak);
}

/** Raise a 0…1 shape to the power k, with k found by bisection so the mean is exactly `target` (the peak stays 1). */
function withMean(shape: number[], target: number): number[] {
	let lo = 0.01;
	let hi = 60;
	for (let i = 0; i < 80; i++) {
		const k = (lo + hi) / 2;
		if (mean(shape.map((v) => v ** k)) > target) lo = k;
		else hi = k;
	}
	const k = (lo + hi) / 2;
	return shape.map((v) => v ** k);
}

const ENVELOPES = new Map<ModeId, number[]>();

/** Instantaneous envelope power as a share of PEP, ENVELOPE_POINTS samples spread evenly over the mode's span. */
export function envelope(id: ModeId): number[] {
	let e = ENVELOPES.get(id);
	if (!e) {
		if (id === 'fm' || id === 'rtty') e = new Array<number>(ENVELOPE_POINTS).fill(1);
		else if (id === 'cw') e = cwEnvelope();
		else if (id === 'ft8') e = ft8Envelope();
		else e = withMean(speechShape(), MODES[id].duty);
		ENVELOPES.set(id, e);
	}
	return e;
}

/** The mean of an envelope: its duty factor. */
export const envelopeMean = (id: ModeId) => mean(envelope(id));

/**
 * Closed SVG path of the area under a mode's envelope. X maps seconds to pixels, Y maps watts to pixels.
 * Steps (CW, FT8) are drawn as true vertical edges.
 */
export function envelopeArea(id: ModeId, pep: number, X: (s: number) => number, Y: (w: number) => number): string {
	const e = envelope(id);
	const span = MODES[id].span;
	const dt = span / e.length;
	const f = (v: number) => v.toFixed(1);
	let d = `M${f(X(0))} ${f(Y(0))}`;
	for (let i = 0; i < e.length; i++) {
		const step = id === 'cw' || id === 'ft8';
		if (step) d += `L${f(X(i * dt))} ${f(Y(pep * e[i]))}L${f(X((i + 1) * dt))} ${f(Y(pep * e[i]))}`;
		else d += `L${f(X((i + 0.5) * dt))} ${f(Y(pep * e[i]))}`;
	}
	return d + `L${f(X(span))} ${f(Y(0))}Z`;
}

// ── Lesson figure: three envelopes at the same PEP ─────────────────────

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** One drawing of the three stacked strips: wide for desktops, narrow (bigger text per pixel) for phones. */
function stripsSvg(layout: 'wide' | 'narrow'): string {
	const nar = layout === 'narrow';
	const W = nar ? 330 : 460;
	const L = nar ? 38 : 44;
	const R = W - (nar ? 8 : 14);
	const SH = nar ? 64 : 70; // plot height of a strip
	const GAP = nar ? 34 : 30;
	const top0 = nar ? 24 : 22;
	const strips: { id: ModeId; name: string }[] = [
		{ id: 'fm', name: 'FM (or RTTY), sent without a break' },
		{ id: 'cw', name: 'CW' },
		{ id: 'ssb', name: 'SSB voice' }
	];
	const X = (s: number) => L + ((R - L) * s) / 3;
	let g = '';
	strips.forEach((s, k) => {
		const top = top0 + k * (SH + GAP);
		const Y = (w: number) => top + SH - (w / 100) * SH;
		const avg = 100 * MODES[s.id].duty;
		g += `<text x="${L}" y="${top - 7}" class="txp-name">${esc(s.name)}</text>`;
		g += `<line x1="${L}" y1="${Y(0)}" x2="${R}" y2="${Y(0)}" class="txp-axis"/>`;
		g += `<line x1="${L}" y1="${top}" x2="${L}" y2="${Y(0)}" class="txp-axis"/>`;
		for (const w of [0, 50, 100]) g += `<text x="${L - 5}" y="${Y(w) + 4}" class="txp-tick" text-anchor="end">${w}</text>`;
		g += `<path d="${envelopeArea(s.id, 100, X, Y)}" class="txp-area"/>`;
		g += `<line x1="${L}" y1="${Y(100)}" x2="${R}" y2="${Y(100)}" class="txp-pep"/>`;
		if (avg === 100) {
			g += `<text x="${R - 4}" y="${Y(100) + 16}" class="txp-lab" text-anchor="end">average = PEP = 100 W</text>`;
		} else {
			g += `<text x="${R - 4}" y="${Y(100) - 4}" class="txp-lab txp-lab-pep" text-anchor="end">PEP 100 W</text>`;
			g += `<line x1="${L}" y1="${Y(avg)}" x2="${R}" y2="${Y(avg)}" class="txp-avg"/>`;
			g += `<text x="${R - 4}" y="${Y(avg) - 5}" class="txp-lab txp-lab-avg" text-anchor="end">average ${avg} W</text>`;
		}
	});
	const bottom = top0 + 2 * (SH + GAP) + SH;
	for (let s = 0; s <= 3; s += 0.5) g += `<text x="${X(s)}" y="${bottom + 16}" class="txp-tick" text-anchor="middle">${s}</text>`;
	g += `<text x="${(L + R) / 2}" y="${bottom + 32}" class="txp-axl" text-anchor="middle">time (s)</text>`;
	const midY = top0 + SH + GAP / 2 + SH / 2;
	g += `<text x="11" y="${midY}" class="txp-axl" text-anchor="middle" transform="rotate(-90 11 ${midY})">power (W)</text>`;
	const H = bottom + 40;
	const label =
		'Three signals with the same 100 watt PEP over 3 seconds. FM: a flat envelope at 100 W, so its average is 100 W. CW: blocks of full power with gaps, average 40 W. SSB voice: short peaks that touch 100 W only now and then, average 20 W.';
	return `<svg viewBox="0 0 ${W} ${H}" class="txp-svg txp-${layout}" role="img" aria-label="${label}" style="width:100%;max-width:${W}px">${g}</svg>`;
}

/** Styles for the strips. Class names are prefixed, so it is safe for this to land on a page more than once. */
const STRIPS_CSS =
	'.txp-wrap{width:100%}' +
	'.txp-svg{display:block;margin:0 auto;height:auto}' +
	'.txp-narrow{display:none}' +
	'@media (max-width:640px){.txp-wrap .txp-wide{display:none}.txp-wrap .txp-narrow{display:block}}' +
	'.txp-axis{stroke:var(--line-strong);stroke-width:1}' +
	'.txp-area{fill:var(--series);fill-opacity:.3;stroke:var(--series);stroke-width:1.5;stroke-linejoin:round}' +
	'.txp-pep{stroke:var(--series-2);stroke-width:2;stroke-dasharray:6 4}' +
	'.txp-avg{stroke:var(--series-3);stroke-width:2.5}' +
	'.txp-name{font:700 12px var(--font-sans);fill:var(--ink)}' +
	'.txp-tick{font:600 10px var(--font-mono);fill:var(--muted)}' +
	'.txp-axl{font:600 11px var(--font-sans);fill:var(--muted)}' +
	'.txp-lab{font:700 11.5px var(--font-sans);fill:var(--ink);paint-order:stroke;stroke:var(--surface-2);stroke-width:4px;stroke-linejoin:round}' +
	'.txp-lab-pep{fill:var(--series-2)}' +
	'.txp-lab-avg{fill:var(--ink)}' +
	'.txp-narrow .txp-name{font-size:13.5px}' +
	'.txp-narrow .txp-tick{font-size:12px}' +
	'.txp-narrow .txp-axl{font-size:12.5px}' +
	'.txp-narrow .txp-lab{font-size:13px}';

/**
 * The lesson figure: three stacked strips (FM, CW, SSB voice) at 100 W PEP, each with its PEP and average lines labelled.
 * Drawn twice, wide and narrow, with a media query choosing one, so the text stays readable on phones.
 */
export function envelopeStripsHtml(): string {
	return `<div class="txp-wrap">${stripsSvg('wide')}${stripsSvg('narrow')}<style>${STRIPS_CSS}</style></div>`;
}
