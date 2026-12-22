/**
 * The MeterBench circuit (measurements module): a 12 V battery, a power switch, R1 in series, then two branches,
 * R2 (behind a removable link) and R3, back to the bottom rail.
 *
 *   battery+ ─ S ─ A ─ R1 ─ B ─┬─ link ─ D ─ R2 ─┐
 *                              └──────── R3 ─────┴─ C (bottom rail, battery−)
 *
 * A multimeter can be clipped between any two of A, B, C, D. Its own resistance is part of the circuit, so the
 * model solves the whole network every time (small nodal analysis, C = 0 V).
 */
export type Pt = 'A' | 'B' | 'C' | 'D';
export type Mode = 'off' | 'vdc' | 'vac' | 'ma' | 'ohm';

export const POINTS: Pt[] = ['A', 'B', 'C', 'D'];
export const R1 = 1000;
export const R2 = 3000;
export const R3 = 1500;
export const VBATT = 12;
/** a fitted link is a short piece of wire */
export const R_LINK = 0.001;
/** a digital meter on its volts ranges */
export const R_VOLT = 10e6;
/** a digital meter on its mA range (its shunt plus the fuse) */
export const R_AMP = 1;
/** the mA range's fuse blows above this current */
export const FUSE_A = 0.5;
/** the test current an ohmmeter pushes through what it measures */
export const I_OHM = 1e-3;
/** readings above this on Ω show "OL" */
export const OHM_MAX = 40e6;
/** 1 TΩ from every node to the rail, so a floating node still has a defined voltage */
const LEAK = 1e-12;

export interface BenchState {
	power: boolean;
	/** link fitted (true) or lifted (false) */
	link: boolean;
	mode: Mode;
	red: Pt | null;
	black: Pt | null;
	/** the mA range's fuse is intact */
	fuse: boolean;
}

export const START: BenchState = { power: true, link: true, mode: 'off', red: null, black: null, fuse: true };

export interface Solution {
	v: Record<Pt, number>;
	/** currents in amperes, positive in the direction of the arrow in the name */
	iR1: number; // A → B
	iR2: number; // D → C
	iR3: number; // B → C
	iLink: number; // B → D
	iMeter: number; // into the red probe, out of the black probe (through the meter)
	iBatt: number; // out of battery+ into A
}

type Elem = { a: Pt; b: Pt; g: number };

const meterProbes = (s: BenchState): [Pt, Pt] | null => (s.red && s.black && s.red !== s.black ? [s.red, s.black] : null);

/** Conductance the meter puts between its probes (0 = open). */
function meterG(s: BenchState): number {
	if (!meterProbes(s)) return 0;
	if (s.mode === 'vdc' || s.mode === 'vac') return 1 / R_VOLT;
	if (s.mode === 'ma') return s.fuse ? 1 / R_AMP : 0;
	return 0;
}

/** Solve the network for the bench's state. */
export function solve(s: BenchState): Solution {
	const elems: Elem[] = [
		{ a: 'A', b: 'B', g: 1 / R1 },
		{ a: 'B', b: 'C', g: 1 / R3 },
		{ a: 'D', b: 'C', g: 1 / R2 }
	];
	if (s.link) elems.push({ a: 'B', b: 'D', g: 1 / R_LINK });
	const probes = meterProbes(s);
	const gm = meterG(s);
	if (probes && gm > 0) elems.push({ a: probes[0], b: probes[1], g: gm });
	// an ohmmeter pushes I_OHM out of its red probe and takes it back through the black one (on a live circuit the
	// battery's voltages add to what it sees, which is why the reading is then meaningless)
	const inject: Partial<Record<Pt, number>> = {};
	if (probes && s.mode === 'ohm') {
		inject[probes[0]] = I_OHM;
		inject[probes[1]] = -I_OHM;
	}

	const fixed: Partial<Record<Pt, number>> = { C: 0 };
	if (s.power) fixed.A = VBATT;
	const unknown = POINTS.filter((p) => !(p in fixed));
	const idx = new Map(unknown.map((p, i) => [p, i]));
	const n = unknown.length;
	const G = Array.from({ length: n }, () => new Array(n + 1).fill(0));
	for (const p of unknown) {
		const i = idx.get(p)!;
		G[i][i] += LEAK;
		G[i][n] += inject[p] ?? 0;
	}
	for (const e of elems) {
		for (const [p, q] of [
			[e.a, e.b],
			[e.b, e.a]
		] as [Pt, Pt][]) {
			const i = idx.get(p);
			if (i === undefined) continue;
			G[i][i] += e.g;
			const j = idx.get(q);
			if (j === undefined) G[i][n] += e.g * fixed[q]!;
			else G[i][j] -= e.g;
		}
	}
	// Gaussian elimination with partial pivoting
	for (let c = 0; c < n; c++) {
		let best = c;
		for (let r = c + 1; r < n; r++) if (Math.abs(G[r][c]) > Math.abs(G[best][c])) best = r;
		[G[c], G[best]] = [G[best], G[c]];
		for (let r = 0; r < n; r++) {
			if (r === c) continue;
			const f = G[r][c] / G[c][c];
			for (let k = c; k <= n; k++) G[r][k] -= f * G[c][k];
		}
	}
	const v = { ...fixed } as Record<Pt, number>;
	for (const p of unknown) {
		const i = idx.get(p)!;
		v[p] = G[i][n] / G[i][i];
	}
	const iMeter = probes && gm > 0 ? (v[probes[0]] - v[probes[1]]) * gm : 0;
	const iR1 = (v.A - v.B) / R1;
	let iBatt = 0;
	if (s.power) {
		iBatt = iR1;
		if (probes && gm > 0) {
			if (probes[0] === 'A') iBatt += iMeter;
			if (probes[1] === 'A') iBatt -= iMeter;
		}
	}
	return {
		v,
		iR1,
		iR2: v.D / R2,
		iR3: v.B / R3,
		iLink: s.link ? (v.B - v.D) / R_LINK : 0,
		iMeter,
		iBatt
	};
}

export type ReadingKind = 'off' | 'num' | 'ol' | 'live' | 'fuse';

export interface Reading {
	kind: ReadingKind;
	/** what the display shows, e.g. "6.00" or "OL" */
	digits: string;
	/** unit shown next to the digits */
	unit: string;
	/** value in base units (V, A or Ω) when kind is 'num' */
	value: number | null;
	/** the current through the mA range is enough to blow its fuse */
	blowsFuse: boolean;
}

/** Three significant figures the way a meter display shows them: 6.00, 12.0, 150. */
export function lcd(value: number): string {
	const a = Math.abs(value);
	if (a < 0.005) return '0.00';
	const digits = a < 9.995 ? 2 : a < 99.95 ? 1 : 0;
	const t = a.toFixed(digits);
	return (value < 0 ? '−' : '') + t;
}

export function reading(s: BenchState): Reading {
	const none = { value: null, blowsFuse: false };
	if (s.mode === 'off') return { kind: 'off', digits: '', unit: '', ...none };
	const sol = solve(s);
	const probes = meterProbes(s);
	const dv = probes ? sol.v[probes[0]] - sol.v[probes[1]] : 0;
	switch (s.mode) {
		case 'vdc':
			return { kind: 'num', digits: lcd(dv), unit: 'V', value: Math.abs(dv) < 0.005 ? 0 : dv, blowsFuse: false };
		case 'vac':
			// a DC circuit: no AC voltage anywhere
			return { kind: 'num', digits: '0.00', unit: 'V~', value: 0, blowsFuse: false };
		case 'ma': {
			if (!s.fuse) return { kind: 'fuse', digits: 'FUSE', unit: '', ...none };
			const i = sol.iMeter;
			if (Math.abs(i) > FUSE_A) return { kind: 'fuse', digits: 'FUSE', unit: '', value: i, blowsFuse: true };
			return { kind: 'num', digits: lcd(i * 1000), unit: 'mA', value: Math.abs(i) < 5e-6 ? 0 : i, blowsFuse: false };
		}
		case 'ohm': {
			if (s.red && s.red === s.black) return { kind: 'num', digits: '0.00', unit: 'Ω', value: 0, blowsFuse: false };
			if (!probes) return { kind: 'ol', digits: 'OL', unit: 'Ω', ...none };
			// the meter divides the voltage it sees by its own test current. On a live circuit that voltage includes the
			// battery's, so the display shows a believable number that is simply wrong ('live'), or OL.
			const kind = s.power ? 'live' : 'num';
			const r = dv / I_OHM;
			if (r > OHM_MAX || r < 0) return { kind: 'ol', digits: 'OL', unit: 'Ω', ...none };
			if (r >= 1e6) return { kind, digits: lcd(r / 1e6), unit: 'MΩ', value: r, blowsFuse: false };
			if (r >= 999.5) return { kind, digits: lcd(r / 1000), unit: 'kΩ', value: r, blowsFuse: false };
			return { kind, digits: lcd(r), unit: 'Ω', value: r, blowsFuse: false };
		}
	}
}

const pair = (s: BenchState, a: Pt, b: Pt) => (s.red === a && s.black === b) || (s.red === b && s.black === a);

export interface Mission {
	id: string;
	text: string;
	test: (s: BenchState, r: Reading) => boolean;
}

export const MISSIONS: Mission[] = [
	{
		id: 'volts',
		text: 'Measure the voltage across R1 while the circuit is working.',
		test: (s, r) => s.mode === 'vdc' && s.power && pair(s, 'A', 'B') && r.kind === 'num' && Math.abs(Math.abs(r.value ?? 0) - 6) < 0.05
	},
	{
		id: 'amps',
		text: 'Measure the current flowing through R2 while the circuit is working.',
		test: (s, r) => s.mode === 'ma' && s.power && !s.link && pair(s, 'B', 'D') && r.kind === 'num' && Math.abs(Math.abs(r.value ?? 0) - 0.002) < 0.00005
	},
	{
		id: 'ohms',
		text: 'Measure the resistance of R2 on its own (not R2 and R3 together).',
		test: (s, r) => s.mode === 'ohm' && !s.power && !s.link && pair(s, 'D', 'C') && r.kind === 'num' && Math.abs((r.value ?? 0) - R2) < 5
	}
];

/** A short explanation of what the student just did, when it is worth one. */
export function advice(s: BenchState, r: Reading): { kind: 'good' | 'bad' | 'info'; text: string } | null {
	if (s.mode === 'off') return { kind: 'info', text: 'The meter is switched off. Turn the dial to choose what to measure.' };
	if (s.mode === 'ma' && !s.fuse)
		return { kind: 'bad', text: 'The fuse inside the meter has blown, so the current ranges read nothing. Replace it, and this time put the meter in the line, not across.' };
	if (!s.red || !s.black) return { kind: 'info', text: 'Put both probes on the circuit: the red one and the black (COM) one.' };
	if (s.red === s.black) return { kind: 'info', text: 'Both probes are on the same point, so there is nothing between them to measure.' };
	switch (s.mode) {
		case 'vac':
			return { kind: 'info', text: 'V~ reads AC voltages. This circuit runs on DC from a battery, so there is no AC to see: choose V⎓.' };
		case 'vdc': {
			if (!s.link && pair(s, 'B', 'D') && s.power)
				return {
					kind: 'bad',
					text: 'You put the voltmeter in series, in the gap. It has about 10 MΩ inside, so it almost stops the current through R2 (see: no flow). A voltmeter belongs across a part.'
				};
			if (!s.power) return { kind: 'info', text: 'Power is off, so there is no voltage anywhere. Switch it on to measure volts.' };
			if (!s.link)
				return {
					kind: 'info',
					text: 'The link is still lifted, so R2 is cut out and this is a different circuit: the voltages have changed. Refit the link before you measure the voltage.'
				};
			if ((r.value ?? 0) < 0) return { kind: 'info', text: 'A minus sign just means the black probe is on the more positive side. Swap the probes, or ignore the sign.' };
			return null;
		}
		case 'ma': {
			const sol = solve(s);
			if (pair(s, 'A', 'C') && s.power) return null; // handled by the fuse
			if (!s.power) return { kind: 'info', text: 'Power is off, so no current flows. Switch it on.' };
			if (pair(s, 'B', 'D') && s.link)
				return { kind: 'info', text: 'The current takes the easy way, through the link, and almost none goes through the meter. Lift the link so the current has to pass through the meter.' };
			if (pair(s, 'B', 'D')) return null; // the right way: in the gap
			if (!s.link && pair(s, 'A', 'D'))
				return {
					kind: 'bad',
					text: 'That gives the current a way round R1: it now goes through the meter straight into R2, so what you read is not a current that normally flows here. Put the meter in the gap where the link was, between B and D.'
				};
			if (Math.abs(sol.iMeter) < 5e-6) return { kind: 'info', text: 'Nothing flows through the meter: no current is trying to get between these two points.' };
			return {
				kind: 'bad',
				text: `An ammeter is almost a short circuit (about 1 Ω). Placed across a part, it shorts that part out and the whole circuit changes: ${lcd(Math.abs(sol.iMeter) * 1000)} mA is not a current that normally flows anywhere here. An ammeter goes in the line, through a gap.`
			};
		}
		case 'ohm': {
			if (s.power)
				return {
					kind: 'bad',
					text: `Don’t trust that ${r.kind === 'ol' ? 'OL' : 'reading'}: the power is on. An ohmmeter works out R from its own small test current, and the battery’s voltage mixes into what it sees, so the number is meaningless (and the meter can be damaged). Switch the power off first.`
				};
			if (s.link && (pair(s, 'D', 'C') || pair(s, 'B', 'C')))
				return { kind: 'info', text: '1 kΩ? That is R2 (3 kΩ) and R3 (1.5 kΩ) in parallel: in a circuit, the meter sees every path between its probes. Lift the link to measure R2 on its own.' };
			return null;
		}
	}
	return null;
}
