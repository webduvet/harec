/**
 * Small, honest device models for the components module's widgets: a silicon diode on a test bench, an NPN
 * transistor switching a lamp, the four-diode bridge, and an ideal transformer. Plain numbers in SI units.
 */

// ── diode ────────────────────────────────────────────────────────────────────

/**
 * A small silicon rectifier diode (Shockley equation) behind a 100 Ω current-limiting resistor, tuned to the
 * lesson's numbers: 1 mA at about 0.60 V and 40 mA at about 0.70 V.
 */
export const DIODE = {
	/** saturation current, A */
	is: 8e-14,
	/** ideality × thermal voltage, V (an ideal junction at room temperature) */
	nVt: 0.02585,
	/** peak inverse voltage, V */
	piv: 50,
	/** series resistor, Ω */
	r: 100,
	/** reverse leakage: a floor plus a little more per volt, A and A/V */
	leak0: 20e-9,
	leakPerV: 1e-9,
	/** a destroyed (shorted) junction, Ω */
	rBlown: 1
};

/** Forward current through the junction for a voltage across it. */
export const diodeCurrent = (vd: number) => DIODE.is * (Math.exp(vd / DIODE.nVt) - 1);

/** Voltage across the junction for a forward current. */
export const diodeVoltage = (i: number) => DIODE.nVt * Math.log(i / DIODE.is + 1);

/** Solve supply = vd + i × r for the diode voltage, by bisection. */
export function diodeOperatingPoint(supply: number, r = DIODE.r): { vd: number; i: number } {
	if (supply <= 0) return { vd: 0, i: 0 };
	let lo = 0;
	let hi = supply;
	for (let k = 0; k < 80; k++) {
		const mid = (lo + hi) / 2;
		if (diodeCurrent(mid) * r + mid > supply) hi = mid;
		else lo = mid;
	}
	const vd = (lo + hi) / 2;
	return { vd, i: (supply - vd) / r };
}

export type BenchDir = 'forward' | 'reverse';

export interface DiodeReading {
	/** current in the loop, A; positive means it flows the way the supply pushes */
	i: number;
	/** voltage across the diode, V (always the size, whichever way round) */
	vd: number;
	/** voltage across the resistor, V */
	vr: number;
	/** the diode is conducting properly (forward and more than 0.1 mA) or has failed short */
	flowing: boolean;
	blown: boolean;
}

/** One reading of the diode bench. `blown` is sticky: pass true once the PIV has been exceeded. */
export function diodeBench(dir: BenchDir, supply: number, blown: boolean): DiodeReading {
	const nowBlown = blown || (dir === 'reverse' && supply > DIODE.piv);
	if (nowBlown) {
		const i = supply / (DIODE.r + DIODE.rBlown);
		return { i, vd: i * DIODE.rBlown, vr: i * DIODE.r, flowing: i > 1e-4, blown: true };
	}
	if (dir === 'forward') {
		const { vd, i } = diodeOperatingPoint(supply);
		return { i, vd, vr: supply - vd, flowing: i > 1e-4, blown: false };
	}
	const i = supply > 0 ? DIODE.leak0 + DIODE.leakPerV * supply : 0;
	return { i, vd: supply - i * DIODE.r, vr: i * DIODE.r, flowing: false, blown: false };
}

// ── NPN transistor switching a lamp ──────────────────────────────────────────

export const BJT = {
	/** base resistor, Ω */
	rb: 2200,
	/** collector supply, V */
	vcc: 12,
	/** lamp resistance, Ω (a 12 V, 0.1 A lamp) */
	rl: 120,
	/** collector–emitter voltage when fully on, V */
	vceSat: 0.2,
	/** base–emitter junction: 7 µA at 0.60 V, ideal slope */
	nVt: 0.026,
	isb: 7e-6 / Math.exp(0.6 / 0.026)
};

/** The largest collector current the lamp circuit allows (switched fully on). */
export const IC_MAX = (BJT.vcc - BJT.vceSat) / BJT.rl;

export interface BjtReading {
	vbe: number;
	ib: number;
	ic: number;
	ie: number;
	/** β × I_B would exceed what the lamp allows: the transistor is fully on */
	saturated: boolean;
}

/** Base supply → base resistor → base–emitter junction; I_C = β × I_B up to the lamp's limit. */
export function bjtSolve(vbb: number, beta: number): BjtReading {
	let vbe = 0;
	let ib = 0;
	if (vbb > 0) {
		const ibOf = (v: number) => BJT.isb * (Math.exp(v / BJT.nVt) - 1);
		let lo = 0;
		let hi = vbb;
		for (let k = 0; k < 80; k++) {
			const mid = (lo + hi) / 2;
			if (ibOf(mid) * BJT.rb + mid > vbb) hi = mid;
			else lo = mid;
		}
		vbe = (lo + hi) / 2;
		ib = (vbb - vbe) / BJT.rb;
	}
	const ic = Math.min(beta * ib, IC_MAX);
	return { vbe, ib, ic, ie: ic + ib, saturated: beta * ib >= IC_MAX };
}

// ── the four-diode bridge ────────────────────────────────────────────────────

/** Corners of the diamond: the transformer feeds L and R; the load hangs between T (+) and B (−). */
export type Corner = 'L' | 'T' | 'R' | 'B';
export type DiodeId = 'D1' | 'D2' | 'D3' | 'D4';
/** Which two corners each diode sits between. */
export const BRIDGE_SLOTS: Record<DiodeId, [Corner, Corner]> = { D1: ['L', 'T'], D2: ['R', 'T'], D3: ['B', 'L'], D4: ['B', 'R'] };
export const DIODE_IDS: DiodeId[] = ['D1', 'D2', 'D3', 'D4'];
/** For each diode, the corner its arrow points to (the way conventional current may pass). */
export type Bridge = Record<DiodeId, Corner>;

/** Every diode points into an AC corner: nothing can conduct, nothing shorts. */
export const BRIDGE_START: Bridge = { D1: 'L', D2: 'R', D3: 'L', D4: 'R' };
/** The textbook bridge: both top diodes point to +, both bottom ones point away from −. */
export const BRIDGE_GOOD: Bridge = { D1: 'T', D2: 'T', D3: 'L', D4: 'R' };

export const otherEnd = (id: DiodeId, to: Corner): Corner => (BRIDGE_SLOTS[id][0] === to ? BRIDGE_SLOTS[id][1] : BRIDGE_SLOTS[id][0]);

export interface HalfResult {
	/** two diodes connect the winding straight across itself */
	short: boolean;
	/** which way current goes through the load: top to bottom (+ at top), bottom to top, or not at all */
	load: 'TB' | 'BT' | null;
	/** the diodes carrying current in this half */
	on: DiodeId[];
}

/**
 * One half-cycle: in half 1 the winding drives L positive (current leaves at L, returns at R); in half 2 the
 * other way round.
 */
export function bridgeHalf(b: Bridge, half: 1 | 2): HalfResult {
	const src: Corner = half === 1 ? 'L' : 'R';
	const sink: Corner = half === 1 ? 'R' : 'L';
	const edges = DIODE_IDS.map((id) => ({ id, from: otherEnd(id, b[id]), to: b[id] }));
	/** a diode-only path from a to c, as a list of diodes (corners are few, so a simple search is fine) */
	const path = (a: Corner, c: Corner, seen: Corner[] = []): DiodeId[] | null => {
		if (a === c) return [];
		for (const e of edges) {
			if (e.from !== a || seen.includes(e.to)) continue;
			const rest = path(e.to, c, [...seen, a]);
			if (rest) return [e.id, ...rest];
		}
		return null;
	};
	const direct = path(src, sink);
	if (direct) return { short: true, load: null, on: direct };
	const viaT = path(src, 'T');
	const fromB = path('B', sink);
	if (viaT && fromB) return { short: false, load: 'TB', on: [...viaT, ...fromB] };
	const viaB = path(src, 'B');
	const fromT = path('T', sink);
	if (viaB && fromT) return { short: false, load: 'BT', on: [...viaB, ...fromT] };
	return { short: false, load: null, on: [] };
}

export type BridgeVerdict = 'short' | 'nothing' | 'half' | 'full' | 'full-reversed' | 'mixed';

/**
 * Sum up both halves: what does the load get? A general answer for any diode network; with four diodes in the
 * diamond only 'short', 'nothing', 'full' and 'full-reversed' actually occur (the tests try all 16).
 */
export function bridgeVerdict(b: Bridge): BridgeVerdict {
	const h1 = bridgeHalf(b, 1);
	const h2 = bridgeHalf(b, 2);
	if (h1.short || h2.short) return 'short';
	if (!h1.load && !h2.load) return 'nothing';
	if (h1.load && h2.load) return h1.load !== h2.load ? 'mixed' : h1.load === 'TB' ? 'full' : 'full-reversed';
	return 'half';
}

// ── ideal transformer ────────────────────────────────────────────────────────

export interface XfmrReading {
	vs: number;
	is: number;
	ip: number;
	/** the load as seen from the primary side */
	zp: number;
	/** secondary turns per primary turn */
	ratio: number;
	kind: 'step-down' | 'step-up' | 'isolation';
}

/** An ideal transformer feeding a load: V follows the turns, I the inverse, Z the square. DC gives nothing. */
export function transformer(vp: number, np: number, ns: number, zLoad: number, ac = true): XfmrReading {
	const ratio = ns / np;
	const kind = ns === np ? 'isolation' : ns < np ? 'step-down' : 'step-up';
	const zp = zLoad / (ratio * ratio);
	if (!ac) return { vs: 0, is: 0, ip: 0, zp, ratio, kind };
	const vs = vp * ratio;
	const is = vs / zLoad;
	return { vs, is, ip: is * ratio, zp, ratio, kind };
}
