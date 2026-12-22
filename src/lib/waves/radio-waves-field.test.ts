import { describe, it, expect } from 'vitest';
import { psi, efield, contour, sampleGrid, extrema, circulation, voltageAt, currentAt } from './radio-waves-field';
import { makeRng } from '#lib/quiz/rng';

describe('dipole field helper', () => {
	it('the field runs along the contour lines of ψ (E · ∇ψ = 0)', () => {
		const r = makeRng(5);
		const h = 1e-6;
		for (let n = 0; n < 200; n++) {
			const x = 0.1 + r.next() * 1.6;
			const z = -1 + r.next() * 2;
			const ph = r.next() * 360;
			const gx = (psi(x + h, z, ph) - psi(x - h, z, ph)) / (2 * h);
			const gz = (psi(x, z + h, ph) - psi(x, z - h, ph)) / (2 * h);
			const { ex, ez } = efield(x, z, ph);
			const cos = (ex * gx + ez * gz) / (Math.hypot(ex, ez) * Math.hypot(gx, gz));
			expect(Math.abs(cos)).toBeLessThan(1e-4);
		}
	});

	it('E_x = −(1/x) ∂ψ/∂z and E_z = (1/x) ∂ψ/∂x (same field the stream function describes)', () => {
		const h = 1e-6;
		for (const [x, z, ph] of [
			[0.3, 0.2, 10],
			[1.1, -0.4, 200],
			[0.7, 0.9, 300]
		]) {
			const gx = (psi(x + h, z, ph) - psi(x - h, z, ph)) / (2 * h);
			const gz = (psi(x, z + h, ph) - psi(x, z - h, ph)) / (2 * h);
			const { ex, ez } = efield(x, z, ph);
			// same direction and the same ratio of components
			expect(ex * (gx / x) - ez * (-gz / x)).toBeCloseTo(0, 3);
			expect(Math.sign(ez)).toBe(Math.sign(gx));
		}
	});

	it('at greatest voltage (top end +) the field beside the middle of the wire points down, from + to −', () => {
		expect(voltageAt(90)).toBeCloseTo(1);
		expect(currentAt(90)).toBeCloseTo(0);
		const { ex, ez } = efield(0.03, 0, 90);
		expect(ez).toBeLessThan(0);
		expect(Math.abs(ex)).toBeLessThan(Math.abs(ez) * 1e-6);
		// half a cycle later the charges have swapped and so has the field
		expect(efield(0.03, 0, 270).ez).toBeGreaterThan(0);
	});

	it('far from the antenna the field strength falls as 1/r', () => {
		const peak = (x: number) => Math.max(...Array.from({ length: 360 }, (_, p) => Math.abs(efield(x, 0, p).ez)));
		expect(peak(5) / peak(10)).toBeCloseTo(2, 1);
		expect(peak(20) / peak(40)).toBeCloseTo(2, 2);
	});

	it('the pattern moves outwards by one wavelength per cycle', () => {
		for (const [x, z] of [
			[1, 0.3],
			[0.8, -0.5]
		]) {
			// far-field part: ψ(r + λ/8, t + 1/8 cycle) ≈ ψ(r, t) along a ray, apart from the small near-field term
			const r = Math.hypot(x, z);
			const s = (r + 0.125) / r;
			expect(psi(x * s, z * s, 45)).toBeCloseTo(psi(x, z, 0), 1);
		}
	});

	it('contours are finite, non-empty, and only appear where the grid crosses the level', () => {
		const g = sampleGrid((x, z) => (Math.hypot(x, z) < 0.05 ? NaN : psi(x, z, 30)), 0, 1.75, 90, -1, 1, 100);
		for (const L of [-0.5, 0.2, 0.8]) {
			const segs = contour(g, L);
			expect(segs.length).toBeGreaterThan(0);
			expect(segs.length % 4).toBe(0);
			for (const v of segs) expect(Number.isFinite(v)).toBe(true);
			// endpoints lie (nearly) on the level
			for (let i = 0; i < segs.length; i += 20) expect(psi(segs[i], segs[i + 1], 30)).toBeCloseTo(L, 1);
		}
	});

	it('finds detached loops and their direction of circulation', () => {
		const g = sampleGrid((x, z) => (Math.hypot(x, z) < 0.08 ? NaN : psi(x, z, 0)), 0, 1.75, 120, -1, 1, 120);
		const ex = extrema(g, 0.5);
		expect(ex.length).toBeGreaterThan(1);
		// loop centres on the equator, alternating in sign and direction, about half a wavelength apart
		const onEq = ex.filter((p) => Math.abs(p.z) < 0.05).sort((a, b) => a.x - b.x);
		expect(onEq.length).toBeGreaterThanOrEqual(2);
		expect(Math.sign(onEq[0].v)).not.toBe(Math.sign(onEq[1].v));
		expect(onEq[1].x - onEq[0].x).toBeCloseTo(0.5, 1);
		expect(circulation(onEq[0].x, 0, 0)).not.toBe(circulation(onEq[1].x, 0, 0));
	});

	it('the field on the middle line points opposite ways on the two sides of a loop', () => {
		// at phase 0 a loop with ψ ≈ +1 sits near x ≈ 0.97 λ: the field goes up on its near side and down on its far side
		expect(efield(0.8, 0, 0).ez).toBeGreaterThan(0);
		expect(efield(1.15, 0, 0).ez).toBeLessThan(0);
		expect(circulation(0.97, 0, 0)).toBe('cw');
	});
});
