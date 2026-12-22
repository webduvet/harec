import { IE_BANDS } from './bandplans';

/**
 * Amateur band edges, in MHz. Built from the Irish band table the exam uses (IE_BANDS in ./bandplans, so every
 * module shows the same edges), plus 23 cm for the microwave examples. Edges differ a little from country to
 * country: this is for teaching, not a band plan.
 */
export interface Band {
	name: string;
	lo: number;
	hi: number;
}

export const BANDS: Band[] = [...IE_BANDS.map(({ name, lo, hi }) => ({ name, lo, hi })), { name: '23 cm', lo: 1240.0, hi: 1300.0 }];

/** The amateur band a frequency (MHz) falls in, or null. */
export function bandAt(fMHz: number): Band | null {
	return BANDS.find((b) => fMHz >= b.lo - 1e-9 && fMHz <= b.hi + 1e-9) ?? null;
}

export const bandByName = (name: string) => BANDS.find((b) => b.name === name)!;

/** Wavelength in metres for a frequency in MHz (λ = 300 / f). */
export const wavelength = (fMHz: number) => 300 / fMHz;
