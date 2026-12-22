import { describe, it, expect } from 'vitest';
import {
	BRIDGE_GOOD,
	BRIDGE_START,
	DIODE_IDS,
	IC_MAX,
	bjtSolve,
	bridgeHalf,
	bridgeVerdict,
	diodeBench,
	diodeOperatingPoint,
	diodeVoltage,
	transformer,
	type Bridge,
	type Corner
} from './components-models';

describe('diode bench', () => {
	it('sits in the 0.6–0.7 V region over the useful currents', () => {
		// 1 mA (mission 1) at the start of the shaded 0.6–0.7 V band, 40 mA (mission 2) at its end
		expect(diodeVoltage(1e-3)).toBeGreaterThan(0.59);
		expect(diodeVoltage(1e-3)).toBeLessThan(0.61);
		expect(diodeVoltage(40e-3)).toBeGreaterThan(0.69);
		expect(diodeVoltage(40e-3)).toBeLessThan(0.71);
		expect(diodeVoltage(0.1e-3)).toBeGreaterThan(0.5);
		expect(diodeVoltage(50e-3)).toBeLessThan(0.75);
	});

	it('balances the loop: supply = diode + resistor', () => {
		for (const v of [0.5, 1, 2, 4.7, 6]) {
			const { vd, i } = diodeOperatingPoint(v);
			expect(vd + i * 100).toBeCloseTo(v, 6);
		}
	});

	it('makes the missions reachable on a 0.05 V forward grid', () => {
		const grid = Array.from({ length: 121 }, (_, k) => Math.round(k * 5) / 100);
		const amps = grid.map((v) => diodeBench('forward', v, false).i * 1000);
		const firstMa = grid.filter((_, k) => amps[k] >= 1 && amps[k] < 2);
		expect(firstMa.length).toBeGreaterThan(0);
		expect(Math.min(...firstMa)).toBeLessThan(0.8);
		expect(grid.filter((_, k) => amps[k] >= 38 && amps[k] <= 42).length).toBeGreaterThan(1);
	});

	it('leaks a tiny current backwards, and breaks down past the PIV', () => {
		const r = diodeBench('reverse', 40, false);
		expect(r.blown).toBe(false);
		expect(r.i).toBeGreaterThan(1e-9);
		expect(r.i).toBeLessThan(1e-6);
		const b = diodeBench('reverse', 51, false);
		expect(b.blown).toBe(true);
		expect(b.i).toBeGreaterThan(0.4);
		// once blown, it conducts forward too, with almost no voltage across it
		const f = diodeBench('forward', 2, true);
		expect(f.vd).toBeLessThan(0.1);
	});
});

describe('transistor lab', () => {
	it('turns on near 0.6 V and keeps I_E = I_C + I_B', () => {
		const r = bjtSolve(0.56, 150);
		expect(r.vbe).toBeGreaterThan(0.5);
		expect(r.vbe).toBeLessThan(0.62);
		const s = bjtSolve(1.1, 150);
		expect(s.ie).toBeCloseTo(s.ic + s.ib, 12);
		expect(s.ic / s.ib).toBeCloseTo(150, 6);
	});

	it('lets every β reach the missions on a 0.01 V grid', () => {
		for (const beta of [80, 100, 120, 150, 200, 250, 300]) {
			const grid = Array.from({ length: 501 }, (_, k) => k / 100);
			const ic = grid.map((v) => bjtSolve(v, beta).ic * 1000);
			expect(ic.some((x) => x >= 0.5 && x <= 2), `first mA, β ${beta}`).toBe(true);
			expect(ic.some((x) => Math.abs(x - 30) <= 1), `30 mA, β ${beta}`).toBe(true);
			expect(bjtSolve(5, beta).saturated, `saturates, β ${beta}`).toBe(true);
			expect(bjtSolve(0, beta).ic).toBe(0);
		}
		expect(IC_MAX * 1000).toBeCloseTo(98.3, 1);
	});
});

describe('bridge rectifier', () => {
	const all: Bridge[] = [];
	const opts: Record<string, [Corner, Corner]> = { D1: ['L', 'T'], D2: ['R', 'T'], D3: ['L', 'B'], D4: ['R', 'B'] };
	for (let m = 0; m < 16; m++) {
		const b = {} as Bridge;
		DIODE_IDS.forEach((id, k) => (b[id] = opts[id][(m >> k) & 1]));
		all.push(b);
	}

	it('the textbook bridge gives full-wave, + at the top, two diodes per half', () => {
		expect(bridgeVerdict(BRIDGE_GOOD)).toBe('full');
		expect(bridgeHalf(BRIDGE_GOOD, 1)).toEqual({ short: false, load: 'TB', on: ['D1', 'D4'] });
		expect(bridgeHalf(BRIDGE_GOOD, 2)).toEqual({ short: false, load: 'TB', on: ['D2', 'D3'] });
	});

	it('starts with nothing conducting and nothing shorted', () => {
		expect(bridgeVerdict(BRIDGE_START)).toBe('nothing');
	});

	it('classifies all 16 ways of fitting the diodes', () => {
		const counts: Record<string, number> = {};
		for (const b of all) counts[bridgeVerdict(b)] = (counts[bridgeVerdict(b)] ?? 0) + 1;
		// one right way, one upside-down, two dead ends, and every other way shorts the winding
		expect(counts).toEqual({ full: 1, 'full-reversed': 1, nothing: 2, short: 12 });
	});

	it('flipping any one diode of a working bridge shorts the winding', () => {
		for (const id of DIODE_IDS) {
			const b = { ...BRIDGE_GOOD, [id]: opts[id].find((c) => c !== BRIDGE_GOOD[id])! };
			expect(bridgeVerdict(b), id).toBe('short');
		}
	});
});

describe('transformer', () => {
	it('follows the turns for V, the inverse for I and the square for Z', () => {
		const t = transformer(230, 460, 24, 12);
		expect(t.vs).toBeCloseTo(12, 6);
		expect(t.is).toBeCloseTo(1, 6);
		expect(t.ip).toBeCloseTo(24 / 460, 6);
		expect(t.vs * t.is).toBeCloseTo(230 * t.ip, 6);
		expect(t.kind).toBe('step-down');
		expect(transformer(70.7, 100, 300, 450).zp).toBeCloseTo(50, 6);
		expect(transformer(230, 100, 100, 50).kind).toBe('isolation');
		expect(transformer(12, 100, 200, 12, false).vs).toBe(0);
	});
});
