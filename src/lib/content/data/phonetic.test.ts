import { describe, it, expect } from 'vitest';
import {
	ALL_IMPOSTORS,
	CODE_LEGEND,
	DECODER_ROUNDS,
	DIGITS,
	IMPOSTORS,
	LETTERS,
	PLAIN_FRAGMENT,
	PLAIN_LEGEND,
	SPELLER_CALLS,
	findImpostor,
	hearBoth,
	isCodeWord,
	letterOfCodeWord,
	maskCodeWord,
	matches,
	sayWords,
	spellWords,
	stressHtml
} from './phonetic';
import { isValid } from './callsigns';

describe('spelling alphabet', () => {
	it('has 26 letters and 10 digits', () => {
		expect(LETTERS.map((l) => l.ch).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
		expect(DIGITS.map((d) => d.ch).join('')).toBe('0123456789');
	});

	it('spells and says a call sign, slashed zero included', () => {
		expect(spellWords('EI3Ø/M')).toEqual(['Echo', 'India', 'Three', 'Zero', 'slash', 'Mike']);
		expect(sayWords('Q9')).toEqual(['keh-BECK', 'NIN-er']);
		expect(stressHtml('keh-BECK')).toBe('keh-<b>BECK</b>');
		expect(stressHtml('ZE-RO')).toBe('<b>ZE</b>-<b>RO</b>');
	});

	it('has 3+ impostors per letter, each starting with that letter and none a real code word', () => {
		const real = new Set([...LETTERS.map((l) => l.word.toLowerCase()), ...DIGITS.map((d) => d.word.toLowerCase())]);
		for (const l of LETTERS) {
			const imps = IMPOSTORS[l.ch];
			expect(imps.length, l.ch).toBeGreaterThanOrEqual(3);
			for (const i of imps) expect(i.word[0], i.word).toBe(l.ch);
		}
		for (const i of ALL_IMPOSTORS) expect(real.has(i.word.toLowerCase()), i.word).toBe(false);
		expect(new Set(ALL_IMPOSTORS.map((i) => i.word)).size).toBe(ALL_IMPOSTORS.length);
	});

	it('accepts typed code words with common variant spellings', () => {
		expect(isCodeWord('a', ' alfa ')).toBe('exact');
		expect(isCodeWord('A', 'Alpha')).toBe('variant');
		expect(isCodeWord('X', 'xray')).toBe('variant');
		expect(isCodeWord('Q', 'Queen')).toBe(false);
		expect(isCodeWord('H', 'Hotel.')).toBe('exact');
		expect(isCodeWord('X', 'X-ray!')).toBe('exact');
	});

	it('recognises another letter’s code word and impostors typed in any case', () => {
		expect(letterOfCodeWord('bravo')?.ch).toBe('B');
		expect(letterOfCodeWord(' Juliet. ')?.ch).toBe('J');
		expect(letterOfCodeWord('Bob')).toBeUndefined();
		expect(findImpostor('zebra?')?.word).toBe('Zebra');
		expect(findImpostor('Hello')).toBeUndefined();
	});
});

describe('static on the line', () => {
	it('leaves every plain letter name ambiguous, judged by sound', () => {
		for (const l of LETTERS) {
			const f = PLAIN_FRAGMENT[l.ch];
			expect(l.name.startsWith(f.pre) && l.name.endsWith(f.post), `${l.ch} "${f.pre}▒${f.post}"`).toBe(true);
			expect(f.fits, l.ch).toContain(l.ch);
			expect(f.fits.length, l.ch).toBeGreaterThanOrEqual(2);
			// letters that leave the very same fragment share the very same group
			for (const m of LETTERS) {
				const g = PLAIN_FRAGMENT[m.ch];
				if (g.pre === f.pre && g.post === f.post) expect(g.fits, `${l.ch} ${m.ch}`).toBe(f.fits);
			}
		}
		// "e▒" is the short e of ef, el, em…, not "eye", "ee" or "eight"
		expect(PLAIN_FRAGMENT.F.fits).not.toMatch(/[EI8]/);
	});

	it('hits a digit with the same burst in both lanes, and a code word stays readable', () => {
		for (const share of [0.2, 0.45, 0.55, 0.6])
			for (const start of [0, 0.1, 0.3, 0.5, 0.7, 0.9, 0.99])
				for (const e of PLAIN_LEGEND) {
					const t = hearBoth(e.ch, share, start);
					expect(t.codeFits.map((x) => x.ch), `${e.ch} ${share} ${start}`).toEqual([e.ch]);
					expect(t.plainFits.some((x) => x.ch === e.ch), e.ch).toBe(true);
					if (/\d/.test(e.ch)) {
						expect(t.plain, `${e.ch} ${share} ${start}`).toEqual({ pre: t.code.pre.toLowerCase(), post: t.code.post.toLowerCase() });
						expect(t.plainFits).toHaveLength(1);
					} else expect(t.plainFits.length, e.ch).toBeGreaterThanOrEqual(2);
				}
	});

	it('masks code words so that exactly one word still fits', () => {
		for (const share of [0.2, 0.45, 0.55, 0.7])
			for (const start of [0, 0.3, 0.5, 0.9])
				for (const e of CODE_LEGEND) {
					const f = maskCodeWord(e.word, share, start);
					const m = matches(f, CODE_LEGEND);
					expect(m.map((x) => x.ch), `${e.word} ${share} ${start}`).toEqual([e.ch]);
					expect(f.pre.length + f.post.length, e.word).toBeLessThan(e.word.length);
				}
	});

	it('uses valid call signs in the fixed widget rounds', () => {
		for (const r of DECODER_ROUNDS) expect(isValid(r.call), r.call).toBe(true);
		for (const c of SPELLER_CALLS) expect(isValid(c), c).toBe(true);
		// round 1 hides just the first sound, like the plain-letter lane
		for (const ch of DECODER_ROUNDS[0].call) {
			const word = CODE_LEGEND.find((e) => e.ch === ch)!.word;
			expect(maskCodeWord(word, DECODER_ROUNDS[0].share, 0).pre).toBe('');
		}
	});
});
