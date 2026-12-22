/**
 * Receiver maths for the `receivers` module: mixing, images, S units, detectors, and the small level models the
 * widgets run on (noise floor, strong-signal overload). Frequencies are plain numbers; each function says its unit.
 */

export type Side = 'above' | 'below';

/** What a mixer makes from two inputs: the difference (|a − b|) and the sum. Any one unit. */
export function mixerOutputs(a: number, b: number): { diff: number; sum: number } {
	return { diff: Math.abs(a - b), sum: a + b };
}

/** The IF a mixer gives for a signal and an oscillator: f_IF = |f_LO − f_sig|. */
export const ifOf = (lo: number, sig: number) => Math.abs(lo - sig);

/** The oscillator setting that puts `sig` on the IF, with the LO above or below the signal. */
export const loFor = (sig: number, ifreq: number, side: Side) => (side === 'above' ? sig + ifreq : sig - ifreq);

/** The image: the other input that also lands on the IF, 2 × IF from the wanted signal on the LO's side. */
export const imageOf = (sig: number, ifreq: number, side: Side) => (side === 'above' ? sig + 2 * ifreq : sig - 2 * ifreq);

/** Pitch of the note from a product detector: |f_BFO − f_IF| (same unit in, same out). */
export const beatNote = (bfo: number, ifreq: number) => Math.abs(bfo - ifreq);

/** Third-order intermodulation products of two signals: 2f₁ − f₂ and 2f₂ − f₁ (lower first). */
export function im3(f1: number, f2: number): [number, number] {
	const a = 2 * f1 - f2;
	const b = 2 * f2 - f1;
	return a < b ? [a, b] : [b, a];
}

/** Round away float noise from sums like 7.575 − 7.12: keep `dp` decimals. */
export const tidy = (x: number, dp = 6) => Number(x.toFixed(dp));

// ── S meter ─────────────────────────────────────────────────────────────

/** The amateur standard for S9 (rms volts at a 50 Ω input): 50 µV on HF, 5 µV on VHF. */
export const S9_UV = { hf: 50, vhf: 5 } as const;
export type MeterBand = keyof typeof S9_UV;
/** dB per S unit */
export const S_UNIT_DB = 6;

/** Signal level in dB relative to S9 on that band (voltage ratio: 20·log). */
export const dbOverS9 = (uV: number, band: MeterBand) => 20 * Math.log10(uV / S9_UV[band]);

/** Voltage (µV) for a level in dB relative to S9. */
export const uvAtDb = (db: number, band: MeterBand) => S9_UV[band] * 10 ** (db / 20);

/** What the meter says: S units (0–9, rounded to the nearest) and dB over S9 (rounded to whole dB) above it. */
export function sReading(dbRelS9: number): { s: number; over: number; label: string } {
	if (dbRelS9 > 0.5) {
		const over = Math.round(dbRelS9);
		return { s: 9, over, label: `S9 +${over} dB` };
	}
	const s = Math.max(0, Math.min(9, Math.round(9 + dbRelS9 / S_UNIT_DB)));
	return { s, over: 0, label: `S${s}` };
}

/** Power (picowatts) that an rms voltage in µV delivers into the receiver's 50 Ω input: P = V² / R. */
export const picowatts = (uV: number, ohms = 50) => (uV * uV) / ohms;

// ── front-end (pre-mixer) band-pass filter ──────────────────────────────

/**
 * Response in dB (≤ 0) of a simple band-pass filter built from `stages` identical tuned circuits, centre f0 and
 * loaded Q. Each stage passes 1 / (1 + x²) of the power, x = Q (f/f0 − f0/f).
 */
export function bandPassDb(f: number, f0: number, q: number, stages = 2) {
	const x = q * (f / f0 - f0 / f);
	return x === 0 ? 0 : -10 * stages * Math.log10(1 + x * x);
}

/** The 20 m front-end filter used in the image widget: centre 14.175 MHz, Q 15, two stages. */
export const frontEnd20m = (fMHz: number) => bandPassDb(fMHz, 14.175, 15, 2);

// ── detectors ────────────────────────────────────────────────────────────

export type Mode = 'am' | 'cw' | 'ssb' | 'fm';
export type Detector = 'diode' | 'product' | 'fm';
export type Sound = 'clean' | 'whistle' | 'note' | 'silent' | 'thump' | 'garble' | 'hiss' | 'shifted' | 'nothing' | 'none';

export interface Detected {
	/** what comes out, for drawing and for sound */
	sound: Sound;
	/** true when this is the right way to receive the mode */
	ok: boolean;
	/** short verdict for the student */
	text: string;
	/** pitch of the note or whistle (Hz), or the shift of an SSB voice (Hz, + = higher) */
	pitch?: number;
}

/**
 * What each detector makes of each kind of IF signal. `offset` is the product detector's oscillator minus the IF
 * (Hz). For SSB the IF's carrier position is the IF itself, with the voice above it, so the voice comes out shifted
 * by −offset.
 */
export function detect(mode: Mode, det: Detector | null, offset = 0): Detected {
	if (!det) return { sound: 'none', ok: false, text: 'Choose a detector.' };
	const off = Math.abs(offset);
	if (mode === 'am') {
		if (det === 'diode') return { sound: 'clean', ok: true, text: 'Clean audio: the diode and capacitor follow the envelope, which is the sound.' };
		if (det === 'product')
			return off === 0
				? {
						sound: 'clean',
						ok: false,
						text: 'Clean, but only while the oscillator sits exactly on the carrier (zero beat): the slightest drift gives a whistle. The simple, drift-proof answer for AM is the diode.'
					}
				: { sound: 'whistle', ok: false, pitch: off, text: `A ${off} Hz ${off < 200 ? 'hum' : 'whistle'} over the voice: the carrier beats with an oscillator ${off} Hz away.` };
		return { sound: 'nothing', ok: false, text: 'Almost nothing: the limiter flattens the amplitude changes, and in AM those changes are the sound.' };
	}
	if (mode === 'cw') {
		if (det === 'diode') return { sound: 'thump', ok: false, text: 'Dull thumps and clicks, no note: the diode only shows that the carrier switches on and off.' };
		if (det === 'fm') return { sound: 'nothing', ok: false, text: 'Silence and clicks: the carrier’s frequency never changes, so an FM detector has nothing to say.' };
		if (off === 0) return { sound: 'silent', ok: false, pitch: 0, text: 'Zero beat: the oscillator sits right on the carrier, so the difference is 0 Hz. Silence.' };
		const text =
			off < 400
				? `A very low ${off} Hz note while the key is down: hard to hear. Move the oscillator further from the IF.`
				: off > 1000
					? `A shrill ${off} Hz note while the key is down. Tiring to listen to: bring the oscillator closer.`
					: `A ${off} Hz note while the key is down, silence while it is up. ${off < 600 ? 'Readable, but a little low: aim for 600 to 800 Hz.' : off > 800 ? 'Readable, but a little high: aim for 600 to 800 Hz.' : 'A comfortable pitch.'}`;
		return { sound: 'note', ok: off >= 600 && off <= 800, pitch: off, text };
	}
	if (mode === 'ssb') {
		if (det === 'diode') return { sound: 'garble', ok: false, text: 'Garbled mumbling: an SSB signal has no carrier, so its outline (envelope) is not the voice.' };
		if (det === 'fm') return { sound: 'garble', ok: false, text: 'Garbled noise: SSB is not frequency modulation.' };
		if (off === 0) return { sound: 'clean', ok: true, pitch: 0, text: 'A natural voice: the oscillator has put the missing carrier back exactly where it was.' };
		if (off <= 50)
			return { sound: 'clean', ok: true, pitch: -offset, text: `A natural voice: the carrier is back within ${off} Hz of where it was, close enough that nobody would notice.` };
		const shift = -offset;
		const how = shift > 0 ? 'higher (squeaky, like a cartoon duck)' : 'lower (deep and growly)';
		const text =
			off <= 150
				? `Slightly off: every sound is shifted ${off} Hz ${shift > 0 ? 'up' : 'down'}. Understandable, but not natural.`
				: `Every sound is shifted ${off} Hz ${how}. Hard to understand.`;
		return { sound: 'shifted', ok: false, pitch: shift, text };
	}
	// FM
	if (det === 'fm') return { sound: 'clean', ok: true, text: 'Clean audio: the limiter removes any wobble in strength, and the FM detector turns frequency swings into voltage.' };
	if (det === 'diode') return { sound: 'hiss', ok: false, text: 'Only hiss: an FM signal’s strength never changes, so its envelope carries no sound.' };
	return { sound: 'garble', ok: false, text: 'A warbling mess: a product detector cannot follow the frequency swings of FM.' };
}

// ── noise floor (NoiseFloorLab) ─────────────────────────────────────────

export type NoiseBand = '80m' | '2m';
/**
 * An illustrative model, all voltages referred to the receiver input (µV, 3 kHz bandwidth). Band noise is what the
 * antenna brings: lightning, gadgets, the galaxy. Receiver noise is the hiss its own first stages add; a low-noise
 * preamplifier lowers it. Noise powers add.
 */
export const BAND_NOISE_UV: Record<NoiseBand, number> = { '80m': 1.0, '2m': 0.03 };
export const RX_NOISE_UV = { off: 0.123, on: 0.023 } as const;

export interface NoiseSetup {
	band: NoiseBand;
	/** generator voltage at the antenna socket, µV */
	signal: number;
	preamp: boolean;
	/** a 10 dB attenuator in front of the receiver */
	atten: boolean;
}

export function noiseModel({ band, signal, preamp, atten }: NoiseSetup) {
	const k = atten ? Math.sqrt(10) : 1;
	const s = signal / k;
	const nb = BAND_NOISE_UV[band] / k;
	const nr = preamp ? RX_NOISE_UV.on : RX_NOISE_UV.off;
	const total = Math.sqrt(nb * nb + nr * nr);
	return {
		/** signal and noise as the receiver sees them, µV */
		s,
		noise: total,
		snr: 20 * Math.log10(s / total),
		/** share of the noise power from the band (0–1); the rest is the receiver's own */
		bandShare: (nb * nb) / (total * total),
		/** SNR lost inside the receiver compared with a perfect, noiseless one (dB) */
		lost: 20 * Math.log10(total / nb)
	};
}

// ── strong signals (StrongSignalLab) ────────────────────────────────────

export interface StrongSetup {
	/** level of the two strong locals, dB over S9 */
	level: number;
	/** attenuator in front of the receiver, dB */
	att: number;
	/** second strong station B switched on */
	bOn: boolean;
}

/** Weak wanted station W, at S3 (S9 − 36 dB) before any attenuator. */
export const W_DB = -36;
/** Above this many dB over S9 (after the attenuator) the first amplifier is overdriven. */
export const OVERLOAD_DB = 45;
/** Band noise at the antenna (dB re S9, about S1) and the receiver's own noise. */
export const BAND_NOISE_DB = -48;
export const RX_NOISE_DB = -75;

const powerSum = (...db: number[]) => 10 * Math.log10(db.reduce((s, d) => s + 10 ** (d / 10), 0));

/**
 * A simple overload model, all levels in dB relative to S9 at the receiver input:
 * - blocking: once the strong signals pass the overload point the first amplifier's gain drops, dB for dB;
 * - intermodulation: third-order products rise 3 dB for every 1 dB of the two strong signals. They poke out of the
 *   noise (at S9 +40 dB) before the stage is driven hard enough to light the overload warning (S9 +45 dB).
 */
export function strongModel({ level, att, bOn }: StrongSetup) {
	const strong = level - att;
	const overload = strong > OVERLOAD_DB;
	const squash = Math.max(0, strong - OVERLOAD_DB);
	const wanted = W_DB - att - squash;
	const noise = powerSum(BAND_NOISE_DB - att, RX_NOISE_DB);
	const imd = bOn ? 3 * strong - 160 : -Infinity;
	const phantom = bOn && imd > noise;
	// the 2f1 − f2 product lands right on W, so it counts as interference there
	const interference = phantom ? powerSum(noise, imd) : noise;
	return {
		strong,
		overload,
		wanted,
		noise,
		imd,
		phantom,
		snr: wanted - interference,
		phantomOverWanted: phantom && imd > wanted,
		/** what an S-meter tuned to W reads: W plus any phantom sitting on the same frequency (dB re S9) */
		meter: phantom ? powerSum(wanted, imd) : wanted
	};
}
