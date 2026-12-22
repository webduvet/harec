import { describe, it, expect } from 'vitest';
import {
	DIPOLE_DBI,
	dbdFromDbi,
	dbiFromDbd,
	dbwOf,
	dipoleElement,
	dipoleImpedance,
	directivityDbi,
	effectivePower,
	fieldDb,
	fieldLevels,
	groundPlaneRealGround,
	halfWaveAt,
	halfWaveCut,
	halfWaveFree,
	horizontalDipole,
	lambdaOf,
	peakOf,
	quarterWaveCut,
	reactanceFlipped,
	reactanceKind,
	swrOf,
	wholeWaves,
	verticalDipole,
	wattsOf,
	yagiDb,
	yagiFreeSpace,
	yagiOverGround,
	zoneAt
} from './antennas-model';

/** elevation angle (degrees) of the strongest lobe in [lo, hi] */
const peakEl = (f: (el: number) => number, lo = 0.25, hi = 90) => peakOf(f, lo, hi, 0.25).at;

describe('lengths', () => {
	it('uses 300/f, 150/f and the 5 % shortening', () => {
		expect(lambdaOf(7.1)).toBeCloseTo(42.25, 2);
		expect(halfWaveFree(14.2)).toBeCloseTo(10.56, 2);
		expect(halfWaveCut(7.1)).toBeCloseTo(20.07, 2);
		expect(quarterWaveCut(145) * 100).toBeCloseTo(49.1, 1);
	});
});

describe('dB helpers and the exam dBW table', () => {
	it('converts between dBi and dBd with 2.15 dB', () => {
		expect(dbiFromDbd(7)).toBeCloseTo(9.15, 9);
		expect(dbdFromDbi(12)).toBeCloseTo(9.85, 9);
	});
	it('uses the table values exactly', () => {
		expect(wattsOf(26)).toBe(400);
		expect(wattsOf(32)).toBe(1500);
		expect(wattsOf(12)).toBe(15);
		expect(dbwOf(25)).toBe(14);
		expect(dbwOf(50)).toBe(17);
		expect(wattsOf(11.15)).toBeCloseTo(13.03, 1);
	});
	it('adds up a station chain', () => {
		const p = effectivePower({ tx: 20, amp: 0, loss: 2, gainDbi: 12 });
		expect(p.atAntenna).toBe(18);
		expect(p.eirp).toBe(30);
		expect(p.erp).toBeCloseTo(27.85, 9);
		// the station-builder missions
		expect(effectivePower({ tx: 20, amp: 3, loss: 3, gainDbi: 7 + DIPOLE_DBI }).erp).toBeCloseTo(27, 9);
		expect(effectivePower({ tx: 17, amp: 3, loss: 2, gainDbi: 7 + DIPOLE_DBI }).erp).toBeCloseTo(25, 9);
		expect(effectivePower({ tx: 20, amp: 0, loss: 1, gainDbi: 7 + DIPOLE_DBI }).erp).toBeCloseTo(26, 9);
		expect(effectivePower({ tx: 17, amp: 3, loss: 2, gainDbi: 12 }).eirp).toBe(30);
		expect(effectivePower({ tx: 10, amp: 0, loss: 1, gainDbi: DIPOLE_DBI }).eirp).toBeCloseTo(11.15, 9);
	});
	it('has exactly one dipole chain closest to 12 dBW EIRP without going over', () => {
		let best = -Infinity;
		let count = 0;
		for (const tx of [10, 14, 17, 20])
			for (const amp of [0, 3, 6])
				for (const loss of [1, 2, 3]) {
					const e = Math.round(effectivePower({ tx, amp, loss, gainDbi: DIPOLE_DBI }).eirp * 100) / 100;
					if (e > 12) continue;
					if (e > best) {
						best = e;
						count = 1;
					} else if (e === best) count++;
				}
		expect(best).toBeCloseTo(11.15, 9);
		expect(count).toBe(1);
	});
});

describe('field zones', () => {
	it('splits at λ/4, λ/2 and λ', () => {
		expect(zoneAt(5, 40)).toBe('reactive');
		expect(zoneAt(15, 40)).toBe('reactive-edge');
		expect(zoneAt(30, 40)).toBe('radiating');
		expect(zoneAt(40, 40)).toBe('far');
	});
	it('travelling field halves, parked field quarters per doubling', () => {
		const a = fieldLevels(10, 40);
		const b = fieldLevels(20, 40);
		expect(b.travelling / a.travelling).toBeCloseTo(0.5, 9);
		expect(b.parked / a.parked).toBeCloseTo(0.25, 9);
		const eq = fieldLevels(40 / (2 * Math.PI), 40);
		expect(eq.travelling).toBeCloseTo(1, 9);
		expect(eq.parked).toBeCloseTo(1, 9);
	});
});

describe('voltage and current along a half-wave', () => {
	it('current peaks in the middle, voltage at the ends', () => {
		const mid = halfWaveAt(0.5);
		const end = halfWaveAt(0);
		expect(mid.current).toBeCloseTo(1, 9);
		expect(mid.voltage).toBeCloseTo(0.03, 9);
		expect(end.voltage).toBeCloseTo(1, 9);
		expect(end.current).toBeCloseTo(0.03, 9);
		expect(halfWaveAt(0).sign).toBe(-1);
		expect(halfWaveAt(1).sign).toBe(1);
	});
	it('impedance is 73 Ω at the centre and thousands of ohms at the ends', () => {
		expect(halfWaveAt(0.5).impedance).toBeCloseTo(73, 6);
		expect(halfWaveAt(0).impedance).toBeGreaterThan(3000);
		expect(halfWaveAt(0.25).impedance).toBeGreaterThan(130);
		expect(halfWaveAt(0.25).impedance).toBeLessThan(150);
	});
});

describe('radiation patterns', () => {
	it('dipole element is a figure of eight with nulls off the ends', () => {
		expect(dipoleElement(0)).toBeCloseTo(1, 9);
		expect(dipoleElement(1)).toBeLessThan(1e-5);
	});
	it('free-space dipole directivity is 2.15 dBi', () => {
		const d = directivityDbi((el, az) => dipoleElement(Math.cos(el * (Math.PI / 180)) * Math.cos(az * (Math.PI / 180))), false, 120, 240);
		expect(d).toBeCloseTo(2.15, 1);
	});
	it('horizontal dipole over ground: λ/4 straight up, λ/2 ≈ 30°, λ ≈ 14.5° with a null at 30°', () => {
		expect(peakEl((el) => horizontalDipole(el, 90, 0.25))).toBeGreaterThan(85);
		expect(peakEl((el) => horizontalDipole(el, 90, 0.5))).toBeCloseTo(30, 0);
		expect(peakEl((el) => horizontalDipole(el, 90, 1), 0.25, 30)).toBeCloseTo(14.5, 0);
		expect(peakEl((el) => horizontalDipole(el, 90, 1), 30, 90)).toBeCloseTo(48.5, 0);
		expect(horizontalDipole(30, 90, 1)).toBeLessThan(1e-9);
	});
	it('off the ends a dipole at λ/2 is about 7.6 dB down at 30°', () => {
		const ends = fieldDb(horizontalDipole(30, 0, 0.5), horizontalDipole(30, 90, 0.5));
		expect(ends).toBeCloseTo(-7.6, 1);
	});
	it('vertical dipole peaks at the horizon and is the same all round', () => {
		expect(peakEl(verticalDipole, 0, 90)).toBe(0);
		expect(fieldDb(verticalDipole(30), verticalDipole(0))).toBeCloseTo(-4.8, 1);
	});
	it('the 3-element Yagi model has ≈ 9 dBi and ≈ 24 dB front-to-back', () => {
		const d = directivityDbi(yagiFreeSpace, false, 120, 240);
		expect(d).toBeGreaterThan(8.6);
		expect(d).toBeLessThan(9.3);
		expect(-yagiDb(180)).toBeCloseTo(23.7, 0);
		expect(yagiDb(0)).toBe(0);
		expect(yagiDb(30)).toBeCloseTo(-3.2, 0);
		expect(yagiDb(90)).toBeLessThan(-20);
	});
	it('Yagi over ground: one lobe ≈ 26° at λ/2, lobes ≈ 14° and ≈ 45° at λ', () => {
		expect(peakEl((el) => yagiOverGround(el, 0, 0.5))).toBeCloseTo(26, -1);
		expect(peakEl((el) => yagiOverGround(el, 0, 1), 0.25, 30)).toBeCloseTo(14, 0);
		expect(peakEl((el) => yagiOverGround(el, 0, 1), 30, 90)).toBeGreaterThan(43);
	});
	it('a ground plane over good real ground peaks about 20° up', () => {
		const at = peakEl(groundPlaneRealGround, 0.25, 90);
		expect(at).toBeGreaterThan(15);
		expect(at).toBeLessThan(25);
		expect(groundPlaneRealGround(0.25)).toBeLessThan(0.1 * groundPlaneRealGround(at));
	});
});

describe('feed impedance of a centre-fed wire', () => {
	it('a wire cut to 0.95 × 150/f is resonant at about 73 Ω', () => {
		for (const f of [3.6, 7.1, 14.2, 21.3, 28.4]) {
			const z = dipoleImpedance(halfWaveCut(f), f);
			expect(z.r).toBeCloseTo(73, 0);
			expect(Math.abs(z.x)).toBeLessThan(2);
		}
	});
	it('too short is capacitive, too long is inductive, about 17 Ω per 1 %', () => {
		const f = 14.2;
		const short = dipoleImpedance(halfWaveCut(f) * 0.99, f);
		const long = dipoleImpedance(halfWaveCut(f) * 1.01, f);
		expect(short.x).toBeLessThan(-10);
		expect(long.x).toBeGreaterThan(10);
		expect(reactanceKind(short.x)).toBe('capacitive');
		expect(reactanceKind(long.x)).toBe('inductive');
		expect(long.x).toBeGreaterThan(12);
		expect(long.x).toBeLessThan(24);
	});
	it('a 7.1 MHz dipole: resonant but thousands of ohms on 2×, low resistance on 3×', () => {
		const L = halfWaveCut(7.1);
		const two = dipoleImpedance(L, 14.2);
		const three = dipoleImpedance(L, 21.3);
		expect(Math.abs(two.x)).toBeLessThan(10);
		expect(two.r).toBeGreaterThan(1000);
		expect(Math.abs(three.x)).toBeLessThan(10);
		expect(three.r).toBeLessThan(150);
		expect(three.r).toBeGreaterThan(80);
	});
	it('far below resonance the wire is strongly capacitive', () => {
		const z = dipoleImpedance(halfWaveCut(7.1), 3.6);
		expect(z.x).toBeLessThan(-500);
		expect(z.r).toBeLessThan(30);
	});
	it('short wires: reactance rises steadily with length, and stays capacitive', () => {
		for (const f of [3.6, 7.1, 14.2, 21.3, 28.4]) {
			const lam = lambdaOf(f);
			let prev = -Infinity;
			for (let u = 0.05; u <= 0.45 + 1e-9; u += 0.005) {
				const z = dipoleImpedance(u * lam, f);
				expect(z.x).toBeGreaterThan(prev);
				expect(z.x).toBeLessThan(0);
				prev = z.x;
			}
		}
	});
	it('the WireCutter range (2–42 m on every chip): resistance always positive; the rule only flips near whole waves', () => {
		for (const f of [3.6, 7.1, 14.2, 21.3, 28.4]) {
			for (let L = 2; L <= 42 + 1e-9; L += 0.05) {
				const z = dipoleImpedance(L, f);
				expect(z.r).toBeGreaterThan(0);
				const n = wholeWaves(L, f);
				if (n < 0.7) expect(reactanceFlipped(L, f)).toBe(false);
			}
		}
		// a 2–6 m wire on 80 m is far too short: capacitive, and the usual rule holds
		for (const L of [2, 4, 6]) {
			expect(dipoleImpedance(L, 3.6).x).toBeLessThan(-1000);
			expect(reactanceFlipped(L, 3.6)).toBe(false);
		}
		// just short of a whole wavelength it really is inductive-but-too-short
		const full = 0.95 * lambdaOf(14.2);
		expect(reactanceFlipped(full * 0.97, 14.2)).toBe(true);
		expect(dipoleImpedance(full * 0.97, 14.2).x).toBeGreaterThan(0);
	});
	it('SWR on 50 Ω', () => {
		expect(swrOf(50, 0)).toBeCloseTo(1, 9);
		expect(swrOf(73, 0)).toBeCloseTo(1.46, 2);
		expect(swrOf(100, 0)).toBeCloseTo(2, 9);
		expect(swrOf(50, 50)).toBeGreaterThan(2);
	});
});
