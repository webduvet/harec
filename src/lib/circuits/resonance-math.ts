/**
 * Maths for the resonance module: reactance, resonance, coil inductance, filter ladders, tuned-circuit and
 * crystal responses, and a toy oscillator model. Everything is plain functions so widgets, figures and
 * questions share one source of truth. Units are SI (H, F, Hz, Ω) unless a name says otherwise.
 */

export const TWO_PI = 2 * Math.PI;

/** Inductive reactance X_L = 2πfL, in ohms. */
export const xl = (f: number, L: number) => TWO_PI * f * L;
/** Capacitive reactance X_C = 1 / (2πfC), in ohms (infinite at 0 Hz). */
export const xc = (f: number, C: number) => (f === 0 ? Infinity : 1 / (TWO_PI * f * C));
/** Resonant frequency f = 1 / (2π√(LC)), in hertz. */
export const fres = (L: number, C: number) => 1 / (TWO_PI * Math.sqrt(L * C));
/** The capacitance that resonates with L at f. */
export const capFor = (f: number, L: number) => 1 / (TWO_PI * TWO_PI * f * f * L);
/** The inductance that resonates with C at f. */
export const coilFor = (f: number, C: number) => 1 / (TWO_PI * TWO_PI * f * f * C);

/** Plain sum (resistors, coils in series, capacitors in parallel). */
export const addUp = (vals: number[]) => vals.reduce((a, v) => a + v, 0);
/** One over the sum of one-overs (resistors, coils in parallel, capacitors in series). */
export const reciprocal = (vals: number[]) => 1 / vals.reduce((a, v) => a + 1 / v, 0);

// ── winding a coil ─────────────────────────────────────────────────────

export type Core = 'air' | 'ferrite' | 'brass';
export type Winding = 'tight' | 'spaced';

/** Illustrative core factors: ferrite rods raise L several times; a brass slug lowers it (at radio frequencies). */
export const CORE_FACTOR: Record<Core, number> = { air: 1, ferrite: 6, brass: 0.75 };
/** Distance from one turn to the next, in cm. */
export const PITCH_CM: Record<Winding, number> = { tight: 0.1, spaced: 0.2 };

export interface CoilSpec {
	turns: number;
	diameterCm: number;
	winding: Winding;
	core: Core;
}

export const coilLengthCm = (c: Pick<CoilSpec, 'turns' | 'winding'>) => c.turns * PITCH_CM[c.winding];

/**
 * Inductance of a single-layer coil in henries: Wheeler's formula in centimetres,
 * L(µH) = d²N² / (45.72·d + 101.6·ℓ), times a core factor.
 */
export function coilInductance(c: CoilSpec): number {
	const d = c.diameterCm;
	const len = coilLengthCm(c);
	const uH = (d * d * c.turns * c.turns) / (45.72 * d + 101.6 * len);
	return uH * 1e-6 * CORE_FACTOR[c.core];
}

/** Fraction of the final current reached t seconds after switching a coil on (time constant tau = L/R). */
export const riseFraction = (t: number, tau: number) => 1 - Math.exp(-t / tau);
/** Fraction of the first current still flowing into a capacitor t seconds after switch-on (tau = RC). */
export const decayFraction = (t: number, tau: number) => Math.exp(-t / tau);

// ── complex numbers, just enough for ladders ──────────────────────────

export interface Cx {
	re: number;
	im: number;
}
export const cx = (re: number, im = 0): Cx => ({ re, im });
export const cadd = (a: Cx, b: Cx): Cx => cx(a.re + b.re, a.im + b.im);
export const cmul = (a: Cx, b: Cx): Cx => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
export function cdiv(a: Cx, b: Cx): Cx {
	const d = b.re * b.re + b.im * b.im;
	return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
}
export const cabs = (a: Cx) => Math.hypot(a.re, a.im);
/** Two impedances in parallel. */
export const cpar = (a: Cx, b: Cx): Cx => cdiv(cmul(a, b), cadd(a, b));

// ── the filter bench: a 50 Ω source, up to four slots, a 50 Ω load ─────

export type Part = 'empty' | 'coil' | 'cap' | 'res' | 'seriesLC' | 'parallelLC';
export type Slot = 'P0' | 'S1' | 'P1' | 'S2';
export type Board = Partial<Record<Slot, Part>>;

/** Left to right along the line: P = across the line (shunt), S = in the line (series). */
export const SLOTS: Slot[] = ['P0', 'S1', 'P1', 'S2'];
export const isShunt = (s: Slot) => s[0] === 'P';

export const R0 = 50;
/** Where the bench's LC circuits are tuned. */
export const F_TUNE = 7e6;
/** Losses: every coil and capacitor on the bench has a Q of 100. */
export const Q_PART = 100;

/** Part values on the bench (henries, farads, ohms). Coil and capacitor are each about 50 Ω at 7 MHz. */
export const BENCH = {
	coil: 1.2e-6,
	cap: 470e-12,
	res: 50,
	seriesLC: { L: 2.2e-6, C: capFor(F_TUNE, 2.2e-6) },
	parallelLC: { L: 0.56e-6, C: capFor(F_TUNE, 0.56e-6) }
};

const coilZ = (f: number, L: number) => cx(xl(F_TUNE, L) / Q_PART, xl(f, L));
const capZ = (f: number, C: number) => cx(xc(F_TUNE, C) / Q_PART, -xc(f, C));

/** Impedance of one part at frequency f, or null for an empty slot. */
export function partZ(p: Part, f: number): Cx | null {
	switch (p) {
		case 'empty':
			return null;
		case 'coil':
			return coilZ(f, BENCH.coil);
		case 'cap':
			return capZ(f, BENCH.cap);
		case 'res':
			return cx(BENCH.res);
		case 'seriesLC':
			return cadd(coilZ(f, BENCH.seriesLC.L), capZ(f, BENCH.seriesLC.C));
		case 'parallelLC':
			return cpar(coilZ(f, BENCH.parallelLC.L), capZ(f, BENCH.parallelLC.C));
	}
}

/**
 * Signal reaching the load as a fraction of what it gets with no filter at all (1 = untouched).
 * Works back from the load: each shunt part goes in parallel, each series part adds in line.
 */
export function ladderGain(board: Board, f: number): number {
	let z: Cx = cx(R0); // impedance looking right from the current point
	let gain: Cx = cx(1); // V_load / V_here
	for (const s of [...SLOTS].reverse()) {
		const p = board[s] ?? 'empty';
		const zp = partZ(p, f);
		if (!zp) continue;
		if (isShunt(s)) z = cpar(z, zp);
		else {
			// V_here = V_next × (z + zp) / z
			gain = cmul(gain, cdiv(z, cadd(z, zp)));
			z = cadd(z, zp);
		}
	}
	// V_in = Vs × z / (R0 + z); with no filter V_load = Vs / 2
	const vin = cdiv(z, cadd(cx(R0), z));
	return 2 * cabs(cmul(vin, gain));
}

/** Frequencies (Hz) the bench sweeps and plots: log-spaced 0.5–100 MHz. */
export const SWEEP_LO = 0.5e6;
export const SWEEP_HI = 100e6;
export function sweep(n = 160): number[] {
	const a = Math.log10(SWEEP_LO);
	const b = Math.log10(SWEEP_HI);
	return Array.from({ length: n }, (_, i) => 10 ** (a + ((b - a) * i) / (n - 1)));
}

export type Verdict = 'none' | 'low-pass' | 'high-pass' | 'band-pass' | 'band-stop' | 'mixed';

export const VERDICT_NAME: Record<Verdict, string> = {
	none: 'No filtering',
	'low-pass': 'Low-pass',
	'high-pass': 'High-pass',
	'band-pass': 'Band-pass',
	'band-stop': 'Band-stop',
	mixed: 'Mixed / unclear'
};

/**
 * Name the shape of a response, judged on its own peak (so a lossy filter still counts):
 * passes = at least 0.7 of the peak, stops = at most 0.3, at the bottom, middle (7 MHz) and top of the sweep.
 */
export function classify(gain: (f: number) => number): Verdict {
	const peak = Math.max(...sweep().map(gain), 1e-12);
	const lvl = (f: number) => gain(f) / peak;
	const lo = lvl(SWEEP_LO);
	const mid = lvl(F_TUNE);
	const hi = lvl(SWEEP_HI);
	const pass = (v: number) => v >= 0.7;
	const stop = (v: number) => v <= 0.3;
	if (pass(lo) && pass(mid) && pass(hi)) return 'none';
	if (pass(lo) && stop(hi)) return 'low-pass';
	if (stop(lo) && pass(hi)) return 'high-pass';
	if (stop(lo) && stop(hi) && pass(mid)) return 'band-pass';
	if (pass(lo) && pass(hi) && stop(mid)) return 'band-stop';
	return 'mixed';
}

export const boardVerdict = (b: Board) => classify((f) => ladderGain(b, f));

// ── tuned circuits, Q and crystals ─────────────────────────────────────

/** Relative response of a single tuned circuit with quality factor Q, tuned to f0 (1 at resonance). */
export function tunedGain(f: number, f0: number, Q: number): number {
	const d = f / f0 - f0 / f;
	return 1 / Math.sqrt(1 + Q * Q * d * d);
}

/** Half-power bandwidth B = f / Q. */
export const bandwidth = (f0: number, Q: number) => f0 / Q;
/** Q = f / B. */
export const qFromBandwidth = (f0: number, B: number) => f0 / B;

/** A crystal filter: flat top, steep sides (Butterworth shape with `poles` sections), half-power bandwidth B. */
export function crystalGain(offset: number, B: number, poles = 4): number {
	return 1 / Math.sqrt(1 + (Math.abs((2 * offset) / B) ** (2 * poles)));
}

/**
 * Width between the two points where a response that peaks at offset 0 falls to `level`, searching ±span
 * (same units as span). Null if either edge lies outside the span.
 */
export function widthAt(gain: (offset: number) => number, level: number, span: number): number | null {
	const edge = (dir: 1 | -1): number | null => {
		const steps = 400;
		let prev = 0;
		for (let i = 1; i <= steps; i++) {
			const x = (dir * span * i) / steps;
			if (gain(x) < level) {
				let a = prev;
				let b = x;
				for (let k = 0; k < 50; k++) {
					const m = (a + b) / 2;
					if (gain(m) < level) b = m;
					else a = m;
				}
				return (a + b) / 2;
			}
			prev = x;
		}
		return null;
	};
	const hi = edge(1);
	const lo = edge(-1);
	return hi === null || lo === null ? null : hi - lo;
}

// ── a toy oscillator ───────────────────────────────────────────────────

export type OscFilter = 'none' | 'lc' | 'crystal';
export interface OscSetup {
	gain: number;
	/** feedback arrives in step (+) or upside down (−) */
	inStep: boolean;
	filter: OscFilter;
	/** crystal only: 1 = fundamental, 3 = third overtone */
	overtone: 1 | 3;
	/** room temperature, °C (the circuit was set to exactly 7 MHz at 15 °C) */
	temp: number;
}
export type OscState = 'dies' | 'cancelled' | 'clean' | 'distorted' | 'wild';

export const OSC_F0 = 7e6;
export const OSC_T0 = 15;
/** How much of the signal gets back round the loop through the filter at its resonant frequency. */
export const FILTER_PASS = 0.5;
/** Frequency drift per °C, as a fraction (illustrative): LC −50 ppm/°C, crystal +0.5 ppm/°C. */
export const DRIFT: Record<Exclude<OscFilter, 'none'>, number> = { lc: -50e-6, crystal: 0.5e-6 };

export function loopGain(s: OscSetup): number {
	return s.gain * (s.filter === 'none' ? 1 : FILTER_PASS);
}

export function oscillator(s: OscSetup): { state: OscState; loop: number; f: number | null; drift: number } {
	const loop = loopGain(s);
	if (!s.inStep) return { state: 'cancelled', loop, f: null, drift: 0 };
	if (loop < 1) return { state: 'dies', loop, f: null, drift: 0 };
	if (s.filter === 'none') return { state: 'wild', loop, f: null, drift: 0 };
	const nominal = OSC_F0 * (s.filter === 'crystal' ? s.overtone : 1);
	const drift = nominal * DRIFT[s.filter] * (s.temp - OSC_T0);
	return { state: loop <= 1.5 ? 'clean' : 'distorted', loop, f: nominal + drift, drift };
}
