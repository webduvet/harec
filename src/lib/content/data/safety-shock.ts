/**
 * Rough, illustrative model of an electric shock for the ShockPath widget and the safety bank.
 * Body resistances are rounded, typical teaching values (real bodies vary a lot): skin is the main
 * barrier, and it breaks down at higher voltages, so the resistance of a path falls as the voltage rises.
 */

export type Source = 12 | 30 | 230 | 2500;
export type Skin = 'dry' | 'sweaty' | 'wet';

export const SOURCES: { v: Source; label: string }[] = [
	{ v: 12, label: '12 V car battery' },
	{ v: 30, label: '30 V bench supply' },
	{ v: 230, label: '230 V mains' },
	{ v: 2500, label: '2 500 V valve amplifier supply' }
];

export const SKINS: { id: Skin; label: string }[] = [
	{ id: 'dry', label: 'Dry, light touch' },
	{ id: 'sweaty', label: 'Sweaty, firm grip' },
	{ id: 'wet', label: 'Wet or cut skin' }
];

/** Resistance of one path through the body (hand to hand, or hand to feet), in ohms. */
export const BODY_OHMS: Record<Skin, Record<Source, number>> = {
	dry: { 12: 40000, 30: 30000, 230: 3000, 2500: 1000 },
	sweaty: { 12: 4000, 30: 3000, 230: 1500, 2500: 800 },
	wet: { 12: 1500, 30: 550, 230: 500, 2500: 450 }
};

/** Harm thresholds in milliamps (AC, roughly; DC needs somewhat more for the same effect). */
export const FEEL_MA = 1;
export const CLAMP_MA = 10;
export const RCD_MA = 30;
export const HEART_MA = 50;

export interface Zone {
	from: number;
	to: number;
	label: string;
	short: string;
}
/** Zones on a 0.1 mA … 10 A scale, in milliamps. */
export const ZONES: Zone[] = [
	{ from: 0.1, to: FEEL_MA, label: 'probably not felt', short: 'not felt' },
	{ from: FEEL_MA, to: CLAMP_MA, label: 'a tingle, up to real pain', short: 'tingle to pain' },
	{ from: CLAMP_MA, to: HEART_MA, label: 'muscles clamp: you may not be able to let go', short: 'can’t let go' },
	{ from: HEART_MA, to: 10000, label: 'the heart may stop pumping (fibrillation)', short: 'heart danger' }
];

export function zoneOf(mA: number): Zone | null {
	if (mA < ZONES[0].from) return null;
	return ZONES.find((z) => mA >= z.from && mA < z.to) ?? ZONES[ZONES.length - 1];
}

export interface Shock {
	/** current through each active path, mA */
	paths: { name: string; ohms: number; mA: number }[];
	/** total current, mA */
	mA: number;
}

/**
 * The left hand touches the live terminal. Current flows through every path that leads back to
 * the other side of the supply: the other hand on earthed metal, and/or the feet on a conducting floor.
 */
export function shock(v: Source, skin: Skin, handOnMetal: boolean, feetOnFloor: boolean): Shock {
	const ohms = BODY_OHMS[skin][v];
	const paths: Shock['paths'] = [];
	if (handOnMetal) paths.push({ name: 'hand to hand', ohms, mA: (v / ohms) * 1000 });
	if (feetOnFloor) paths.push({ name: 'hand to feet', ohms, mA: (v / ohms) * 1000 });
	return { paths, mA: paths.reduce((s, p) => s + p.mA, 0) };
}

/** Milliamps for display: 0.3, 8.0, 55, 77, 2 500. */
export function fmtMA(mA: number): string {
	if (mA === 0) return '0';
	if (mA < 1) return mA.toFixed(1);
	if (mA < 10) return mA.toFixed(1);
	if (mA < 1000) return String(Math.round(mA));
	return Math.round(mA).toLocaleString('en-GB').replace(/,/g, ' ');
}
