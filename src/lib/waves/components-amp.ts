/**
 * Amplifier maths for the components module: how bias sets the conduction angle (classes A–C), and a toy
 * 100 W HF amplifier that is linear up to its rating, then runs out of room: its output creeps only a few
 * watts past the rating however hard it is driven, and the extra drive goes into flattened peaks, harmonics
 * and intermodulation. Uses the DFT from dsp.ts.
 */
import { spectrum } from './dsp';

// ── classes and bias ─────────────────────────────────────────────────────────

/** Base–emitter voltage where the transistor starts to conduct, V. */
export const TURN_ON = 0.65;
/** Peak of the input signal riding on the bias, V. */
export const SWING = 0.3;
/** Collector current per volt above turn-on, A/V. */
export const GM = 0.1;

export type AmpClass = 'off' | 'C' | 'B' | 'AB' | 'A';
export type RealClass = Exclude<AmpClass, 'off'>;

/** Degrees of each cycle (0–360) for which the input sits above turn-on. */
export function conductionAngle(bias: number, swing = SWING, threshold = TURN_ON): number {
	const k = (threshold - bias) / swing;
	if (k >= 1 - 1e-9) return 0;
	if (k <= -1 + 1e-9) return 360;
	return (2 * Math.acos(k) * 180) / Math.PI;
}

/** Name the class from the bias: exactly at turn-on is class B (half the cycle). */
export function classOf(bias: number): AmpClass {
	if (Math.abs(bias - TURN_ON) < 0.005) return 'B';
	const a = conductionAngle(bias);
	if (a <= 0) return 'off';
	if (a >= 360) return 'A';
	return a > 180 ? 'AB' : 'C';
}

/** Output current for an input voltage on the base, A. */
export const collectorCurrent = (vbe: number) => GM * Math.max(0, vbe - TURN_ON);

export const CLASS_INFO: Record<RealClass, { conducts: string; angle: string; efficiency: string; linearity: string; use: string }> = {
	A: {
		conducts: 'the whole cycle',
		angle: '360°',
		efficiency: '25–30 %',
		linearity: 'best: the output is a faithful copy',
		use: 'low-power stages and audio, where clean sound matters more than heat'
	},
	AB: {
		conducts: 'more than half, less than all',
		angle: '180°–360°',
		efficiency: '50–60 %',
		linearity: 'good',
		use: 'most transceivers’ power amplifiers: linear enough for SSB and every other mode, at decent efficiency'
	},
	B: {
		conducts: 'exactly half',
		angle: '180°',
		efficiency: '65 %',
		linearity: 'acceptable, used as a push-pull pair',
		use: 'RF power amplifiers and audio, as a push-pull pair: one device for each half'
	},
	C: {
		conducts: 'less than half',
		angle: 'under 180°',
		efficiency: '80 %',
		linearity: 'poor: short pulses',
		use: 'FM, CW and one-tone data modes such as RTTY and FT8: steady strength while sending, so linearity doesn’t matter'
	}
};

// ── a 100 W amplifier that can be overdriven ────────────────────────────────

export const AMP = {
	/** power gain while linear */
	gain: 10,
	/** rated output, W (PEP) */
	rated: 100,
	/** load, Ω */
	r: 50,
	/** output peak voltage where clipping starts (100 W into 50 Ω) */
	knee: 100,
	/** clipping flattens towards this peak voltage */
	ceiling: 115,
	/**
	 * How far, in volts of fundamental peak, the output can creep past the rating before the finals and their
	 * supply run out of room: 103 V into 50 Ω is about 106 W, the most it ever gives.
	 */
	sat: 3,
	/** a little even-order bend, always present */
	even: 0.012,
	/** a little odd-order bend, always present */
	odd: 0.005
};

/** Peak output voltage a perfect amplifier would give for a drive power (PEP, W). */
export const idealPeak = (drive: number) => Math.sqrt(2 * AMP.r * AMP.gain * Math.max(0, drive));

/** The output stage's shape: ideal output voltage in, output voltage out, flattening above the knee. */
export function transfer(x: number): number {
	const u = x * (1 - AMP.odd * (x / AMP.knee) ** 2);
	const m = Math.abs(u);
	const span = AMP.ceiling - AMP.knee;
	const y = m <= AMP.knee ? u : Math.sign(u) * (AMP.knee + span * Math.tanh((m - AMP.knee) / span));
	return y + (AMP.even * y * y) / AMP.knee;
}

const N = 64;
const SIN = Array.from({ length: N }, (_, i) => Math.sin((2 * Math.PI * i) / N));

/** Fundamental of the stage's shape alone when the ideal output peak is `a` (describing function). */
function shapeFundamental(a: number): number {
	let s = 0;
	for (let i = 0; i < N; i++) s += transfer(a * SIN[i]) * SIN[i];
	return (2 * s) / N;
}

/**
 * Past the rating the whole output is squeezed (the finals and their supply have nothing more to give), so the
 * fundamental only creeps towards knee + sat. Returns the factor (≤ 1) for an ideal output peak `a`.
 */
export function squeeze(a: number): number {
	const f = shapeFundamental(a);
	if (f <= AMP.knee) return 1;
	return (AMP.knee + AMP.sat * Math.tanh((f - AMP.knee) / AMP.sat)) / f;
}

/** Amplitude of the fundamental in the output when the ideal output peak is `a`. */
export const fundamental = (a: number): number => squeeze(a) * shapeFundamental(a);

/** Output power (PEP, W) for a drive power (PEP, W). */
export const outputPower = (drive: number) => fundamental(idealPeak(drive)) ** 2 / (2 * AMP.r);

/** Harmonic amplitudes 1…n of the output for one tone with ideal peak `a`. */
function harmonicAmps(a: number, n: number): number[] {
	const sp = spectrum(SIN.map((s) => transfer(a * s)));
	return Array.from({ length: n }, (_, k) => sp[k + 1]);
}

const db = (ratio: number) => (ratio > 0 ? 20 * Math.log10(ratio) : -300);

/**
 * Harmonic levels 2…5 in dB relative to the wanted signal. For two tones the harmonics are averaged over the
 * beat, because the signal's strength rises and falls.
 */
export function harmonicLevels(drive: number, twoTone = false): number[] {
	const a = idealPeak(drive);
	if (!twoTone) {
		const h = harmonicAmps(a, 5);
		return h.slice(1).map((v) => db(v / h[0]));
	}
	const M = 32;
	const pow = [0, 0, 0, 0, 0];
	for (let i = 0; i < M; i++) {
		const ai = a * Math.abs(Math.cos((Math.PI * (i + 0.5)) / M));
		const k2 = squeeze(ai) ** 2;
		harmonicAmps(ai, 5).forEach((v, k) => (pow[k] += k2 * v * v));
	}
	return pow.slice(1).map((p) => (p > 0 ? 10 * Math.log10(p / pow[0]) : -300));
}

/**
 * Two equal tones whose combined peak (PEP) is set by `drive`: the levels of the 3rd- and 5th-order
 * intermodulation products, dB relative to each tone. Works on the envelope: the amplifier squashes the peaks
 * of the beat, which is what creates the products next to the signal.
 */
export function imdLevels(drive: number): { imd3: number; imd5: number } {
	const a = idealPeak(drive);
	const M = 64;
	const z = Array.from({ length: M }, (_, i) => {
		const e = a * Math.cos((2 * Math.PI * i) / M);
		return Math.sign(e) * fundamental(Math.abs(e));
	});
	const sp = spectrum(z);
	return { imd3: db(sp[3] / sp[1]), imd5: db(sp[5] / sp[1]) };
}

/** One RF cycle of the output: ideal and real, as functions of the phase (0…1). */
export const rfCycle = (drive: number) => {
	const a = idealPeak(drive);
	const k = squeeze(a);
	return { ideal: (u: number) => a * Math.sin(2 * Math.PI * u), real: (u: number) => k * transfer(a * Math.sin(2 * Math.PI * u)) };
};

/** The two-tone envelope over time (in beats): ideal and real (always ≥ 0). */
export const beatEnvelope = (drive: number) => {
	const a = idealPeak(drive);
	return { ideal: (u: number) => a * Math.abs(Math.cos(Math.PI * u)), real: (u: number) => fundamental(a * Math.abs(Math.cos(Math.PI * u))) };
};
