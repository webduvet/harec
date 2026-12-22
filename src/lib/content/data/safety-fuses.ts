/**
 * Fuse choice for the PlugBench widget and the safety question bank.
 * Rule taught: work out the current the device draws, then take the lowest standard rating
 * a little above it (a small margin, here 10 %), never a much bigger one.
 */

/** Plug-top fuses you can buy for an Irish/UK 3-pin plug, amps. */
export const PLUG_FUSES = [3, 5, 13] as const;
/** Car-style blade fuses for 13.8 V DC leads and distribution strips, amps. */
export const BLADE_FUSES = [3, 5, 7.5, 10, 15, 20, 25, 30, 40] as const;
export const MARGIN = 1.1;
export const MAINS_V = 230;
export const DC_V = 13.8;

/** Standard mains cable colours, shared by the lesson, RcdLab and PlugBench (the same in light and dark mode). */
export const WIRE = { live: '#8a5a2e', neutral: '#2f6fd6', earth: '#2e9a46', stripe: '#e6c619' } as const;
/** The same colours as CSS custom properties, for a component's root `style`. */
export const wireVars = `--wire-live: ${WIRE.live}; --wire-neutral: ${WIRE.neutral}; --wire-earth: ${WIRE.earth}; --wire-stripe: ${WIRE.stripe}`;

/** Lowest rating at or above draw × margin, or null if even the biggest is too small. */
export function pickFuse(drawAmps: number, ratings: readonly number[], margin = MARGIN): number | null {
	return [...ratings].sort((a, b) => a - b).find((r) => r >= drawAmps * margin) ?? null;
}

/** Current drawn at a voltage: I = P ÷ V. */
export const ampsFor = (watts: number, volts = MAINS_V) => watts / volts;

/** Most power a fuse allows at the mains voltage before it reaches its rating (no margin): P = V × I. */
export const maxWatts = (fuseAmps: number, volts = MAINS_V) => volts * fuseAmps;

/** True when the draw is safely away from every rating boundary (no item within 10 % of a rating). */
export function clearOfBoundaries(drawAmps: number, ratings: readonly number[]): boolean {
	return ratings.every((r) => drawAmps * MARGIN <= r * 0.999 || drawAmps >= r * MARGIN - 1e-9);
}

export interface Appliance {
	name: string;
	/** text of the rating plate */
	plate: string;
	kind: 'mains' | 'dc';
	/** current drawn in normal use, A */
	amps: number;
	/** power from the rating plate (mains), W */
	watts?: number;
}

/** Watts with a thin space for thousands: 2 200, not 2,200. */
export const fmtW = (w: number) => w.toLocaleString('en-GB').replace(/,/g, ' ');

const mains = (name: string, watts: number): Appliance => ({
	name,
	plate: `${MAINS_V} V ~ ${fmtW(watts)} W`,
	kind: 'mains',
	amps: ampsFor(watts),
	watts
});
const dc = (name: string, amps: number): Appliance => ({ name, plate: `${DC_V} V DC, up to ${amps} A`, kind: 'dc', amps });

/** Mains appliances; draws chosen well clear of the 3 / 5 / 13 A boundaries. */
export const MAINS_POOL: Appliance[] = [
	mains('Bench power supply', 450),
	mains('Soldering station', 80),
	mains('Valve linear amplifier', 920),
	mains('Shack heater', 2000),
	mains('Desktop computer', 300),
	mains('3D printer', 350),
	mains('Electric drill', 900),
	mains('Kettle for the club tea', 2200),
	mains('Vacuum cleaner', 800),
	mains('Desk lamp', 60),
	mains('Microwave oven', 1400),
	mains('Laptop charger', 90),
	mains('Oil-filled radiator', 2500),
	mains('Rotator control box', 40)
];

/** 13.8 V DC station gear. */
export const DC_POOL: Appliance[] = [
	dc('100 W HF transceiver (on transmit)', 22),
	dc('50 W dual-band mobile rig', 12),
	dc('25 W VHF mobile rig', 6),
	dc('13.8 V linear amplifier', 35),
	dc('Automatic antenna tuner', 4),
	dc('LED shack lighting', 2),
	dc('45 W VHF FM rig', 8.5)
];

/** The fixed first set in PlugBench (server and browser must agree). */
export const FIRST_SET: Appliance[] = [MAINS_POOL[0], MAINS_POOL[2], MAINS_POOL[3], MAINS_POOL[1], DC_POOL[0]];

export function ratingsFor(a: Appliance): readonly number[] {
	return a.kind === 'mains' ? PLUG_FUSES : BLADE_FUSES;
}

export function rightFuse(a: Appliance): number {
	const f = pickFuse(a.amps, ratingsFor(a));
	if (f === null) throw new Error(`no fuse for ${a.name}`);
	return f;
}

/**
 * Fault current in the "simulate a fault" test: twice the right fuse's rating. That clears the right
 * fuse within seconds, but it is less than twice any bigger rating, and a fuse only blows fast on a
 * big overload: a bigger fuse may hold (or never blow) while the thin lead overheats.
 */
export function faultAmps(a: Appliance): number {
	return rightFuse(a) * 2;
}

/** Amps with tidy rounding for display: 0.35, 1.96, 8.7, 22. */
export function fmtA(a: number): string {
	if (a < 1) return a.toFixed(2);
	if (a < 10) return a.toFixed(2).replace(/0$/, '');
	return String(Math.round(a * 10) / 10);
}
