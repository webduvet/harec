import { describe, it, expect } from 'vitest';
import { ITU_BANDS, EXAM_BANDS, ituBandOf, CARD_POOL, DECK_1, DECK_2, AMATEUR_ITU, EM_REGIONS, freqText, lengthText } from './radio-waves-spectrum';
import { BANDS } from './bands';

describe('ITU bands', () => {
	it('run without gaps from 3 kHz to 3 THz, each ten times the one below', () => {
		expect(ITU_BANDS[0].lo).toBe(3e3);
		expect(ITU_BANDS.at(-1)!.hi).toBe(3e12);
		for (let i = 0; i < ITU_BANDS.length; i++) {
			expect(ITU_BANDS[i].hi / ITU_BANDS[i].lo).toBeCloseTo(10);
			if (i) expect(ITU_BANDS[i].lo).toBe(ITU_BANDS[i - 1].hi);
		}
		expect(EXAM_BANDS.map((b) => b.abbr)).toEqual(['LF', 'MF', 'HF', 'VHF', 'UHF']);
	});

	it('places frequencies in the right band', () => {
		expect(ituBandOf(1.85e6)!.abbr).toBe('MF');
		expect(ituBandOf(3e6)!.abbr).toBe('HF');
		expect(ituBandOf(29.7e6)!.abbr).toBe('HF');
		expect(ituBandOf(50e6)!.abbr).toBe('VHF');
		expect(ituBandOf(2.4e9)!.abbr).toBe('UHF');
		expect(ituBandOf(1e3)).toBeNull();
	});

	it('every card is in the band ituBandOf says, at least 2 % away from an edge, and labels are unique', () => {
		const edges = [...new Set(EXAM_BANDS.flatMap((b) => [b.lo, b.hi]))];
		for (const c of CARD_POOL) {
			const b = ituBandOf(c.f);
			expect(b && EXAM_BANDS.includes(b), c.label).toBe(true);
			for (const e of edges) expect(Math.abs(c.f / e - 1), c.label).toBeGreaterThan(0.02);
		}
		expect(new Set(CARD_POOL.map((c) => c.label)).size).toBe(CARD_POOL.length);
		expect(DECK_1).toHaveLength(8);
		expect(DECK_2).toHaveLength(8);
	});

	it('the amateur grouping matches the band data', () => {
		for (const a of AMATEUR_ITU) {
			const band = BANDS.find((b) => b.name === a.band)!;
			expect(band, a.band).toBeDefined();
			expect(ituBandOf(band.lo * 1e6)!.abbr, a.band).toBe(a.itu);
			expect(ituBandOf(band.hi * 1e6)!.abbr, a.band).toBe(a.itu);
		}
	});

	it('the spectrum regions are in order of frequency, with only the THF gap between microwaves and infrared', () => {
		for (let i = 1; i < EM_REGIONS.length; i++) {
			const [a, b] = [EM_REGIONS[i - 1], EM_REGIONS[i]];
			if (a.id === 'micro') {
				// microwaves end at 300 GHz; infrared starts where the radio spectrum ends, at 3 THz
				expect(a.hi).toBe(300e9);
				expect(b.lo).toBe(ITU_BANDS.at(-1)!.hi);
			} else expect(b.lo).toBe(a.hi);
		}
	});

	it('formats frequencies and lengths the way people write them', () => {
		expect(freqText(77.5e3)).toBe('77.5 kHz');
		expect(freqText(1.85e6)).toBe('1.85 MHz');
		expect(freqText(2.4e9)).toBe('2.4 GHz');
		expect(lengthText(2000)).toBe('2 km');
		expect(lengthText(0.7)).toBe('70 cm');
		expect(lengthText(40)).toBe('40 m');
	});
});
