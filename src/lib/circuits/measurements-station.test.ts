import { describe, it, expect } from 'vitest';
import { makeRng } from '../quiz/rng';
import { PARTS, TEST_POINTS, FAULTS, partsInPath, testSwr, isHigh, proves, swrLabel, type PartIndex } from './measurements-station';

describe('SWR detective station', () => {
	it('has one test point per part plus the transceiver, and a fault for every part', () => {
		expect(TEST_POINTS).toHaveLength(PARTS.length + 1);
		expect(FAULTS).toHaveLength(PARTS.length);
		expect(FAULTS.every((f) => isHigh(f.swr))).toBe(true);
	});

	it('shows the fault only once the faulty part is in the path', () => {
		const r = makeRng(1);
		for (let k = 0 as PartIndex; k <= 4; k++) {
			for (let j = 0; j <= 5; j++) {
				const swr = testSwr(k as PartIndex, j, r);
				expect(isHigh(swr), `fault ${k} at point ${j}`).toBe(k < partsInPath(j));
				if (!isHigh(swr)) expect(swr === 1 || swr === 1.1).toBe(true);
			}
		}
	});

	it('the antenna only counts once it is connected', () => {
		const r = makeRng(2);
		expect(isHigh(testSwr(4, 4, r))).toBe(false);
		expect(isHigh(testSwr(4, 5, r))).toBe(true);
	});

	it('needs a healthy test before the part and a high one after it', () => {
		expect(proves([{ point: 4, swr: 4.5 }], 3)).toBe(false);
		expect(proves([{ point: 3, swr: 1 }], 3)).toBe(false);
		expect(
			proves(
				[
					{ point: 3, swr: 1.1 },
					{ point: 4, swr: 4.5 }
				],
				3
			)
		).toBe(true);
		expect(
			proves(
				[
					{ point: 4, swr: 1 },
					{ point: 5, swr: 3.6 }
				],
				4
			)
		).toBe(true);
	});

	it('labels infinity', () => {
		expect(swrLabel(Infinity)).toBe('∞');
		expect(swrLabel(2.8)).toBe('2.8');
	});
});
