/**
 * Measurements module: RF envelopes as an oscilloscope shows them (healthy and faulty), and the two-tone test model.
 * Shared by the EnvelopeDoctor and TwoToneBench widgets, the lesson figures and the question bank.
 */
import type { Rng } from '../quiz/rng';

export type EnvKind = 'cw-good' | 'cw-clicks' | 'two-tone-good' | 'two-tone-flat' | 'ssb-good' | 'ssb-overprocessed' | 'am-good' | 'am-overmod';
export type Diagnosis = 'healthy' | 'clicks' | 'flat' | 'overprocessed' | 'overmod';

export const DIAGNOSES: { id: Diagnosis; label: string }[] = [
	{ id: 'healthy', label: 'Healthy' },
	{ id: 'clicks', label: 'Key clicks (edges too sharp)' },
	{ id: 'flat', label: 'Flat-topping (overdriven)' },
	{ id: 'overprocessed', label: 'Over-processed (never rests)' },
	{ id: 'overmod', label: 'AM overmodulation (pinched off)' }
];

export const DIAGNOSIS_OF: Record<EnvKind, Diagnosis> = {
	'cw-good': 'healthy',
	'cw-clicks': 'clicks',
	'two-tone-good': 'healthy',
	'two-tone-flat': 'flat',
	'ssb-good': 'healthy',
	'ssb-overprocessed': 'overprocessed',
	'am-good': 'healthy',
	'am-overmod': 'overmod'
};

/** What the operator was doing, as the widget states it. */
export const ACTIVITY: Record<EnvKind, string> = {
	'cw-good': 'sending one CW dot',
	'cw-clicks': 'sending one CW dot',
	'two-tone-good': 'running a two-tone test on SSB',
	'two-tone-flat': 'running a two-tone test on SSB',
	'ssb-good': 'talking on SSB',
	'ssb-overprocessed': 'talking on SSB',
	'am-good': 'talking on AM',
	'am-overmod': 'talking on AM'
};

/** A variant of one shape: v = 0 is the standard look; other values shift and stretch it a little. */
export interface EnvCase {
	kind: EnvKind;
	/** 0..1 seed-like knob for small variations */
	v: number;
	/** overall height on the screen, 0..1 of the top half */
	amp: number;
}

export const STD = (kind: EnvKind): EnvCase => ({ kind, v: 0, amp: 0.9 });

/** Seconds across the whole screen (10 divisions) for each kind. */
export function screenTime(kind: EnvKind): number {
	if (kind.startsWith('cw')) return 50e-3;
	if (kind.startsWith('two-tone')) return 5e-3;
	if (kind.startsWith('ssb')) return 500e-3;
	return 10e-3; // AM with a 300–500 Hz test-like tone
}

const raised = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
const smoothBump = (x: number) => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x) ** 2);

/** CW dot timing in ms for a variant. */
export function cwDot(c: EnvCase) {
	const start = 9 + 4 * c.v;
	const len = 28 - 6 * c.v;
	const edge = c.kind === 'cw-good' ? 5 : 0.3;
	return { start, len, edge };
}

/** The envelope's height (0..1) at u = 0..1 across the screen. */
export function envelope(c: EnvCase): (u: number) => number {
	const a = c.amp;
	const v = c.v;
	switch (c.kind) {
		case 'cw-good':
		case 'cw-clicks': {
			const { start, len, edge } = cwDot(c);
			return (u) => {
				const t = u * 50;
				if (t < start || t > start + len) return 0;
				if (c.kind === 'cw-clicks') return a * Math.min(1, (t - start) / edge, (start + len - t) / edge);
				return a * raised(Math.min((t - start) / edge, (start + len - t) / edge));
			};
		}
		case 'two-tone-good':
		case 'two-tone-flat': {
			// tones 1.2 kHz apart (700 Hz and 1900 Hz) beat 1200 times a second: 6 humps across the 5 ms screen
			const humps = Math.round((TONE2 - TONE1) * 5);
			const flat = c.kind === 'two-tone-flat';
			// variants start at a different point of the pattern
			const phase = Math.PI / 2 + 0.6 * Math.PI * v;
			return (u) => {
				const e = Math.abs(Math.cos(Math.PI * humps * u + phase));
				return a * (flat ? Math.min(1, 1.3 * e) * 0.95 : e);
			};
		}
		case 'ssb-good': {
			// syllables: bursts of different sizes with quiet gaps between them
			const bursts = [
				[0.04, 0.15, 0.8],
				[0.22, 0.12, 1],
				[0.37, 0.18, 0.65],
				[0.6, 0.1, 0.9],
				[0.74, 0.16, 0.75]
			].map(([s, w, h], i) => [s + 0.03 * Math.sin(7 * v + i), w * (0.9 + 0.2 * v), h]);
			return (u) => {
				let e = 0;
				for (const [s, w, h] of bursts) e = Math.max(e, h * smoothBump((u - s) / w));
				const texture = 0.78 + 0.22 * Math.sin(2 * Math.PI * (37 + 5 * v) * u) * Math.sin(2 * Math.PI * 9 * u + v);
				return Math.min(1, a * e * texture);
			};
		}
		case 'ssb-overprocessed': {
			return (u) => {
				const n = 0.5 * Math.sin(2 * Math.PI * (23 + 4 * v) * u) + 0.3 * Math.sin(2 * Math.PI * 61 * u + 1 + v) + 0.2 * Math.sin(2 * Math.PI * 131 * u + 2);
				return a * Math.min(1, 0.74 + 0.26 * n);
			};
		}
		case 'am-good':
		case 'am-overmod': {
			const cycles = 3 + Math.round(v * 2);
			// modulation depth m: below 1 is healthy; above 1 the troughs are cut off at zero
			const m = c.kind === 'am-good' ? 0.75 : 1.5;
			return (u) => (a * Math.max(0, 1 + m * Math.sin(2 * Math.PI * cycles * u))) / (1 + m);
		}
	}
}

export interface EnvelopeSvgOptions {
	/** draw the clue overlay that points at what matters */
	clue?: boolean;
	maxWidth?: number;
	/** hide the "envelope" label (small figures) */
	plain?: boolean;
	/** text under the screen; default: TIME/DIV for this kind */
	caption?: string;
}

const fx = (n: number) => n.toFixed(1);
const GLOW = 'var(--glow, #ffb547)';
const ENV = '#7fd3ff';
const CLUE = '#ff8a7a';

function timeDivText(kind: EnvKind): string {
	const t = screenTime(kind) / 10;
	return t >= 1e-3 ? `${+(t * 1e3).toPrecision(3)} ms` : `${+(t * 1e6).toPrecision(3)} µs`;
}

/** An oscilloscope screen showing an RF signal (drawn as a dense band) and its envelope. */
export function envelopeSvg(c: EnvCase, opts: EnvelopeSvgOptions = {}): string {
	const D = 40;
	const x0 = 10;
	const y0 = 10;
	const Wd = 10 * D;
	const Hd = 8 * D;
	const mid = y0 + Hd / 2;
	const half = 3.6 * D;
	const env = envelope(c);
	const X = (u: number) => x0 + u * Wd;
	const o: string[] = [];
	o.push(`<rect x="${x0 - 6}" y="${y0 - 6}" width="${Wd + 12}" height="${Hd + 12}" rx="10" fill="var(--night, #141a27)"/>`);
	for (let i = 0; i <= 10; i++) o.push(`<line x1="${x0 + i * D}" y1="${y0}" x2="${x0 + i * D}" y2="${y0 + Hd}" stroke="#fff" stroke-opacity="${i === 5 ? 0.3 : 0.12}"/>`);
	for (let j = 0; j <= 8; j++) o.push(`<line x1="${x0}" y1="${y0 + j * D}" x2="${x0 + Wd}" y2="${y0 + j * D}" stroke="#fff" stroke-opacity="${j === 4 ? 0.3 : 0.12}"/>`);
	// RF: a sine far too fast to see each cycle, so it shows as a band (we draw 150 cycles; the real thing has many thousands)
	const N = 1500;
	const rf: string[] = [];
	const top: string[] = [];
	const bot: string[] = [];
	for (let i = 0; i <= N; i++) {
		const u = i / N;
		const e = env(u);
		rf.push(`${fx(X(u))},${fx(mid - half * e * Math.sin(2 * Math.PI * 150 * u))}`);
	}
	for (let i = 0; i <= 400; i++) {
		const u = i / 400;
		const e = env(u);
		top.push(`${fx(X(u))},${fx(mid - half * e)}`);
		bot.push(`${fx(X(u))},${fx(mid + half * e)}`);
	}
	o.push(`<polygon points="${top.join(' ')} ${bot.reverse().join(' ')}" fill="${GLOW}" fill-opacity="0.22"/>`);
	o.push(`<polyline points="${rf.join(' ')}" fill="none" stroke="${GLOW}" stroke-width="0.9" stroke-opacity="0.9"/>`);
	o.push(`<polyline points="${top.join(' ')}" fill="none" stroke="${ENV}" stroke-width="2" stroke-dasharray="6 3"/>`);
	o.push(`<polyline points="${bot.reverse().join(' ')}" fill="none" stroke="${ENV}" stroke-width="2" stroke-dasharray="6 3"/>`);
	if (!opts.plain) {
		// label the envelope in the top-right corner, with a leader to the trace
		let u = 0.6;
		for (let k = 0.6; k <= 0.97; k += 0.005) if (env(k) > env(u) + 0.02) u = k;
		const ey = mid - half * env(u);
		const lx = x0 + Wd - 8;
		const ly = y0 + 20;
		o.push(`<line x1="${fx(lx - 40)}" y1="${fx(ly + 4)}" x2="${fx(X(u))}" y2="${fx(ey - 2)}" stroke="${ENV}" stroke-width="1.2"/>`);
		o.push(`<text x="${lx}" y="${ly}" text-anchor="end" font-size="13" font-weight="700" fill="${ENV}" paint-order="stroke" stroke="var(--night, #141a27)" stroke-width="4">envelope</text>`);
	}
	if (opts.clue) o.push(clueOverlay(c, { X, mid, half, x0, y0, Wd, Hd }).marks);
	const cap = opts.caption ?? `TIME/DIV ${timeDivText(c.kind)}`;
	o.push(`<text x="${x0}" y="${y0 + Hd + 30}" font-size="13" font-weight="700" fill="var(--ink, #1b2232)" font-family="var(--font-mono, monospace)">${cap}</text>`);
	const total = Hd + 42;
	return `<svg viewBox="0 0 ${Wd + 20} ${total}" width="100%" style="max-width:${opts.maxWidth ?? 440}px;display:block;margin:0 auto" role="img" aria-label="Oscilloscope showing an RF signal as a bright band, with its envelope traced as a dashed line: ${ACTIVITY[c.kind]}." font-family="var(--font-sans, sans-serif)">${o.join('')}</svg>`;
}

type Geo = { X: (u: number) => number; mid: number; half: number; x0: number; y0: number; Wd: number; Hd: number };

/** Marks on the screen that point at what matters, and the sentence that goes under the screen. */
function clueOverlay(c: EnvCase, g: Geo): { marks: string; text: string } {
	const o: string[] = [];
	const env = envelope(c);
	const shadeWhere = (test: (e: number) => boolean, y: number, h: number, op: number) => {
		let inGap = false;
		let gs = 0;
		for (let u = 0; u <= 1.0001; u += 0.004) {
			const hit = u <= 1 && test(env(u));
			if (hit && !inGap) {
				inGap = true;
				gs = u;
			}
			if ((!hit || u >= 1) && inGap) {
				inGap = false;
				if (u - gs > 0.02) o.push(`<rect x="${fx(g.X(gs))}" y="${fx(y)}" width="${fx(g.X(u) - g.X(gs))}" height="${h}" fill="${CLUE}" fill-opacity="${op}"/>`);
			}
		}
	};
	let text = '';
	switch (c.kind) {
		case 'cw-good':
		case 'cw-clicks': {
			const { start, edge } = cwDot(c);
			const xa = g.X(start / 50);
			const xb = g.X((start + Math.max(edge, 1.2)) / 50);
			const y = g.mid - g.half * c.amp - 10;
			o.push(`<path d="M${fx(xa)},${fx(y + 6)} V${fx(y)} H${fx(xb)} V${fx(y + 6)}" fill="none" stroke="${CLUE}" stroke-width="2.5"/>`);
			text = c.kind === 'cw-clicks' ? 'The dot switches on in about 0.3 ms: far too fast. Key clicks!' : `The dot rises over about ${edge} ms: nicely rounded edges.`;
			break;
		}
		case 'two-tone-flat':
		case 'two-tone-good': {
			const y = g.mid - g.half * c.amp * (c.kind === 'two-tone-flat' ? 0.95 : 1);
			o.push(`<line x1="${g.x0}" y1="${fx(y)}" x2="${g.x0 + g.Wd}" y2="${fx(y)}" stroke="${CLUE}" stroke-width="1.5" stroke-dasharray="4 4"/>`);
			text = c.kind === 'two-tone-flat' ? 'The tops of the humps are sliced flat: a stage is overdriven.' : 'Smooth, rounded humps that dip cleanly to zero.';
			break;
		}
		case 'ssb-overprocessed':
		case 'ssb-good': {
			if (c.kind === 'ssb-overprocessed') {
				const lowY = g.mid - g.half * 0.3;
				// a dark band first, so the zone stands out against the bright RF, then the zone itself and its label
				o.push(`<rect x="${g.x0}" y="${fx(lowY)}" width="${g.Wd}" height="${fx(2 * (g.mid - lowY))}" fill="var(--night, #141a27)" fill-opacity="0.55"/>`);
				o.push(`<rect x="${g.x0}" y="${fx(lowY)}" width="${g.Wd}" height="${fx(2 * (g.mid - lowY))}" fill="${CLUE}" fill-opacity="0.3" stroke="${CLUE}" stroke-width="2" stroke-dasharray="6 4"/>`);
				o.push(`<text x="${g.x0 + g.Wd / 2}" y="${fx(g.mid + 5)}" text-anchor="middle" font-size="14" font-weight="800" fill="#fff" paint-order="stroke" stroke="var(--night, #141a27)" stroke-width="4">it never comes down into this zone</text>`);
				text = 'It never comes down into the shaded zone: always on, never resting.';
			} else {
				shadeWhere((e) => e < 0.03, g.mid - 16, 32, 0.3);
				text = 'Shaded: it rests at zero between syllables, as SSB should.';
			}
			break;
		}
		case 'am-overmod':
		case 'am-good': {
			if (c.kind === 'am-overmod') {
				shadeWhere((e) => e < 0.005, g.mid - 22, 44, 0.4);
				text = 'Shaded: the carrier is cut off completely. Overmodulated!';
			} else {
				const lowY = g.mid - g.half * c.amp * 0.143;
				o.push(`<line x1="${g.x0}" y1="${fx(lowY)}" x2="${g.x0 + g.Wd}" y2="${fx(lowY)}" stroke="${CLUE}" stroke-width="1.5" stroke-dasharray="4 4"/>`);
				text = 'The troughs stay above zero: on AM the carrier never stops.';
			}
			break;
		}
	}
	return { marks: o.join(''), text };
}

/** The sentence that explains the clue marks (shown under the screen). */
export const clueText = (c: EnvCase) => clueOverlay(c, { X: (u) => u, mid: 0, half: 1, x0: 0, y0: 0, Wd: 1, Hd: 1 }).text;

/** A random variant (for later rounds of the widget and for bank figures). */
export function randomCase(r: Rng, kind?: EnvKind): EnvCase {
	const kinds = Object.keys(DIAGNOSIS_OF) as EnvKind[];
	return { kind: kind ?? r.pick(kinds), v: r.int(0, 10) / 10, amp: r.pick([0.75, 0.8, 0.85, 0.9]) };
}

// ── the two-tone test ────────────────────────────────────────────────────────────

export const TONE1 = 0.7; // kHz
export const TONE2 = 1.9; // kHz
const SPACING = TONE2 - TONE1;

/** The amplifier: smoothly saturating at 1.0 (Rapp model, p = 3). */
export const amplifier = (e: number) => e / Math.pow(1 + Math.pow(e, 6), 1 / 6);

/**
 * Near saturation a real amplifier also shifts the phase of the strongest peaks a little (AM-to-PM conversion). A pure
 * Rapp curve makes the 5th-order products cancel out completely at one drive level; this small phase shift keeps them
 * from vanishing as the drive goes up, as on a real transmitter. Radians, reached only right at the top.
 */
const AM_PM = 0.15;
const phaseShift = (e: number) => (AM_PM * e ** 12) / (1 + e ** 12);

export interface Product {
	/** offset from the suppressed carrier, kHz */
	f: number;
	/** 0 for the two tones, else the order (3, 5) */
	order: 0 | 3 | 5;
	/** level relative to one tone, dB */
	dB: number;
}

export interface TwoToneResult {
	drive: number;
	/** what a perfect amplifier would give at the envelope peak (1 = the amplifier's maximum) */
	ideal: number;
	/** actual output at the envelope peak */
	peak: number;
	/** how much the tops are squashed: 1 − peak / ideal */
	squash: number;
	products: Product[];
	/** worst 3rd- or 5th-order product, dB below a tone (negative) */
	worst: number;
	/** output envelope at time t (ms) */
	envAt: (tMs: number) => number;
	/** ideal (undistorted) envelope at time t (ms) */
	idealAt: (tMs: number) => number;
}

const PRODUCTS: { f: number; order: 0 | 3 | 5 }[] = [
	{ f: TONE1, order: 0 },
	{ f: TONE2, order: 0 },
	{ f: 2 * TONE1 - TONE2, order: 3 },
	{ f: 2 * TONE2 - TONE1, order: 3 },
	{ f: 3 * TONE1 - 2 * TONE2, order: 5 },
	{ f: 3 * TONE2 - 2 * TONE1, order: 5 }
];

/** Run the two-tone test at a drive level in % (100 % = the envelope peak just reaches the amplifier's maximum). */
export function twoTone(drive: number): TwoToneResult {
	const a = drive / 200; // each tone; the envelope peak is twice that
	const N = 1024;
	const T = 10; // ms: both tones and every product repeat exactly in 10 ms
	const re = new Float64Array(N);
	const im = new Float64Array(N);
	let peak = 0;
	for (let n = 0; n < N; n++) {
		const t = (n / N) * T;
		const zr = a * (Math.cos(2 * Math.PI * TONE1 * t) + Math.cos(2 * Math.PI * TONE2 * t));
		const zi = a * (Math.sin(2 * Math.PI * TONE1 * t) + Math.sin(2 * Math.PI * TONE2 * t));
		const m = Math.hypot(zr, zi);
		const k = m > 1e-12 ? amplifier(m) / m : 0;
		const c = Math.cos(phaseShift(m));
		const sn = Math.sin(phaseShift(m));
		re[n] = k * (zr * c - zi * sn);
		im[n] = k * (zr * sn + zi * c);
		peak = Math.max(peak, m * k);
	}
	const amp = (f: number) => {
		let sr = 0;
		let si = 0;
		for (let n = 0; n < N; n++) {
			const w = (-2 * Math.PI * f * n * T) / N;
			sr += re[n] * Math.cos(w) - im[n] * Math.sin(w);
			si += re[n] * Math.sin(w) + im[n] * Math.cos(w);
		}
		return Math.hypot(sr, si) / N;
	};
	const ref = amp(TONE2);
	const products = PRODUCTS.map((p) => ({ ...p, dB: p.order === 0 ? 20 * Math.log10(amp(p.f) / ref) : 20 * Math.log10(amp(p.f) / ref + 1e-9) }));
	const worst = Math.max(...products.filter((p) => p.order).map((p) => p.dB));
	const ideal = drive / 100;
	return {
		drive,
		ideal,
		peak,
		squash: 1 - peak / ideal,
		products,
		worst,
		envAt: (t) => amplifier(2 * a * Math.abs(Math.cos(Math.PI * SPACING * t))),
		idealAt: (t) => 2 * a * Math.abs(Math.cos(Math.PI * SPACING * t))
	};
}

/** Mission tests for the two-tone bench. */
export const TWO_TONE_LIMIT = -35;
export const isOverdriven = (r: TwoToneResult) => r.squash >= 0.25;
export const isSneaky = (r: TwoToneResult) => r.squash < 0.1 && r.products.some((p) => p.order === 3 && p.dB > TWO_TONE_LIMIT);
export const isLoudAndClean = (r: TwoToneResult) => r.peak >= 0.75 && r.worst <= TWO_TONE_LIMIT;
