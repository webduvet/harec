/**
 * Maths behind the Modulation & Modes widgets and questions: AM depth and sidebands, FM (Bessel lines, Carson),
 * SSB tuning, CW keying shape, and bits vs symbols. Small sizes, plain maths, no dependencies beyond dsp.ts.
 */
import { spectrum } from './dsp';

// ── AM ──────────────────────────────────────────────────────────────────

/**
 * Envelope (outline) of an AM signal at phase u ∈ [0, 1) of the audio cycle, carrier level 1.
 * A real transmitter cannot go below zero output, so by default an over-modulated envelope is cut off at 0.
 */
export function amEnvelope(m: number, u: number, clip = true): number {
	const e = 1 + m * Math.sin(2 * Math.PI * u);
	return clip ? Math.max(0, e) : e;
}

/**
 * Spectrum lines of an AM signal modulated by one tone (carrier level 1).
 * `carrier` is the line at the carrier frequency; `sidebands[k - 1]` is the height of EACH of the two lines
 * at carrier ± k × tone. Below 100 % only k = 1 exists (height m / 2); over-modulation adds k = 2, 3… (splatter).
 */
export function amLines(m: number, harmonics = 6): { carrier: number; sidebands: number[] } {
	const N = 256;
	const env = Array.from({ length: N }, (_, n) => amEnvelope(m, n / N));
	const s = spectrum(env);
	// the envelope's DC is the carrier; its k-th harmonic (amplitude h) splits into two lines of h / 2
	return { carrier: s[0], sidebands: Array.from({ length: harmonics }, (_, i) => clean(s[i + 1] / 2)) };
}

/** Share of the transmitter's power in the carrier and in all the sidebands together (fractions, sum 1). */
export function amPowerShare(m: number): { carrier: number; sidebands: number } {
	const { carrier, sidebands } = amLines(m);
	const pc = carrier * carrier;
	const ps = 2 * sidebands.reduce((s, a) => s + a * a, 0);
	return { carrier: pc / (pc + ps), sidebands: ps / (pc + ps) };
}

// ── FM ──────────────────────────────────────────────────────────────────

/** Bessel function of the first kind, J_n(x), by its power series (accurate to ~1e-9 for |x| ≤ 20). */
export function besselJ(n: number, x: number): number {
	if (n < 0) return (n % 2 ? -1 : 1) * besselJ(-n, x);
	const h = x / 2;
	let term = 1;
	for (let i = 1; i <= n; i++) term *= h / i; // (x/2)^n / n!
	let sum = term;
	for (let k = 1; k < 200; k++) {
		term *= (-h * h) / (k * (k + n));
		sum += term;
		if (Math.abs(term) < 1e-17 * Math.max(1, Math.abs(sum)) && k > h) break;
	}
	return sum;
}

export const fmIndex = (devKHz: number, fmodKHz: number) => devKHz / fmodKHz;

/** Carson's rule: bandwidth ≈ 2 × (peak deviation + highest audio frequency). Same unit in, same unit out. */
export const carson = (dev: number, fmod: number) => 2 * (dev + fmod);

export interface FmLine {
	/** line number: 0 = carrier, ±1 = first pair of sidebands… */
	k: number;
	/** offset from the carrier, in the same unit as fmod */
	offset: number;
	/** height relative to the unmodulated carrier (always ≥ 0) */
	amp: number;
}

/** The significant spectrum lines of an FM signal modulated by one tone: heights |J_k(β)|, spaced one tone apart. */
export function fmLines(dev: number, fmod: number, min = 0.01): FmLine[] {
	const beta = fmIndex(dev, fmod);
	const kMax = Math.ceil(beta + 12);
	const out: FmLine[] = [];
	for (let k = -kMax; k <= kMax; k++) {
		const amp = Math.abs(besselJ(k, beta));
		if (amp >= min) out.push({ k, offset: k * fmod, amp });
	}
	return out;
}

/** Fraction of the FM signal's power that falls within ± half the given bandwidth of the carrier. */
export function fmPowerWithin(dev: number, fmod: number, bw: number): number {
	return fmLines(dev, fmod, 0)
		.filter((l) => Math.abs(l.offset) <= bw / 2 + 1e-9)
		.reduce((s, l) => s + l.amp * l.amp, 0);
}

// ── SSB tuning ──────────────────────────────────────────────────────────

export type Sideband = 'LSB' | 'USB';

/** Where a station's audio tones land on air: USB puts them above the suppressed carrier, LSB below (Hz). */
export const ssbOnAir = (carrierHz: number, mode: Sideband, tonesHz: number[]) => tonesHz.map((t) => (mode === 'USB' ? carrierHz + t : carrierHz - t));

export interface Heard {
	/** pitch heard for each note (Hz), or null if it falls outside the receiver's passband */
	pitches: (number | null)[];
	/** true when the receiver is on the other sideband from the station: high and low notes swap */
	inverted: boolean;
	/** heard − sent (Hz) when the sideband is right and something is heard; null otherwise */
	offset: number | null;
}

/**
 * What a receiver set to `dial` (Hz) in `mode` hears from a station sending `tonesHz` on `stationMode` with its
 * (suppressed) carrier at `carrierHz`. The receiver puts a carrier back at its dial: the pitch is the distance
 * between each note and the dial, and only pitches inside the passband (default 300–2 700 Hz) get through.
 */
export function ssbHeard(
	carrierHz: number,
	stationMode: Sideband,
	tonesHz: number[],
	dial: number,
	mode: Sideband,
	passband: [number, number] = [300, 2700]
): Heard {
	const onAir = ssbOnAir(carrierHz, stationMode, tonesHz);
	const pitches = onAir.map((f) => {
		const p = mode === 'USB' ? f - dial : dial - f;
		return p >= passband[0] && p <= passband[1] ? Math.round(p) : null;
	});
	const any = pitches.some((p) => p !== null);
	const inverted = any && mode !== stationMode;
	// with the right sideband every note moves by the same amount: the tuning error
	const offset = any && !inverted ? (mode === 'USB' ? carrierHz - dial : dial - carrierHz) : null;
	return { pitches, inverted, offset: offset === null ? null : Math.round(offset) };
}

// ── CW keying ───────────────────────────────────────────────────────────
// A simplified, calibrated model (fitted to commonly quoted figures: 0.5 ms → ~1.5 kHz, 2 ms → ~400 Hz,
// 6 ms → under 150 Hz, 20 ms → ~40 Hz). A true spectrum depends on the edge shape and the keying pattern too,
// so these are for the teaching widget, not exam formulas.

/** Occupied bandwidth (Hz, measured 30 dB down) of CW keyed with smooth edges of the given rise/fall time. */
export const cwBandwidthHz = (riseMs: number) => Math.min(800 / riseMs, 1500);

/** Fastest comfortable speed (WPM) for a rise time: a dit must last at least 4 rise times. */
export const cwMaxWpm = (riseMs: number) => 300 / riseMs;

/** Strength (dB below the peak) of a CW signal at `fHz` from its centre: a rounded tent, −30 dB at ± half the bandwidth. */
export function cwSpectrumDb(fHz: number, riseMs: number): number {
	const x = (2 * Math.abs(fHz)) / cwBandwidthHz(riseMs);
	const c = 0.25;
	const g = (v: number) => Math.sqrt(v * v + c * c) - c;
	return Math.max(-80, -((30 * g(x)) / g(1)) || 0);
}

/** Length of one dit (ms) at a speed in WPM: the standard word is 50 dit-lengths long. */
export const ditMs = (wpm: number) => 1200 / wpm;

/**
 * Carrier strength (0…1) during one key-down of `onMs`, with raised-cosine edges of `riseMs` placed inside it.
 * If the edges are longer than half the key-down, the carrier never reaches full power.
 */
export function keyedEnvelope(tMs: number, onMs: number, riseMs: number): number {
	if (tMs <= 0 || tMs >= onMs) return 0;
	const edge = (t: number) => (t >= riseMs ? 1 : 0.5 - 0.5 * Math.cos((Math.PI * t) / riseMs));
	return Math.min(edge(tMs), edge(onMs - tMs));
}

// ── bits and symbols ────────────────────────────────────────────────────

/** Bits carried by one of M different symbols: k = log₂ M. */
export const bitsPerSymbol = (M: number) => Math.round(Math.log2(M));

/** Bit rate (bit/s) from the symbol rate (baud) and the number of different symbols. */
export const bitRate = (baud: number, M: number) => baud * bitsPerSymbol(M);

/** Split a bit string into symbols of k bits and read each as a number 0…M−1 (binary counting). */
export function toSymbols(bits: string, k: number): number[] {
	const out: number[] = [];
	for (let i = 0; i + k <= bits.length; i += k) out.push(parseInt(bits.slice(i, i + k), 2));
	return out;
}

const clean = (v: number) => (Math.abs(v) < 1e-9 ? 0 : v);
