import { describe, it, expect } from 'vitest';
import { additive, aliasOf, quantise, recipe, sampleFn, shapeMatch, SHAPES, spectrum } from './dsp';

describe('dsp helpers', () => {
	it('finds the tones hiding in a signal', () => {
		const N = 64;
		const x = Array.from({ length: N }, (_, n) => 3 * Math.sin((2 * Math.PI * 2 * n) / N) + 1.5 * Math.sin((2 * Math.PI * 7 * n) / N));
		const s = spectrum(x);
		expect(s[2]).toBeCloseTo(3, 6);
		expect(s[7]).toBeCloseTo(1.5, 6);
		expect(s[5]).toBeCloseTo(0, 6);
	});

	it('folds frequencies above half the sample rate back down (aliasing)', () => {
		expect(aliasOf(3, 10)).toBe(3);
		expect(aliasOf(9, 10)).toBe(1);
		expect(aliasOf(11, 10)).toBe(1);
		expect(aliasOf(6, 10)).toBe(4);
		expect(aliasOf(5, 10)).toBe(5);
	});

	it('quantises to 2^bits levels and clips', () => {
		expect(quantise(0.3, 1)).toBe(1);
		expect(quantise(-0.3, 1)).toBe(-1);
		expect(new Set(Array.from({ length: 1000 }, (_, i) => quantise(-1 + i / 500, 3))).size).toBe(8);
		expect(quantise(5, 8)).toBe(1);
		expect(Math.abs(quantise(0.123, 12) - 0.123)).toBeLessThan(1 / 2 ** 12);
	});

	it('builds a square wave from odd harmonics, getting closer with each one', () => {
		const target = sampleFn(SHAPES.square);
		const m1 = shapeMatch(sampleFn(additive(recipe('square', 1))), target);
		const m7 = shapeMatch(sampleFn(additive(recipe('square', 7))), target);
		expect(m1).toBeGreaterThan(0.89);
		expect(m1).toBeLessThan(0.91);
		expect(m7).toBeGreaterThan(0.97);
		const saw = shapeMatch(sampleFn(additive(recipe('sawtooth', 5))), sampleFn(SHAPES.sawtooth));
		expect(saw).toBeGreaterThan(0.94);
		const tri = shapeMatch(sampleFn(additive(recipe('triangle', 3))), sampleFn(SHAPES.triangle));
		expect(tri).toBeGreaterThan(0.998);
	});
});
