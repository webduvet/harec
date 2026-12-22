/**
 * Where the RF voltage and current sit along a resonant antenna, as fractions of their maximum.
 * Used by the NeonProbe widget. Idealised standing-wave shapes:
 *  - half-wave dipole (and inverted-V), position x from one end (0) to the other (1):
 *    current cos(π(x − ½)) is biggest at the centre feed; voltage |sin(π(x − ½))| is biggest at the ends.
 *  - quarter-wave vertical, position y from the base (0) to the top (1):
 *    current cos(πy/2) is biggest at the base feed; voltage sin(πy/2) is biggest at the top.
 * The voltage never quite reaches zero: the feed point has the transmitter's own voltage on it
 * (about 70 V at 100 W into 50 Ω, a few percent of the thousands of volts at the ends), so it
 * gets a small floor.
 */

/** RF voltage at the feed point, as a fraction of the maximum at the ends. */
export const FEED_V = 0.05;

export type AntennaKind = 'dipole' | 'vertical' | 'inverted-v';

export interface RfLevels {
	/** RF voltage, 0…1 of its maximum */
	v: number;
	/** RF current, 0…1 of its maximum */
	i: number;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export function levelsAt(kind: AntennaKind, pos: number): RfLevels {
	const p = clamp01(pos);
	const withFloor = (v: number) => FEED_V + (1 - FEED_V) * v;
	if (kind === 'vertical') return { v: withFloor(Math.sin((Math.PI * p) / 2)), i: Math.cos((Math.PI * p) / 2) };
	const u = p - 0.5;
	return { v: withFloor(Math.abs(Math.sin(Math.PI * u))), i: Math.cos(Math.PI * u) };
}

/** Glow shown at the neon bulb: nothing at low RF voltage, striking from about 30 % upwards. */
export function neonGlow(v: number): number {
	return clamp01((v - 0.3) / 0.7);
}

/** Above this fraction of the maximum voltage we warn that an arc could jump to a finger. */
export const ARC_AT = 0.8;

/** Lowest point of an antenna part that people can touch must be at least this high above where they stand, m. */
export const TOUCH_HEIGHT = 2.4;
