/**
 * Spectrum & Band Plans (study guide ch. 25).
 * - IE_BANDS: Ireland's operational band table (ComReg rules as summarised in Table 25-C): edges, status, power,
 *   contests, maritime mobile, emergency centres.
 * - PLAN_80_DETAILED / PLAN_80_SIMPLE: the IARU Region 1 80 m band plan, in full and simplified.
 * - BEACONS, EMERGENCY_IE: beacon-exclusive segments and Irish emergency centres of activity.
 * Frequencies are in MHz unless a name says kHz.
 */

export type Status = 'primary' | 'secondary';
export type Itu = 'MF' | 'HF' | 'VHF' | 'UHF';
/** where the station is: at home (or anywhere not in a vehicle or boat), land mobile /M, maritime mobile /MM */
export type Situation = 'home' | 'M' | 'MM';

export interface PowerRow {
	lo: number;
	hi: number;
	/** watts PEP, or EIRP on 60 m */
	w: number;
	dbw: number;
	eirp?: boolean;
}

export interface IeBand {
	name: string;
	lo: number;
	hi: number;
	itu: Itu;
	status: Status;
	contests: boolean;
	/** maritime mobile (/MM) allowed */
	mm: boolean;
	/** Irish emergency centres of activity in this band, MHz (Table 25-E) */
	emergency: number[];
	/** home-station power limits, one row per part of the band (160 m and 70 cm are split) */
	power: PowerRow[];
}

const full = (lo: number, hi: number, w = 400, dbw = 26): PowerRow[] => [{ lo, hi, w, dbw }];

export const IE_BANDS: IeBand[] = [
	{
		name: '160 m',
		lo: 1.81,
		hi: 2.0,
		itu: 'MF',
		status: 'primary',
		contests: true,
		mm: false,
		emergency: [],
		power: [
			{ lo: 1.81, hi: 1.85, w: 400, dbw: 26 },
			{ lo: 1.85, hi: 2.0, w: 10, dbw: 10 }
		]
	},
	{ name: '80 m', lo: 3.5, hi: 3.8, itu: 'HF', status: 'primary', contests: true, mm: true, emergency: [3.66], power: full(3.5, 3.8) },
	{
		name: '60 m',
		lo: 5.3515,
		hi: 5.3665,
		itu: 'HF',
		status: 'secondary',
		contests: false,
		mm: false,
		emergency: [],
		power: [{ lo: 5.3515, hi: 5.3665, w: 15, dbw: 12, eirp: true }]
	},
	{ name: '40 m', lo: 7.0, hi: 7.2, itu: 'HF', status: 'primary', contests: true, mm: true, emergency: [7.115], power: full(7.0, 7.2) },
	{ name: '30 m', lo: 10.1, hi: 10.15, itu: 'HF', status: 'secondary', contests: false, mm: false, emergency: [], power: full(10.1, 10.15) },
	{ name: '20 m', lo: 14.0, hi: 14.35, itu: 'HF', status: 'primary', contests: true, mm: true, emergency: [14.3], power: full(14.0, 14.35) },
	{ name: '17 m', lo: 18.068, hi: 18.168, itu: 'HF', status: 'primary', contests: false, mm: true, emergency: [18.16], power: full(18.068, 18.168) },
	{ name: '15 m', lo: 21.0, hi: 21.45, itu: 'HF', status: 'primary', contests: true, mm: true, emergency: [21.36], power: full(21.0, 21.45) },
	{ name: '12 m', lo: 24.89, hi: 24.99, itu: 'HF', status: 'primary', contests: false, mm: true, emergency: [], power: full(24.89, 24.99) },
	{ name: '10 m', lo: 28.0, hi: 29.7, itu: 'HF', status: 'primary', contests: true, mm: true, emergency: [], power: full(28.0, 29.7) },
	{ name: '6 m', lo: 50.0, hi: 52.0, itu: 'VHF', status: 'secondary', contests: true, mm: false, emergency: [], power: full(50, 52, 100, 20) },
	{
		name: '4 m',
		lo: 69.9,
		hi: 70.5,
		itu: 'VHF',
		status: 'secondary',
		contests: true,
		mm: false,
		emergency: [70.325, 70.35],
		power: full(69.9, 70.5, 50, 17)
	},
	{
		name: '2 m',
		lo: 144.0,
		hi: 146.0,
		itu: 'VHF',
		status: 'primary',
		contests: true,
		mm: true,
		emergency: [144.525, 144.8, 144.85],
		power: full(144, 146)
	},
	{
		name: '70 cm',
		lo: 430.0,
		hi: 440.0,
		itu: 'UHF',
		status: 'primary',
		contests: true,
		mm: false,
		emergency: [430.4, 433.775],
		power: [
			{ lo: 430, hi: 432, w: 50, dbw: 17 },
			{ lo: 432, hi: 440, w: 400, dbw: 26 }
		]
	}
];

const BAND_BY_NAME = new Map(IE_BANDS.map((b) => [b.name, b]));
export const ieBand = (name: string): IeBand => {
	const b = BAND_BY_NAME.get(name);
	if (!b) throw new Error(`unknown band ${name}`);
	return b;
};

const EPS = 1e-9;
/** The Irish amateur band a frequency (MHz) is in, edges included, or null if it is outside every band in the table. */
export function bandAtIE(f: number): IeBand | null {
	return IE_BANDS.find((b) => f >= b.lo - EPS && f <= b.hi + EPS) ?? null;
}

/** The home-station power row for a frequency inside a band (at a split, the upper row wins). */
export function powerRowAt(f: number): PowerRow | null {
	const b = bandAtIE(f);
	if (!b) return null;
	return [...b.power].reverse().find((r) => f >= r.lo - EPS) ?? b.power[0];
}

export const SECONDARY = IE_BANDS.filter((b) => b.status === 'secondary').map((b) => b.name); // 60, 30, 6, 4 m
export const NO_CONTESTS = IE_BANDS.filter((b) => !b.contests).map((b) => b.name); // 60, 30, 17, 12 m

// ── power ────────────────────────────────────────────────────────────

export interface Limit {
	w: number;
	dbw: number;
	/** true: effective isotropic radiated power (60 m); false: PEP at the transmitter or amplifier output */
	eirp: boolean;
	/** the rule that applied, in plain words */
	rule: string;
}

/** 60 m: ComReg's extra spot frequencies, outside the IARU range, home station only */
export const SPOT_60: Limit = {
	w: 200,
	dbw: 23,
	eirp: false,
	rule: 'On each of the six ComReg spot frequencies on 60 m you may use up to 200 W PEP. Only on those spots, never in the 5.3515–5.3665 MHz range.'
};

/**
 * Power limit in Ireland for a part of a band and a situation, or null when that situation is not allowed
 * on the band (maritime mobile on 160, 60, 30, 6, 4 m or 70 cm).
 */
export function powerLimit(band: IeBand, row: PowerRow, situation: Situation): Limit | null {
	const eirp = !!row.eirp;
	if (situation === 'MM') {
		if (!band.mm) return null;
		return { w: 10, dbw: 10, eirp: false, rule: 'Maritime mobile (/MM): 10 W PEP on every band where it is allowed.' };
	}
	if (situation === 'M') {
		if (band.name === '4 m') return { w: 25, dbw: 14, eirp: false, rule: 'Land mobile (/M) on 4 m: 25 W PEP, the one band with its own mobile limit.' };
		if (row.w < 50)
			return {
				w: row.w,
				dbw: row.dbw,
				eirp,
				rule: eirp
					? 'Land mobile (/M) on 60 m: the same 15 W EIRP as at home.'
					: 'Land mobile (/M) above 1.850 MHz on 160 m: the same 10 W as at home, which is already below 50 W.'
			};
		return { w: 50, dbw: 17, eirp: false, rule: 'Land mobile (/M): 50 W PEP.' };
	}
	const rule = eirp
		? '60 m: 15 W EIRP, measured as radiated by the antenna, not at the transmitter.'
		: row.w === 400
			? 'Most bands: 400 W PEP at home.'
			: band.name === '160 m'
				? '160 m above 1.850 MHz: only 10 W PEP.'
				: band.name === '70 cm'
					? '70 cm from 430 to 432 MHz: 50 W PEP.'
					: `${band.name}: ${row.w} W PEP at home.`;
	return { w: row.w, dbw: row.dbw, eirp, rule };
}

/** The pairs of watts and dBW the exam uses (dBW rounded to whole numbers). */
export const DBW: [number, number][] = [
	[10, 10],
	[12, 15],
	[14, 25],
	[17, 50],
	[20, 100],
	[26, 400]
];

// ── sidebands ────────────────────────────────────────────────────────

/** Which sideband SSB voice uses on a band, by convention: LSB below 10 MHz except 60 m, USB above; none on 30 m. */
export function sidebandFor(bandName: string): 'LSB' | 'USB' | 'none' {
	if (bandName === '30 m') return 'none';
	if (bandName === '60 m') return 'USB';
	const b = ieBand(bandName);
	return b.hi < 10 ? 'LSB' : 'USB';
}

/**
 * Where SSB voice sits relative to the dial (the suppressed carrier), kHz: speech from about 300 Hz to 3 kHz
 * lands 0.3 to 3.0 kHz from the dial, so the signal is 2.7 kHz wide and its far edge is 3 kHz from the dial.
 */
export const SSB_NEAR = 0.3;
export const SSB_FAR = 3;
/** The kHz an SSB voice signal occupies for a dial frequency and sideband, low edge first. */
export function ssbSpan(dial: number, sb: 'LSB' | 'USB'): [number, number] {
	return sb === 'LSB' ? [dial - SSB_FAR, dial - SSB_NEAR] : [dial + SSB_NEAR, dial + SSB_FAR];
}

// ── the 80 m band plan (IARU Region 1), kHz ──────────────────────────

export interface PlanRow {
	lo: number;
	hi: number;
	/** maximum bandwidth of one transmission, Hz */
	bw: number;
	mode: string;
	usage: string;
}
export interface Coa {
	/** kHz */
	f: number;
	what: string;
}

export const PLAN_80_DETAILED: PlanRow[] = [
	{ lo: 3500, hi: 3510, bw: 200, mode: 'CW', usage: 'Priority for intercontinental operation' },
	{ lo: 3510, hi: 3560, bw: 200, mode: 'CW', usage: 'CW contest preferred' },
	{ lo: 3560, hi: 3570, bw: 200, mode: 'CW', usage: '' },
	{ lo: 3570, hi: 3580, bw: 200, mode: 'Narrow band modes', usage: 'Digimodes' },
	{ lo: 3580, hi: 3590, bw: 500, mode: 'Narrow band modes', usage: 'Digimodes' },
	{ lo: 3590, hi: 3600, bw: 500, mode: 'Narrow band modes', usage: 'Digimodes, automatically controlled data stations (unattended)' },
	{ lo: 3600, hi: 3620, bw: 2700, mode: 'All modes', usage: 'Digimodes, automatically controlled data stations (unattended)' },
	{ lo: 3600, hi: 3650, bw: 2700, mode: 'All modes', usage: 'SSB contest preferred' },
	{ lo: 3650, hi: 3700, bw: 2700, mode: 'All modes', usage: '' },
	{ lo: 3700, hi: 3775, bw: 2700, mode: 'All modes', usage: 'SSB contest preferred' },
	{ lo: 3775, hi: 3800, bw: 2700, mode: 'All modes', usage: 'SSB contest preferred, priority for intercontinental operation' }
];

export const COA_80: Coa[] = [
	{ f: 3555, what: 'CW QRS centre of activity: slow Morse' },
	{ f: 3560, what: 'CW QRP centre of activity: low-power Morse' },
	{ f: 3630, what: 'Digital voice centre of activity' },
	{ f: 3690, what: 'SSB QRP centre of activity: low-power voice' },
	{ f: 3735, what: 'Image centre of activity: pictures' },
	{ f: 3760, what: 'Region 1 emergency centre of activity (Ireland uses 3 660 kHz instead)' }
];

/** Rows of the detailed plan that contain a frequency (kHz). 3600–3620 sits inside 3600–3650, so it can be two. */
export function rowsAt80(kHz: number): PlanRow[] {
	const inside = PLAN_80_DETAILED.filter((r) => kHz >= r.lo && kHz < r.hi);
	if (inside.length) return inside;
	return kHz === 3800 ? [PLAN_80_DETAILED.at(-1)!] : [];
}

export type Zone = 'cw' | 'data' | 'all';
export interface SimpleRow {
	lo: number;
	hi: number;
	zone: Zone;
	text: string;
}

export const PLAN_80_SIMPLE: SimpleRow[] = [
	{ lo: 3500, hi: 3510, zone: 'cw', text: 'CW, priority for intercontinental operation' },
	{ lo: 3510, hi: 3560, zone: 'cw', text: 'CW, contest preferred' },
	{ lo: 3560, hi: 3570, zone: 'cw', text: 'CW' },
	{ lo: 3570, hi: 3600, zone: 'data', text: 'Narrow band modes / digimodes' },
	{ lo: 3600, hi: 3650, zone: 'all', text: 'All modes, SSB contest preferred' },
	{ lo: 3650, hi: 3700, zone: 'all', text: 'All modes' },
	{ lo: 3700, hi: 3775, zone: 'all', text: 'All modes, SSB contest preferred' },
	{ lo: 3775, hi: 3800, zone: 'all', text: 'All modes, SSB contest preferred, priority for intercontinental operation' }
];

export type SignalKind = 'cw' | 'data' | 'ssb';
/**
 * Is a signal occupying lo…hi kHz in the right place on the 80 m plan?
 * CW anywhere in the band, data anywhere from 3 570 kHz up, voice only from 3 600 kHz up.
 * The detailed plan also caps 3 570–3 580 kHz at 200 Hz, so a wider data signal must sit from 3 580 kHz up.
 */
export function fits80(kind: SignalKind, lo: number, hi: number): boolean {
	if (lo < 3500 || hi > 3800) return false;
	if (kind === 'cw') return true;
	if (kind === 'data') return lo >= 3570 && (hi - lo <= 0.2 + 1e-9 || lo >= 3580);
	return lo >= 3600;
}

// ── beacons and emergency centres ────────────────────────────────────

/** Beacon-exclusive segments, MHz: nobody else transmits here. */
export const BEACONS: [number, number][] = [
	[14.099, 14.101],
	[18.109, 18.111],
	[21.149, 21.151],
	[24.929, 24.931],
	[28.19, 28.225],
	[144.4, 144.49]
];
export const inBeacon = (f: number) => BEACONS.some(([lo, hi]) => f >= lo - EPS && f <= hi + EPS);

export interface Emergency {
	f: number;
	band: string;
	use: string;
	/** the three every candidate must know by heart */
	key?: boolean;
}
export const EMERGENCY_IE: Emergency[] = [
	{ f: 3.66, band: '80 m', use: 'Irish (different from IARU Region 1)', key: true },
	{ f: 7.115, band: '40 m', use: 'Irish (different from IARU Region 1)', key: true },
	{ f: 14.3, band: '20 m', use: 'IARU Region 1', key: true },
	{ f: 18.16, band: '17 m', use: 'IARU Region 1' },
	{ f: 21.36, band: '15 m', use: 'IARU Region 1' },
	{ f: 70.325, band: '4 m', use: 'Packet radio and Winlink e-mail' },
	{ f: 70.35, band: '4 m', use: 'Simplex FM voice' },
	{ f: 144.525, band: '2 m', use: 'Simplex FM voice, from the hour to ten past (H to H+10 min)' },
	{ f: 144.8, band: '2 m', use: 'APRS (position and short messages over packet radio)' },
	{ f: 144.85, band: '2 m', use: 'Packet radio (access only)' },
	{ f: 430.4, band: '70 cm', use: 'Packet radio' },
	{ f: 433.775, band: '70 cm', use: 'Simplex FM voice' }
];
/** Emergency traffic may be anywhere within this distance of a centre, MHz. */
export const EMERGENCY_SPREAD = 0.02;

/** The Irish HF emergency centre within ±20 kHz of a frequency (MHz), if any. */
export function nearEmergency(f: number, spread = EMERGENCY_SPREAD): Emergency | null {
	return EMERGENCY_IE.find((e) => e.f < 30 && Math.abs(f - e.f) <= spread + EPS) ?? null;
}

// ── formatting ───────────────────────────────────────────────────────

/** MHz with the decimals a band table uses: 3.66 → "3.660", 5.3515 → "5.3515", 144.8 → "144.800". */
export function mhz(f: number): string {
	const s = f.toFixed(4);
	return s.endsWith('0') ? f.toFixed(3) : s;
}
/** Narrow no-break space (U+202F): groups thousands without letting a line break split the number. */
export const NNBSP = '\u202f';
/** kHz with a thin, unbreakable gap for thousands: 3603 → "3 603". */
export function khz(k: number, digits = 0): string {
	const [i, d] = k.toFixed(digits).split('.');
	const grouped = i.replace(/\B(?=(\d{3})+(?!\d))/g, NNBSP);
	return d ? `${grouped}.${d}` : grouped;
}
/** "1.810–2.000" */
export const edges = (b: { lo: number; hi: number }) => `${mhz(b.lo)}–${mhz(b.hi)}`;
