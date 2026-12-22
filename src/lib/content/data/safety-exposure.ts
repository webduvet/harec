/**
 * Teaching model for the ExposurePlanner widget: a rough estimate of the electric field around a
 * 144 MHz antenna on a mast, seen from the side.
 *
 *   E = K × √(30 × P × G × F(θ)) ÷ d        (V/m)
 *
 * P is the average power into the antenna (W), G its gain as a plain ratio, F(θ) the share of that
 * gain at angle θ from the beam axis, d the distance (m), and K = 1.6 a rough allowance for the
 * ground reflection adding to the direct wave. The limit is the 27.7 V/m ICNIRP reference level that
 * applies at 144 MHz. It is a teaching model, not an assessment: real ones model or measure.
 *
 * Tuned to agree with detailed modelling of the same set-up (8-element Yagi, 8 m up): at 400 W
 * average some ground under and in front of the antenna is over the limit, at 50 W none is, and
 * beyond about 25 m in front nothing is. Close to a beam this size the pattern has not formed yet
 * and the field spills well below the beam, so the Yagi gets a broad beam in the vertical plane.
 */

export const LIMIT = 27.7;
export const K = 1.6;
/** heights checked on a standing person: feet, waist, head, m */
export const BODY = [0, 0.9, 1.8];

export type AntennaId = 'yagi' | 'dipole';
export const ANTENNAS: Record<AntennaId, { label: string; gain: number; near: number; note: string }> = {
	yagi: { label: '8-element Yagi', gain: 16, near: 3, note: 'concentrates the power about 16 times into its beam' },
	dipole: { label: 'Vertical dipole', gain: 1.64, near: 1, note: 'sends the power all round, mostly sideways: about 1.6 times at best' }
};

/** Inside this distance (m) the estimate means nothing: the reactive near field. */
export const nearOf = (ant: AntennaId) => ANTENNAS[ant].near;

const YAGI_N = 7;
/** a real Yagi still sends a little sideways and backwards */
const YAGI_FLOOR = 0.03;

/**
 * Share of the antenna's best gain at angle θ (radians) from the Yagi's beam axis, which points along
 * +x. The vertical dipole sends the same way all round: θ only matters as an angle above or below
 * the horizon (none straight up or down).
 */
export function pattern(ant: AntennaId, theta: number): number {
	const c = Math.cos(theta);
	if (ant === 'dipole') {
		if (Math.abs(c) < 1e-6) return 0;
		const v = Math.cos((Math.PI / 2) * Math.sin(theta)) / Math.abs(c);
		return v * v;
	}
	return c > 0 ? Math.max(c ** YAGI_N, YAGI_FLOOR) : YAGI_FLOOR;
}

/** Field strength (V/m) at a point dx metres ahead of and dy metres above the antenna. */
export function fieldAt(watts: number, ant: AntennaId, dx: number, dy: number): number {
	const d = Math.max(Math.hypot(dx, dy), 0.05);
	const theta = Math.atan2(Math.abs(dy), dx);
	return (K * Math.sqrt(30 * watts * ANTENNAS[ant].gain * pattern(ant, theta))) / d;
}

/** Distance (m) along angle θ out to which the estimate is above the limit: the edge of the keep-out zone. */
export function reach(watts: number, ant: AntennaId, theta: number): number {
	return (K * Math.sqrt(30 * watts * ANTENNAS[ant].gain * pattern(ant, theta))) / LIMIT;
}

/** Worst field ÷ limit on a person standing on a surface at height y0 (m), x metres from the mast, antenna at h. */
export function personRatio(watts: number, ant: AntennaId, h: number, x: number, y0: number): number {
	return Math.max(...BODY.map((b) => fieldAt(watts, ant, x, y0 + b - h))) / LIMIT;
}

/** The scene (metres): mast at x = 0, everything else measured from its foot. */
export const SCENE = {
	xMin: -6,
	xMax: 40,
	yMax: 16,
	/** lowest and highest mast on the slider, m */
	hMin: 4,
	hMax: 14,
	/** neighbour's flat-roofed house: people can be anywhere inside it */
	house: { x0: 10.5, x1: 18.5, roof: 5.75 },
	/** first-floor balcony on the side facing the mast */
	balcony: { x0: 7.5, x1: 10.5, y: 3 },
	/** where the neighbour stands on the balcony */
	neighbour: 9,
	/** people drawn on the ground: one in your garden, two on the footpath */
	walkers: [5, 20, 30]
};

/** Worst ratio for anyone standing anywhere on the ground in the scene. */
export function groundRatio(watts: number, ant: AntennaId, h: number): number {
	let worst = 0;
	for (let x = SCENE.xMin; x <= SCENE.xMax + 1e-9; x += 0.25) worst = Math.max(worst, personRatio(watts, ant, h, x, 0));
	return worst;
}

/** Worst ratio for anyone standing on the balcony. */
export function balconyRatio(watts: number, ant: AntennaId, h: number): number {
	let worst = 0;
	for (let x = SCENE.balcony.x0 + 0.3; x <= SCENE.balcony.x1 - 0.3 + 1e-9; x += 0.1)
		worst = Math.max(worst, personRatio(watts, ant, h, x, SCENE.balcony.y));
	return worst;
}

/** Worst ratio anywhere inside the neighbour's house (people may be upstairs, right under the roof). */
export function houseRatio(watts: number, ant: AntennaId, h: number): number {
	const { x0, x1, roof } = SCENE.house;
	let worst = 0;
	for (let x = x0; x <= x1 + 1e-9; x += 0.25) for (let y = 0; y <= roof + 1e-9; y += 0.25) worst = Math.max(worst, fieldAt(watts, ant, x, y - h) / LIMIT);
	return worst;
}

/** Stretches of ground (x ranges, m) where a standing person would be over the limit. */
export function unsafeGround(watts: number, ant: AntennaId, h: number, step = 0.25): [number, number][] {
	const out: [number, number][] = [];
	let start: number | null = null;
	for (let x = SCENE.xMin; x <= SCENE.xMax + 1e-9; x += step) {
		const bad = personRatio(watts, ant, h, x, 0) > 1;
		if (bad && start === null) start = x;
		if (!bad && start !== null) {
			out.push([start, x - step]);
			start = null;
		}
	}
	if (start !== null) out.push([start, SCENE.xMax]);
	return out;
}

export const POWERS = [10, 25, 50, 100, 200, 400];
