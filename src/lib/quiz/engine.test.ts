import { describe, it, expect } from 'vitest';
import { BANK, BANK_BY_ID } from './bank';
import { instantiate, grade, toPublic } from './instantiate';
import { makeRng } from './rng';
import { selectChapterQuiz, selectExam, selectReview } from './select';
import { estimate, readiness, sMeter } from './mastery';
import { nextStat } from './srs';
import { rankFor, streak } from './xp';
import { MODULES, BLUEPRINT, MODULE_BY_SLUG, prerequisites } from '#lib/content/modules';
import { parseNumber, readNumber, si, sci, sig, num } from './format';
import type { Instance } from './types';

/** The answer a perfect student would give. */
function perfect(inst: Instance) {
	switch (inst.type) {
		case 'mc':
			return inst.correct;
		case 'numeric':
			return inst.answer;
		case 'order':
			return inst.correctOrder;
		case 'match':
			return inst.mapping;
	}
}

describe('question bank', () => {
	it('has unique ids and known modules', () => {
		expect(BANK_BY_ID.size).toBe(BANK.length);
		for (const q of BANK) expect(MODULE_BY_SLUG.has(q.module), q.id).toBe(true);
	});

	it('every question instantiates, hides its answer, and grades its own solution as correct', () => {
		for (const def of BANK) {
			for (const seed of [1, 2, 3, 42, 999, 123456]) {
				for (const mode of ['practice', 'exam'] as const) {
					const inst = instantiate(def, seed, mode);
					expect(inst.prompt.length, def.id).toBeGreaterThan(5);
					expect(inst.explain.length, def.id).toBeGreaterThan(5);
					if (inst.type === 'mc') {
						expect(new Set(inst.choices).size, `${def.id} duplicate choices`).toBe(inst.choices.length);
						expect(inst.choices.length, def.id).toBeGreaterThanOrEqual(2);
					}
					if (inst.type === 'numeric') expect(Number.isFinite(inst.answer), def.id).toBe(true);
					if (mode === 'exam') expect(inst.type === 'numeric', `${def.id} exam must be closed`).toBe(false);
					expect(grade(inst, perfect(inst)).correct, `${def.id} seed ${seed} ${mode}`).toBe(true);
					const pub = JSON.stringify(toPublic(def, inst, 0));
					expect(pub).not.toContain('"correct"');
					expect(pub).not.toContain('"answer"');
					expect(pub).not.toContain('"mapping"');
				}
			}
		}
	}, 30_000);

	it('is deterministic per seed and varies across seeds for generators', () => {
		const def = BANK_BY_ID.get('el-ohm-current')!;
		expect(instantiate(def, 7)).toEqual(instantiate(def, 7));
		const prompts = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((s) => instantiate(def, s).prompt));
		expect(prompts.size).toBeGreaterThan(3);
	});

	it('wrong answers are graded wrong', () => {
		const inst = instantiate(BANK_BY_ID.get('qc-qrs-action')!, 5);
		if (inst.type !== 'mc') throw new Error('expected mc');
		expect(grade(inst, (inst.correct + 1) % inst.choices.length).correct).toBe(false);
		expect(grade(inst, null).correct).toBe(false);
	});
});

describe('selection', () => {
	const ctx = () => ({ now: Date.now(), rng: makeRng(1), stats: new Map(), mastery: new Map() });

	it('chapter quiz mixes in earlier modules without duplicates', () => {
		const picked = selectChapterQuiz(BANK, 'propagation', new Map([['electricity', 1]]), ctx(), { size: 12 });
		expect(picked).toHaveLength(12);
		expect(new Set(picked.map((q) => q.id)).size).toBe(12);
		const prior = picked.filter((q) => q.module === 'electricity').length;
		expect(prior).toBeGreaterThanOrEqual(3);
		expect(prior).toBeLessThanOrEqual(5);
	});

	it('chapter quiz with nothing studied stays in the module', () => {
		const picked = selectChapterQuiz(BANK, 'qcodes', new Map(), ctx());
		expect(picked.every((q) => q.module === 'qcodes')).toBe(true);
	});

	it('review only uses seen questions from studied modules, due first', () => {
		const now = Date.now();
		const stats = new Map([
			['qc-qrz', { box: 1, seen: 1, correct: 0, lastAt: now, dueAt: now - 1000 }],
			['el-conductor', { box: 3, seen: 3, correct: 3, lastAt: now, dueAt: now + 1e9 }]
		]);
		const picked = selectReview(BANK, new Set(['qcodes']), { ...ctx(), stats }, 5);
		expect(picked.map((q) => q.id)).toEqual(['qc-qrz']);
	});

	it('exam follows the blueprint and reports missing sections', () => {
		const { questions, missing } = selectExam(BANK, BLUEPRINT, makeRng(3));
		expect(questions.filter((q) => q.section === 'A7')).toHaveLength(4);
		expect(questions.filter((q) => q.section === 'B2')).toHaveLength(3);
		// every section has questions now, so nothing is missing
		expect(Object.values(missing).filter((n) => n > 0)).toEqual([]);
		for (const q of questions) expect(instantiate(q, 5, 'exam').type, q.id).toBe('mc');
		// a bank without any safety (A1) questions reports all five as missing
		const noA1 = selectExam(
			BANK.filter((q) => q.section !== 'A1'),
			BLUEPRINT,
			makeRng(3)
		);
		expect(noA1.missing.A1).toBe(5);
	});
});

describe('mastery & readiness', () => {
	it('estimate moves towards recent performance', () => {
		const mk = (correct: boolean, at: number) => ({ section: 'A3', module: 'electricity', correct, at });
		const good = estimate(Array.from({ length: 10 }, (_, i) => mk(true, i)));
		const bad = estimate(Array.from({ length: 10 }, (_, i) => mk(false, i)));
		expect(good.p).toBeGreaterThan(0.85);
		expect(bad.p).toBeLessThan(0.15);
		expect(sMeter(undefined).label).toBe('S0');
		expect(sMeter(good).label).toMatch(/S9/);
	});

	it('readiness: an unprepared student is unlikely to pass, a strong one likely', () => {
		const weak = readiness(new Map(), BLUEPRINT);
		expect(weak.passChance).toBeLessThan(0.01);
		const strong = readiness(
			new Map(Object.keys(BLUEPRINT).map((s) => [s, { p: 0.9, n: 20 }])),
			BLUEPRINT
		);
		expect(strong.passChance).toBeGreaterThan(0.95);
		expect(strong.A.expected).toBeCloseTo(27, 0);
	});
});

describe('spaced repetition, xp, misc', () => {
	it('promotes on correct and resets on wrong', () => {
		const now = 1_000_000;
		const a = nextStat(undefined, true, now);
		expect(a.box).toBe(1);
		const b = nextStat(a, true, now);
		expect(b.box).toBe(2);
		expect(b.dueAt).toBeGreaterThan(a.dueAt);
		const c = nextStat(b, false, now);
		expect(c.box).toBe(1);
		expect(c.dueAt - now).toBeLessThan(3_600_000);
	});

	it('ranks and streaks', () => {
		expect(rankFor(0).title).toBe('Short-wave Listener');
		expect(rankFor(350).title).toBe('Operator');
		expect(streak(['2026-12-19', '2026-12-20', '2026-12-21'], '2026-12-21')).toBe(3);
		expect(streak(['2026-12-19', '2026-12-20'], '2026-12-21')).toBe(2);
		expect(streak(['2026-12-18'], '2026-12-21')).toBe(0);
	});

	it('module graph is consistent', () => {
		for (const m of MODULES) for (const p of m.buildsOn) expect(MODULE_BY_SLUG.has(p), `${m.slug} → ${p}`).toBe(true);
		expect(prerequisites('operating')).toContain('regulations');
		expect(new Set(MODULES.map((m) => m.step)).size).toBe(MODULES.length);
	});

	it('number formatting and parsing', () => {
		expect(si(0.0047, 'A')).toBe('4.7 mA');
		expect(si(4700, 'Ω')).toBe('4.7 kΩ');
		expect(parseNumber(' 4,7 ')).toBe(4.7);
		expect(parseNumber('abc')).toBeNull();
		// Unicode minus, as written in the lessons and pasted from them
		expect(parseNumber('−6')).toBe(-6);
		expect(num(-6)).toBe('−6');
		// 3 × 7.05 is 21.149999… in binary: still rounds like the decimal 21.15
		expect(sig(3 * 7.05)).toBe(21.2);
		expect(sig(-21.15)).toBe(-21.2);
	});

	it('reads scientific notation in the forms students write it', () => {
		for (const t of ['0.0047', '4.7e-3', '4,7E−3', '4.7×10^-3', '4.7 x 10^-3', '4.7*10**-3', '4.7 × 10⁻³', '4.7·10⁻³', '.0047'])
			expect(parseNumber(t), t).toBeCloseTo(0.0047, 10);
		expect(parseNumber('10^6')).toBe(1e6);
		expect(parseNumber('10⁻¹²')).toBe(1e-12);
		expect(parseNumber('-1.5×10^3')).toBe(-1500);
		expect(parseNumber('3 300 000')).toBe(3300000);
		expect(parseNumber('1,000,000')).toBe(1e6);
		expect(parseNumber('12,500.5')).toBe(12500.5);
		expect(parseNumber('0,005')).toBe(0.005);
	});

	it('accepts the expected unit after the number, and no other', () => {
		expect(parseNumber('4.7 mA', 'mA')).toBe(4.7);
		expect(parseNumber('100 uF', 'µF')).toBe(100);
		expect(parseNumber('4.7 kohm', 'kΩ')).toBe(4.7);
		expect(parseNumber('7 khz', 'kHz')).toBe(7);
		expect(parseNumber('5 mW', 'MW')).toBeNull();
		expect(parseNumber('90°', 'degrees')).toBe(90);
		expect(parseNumber('×20')).toBe(20);
		expect(parseNumber('20x')).toBe(20);
		expect(readNumber('0.0047 A', 'mA').problem).toContain('number in mA');
	});

	it('says why an answer cannot be read instead of guessing', () => {
		expect(readNumber('').problem).toBe('');
		expect(readNumber('1,000').problem).toContain('thousands');
		expect(readNumber('4.7x10-3').problem).toContain('^');
		for (const t of ['abc', '4 7', '0x10', '1.2.3', '5e', '1e999']) {
			expect(parseNumber(t), t).toBeNull();
			expect(readNumber(t).problem, t).not.toBe('');
		}
		expect(sci(0.0142)).toBe('1.42 × 10⁻²');
		expect(sci(-9.9999e6)).toBe('−1 × 10⁷');
		expect(si(2e-15, 'F')).toBe('2 × 10⁻¹⁵ F');
	});

	it('exam options keep tidy 4-figure answers and whole numbers', () => {
		const opts = (answer: number, distractors: number[], unit = 'MHz') => {
			const inst = instantiate({ id: 'x', module: 'x', section: 'A3', difficulty: 1, type: 'numeric', prompt: 'p', answer, unit, distractors, explain: '' } as never, 1, 'exam');
			return inst.type === 'mc' ? inst.choices : [];
		};
		expect(opts(145.5, [36.375, 142.5, 72.75])).toContain('145.5 MHz');
		expect(opts(4, [1004, 500, 4000], 'mA')).toContain('1004 mA');
		expect(opts(145, [142.5, 72.5, 290])).toContain('142.5 MHz');
		expect(opts(16384, [8192, 32768, 196], 'levels')).toContain('16 384 levels');
		// a computed answer still shows 3 figures
		expect(opts(7.1176, [14.2, 3.56, 71.2])).toContain('7.12 MHz');
	});
});
