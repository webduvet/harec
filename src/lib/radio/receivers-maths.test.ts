import { describe, it, expect } from 'vitest';
import {
	beatNote,
	bandPassDb,
	dbOverS9,
	detect,
	frontEnd20m,
	ifOf,
	im3,
	imageOf,
	loFor,
	mixerOutputs,
	noiseModel,
	picowatts,
	sReading,
	strongModel,
	uvAtDb,
	type NoiseSetup
} from './receivers-maths';

/** The generator voltage (µV) that gives `snr` dB with this setup: the sensitivity the noise widget's missions hunt for. */
function sensitivityUv(setup: Omit<NoiseSetup, 'signal'>, snr = 10) {
	const unit = noiseModel({ ...setup, signal: 1 });
	return 10 ** ((snr - unit.snr) / 20);
}

describe('mixing and images', () => {
	it('makes the sum and the difference', () => {
		expect(mixerOutputs(7120, 7575)).toEqual({ diff: 455, sum: 14695 });
		expect(ifOf(4105, 3650)).toBe(455);
		expect(ifOf(3650, 4105)).toBe(455);
	});

	it('puts the LO one IF away and the image two IFs away, on the LO side', () => {
		expect(loFor(14200, 455, 'above')).toBe(14655);
		expect(loFor(14200, 455, 'below')).toBe(13745);
		expect(imageOf(14200, 455, 'above')).toBe(15110);
		expect(imageOf(14200, 455, 'below')).toBe(13290);
		// the image is as far beyond the LO as the wanted signal is in front of it
		const lo = loFor(14200, 455, 'above');
		expect(ifOf(lo, imageOf(14200, 455, 'above'))).toBe(ifOf(lo, 14200));
	});

	it('gives the beat note and the third-order products', () => {
		expect(beatNote(455.7, 455)).toBeCloseTo(0.7, 9);
		expect(im3(7170, 7190)).toEqual([7150, 7210]);
		expect(im3(7190, 7170)).toEqual([7150, 7210]);
	});
});

describe('S meter', () => {
	it('puts S9 at 50 µV on HF and 5 µV on VHF, 6 dB per S unit', () => {
		expect(dbOverS9(50, 'hf')).toBeCloseTo(0, 9);
		expect(dbOverS9(5, 'vhf')).toBeCloseTo(0, 9);
		expect(uvAtDb(-6, 'hf')).toBeCloseTo(25.06, 2);
		expect(uvAtDb(20, 'hf')).toBeCloseTo(500, 6);
		expect(uvAtDb(-36, 'vhf')).toBeCloseTo(0.0792, 3);
	});

	it('reads S units below S9 and dB above it', () => {
		expect(sReading(0).label).toBe('S9');
		expect(sReading(-6).label).toBe('S8');
		expect(sReading(-30).label).toBe('S4');
		expect(sReading(12).label).toBe('S9 +12 dB');
		expect(sReading(-80).label).toBe('S0');
	});

	it('turns microvolts into picowatts in 50 Ω', () => {
		expect(picowatts(50)).toBe(50);
		expect(picowatts(10)).toBe(2);
	});
});

describe('front-end filter', () => {
	it('passes the band and only dents a 455 kHz IF image, but crushes a 10.7 MHz one', () => {
		expect(frontEnd20m(14.2)).toBeGreaterThan(-0.1);
		expect(frontEnd20m(14.0)).toBeGreaterThan(-1.5);
		expect(frontEnd20m(14.35)).toBeGreaterThan(-1.5);
		expect(frontEnd20m(15.11)).toBeCloseTo(-13.4, 0);
		expect(frontEnd20m(13.29)).toBeLessThan(-12);
		expect(frontEnd20m(35.6)).toBeLessThan(-59);
		expect(bandPassDb(10, 10, 5, 1)).toBe(0);
	});
});

describe('detectors', () => {
	it('picks the right detector for each mode', () => {
		expect(detect('am', 'diode').ok).toBe(true);
		// a product detector only copes with AM while exactly zero-beat: not the way to receive it
		expect(detect('am', 'product', 0)).toMatchObject({ ok: false, sound: 'clean' });
		expect(detect('fm', 'fm').ok).toBe(true);
		expect(detect('ssb', 'product', 0).ok).toBe(true);
		expect(detect('ssb', 'product', -50).ok).toBe(true);
		expect(detect('cw', 'product', 700)).toMatchObject({ ok: true, sound: 'note', pitch: 700 });
		expect(detect('cw', 'product', -650).ok).toBe(true);
	});

	it('explains the wrong ones', () => {
		expect(detect('cw', 'product', 0).sound).toBe('silent');
		expect(detect('cw', 'product', 1200).ok).toBe(false);
		expect(detect('cw', 'diode').sound).toBe('thump');
		expect(detect('ssb', 'diode').sound).toBe('garble');
		expect(detect('ssb', 'product', 300)).toMatchObject({ sound: 'shifted', pitch: -300 });
		expect(detect('am', 'product', 400)).toMatchObject({ sound: 'whistle', pitch: 400 });
		expect(detect('fm', 'diode').sound).toBe('hiss');
		expect(detect('am', 'fm').sound).toBe('nothing');
		expect(detect('am', null).sound).toBe('none');
	});
});

describe('noise floor model', () => {
	it('gives about 0.4 µV sensitivity on 2 m, 0.12 µV with the preamp, 3.2 µV on 80 m', () => {
		expect(sensitivityUv({ band: '2m', preamp: false, atten: false })).toBeCloseTo(0.4, 2);
		expect(sensitivityUv({ band: '2m', preamp: true, atten: false })).toBeCloseTo(0.12, 2);
		expect(sensitivityUv({ band: '80m', preamp: false, atten: false })).toBeCloseTo(3.19, 2);
	});

	it('shows that a preamp or a 10 dB attenuator hardly matters on 80 m, but matters a lot on 2 m', () => {
		const at = (band: '80m' | '2m', preamp: boolean, atten: boolean) => noiseModel({ band, signal: 2, preamp, atten }).snr;
		expect(Math.abs(at('80m', true, false) - at('80m', false, false))).toBeLessThan(0.1);
		expect(at('80m', false, false) - at('80m', false, true)).toBeLessThan(1);
		expect(at('2m', true, false) - at('2m', false, false)).toBeGreaterThan(9);
		expect(at('2m', false, false) - at('2m', false, true)).toBeGreaterThan(9);
		expect(noiseModel({ band: '80m', signal: 1, preamp: false, atten: false }).bandShare).toBeGreaterThan(0.98);
		expect(noiseModel({ band: '2m', signal: 1, preamp: false, atten: false }).bandShare).toBeLessThan(0.1);
	});
});

describe('strong-signal model', () => {
	it('blocks the weak station only above the overload point', () => {
		expect(strongModel({ level: 20, att: 0, bOn: false }).wanted).toBe(-36);
		expect(strongModel({ level: 50, att: 0, bOn: false }).wanted).toBe(-41);
		expect(strongModel({ level: 60, att: 0, bOn: false }).wanted).toBeLessThanOrEqual(-42);
		expect(strongModel({ level: 60, att: 0, bOn: false }).overload).toBe(true);
	});

	it('shows phantoms only with both strong stations, and only 20 dB of attenuation cures S9 +50 dB', () => {
		expect(strongModel({ level: 40, att: 0, bOn: false }).phantom).toBe(false);
		expect(strongModel({ level: 30, att: 0, bOn: true }).phantom).toBe(false);
		expect(strongModel({ level: 40, att: 0, bOn: true }).phantom).toBe(true);
		const fix = (att: number) => {
			const m = strongModel({ level: 50, att, bOn: true });
			return !m.phantom && m.snr >= 10;
		};
		expect([0, 10, 20, 30].filter(fix)).toEqual([20]);
	});
});
