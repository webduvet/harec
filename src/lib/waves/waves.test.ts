import { describe, it, expect } from 'vitest';
import { makeRng } from '../quiz/rng';
import { bandAt, BANDS, wavelength } from '../content/data/bands';
import { scaled, scopeSignal, scopeSvg } from './scope';
import { readingsSvg, wavesSvg } from './wave';

describe('waves and bands', () => {
	it('finds the amateur band for a frequency', () => {
		expect(bandAt(14.2)?.name).toBe('20 m');
		expect(bandAt(145.5)?.name).toBe('2 m');
		expect(bandAt(436.5)?.name).toBe('70 cm');
		expect(bandAt(290)).toBeNull();
		expect(bandAt(7.2)?.name).toBe('40 m');
		for (const b of BANDS) expect(b.lo).toBeLessThan(b.hi);
	});

	it('converts frequency to wavelength', () => {
		expect(wavelength(50)).toBe(6);
		expect(wavelength(145)).toBeCloseTo(2.07, 2);
	});

	it('scales values to a sensible prefix', () => {
		expect(scaled(0.0005, 's')).toMatchObject({ value: 500, unit: 'µs' });
		expect(scaled(2500, 'Hz')).toMatchObject({ value: 2.5, unit: 'kHz' });
		expect(scaled(1.25e6, 'Hz')).toMatchObject({ value: 1.25, unit: 'MHz' });
	});

	it('makes scope signals with tidy readings that fit the screen', () => {
		const r = makeRng(5);
		for (let i = 0; i < 200; i++) {
			const s = scopeSignal(r);
			expect(s.periodDivs).toBeLessThanOrEqual(10);
			expect(s.peakDivs).toBeLessThanOrEqual(4);
			expect(Number(s.f.toPrecision(3))).toBeCloseTo(s.f, 6);
			expect(s.period * s.f).toBeCloseTo(1, 9);
		}
		const svg = scopeSvg(scopeSignal(makeRng(1)), { guides: true });
		expect(svg).toContain('TIME/DIV');
		expect(svg).toContain('1 cycle');
	});

	it('draws labelled waves', () => {
		const svg = wavesSvg([{ stroke: 'red', label: 'A' }, { stroke: 'blue', phase: 90, label: 'B' }], { label: 'two waves' });
		expect(svg).toContain('aria-label="two waves"');
		expect(svg.match(/<path/g)?.length).toBe(2);
		expect(readingsSvg()).toContain('peak-to-peak');
	});

	it('keeps labels of waves that end at the same height apart', () => {
		// a 180° pair and a 2nd harmonic all end on the zero line
		const svg = wavesSvg([
			{ stroke: 'red', label: 'A' },
			{ stroke: 'blue', phase: 180, label: 'B' },
			{ stroke: 'green', cycles: 2, label: '2nd' }
		]);
		const ys = [...svg.matchAll(/<text x="[\d.]+" y="([\d.]+)"[^>]*font-weight="700"/g)].map((m) => Number(m[1])).sort((a, b) => a - b);
		expect(ys).toHaveLength(3);
		for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeGreaterThanOrEqual(14);
	});
});
