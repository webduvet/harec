import { describe, it, expect } from 'vitest';
import {
	IE_BANDS,
	ieBand,
	bandAtIE,
	powerRowAt,
	powerLimit,
	sidebandFor,
	ssbSpan,
	fits80,
	rowsAt80,
	inBeacon,
	nearEmergency,
	SECONDARY,
	NO_CONTESTS,
	PLAN_80_DETAILED,
	PLAN_80_SIMPLE,
	mhz,
	khz,
	type Situation
} from './bandplans';

const limit = (f: number, s: Situation) => {
	const b = bandAtIE(f)!;
	const l = powerLimit(b, powerRowAt(f)!, s);
	return l ? `${l.w}${l.eirp ? ' EIRP' : ''}/${l.dbw}` : 'no';
};

describe('Irish band table (Table 25-C)', () => {
	it('has the 14 exam bands with the right edges', () => {
		expect(IE_BANDS.map((b) => `${b.name} ${mhz(b.lo)}–${mhz(b.hi)}`)).toEqual([
			'160 m 1.810–2.000',
			'80 m 3.500–3.800',
			'60 m 5.3515–5.3665',
			'40 m 7.000–7.200',
			'30 m 10.100–10.150',
			'20 m 14.000–14.350',
			'17 m 18.068–18.168',
			'15 m 21.000–21.450',
			'12 m 24.890–24.990',
			'10 m 28.000–29.700',
			'6 m 50.000–52.000',
			'4 m 69.900–70.500',
			'2 m 144.000–146.000',
			'70 cm 430.000–440.000'
		]);
	});

	it('marks status, contests, maritime mobile and emergency exactly as the table', () => {
		expect(SECONDARY).toEqual(['60 m', '30 m', '6 m', '4 m']);
		expect(NO_CONTESTS).toEqual(['60 m', '30 m', '17 m', '12 m']);
		expect(IE_BANDS.filter((b) => b.mm).map((b) => b.name)).toEqual(['80 m', '40 m', '20 m', '17 m', '15 m', '12 m', '10 m', '2 m']);
		expect(IE_BANDS.filter((b) => b.emergency.length).map((b) => b.name)).toEqual(['80 m', '40 m', '20 m', '17 m', '15 m', '4 m', '2 m', '70 cm']);
		expect(ieBand('80 m').emergency).toEqual([3.66]);
		expect(ieBand('40 m').emergency).toEqual([7.115]);
		expect(ieBand('20 m').emergency).toEqual([14.3]);
	});

	it('names the ITU range of each band (160 m is MF, 6 m is VHF)', () => {
		const ituOf = (f: number) => (f < 3 ? 'MF' : f < 30 ? 'HF' : f < 300 ? 'VHF' : 'UHF');
		for (const b of IE_BANDS) {
			expect(ituOf(b.lo), b.name).toBe(b.itu);
			expect(ituOf(b.hi), b.name).toBe(b.itu);
		}
		expect(ieBand('160 m').itu).toBe('MF');
		expect(ieBand('10 m').itu).toBe('HF');
		expect(ieBand('6 m').itu).toBe('VHF');
		expect(ieBand('70 cm').itu).toBe('UHF');
	});

	it('finds the band for a frequency, edges included', () => {
		expect(bandAtIE(1.81)?.name).toBe('160 m');
		expect(bandAtIE(1.8)).toBeNull();
		expect(bandAtIE(7.2)?.name).toBe('40 m');
		expect(bandAtIE(7.25)).toBeNull();
		expect(bandAtIE(69.95)?.name).toBe('4 m');
		expect(bandAtIE(69.85)).toBeNull();
		expect(bandAtIE(5.36)?.name).toBe('60 m');
		expect(bandAtIE(5.4)).toBeNull();
		expect(bandAtIE(14.38)).toBeNull();
	});
});

describe('power limits (notes 4.1–4.8)', () => {
	it('home station', () => {
		expect(limit(1.83, 'home')).toBe('400/26');
		expect(limit(1.9, 'home')).toBe('10/10');
		expect(limit(3.7, 'home')).toBe('400/26');
		expect(limit(5.36, 'home')).toBe('15 EIRP/12');
		expect(limit(10.12, 'home')).toBe('400/26');
		expect(limit(50.2, 'home')).toBe('100/20');
		expect(limit(70.2, 'home')).toBe('50/17');
		expect(limit(145, 'home')).toBe('400/26');
		expect(limit(431, 'home')).toBe('50/17');
		expect(limit(435, 'home')).toBe('400/26');
	});
	it('land mobile: 50 W, 25 W on 4 m, and the lower 160 m and 60 m limits still apply', () => {
		expect(limit(14.2, 'M')).toBe('50/17');
		expect(limit(50.2, 'M')).toBe('50/17');
		expect(limit(70.2, 'M')).toBe('25/14');
		expect(limit(1.9, 'M')).toBe('10/10');
		expect(limit(1.83, 'M')).toBe('50/17');
		expect(limit(5.36, 'M')).toBe('15 EIRP/12');
		expect(limit(431, 'M')).toBe('50/17');
	});
	it('maritime mobile: 10 W where allowed, not on 160, 60, 30, 6, 4 m or 70 cm', () => {
		for (const f of [3.7, 7.1, 14.2, 18.1, 21.2, 24.95, 28.5, 145]) expect(limit(f, 'MM'), String(f)).toBe('10/10');
		for (const f of [1.83, 5.36, 10.12, 50.2, 70.2, 435]) expect(limit(f, 'MM'), String(f)).toBe('no');
	});
});

describe('sidebands', () => {
	it('LSB below 10 MHz except 60 m, USB above, nothing on 30 m', () => {
		const got = Object.fromEntries(IE_BANDS.map((b) => [b.name, sidebandFor(b.name)]));
		expect(got).toEqual({
			'160 m': 'LSB',
			'80 m': 'LSB',
			'60 m': 'USB',
			'40 m': 'LSB',
			'30 m': 'none',
			'20 m': 'USB',
			'17 m': 'USB',
			'15 m': 'USB',
			'12 m': 'USB',
			'10 m': 'USB',
			'6 m': 'USB',
			'4 m': 'USB',
			'2 m': 'USB',
			'70 cm': 'USB'
		});
	});
});

describe('80 m plan', () => {
	it('detailed and simplified plans cover 3500–3800 kHz without gaps', () => {
		for (const plan of [PLAN_80_SIMPLE, PLAN_80_DETAILED.filter((r) => !(r.lo === 3600 && r.hi === 3620))]) {
			expect(plan[0].lo).toBe(3500);
			expect(plan.at(-1)!.hi).toBe(3800);
			for (let i = 1; i < plan.length; i++) expect(plan[i].lo).toBe(plan[i - 1].hi);
		}
	});
	it('simplified zones at each boundary', () => {
		const zone = (k: number) => PLAN_80_SIMPLE.find((r) => k >= r.lo && k < r.hi)?.zone;
		expect(zone(3499)).toBeUndefined();
		expect(zone(3500)).toBe('cw');
		expect(zone(3569)).toBe('cw');
		expect(zone(3570)).toBe('data');
		expect(zone(3599)).toBe('data');
		expect(zone(3600)).toBe('all');
		expect(zone(3799)).toBe('all');
	});
	it('max bandwidth from the detailed rows', () => {
		expect(rowsAt80(3575).map((r) => r.bw)).toEqual([200]);
		expect(rowsAt80(3585).map((r) => r.bw)).toEqual([500]);
		expect(rowsAt80(3610).map((r) => r.bw)).toEqual([2700, 2700]);
		expect(rowsAt80(3800)).toHaveLength(1);
	});
	it('CW anywhere, data from 3570, voice from 3600', () => {
		expect(fits80('cw', 3740, 3740.2)).toBe(true);
		expect(fits80('data', 3524.8, 3525.3)).toBe(false);
		expect(fits80('data', 3581.5, 3582)).toBe(true);
		// 3 570–3 580 kHz allows data, but only 200 Hz wide
		expect(fits80('data', 3572, 3572.5)).toBe(false);
		expect(fits80('data', 3572, 3572.2)).toBe(true);
		expect(fits80('data', 3580, 3580.5)).toBe(true);
		expect(fits80('ssb', 3598.8, 3601.5)).toBe(false);
		expect(fits80('ssb', 3600, 3603)).toBe(true);
		expect(fits80('ssb', 3797.5, 3800.2)).toBe(false);
	});
});

describe('SSB voice beside the dial', () => {
	it('fills 0.3 to 3 kHz from the dial: 2.7 kHz wide, far edge 3 kHz away', () => {
		const [a, b] = ssbSpan(3603, 'LSB');
		expect(a).toBeCloseTo(3600);
		expect(b).toBeCloseTo(3602.7);
		const [c, d] = ssbSpan(14347, 'USB');
		expect(c).toBeCloseTo(14347.3);
		expect(d).toBeCloseTo(14350);
		expect(d - c).toBeCloseTo(2.7);
	});
});

describe('beacons and emergency centres', () => {
	it('beacon segments, ends included', () => {
		for (const f of [14.099, 14.1, 14.101, 18.11, 21.15, 24.93, 28.19, 28.2, 28.225, 144.4, 144.45, 144.49]) expect(inBeacon(f), String(f)).toBe(true);
		for (const f of [14.098, 14.102, 18.12, 21.2, 24.95, 28.3, 144.3, 144.5]) expect(inBeacon(f), String(f)).toBe(false);
	});
	it('±20 kHz around the HF centres', () => {
		expect(nearEmergency(7.125)?.f).toBe(7.115);
		expect(nearEmergency(7.135)?.f).toBe(7.115);
		expect(nearEmergency(7.14)).toBeNull();
		expect(nearEmergency(3.645)?.f).toBe(3.66);
		expect(nearEmergency(14.25)).toBeNull();
	});
});

describe('formatting', () => {
	it('prints MHz like a band table and groups kHz', () => {
		expect(mhz(3.66)).toBe('3.660');
		expect(mhz(5.3515)).toBe('5.3515');
		expect(mhz(144.8)).toBe('144.800');
		expect(khz(3603)).toBe('3\u202f603');
		expect(khz(14347)).toBe('14\u202f347');
		expect(khz(5363.5, 1)).toBe('5\u202f363.5');
		expect(khz(950)).toBe('950');
	});
});
