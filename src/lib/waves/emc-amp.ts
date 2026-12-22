/**
 * Overdrive model for the EMC module, the light part the browser runs: a two-tone SSB test signal through an
 * amplifier that runs out of room. The heavy maths lives in `emc-amp-model.ts`; its results for every drive
 * setting are stored in `emc-amp-table.ts` (checked against the model by `emc-amp.test.ts`), so the page never
 * has to compute them. All levels are teaching values, not a model of any real transmitter.
 */
import { AMP_ROWS } from './emc-amp-table';

/** limiter sharpness: higher = harder knee */
export const AMP_P = 4;

/** Instantaneous output voltage for input v; saturates at ±1 (the amplifier's limit). */
export function sat(v: number): number {
	return v / Math.pow(1 + Math.pow(Math.abs(v), 2 * AMP_P), 1 / (2 * AMP_P));
}

/** the two test tones, in kHz above the (suppressed) carrier */
export const TONES = [0.7, 1.9] as const;
export const SPACING = TONES[1] - TONES[0];
/** product orders drawn in the close-in view */
export const ORDERS = [3, 5, 7, 9, 11] as const;
/** a product counts as part of your signal's width when it is no more than this far below the tones */
export const WIDTH_DB = -30;
const FLOOR = -90;

export interface Product {
	order: number;
	/** kHz above the carrier */
	khz: number;
	db: number;
}

export interface AmpResult {
	/** drive, 0–100 % */
	drive: number;
	/** input amplitude of each tone (relative to the amplifier's limit) */
	a: number;
	/** peak envelope power, W */
	pep: number;
	/** 3rd-order product level, dB below the tones (negative) */
	imd3: number;
	/** close-in products, both sides */
	products: Product[];
	/** width in kHz: everything within WIDTH_DB of the tones */
	widthKHz: number;
	/** harmonics 2…5 before any external filter, dB below the wanted signal */
	harmonics: { n: number; db: number }[];
	/** fraction of the RF peaks that are flattened against the limit (0–1) */
	clipped: number;
}

/** One stored drive setting: [peak power W, 3rd-order product dB, H2, H3, H4, H5 (dB), clipped samples of 200]. */
export type AmpRow = [number, number, number, number, number, number, number];

export const driveToA = (drive: number) => 0.1 + 0.01 * drive;

/** dB step from one product order to the next: wide apart when mildly driven, close together when overdriven */
const orderStep = (imd3: number) => 5 + 10 * Math.min(1, Math.max(0, (-imd3 - 15) / 45));

function fromRow(drive: number, [pep, imd3, h2, h3, h4, h5, flat]: AmpRow): AmpResult {
	const step = orderStep(imd3);
	const products: Product[] = [];
	for (const order of ORDERS) {
		const m = (order - 1) / 2;
		const db = Math.max(FLOOR, imd3 - (m - 1) * step);
		products.push({ order, khz: +(TONES[0] - m * SPACING).toFixed(2), db });
		products.push({ order, khz: +(TONES[1] + m * SPACING).toFixed(2), db });
	}
	const loud = products.filter((p) => p.db >= WIDTH_DB);
	const lo = Math.min(TONES[0], ...loud.map((p) => p.khz));
	const hi = Math.max(TONES[1], ...loud.map((p) => p.khz));
	return {
		drive,
		a: driveToA(drive),
		pep,
		imd3,
		products,
		widthKHz: +(hi - lo).toFixed(1),
		harmonics: [h2, h3, h4, h5].map((db, i) => ({ n: i + 2, db })),
		clipped: flat / 200
	};
}

const CACHE: (AmpResult | undefined)[] = [];
/** Everything the overdrive lab shows, for a drive setting of 0–100 % (rounded to a whole percent). */
export function analyse(drive: number): AmpResult {
	const d = Math.max(0, Math.min(100, Math.round(drive)));
	return (CACHE[d] ??= fromRow(d, AMP_ROWS[d]));
}

/** Attenuation (dB, positive) of a 30 MHz low-pass filter at f MHz: passes HF, steep above the cut-off. */
export function lpfLoss(fMHz: number): number {
	if (fMHz <= 30) return 0;
	return Math.min(80, 200 * Math.log10(fMHz / 30));
}

/** Worst close-in product, dB below the tones. */
export const worstProduct = (r: AmpResult) => Math.max(...r.products.map((p) => p.db));
