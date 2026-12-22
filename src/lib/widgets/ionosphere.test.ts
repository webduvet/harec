import { describe, it, expect } from 'vitest';
import { trace, layers, muf, rayPoints, hopPoints, skipDistanceKm, groundWaveKm } from './ionosphere';

const day = (solar = 0.5) => ({ day: true, solar });
const night = (solar = 0.5) => ({ day: false, solar });

describe('ionosphere teaching model', () => {
	it('MUF for a low-angle F2 hop is roughly 3 × foF2', () => {
		const f2 = layers(day()).find((l) => l.name === 'F2')!;
		const ratio = muf(f2, 0) / f2.fo;
		expect(ratio).toBeGreaterThan(2.8);
		expect(ratio).toBeLessThan(3.6);
	});

	it('20 m reaches DX by day, with a first hop of a few thousand km', () => {
		const t = trace(14, 10, day());
		expect(t.outcome).toBe('reflected');
		expect(t.layer?.name).toBe('F2');
		expect(t.hops[0].landKm).toBeGreaterThan(2000);
		expect(t.hops[0].landKm).toBeLessThan(4000);
		expect(t.hops.some((h) => h.landKm > 3000)).toBe(true);
	});

	it('160 m and low-angle 80 m are absorbed by the daytime D layer, but fine at night', () => {
		expect(trace(1.8, 20, day()).outcome).toBe('absorbed');
		expect(trace(3.5, 20, day()).outcome).toBe('absorbed');
		expect(trace(3.5, 20, night()).outcome).toBe('reflected');
	});

	it('high bands escape at night near solar minimum, and open by day near maximum', () => {
		expect(trace(14, 5, night(0.1)).outcome).toBe('escaped');
		expect(trace(28, 5, day(0.1)).outcome).toBe('escaped');
		expect(trace(28, 5, day(1)).outcome).toBe('reflected');
		expect(trace(50, 5, day(0.5)).outcome).toBe('escaped');
	});

	it('steeper angles give shorter hops (and can escape where low angles do not)', () => {
		const low = trace(7, 5, night());
		const high = trace(7, 40, night());
		expect(low.hops[0].landKm).toBeGreaterThan(high.hops[0]?.landKm ?? 0);
		expect(trace(14, 60, day()).outcome).toBe('escaped');
	});

	it('skip distance: none below the critical frequency, hundreds of km above it, null above every MUF', () => {
		expect(skipDistanceKm(3.65, night())!).toBeLessThan(groundWaveKm(3.65));
		const km = skipDistanceKm(14.2, day())!;
		expect(km).toBeGreaterThan(500);
		expect(km).toBeLessThan(trace(14.2, 10, day()).hops[0].landKm);
		expect(skipDistanceKm(144.3, day())).toBeNull();
	});

	it('geometry helpers produce rays that climb to the requested height and land back on the ground', () => {
		const up = rayPoints(0, 10, 300);
		expect(up[0][1]).toBeCloseTo(0, 5);
		expect(up.at(-1)![1]).toBeCloseTo(300, 3);
		const t = trace(14, 10, day());
		const pts = hopPoints(t.hops[0], 10);
		expect(pts.at(-1)![0]).toBeCloseTo(t.hops[0].landKm, 0);
		expect(pts.at(-1)![1]).toBeCloseTo(0, 3);
	});
});
