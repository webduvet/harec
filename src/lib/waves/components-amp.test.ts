import { describe, it, expect } from 'vitest';
import { classOf, conductionAngle, harmonicLevels, imdLevels, outputPower } from './components-amp';

describe('amplifier classes from bias', () => {
	it('conducts all, more than half, half, or less than half of the cycle', () => {
		expect(conductionAngle(1.0)).toBe(360);
		expect(conductionAngle(0.65)).toBeCloseTo(180, 6);
		expect(conductionAngle(0.8)).toBeGreaterThan(180);
		expect(conductionAngle(0.5)).toBeLessThan(180);
		expect(conductionAngle(0.3)).toBe(0);
	});

	it('names the class at every slider step', () => {
		const at = (b: number) => classOf(Math.round(b * 100) / 100);
		expect(at(0.3)).toBe('off');
		expect(at(0.5)).toBe('C');
		expect(at(0.65)).toBe('B');
		expect(at(0.66)).toBe('AB');
		expect(at(0.64)).toBe('C');
		expect(at(0.95)).toBe('A');
		expect(at(1.1)).toBe('A');
		const seen = new Set(Array.from({ length: 81 }, (_, k) => at(0.3 + k / 100)));
		expect([...seen].sort()).toEqual(['A', 'AB', 'B', 'C', 'off']);
	});
});

describe('the 100 W amplifier', () => {
	it('gives ×10 up to its rating, then barely more however hard it is driven', () => {
		expect(outputPower(5)).toBeCloseTo(50, 0);
		expect(outputPower(10)).toBeLessThanOrEqual(100);
		expect(outputPower(10)).toBeGreaterThan(97);
		expect(outputPower(10.5)).toBeGreaterThan(100);
		// the rating is (about) the most it can deliver: twice the drive gives only a few watts more
		expect(outputPower(20)).toBeLessThan(107);
		expect(outputPower(20)).toBeGreaterThanOrEqual(outputPower(15));
		expect(outputPower(15)).toBeGreaterThan(outputPower(10));
	});

	it('keeps harmonics and IMD well down within the rating, and lets them climb when overdriven', () => {
		const clean = harmonicLevels(10);
		expect(Math.max(...clean)).toBeLessThan(-40);
		const dirty = harmonicLevels(20);
		expect(Math.max(...dirty)).toBeGreaterThan(-25);
		const third = [5, 10, 12.5, 15, 17.5, 20].map((d) => harmonicLevels(d)[1]);
		for (let i = 1; i < third.length; i++) expect(third[i]).toBeGreaterThan(third[i - 1]);
		expect(imdLevels(10).imd3).toBeLessThan(-45);
		expect(imdLevels(20).imd3).toBeGreaterThan(-32);
		expect(imdLevels(15).imd3).toBeGreaterThan(imdLevels(10).imd3 + 10);
		const two = harmonicLevels(20, true);
		expect(two.every((x) => Number.isFinite(x))).toBe(true);
	});
});
