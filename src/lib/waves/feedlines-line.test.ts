import { describe, it, expect } from 'vitest';
import {
	autoTune,
	CABLES,
	cmCurrent,
	coaxZ0,
	cx,
	gammaOf,
	iEnvelope,
	ledgerEnd,
	ledgerStart,
	ledgerTrip,
	lineInput,
	lineLossDb,
	meterReadings,
	reflectedShare,
	swrAtInput,
	swrOfGamma,
	swrResistive,
	swrZ,
	tNetworkSwr,
	totalLossDb,
	travelling,
	twinZ0,
	vEnvelope,
	type CmBand,
	type Knobs,
	type Cx,
	TUNER_BANDS,
	TUNER_COAX_M
} from './feedlines-line';


describe('reflection and SWR', () => {
	it('gives the SWR of resistive loads on 50 Ω', () => {
		expect(swrResistive(100)).toBe(2);
		expect(swrResistive(25)).toBe(2);
		expect(swrResistive(75)).toBeCloseTo(1.5, 9);
		expect(swrResistive(450)).toBe(9);
		for (const R of [10, 25, 75, 100, 450]) expect(swrOfGamma(gammaOf(R))).toBeCloseTo(swrResistive(R), 9);
		expect(swrOfGamma(gammaOf(Infinity))).toBe(Infinity);
		expect(swrOfGamma(gammaOf(0))).toBe(Infinity);
	});

	it('reflects the textbook shares of the power', () => {
		expect(reflectedShare(1)).toBe(0);
		expect(reflectedShare(1.5)).toBeCloseTo(0.04, 9);
		expect(reflectedShare(2)).toBeCloseTo(1 / 9, 9);
		expect(reflectedShare(3)).toBeCloseTo(0.25, 9);
	});

	it('draws a standing wave whose max ÷ min is the SWR, peaks half a wavelength apart', () => {
		const g = gammaOf(100);
		const xs = Array.from({ length: 1001 }, (_, i) => (i / 1000) * 1.25);
		const v = xs.map((d) => vEnvelope(g, d, 100));
		expect(Math.max(...v)).toBeCloseTo(133.33, 1);
		expect(Math.min(...v)).toBeCloseTo(66.67, 1);
		expect(Math.max(...v) / Math.min(...v)).toBeCloseTo(2, 3);
		// R above Z0: voltage peak at the load, the next one ½ λ back, a dip ¼ λ back
		expect(vEnvelope(g, 0)).toBeCloseTo(vEnvelope(g, 0.5), 9);
		expect(vEnvelope(g, 0.25)).toBeCloseTo(1 - g, 9);
		// current peaks where the voltage dips
		expect(iEnvelope(g, 0.25)).toBeCloseTo(1 + g, 9);
		// matched: flat
		expect(vEnvelope(0, 0.3, 100)).toBe(100);
		// the travelling waves add up to the envelope at their biggest
		const peak = Math.max(...Array.from({ length: 360 }, (_, i) => travelling(g, 0.1, (i * Math.PI) / 180).total));
		expect(peak).toBeCloseTo(vEnvelope(g, 0.1), 3);
	});
});

describe('loss', () => {
	it('adds up dB per 100 m', () => {
		expect(lineLossDb(8, 25)).toBe(2);
		expect(lineLossDb(CABLES.rg58.loss[28], 40)).toBeCloseTo(2.8, 9);
	});

	it('adds only a little loss for a modest SWR, matching the usual loss-calculator figures', () => {
		// 100 m of RG-58 at 14 MHz: 4.5 dB matched, about 5 dB at SWR 2, about 7.3 dB at SWR 6
		expect(totalLossDb(4.5, 1)).toBeCloseTo(4.5, 9);
		expect(totalLossDb(4.5, 1.5)).toBeCloseTo(4.7, 1);
		expect(totalLossDb(4.5, 2)).toBeCloseTo(4.95, 2);
		expect(totalLossDb(4.5, 6)).toBeCloseTo(7.31, 2);
		// an ideal line loses nothing whatever the SWR
		expect(totalLossDb(0, 6)).toBeCloseTo(0, 9);
		// 100 m of window line at 28 MHz needs a huge SWR to lose 3 dB
		expect(totalLossDb(0.5, 10)).toBeLessThan(3);
	});

	it('makes the SWR look better at the transmitter end of a lossy feeder', () => {
		expect(swrAtInput(0, 3)).toBeCloseTo(3, 9);
		expect(swrAtInput(3.5, 6)).toBeLessThan(2);
		expect(swrAtInput(3.5, 6)).toBeGreaterThan(1);
	});

	it('reads forward = transmitter + reflected, and net = transmitter, at the transmitter end', () => {
		const m = meterReadings(100, 0, 3);
		expect(m.fwd - m.ref).toBeCloseTo(100, 9);
		expect(m.fwd).toBeCloseTo(100 / 0.75, 9);
		expect(m.antenna).toBeCloseTo(100, 9);
	});
});

describe('bounce ledger', () => {
	it('sums trip by trip to the closed form, and always to 100', () => {
		for (const [db, swr] of [
			[0, 3],
			[2.1, 2],
			[3.5, 6],
			[0.5, 10]
		]) {
			let l = ledgerStart(100);
			for (let i = 0; i < 400; i++) {
				l = ledgerTrip(l, db, swr);
				expect(l.antenna + l.heat + l.bouncing).toBeCloseTo(100, 9);
			}
			const end = ledgerEnd(100, db, swr);
			expect(l.antenna).toBeCloseTo(end.antenna, 6);
			expect(10 * Math.log10(100 / end.antenna)).toBeCloseTo(totalLossDb(db, swr), 9);
		}
	});

	it('on an ideal line with SWR 3, delivers 75, 93.75, 98.4, 99.6 % on successive arrivals', () => {
		let l = ledgerStart(100);
		const arrivals: number[] = [];
		for (let i = 0; i < 8; i++) {
			l = ledgerTrip(l, 0, 3);
			if (l.at === 'antenna') arrivals.push(l.antenna);
		}
		expect(arrivals[0]).toBeCloseTo(75, 6);
		expect(arrivals[1]).toBeCloseTo(93.75, 6);
		expect(arrivals[3]).toBeGreaterThan(99);
	});
});

describe('characteristic impedance from the dimensions', () => {
	it('gives 50 Ω for 1 mm inside 3.5 mm solid polyethylene, and about 450 Ω for 1 mm wires 33 mm apart in window ribbon', () => {
		expect(coaxZ0(1, 3.5, 2.25)).toBeCloseTo(50.1, 1);
		expect(twinZ0(1, 33, 1.25)).toBeGreaterThan(440);
		expect(twinZ0(1, 33, 1.25)).toBeLessThan(460);
		// wider apart → higher; more plastic (or water) → lower
		expect(twinZ0(1, 40, 1.25)).toBeGreaterThan(twinZ0(1, 33, 1.25));
		expect(twinZ0(1, 33, 1.45)).toBeLessThan(twinZ0(1, 33, 1.25));
	});

	it('lets every CableDesigner mission be reached with its slider steps', () => {
		const steps = (lo: number, hi: number, step: number) => Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => Math.round((lo + i * step) * 10) / 10);
		const ds = steps(0.5, 3, 0.1);
		const Ds = steps(2, 15, 0.1);
		const ss = steps(5, 150, 1);
		const coax = (er: number, lo: number, hi: number) => ds.some((d) => Ds.some((D) => D >= d + 0.5 && coaxZ0(d, D, er) >= lo && coaxZ0(d, D, er) <= hi));
		expect(coax(2.25, 49, 51)).toBe(true);
		expect(coax(2.25, 74, 76)).toBe(true);
		expect(ds.some((d) => ss.some((s) => s >= 2 * d && twinZ0(d, s, 1.25) >= 440 && twinZ0(d, s, 1.25) <= 460))).toBe(true);
	});
});

describe('the ATU game', () => {
	const START: Knobs = { c1: 50, l: 50, c2: 50 };
	/** a person nudging one knob at a time while the needle keeps falling */
	function nudge(z: Cx, f: number, start: Knobs) {
		let k = { ...start };
		let s = tNetworkSwr(z, f, k);
		for (let c = 0; c < 8; c++) {
			let moved = false;
			for (const key of ['c1', 'l', 'c2'] as const)
				for (const dir of [1, -1])
					for (;;) {
						const v = k[key] + dir;
						if (v < 0 || v > 100) break;
						const next = { ...k, [key]: v };
						const sn = tNetworkSwr(z, f, next);
						if (sn >= s - 1e-6) break;
						k = next;
						s = sn;
						moved = true;
					}
			if (!moved) break;
		}
		return { k, s };
	}

	it('has antennas with an SWR around 4–5 on both bands', () => {
		for (const b of TUNER_BANDS) {
			expect(swrZ(b.z)).toBeGreaterThan(4);
			expect(swrZ(b.z)).toBeLessThan(5.5);
		}
	});

	it('can be tuned in the shack by hand, and automatically at the antenna, on both bands', () => {
		let shack = START;
		for (const b of TUNER_BANDS) {
			const zShack = lineInput(b.z, TUNER_COAX_M, b.f, 0.66);
			// the SWR on the coax is the antenna's own SWR
			expect(swrZ(zShack)).toBeCloseTo(swrZ(b.z), 6);
			// by hand, from the start and from the previous band's settings
			expect(nudge(zShack, b.f, START).s).toBeLessThan(1.3);
			const n = nudge(zShack, b.f, shack);
			expect(n.s).toBeLessThan(1.5);
			shack = n.k;
			// one sweep of each knob is enough
			expect(autoTune(zShack, b.f, START, 1).swr).toBeLessThan(1.5);
			// the remote tuner at the antenna
			expect(autoTune(b.z, b.f, START).swr).toBeLessThan(1.3);
			// untuned, the transmitter is unhappy
			expect(tNetworkSwr(zShack, b.f, START)).toBeGreaterThan(1.5);
		}
	});
});

describe('common-mode current model', () => {
	const none = { fix: 'none', beads: 0, earth: false, alongside: false } as const;
	const bands: CmBand[] = [80, 20, 10];
	it('a current balun fixes every band; an ugly balun made for 20 m fixes only 20 m; a voltage balun barely helps', () => {
		expect(cmCurrent(20, none)).toBe(200);
		for (const b of bands) expect(cmCurrent(b, { ...none, fix: 'current' })).toBeLessThan(20);
		expect(cmCurrent(20, { ...none, fix: 'ugly' })).toBeLessThan(20);
		expect(cmCurrent(80, { ...none, fix: 'ugly' })).toBeGreaterThan(20);
		expect(cmCurrent(10, { ...none, fix: 'ugly' })).toBeGreaterThan(20);
		expect(cmCurrent(20, { ...none, fix: 'voltage1' })).toBeGreaterThan(150);
	});
	it('a feeder running alongside one leg picks up current that no feed-point choke can stop', () => {
		expect(cmCurrent(20, { ...none, fix: 'current', alongside: true })).toBeGreaterThan(20);
		expect(cmCurrent(20, { ...none, fix: 'current', alongside: true, earth: true })).toBeGreaterThan(20);
	});
	it('an RF earth alone helps but is not enough', () => {
		expect(cmCurrent(20, { ...none, earth: true })).toBeLessThan(200);
		expect(cmCurrent(20, { ...none, earth: true })).toBeGreaterThan(60);
	});
});

it('keeps the complex helpers honest', () => {
	expect(swrZ(cx(50, 0))).toBeCloseTo(1, 9);
	expect(swrZ(cx(100, 0))).toBeCloseTo(2, 9);
	// a half-wave of line repeats the load
	const z = lineInput(cx(30, -60), 300 / 14 / 2 * 0.66, 14, 0.66);
	expect(z.re).toBeCloseTo(30, 6);
	expect(z.im).toBeCloseTo(-60, 6);
});
