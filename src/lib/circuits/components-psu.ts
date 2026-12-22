/**
 * A linear 13.8 V power supply, simulated step by step: mains → 230 V : 18 V transformer → rectifier →
 * reservoir capacitor → regulator → radio. Ideal transformer, 0.7 V per conducting diode, the radio as a
 * constant-current load, and a regulator that needs 2 V of headroom.
 */

export type Rectifier = 'half' | 'bridge';

export interface PsuSettings {
	/** mains rms voltage, V */
	mains: number;
	rect: Rectifier;
	/** reservoir capacitor, farads (0 = none) */
	cap: number;
	/** regulator fitted */
	reg: boolean;
	/** current the radio draws, A */
	load: number;
}

export const PSU = {
	/** transformer secondary at 230 V mains, V rms */
	secondary: 18,
	mainsNominal: 230,
	/** mains frequency, Hz */
	f: 50,
	diode: 0.7,
	target: 13.8,
	/** the regulator needs its input this far above its output, V */
	headroom: 2
};

/** Peak of the transformer output for a given mains voltage. */
export const secondaryPeak = (mains: number) => PSU.secondary * Math.SQRT2 * (mains / PSU.mainsNominal);

/** What the diodes pass at time t (s), before any smoothing. */
export function rectified(rect: Rectifier, mains: number, t: number): number {
	const v = secondaryPeak(mains) * Math.sin(2 * Math.PI * PSU.f * t);
	return rect === 'half' ? Math.max(v - PSU.diode, 0) : Math.max(Math.abs(v) - 2 * PSU.diode, 0);
}

export interface PsuTrace {
	/** time, ms, from 0 to `ms` */
	t: number[];
	/** TP1: transformer output (AC) */
	ac: number[];
	/** the rectifier's bumps on their own (what it would give with no capacitor) */
	bumps: number[];
	/** TP2: after the rectifier and reservoir capacitor */
	dc: number[];
	/** TP3: what the radio gets */
	out: number[];
}

export interface PsuStats {
	avg: number;
	/** peak-to-peak wobble, V */
	ripple: number;
	min: number;
	max: number;
}

export const stats = (xs: number[]): PsuStats => {
	const min = Math.min(...xs);
	const max = Math.max(...xs);
	return { avg: xs.reduce((a, b) => a + b, 0) / xs.length, ripple: max - min, min, max };
};

/** Run the supply for three warm-up cycles, then record `ms` milliseconds in steps of `dtMs`. */
export function simulatePsu(s: PsuSettings, ms = 40, dtMs = 0.05): PsuTrace {
	const dt = dtMs / 1000;
	const warm = 3 / PSU.f;
	const steps = Math.round(ms / dtMs);
	const out: PsuTrace = { t: [], ac: [], bumps: [], dc: [], out: [] };
	let vc = 0;
	const total = Math.round(warm / dt) + steps;
	for (let k = 0; k <= total; k++) {
		const t = k * dt;
		const bump = rectified(s.rect, s.mains, t);
		// a reservoir capacitor tops up to each peak, then the load drains it steadily (I = C dV/dt)
		vc = s.cap > 0 ? Math.max(bump, vc - (s.load * dt) / s.cap) : bump;
		const reg = s.reg ? Math.max(0, Math.min(PSU.target, vc - PSU.headroom)) : vc;
		const rec = k - (total - steps);
		if (rec < 0) continue;
		out.t.push(rec * dtMs);
		out.ac.push(secondaryPeak(s.mains) * Math.sin(2 * Math.PI * PSU.f * t));
		out.bumps.push(bump);
		out.dc.push(vc);
		out.out.push(reg);
	}
	return out;
}

/** Heat in a linear regulator: the volts it drops, times the current, W. */
export function regulatorHeat(trace: PsuTrace, s: PsuSettings): number {
	if (!s.reg) return 0;
	return Math.max(0, stats(trace.dc).avg - stats(trace.out).avg) * s.load;
}

/** How often the ripple repeats, Hz: once per cycle for half-wave, twice for a bridge. */
export const rippleRate = (rect: Rectifier) => (rect === 'half' ? PSU.f : 2 * PSU.f);
