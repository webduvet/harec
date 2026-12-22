/**
 * Fault-finding with a dummy load (measurements module): an HF station whose SWR is high because one part is faulty.
 * Move the dummy load out along the chain, one part at a time, until the SWR goes high.
 */
import type { Rng } from '../quiz/rng';

/** The parts after the transceiver, in order. */
export const PARTS = ['SWR meter', 'Low-pass filter', 'ATU', 'Coax', 'Antenna'] as const;
export type PartIndex = 0 | 1 | 2 | 3 | 4;
/** A part's name inside a sentence: "the low-pass filter", but "the SWR meter" and "the ATU" keep their capitals. */
export const partInText = (i: number) => (/^[A-Z]{2}/.test(PARTS[i]) ? PARTS[i] : PARTS[i].toLowerCase());

/** Where the dummy load can go: 0 = straight on the transceiver … 4 = at the end of the coax; 5 = no dummy load, antenna connected. */
export const TEST_POINTS = [
	'at the transceiver',
	'after the SWR meter',
	'after the low-pass filter',
	'after the ATU',
	'at the end of the coax',
	'no dummy load: antenna connected'
] as const;

/** How many of PARTS are in the path for a test point (the antenna counts only when it is connected). */
export const partsInPath = (point: number) => Math.min(point, 5);

/** A faulty part's SWR, and what was wrong with it. */
export const FAULTS: { swr: number; what: string }[] = [
	{ swr: Infinity, what: 'a broken connection inside the SWR meter' },
	{ swr: 3, what: 'a burnt-out capacitor in the low-pass filter' },
	{ swr: 2.8, what: 'an ATU left set for a different band' },
	{ swr: 4.5, what: 'water inside the coax' },
	{ swr: 3.6, what: 'an antenna wire snapped in the wind' }
];

export interface TestResult {
	point: number;
	swr: number;
}

/** What the transceiver's SWR display shows for a test, with this fault. Healthy readings jitter a little (1.0–1.1). */
export function testSwr(fault: PartIndex, point: number, r: Rng): number {
	if (fault < partsInPath(point)) return FAULTS[fault].swr;
	return 1 + r.int(0, 1) / 10;
}

export const isHigh = (swr: number) => swr >= 1.5;

/** The log proves the fault is in `part` when the SWR is fine just before it and high once it is added. */
export function proves(log: TestResult[], part: PartIndex): boolean {
	const before = log.some((t) => partsInPath(t.point) === part && !isHigh(t.swr));
	const after = log.some((t) => partsInPath(t.point) === part + 1 && isHigh(t.swr));
	return before && after;
}

export const swrLabel = (s: number) => (Number.isFinite(s) ? s.toFixed(1) : '∞');
