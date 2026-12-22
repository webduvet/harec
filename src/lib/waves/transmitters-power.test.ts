import { describe, it, expect } from 'vitest';
import {
	MODES,
	MODE_ORDER,
	envelope,
	envelopeMean,
	envelopeArea,
	envelopeStripsHtml,
	ENVELOPE_POINTS,
	pepFromPeak,
	averagePower,
	supplyPower,
	heatPower,
	supplyCurrent
} from './transmitters-power';

describe('transmitter power maths', () => {
	it('works out PEP from the crest voltage with rms, not peak', () => {
		expect(pepFromPeak(100)).toBeCloseTo(100, 9);
		expect(pepFromPeak(50)).toBeCloseTo(25, 9);
		expect(pepFromPeak(200)).toBeCloseTo(400, 9);
		// same as (0.707 × V)² ÷ R
		expect(pepFromPeak(60)).toBeCloseTo((Math.SQRT1_2 * 60) ** 2 / 50, 9);
	});

	it('multiplies PEP by the duty factors', () => {
		expect(averagePower(100, MODES.ssb.duty)).toBeCloseTo(20, 9);
		expect(averagePower(100, MODES.cw.duty)).toBeCloseTo(40, 9);
		expect(averagePower(100, MODES.rtty.duty)).toBeCloseTo(100, 9);
		expect(averagePower(100, MODES.ssb.duty, 0.5)).toBeCloseTo(10, 9);
		expect(averagePower(100, MODES.ft8.duty)).toBeCloseTo(42, 9);
	});

	it('splits supply power into RF and heat', () => {
		expect(supplyPower(100, 0.5)).toBeCloseTo(200, 9);
		expect(heatPower(100, 0.5)).toBeCloseTo(100, 9);
		expect(heatPower(100, 0.25)).toBeCloseTo(300, 9);
		expect(supplyPower(100, 0.8)).toBeCloseTo(125, 9);
		expect(supplyCurrent(100, 0.5)).toBeCloseTo(14.49, 2);
	});
});

describe('mode envelopes', () => {
	it('have the mode duty factor as their mean (within 0.5 %)', () => {
		for (const id of MODE_ORDER) {
			expect(envelope(id)).toHaveLength(ENVELOPE_POINTS);
			expect(Math.abs(envelopeMean(id) - MODES[id].duty) / MODES[id].duty, id).toBeLessThan(0.005);
		}
	});

	it('reach exactly PEP and never exceed it', () => {
		for (const id of MODE_ORDER) {
			expect(Math.max(...envelope(id)), id).toBeCloseTo(1, 9);
			expect(Math.min(...envelope(id)), id).toBeGreaterThanOrEqual(0);
		}
	});

	it('are the same every time (fixed seed: safe for server rendering)', () => {
		expect(
			envelopeArea(
				'ssb',
				100,
				(s) => s * 100,
				(w) => 100 - w
			)
		).toBe(
			envelopeArea(
				'ssb',
				100,
				(s) => s * 100,
				(w) => 100 - w
			)
		);
	});

	it('keeps SSB voice peaky: it spends little time near PEP', () => {
		const near = envelope('ssb').filter((v) => v > 0.8).length / ENVELOPE_POINTS;
		expect(near).toBeLessThan(0.1);
		const proc = envelope('ssb-proc').filter((v) => v > 0.8).length / ENVELOPE_POINTS;
		expect(proc).toBeGreaterThan(near);
	});

	it('draws the lesson figure without broken numbers', () => {
		const svg = envelopeStripsHtml();
		expect(svg.match(/<svg/g)).toHaveLength(2);
		expect(svg.match(/role="img"/g)).toHaveLength(2);
		expect(svg).not.toMatch(/NaN|undefined/);
		expect(svg).toContain('average 20 W');
		expect(svg).toContain('average 40 W');
	});
});
