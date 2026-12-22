import { describe, it, expect } from 'vitest';
import { shock, zoneOf, BODY_OHMS, HEART_MA } from './safety-shock';
import {
	pickFuse,
	rightFuse,
	clearOfBoundaries,
	ratingsFor,
	maxWatts,
	PLUG_FUSES,
	BLADE_FUSES,
	MAINS_POOL,
	DC_POOL,
	FIRST_SET,
	faultAmps
} from './safety-fuses';
import { levelsAt, neonGlow } from './safety-antenna';
import { fieldAt, reach, groundRatio, balconyRatio, houseRatio, pattern, LIMIT, unsafeGround } from './safety-exposure';

describe('shock model', () => {
	it('gives the numbers the lesson quotes', () => {
		expect(shock(30, 'wet', true, false).mA).toBeGreaterThanOrEqual(HEART_MA);
		expect(Math.round(shock(230, 'dry', true, false).mA)).toBe(77);
		expect(shock(12, 'dry', true, true).mA).toBeLessThan(1);
		expect(shock(230, 'wet', false, false).mA).toBe(0);
	});
	it('adds parallel paths and lowers resistance as voltage rises', () => {
		const one = shock(230, 'sweaty', true, false).mA;
		expect(shock(230, 'sweaty', true, true).mA).toBeCloseTo(2 * one);
		for (const skin of ['dry', 'sweaty', 'wet'] as const) {
			const r = BODY_OHMS[skin];
			expect(r[12]).toBeGreaterThanOrEqual(r[30]);
			expect(r[30]).toBeGreaterThanOrEqual(r[230]);
			expect(r[230]).toBeGreaterThanOrEqual(r[2500]);
		}
		// 12 V never reaches the heart threshold, whatever the skin
		for (const skin of ['dry', 'sweaty', 'wet'] as const) expect(shock(12, skin, true, true).mA).toBeLessThan(HEART_MA);
	});
	it('names the zones', () => {
		expect(zoneOf(0.05)).toBeNull();
		expect(zoneOf(0.3)?.short).toBe('not felt');
		expect(zoneOf(77)?.short).toBe('heart danger');
		expect(zoneOf(20)?.short).toBe('can’t let go');
	});
});

describe('fuses', () => {
	it('picks the lowest rating just above the draw', () => {
		expect(pickFuse(2.5, PLUG_FUSES)).toBe(3);
		expect(pickFuse(450 / 230, PLUG_FUSES)).toBe(3);
		expect(pickFuse(920 / 230, PLUG_FUSES)).toBe(5);
		expect(pickFuse(2000 / 230, PLUG_FUSES)).toBe(13);
		expect(pickFuse(22, BLADE_FUSES)).toBe(25);
		expect(pickFuse(20, PLUG_FUSES)).toBeNull();
	});
	it('gives the maximum powers at 230 V', () => {
		expect(maxWatts(3)).toBe(690);
		expect(maxWatts(5)).toBe(1150);
		expect(maxWatts(13)).toBe(2990);
	});
	it('keeps every appliance well away from a rating boundary', () => {
		for (const a of [...MAINS_POOL, ...DC_POOL]) {
			expect(clearOfBoundaries(a.amps, ratingsFor(a)), a.name).toBe(true);
			expect(rightFuse(a), a.name).toBeGreaterThan(a.amps);
			// the fault is twice the right fuse's rating: well over the device's draw, under twice any bigger fuse
			expect(faultAmps(a), a.name).toBe(rightFuse(a) * 2);
			expect(faultAmps(a), a.name).toBeGreaterThan(a.amps * 2);
		}
		expect(FIRST_SET.map(rightFuse)).toEqual([3, 5, 13, 3, 25]);
	});
});

describe('antenna voltage and current', () => {
	it('puts voltage at the ends of a dipole and current at the centre', () => {
		expect(levelsAt('dipole', 0).v).toBeCloseTo(1);
		expect(levelsAt('dipole', 1).v).toBeCloseTo(1);
		// low at the feed point, but not zero
		expect(levelsAt('dipole', 0.5).v).toBeGreaterThan(0);
		expect(levelsAt('dipole', 0.5).v).toBeLessThan(0.1);
		expect(levelsAt('dipole', 0.5).i).toBeCloseTo(1);
		expect(levelsAt('dipole', 0).i).toBeCloseTo(0);
	});
	it('puts voltage at the top of a quarter-wave vertical', () => {
		expect(levelsAt('vertical', 1).v).toBeCloseTo(1);
		expect(levelsAt('vertical', 0).v).toBeLessThan(0.1);
		expect(levelsAt('vertical', 0).i).toBeCloseTo(1);
	});
	it('only lights the neon at high voltage', () => {
		expect(neonGlow(0.2)).toBe(0);
		expect(neonGlow(levelsAt('dipole', 0.5).v)).toBe(0);
		expect(neonGlow(1)).toBe(1);
	});
});

describe('exposure model', () => {
	const all = (p: number, h: number) => Math.max(groundRatio(p, 'yagi', h), balconyRatio(p, 'yagi', h), houseRatio(p, 'yagi', h));
	const upstairs = (p: number, h: number) => Math.max(balconyRatio(p, 'yagi', h), houseRatio(p, 'yagi', h));
	it('halves the field when the distance doubles', () => {
		const a = fieldAt(100, 'yagi', 10, -3);
		const b = fieldAt(100, 'yagi', 20, -6);
		expect(b / a).toBeCloseTo(0.5);
	});
	it('has no big back lobe on the Yagi', () => {
		expect(pattern('yagi', Math.PI)).toBeLessThan(0.05);
		expect(pattern('yagi', 0)).toBe(1);
		expect(fieldAt(400, 'yagi', -10, 0)).toBeLessThan(fieldAt(400, 'yagi', 10, 0) / 4);
	});
	it('gives the vertical dipole its doughnut: strongest sideways, nothing straight up or down', () => {
		expect(pattern('dipole', 0)).toBeCloseTo(1);
		expect(pattern('dipole', Math.PI)).toBeCloseTo(1);
		expect(pattern('dipole', Math.PI / 2)).toBe(0);
		expect(pattern('dipole', Math.PI / 4)).toBeLessThan(0.5);
	});
	it('roughly matches the detailed modelling: 400 W reaches about 25 m, 50 W about 9 m', () => {
		expect(reach(400, 'yagi', 0)).toBeGreaterThan(23);
		expect(reach(400, 'yagi', 0)).toBeLessThan(27);
		expect(reach(50, 'yagi', 0)).toBeLessThan(10);
		expect(fieldAt(400, 'yagi', reach(400, 'yagi', 0), 0)).toBeCloseTo(LIMIT);
	});
	it('agrees with the 8 m example: ground over the limit at 400 W, nowhere at 50 W', () => {
		expect(groundRatio(400, 'yagi', 8)).toBeGreaterThan(1.05);
		expect(unsafeGround(400, 'yagi', 8).length).toBeGreaterThan(0);
		expect(all(50, 8)).toBeLessThan(0.95);
	});
	it('keeps the Yagi more of a ground hazard than the dipole at the same power and height', () => {
		for (const h of [6, 8, 10]) expect(groundRatio(400, 'yagi', h)).toBeGreaterThan(groundRatio(400, 'dipole', h));
		// the dipole is still over the limit near a low mast at 400 W
		expect(groundRatio(400, 'dipole', 4)).toBeGreaterThan(1.05);
	});
	it('makes each mission threshold clear (at least 5 % either side)', () => {
		// mission 1: the ground at 400 W, Yagi: unsafe at 9 m, safe from 10 m
		expect(groundRatio(400, 'yagi', 9)).toBeGreaterThan(1.05);
		for (let h = 10; h <= 14; h++) expect(groundRatio(400, 'yagi', h)).toBeLessThan(0.95);
		// mission 2: balcony and house too: still unsafe at 13 m, safe at 14 m
		expect(upstairs(400, 10)).toBeGreaterThan(1.05);
		expect(upstairs(400, 13)).toBeGreaterThan(1.05);
		expect(all(400, 14)).toBeLessThan(0.95);
		// mission 3: at 8 m, 50 W is the most on the list that keeps everyone safe
		expect(all(50, 8)).toBeLessThan(0.95);
		expect(all(100, 8)).toBeGreaterThan(1.05);
		// the starting state is unsafe everywhere that matters
		expect(groundRatio(400, 'yagi', 6)).toBeGreaterThan(1);
		expect(upstairs(400, 6)).toBeGreaterThan(1);
	});
});
