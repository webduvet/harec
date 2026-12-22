import { describe, it, expect } from 'vitest';
import { makeRng } from '../../quiz/rng';
import {
	IE,
	EXAM_IE,
	MOBILE_BANDS,
	MM_ALLOWED,
	MM_FORBIDDEN,
	POWER_STEPS,
	RIG_LAND,
	RIG_WATER,
	REPORT_ROUNDS,
	LOG_FIELDS,
	addDays,
	addMonth,
	bandById,
	checkReports,
	dbw,
	dealContacts,
	judge,
	minimalReports,
	parseTime,
	irishToUtc,
	hhmm,
	wattsText,
	weekday,
	type RigSetup,
	type Suffix
} from './licence-ie';

describe('Irish licence rules table (IRTS guide ch. 22)', () => {
	it('pins the numbers to the guide', () => {
		expect(IE).toMatchObject({ changeDays: 28, confirmYears: 5, specialEventMonths: 1, positionMinutes: 30, mmCapW: 10, mobileCapW: 50 });
		expect(EXAM_IE).toMatchObject({ questions: 60, perPart: 30, passPerPart: 18, hours: 2, b10: 3 });
		expect(EXAM_IE.passPerPart / EXAM_IE.perPart).toBeCloseTo(EXAM_IE.passPercent / 100);
	});

	it('has the land mobile power limits: 50 W, 4 m 25 W, upper 160 m 10 W, 60 m 15 W', () => {
		const caps = Object.fromEntries(MOBILE_BANDS.map((b) => [b.id, b.mobileCapW]));
		expect(caps['4']).toBe(25);
		expect(caps['160hi']).toBe(10);
		expect(caps['60']).toBe(15);
		for (const id of ['160lo', '80', '40', '30', '20', '17', '15', '12', '10', '6', '2', '70']) expect(caps[id], id).toBe(50);
	});

	it('allows /MM on 80, 40, 20, 17, 15, 12, 10 m and 2 m only', () => {
		expect(MM_ALLOWED).toEqual(['80 m', '40 m', '20 m', '17 m', '15 m', '12 m', '10 m', '2 m']);
		expect(MM_FORBIDDEN).toEqual(['160 m', '60 m', '30 m', '6 m', '4 m', '70 cm']);
	});

	it('writes powers in dBW as the licence does', () => {
		expect([10, 15, 25, 50, 100].map(dbw)).toEqual([10, 12, 14, 17, 20]);
		expect(wattsText(10).replace(/\u00a0/g, ' ')).toBe('10 W (10 dBW)');
		expect(wattsText(25).replace(/\u00a0/g, ' ')).toBe('25 W (≈ 14 dBW)');
		expect(wattsText(25)).not.toMatch(/\d W|\d dBW|≈ /); // no ordinary space inside a value
	});
});

describe('mobile rig scenarios', () => {
	// null = nothing chosen yet, which is how every situation starts
	const SUFFIXES: (Suffix | null)[] = [null, '', '/M', '/MM', '/P'];
	const allSetups = (): RigSetup[] =>
		SUFFIXES.flatMap((suffix) =>
			MOBILE_BANDS.flatMap((b) => POWER_STEPS.flatMap((power) => [false, true].map((asked) => ({ suffix, band: b.id, power, asked }))))
		);

	for (const s of [...RIG_LAND, ...RIG_WATER]) {
		it(`${s.mode}/${s.id} has exactly the intended legal answers`, () => {
			const setups = allSetups().filter(
				(x) => (!s.fixedBand || x.band === s.band) && (typeof s.power !== 'number' || x.power === s.power) && (s.mode === 'water' || !x.asked)
			);
			const passing = setups.filter((x) => judge(s, x, 'tx').pass);
			if (s.noGo) {
				expect(passing).toEqual([]);
				expect(judge(s, setups[0], 'off').pass).toBe(true);
				return;
			}
			expect(judge(s, setups[0], 'off').pass).toBe(false);
			expect(passing.length).toBeGreaterThan(0);
			expect(passing.every((p) => p.suffix !== null)).toBe(true);
			// one suffix, one power (the goal leaves no choice), and on water the skipper was asked
			expect(new Set(passing.map((p) => p.suffix)).size).toBe(1);
			expect(new Set(passing.map((p) => p.power)).size).toBe(1);
			if (s.mode === 'water') expect(passing.every((p) => p.asked)).toBe(true);
			if (s.band) expect(new Set(passing.map((p) => p.band))).toEqual(new Set([s.band]));
			else expect(passing.every((p) => bandById(p.band).mm)).toBe(true);
		});
	}

	it('starts with no suffix chosen, which is never legal', () => {
		const hill = RIG_LAND.find((s) => s.id === 'hill')!;
		const r = judge(hill, { suffix: null, band: '2', power: 5, asked: false }, 'tx');
		expect(r.pass).toBe(false);
		expect(r.rows.find((x) => x.rule === 'Suffix')!.ok).toBe(false);
		expect(judge(hill, { suffix: '', band: '2', power: 5, asked: false }, 'tx').pass).toBe(true);
	});

	it('explains a broken power limit with the number', () => {
		const car4 = RIG_LAND.find((s) => s.id === 'car-4m')!;
		const r = judge(car4, { suffix: '/M', band: '4', power: 50, asked: false }, 'tx');
		expect(r.pass).toBe(false);
		expect(r.rows.find((x) => x.rule === 'Power')!.text.replace(/\u00a0/g, ' ')).toContain('25 W');
	});
});

describe('position reports', () => {
	it('needs start, end and no gap over 30 minutes', () => {
		expect(REPORT_ROUNDS.map((r) => r.contacts.reduce((n, c) => n + minimalReports(c), 0))).toEqual([2, 4, 7]);
		const c = { call: 'X', start: 5, end: 80 };
		expect(checkReports([c], [5, 35, 65, 80])).toMatchObject({ ok: true, minimal: true });
		expect(checkReports([c], [5, 45, 80]).verdicts[0].longGaps).toEqual([[5, 45], [45, 80]]);
		expect(checkReports([c], [35, 65, 80]).verdicts[0].hasStart).toBe(false);
		const extra = checkReports([c], [5, 20, 35, 65, 80]);
		expect(extra.ok).toBe(true);
		expect(extra.minimal).toBe(false);
		expect(checkReports([c], [5, 35, 65, 80, 88])).toMatchObject({ ok: true, minimal: false, stray: [88] });
	});
});

describe('extra position-report rounds', () => {
	it('always fit inside 90 minutes, at least 7 minutes long and 5 minutes apart', () => {
		const calls = ['A1', 'B2', 'C3', 'D4', 'E5'];
		const bad: number[] = [];
		const sizes = new Set<number>();
		for (let seed = 1; seed <= 200000; seed++) {
			const cs = dealContacts(makeRng(seed), calls, 90);
			sizes.add(cs.length);
			const ok = cs.every((c, i) => c.start >= 0 && c.end <= 90 && c.end - c.start >= 7 && (i === 0 || c.start - cs[i - 1].end >= 5));
			if (!ok) bad.push(seed);
		}
		expect(bad).toEqual([]);
		expect([...sizes].sort()).toEqual([1, 2, 3]);
	});
});

describe('the log', () => {
	it('requires date, UTC times, band, mode, power and call sign; nothing else', () => {
		expect(LOG_FIELDS.filter((f) => f.required).map((f) => f.id)).toEqual(['call', 'date', 'band', 'time', 'mode', 'power']);
		expect(new Set(LOG_FIELDS.map((f) => f.id)).size).toBe(LOG_FIELDS.length);
	});
});

describe('dates and clocks', () => {
	it('counts 28 days, which is not the same as a month', () => {
		expect(addDays({ y: 2028, m: 3, d: 3 }, 28)).toEqual({ y: 2028, m: 3, d: 31 });
		expect(addMonth({ y: 2028, m: 3, d: 3 })).toEqual({ y: 2028, m: 4, d: 3 });
		expect(addDays({ y: 2027, m: 2, d: 10 }, 28)).toEqual({ y: 2027, m: 3, d: 10 });
		expect(weekday({ y: 2028, m: 3, d: 3 })).toBe(4); // a Friday
	});

	it('reads typed times and converts Irish time to UTC', () => {
		expect(['18:05', '1805', '18.05', '18 05', ' 18:05 UTC'].map(parseTime)).toEqual([1085, 1085, 1085, 1085, 1085]);
		expect(parseTime('25:00')).toBeNull();
		expect(parseTime('soon')).toBeNull();
		expect(hhmm(irishToUtc(19 * 60 + 5, true))).toBe('18:05');
		expect(hhmm(irishToUtc(19 * 60 + 5, false))).toBe('19:05');
	});
});
