import { describe, it, expect } from 'vitest';
import { solve, reading, advice, lcd, MISSIONS, START, type BenchState } from './measurements-bench';

const st = (o: Partial<BenchState>): BenchState => ({ ...START, ...o });

describe('meter bench circuit', () => {
	it('works out the normal currents: 6 mA total, 2 mA in R2, 4 mA in R3', () => {
		const s = solve(st({}));
		expect(s.v.B).toBeCloseTo(6, 3);
		expect(s.iR1 * 1000).toBeCloseTo(6, 3);
		expect(s.iR2 * 1000).toBeCloseTo(2, 3);
		expect(s.iR3 * 1000).toBeCloseTo(4, 3);
		expect(s.iBatt * 1000).toBeCloseTo(6, 3);
	});

	it('gives the three mission readings', () => {
		const v = st({ mode: 'vdc', red: 'A', black: 'B' });
		expect(reading(v).digits).toBe('6.00');
		const a = st({ mode: 'ma', link: false, red: 'B', black: 'D' });
		expect(reading(a).digits).toBe('2.00');
		expect(reading(a).unit).toBe('mA');
		const o = st({ mode: 'ohm', power: false, link: false, red: 'D', black: 'C' });
		expect(reading(o).digits).toBe('3.00');
		expect(reading(o).unit).toBe('kΩ');
		for (const [m, s] of [
			[MISSIONS[0], v],
			[MISSIONS[1], a],
			[MISSIONS[2], o]
		] as const)
			expect(m.test(s, reading(s)), m.id).toBe(true);
	});

	it('shows a minus sign when the probes are swapped', () => {
		expect(reading(st({ mode: 'vdc', red: 'B', black: 'A' })).digits).toBe('−6.00');
		expect(MISSIONS[0].test(st({ mode: 'vdc', red: 'B', black: 'A' }), reading(st({ mode: 'vdc', red: 'B', black: 'A' })))).toBe(true);
	});

	it('blows the fuse when the ammeter goes across the battery', () => {
		const r = reading(st({ mode: 'ma', red: 'A', black: 'C' }));
		expect(r.kind).toBe('fuse');
		expect(r.blowsFuse).toBe(true);
		expect(Math.abs(r.value!)).toBeGreaterThan(10);
		const blown = reading(st({ mode: 'ma', red: 'B', black: 'D', link: false, fuse: false }));
		expect(blown.kind).toBe('fuse');
		expect(blown.blowsFuse).toBe(false);
	});

	it('reads about 12 mA when the ammeter shorts R1', () => {
		expect(reading(st({ mode: 'ma', red: 'A', black: 'B' })).digits).toBe('12.0');
	});

	it('does not call it shorting a part when the ammeter only bypasses R1 (link lifted, A–D)', () => {
		const s = st({ mode: 'ma', link: false, red: 'A', black: 'D' });
		expect(reading(s).digits).toBe('4.00');
		expect(advice(s, reading(s))?.text).toMatch(/way round R1/);
	});

	it('reads the in-circuit 1 kΩ (R2 ∥ R3) with the link fitted', () => {
		const r = reading(st({ mode: 'ohm', power: false, red: 'D', black: 'C' }));
		expect(r.digits).toBe('1.00');
		expect(r.unit).toBe('kΩ');
		expect(advice(st({ mode: 'ohm', power: false, red: 'D', black: 'C' }), r)?.text).toMatch(/parallel/);
	});

	it('a voltmeter in the gap reads about 7.2 V and stops the R2 current', () => {
		const s = st({ mode: 'vdc', link: false, red: 'B', black: 'D' });
		expect(reading(s).digits).toBe('7.20');
		expect(Math.abs(solve(s).iR2)).toBeLessThan(1e-6);
	});

	it('an ammeter across a fitted link reads almost nothing', () => {
		expect(reading(st({ mode: 'ma', red: 'B', black: 'D' })).digits).toBe('0.00');
	});

	it('shows a believable but wrong number for ohms on a live circuit, and OL on an open path', () => {
		// R1 is 1 kΩ, but the battery's voltage mixes into what the meter sees
		const live = reading(st({ mode: 'ohm', red: 'A', black: 'B' }));
		expect(live.kind).toBe('live');
		expect(live.digits).toBe('6.50');
		expect(live.unit).toBe('kΩ');
		expect(advice(st({ mode: 'ohm', red: 'A', black: 'B' }), live)?.kind).toBe('bad');
		expect(reading(st({ mode: 'ohm', red: 'B', black: 'A' })).kind).toBe('ol');
		// power off, link lifted: D is connected only through R2, A only through R1
		expect(reading(st({ mode: 'ohm', power: false, link: false, red: 'A', black: 'C' })).digits).toBe('2.50');
		expect(reading(st({ mode: 'ohm', power: false, red: 'A', black: null })).kind).toBe('ol');
	});

	it('explains why the volts reading is off while the link is still lifted', () => {
		const s = st({ mode: 'vdc', link: false, red: 'A', black: 'B' });
		expect(reading(s).digits).toBe('4.80');
		expect(MISSIONS[0].test(s, reading(s))).toBe(false);
		expect(advice(s, reading(s))?.text).toMatch(/link is still lifted/);
	});

	it('formats like a three-digit display', () => {
		expect(lcd(6)).toBe('6.00');
		expect(lcd(12)).toBe('12.0');
		expect(lcd(150)).toBe('150');
		expect(lcd(0.001)).toBe('0.00');
		expect(lcd(-7.2)).toBe('−7.20');
	});
});
