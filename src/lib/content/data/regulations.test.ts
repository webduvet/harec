import { describe, it, expect } from 'vitest';
import {
	PLACES,
	FIRST_DECK,
	ON_AIR_FIRST,
	ON_AIR_POOL,
	BAND_STATUS,
	DESIGNATOR_TASKS,
	EURO_PREFIXES,
	NA_AREAS,
	NA_LOOKALIKES,
	NA_PREFIXES,
	PREFIX_FAMILIES,
	countryOf,
	familyOf,
	inSentence,
	knownAs,
	lookAlikes,
	parseDesignator,
	spoken,
	visitorCall
} from './regulations';
import { project, REGION_SHAPES, LAND, MAP_W, MAP_H } from './regulations-map';

describe('ITU Regions data', () => {
	it('has a first deck of 12 distinct places with enough traps', () => {
		expect(FIRST_DECK).toHaveLength(12);
		expect(new Set(FIRST_DECK).size).toBe(12);
		expect(PLACES.slice(0, 12).filter((p) => p.trap).length).toBeGreaterThanOrEqual(3);
		expect(new Set(PLACES.map((p) => p.name)).size).toBe(PLACES.length);
	});

	it('puts the classic traps in the right Region', () => {
		const r = (n: string) => PLACES.find((p) => p.name === n)!.region;
		expect([r('Kazakhstan'), r('Mongolia'), r('Iraq'), r('Siberia (Russia)')]).toEqual([1, 1, 1, 1]);
		expect(r('Iran')).toBe(3);
		expect(r('Greenland')).toBe(2);
	});

	it('places every dot on the map', () => {
		for (const p of PLACES) {
			const [x, y] = project(p.lon, p.lat);
			expect(x, p.name).toBeGreaterThan(10);
			expect(x, p.name).toBeLessThan(MAP_W - 10);
			expect(y, p.name).toBeGreaterThan(10);
			expect(y, p.name).toBeLessThan(MAP_H - 10);
		}
		expect(LAND.startsWith('M')).toBe(true);
		for (const k of [1, 2, 3] as const) expect(REGION_SHAPES[k]).toMatch(/^M[\d.]+ [\d.-]+L/);
	});
});

describe('on-air rules', () => {
	it('has a full first round and a pool with both verdicts', () => {
		expect(ON_AIR_FIRST).toHaveLength(10);
		for (const set of [ON_AIR_FIRST, ON_AIR_POOL]) {
			expect(set.some((c) => c.ok)).toBe(true);
			expect(set.some((c) => !c.ok)).toBe(true);
		}
		expect(ON_AIR_POOL.length).toBeGreaterThanOrEqual(6);
	});
});

describe('band status', () => {
	it('has exactly the four secondary bands of the Irish licence', () => {
		expect(BAND_STATUS.filter((b) => b.secondary).map((b) => b.mhz)).toEqual(['5', '10', '50', '70']);
	});
});

describe('emission designators', () => {
	it('parses and reads the three characters', () => {
		expect(parseDesignator('j3e')?.map((o) => o.s).join('')).toBe('J3E');
		expect(parseDesignator('X3E')).toBeNull();
		expect(parseDesignator('J3')).toBeNull();
		expect(parseDesignator('A1A')![2].long).toContain('Morse');
		expect(knownAs('J3E')).toBe('SSB voice');
		expect(knownAs('G3E')).toBeNull();
	});

	it('every task description has a valid answer', () => {
		for (const t of DESIGNATOR_TASKS) expect(parseDesignator(t.code), t.code).not.toBeNull();
		expect(new Set(DESIGNATOR_TASKS.map((t) => t.text)).size).toBe(DESIGNATOR_TASKS.length);
	});
});

describe('prefixes and visitor call signs', () => {
	it('has the 32 European prefixes, each in at most one family', () => {
		expect(EURO_PREFIXES).toHaveLength(32);
		const all = PREFIX_FAMILIES.flat();
		expect(new Set(all).size).toBe(all.length);
		for (const p of all) expect(EURO_PREFIXES.some((e) => e.prefix === p), p).toBe(true);
		expect(familyOf('OZ')).not.toContain('OZ');
		expect(familyOf('OZ')).toContain('OE');
	});

	it('has look-alike families big enough for three wrong answers', () => {
		for (const p of EURO_PREFIXES) expect(familyOf(p.prefix).length, p.prefix).toBeGreaterThanOrEqual(3);
		// the prize sprint leaves Ireland out: still three look-alikes for every other prefix
		for (const p of EURO_PREFIXES.filter((e) => e.prefix !== 'EI')) expect(lookAlikes(p.prefix).filter((x) => x !== 'EI').length, p.prefix).toBeGreaterThanOrEqual(3);
	});

	it('gives every North American prefix look-alikes from other countries, all different', () => {
		for (const p of NA_PREFIXES) {
			const wrong = NA_LOOKALIKES[p.prefix];
			expect(wrong.length, p.prefix).toBeGreaterThanOrEqual(3);
			const countries = wrong.map((x) => countryOf(x));
			for (const c of countries) expect(c, p.prefix).not.toBeNull();
			expect(countries, p.prefix).not.toContain(p.country);
			expect(new Set(countries).size, p.prefix).toBe(countries.length);
		}
		expect(countryOf('MW')).toBe('Wales');
		expect(countryOf('K')).toBe('USA');
		expect(inSentence(NA_PREFIXES[0])).toBe('the USA');
		expect(inSentence(EURO_PREFIXES.find((p) => p.prefix === 'PA')!)).toBe('the Netherlands');
		for (const a of NA_AREAS) expect(a.code.startsWith(a.country === 'USA' ? 'W' : 'VE'), a.place).toBe(true);
	});

	it('builds and speaks a visitor call sign', () => {
		expect(visitorCall('DL', 'EI6XYZ')).toBe('DL/EI6XYZ');
		expect(spoken('DL/EI6XYZ')).toBe('D L slash E I 6 X Y Z');
	});
});
