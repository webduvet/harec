import { describe, it, expect, beforeAll } from 'vitest';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { analyse, lpfLoss, sat, worstProduct, WIDTH_DB, type AmpResult } from './emc-amp';
import { AMP_ROWS } from './emc-amp-table';
import { buildRows, tableSource } from './emc-amp-model';

describe('overdrive table', () => {
	// the slow model runs here, never in the browser
	const rows = buildRows();

	if (process.env.UPDATE_EMC_AMP_TABLE) {
		it('rebuilds emc-amp-table.ts from the model', () => {
			writeFileSync(fileURLToPath(new URL('./emc-amp-table.ts', import.meta.url)), tableSource(rows));
			expect(rows).toHaveLength(101);
		});
		return;
	}

	it('matches the model it was generated from (rebuild with UPDATE_EMC_AMP_TABLE=1)', () => {
		expect(AMP_ROWS).toHaveLength(101);
		AMP_ROWS.forEach((row, d) => {
			const m = rows[d];
			expect(row[0], `pep at ${d}`).toBeCloseTo(m[0], 1);
			expect(row[1], `imd3 at ${d}`).toBeCloseTo(m[1], 1);
			expect(row.slice(2), `harmonics and clipping at ${d}`).toEqual(m.slice(2));
		});
	});
});

describe.skipIf(!!process.env.UPDATE_EMC_AMP_TABLE)('overdrive model', () => {
	let ALL: AmpResult[] = [];
	beforeAll(() => {
		ALL = Array.from({ length: 101 }, (_, d) => analyse(d));
	});

	it('the limiter is linear when small and never passes ±1', () => {
		expect(sat(0.1)).toBeCloseTo(0.1, 3);
		expect(sat(-0.1)).toBeCloseTo(-0.1, 3);
		for (const v of [1, 2, 5, 50]) {
			expect(sat(v)).toBeLessThanOrEqual(1);
			expect(sat(-v)).toBeGreaterThanOrEqual(-1);
		}
	});

	it('puts the products where 2f1 − f2 and 2f2 − f1 say', () => {
		const third = analyse(60).products.filter((p) => p.order === 3).map((p) => p.khz);
		// tones at 0.7 and 1.9 kHz: 2 × 0.7 − 1.9 = −0.5, 2 × 1.9 − 0.7 = 3.1
		expect(third).toEqual([-0.5, 3.1]);
		const fifth = analyse(60).products.filter((p) => p.order === 5).map((p) => p.khz);
		expect(fifth).toEqual([-1.7, 4.3]);
	});

	it('gets steadily worse (never better) as the drive goes up', () => {
		for (let d = 1; d <= 100; d++) {
			const [a, b] = [ALL[d - 1], ALL[d]];
			expect(b.imd3, `imd3 at ${d}`).toBeGreaterThanOrEqual(a.imd3);
			expect(b.pep, `pep at ${d}`).toBeGreaterThanOrEqual(a.pep);
			expect(b.widthKHz, `width at ${d}`).toBeGreaterThanOrEqual(a.widthKHz);
			b.harmonics.forEach((h, i) => expect(h.db, `H${h.n} at ${d}`).toBeGreaterThanOrEqual(a.harmonics[i].db));
			// higher orders are always weaker than lower ones
			const by = (o: number) => b.products.find((p) => p.order === o)!.db;
			expect(by(5)).toBeLessThanOrEqual(by(3));
			expect(by(7)).toBeLessThanOrEqual(by(5));
			if (by(3) > -90) expect(by(5)).toBeLessThan(by(3));
		}
	});

	it('starts clean: 30 % drive is narrow and well inside the limits', () => {
		const r = analyse(30);
		expect(worstProduct(r)).toBeLessThan(-45);
		expect(r.widthKHz).toBe(1.2);
		expect(r.clipped).toBe(0);
	});

	it('has a loud-and-clean window at least 4 slider steps wide (mission 3)', () => {
		const ok = ALL.filter((r) => r.pep >= 90 && worstProduct(r) <= WIDTH_DB);
		expect(ok.length).toBeGreaterThanOrEqual(4);
		// rated 100 W is the edge of clean
		for (const r of ok) expect(r.pep).toBeLessThan(101);
	});

	it('can be overdriven past 7 kHz, with flat-topped peaks, for only a little more power (mission 1)', () => {
		const r = analyse(100);
		expect(r.widthKHz).toBeGreaterThan(7);
		expect(r.clipped).toBeGreaterThan(0.3);
		expect(r.pep).toBeLessThan(150);
		expect(ALL.findIndex((x) => x.widthKHz > 7)).toBeGreaterThan(60);
	});

	it('the 30 MHz low-pass filter passes HF and knocks harmonics of 21.2 MHz to the floor', () => {
		expect(lpfLoss(21.2)).toBe(0);
		expect(lpfLoss(29.7)).toBe(0);
		expect(lpfLoss(42.4)).toBeGreaterThan(25);
		expect(lpfLoss(63.6)).toBeGreaterThan(60);
		const worstAfter = Math.max(...analyse(100).harmonics.map((h) => h.db - lpfLoss(21.2 * h.n)));
		expect(worstAfter).toBeLessThan(-75);
	});
});
