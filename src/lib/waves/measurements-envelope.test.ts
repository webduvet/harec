import { describe, it, expect } from 'vitest';
import { envelope, envelopeSvg, clueText, cwDot, STD, DIAGNOSIS_OF, twoTone, isOverdriven, isSneaky, isLoudAndClean, randomCase, type EnvKind } from './measurements-envelope';
import { makeRng } from '../quiz/rng';

const sample = (kind: EnvKind) => {
	const e = envelope(STD(kind));
	return Array.from({ length: 2001 }, (_, i) => e(i / 2000));
};

describe('RF envelope shapes', () => {
	it('flat-topped two-tone is sliced; the healthy one reaches its full height', () => {
		const flat = sample('two-tone-flat');
		const good = sample('two-tone-good');
		expect(Math.max(...good)).toBeCloseTo(0.9, 2);
		expect(Math.max(...flat)).toBeLessThanOrEqual(0.9 * 0.95 + 1e-9);
		// a real flat stretch: many samples sit at the ceiling
		expect(flat.filter((v) => v > 0.9 * 0.95 - 1e-6).length).toBeGreaterThan(200);
	});
	it('two tones 1.2 kHz apart beat into 6 humps across the 5 ms screen', () => {
		const e = sample('two-tone-good');
		let humps = 0;
		for (let i = 1; i < e.length - 1; i++) if (e[i] > e[i - 1] && e[i] >= e[i + 1] && e[i] > 0.5) humps++;
		expect(humps).toBe(6);
	});
	it('over-processed SSB never rests; healthy SSB rests at zero between syllables', () => {
		expect(Math.min(...sample('ssb-overprocessed'))).toBeGreaterThan(0.4);
		expect(sample('ssb-good').filter((v) => v < 0.03).length).toBeGreaterThan(300);
	});
	it('clicky CW switches in under 1 ms; good CW takes several ms', () => {
		expect(cwDot(STD('cw-clicks')).edge).toBeLessThan(1);
		expect(cwDot(STD('cw-good')).edge).toBeGreaterThanOrEqual(4);
	});
	it('overmodulated AM is cut off; healthy AM keeps its carrier', () => {
		expect(sample('am-overmod').filter((v) => v === 0).length).toBeGreaterThan(200);
		expect(Math.min(...sample('am-good'))).toBeGreaterThan(0.1);
	});
	it('every kind and variant draws cleanly with a clue', () => {
		const r = makeRng(5);
		for (const kind of Object.keys(DIAGNOSIS_OF) as EnvKind[]) {
			for (let i = 0; i < 5; i++) {
				const c = randomCase(r, kind);
				const svg = envelopeSvg(c, { clue: true });
				expect(svg, kind).not.toMatch(/NaN|undefined/);
				expect(clueText(c).length, kind).toBeGreaterThan(20);
			}
		}
	});
});

describe('two-tone test model', () => {
	it('is clean at low drive and splatters when overdriven', () => {
		const low = twoTone(60);
		expect(low.squash).toBeLessThan(0.01);
		expect(low.worst).toBeLessThan(-45);
		const hot = twoTone(160);
		expect(isOverdriven(hot)).toBe(true);
		expect(hot.worst).toBeGreaterThan(-20);
	});
	it('5th-order products never vanish as the drive goes up past 100 %', () => {
		for (let d = 100; d <= 160; d += 2) {
			const fifth = Math.max(...twoTone(d).products.filter((p) => p.order === 5).map((p) => p.dB));
			expect(fifth, String(d)).toBeGreaterThan(-45);
		}
	});
	it('mission windows are each at least 4 slider steps wide', () => {
		const sneaky: number[] = [];
		const clean: number[] = [];
		const over: number[] = [];
		for (let d = 20; d <= 160; d++) {
			const r = twoTone(d);
			if (isSneaky(r)) sneaky.push(d);
			if (isLoudAndClean(r)) clean.push(d);
			if (isOverdriven(r)) over.push(d);
		}
		expect(sneaky.length).toBeGreaterThanOrEqual(4);
		expect(clean.length).toBeGreaterThanOrEqual(4);
		expect(over.length).toBeGreaterThanOrEqual(4);
		// the windows don't overlap
		expect(sneaky.some((d) => clean.includes(d))).toBe(false);
		expect(Math.max(...clean)).toBeLessThan(Math.min(...sneaky));
	});
});
