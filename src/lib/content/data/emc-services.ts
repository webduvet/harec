/**
 * Non-amateur services where amateur harmonics like to land (approximate European allocations, MHz).
 * General knowledge, used for teaching which neighbour a harmonic can upset. The lesson's overdrive block shows
 * this same list as a table, so the bank never asks about a service the student hasn't seen.
 */
export interface Service {
	name: string;
	short: string;
	lo: number;
	hi: number;
}

export const SERVICES: Service[] = [
	{ name: 'FM broadcast radio', short: 'FM radio', lo: 87.5, hi: 108 },
	{ name: 'aircraft radio (navigation beacons and pilots’ voice channels)', short: 'aircraft', lo: 108, hi: 137 },
	{ name: 'short-range gadgets such as car key fobs and wireless doorbells', short: '433 MHz gadgets', lo: 433.05, hi: 434.79 },
	{ name: 'UHF television broadcasting', short: 'UHF TV', lo: 470, hi: 694 }
];

export const serviceAt = (fMHz: number) => SERVICES.find((s) => fMHz >= s.lo && fMHz <= s.hi) ?? null;

/** Transmit frequencies (MHz) and the harmonic that lands squarely in another service. */
export const HARMONIC_HITS: { f: number; n: number }[] = [
	{ f: 50.2, n: 2 },
	{ f: 51.0, n: 2 },
	{ f: 29.6, n: 3 },
	{ f: 21.2, n: 5 },
	{ f: 28.5, n: 4 },
	{ f: 29.0, n: 4 },
	{ f: 24.94, n: 5 },
	{ f: 144.5, n: 3 },
	{ f: 144.6, n: 3 },
	{ f: 144.8, n: 4 },
	{ f: 145.6, n: 4 }
];

/** A frequency in MHz exactly as given (up to 2 decimals, no rounding to significant figures): 144.5, 24.94, 51. */
export const mhzExact = (x: number) => String(+x.toFixed(2));
