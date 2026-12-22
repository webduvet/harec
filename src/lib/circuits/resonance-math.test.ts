import { describe, it, expect } from 'vitest';
import {
	xl,
	xc,
	fres,
	capFor,
	addUp,
	reciprocal,
	coilInductance,
	ladderGain,
	boardVerdict,
	classify,
	tunedGain,
	bandwidth,
	crystalGain,
	widthAt,
	oscillator,
	riseFraction,
	type Board,
	type Part,
	type OscSetup
} from './resonance-math';

const close = (a: number, b: number, rel = 0.01) => expect(Math.abs(a - b) / Math.abs(b)).toBeLessThan(rel);

describe('reactance and resonance', () => {
	it('matches the worked examples in the lesson', () => {
		close(xl(7e6, 2e-6), 88, 0.005);
		close(xc(7e6, 100e-12), 227, 0.005);
		close(fres(2e-6, 250e-12), 7.12e6, 0.002);
		close(fres(10e-6, 100e-12), 5.03e6, 0.002);
		close(xl(7.1e6, 0.9e-6), 40, 0.01);
	});
	it('X_L rises and X_C falls with frequency; 0 Hz is the limit', () => {
		expect(xl(2e6, 1e-6)).toBeCloseTo(2 * xl(1e6, 1e-6), 9);
		expect(xc(2e6, 1e-9)).toBeCloseTo(xc(1e6, 1e-9) / 2, 9);
		expect(xl(0, 1e-6)).toBe(0);
		expect(xc(0, 1e-9)).toBe(Infinity);
	});
	it('X_L equals X_C at the resonant frequency', () => {
		const L = 8e-6;
		const C = capFor(7.1e6, L);
		close(fres(L, C), 7.1e6, 1e-9);
		close(xl(7.1e6, L), xc(7.1e6, C), 1e-9);
	});
	it('the tuning dial reaches every station with its two coils', () => {
		for (const [f, L] of [
			[3.65e6, 2e-6],
			[7.1e6, 2e-6],
			[14.2e6, 2e-6],
			[7.1e6, 8e-6]
		]) {
			const C = capFor(f, L);
			expect(C).toBeGreaterThan(50e-12);
			expect(C).toBeLessThan(1000e-12);
		}
	});
	it('combines like resistors (L) and the other way round (C)', () => {
		close(addUp([4.7, 10]), 14.7);
		close(reciprocal([30, 60]), 20);
		close(reciprocal([100, 400]), 80);
	});
});

describe('coil lab', () => {
	const start = { turns: 10, diameterCm: 2, winding: 'tight', core: 'air' } as const;
	it('starts near 2.07 µH', () => close(coilInductance(start), 2.07e-6, 0.01));
	it('more turns, wider and tighter all raise L; ferrite raises, brass lowers', () => {
		const L0 = coilInductance(start);
		expect(coilInductance({ ...start, turns: 20 })).toBeGreaterThan(L0);
		expect(coilInductance({ ...start, diameterCm: 3 })).toBeGreaterThan(L0);
		expect(coilInductance({ ...start, winding: 'spaced' })).toBeLessThan(L0);
		expect(coilInductance({ ...start, core: 'ferrite' })).toBeGreaterThan(2 * L0);
		expect(coilInductance({ ...start, core: 'brass' })).toBeLessThan(L0);
		// without ferrite you cannot double L while keeping 10 turns (the mission wants the core)
		expect(coilInductance({ ...start, diameterCm: 3 })).toBeLessThan(2 * L0);
	});
	it('the current rises 63 % in one time constant', () => close(riseFraction(1, 1), 0.632, 0.002));
});

describe('filter bench', () => {
	const v = (b: Board) => boardVerdict(b);
	it('an empty board passes everything untouched', () => {
		for (const f of [0.5e6, 7e6, 100e6]) close(ladderGain({}, f), 1, 1e-9);
		expect(v({})).toBe('none');
	});
	it('single parts in line or across', () => {
		expect(v({ S1: 'coil' })).toBe('low-pass');
		expect(v({ P1: 'cap' })).toBe('low-pass');
		expect(v({ S1: 'cap' })).toBe('high-pass');
		expect(v({ P1: 'coil' })).toBe('high-pass');
		expect(v({ S1: 'res' })).toBe('none');
	});
	it('reproduces the table of LC circuits in series and across the load', () => {
		expect(v({ S1: 'seriesLC' })).toBe('band-pass');
		expect(v({ P1: 'seriesLC' })).toBe('band-stop');
		expect(v({ S1: 'parallelLC' })).toBe('band-stop');
		expect(v({ P1: 'parallelLC' })).toBe('band-pass');
		// each tuned circuit does its job at 7 MHz
		expect(ladderGain({ S1: 'seriesLC' }, 7e6)).toBeGreaterThan(0.9);
		expect(ladderGain({ P1: 'seriesLC' }, 7e6)).toBeLessThan(0.1);
		expect(ladderGain({ S1: 'parallelLC' }, 7e6)).toBeLessThan(0.1);
		expect(ladderGain({ P1: 'parallelLC' }, 7e6)).toBeGreaterThan(0.9);
	});
	it('RC, Pi and T filters', () => {
		expect(v({ S1: 'res', P1: 'cap' })).toBe('low-pass');
		expect(v({ S1: 'cap', P1: 'res' })).toBe('high-pass');
		expect(v({ P0: 'cap', S1: 'coil', P1: 'cap' })).toBe('low-pass');
		expect(v({ P0: 'coil', S1: 'cap', P1: 'coil' })).toBe('high-pass');
		expect(v({ S1: 'coil', P1: 'cap', S2: 'coil' })).toBe('low-pass');
		expect(v({ S1: 'cap', P1: 'coil', S2: 'cap' })).toBe('high-pass');
		expect(v({ S1: 'seriesLC', P1: 'parallelLC', S2: 'seriesLC' })).toBe('band-pass');
		expect(v({ P0: 'parallelLC', S1: 'seriesLC', P1: 'parallelLC' })).toBe('band-pass');
	});
	it('never amplifies, and gives a verdict for every board', () => {
		const parts: Part[] = ['empty', 'coil', 'cap', 'res', 'seriesLC', 'parallelLC'];
		for (const a of parts)
			for (const b of parts)
				for (const c of parts) {
					const board: Board = { P0: a, S1: b, P1: c };
					for (const f of [0.5e6, 3e6, 7e6, 20e6, 100e6]) expect(ladderGain(board, f)).toBeLessThanOrEqual(1.0001);
					expect(typeof v(board)).toBe('string');
				}
	});
	it('a lossy filter still classifies by its own peak', () => {
		expect(classify((f) => (f < 5e6 ? 0.5 : 0.05))).toBe('low-pass');
	});
});

describe('Q, bandwidth and crystals', () => {
	it('the half-power points are B = f/Q apart', () => {
		const f0 = 7.1e6;
		for (const Q of [20, 71, 100, 400]) {
			const w = widthAt((off) => tunedGain(f0 + off, f0, Q), Math.SQRT1_2, 2e6)!;
			close(w, bandwidth(f0, Q), 0.01);
		}
	});
	it('the QSharpener missions have the numbers the text promises', () => {
		const f0 = 7.1e6;
		// neighbour 40 kHz away drops below half power once Q is about 89
		expect(tunedGain(f0 + 40e3, f0, 85)).toBeGreaterThan(Math.SQRT1_2);
		expect(tunedGain(f0 + 40e3, f0, 92)).toBeLessThan(Math.SQRT1_2);
		// even the best coil (Q 400) leaves a neighbour 5 kHz away strong
		expect(tunedGain(f0 + 5e3, f0, 400)).toBeGreaterThan(0.85);
		// the crystal filter passes the voice and drops that neighbour
		expect(crystalGain(1.2e3, 2.7e3)).toBeGreaterThan(0.8);
		expect(crystalGain(5e3, 2.7e3)).toBeLessThan(0.01);
		close(crystalGain(1.35e3, 2.7e3), Math.SQRT1_2, 1e-6);
	});
});

describe('oscillator', () => {
	const base: OscSetup = { gain: 2.5, inStep: true, filter: 'lc', overtone: 1, temp: 15 };
	it('needs in-step feedback and a loop gain of at least 1', () => {
		expect(oscillator({ ...base, inStep: false }).state).toBe('cancelled');
		expect(oscillator({ ...base, gain: 1.5 }).state).toBe('dies');
		expect(oscillator(base).state).toBe('clean');
		expect(oscillator({ ...base, gain: 8 }).state).toBe('distorted');
		expect(oscillator({ ...base, filter: 'none' }).state).toBe('wild');
	});
	it('LC drifts kilohertz when warmed by 20 °C; a crystal stays within 100 Hz', () => {
		close(oscillator({ ...base, temp: 35 }).drift, -7000, 1e-6);
		expect(Math.abs(oscillator({ ...base, filter: 'crystal', temp: 35 }).drift)).toBeLessThan(100);
		close(oscillator({ ...base, filter: 'crystal', overtone: 3 }).f!, 21e6, 1e-9);
	});
});
