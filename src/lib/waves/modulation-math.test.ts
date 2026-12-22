import { describe, it, expect } from 'vitest';
import {
	amEnvelope,
	amLines,
	amPowerShare,
	besselJ,
	bitRate,
	bitsPerSymbol,
	carson,
	cwBandwidthHz,
	cwMaxWpm,
	cwSpectrumDb,
	ditMs,
	fmIndex,
	fmLines,
	fmPowerWithin,
	keyedEnvelope,
	ssbHeard,
	ssbOnAir,
	toSymbols
} from './modulation-math';

describe('AM', () => {
	it('swings the envelope between 1 − m and 1 + m, cut off at zero when over-modulated', () => {
		expect(amEnvelope(0.5, 0.25)).toBeCloseTo(1.5);
		expect(amEnvelope(0.5, 0.75)).toBeCloseTo(0.5);
		expect(amEnvelope(1.5, 0.75)).toBe(0);
		expect(amEnvelope(1.5, 0.75, false)).toBeCloseTo(-0.5);
	});

	it('makes one pair of sidebands of height m/2 up to 100 %, and splatter beyond', () => {
		for (const m of [0, 0.25, 0.5, 1]) {
			const l = amLines(m);
			expect(l.carrier).toBeCloseTo(1, 6);
			expect(l.sidebands[0]).toBeCloseTo(m / 2, 6);
			expect(l.sidebands.slice(1).every((a) => a < 1e-6)).toBe(true);
		}
		const over = amLines(1.4);
		expect(over.sidebands[1]).toBeGreaterThan(0.03);
		expect(over.sidebands[2]).toBeGreaterThan(0.005);
	});

	it('puts two thirds of the power in the carrier at 100 %', () => {
		const p = amPowerShare(1);
		expect(p.carrier).toBeCloseTo(2 / 3, 4);
		expect(p.sidebands).toBeCloseTo(1 / 3, 4);
		expect(amPowerShare(0.5).sidebands).toBeCloseTo(0.125 / 1.125, 4);
		expect(amPowerShare(0).sidebands).toBe(0);
	});
});

describe('FM', () => {
	it('computes Bessel functions: known values and the carrier null at 2.405', () => {
		expect(besselJ(0, 0)).toBe(1);
		expect(besselJ(1, 0)).toBe(0);
		expect(besselJ(0, 1)).toBeCloseTo(0.7651977, 6);
		expect(besselJ(1, 1)).toBeCloseTo(0.4400506, 6);
		expect(besselJ(2, 5)).toBeCloseTo(0.0465651, 6);
		expect(Math.abs(besselJ(0, 2.4048))).toBeLessThan(1e-4);
		expect(besselJ(-1, 1.5)).toBeCloseTo(-besselJ(1, 1.5), 12);
	});

	it('conserves power: the squares of all lines add up to 1', () => {
		for (const x of [0.3, 0.83, 1.67, 5, 10, 16]) {
			let s = 0;
			for (let n = -60; n <= 60; n++) s += besselJ(n, x) ** 2;
			expect(s).toBeCloseTo(1, 6);
		}
	});

	it('spaces the lines one audio frequency apart, and Carson holds about 98 %', () => {
		const lines = fmLines(2.5, 3);
		expect(lines.find((l) => l.k === 0)!.offset).toBe(0);
		expect(lines.find((l) => l.k === 1)!.offset).toBe(3);
		expect(lines.find((l) => l.k === -2)!.offset).toBe(-6);
		expect(carson(2.5, 3)).toBe(11);
		expect(carson(5, 3)).toBe(16);
		expect(fmIndex(2.5, 3)).toBeCloseTo(0.833, 3);
		expect(fmPowerWithin(5, 1, carson(5, 1))).toBeGreaterThan(0.97);
		expect(fmPowerWithin(5, 1, 2 * 5)).toBeLessThan(fmPowerWithin(5, 1, carson(5, 1)));
	});
});

describe('SSB tuning', () => {
	const tones = [500, 1000, 1500];
	it('puts the tones below the carrier on LSB and above on USB', () => {
		expect(ssbOnAir(7_130_000, 'LSB', tones)).toEqual([7_129_500, 7_129_000, 7_128_500]);
		expect(ssbOnAir(14_250_000, 'USB', tones)).toEqual([14_250_500, 14_251_000, 14_251_500]);
	});

	it('hears the right pitches when tuned exactly', () => {
		const h = ssbHeard(7_130_000, 'LSB', tones, 7_130_000, 'LSB');
		expect(h.pitches).toEqual(tones);
		expect(h.offset).toBe(0);
		expect(h.inverted).toBe(false);
	});

	it('shifts every note by the tuning error', () => {
		const h = ssbHeard(14_250_000, 'USB', tones, 14_249_800, 'USB');
		expect(h.pitches).toEqual([700, 1200, 1700]);
		expect(h.offset).toBe(200);
		const low = ssbHeard(14_250_000, 'USB', tones, 14_250_100, 'USB');
		expect(low.offset).toBe(-100);
	});

	it('swaps high and low on the wrong sideband, and hears nothing outside the passband', () => {
		const inv = ssbHeard(7_130_000, 'LSB', tones, 7_128_000, 'USB');
		expect(inv.inverted).toBe(true);
		expect(inv.pitches).toEqual([1500, 1000, 500]);
		const none = ssbHeard(7_130_000, 'LSB', tones, 7_131_300, 'USB');
		expect(none.pitches.every((p) => p === null)).toBe(true);
		expect(none.inverted).toBe(false);
	});
});

describe('CW keying model', () => {
	it('matches the usual figures for bandwidth against rise time (within 15 %)', () => {
		const near = (v: number, want: number) => expect(Math.abs(v - want) / want).toBeLessThan(0.15);
		near(cwBandwidthHz(0.5), 1500);
		near(cwBandwidthHz(2), 400);
		near(cwBandwidthHz(20), 40);
		expect(cwBandwidthHz(6)).toBeLessThanOrEqual(150);
		expect(cwBandwidthHz(4)).toBeLessThanOrEqual(200);
	});

	it('draws a spectrum that is 0 dB in the middle and −30 dB at the bandwidth edge', () => {
		expect(cwSpectrumDb(0, 6)).toBe(0);
		expect(cwSpectrumDb(cwBandwidthHz(6) / 2, 6)).toBeCloseTo(-30, 6);
		expect(cwSpectrumDb(-cwBandwidthHz(2) / 2, 2)).toBeCloseTo(-30, 6);
		expect(cwSpectrumDb(5000, 20)).toBe(-80);
		expect(cwSpectrumDb(300, 1)).toBeGreaterThan(cwSpectrumDb(300, 6));
	});

	it('times dits and speeds', () => {
		expect(ditMs(20)).toBe(60);
		expect(cwMaxWpm(6)).toBe(50);
		expect(cwMaxWpm(20)).toBe(15);
	});

	it('shapes one key-down with smooth edges', () => {
		expect(keyedEnvelope(0, 60, 6)).toBe(0);
		expect(keyedEnvelope(3, 60, 6)).toBeCloseTo(0.5);
		expect(keyedEnvelope(30, 60, 6)).toBe(1);
		expect(keyedEnvelope(57, 60, 6)).toBeCloseTo(0.5);
		expect(keyedEnvelope(15, 30, 20)).toBeLessThan(1);
	});
});

describe('bits and symbols', () => {
	it('packs log2(M) bits into each symbol', () => {
		expect(bitsPerSymbol(2)).toBe(1);
		expect(bitsPerSymbol(4)).toBe(2);
		expect(bitsPerSymbol(8)).toBe(3);
		expect(bitRate(1200, 4)).toBe(2400);
		expect(bitRate(6.25, 8)).toBe(18.75);
		expect(bitRate(31.25, 2)).toBe(31.25);
	});

	it('reads groups of bits as symbol numbers', () => {
		expect(toSymbols('101101001110', 3)).toEqual([5, 5, 1, 6]);
		expect(toSymbols('011100', 2)).toEqual([1, 3, 0]);
		expect(toSymbols('101101001110', 1)).toHaveLength(12);
	});
});
