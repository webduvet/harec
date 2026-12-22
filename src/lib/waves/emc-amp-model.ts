/**
 * The full overdrive model behind the EMC module's OverdriveLab. It is slow (about a second for all 101 drive
 * settings), so the browser never runs it: `emc-amp-table.ts` holds its results, and `emc-amp.test.ts` checks
 * that the table still matches this model. To rebuild the table after changing anything here:
 *   UPDATE_EMC_AMP_TABLE=1 npx vitest run src/lib/waves/emc-amp.test.ts
 *
 * A two-tone SSB test signal goes through an amplifier that runs out of room. The amplifier is a smooth limiter
 * (Rapp form, `sat`) acting on the instantaneous RF voltage, with a small even-order term so a 2nd harmonic exists.
 * Close-in products come from the envelope: the two-tone envelope goes through the limiter's describing function,
 * and the odd Fourier terms of the result are the 3rd, 5th, 7th… order products. Only the 3rd-order level is stored;
 * higher orders follow a smooth law in `emc-amp.ts`. Harmonic levels are the limiter's, softened and floored to
 * typical rig values. All levels are teaching values, not a model of any real transmitter.
 */
import { sat, driveToA, type AmpRow } from './emc-amp';

const E2 = 0.012; // even-order (2nd harmonic) term, applied after limiting so it stays bounded
const rf = (v: number) => sat(v) + E2 * sat(v) * sat(v);
const FLOOR = -90;

const NT = 96;
const COS: number[] = Array.from({ length: NT }, (_, i) => Math.cos((2 * Math.PI * (i + 0.5)) / NT));
/** n-th harmonic amplitude of rf(A cos θ) */
function harmonicAmp(A: number, n: number): number {
	let acc = 0;
	for (let i = 0; i < NT; i++) acc += rf(A * COS[i]) * Math.cos((n * 2 * Math.PI * (i + 0.5)) / NT);
	return (2 * acc) / NT;
}

/** Envelope-domain analysis: describing function of one beat of the two-tone envelope. */
function envelope(a: number) {
	const NE = 96;
	const y: number[] = [];
	const zone = [0, 0, 0, 0, 0, 0];
	for (let i = 0; i < NE; i++) {
		const x = 2 * a * Math.cos((2 * Math.PI * (i + 0.5)) / NE);
		const A = Math.abs(x);
		y.push(Math.sign(x) * harmonicAmp(A, 1));
		for (let n = 1; n <= 5; n++) zone[n] += harmonicAmp(A, n) ** 2 / NE;
	}
	const coef = (k: number) => {
		let acc = 0;
		for (let i = 0; i < NE; i++) acc += y[i] * Math.cos((k * 2 * Math.PI * (i + 0.5)) / NE);
		return Math.abs((2 * acc) / NE);
	};
	const b1 = coef(1);
	const imd3 = Math.max(FLOOR, 20 * Math.log10(Math.max(1e-12, coef(3)) / b1));
	const pk = Math.max(...y.map(Math.abs));
	return { imd3, pk, zone };
}

const HARM_FLOOR: Record<number, number> = { 2: -55, 3: -60, 4: -68, 5: -66 };

/** Runs the model for drive 0…100 % and returns the rows the table stores (rounded to 0.01). */
export function buildRows(): AmpRow[] {
	// the rated 100 W point: the drive at which the 3rd-order products reach −30 dB
	let lo = 0;
	let hi = 100;
	for (let i = 0; i < 40; i++) {
		const mid = (lo + hi) / 2;
		if (envelope(driveToA(mid)).imd3 < -30) lo = mid;
		else hi = mid;
	}
	const rated = envelope(driveToA(lo)).pk;

	const rows: AmpRow[] = [];
	let prevH = [-999, -999, -999, -999];
	for (let drive = 0; drive <= 100; drive++) {
		const a = driveToA(drive);
		const { imd3, pk, zone } = envelope(a);
		// harmonics never fall as the drive rises (a pure limiter wobbles a little)
		const h = [2, 3, 4, 5].map((n, i) =>
			Math.max(prevH[i], Math.round(Math.max(HARM_FLOOR[n], 10 * Math.log10(Math.max(1e-30, zone[n]) / zone[1]) - 10)))
		);
		prevH = h;
		// share of the beat where the RF peak sits within 3 % of the limit
		let flat = 0;
		for (let i = 0; i < 200; i++) if (sat(2 * a * Math.abs(Math.cos((Math.PI * (i + 0.5)) / 200))) > 0.97) flat++;
		const r2 = (x: number) => Math.round(x * 100) / 100;
		rows.push([r2(100 * (pk / rated) ** 2), r2(imd3), h[0], h[1], h[2], h[3], flat]);
	}
	return rows;
}

/** The table file's text, for `rows`. */
export function tableSource(rows: AmpRow[]): string {
	return `/**
 * Generated from emc-amp-model.ts (do not edit by hand): one row per drive setting, 0…100 %.
 * [peak power W, 3rd-order product dB, harmonics 2–5 dB, clipped samples of 200].
 * Rebuild: UPDATE_EMC_AMP_TABLE=1 npx vitest run src/lib/waves/emc-amp.test.ts
 */
import type { AmpRow } from './emc-amp';

export const AMP_ROWS: AmpRow[] = [
${rows.map((r) => `\t[${r.join(', ')}]`).join(',\n')}
];
`;
}
