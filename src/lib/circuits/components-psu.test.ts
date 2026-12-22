import { describe, it, expect } from 'vitest';
import { regulatorHeat, rippleRate, secondaryPeak, simulatePsu, stats, type PsuSettings } from './components-psu';

const base: PsuSettings = { mains: 230, rect: 'bridge', cap: 0.068, reg: false, load: 20 };
const ripple = (s: Partial<PsuSettings>) => stats(simulatePsu({ ...base, ...s }).dc).ripple;

describe('linear power supply', () => {
	it('peaks at 1.414 × the rms, minus the diode drops', () => {
		expect(secondaryPeak(230)).toBeCloseTo(25.46, 1);
		const half = stats(simulatePsu({ ...base, rect: 'half', cap: 0 }).dc);
		const bridge = stats(simulatePsu({ ...base, cap: 0 }).dc);
		expect(half.max).toBeCloseTo(25.46 - 0.7, 1);
		expect(bridge.max).toBeCloseTo(25.46 - 1.4, 1);
		expect(half.min).toBe(0);
	});

	it('ripples about I ÷ (2fC) with a bridge and about twice that with one diode', () => {
		const b = ripple({ cap: 0.068 });
		expect(b).toBeLessThan(20 / (100 * 0.068));
		expect(b).toBeGreaterThan(2);
		const h = ripple({ rect: 'half', cap: 0.068 });
		expect(h).toBeGreaterThan(1.6 * b);
		expect(rippleRate('half')).toBe(50);
		expect(rippleRate('bridge')).toBe(100);
	});

	it('meets "ripple under 3 V at 20 A" only with a bridge and the biggest capacitor', () => {
		const ok: string[] = [];
		for (const rect of ['half', 'bridge'] as const)
			for (const cap of [0, 0.0047, 0.022, 0.068]) if (ripple({ rect, cap }) < 3) ok.push(`${rect} ${cap}`);
		expect(ok).toEqual(['bridge 0.068']);
	});

	it('regulates to a rock-steady 13.8 V at low mains with enough headroom, and drops out without it', () => {
		const good = simulatePsu({ ...base, mains: 207, reg: true });
		const out = stats(good.out);
		expect(out.ripple).toBeLessThan(0.1);
		expect(out.avg).toBeCloseTo(13.8, 2);
		expect(regulatorHeat(good, { ...base, mains: 207, reg: true })).toBeGreaterThan(50);
		const poor = stats(simulatePsu({ ...base, mains: 207, cap: 0.022, reg: true }).out);
		expect(poor.ripple).toBeGreaterThan(0.1);
		// light load: almost no ripple even with a small capacitor
		expect(ripple({ cap: 0.022, load: 1 })).toBeLessThan(0.5);
	});
});
