/**
 * Transmission-line maths for the feedlines module (lesson widgets and question bank):
 * cable data, reflection and SWR, standing-wave envelopes, loss with and without SWR, the "bounce ledger"
 * (where a burst of energy ends up), cable Z0 from its dimensions, a tiny complex-number kit,
 * the lossless line transform and a T-network ATU with an automatic tuner.
 *
 * Simplified on purpose: lines are lossless for impedance and SWR maths, and loss is added from the
 * cable's matched loss in dB. That is how the exam (and an amateur's loss calculator) treats it.
 */

/** The impedance every amateur transceiver is built for, ohms. */
export const Z0 = 50;

/** Free-space wavelength in metres; f in MHz. */
export const wavelength = (fMHz: number) => 300 / fMHz;

// ── cables ─────────────────────────────────────────────────────────────

export type CableId = 'ideal' | 'rg58' | 'rg213' | 'window';
export type HfBand = 14 | 28;

export interface Cable {
	id: CableId;
	name: string;
	/** characteristic impedance, Ω */
	z0: number;
	/** velocity factor */
	k: number;
	/** matched loss in dB per 100 m at 14 and 28 MHz */
	loss: Record<HfBand, number>;
}

/**
 * Loss figures: RG-58 and RG-213 at 14 and 28 MHz, and window line at 28 MHz, are the usual published values.
 * Window line at 14 MHz (0.3 dB) is an estimate at the low end of the dry-line range.
 */
export const CABLES: Record<CableId, Cable> = {
	ideal: { id: 'ideal', name: 'Ideal line (no loss)', z0: 50, k: 0.66, loss: { 14: 0, 28: 0 } },
	rg58: { id: 'rg58', name: 'RG-58 coax', z0: 50, k: 0.66, loss: { 14: 4.5, 28: 7 } },
	rg213: { id: 'rg213', name: 'RG-213 coax', z0: 50, k: 0.66, loss: { 14: 2.4, 28: 3.5 } },
	window: { id: 'window', name: '450 Ω window line', z0: 450, k: 0.9, loss: { 14: 0.3, 28: 0.5 } }
};

/** Loss of a piece of line, dB. */
export const lineLossDb = (per100m: number, lengthM: number) => (per100m * lengthM) / 100;

/** Fraction of the power that survives a loss of `db` decibels. */
export const keptFraction = (db: number) => 10 ** (-db / 10);

// ── reflection and SWR ─────────────────────────────────────────────────

/** Reflection coefficient of a purely resistive load, from −1 (short) to +1 (open). */
export function gammaOf(R: number, z0 = Z0): number {
	if (!Number.isFinite(R)) return 1;
	return (R - z0) / (R + z0);
}

/** SWR from a reflection coefficient (its size only). Infinity for total reflection. */
export function swrOfGamma(g: number): number {
	const a = Math.abs(g);
	return a >= 1 - 1e-12 ? Infinity : (1 + a) / (1 - a);
}

/** Size of the reflection coefficient for a given SWR. */
export const gammaOfSwr = (swr: number) => (Number.isFinite(swr) ? (swr - 1) / (swr + 1) : 1);

/** SWR of a purely resistive load: the bigger of R and Z0 divided by the smaller. */
export const swrResistive = (R: number, z0 = Z0) => (R >= z0 ? R / z0 : z0 / R);

/** Share of the forward power that a load with this SWR reflects (0…1). */
export const reflectedShare = (swr: number) => gammaOfSwr(swr) ** 2;

/**
 * Standing-wave envelope: the biggest voltage reached at a spot `d` wavelengths from the load, for a forward wave
 * of `vf` volts and a load with reflection coefficient `g`.
 */
export const vEnvelope = (g: number, d: number, vf = 1) => vf * Math.sqrt(Math.max(0, 1 + g * g + 2 * g * Math.cos(4 * Math.PI * d)));

/** Same for the current, in units of vf ÷ Z0 (multiply by vf/Z0 for amperes). Its peaks sit where the voltage dips. */
export const iEnvelope = (g: number, d: number, vf = 1) => vf * Math.sqrt(Math.max(0, 1 + g * g - 2 * g * Math.cos(4 * Math.PI * d)));

/**
 * Instantaneous voltages at a spot `d` wavelengths from the load at phase `wt` (radians):
 * the forward wave travelling towards the load, the reflected wave travelling back, and their sum.
 */
export function travelling(g: number, d: number, wt: number, vf = 1) {
	const fwd = vf * Math.cos(wt + 2 * Math.PI * d);
	const ref = g * vf * Math.cos(wt - 2 * Math.PI * d);
	return { fwd, ref, total: fwd + ref };
}

// ── loss with a mismatch ───────────────────────────────────────────────

/**
 * Total loss in a feeder with matched loss `matchedDb` when the load at its far end has the given SWR.
 * The usual closed form: 10·log10[(A² − Γ²) ÷ (A·(1 − Γ²))], A = 10^(matched dB / 10).
 * It is also exactly what the bounce ledger adds up to.
 */
export function totalLossDb(matchedDb: number, swr: number): number {
	const g2 = gammaOfSwr(swr) ** 2;
	if (g2 >= 1) return Infinity;
	const A = 10 ** (matchedDb / 10);
	return 10 * Math.log10((A * A - g2) / (A * (1 - g2)));
}

/** The SWR a meter at the transmitter end sees: the reflected wave has lost power twice (there and back). */
export function swrAtInput(matchedDb: number, swr: number): number {
	return swrOfGamma(gammaOfSwr(swr) * 10 ** (-matchedDb / 10));
}

/**
 * Steady readings with the transmitter sending `P` watts, in the simple re-reflection picture
 * (everything that comes back is sent up the line again): forward, reflected and net power at the
 * transmitter end, and what the antenna gets.
 */
export function meterReadings(P: number, matchedDb: number, swr: number) {
	const a = keptFraction(matchedDb);
	const g2 = gammaOfSwr(swr) ** 2;
	const fwd = P / (1 - g2 * a * a);
	return { fwd, ref: fwd - P, net: P, antenna: (P * a * (1 - g2)) / (1 - g2 * a * a) };
}

// ── the bounce ledger ──────────────────────────────────────────────────

export interface Ledger {
	/** energy that has reached the antenna and been taken by it (radiated) */
	antenna: number;
	/** energy turned into heat in the feeder */
	heat: number;
	/** energy still travelling on the line */
	bouncing: number;
	/** where the travelling energy is now */
	at: 'tx' | 'antenna';
	/** trips along the feeder so far */
	trips: number;
}

/** A burst of `P` units of energy, just leaving the transmitter. */
export const ledgerStart = (P = 100): Ledger => ({ antenna: 0, heat: 0, bouncing: P, at: 'tx', trips: 0 });

/** One trip along the feeder: up to the antenna (which takes its share and reflects the rest) or back down. */
export function ledgerTrip(l: Ledger, matchedDb: number, swr: number): Ledger {
	if (l.bouncing <= 0) return l;
	const a = keptFraction(matchedDb);
	const arriving = l.bouncing * a;
	const heat = l.heat + l.bouncing - arriving;
	if (l.at === 'tx') {
		const g2 = reflectedShare(swr);
		return { antenna: l.antenna + arriving * (1 - g2), heat, bouncing: arriving * g2, at: 'antenna', trips: l.trips + 1 };
	}
	// back at the transmitter end, everything is sent up the line again
	return { antenna: l.antenna, heat, bouncing: arriving, at: 'tx', trips: l.trips + 1 };
}

/** Where the burst ends up once the bouncing has died away (the sum of all the trips). */
export function ledgerEnd(P: number, matchedDb: number, swr: number): Ledger {
	const a = keptFraction(matchedDb);
	const g2 = reflectedShare(swr);
	const antenna = (P * a * (1 - g2)) / (1 - g2 * a * a);
	return { antenna, heat: P - antenna, bouncing: 0, at: 'antenna', trips: Infinity };
}

// ── characteristic impedance from the dimensions ───────────────────────

export interface Dielectric {
	id: string;
	name: string;
	/** relative permittivity (dielectric constant) */
	er: number;
}

export const COAX_DIELECTRICS: Dielectric[] = [
	{ id: 'pe', name: 'solid polyethylene', er: 2.25 },
	{ id: 'foam', name: 'foam polyethylene', er: 1.5 },
	{ id: 'ptfe', name: 'PTFE (Teflon)', er: 2.1 },
	{ id: 'air', name: 'air (with a few spacers)', er: 1.0 }
];

/**
 * Twin lines: an effective dielectric constant for the mix of air and plastic around the wires
 * (model values, chosen to give velocity factors across the usual 0.85–0.95), and how much a wet surface adds.
 */
export const TWIN_STYLES: (Dielectric & { rain: number })[] = [
	{ id: 'open', name: 'open wire with spacers', er: 1.1, rain: 0.05 },
	{ id: 'window', name: 'window ribbon', er: 1.25, rain: 0.2 },
	{ id: 'ribbon', name: 'solid ribbon', er: 1.4, rain: 0.5 }
];

/** Coax: centre conductor diameter d, inside diameter of the shield D (same units). */
export const coaxZ0 = (d: number, D: number, er: number) => (60 / Math.sqrt(er)) * Math.log(D / d);

/** Twin line: wire diameter d, centre-to-centre spacing s (same units). */
export const twinZ0 = (d: number, s: number, er: number) => (120 / Math.sqrt(er)) * Math.acosh(s / d);

// ── a tiny complex-number kit ──────────────────────────────────────────

export interface Cx {
	re: number;
	im: number;
}
export const cx = (re: number, im = 0): Cx => ({ re, im });
export const cadd = (a: Cx, b: Cx): Cx => cx(a.re + b.re, a.im + b.im);
export const csub = (a: Cx, b: Cx): Cx => cx(a.re - b.re, a.im - b.im);
export const cmul = (a: Cx, b: Cx): Cx => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
export function cdiv(a: Cx, b: Cx): Cx {
	const d = b.re * b.re + b.im * b.im;
	return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
}
export const cabs = (a: Cx) => Math.hypot(a.re, a.im);

/** Size of the reflection coefficient of a complex load on a line of impedance z0. */
export const gammaZ = (z: Cx, z0 = Z0) => cabs(cdiv(csub(z, cx(z0)), cadd(z, cx(z0))));
export const swrZ = (z: Cx, z0 = Z0) => swrOfGamma(gammaZ(z, z0));

/** Impedance seen at the input of a lossless line of physical length `lengthM` ending in `zl`. */
export function lineInput(zl: Cx, lengthM: number, fMHz: number, k: number, z0 = Z0): Cx {
	const t = Math.tan(((2 * Math.PI) / (wavelength(fMHz) * k)) * lengthM);
	return cmul(cx(z0), cdiv(cadd(zl, cx(0, z0 * t)), cadd(cx(z0), cmul(cx(0, t), zl))));
}

// ── the T-network ATU ──────────────────────────────────────────────────

/** Knob positions 0…100; each maps logarithmically onto its part's range. */
export interface Knobs {
	c1: number;
	l: number;
	c2: number;
}
export const C_RANGE: [number, number] = [20, 500]; // pF
export const L_RANGE: [number, number] = [0.3, 30]; // µH
const logMap = (k: number, [a, b]: [number, number]) => a * (b / a) ** (k / 100);
export const knobPf = (k: number) => logMap(k, C_RANGE);
export const knobUh = (k: number) => logMap(k, L_RANGE);

/**
 * Impedance the transmitter side sees, looking into a high-pass T: capacitor C1 in series (transmitter side),
 * coil L from the middle to ground, capacitor C2 in series (antenna side), then the load.
 */
export function tNetworkInput(zLoad: Cx, fMHz: number, k: Knobs): Cx {
	const w = 2 * Math.PI * fMHz * 1e6;
	const zc1 = cx(0, -1 / (w * knobPf(k.c1) * 1e-12));
	const zc2 = cx(0, -1 / (w * knobPf(k.c2) * 1e-12));
	const zl = cx(0, w * knobUh(k.l) * 1e-6);
	const branch = cadd(zc2, zLoad);
	return cadd(zc1, cdiv(cmul(zl, branch), cadd(zl, branch)));
}

export const tNetworkSwr = (zLoad: Cx, fMHz: number, k: Knobs) => swrZ(tNetworkInput(zLoad, fMHz, k));

/**
 * What an automatic tuner does: try each knob over its whole range, keep the best, move to the next knob,
 * and repeat a few rounds. Returns every intermediate setting (for animating the relay clicks).
 */
export function autoTune(zLoad: Cx, fMHz: number, start: Knobs, rounds = 4): { knobs: Knobs; swr: number; steps: Knobs[] } {
	let k = { ...start };
	const steps: Knobs[] = [];
	const keys: (keyof Knobs)[] = ['c1', 'l', 'c2'];
	for (let r = 0; r < rounds; r++) {
		for (const key of keys) {
			let best = { swr: Infinity, v: k[key] };
			for (let v = 0; v <= 100; v++) {
				const s = tNetworkSwr(zLoad, fMHz, { ...k, [key]: v });
				if (s < best.swr - 1e-9) best = { swr: s, v };
			}
			k = { ...k, [key]: best.v };
			steps.push({ ...k });
		}
	}
	return { knobs: k, swr: tNetworkSwr(zLoad, fMHz, k), steps };
}

// ── common-mode current (illustrative model for the "shack doctor") ──

export type CmBand = 80 | 20 | 10;
export type FeedFix = 'none' | 'current' | 'voltage1' | 'voltage4' | 'ugly';

/** mA reaching the shack with coax fed straight into a dipole (direct path), per band */
const CM_DIRECT: Record<CmBand, number> = { 80: 150, 20: 200, 10: 240 };
/** mA picked up along the run when the feeder runs alongside one leg instead of leaving at right angles */
const CM_PICKUP: Record<CmBand, number> = { 80: 40, 20: 60, 10: 70 };
/** what each device at the feed point lets through of the direct path */
const FIX_FACTOR: Record<FeedFix, Record<CmBand, number>> = {
	none: { 80: 1, 20: 1, 10: 1 },
	current: { 80: 0.05, 20: 0.05, 10: 0.05 },
	voltage1: { 80: 0.85, 20: 0.85, 10: 0.85 },
	voltage4: { 80: 0.85, 20: 0.85, 10: 0.85 },
	// a coil of coax made for 20 m: an air-cored choke only works well over a narrow range. Lower down (80 m) its
	// reactance is too small; higher up (10 m) the capacitance between the turns lets the RF jump across the coil.
	// ShackDoctor explains both in a note when the ugly balun is picked on those bands.
	ugly: { 80: 0.6, 20: 0.08, 10: 0.35 }
};
export const BEAD_FACTOR = 0.82;
export const EARTH_FACTOR = 0.6;

export interface CmSetup {
	fix: FeedFix;
	beads: number;
	earth: boolean;
	alongside: boolean;
}

/** Common-mode current reaching the shack, mA. Beads sit at the feed point, so like the balun they act on the direct path only. */
export function cmCurrent(band: CmBand, s: CmSetup): number {
	const direct = CM_DIRECT[band] * FIX_FACTOR[s.fix][band] * BEAD_FACTOR ** s.beads;
	const pickup = s.alongside ? CM_PICKUP[band] : 0;
	return (direct + pickup) * (s.earth ? EARTH_FACTOR : 1);
}

/**
 * The ATU game's station: a multiband wire antenna fed with RG-58. Feed-point impedances are illustrative
 * (chosen so the coax SWR is around 4–5 and the T can be tuned by hand); the widget never shows them.
 * Retuned during the build from the first design (30 m of coax, 180+j90 Ω and 30−j60 Ω) to these values,
 * which keep both bands tunable with the knob ranges above.
 */
export const TUNER_COAX_M = 20;
export const TUNER_BANDS: { id: string; f: number; z: Cx; lossPer100: number }[] = [
	{ id: '14', f: 14.2, z: cx(200, 60), lossPer100: CABLES.rg58.loss[14] },
	{ id: '28', f: 28.5, z: cx(70, -100), lossPer100: CABLES.rg58.loss[28] }
];
