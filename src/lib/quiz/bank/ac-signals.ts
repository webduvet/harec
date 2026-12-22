import { defineBank, choicesFrom } from './define';
import { sig, num, plain } from '../format';
import { BANDS, bandAt } from '../../content/data/bands';
import { scaled, scaledText, scopeSignal, scopeSvg } from '../../waves/scope';
import { wavesSvg, WAVE_A, WAVE_B } from '../../waves/wave';

const ordinal = (n: number) => (n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);
/** band centres people actually use, MHz */
const SPOTS = [1.85, 3.6, 3.7, 7.05, 7.1, 10.12, 14.1, 14.2, 18.1, 21.2, 24.94, 28.5, 50.2, 70.2, 144.3, 145.5, 433.5, 435];

export default defineBank('ac-signals', 'A3', [
	// ── AC vs DC ─────────────────────────────────────────────────────────
	{
		id: 'ac-what-is-ac',
		type: 'mc',
		difficulty: 1,
		block: 'ac-dc',
		prompt: 'What is the main difference between alternating current (AC) and direct current (DC)?',
		choices: [
			'AC keeps reversing its direction; DC always flows the same way',
			'AC is always a higher voltage than DC',
			'AC flows only in wires; DC can also flow through the air',
			'AC comes only from batteries; DC comes from the mains'
		],
		correct: 0,
		explain: 'Alternating means “taking turns”: the current flows one way, then the other, over and over. A battery gives DC, which always flows the same way.'
	},
	{
		id: 'ac-which-is-ac',
		type: 'mc',
		difficulty: 1,
		block: 'ac-dc',
		prompt: 'Which of these supplies alternating current?',
		choices: ['A wall socket (the mains)', 'A car battery', 'A phone power bank', 'A torch battery'],
		correct: 0,
		explain: 'Batteries and power banks give DC. The mains is AC: in Europe it reverses direction 100 times a second (50 full cycles).'
	},

	{
		id: 'ac-electrons',
		type: 'mc',
		difficulty: 2,
		block: 'ac-dc',
		prompt: 'A wire carries alternating current (AC). What do the electrons in it do?',
		choices: [
			'Move back and forth over a tiny distance, delivering energy all the time',
			'Travel steadily from one end of the wire to the other',
			'Stand still: only the voltage changes, so no current flows',
			'Move one way, delivering energy, then stop until the next cycle'
		],
		correct: 0,
		explain: 'Think of a saw: the blade ends up where it started, but it cuts on every stroke. With AC the electrons shuffle to and fro and deliver energy in both directions.'
	},

	// ── the sine wave ────────────────────────────────────────────────────
	{
		id: 'ac-peak-angle',
		type: 'mc',
		difficulty: 1,
		block: 'sine',
		prompt: 'A sine wave starts at zero at 0° and rises. At what angle does it reach its positive peak?',
		choices: ['90°', '180°', '45°', '360°'],
		correct: 0,
		explain: 'A full cycle is 360°. The positive peak is a quarter of the way through (90°), it is back at zero at 180°, at the negative peak at 270°, and at zero again at 360°.'
	},
	{
		id: 'ac-instantaneous',
		type: 'gen',
		difficulty: 2,
		block: 'sine',
		generate: (r) => {
			const peak = r.pick([10, 12, 20, 50, 100]);
			const [angle, s] = r.pick<[number, number]>([
				[30, 0.5],
				[90, 1],
				[150, 0.5],
				[180, 0],
				[210, -0.5],
				[270, -1],
				[330, -0.5]
			]);
			const ans = peak * s;
			return {
				type: 'numeric',
				prompt: `A sine wave has a peak of ${peak} V. It starts at 0 V at 0° and rises. What is its instantaneous voltage at ${angle}°? Answer in V.`,
				answer: ans,
				unit: 'V',
				distractors: [peak, -ans || -peak, sig((peak * angle) / 90, 3), peak / 2, sig(peak * 0.707, 3)].filter((x) => x !== ans),
				explain: `v = peak × sin(angle) = ${peak} × sin ${angle}° = ${peak} × ${num(s)} = ${num(ans)} V. Handy values: sin 30° = 0.5, sin 90° = 1, sin 180° = 0, sin 270° = −1. ${s < 0 ? 'Negative means the current is flowing the other way.' : ''}`
			};
		}
	},
	{
		id: 'ac-negative-meaning',
		type: 'mc',
		difficulty: 1,
		block: 'sine',
		prompt: 'On a graph of AC voltage, what does a <b>negative</b> value mean?',
		choices: [
			'The voltage is pushing current the other way round the circuit',
			'The circuit is using up energy instead of receiving it',
			'There is a fault in the circuit',
			'The voltage is smaller than zero, so no current flows'
		],
		correct: 0,
		explain: '−10 V is just as strong a push as +10 V, only in the opposite direction. The sign tells you the direction, not that something is missing.'
	},
	{
		id: 'ac-amplitude',
		type: 'mc',
		difficulty: 1,
		block: 'sine',
		prompt: 'The <b>amplitude</b> of a sine wave is:',
		choices: [
			'Its peak value: the largest voltage it reaches in either direction',
			'The number of cycles it completes each second',
			'The time one cycle takes',
			'The distance between two crests'
		],
		correct: 0,
		explain: 'Amplitude is the height of the wave, its peak value (also written V pk or V max). The others are frequency, period and wavelength.'
	},

	// ── period and frequency ─────────────────────────────────────────────
	{
		id: 'ac-period-to-f',
		type: 'gen',
		difficulty: 2,
		block: 'frequency',
		generate: (r) => {
			const T = r.pick([20e-3, 10e-3, 2e-3, 1e-3, 0.5e-3, 0.25e-3, 0.1e-3, 50e-6, 10e-6, 2e-6, 1e-6, 0.5e-6, 0.1e-6]);
			const f = 1 / T;
			const u = scaled(f, 'Hz');
			const ans = sig(u.value, 4);
			return {
				type: 'numeric',
				prompt: `One cycle of a signal takes ${scaledText(T, 's')}. What is its frequency? Answer in ${u.unit}.`,
				answer: ans,
				unit: u.unit,
				distractors: [sig(ans * 1000, 4), sig(ans / 1000, 4), sig(ans * 2, 4), sig(scaled(T, 's').value, 4)],
				explain: `Convert the period to seconds first: ${scaledText(T, 's')} = ${plain(T)} s. Then f = 1 ÷ ${plain(T)} = ${plain(f)} Hz${u.unit === 'Hz' ? '' : ` = ${ans} ${u.unit}`}.`
			};
		}
	},
	{
		id: 'ac-f-to-period',
		type: 'gen',
		difficulty: 2,
		block: 'frequency',
		generate: (r) => {
			const f = r.pick([50, 60, 100, 500, 1000, 2000, 5000, 10000, 100e3, 500e3, 1e6, 2e6, 5e6, 10e6, 50e6]);
			const T = 1 / f;
			const u = scaled(T, 's');
			const ans = sig(u.value, 4);
			return {
				type: 'numeric',
				prompt: `What is the period of a ${scaledText(f, 'Hz')} signal? Answer in ${u.unit}.`,
				answer: ans,
				unit: u.unit,
				distractors: [sig(ans * 1000, 4), sig(ans / 1000, 4), sig(scaled(f, 'Hz').value, 4), sig(ans * 2, 4)],
				explain: `T = 1 ÷ f = 1 ÷ ${plain(f)} Hz = ${plain(T)} s = ${ans} ${u.unit}.`
			};
		}
	},
	{
		id: 'ac-hertz',
		type: 'mc',
		difficulty: 1,
		block: 'frequency',
		prompt: 'A frequency of 1 hertz (Hz) means:',
		choices: ['One complete cycle every second', 'One volt per second', 'One cycle every minute', 'A wave one metre long'],
		correct: 0,
		explain: 'Hertz counts cycles per second. 7 MHz means 7 million complete cycles every second.'
	},
	{
		id: 'ac-cycles-count',
		type: 'gen',
		difficulty: 2,
		block: 'frequency',
		generate: (r) => {
			const fMHz = r.pick([1.8, 3.5, 7, 10, 14, 21, 28, 50, 144]);
			const us = r.pick([1, 2, 10]);
			const ans = sig(fMHz * us, 4);
			return {
				type: 'numeric',
				prompt: `How many cycles does a ${fMHz} MHz signal go through in ${us} microsecond${us > 1 ? 's' : ''} (µs)?`,
				answer: ans,
				unit: '',
				// mixing up micro and milli gives ×1000 (kept below a million so it prints as a plain number)
				distractors: [sig(ans * 1000 < 1e6 ? ans * 1000 : ans * 100, 4), sig(ans / 1000, 4), sig(fMHz / us, 4), sig(ans * 10, 4)].filter((x) => x !== ans),
				explain: `${fMHz} MHz is ${plain(fMHz * 1e6)} cycles every second, which is ${fMHz} cycles every millionth of a second (µs). In ${us} µs: ${fMHz} × ${us} = ${num(ans, 4)} cycles.`
			};
		}
	},
	{
		id: 'ac-scope-frequency',
		type: 'gen',
		difficulty: 3,
		block: 'frequency',
		generate: (r) => {
			const s = scopeSignal(r);
			const u = scaled(s.f, 'Hz');
			const ans = sig(u.value, 4);
			return {
				type: 'numeric',
				prompt: `The oscilloscope shows a sine wave. Using the TIME/DIV setting, what is its frequency? Answer in ${u.unit}.`,
				answer: ans,
				unit: u.unit,
				distractors: [sig(ans * 2, 4), sig(ans / 2, 4), sig(ans * 10, 4), sig(scaled(1 / s.tDiv, 'Hz').value, 4)],
				explain: `One cycle spans ${s.periodDivs} divisions × ${scaledText(s.tDiv, 's')} = ${scaledText(s.period, 's')}. f = 1 ÷ ${scaledText(s.period, 's')} = ${ans} ${u.unit}.`,
				figure: scopeSvg(s, { maxWidth: 380 })
			};
		}
	},
	{
		id: 'ac-scope-peak',
		type: 'gen',
		difficulty: 2,
		block: 'frequency',
		generate: (r) => {
			const s = scopeSignal(r);
			return {
				type: 'numeric',
				prompt: 'The oscilloscope shows a sine wave. Using the VOLTS/DIV setting, what is its peak voltage? Answer in V.',
				answer: s.peak,
				unit: 'V',
				distractors: [sig(s.peak * 2, 3), sig(s.peakDivs, 3), sig(s.peak * 0.707, 3), sig(s.vDiv * 4, 3)].filter((x) => x !== s.peak),
				explain: `The peak is ${s.peakDivs} division${s.peakDivs === 1 ? '' : 's'} above the centre line. ${s.peakDivs} × ${scaledText(s.vDiv, 'V')} = ${num(s.peak)} V. (From top to bottom would be the peak-to-peak value, twice as much.)`,
				figure: scopeSvg(s, { maxWidth: 380 })
			};
		}
	},

	// ── wavelength ───────────────────────────────────────────────────────
	{
		id: 'ac-f-to-lambda',
		type: 'gen',
		difficulty: 1,
		block: 'wavelength',
		generate: (r) => {
			const f = r.pick([1.5, 3, 3.75, 5, 6, 7.5, 10, 12, 15, 20, 25, 30, 50, 60, 75, 100, 150, 300, 600]);
			const ans = sig(300 / f, 3);
			return {
				type: 'numeric',
				prompt: `What is the wavelength of a ${f} MHz signal? Answer in m.`,
				answer: ans,
				unit: 'm',
				distractors: [sig(f / 300, 3), sig(300 * f, 3), sig(ans * 2, 3), sig(ans / 2, 3)],
				explain: `λ = 300 ÷ f (with f in MHz) = 300 ÷ ${f} = ${ans} m.`
			};
		}
	},
	{
		id: 'ac-lambda-to-f',
		type: 'gen',
		difficulty: 1,
		block: 'wavelength',
		generate: (r) => {
			const l = r.pick([0.5, 0.7, 1, 2, 3, 5, 6, 10, 15, 20, 40, 75, 80, 100, 160, 200]);
			const ans = sig(300 / l, 3);
			return {
				type: 'numeric',
				prompt: `A radio wave has a wavelength of ${l} m. What is its frequency? Answer in MHz.`,
				answer: ans,
				unit: 'MHz',
				distractors: [sig(l / 300, 3), sig(300 * l, 3), sig(ans * 10, 3), sig(ans / 2, 3)],
				explain: `f = 300 ÷ λ = 300 ÷ ${l} = ${ans} MHz. The same handy “300” works both ways.`
			};
		}
	},
	{
		id: 'ac-lambda-khz',
		type: 'gen',
		difficulty: 3,
		block: 'wavelength',
		generate: (r) => {
			const kHz = r.pick([500, 600, 1000, 1500, 2000, 3000, 3750, 7500]);
			const ans = sig(300 / (kHz / 1000), 3);
			return {
				type: 'numeric',
				prompt: `What is the wavelength of a ${kHz} kHz signal? Answer in m.`,
				answer: ans,
				unit: 'm',
				distractors: [sig(300 / kHz, 3), sig(ans * 1000, 3), sig(kHz / 300, 3), sig(ans / 10, 3)],
				explain: `First convert to MHz: ${kHz} kHz = ${num(kHz / 1000)} MHz. Then λ = 300 ÷ ${num(kHz / 1000)} = ${ans} m. Skipping the conversion gives an answer 1000 times too small.`
			};
		}
	},
	{
		id: 'ac-wavelength-def',
		type: 'mc',
		difficulty: 1,
		block: 'wavelength',
		prompt: 'The wavelength of a wave is the distance between:',
		choices: [
			'Two neighbouring crests (or any two matching points one cycle apart)',
			'A crest and the next trough',
			'The transmitter and the receiver',
			'The top and bottom of the wave'
		],
		correct: 0,
		explain: 'One wavelength is the distance the wave travels during one full cycle, so you measure between matching points, crest to crest. Crest to trough is only half a wavelength.'
	},
	{
		id: 'ac-f-up-lambda',
		type: 'mc',
		difficulty: 1,
		block: 'wavelength',
		prompt: 'If the frequency of a radio wave is doubled, its wavelength:',
		choices: ['Halves', 'Doubles', 'Stays the same', 'Becomes four times longer'],
		correct: 0,
		explain: 'λ = c ÷ f, and the speed c stays the same. Twice as many cycles per second must each be half as long.'
	},
	{
		id: 'ac-which-band',
		type: 'gen',
		difficulty: 2,
		block: 'wavelength',
		generate: (r) => {
			const f = r.pick(SPOTS);
			const b = bandAt(f)!;
			const others = BANDS.filter((x) => x !== b).map((x) => `${x.name} band`);
			const { choices, correct } = choicesFrom(r, `${b.name} band`, others);
			return {
				type: 'mc',
				prompt: `A station is transmitting on <b>${f} MHz</b>. Which amateur band is that?`,
				choices,
				correct,
				explain: `λ = 300 ÷ ${f} ≈ ${num(300 / f, 2)} m. Band names are round nicknames for the wavelength, not exact values: this is the ${b.name} band (${b.lo}–${b.hi} MHz).`
			};
		}
	},
	{
		id: 'ac-light-speed',
		type: 'mc',
		difficulty: 1,
		block: 'wavelength',
		prompt: 'How fast do radio waves travel through space?',
		choices: ['About 300 000 km per second, the speed of light', 'About 340 metres per second, the speed of sound', 'About 300 km per second', 'It depends on the frequency'],
		correct: 0,
		explain: 'Radio waves are light you cannot see. They all travel at about 300 000 000 m/s in space, whatever their frequency: almost as fast in air, and somewhat slower inside cables.'
	},

	// ── peak, peak-to-peak, rms ──────────────────────────────────────────
	{
		id: 'ac-pk-to-rms',
		type: 'gen',
		difficulty: 2,
		block: 'rms',
		generate: (r) => {
			const pk = r.pick([10, 14.14, 20, 28.28, 50, 100, 141.4, 325]);
			const ans = sig(pk * 0.707, 3);
			return {
				type: 'numeric',
				prompt: `A sine wave has a peak voltage of ${pk} V. What is its rms voltage? Answer in V.`,
				answer: ans,
				unit: 'V',
				distractors: [sig(pk * 1.414, 3), sig(pk * 0.636, 3), sig(pk * 2, 3), sig(pk / 2, 3)],
				explain: `V rms = 0.707 × V pk = 0.707 × ${pk} = ${ans} V.`
			};
		}
	},
	{
		id: 'ac-rms-to-pk',
		type: 'gen',
		difficulty: 2,
		block: 'rms',
		generate: (r) => {
			const rms = r.pick([5, 10, 12, 50, 100, 120, 230]);
			const ans = sig(rms * 1.414, 3);
			return {
				type: 'numeric',
				prompt: `An AC voltmeter reads ${rms} V on a sine wave. What is the peak voltage? Answer in V.`,
				answer: ans,
				unit: 'V',
				distractors: [sig(rms * 0.707, 3), sig(rms * 2.828, 3), sig(rms * 2, 3), rms],
				explain: `A meter shows rms. V pk = 1.414 × V rms = 1.414 × ${rms} = ${ans} V.`
			};
		}
	},
	{
		id: 'ac-pp',
		type: 'gen',
		difficulty: 2,
		block: 'rms',
		generate: (r) => {
			const fromRms = r.chance(0.5);
			if (fromRms) {
				const rms = r.pick([5, 10, 50, 100, 230]);
				const ans = sig(rms * 2.828, 3);
				return {
					type: 'numeric',
					prompt: `A sine wave measures ${rms} V rms. What is its peak-to-peak voltage? Answer in V.`,
					answer: ans,
					unit: 'V',
					distractors: [sig(rms * 1.414, 3), sig(rms * 2, 3), sig(rms * 0.707, 3), sig(rms * 4, 3)],
					explain: `Peak = 1.414 × ${rms} = ${sig(rms * 1.414, 3)} V, and peak-to-peak is twice the peak: 2.828 × ${rms} = ${ans} V.`
				};
			}
			const pp = r.pick([20, 28.28, 56.56, 100, 200]);
			const ans = sig(pp / 2.828, 3);
			return {
				type: 'numeric',
				prompt: `A sine wave measures ${pp} V peak-to-peak on an oscilloscope. What is its rms voltage? Answer in V.`,
				answer: ans,
				unit: 'V',
				distractors: [sig(pp * 0.707, 3), sig(pp / 2, 3), sig(pp / 1.414 / 4, 3), sig(pp * 2.828, 3)],
				explain: `Halve it to get the peak (${num(pp / 2)} V), then × 0.707: ${ans} V rms. Or in one step: ${pp} ÷ 2.828 = ${ans} V.`
			};
		}
	},
	{
		id: 'ac-rms-power',
		type: 'gen',
		difficulty: 3,
		block: 'rms',
		generate: (r) => {
			const [pk, R] = r.pick<[number, number]>([
				[20, 50],
				[10, 50],
				[100, 50],
				[14.14, 10],
				[28.28, 100],
				[50, 25],
				[70.7, 50]
			]);
			const rms = pk * Math.SQRT1_2;
			const ans = sig((rms * rms) / R, 3);
			return {
				type: 'numeric',
				prompt: `A sine wave with a <b>peak</b> of ${pk} V is connected across a ${R} Ω resistor. What average power does the resistor dissipate? Answer in W.`,
				answer: ans,
				unit: 'W',
				distractors: [sig((pk * pk) / R, 3), sig(pk / R, 3), sig((pk * 0.707) / R, 3), sig(ans / 2, 3)],
				explain: `Power formulas need the rms value. V rms = 0.707 × ${pk} = ${num(rms)} V. P = V² ÷ R = ${num(rms)} × ${num(rms)} ÷ ${R} = ${ans} W. Using the peak voltage gives twice the real answer.`
			};
		}
	},
	{
		id: 'ac-rms-meaning',
		type: 'mc',
		difficulty: 2,
		block: 'rms',
		prompt: 'What does the <b>rms</b> value of an AC voltage tell you?',
		choices: [
			'The DC voltage that would make the same heat in a resistor',
			'The average of the voltage over a whole cycle',
			'The highest voltage reached during a cycle',
			'The voltage measured from the top of the wave to the bottom'
		],
		correct: 0,
		explain: 'rms is the “heating equivalent”: 230 V rms mains heats a kettle exactly as much as 230 V DC would. The full-cycle average is zero; the others are peak and peak-to-peak.'
	},
	{
		id: 'ac-average',
		type: 'gen',
		difficulty: 3,
		block: 'rms',
		generate: (r) => {
			const pk = r.pick([10, 20, 50, 100]);
			const full = r.chance(0.35);
			if (full)
				return {
					type: 'numeric',
					prompt: `A sine wave has a peak of ${pk} V. What is its average voltage over one <b>complete</b> cycle? Answer in V.`,
					answer: 0,
					unit: 'V',
					distractors: [sig(pk * 0.636, 3), sig(pk * 0.707, 3), pk / 2],
					explain: 'Over a whole cycle the positive half and the negative half are exactly equal and opposite, so the average is zero. That is why we need rms!'
				};
			const ans = sig(pk * 0.636, 3);
			return {
				type: 'numeric',
				prompt: `A sine wave has a peak of ${pk} V. What is its average voltage over one <b>half</b>-cycle? Answer in V.`,
				answer: ans,
				unit: 'V',
				distractors: [sig(pk * 0.707, 3), pk / 2, sig(pk * 1.414, 3), 0],
				explain: `Over a half-cycle the average is 0.636 × peak = ${ans} V. Don't mix it up with rms (0.707 × peak).`
			};
		}
	},
	{
		id: 'ac-meter-reads',
		type: 'mc',
		difficulty: 1,
		block: 'rms',
		prompt: 'A normal AC voltmeter connected to a sine wave displays its:',
		choices: ['rms value', 'Peak value', 'Peak-to-peak value', 'Instantaneous value'],
		correct: 0,
		explain: 'AC meters are calibrated to show rms, because that is the value that works in Ohm’s law and power calculations just like DC.'
	},

	// ── mains ────────────────────────────────────────────────────────────
	{
		id: 'ac-mains-peak',
		type: 'mc',
		difficulty: 2,
		block: 'mains',
		prompt: 'European mains electricity is 230 V rms. What is its peak voltage, approximately?',
		choices: ['325 V', '230 V', '163 V', '650 V'],
		correct: 0,
		explain: 'Peak = 1.414 × 230 ≈ 325 V. 650 V is the peak-to-peak value, and 163 V is what you get by wrongly multiplying by 0.707.'
	},
	{
		id: 'ac-mains-period',
		type: 'numeric',
		difficulty: 1,
		block: 'mains',
		prompt: 'Mains electricity in Europe is 50 Hz. How long does one cycle last? Answer in ms.',
		answer: 20,
		unit: 'ms',
		distractors: [50, 2, 0.02, 200],
		explain: 'T = 1 ÷ 50 = 0.02 s = 20 ms.'
	},
	{
		id: 'ac-mains-freq',
		type: 'mc',
		difficulty: 1,
		block: 'mains',
		prompt: 'What is the frequency of the mains supply in Ireland, the UK and the rest of Europe?',
		choices: ['50 Hz', '60 Hz', '230 Hz', '100 Hz'],
		correct: 0,
		explain: 'Europe and most of the world use 50 Hz. North America and some other countries use 60 Hz.'
	},
	{
		id: 'ac-mains-insulation',
		type: 'mc',
		difficulty: 2,
		block: 'mains',
		prompt: 'Why must a capacitor or cable used on 230 V rms mains be rated for at least about 325 V?',
		choices: [
			'Because the voltage actually peaks at about 325 V in every cycle',
			'Because mains voltage rises by 40 % at night',
			'Because rms values are always rounded down',
			'Because a safety margin of exactly 95 V is required by law'
		],
		correct: 0,
		explain: 'The rms value describes the heating effect, but insulation has to survive the highest instantaneous voltage: the peak, 1.414 × 230 ≈ 325 V, twice every cycle.'
	},

	// ── phase ────────────────────────────────────────────────────────────
	{
		id: 'ac-phase-def',
		type: 'mc',
		difficulty: 1,
		block: 'phase',
		prompt: 'Two sine waves have the same frequency but cross zero at different moments. They have:',
		choices: ['A phase difference', 'A harmonic difference', 'Different wavelengths', 'Different amplitudes'],
		correct: 0,
		explain: 'Same frequency, shifted in time: that shift is the phase difference, measured in degrees of a cycle.'
	},
	{
		id: 'ac-phase-figure',
		type: 'gen',
		difficulty: 2,
		block: 'phase',
		generate: (r) => {
			const deg = r.pick([90, -90, 180]);
			const correctText =
				deg === 180 ? 'A and B are 180° out of phase' : deg > 0 ? 'B leads A by 90°' : 'B lags A by 90°';
			const pool = ['B leads A by 90°', 'B lags A by 90°', 'A and B are 180° out of phase', 'A and B are in phase', 'B has twice the frequency of A'];
			const { choices, correct } = choicesFrom(r, correctText, pool);
			return {
				type: 'mc',
				prompt: 'The graph shows two waves, A (solid) and B (dashed), over two cycles. Time runs from left to right. Which statement is true?',
				choices,
				correct,
				explain:
					deg === 180
						? 'When A is at its highest, B is at its lowest: they are exactly opposite, 180° out of phase (antiphase). If they were the same size, adding them would cancel them completely.'
						: `Look at the first peaks. B peaks a quarter of a cycle ${deg > 0 ? 'before' : 'after'} A, so B ${deg > 0 ? 'leads' : 'lags'} A by 90°. Earlier means leading.`,
				figure: wavesSvg(
					[
						{ stroke: WAVE_A, label: 'A' },
						{ stroke: WAVE_B, phase: deg, dash: '9 5', label: 'B', amp: 0.85 }
					],
					{ cycles: 2, width: 480, height: 170, label: 'Two sine waves A and B' }
				)
			};
		}
	},
	{
		id: 'ac-phase-time',
		type: 'gen',
		difficulty: 3,
		block: 'phase',
		generate: (r) => {
			// nothing above 180°: a 270° shift is also a 90° shift the other way, so it would have two answers
			const deg = r.pick([36, 45, 90, 180]);
			const fkHz = r.pick([1, 2, 5, 10]);
			const Tus = 1000 / fkHz;
			const ans = sig((Tus * deg) / 360, 3);
			return {
				type: 'numeric',
				prompt: `Two ${fkHz} kHz signals are ${deg}° out of phase. By how much time are they shifted? Answer in µs.`,
				answer: ans,
				unit: 'µs',
				distractors: [sig(deg / fkHz, 3), sig((Tus * 360) / deg, 3), sig(Tus, 3), sig(ans * 2, 3)],
				explain: `One cycle of ${fkHz} kHz lasts ${num(Tus)} µs, and that is 360°. ${deg}° is ${deg}/360 of a cycle: ${num(Tus)} × ${deg} ÷ 360 = ${ans} µs.`
			};
		}
	},
	{
		id: 'ac-antiphase-add',
		type: 'mc',
		difficulty: 2,
		block: 'phase',
		prompt: 'Two sine waves of the same frequency and amplitude are 180° out of phase. What happens if you add them together?',
		choices: ['They cancel, leaving nothing', 'The result has twice the amplitude', 'The result has twice the frequency', 'The result is shifted by 90°'],
		correct: 0,
		explain: 'Whenever one is at +V the other is at −V, so the sum is always zero. Noise-cancelling headphones use exactly this trick.'
	},
	{
		id: 'ac-lead-lag',
		type: 'gen',
		difficulty: 2,
		block: 'phase',
		generate: (r) => {
			const [frac, deg] = r.pick<[string, number]>([
				['a quarter of a cycle', 90],
				['half a cycle', 180],
				['an eighth of a cycle', 45],
				['a sixth of a cycle', 60]
			]);
			const early = r.chance(0.5);
			const ans = deg;
			return {
				type: 'numeric',
				prompt: `Signal B reaches each of its peaks ${frac} ${early ? 'before' : 'after'} signal A. By how many degrees does B ${early ? 'lead' : 'lag'} A? Answer in degrees.`,
				answer: ans,
				unit: 'degrees',
				distractors: [360 - deg === deg ? 45 : 360 - deg, deg / 2, deg * 2 === 360 ? 120 : deg * 2, 360],
				explain: `A full cycle is 360°, so ${frac} is ${deg}°. Reaching the peak ${early ? 'earlier means leading' : 'later means lagging'}.`
			};
		}
	},

	// ── harmonics ────────────────────────────────────────────────────────
	{
		id: 'ac-harmonic-f',
		type: 'gen',
		difficulty: 1,
		block: 'harmonics',
		generate: (r) => {
			const f = r.pick([3.6, 3.7, 7.05, 7.1, 10.12, 14.2, 21.2, 50.2, 144.3, 145.5]);
			const n = r.int(2, 5);
			const ans = sig(f * n, 5);
			return {
				type: 'numeric',
				prompt: `What is the frequency of the ${ordinal(n)} harmonic of ${f} MHz? Answer in MHz.`,
				answer: ans,
				unit: 'MHz',
				distractors: [sig(f / n, 4), sig(f * (n + 1), 5), sig(f + n, 4), sig(f * (n - 1), 5)].filter((x) => x !== f),
				explain: `The ${ordinal(n)} harmonic is exactly ${n} × the fundamental: ${n} × ${f} = ${ans} MHz.`
			};
		}
	},
	{
		id: 'ac-harmonic-band',
		type: 'gen',
		difficulty: 2,
		block: 'harmonics',
		generate: (r) => {
			const [f, n] = r.pick<[number, number]>([
				[3.55, 2],
				[7.05, 2],
				[7.05, 3],
				[14.1, 2],
				[7.1, 4],
				[144.3, 3],
				[145.5, 3],
				[10.12, 5],
				[145, 2],
				[14.3, 3],
				[3.7, 3]
			]);
			const h = f * n;
			const b = bandAt(h);
			// the band edges are printed in every choice: they are only taught later, in Band Plans
			const inBand = (x: (typeof BANDS)[number]) => `In the ${x.name} amateur band (${num(x.lo, 6)}–${num(x.hi, 6)} MHz)`;
			const right = b ? inBand(b) : 'Outside every amateur band';
			const others = BANDS.filter((x) => x !== b);
			const nearBands = others.filter((x) => /^(10|15|17|20|30|40|80|6) m$|^(70|23) cm$/.test(x.name));
			const pool = [...(nearBands.length >= 3 ? nearBands : others).map(inBand), ...(b ? ['Outside every amateur band'] : [])];
			const { choices, correct } = choicesFrom(r, right, pool);
			return {
				type: 'mc',
				prompt: `A transmitter on ${f} MHz also leaks a little of its ${ordinal(n)} harmonic. Where does that harmonic land? (Each choice gives the band’s edges.)`,
				choices,
				correct,
				explain: `${n} × ${f} = ${num(h, 5)} MHz, which is ${b ? `inside the ${b.name} band` : 'outside the amateur bands, where it could interfere with other radio users'}.`
			};
		}
	},
	{
		id: 'ac-fundamental',
		type: 'mc',
		difficulty: 1,
		block: 'harmonics',
		prompt: 'The original frequency of a signal, before any harmonics, is called the fundamental. What else is it called?',
		choices: ['The first harmonic', 'The zeroth harmonic', 'The second harmonic', 'The carrier harmonic'],
		correct: 0,
		explain: 'The fundamental counts as harmonic number 1 (1 × f). The 2nd harmonic is 2 × f, the 3rd is 3 × f, and so on.'
	},
	{
		id: 'ac-harmonic-problem',
		type: 'mc',
		difficulty: 2,
		block: 'harmonics',
		prompt: 'Why must a transmitter keep its harmonics very weak?',
		choices: [
			'They are radiated on other frequencies, possibly outside the amateur bands, and can cause interference',
			'They make the transmitter use less power',
			'They change the wavelength of the wanted signal',
			'Harmonics only matter for receivers, not transmitters'
		],
		correct: 0,
		explain: 'A harmonic is a real signal on 2 ×, 3 × … the frequency. If it lands on someone else’s service (aircraft, broadcast, emergency radio) it causes interference, and you are responsible for it.'
	},
	{
		id: 'ac-harmonic-reverse',
		type: 'gen',
		difficulty: 3,
		block: 'harmonics',
		generate: (r) => {
			const [h, n] = r.pick<[number, number]>([
				[435, 3],
				[289, 2],
				[21.15, 3],
				[14.2, 2],
				[28.4, 4]
			]);
			const ans = sig(h / n, 4);
			return {
				type: 'numeric',
				prompt: `A signal is found on ${h} MHz. It is the ${ordinal(n)} harmonic of a transmitter. What frequency is the transmitter on? Answer in MHz.`,
				answer: ans,
				unit: 'MHz',
				distractors: [sig(h * n, 4), sig(h / (n + 1), 4), sig(h - n, 4), sig(h / (n - 1 || 2), 4)],
				explain: `The ${ordinal(n)} harmonic is ${n} × the fundamental, so the fundamental is ${h} ÷ ${n} = ${ans} MHz.`
			};
		}
	},
	{
		id: 'ac-lowpass',
		type: 'mc',
		difficulty: 2,
		block: 'harmonics',
		prompt: 'Which filter, fitted after a short-wave (HF) transmitter, reduces its harmonics?',
		choices: ['A low-pass filter', 'A high-pass filter', 'A filter that passes only the harmonics', 'No filter can reduce harmonics'],
		correct: 0,
		explain: 'Harmonics are always higher in frequency than the wanted signal. A low-pass filter lets the lower (wanted) frequency through and blocks those above it.'
	},

	// ── the carrier ──────────────────────────────────────────────────────
	{
		id: 'ac-carrier-info',
		type: 'mc',
		difficulty: 1,
		block: 'carrier',
		prompt: 'A transmitter sends a pure, unchanging sine wave. What information does it carry?',
		choices: [
			'None, except that the transmitter is on',
			'Speech, as long as the frequency is in an amateur band',
			'The call sign of the station automatically',
			'The time and the date'
		],
		correct: 0,
		explain: 'A pure carrier is the same every cycle, so there is nothing to decode. To carry information, something about it has to change: that is modulation.'
	},
	{
		id: 'ac-modulation-word',
		type: 'mc',
		difficulty: 1,
		block: 'carrier',
		prompt: 'The process of putting information (voice or data) onto a carrier wave is called:',
		choices: ['Modulation', 'Rectification', 'Amplification', 'Propagation'],
		correct: 0,
		explain: 'Modulating means changing the carrier, its strength (AM), its frequency (FM) or simply switching it on and off (CW), in step with the information.'
	},
	{
		id: 'ac-carrier-dial',
		type: 'mc',
		difficulty: 1,
		block: 'carrier',
		prompt: 'You turn the tuning dial of a transmitter. What are you choosing?',
		choices: [
			'The frequency of the carrier wave',
			'The peak voltage of your speech',
			'The period of the sounds you speak',
			'The phase difference between you and the listener'
		],
		correct: 0,
		explain: 'The dial sets the carrier frequency: the pure sine wave that your voice or data is then impressed on by modulation.'
	},
	{
		id: 'ac-match-terms',
		type: 'match',
		difficulty: 1,
		block: 'wavelength',
		prompt: 'Match each word with what it describes.',
		pairs: [
			['Amplitude', 'How high the wave goes (its peak)'],
			['Period', 'How long one cycle takes'],
			['Frequency', 'How many cycles happen each second'],
			['Wavelength', 'How far the wave travels during one cycle']
		],
		explain: 'Amplitude is height, period is time, frequency is cycles per second (1 ÷ period), wavelength is distance (300 ÷ f in MHz).'
	},
	{
		id: 'ac-order-freq',
		type: 'order',
		difficulty: 2,
		block: 'wavelength',
		prompt: 'Put these signals in order of frequency, lowest first.',
		items: ['Mains electricity (50 Hz)', 'A whistle (about 2 kHz)', 'The 80 m band (3.6 MHz)', 'The 2 m band (145 MHz)', 'The 70 cm band (435 MHz)'],
		explain: 'Hz, then kHz (thousands), then MHz (millions). Longer wavelength means lower frequency: 80 m is lower than 2 m, which is lower than 70 cm.'
	}
]);
