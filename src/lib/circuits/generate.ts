import type { Rng } from '../quiz/rng';
import { R, S, P, type Net } from './network';

/** Parallel pairs whose combined value is a whole number of ohms. */
export const NICE_PAIRS: [number, number][] = [
	[12, 24],
	[30, 60],
	[20, 30],
	[10, 40],
	[6, 12],
	[40, 60],
	[15, 30],
	[60, 120],
	[100, 150],
	[20, 20],
	[90, 180],
	[100, 100],
	[50, 200]
];

export interface MixedCircuit {
	/** battery voltage */
	V: number;
	R1: number;
	R2: number;
	R3: number;
	Rp: number;
	Rt: number;
	I: number;
	V1: number;
	Vp: number;
	I2: number;
	I3: number;
	P1: number;
	P2: number;
	P3: number;
	net: Net;
}

/** R1 in series with (R2 ∥ R3), with values chosen so every answer comes out tidy. */
export function mixedCircuit(r: Rng): MixedCircuit {
	for (;;) {
		const [a, b] = r.pick(NICE_PAIRS);
		const [R2, R3] = r.chance(0.5) ? [a, b] : [b, a];
		const Rp = (R2 * R3) / (R2 + R3);
		const R1 = r.pick([2, 4, 5, 6, 8, 10, 12, 16, 20, 25, 30, 40, 50]);
		const Rt = R1 + Rp;
		const I = r.pick([0.25, 0.5, 1, 1.5, 2]);
		const V = I * Rt;
		if (V > 60 || V < 3 || Math.round(V * 2) !== V * 2) continue;
		const V1 = I * R1;
		const Vp = I * Rp;
		const I2 = Vp / R2;
		const I3 = Vp / R3;
		return {
			V,
			R1,
			R2,
			R3,
			Rp,
			Rt,
			I,
			V1,
			Vp,
			I2,
			I3,
			P1: I * I * R1,
			P2: Vp * I2,
			P3: Vp * I3,
			net: S(R('R1', R1), P(R('R2', R2), R('R3', R3)))
		};
	}
}
