/**
 * A deliberately simple teaching model of HF sky-wave propagation.
 * Real ionospheric prediction is far more complex; the numbers here are chosen to reproduce the
 * behaviour students need to recognise (MUF ≈ 3 × foF2, D-layer absorption ∝ 1/f², skip, night vs day).
 */
export const RE = 6371; // km
const D_HEIGHT = 75; // km, centre of the D layer
const ABSORBED_DB = 46; // beyond this the signal is considered lost (≈ below S1)
const GROUND_REFLECTION_DB = 3;

export interface Conditions {
	day: boolean;
	/** 0 = solar minimum … 1 = solar maximum */
	solar: number;
}

export interface Layer {
	name: 'D' | 'E' | 'F1' | 'F2' | 'F';
	/** representative reflection height, km */
	h: number;
	/** drawn thickness range, km */
	from: number;
	to: number;
	/** critical frequency, MHz (0 for D: it absorbs rather than reflects) */
	fo: number;
	/** whether the model lets this layer return signals */
	reflects: boolean;
}

export function layers(c: Conditions): Layer[] {
	const s = Math.max(0, Math.min(1, c.solar));
	if (c.day) {
		return [
			{ name: 'D', h: D_HEIGHT, from: 50, to: 90, fo: 0, reflects: false },
			{ name: 'E', h: 110, from: 95, to: 135, fo: 2.8 + 1.2 * s, reflects: true },
			{ name: 'F1', h: 200, from: 165, to: 230, fo: 3.8 + 1.0 * s, reflects: false },
			{ name: 'F2', h: 300, from: 250, to: 400, fo: 5 + 7 * s, reflects: true }
		];
	}
	return [
		// the E layer stays overnight, but too weak to matter in this model
		{ name: 'E', h: 110, from: 95, to: 125, fo: 0, reflects: false },
		{ name: 'F', h: 350, from: 300, to: 450, fo: 2.8 + 3.2 * s, reflects: true }
	];
}

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Angle of incidence at height h (from the vertical) for a ray leaving the ground at elevation beta. */
export function incidence(beta: number, h: number): number {
	return Math.asin((RE * Math.cos(beta)) / (RE + h));
}

/** Central angle from take-off to the reflection point (half a hop). */
export function halfHopAngle(beta: number, h: number): number {
	return Math.PI / 2 - beta - incidence(beta, h);
}

/** Secant law: the highest frequency a layer returns at this elevation. */
export function muf(layer: Layer, betaDeg: number): number {
	if (!layer.reflects) return 0;
	return layer.fo / Math.cos(incidence(rad(betaDeg), layer.h));
}

/**
 * Skip distance: the closest a sky wave comes down on this frequency, over all elevation angles, km.
 * About 0 when even a ray sent straight up returns; null when nothing returns at any angle.
 */
export function skipDistanceKm(fMHz: number, c: Conditions): number | null {
	const reflecting = layers(c).filter((l) => l.reflects);
	let best: number | null = null;
	for (let beta = 1; beta <= 90; beta += 0.25) {
		const layer = reflecting.find((l) => fMHz <= muf(l, beta));
		if (!layer) continue;
		const km = 2 * RE * halfHopAngle(rad(beta), layer.h);
		if (best === null || km < best) best = km;
	}
	return best;
}

/** D-layer absorption for one pass through it, dB. Grows as 1/f² and with a slanting path. */
export function dAbsorption(fMHz: number, betaDeg: number, c: Conditions): number {
	if (!c.day) return 0;
	const k = 230 * (1 + 0.6 * c.solar);
	return k / (fMHz * fMHz) / Math.cos(incidence(rad(betaDeg), D_HEIGHT));
}

/** Rough ground-wave range, km (falls with frequency). */
export function groundWaveKm(fMHz: number): number {
	return 300 / Math.pow(fMHz, 0.7);
}

export interface Hop {
	startKm: number;
	landKm: number;
	/** reflection height, km */
	h: number;
	/** total loss on arrival, dB */
	lossDb: number;
	/** S-meter reading on arrival (S9 = no loss, 6 dB per S-unit) */
	s: number;
}

export interface Trace {
	outcome: 'reflected' | 'escaped' | 'absorbed';
	layer: Layer | null;
	hops: Hop[];
	groundWaveKm: number;
	perPassDb: number;
	/** MUF of each reflecting layer at this elevation */
	mufs: { name: string; muf: number }[];
}

export function trace(fMHz: number, betaDeg: number, c: Conditions, maxKm = 12000, maxHops = 5): Trace {
	const ls = layers(c);
	const beta = rad(betaDeg);
	const mufs = ls.filter((l) => l.reflects).map((l) => ({ name: l.name, muf: muf(l, betaDeg) }));
	const perPass = dAbsorption(fMHz, betaDeg, c);
	const gw = groundWaveKm(fMHz);
	const base = { groundWaveKm: gw, perPassDb: perPass, mufs };

	const reflector = ls.find((l) => l.reflects && fMHz <= muf(l, betaDeg)) ?? null;
	if (perPass * (reflector ? 2 : 1) > ABSORBED_DB) {
		return { ...base, outcome: 'absorbed', layer: reflector, hops: [] };
	}
	if (!reflector) return { ...base, outcome: 'escaped', layer: null, hops: [] };

	const hopKm = 2 * RE * halfHopAngle(beta, reflector.h);
	const hops: Hop[] = [];
	let loss = 0;
	for (let i = 0; i < maxHops; i++) {
		loss += 2 * perPass + (i > 0 ? GROUND_REFLECTION_DB : 0);
		if (loss > ABSORBED_DB) break;
		const startKm = i * hopKm;
		if (startKm > maxKm) break;
		hops.push({
			startKm,
			landKm: startKm + hopKm,
			h: reflector.h,
			lossDb: loss,
			s: Math.max(0, Math.round(9 - loss / 6))
		});
	}
	return { ...base, outcome: 'reflected', layer: reflector, hops };
}

/** Points along a straight ray in true geometry, as (ground distance km, altitude km). */
export function rayPoints(startKm: number, betaDeg: number, untilAltKm: number, steps = 24): [number, number][] {
	const beta = rad(betaDeg);
	const theta0 = startKm / RE;
	// local frame at the take-off point: up = radial, forward = along the ground
	const ox = RE * Math.sin(theta0);
	const oy = RE * Math.cos(theta0);
	const ux = Math.sin(theta0);
	const uy = Math.cos(theta0);
	const fx = Math.cos(theta0);
	const fy = -Math.sin(theta0);
	const dx = fx * Math.cos(beta) + ux * Math.sin(beta);
	const dy = fy * Math.cos(beta) + uy * Math.sin(beta);
	// distance along the ray to reach the target altitude: |O + t·d| = RE + alt
	const R = RE + untilAltKm;
	const b = ox * dx + oy * dy;
	const tMax = -b + Math.sqrt(b * b - (RE * RE - R * R));
	const pts: [number, number][] = [];
	for (let i = 0; i <= steps; i++) {
		const t = (tMax * i) / steps;
		const x = ox + dx * t;
		const y = oy + dy * t;
		pts.push([Math.atan2(x, y) * RE, Math.hypot(x, y) - RE]);
	}
	return pts;
}

/** Points for one full hop (up to the layer and back down), as (ground km, altitude km). */
export function hopPoints(hop: Hop, betaDeg: number, steps = 20): [number, number][] {
	const up = rayPoints(hop.startKm, betaDeg, hop.h, steps);
	const mid = (hop.startKm + hop.landKm) / 2;
	// mirror the upward leg about the reflection point
	const down = up
		.slice(0, -1)
		.reverse()
		.map(([d, a]) => [2 * mid - d, a] as [number, number]);
	return [...up, ...down];
}

/**
 * One hop as an SVG-friendly outline: straight up-leg to just below the reflection height,
 * a smooth bend (quadratic curve through the apex) and the mirrored down-leg.
 * Refraction is gradual, so the drawing should not suggest a mirror.
 */
export function hopOutline(hop: Hop, betaDeg: number, bendKm = 50, steps = 16) {
	const up = rayPoints(hop.startKm, betaDeg, Math.max(1, hop.h - bendKm), steps);
	const mid = (hop.startKm + hop.landKm) / 2;
	const down = up
		.slice()
		.reverse()
		.map(([d, a]) => [2 * mid - d, a] as [number, number]);
	return { up, apex: [mid, hop.h] as [number, number], down };
}
