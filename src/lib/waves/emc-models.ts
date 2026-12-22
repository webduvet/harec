/**
 * Small teaching models behind the EMC widgets. Every number here is a game value chosen so the picture and the
 * guide's facts agree; none of it is a real measurement.
 */

// ── Station planner: field strength around the antenna ─────────────────────────

export type Antenna = 'dipole' | 'loop' | 'yagi';
export type SpotId = 'A' | 'B' | 'C';
export type Heading = 'neighbours' | 'away';
export type DeviceId = 'pc' | 'pir' | 'hifi' | 'tv';

export interface Point {
	x: number;
	y: number;
}

/** the plot, in metres: x runs east, y runs south */
export const PLOT = { w: 40, h: 26, fence: 13 };
export const OUR_HOUSE = { x: 0, y: 0, w: 11, h: 10 };
export const THEIR_HOUSE = { x: 0, y: 16, w: 13, h: 10 };
/** reactive near field: about a quarter wavelength on 20 m (λ ≈ 21 m), the guide's lower figure */
export const NEAR_M = 5;
export const DIPOLE_HALF = 5; // a half-wave dipole for 20 m is about 10 m long

export const DEVICES: Record<DeviceId, Point & { name: string; where: string; copes: number }> = {
	pc: { x: 8.5, y: 4, name: 'Your PC', where: 'in your shack', copes: 10 },
	pir: { x: 11, y: 16, name: 'Old security light (PIR)', where: 'on next door’s wall', copes: 3 },
	hifi: { x: 6, y: 19, name: 'Hi-fi with long speaker leads', where: 'next door', copes: 4 },
	tv: { x: 3, y: 23, name: 'New TV (CE marked)', where: 'next door', copes: 10 }
};
export const SPOTS: Record<SpotId, Point & { name: string }> = {
	A: { x: 12.5, y: 4.5, name: 'beside the shack' },
	B: { x: 24, y: 6, name: 'middle of the garden' },
	C: { x: 36, y: 6, name: 'far end of the garden' }
};
/** where "at the neighbours" points: the middle of their house */
export const NEIGHBOURS_AIM: Point = { x: 7, y: 21 };
export const GAIN = { dipole: 1.64, loop: 1, yagiFront: 6, yagiBack: 0.4 };
export const BEAM_HALF = Math.PI / 4;

/** Direction the Yagi points, in radians (screen angle: y grows southwards). */
export function headingAngle(spot: SpotId, heading: Heading): number {
	const s = SPOTS[spot];
	return heading === 'away' ? Math.atan2(-1, 1) : Math.atan2(NEIGHBOURS_AIM.y - s.y, NEIGHBOURS_AIM.x - s.x);
}

/** Distance from a point to the nearest part of the antenna (the dipole is a north–south wire). */
export function antennaDistance(ant: Antenna, spot: SpotId, p: Point): number {
	const s = SPOTS[spot];
	if (ant === 'dipole') {
		const y = Math.max(s.y - DIPOLE_HALF, Math.min(s.y + DIPOLE_HALF, p.y));
		return Math.hypot(p.x - s.x, p.y - y);
	}
	return Math.hypot(p.x - s.x, p.y - s.y);
}

export function gainToward(ant: Antenna, spot: SpotId, heading: Heading, p: Point): number {
	if (ant === 'dipole') return GAIN.dipole;
	if (ant === 'loop') return GAIN.loop;
	const s = SPOTS[spot];
	let d = Math.abs(Math.atan2(p.y - s.y, p.x - s.x) - headingAngle(spot, heading));
	if (d > Math.PI) d = 2 * Math.PI - d;
	return d <= BEAM_HALF + 1e-9 ? GAIN.yagiFront : GAIN.yagiBack;
}

/** Far-field estimate: E ≈ √(30 × P × G) ÷ d, in V/m. */
export const fieldAt = (powerW: number, gain: number, distM: number) => Math.sqrt(30 * powerW * gain) / distM;

export interface DeviceReading {
	id: DeviceId;
	dist: number;
	near: boolean;
	field: number;
	ok: boolean;
}

export function siteReadings(ant: Antenna, spot: SpotId, powerW: number, heading: Heading): DeviceReading[] {
	return (Object.keys(DEVICES) as DeviceId[]).map((id) => {
		const d = DEVICES[id];
		const dist = antennaDistance(ant, spot, d);
		const near = dist < NEAR_M;
		const field = fieldAt(powerW, gainToward(ant, spot, heading, d), dist);
		return { id, dist, near, field, ok: !near && field <= d.copes };
	});
}

/** Radius (m) at which the field falls to `e` V/m, for a given gain. */
export const radiusFor = (powerW: number, gain: number, e: number) => Math.sqrt(30 * powerW * gain) / e;

// ── Common-mode lab ───────────────────────────────────────────────────────────

export type CmSetup = 'dipole' | 'efhw' | 'ladder';
export type CmFix = 'balun' | 'choke' | 'braid' | 'rfEarth' | 'reroute' | 'ferrites';

export const CM_SOURCE: Record<CmSetup, number> = { dipole: 6, efhw: 9, ladder: 6 };
/** Which fixes do anything in which setup, and why not when they don't. */
export const CM_NA: Record<CmFix, Partial<Record<CmSetup, string>>> = {
	balun: {
		efhw: 'An end-fed wire has only one terminal at the feed point: there is no pair of currents to balance. Its unun (the matching transformer) is already fitted.',
		ladder: 'Ladder line is already balanced, like the dipole. Here the trouble is the metal gutter beside it.'
	},
	choke: {},
	braid: { ladder: 'Ladder line has no braid to earth.' },
	rfEarth: {
		dipole: 'A dipole brings its own other half. It is the end-fed that needs something to push against.',
		ladder: 'A dipole brings its own other half. It is the end-fed that needs something to push against.'
	},
	reroute: {
		dipole: 'Coax copes with running near metal. This only matters for ladder line.',
		efhw: 'Coax copes with running near metal. This only matters for ladder line.'
	},
	ferrites: {}
};
export const cmApplies = (fix: CmFix, setup: CmSetup) => !CM_NA[fix][setup];

/** at or above this, the feeder outside radiates noticeably; inside, the PC and speakers start to suffer. Each cure at
 * the antenna end brings the outside current clearly below it (dipole 6 → 1.0, end-fed 9 → 1.1, ladder 6 → 1.0). */
export const CM_QUIET = 1.5;
/** above this, metal in the shack bites: RF burns */
export const CM_BURN = 4;
export const CM_FERRITE_BOOST = 5;

export interface CmState {
	/** common-mode current on the feeder outside the house (relative) */
	out: number;
	/** what reaches the shack (relative) */
	in: number;
	pc: boolean;
	speakers: boolean;
	mic: boolean;
}

export function cmLevels(setup: CmSetup, fixes: Partial<Record<CmFix, boolean>>): CmState {
	const on = (f: CmFix) => !!fixes[f] && cmApplies(f, setup);
	let out = CM_SOURCE[setup];
	if (on('balun')) out /= 6;
	if (on('rfEarth')) out /= 8;
	if (on('reroute')) out /= 6;
	let inside = out;
	if (on('choke')) inside /= 5;
	if (on('braid')) inside /= 1.5;
	const tol = on('ferrites') ? CM_QUIET * CM_FERRITE_BOOST : CM_QUIET;
	return { out, in: inside, pc: inside < tol, speakers: inside < tol, mic: inside <= CM_BURN };
}

/** Mission test: shack quiet and the feeder outside no longer radiating (one threshold for both). */
export const cmSolved = (s: CmState) => s.in < CM_QUIET && s.out < CM_QUIET;

// ── Signal widths: splatter, key clicks, unshaped data ────────────────────────

export type WideMode = 'ssb' | 'cw' | 'fsk';
/** CW rise times offered (ms); 0 = switched instantly */
export const RISES = [0, 0.5, 1, 2, 4, 6] as const;
/** Width (Hz) of a CW signal for a rise time, from the guide's rough figures (1 and 4 ms in between). */
export const CW_WIDTH: Record<number, number> = { 0: 3000, 0.5: 1500, 1: 800, 2: 400, 4: 200, 6: 150 };
export const OVERDRIVE_FACTOR = 4;

export interface WideSettings {
	mode: WideMode;
	rise: number;
	shaped: boolean;
	overdriven: boolean;
}

/** Bandwidth in Hz (game values built from the guide's figures). */
export function signalWidth(s: WideSettings): number {
	if (s.mode === 'ssb') return s.overdriven ? 8000 : 2700;
	const base = s.mode === 'cw' ? CW_WIDTH[s.rise] : s.shaped ? 300 : 3500;
	return s.overdriven ? base * OVERDRIVE_FACTOR : base;
}

/** The neighbours in each part of the band: centre (Hz from the middle of your signal) and their own width. */
export const NEIGHBOURS: Record<WideMode, { name: string; at: number; width: number }[]> = {
	ssb: [
		{ name: 'SSB chat below', at: -3500, width: 2700 },
		{ name: 'SSB net above', at: 3500, width: 2700 }
	],
	cw: [
		{ name: 'CW below', at: -450, width: 100 },
		{ name: 'CW above', at: 300, width: 100 }
	],
	fsk: [
		{ name: 'Data chat below', at: -600, width: 300 },
		{ name: 'Data chat above', at: 600, width: 300 }
	]
};
/** the span shown either side of your signal, Hz */
export const VIEW_HALF: Record<WideMode, number> = { ssb: 6000, cw: 1500, fsk: 2000 };
/** a fair-share width, for the shaded "your share" zone */
export const FAIR: Record<WideMode, number> = { ssb: 2700, cw: 200, fsk: 300 };

export const reaches = (widthHz: number, n: { at: number; width: number }) => widthHz / 2 >= Math.abs(n.at) - n.width / 2;

// ── Spur spotter ──────────────────────────────────────────────────────────────

export type SpurKind = 'harmonic' | 'mixing' | 'parasitic' | 'self' | 'phase';
export interface Spur {
	id: string;
	kind: SpurKind;
	/** MHz on the main screen, or kHz from the carrier in the zoom view */
	f: number;
	/** dB below your signal */
	db: number;
	zoom: boolean;
	label: string;
}
export const TX_FREQS = [7.1, 10.1, 14.2] as const;
export const IF_MHZ = 9;
/** Parasitic oscillation: an unrelated frequency, fixed whatever you tune */
export const PARASITIC_MHZ = 47;
const SELF_OFFSET: Record<number, number> = { 7.1: 40, 10.1: 55, 14.2: 35 };
export const SPUR_LIMIT_DB = -50;

export function spurs(fTx: number): Spur[] {
	const r = (x: number) => +x.toFixed(1);
	return [
		{ id: 'h2', kind: 'harmonic', f: r(2 * fTx), db: -45, zoom: false, label: '2nd harmonic' },
		{ id: 'h3', kind: 'harmonic', f: r(3 * fTx), db: -58, zoom: false, label: '3rd harmonic' },
		{ id: 'mix', kind: 'mixing', f: r(fTx + 2 * IF_MHZ), db: -62, zoom: false, label: 'mixing product' },
		{ id: 'par', kind: 'parasitic', f: PARASITIC_MHZ, db: -44, zoom: false, label: 'parasitic oscillation' },
		{ id: 'self', kind: 'self', f: SELF_OFFSET[fTx] ?? 40, db: -48, zoom: true, label: 'self-oscillation' },
		{ id: 'pn', kind: 'phase', f: 0, db: -60, zoom: true, label: 'phase noise' }
	];
}
/** Each spur keeps its letter when you retune (A–D in frequency order at 7.1 MHz; E and F sit by the carrier). */
export const SPUR_LETTER: Record<string, string> = { h2: 'A', h3: 'B', mix: 'C', par: 'D', pn: 'E', self: 'F' };
