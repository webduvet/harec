import { describe, it, expect } from 'vitest';
import {
	swrFromPowers,
	reflectedFor,
	needleCrossing,
	crossNeedleSvg,
	NEEDLE_POOL,
	CROSS_BOX,
	legToF0,
	sweepSwr,
	edges2to1,
	sweepSvg,
	voltmeterLoaded,
	ammeterLoaded
} from './measurements-meters';

describe('SWR from forward and reflected power', () => {
	it('gives the textbook values', () => {
		expect(swrFromPowers(90, 10)).toBeCloseTo(2, 9);
		expect(swrFromPowers(100, 4)).toBeCloseTo(1.5, 9);
		expect(swrFromPowers(40, 10)).toBeCloseTo(3, 9);
		expect(swrFromPowers(45, 20)).toBeCloseTo(5, 9);
		expect(swrFromPowers(40, 0)).toBe(1);
		expect(swrFromPowers(10, 10)).toBe(Infinity);
		expect(reflectedFor(90, 2)).toBeCloseTo(10, 9);
	});
});

describe('cross-needle meter', () => {
	it('puts every round exactly on its SWR curve, inside the drawn region and within the needles’ reach', () => {
		for (const p of NEEDLE_POOL) {
			expect(swrFromPowers(p.pf, p.pr), `${p.pf}/${p.pr}`).toBeCloseTo(p.swr, 9);
			const c = needleCrossing(p.pf, p.pr);
			expect(c.x, `${p.pf}/${p.pr} x`).toBeGreaterThan(CROSS_BOX.x0);
			expect(c.x, `${p.pf}/${p.pr} x`).toBeLessThan(CROSS_BOX.x1);
			expect(c.y, `${p.pf}/${p.pr} y`).toBeGreaterThan(CROSS_BOX.y0);
			expect(c.y, `${p.pf}/${p.pr} y`).toBeLessThan(CROSS_BOX.y1);
			expect(c.fromFwd).toBeLessThan(CROSS_BOX.fwdLen - 5);
			expect(c.fromRef).toBeLessThan(CROSS_BOX.refLen - 5);
		}
	});

	it('draws an accessible SVG with no e-notation', () => {
		const svg = crossNeedleSvg(90, 10, { showCrossing: true });
		expect(svg).toContain('role="img"');
		expect(svg).toMatch(/90 watts/);
		expect(svg).not.toMatch(/\d(\.\d+)?e[+-]\d/i);
		expect(svg).not.toMatch(/NaN/);
	});
});

describe('antenna analyser model', () => {
	it('matches the worked numbers', () => {
		const f0 = legToF0(19.95);
		expect(f0).toBeCloseTo(3584, 0);
		expect(sweepSwr(f0, f0)).toBeCloseTo(1.2, 5);
		expect(sweepSwr(3500, f0)).toBeGreaterThan(2.9);
		const e = edges2to1(f0);
		expect(e.lo).toBeGreaterThan(3530);
		expect(e.lo).toBeLessThan(3540);
		expect(e.hi).toBeGreaterThan(3628);
		expect(e.hi).toBeLessThan(3640);
	});
	it('three trims land the dip inside 3700–3760 kHz', () => {
		const ok = [19.25, 19.15, 19.05].map(legToF0);
		for (const f of ok) expect(f > 3700 && f < 3760, String(f)).toBe(true);
		expect(legToF0(19.35)).toBeLessThan(3700);
		expect(legToF0(18.95)).toBeGreaterThan(3760);
	});
	it('draws the sweep', () => {
		const svg = sweepSvg(3650);
		expect(svg).toContain('role="img"');
		expect(svg).not.toMatch(/NaN/);
	});
});

describe('meter loading', () => {
	it('voltmeter on a divider', () => {
		expect(voltmeterLoaded(10, 100e3, 200e3).shown).toBeCloseTo(4, 6);
		expect(voltmeterLoaded(10, 10e3, 200e3).error).toBeCloseTo(-0.0244, 3);
		expect(voltmeterLoaded(10, 100e3, 10e6).error).toBeGreaterThan(-0.01);
		expect(voltmeterLoaded(10, 1e6, 10e6).error).toBeLessThan(-0.04);
	});
	it('ammeter in series', () => {
		expect(ammeterLoaded(1.5, 10, 5).shown).toBeCloseTo(0.1, 9);
		expect(ammeterLoaded(1.5, 10, 0.05).error).toBeGreaterThan(-0.01);
		expect(ammeterLoaded(1.5, 10, 0.5).error).toBeLessThan(-0.04);
	});
});
