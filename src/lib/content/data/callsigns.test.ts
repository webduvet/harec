import { describe, it, expect } from 'vitest';
import { makeRng } from '#lib/quiz/rng';
import {
	BROKEN_REASONS,
	PLACES,
	SPLITTER_CARDS,
	checkSections,
	diagnose,
	clean,
	isValid,
	randomBroken,
	randomValid,
	stationFrom,
	validSplits,
	type Place
} from './callsigns';

/** Which place does a call sign come from? Longest matching prefix wins (GM4… is Scotland, not England). */
function placeOf(call: string): Place | undefined {
	const c = clean(call);
	let best: { place: Place; len: number } | undefined;
	for (const place of PLACES)
		for (const f of place.forms)
			if (c.startsWith(f.pre) && /\d/.test(c[f.pre.length] ?? '') && (!best || f.pre.length > best.len)) best = { place, len: f.pre.length };
	return best?.place;
}

describe('call sign rules', () => {
	it('accepts correctly formed call signs, whatever the prefix shape', () => {
		for (const c of ['SP4KZ', '9H1QQ', 'K7A', 'S53A', 'EI4ABCD', '2E0ABC', 'MM0XYQ', 'HB9QK', 'EI3ØRBZ', '2E1ØAB']) expect(isValid(c), c).toBe(true);
	});

	it('finds the broken rule like a person would', () => {
		expect(diagnose('EI7AB3')).toBe('suffix-end');
		expect(diagnose('48KQ')).toBe('prefix');
		expect(diagnose('37QX')).toBe('prefix');
		expect(diagnose('OEKTV')).toBe('digit');
		expect(diagnose('SPABCD')).toBe('digit');
		expect(diagnose('SM5ABCDE')).toBe('suffix-long');
		expect(diagnose('K7ABCDE')).toBe('suffix-long');
		expect(diagnose('OZ7KLM2')).toBe('suffix-end');
		expect(diagnose('EI25KITE')).toBe('suffix-long');
		expect(diagnose('SP4KZ')).toBeNull();
	});

	it('explains each rule of a split', () => {
		const ok = checkSections('SP', '4', 'KZ');
		expect(ok.every((r) => r.ok)).toBe(true);
		const bad = checkSections('S', 'P4', 'KZ');
		expect(bad.map((r) => r.ok)).toEqual([true, false, true]);
		expect(checkSections('4', '8', 'KQ')[0].ok).toBe(false);
		expect(checkSections('EI', '7', 'AB3')[2].why).toMatch(/ends in a digit/);
	});

	it('has a fixed widget deck where valid cards split one way only and broken cards have one clear reason', () => {
		const valid = SPLITTER_CARDS.filter((c) => !c.bonus && isValid(c.call));
		const broken = SPLITTER_CARDS.filter((c) => !c.bonus && !isValid(c.call));
		expect(valid.length).toBeGreaterThanOrEqual(3);
		expect(broken.length).toBeGreaterThanOrEqual(3);
		for (const c of valid) expect(validSplits(c.call), c.call).toHaveLength(1);
		const reasons = broken.map((c) => diagnose(c.call));
		expect(new Set(reasons).size, 'three different broken reasons').toBe(broken.length);
		expect(isValid(SPLITTER_CARDS.find((c) => c.bonus)!.call)).toBe(false);
	});

	it('generates random valid and broken call signs on demand', () => {
		const r = makeRng(5);
		for (let i = 0; i < 500; i++) {
			expect(isValid(randomValid(r))).toBe(true);
			for (const { id } of BROKEN_REASONS) {
				const c = randomBroken(r, id);
				expect(diagnose(c), c).toBe(id);
				// "no digit" cards are a real prefix plus a letter that can't pass for a digit
				if (id === 'digit') expect(c, c).toMatch(/^[A-Z]{1,2}[AC-HJ-NP-RT-Y][A-Z]{2,3}$/);
			}
		}
	});
});

describe('prefixes', () => {
	it('places tiles on distinct squares', () => {
		const keys = PLACES.map((p) => `${p.col},${p.row}`);
		expect(new Set(keys).size).toBe(keys.length);
		expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length);
	});

	it('covers the 32 European table countries, 7 UK entities, USA and Canada', () => {
		expect(PLACES).toHaveLength(41);
	});

	it('generates stations that are valid and lead back to the right place', () => {
		const r = makeRng(9);
		for (let i = 0; i < 40; i++)
			for (const p of PLACES) {
				const call = stationFrom(r, p);
				expect(isValid(call), call).toBe(true);
				expect(placeOf(call)?.id, call).toBe(p.id);
			}
	});

	it('reads the UK second letter and number-first prefixes correctly', () => {
		expect(placeOf('GM4ABC')?.name).toBe('Scotland');
		expect(placeOf('M0ABC')?.name).toBe('England');
		expect(placeOf('MD0ABC')?.name).toBe('Isle of Man');
		expect(placeOf('2W0ABC')?.name).toBe('Wales');
		expect(placeOf('S53AB')?.name).toBe('Slovenia');
		expect(placeOf('SM5AB')?.name).toBe('Sweden');
		expect(placeOf('9H1AB')?.name).toBe('Malta');
		expect(placeOf('HB9AB')?.name).toBe('Switzerland');
		expect(placeOf('EJ7GT')?.name).toBe('Ireland');
		expect(placeOf('KD9QX')?.name).toBe('USA');
		expect(placeOf('CT1ABC')?.name).toBe('Portugal');
	});

	it('shows the table forms HB9 and CT7, the forms a visitor uses', () => {
		const pt = PLACES.find((p) => p.id === 'CT')!;
		expect([pt.shown, pt.visit]).toEqual(['CT7', 'CT7']);
		const ch = PLACES.find((p) => p.id === 'HB')!;
		expect([ch.shown, ch.visit]).toEqual(['HB9', 'HB9']);
	});
});
