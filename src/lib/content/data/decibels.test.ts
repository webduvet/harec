import { describe, it, expect } from 'vitest';
import {
	DB_TABLE,
	DBW_TABLE,
	chainLevels,
	dbOf,
	dbText,
	dbwOf,
	exactDb,
	exactRatio,
	hops,
	levelText,
	ratioOf,
	ratioText,
	ratioWords,
	recipe,
	sReading,
	wattsOf,
	wattsText
} from './decibels';

describe('decibel helpers', () => {
	it('builds every table value from 3s and 10s, close to the true ratio', () => {
		for (const row of DB_TABLE) {
			expect(ratioOf(row.db), `${row.db} dB`).toBe(row.ratio);
			expect(Math.abs(row.exact - exactRatio(row.db)) / row.ratio, `${row.db} dB exact`).toBeLessThan(0.001);
		}
	});

	it('splits dB into the fewest tens and threes', () => {
		expect(hops(13)).toEqual({ tens: 1, threes: 1 });
		expect(hops(7)).toEqual({ tens: 1, threes: -1 });
		expect(hops(26)).toEqual({ tens: 2, threes: 2 });
		expect(hops(-6)).toEqual({ tens: 0, threes: -2 });
		expect(hops(0)).toEqual({ tens: 0, threes: 0 });
		for (let d = -40; d <= 40; d++) {
			const h = hops(d);
			expect(10 * h.tens + 3 * h.threes).toBe(d);
		}
	});

	it('keeps the 3s-and-10s ratio within 3 % of the truth for −20…36 dB', () => {
		for (let d = -20; d <= 36; d++) expect(Math.abs(ratioOf(d) - exactRatio(d)) / exactRatio(d), `${d} dB`).toBeLessThan(0.03);
	});

	it('derives the in-between values the lesson uses', () => {
		expect([4, 7, 13, 14, 16, 17, 19, 23, 26].map(ratioOf)).toEqual([2.5, 5, 20, 25, 40, 50, 80, 200, 400]);
		expect([-7, -13].map(ratioOf)).toEqual([0.2, 0.05]);
	});

	it('turns tidy ratios back into whole dB', () => {
		expect(dbOf(20)).toBe(13);
		expect(dbOf(400)).toBe(26);
		expect(dbOf(0.25)).toBe(-6);
		expect(dbOf(5)).toBe(7);
		expect(dbOf(2.5)).toBe(4);
		expect(dbOf(1)).toBe(0);
		expect(dbOf(1000)).toBe(30);
		expect(dbOf(3)).toBeNull();
		expect(dbOf(0)).toBeNull();
		for (let d = -20; d <= 36; d++) expect(dbOf(ratioOf(d)), `${d} dB`).toBe(d);
	});

	it('reads dBW as the regulations do, and inverts it', () => {
		for (const [d, w] of DBW_TABLE) {
			expect(wattsOf(d)).toBe(w);
			expect(dbwOf(w)).toBe(d);
		}
		expect(wattsOf(0)).toBe(1);
		expect(wattsOf(-3)).toBe(0.5);
		expect(wattsOf(23)).toBe(200);
		expect(dbwOf(200)).toBe(23);
		expect(dbwOf(0.001)).toBe(-30);
		// the table's rounded values stay close to the truth
		for (const [d, w] of DBW_TABLE) expect(Math.abs(w - exactRatio(d)) / w).toBeLessThan(0.06);
	});

	it('formats ratios, levels and powers for learners', () => {
		expect(ratioText(400)).toBe('×400');
		expect(ratioText(0.5)).toBe('×½');
		expect(ratioText(0.25)).toBe('×¼');
		expect(ratioText(0.1)).toBe('×1/10');
		expect(ratioText(0.2)).toBe('×1/5');
		expect(ratioText(2.5)).toBe('×2.5');
		expect(ratioWords(0.25)).toBe('a quarter');
		expect(ratioWords(20)).toBe('20 times');
		expect(dbText(13)).toBe('+13 dB');
		expect(dbText(-3)).toBe('−3 dB');
		expect(dbText(0)).toBe('0 dB');
		expect(dbText(9, 'dBi')).toBe('+9 dBi');
		expect(levelText(-3)).toBe('−3 dBW');
		expect(levelText(17)).toBe('17 dBW');
		expect(wattsText(1500)).toBe('1.5 kW');
		expect(wattsText(400)).toBe('400 W');
		expect(wattsText(0.5)).toBe('0.5 W');
		expect(wattsText(0.001)).toBe('1 mW');
		expect(wattsText(0.05)).toBe('50 mW');
	});

	it('writes the recipe for a dB value', () => {
		expect(recipe(26)).toEqual({ dbs: '10 + 10 + 3 + 3', times: '×10 ×10 ×2 ×2' });
		expect(recipe(7)).toEqual({ dbs: '10 − 3', times: '×10 ÷2' });
		expect(recipe(-6)).toEqual({ dbs: '−3 − 3', times: '÷2 ÷2' });
		expect(recipe(-7)).toEqual({ dbs: '−10 + 3', times: '÷10 ×2' });
		expect(recipe(0)).toEqual({ dbs: '0', times: '×1' });
	});

	it('adds up a chain', () => {
		expect(chainLevels(10, [10, -3])).toEqual([10, 20, 17]);
	});

	it('reads an S-meter in 6 dB S-units, then dB over S9', () => {
		expect(sReading(0).text).toBe('S9');
		expect(sReading(-6).text).toBe('S8');
		expect(sReading(-12).s).toBe(7);
		expect(sReading(-15).text).toBe('S6.5');
		expect(sReading(3)).toEqual({ s: 9, over: 3, text: 'S9 + 3 dB' });
		expect(sReading(-80).s).toBe(0);
	});

	it('agrees with 10 log10', () => {
		expect(exactDb(100)).toBeCloseTo(20, 9);
		expect(exactDb(2)).toBeCloseTo(3.01, 2);
	});
});
