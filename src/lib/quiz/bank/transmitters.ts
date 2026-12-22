import { defineBank, choicesFrom } from './define';
import { num, sig } from '../format';
import { TX_DIAGRAMS, chainLabels, diagramHtml, labelOf, type TxKind } from '../../content/data/transmitters-diagrams';

const mhz = (v: number) => v.toFixed(3);
/** a value in watts or amps, tidy for an explanation */
const w = (v: number) => num(sig(v, 3));

export default defineBank('transmitters', 'A5', [
	// ── inside a transmitter ─────────────────────────────────────────────
	{
		id: 'tx-transceiver',
		type: 'mc',
		difficulty: 1,
		block: 'inside',
		prompt: 'In amateur radio, what is a <b>transceiver</b>?',
		choices: [
			'A transmitter and a receiver combined in one unit',
			'A transmitter that works on two bands at the same time',
			'An amplifier that sits between the radio and the antenna',
			'A receiver that decodes digital modes for a computer'
		],
		correct: 0,
		explain:
			'TRANSmitter + reCEIVER = transceiver: both halves in one box, sharing the same tuning and controls. Amateurs usually just call it “the radio”. An amplifier after the radio is a linear amplifier, and a two-band radio is a dual-band radio: different things.'
	},
	{
		id: 'tx-jobs-match',
		type: 'match',
		difficulty: 1,
		block: 'inside',
		prompt: 'Match each transmitter stage to its job.',
		pairs: [
			['Oscillator', 'Makes a steady RF wave'],
			['Modulator', 'Puts your voice or data onto the wave'],
			['Filter', 'Removes unwanted frequencies'],
			['Power amplifier', 'Raises the power sent to the antenna']
		],
		explain:
			'Every transmitter does the same four jobs: make a wave (oscillator), add the message (modulator, or a Morse key for CW), clean it up (filters) and make it strong (power amplifier). The amplifier does not choose the frequency, and the filter adds nothing: it only takes away.'
	},
	{
		id: 'tx-build-own',
		type: 'mc',
		difficulty: 1,
		block: 'inside',
		prompt: 'May a licensed radio amateur build and use their own transmitter?',
		choices: [
			'Yes: the licence allows you to build and use your own transmitters and receivers',
			'No: only factory-made, CE-marked radios may transmit',
			'Only receivers may be home-made; transmitters must be bought',
			'Only if it gives out less than 5 W'
		],
		correct: 0,
		explain:
			'Building your own equipment is one of the things the amateur licence is for, and kits make it easy to start. You are responsible for a clean signal, but there is no CE-mark rule for amateur home-built gear and no 5 W limit just because you built it yourself.'
	},

	// ── PEP and average power ────────────────────────────────────────────
	{
		id: 'tx-pep-def',
		type: 'mc',
		difficulty: 1,
		block: 'power',
		prompt: 'What is the <b>peak envelope power</b> (PEP) of a transmitter?',
		choices: [
			'The average power over one RF cycle at the highest crest of the envelope',
			'The power at the single instant when the RF voltage is highest',
			'The power averaged over several minutes of transmitting',
			'The DC power the final amplifier takes from its supply'
		],
		correct: 0,
		explain:
			'PEP is the power during the strongest moment of the signal, averaged over one RF cycle there (so it uses the rms value). The single instant at the top of one cycle would give twice that. Averaging over minutes gives the average power, and the DC input power is bigger again because no amplifier is 100 % efficient.'
	},
	{
		id: 'tx-pep-from-volts',
		type: 'gen',
		difficulty: 2,
		block: 'power',
		generate: (r) => {
			const v = r.pick([20, 40, 50, 60, 80, 100, 120, 150, 200]);
			const pep = (v * v) / 100;
			const rms = sig(0.707 * v, 3);
			return {
				type: 'numeric',
				prompt: `An oscilloscope across a 50 Ω dummy load shows the highest crest of a transmitter’s envelope at ${v} V peak. What is the PEP? Answer in W.`,
				answer: pep,
				unit: 'W',
				distractors: [2 * pep, sig(1.414 * pep, 3), pep / 2],
				explain: `Turn the peak into rms first: 0.707 × ${v} V = ${num(rms)} V. Then P = V² ÷ R = ${num(rms)}² ÷ 50 ≈ <b>${num(pep)} W</b>. Shortcut: V<sub>pk</sub>² ÷ (2 × 50) = ${v * v} ÷ 100. Squaring the peak voltage directly gives ${num(2 * pep)} W, twice too much.`
			};
		}
	},
	{
		id: 'tx-ireland-pep',
		type: 'mc',
		difficulty: 1,
		block: 'power',
		section: 'B10',
		prompt: 'In Ireland, how is the power limit stated on almost every amateur band?',
		choices: [
			'As PEP, measured at the output of the transmitter, or of the amplifier if one is used',
			'As average power, measured at the antenna',
			'As EIRP, on every band',
			'As the DC input power to the final stage'
		],
		correct: 0,
		explain:
			'Irish limits are PEP at the output socket of the transmitter, or of the linear amplifier if you use one. EIRP (which also counts feeder loss and antenna gain) is used only for a few exceptions, notably part of the 60 m band. Average power and DC input power are not what the rules use.'
	},
	{
		id: 'tx-ssb-pep-tone',
		type: 'mc',
		difficulty: 1,
		block: 'power',
		section: 'B10',
		prompt: 'To measure the PEP of an SSB transmitter the way the Irish rules require, what do you feed into its audio input?',
		choices: [
			'A steady 1 kHz tone',
			'Normal speech, read at a steady pace',
			'No audio at all, so that the carrier can be measured',
			'A steady 10 kHz tone'
		],
		correct: 0,
		explain:
			'One steady audio tone makes an SSB transmitter send one steady RF wave with a flat envelope, so the meter reading is steady and easy to compare. Speech makes the needle dance. With no audio, SSB sends nothing at all (it has no carrier), and 10 kHz is far outside the SSB filter.'
	},

	// ── duty cycle ───────────────────────────────────────────────────────
	{
		id: 'tx-duty-match',
		type: 'match',
		difficulty: 1,
		block: 'duty-cycle',
		prompt: 'Match each mode to its modulation duty cycle.',
		pairs: [
			['SSB voice, no speech processor', '20 %'],
			['CW', '40 %'],
			['FT8', '42 %'],
			['FM', '100 %']
		],
		explain:
			'SSB voice reaches full power only on the loudest syllables: 20 %. CW is at full power only while the key is down: 40 %. FT8 sends at full power but rests every other 15-second slot: 42 %. FM is always at full power: 100 %. (A speech processor lifts SSB to about 40 %.)'
	},
	{
		id: 'tx-avg-from-duty',
		type: 'gen',
		difficulty: 2,
		block: 'duty-cycle',
		generate: (r) => {
			const p = r.pick([50, 100, 200, 400]);
			const [mode, d, what] = r.pick<[string, number, string]>([
				['SSB voice', 0.2, 'you talk on SSB voice (no speech processor)'],
				['CW', 0.4, 'you send ordinary CW text (dots, dashes and the gaps between them)'],
				['FM', 1, 'you talk on FM'],
				['RTTY', 1, 'you send text on RTTY']
			]);
			const ans = p * d;
			const distractors = d < 1 ? [p, p * (1 - d), (p * d) / 2] : [p / 2, p * 0.2, p * 0.4];
			return {
				type: 'numeric',
				prompt: `Your transmitter is set to ${p} W PEP, and ${what} for several minutes in one long over, never stopping to listen. About what average power does it produce? Answer in W.`,
				answer: ans,
				unit: 'W',
				distractors,
				explain: `Average = PEP × duty factor = ${p} W × ${d === 1 ? '1' : d} = <b>${num(ans)} W</b>. ${
					d < 1
						? `The duty factor is the share of time at full power, so it multiplies the PEP. Using the other ${num(100 - d * 100)} % would give the time at rest, not the power.`
						: `${mode.split(' ')[0]} never rests: it is at full power all the time, so its average equals its PEP.`
				}`
			};
		}
	},
	{
		id: 'tx-exposure-avg',
		type: 'gen',
		difficulty: 3,
		block: 'duty-cycle',
		section: 'A1',
		generate: (r) => {
			const p = r.pick([50, 100, 400]);
			if (r.chance(0.3)) {
				const ans = 0.42 * p;
				return {
					type: 'numeric',
					prompt: `For an RF exposure check you average over 6 minutes. You call and answer on FT8 at ${p} W PEP for the whole 6 minutes. About what average power do you produce? Answer in W.`,
					answer: ans,
					unit: 'W',
					distractors: [0.21 * p, p, 0.5 * p],
					explain: `FT8’s duty factor is 0.42: ${p} W × 0.42 = <b>${num(ans)} W</b>. FT8 already spends every other 15-second slot listening, and that is built into its 42 %, so you don’t halve it again (that would give ${num(0.21 * p)} W, too low).`
				};
			}
			const [mode, d] = r.pick<[string, number]>([
				['SSB voice (no speech processor)', 0.2],
				['CW', 0.4],
				['FM', 1]
			]);
			const ans = p * d * 0.5;
			return {
				type: 'numeric',
				prompt: `For an RF exposure check you average over 6 minutes. You run ${p} W PEP on ${mode} and transmit half the time, listening the rest. What average power do you produce? Answer in W.`,
				answer: ans,
				unit: 'W',
				distractors: d < 1 ? [p * d, p * 0.5, p] : [p, p * 0.25, p * 0.2],
				explain: `Multiply PEP by both duty factors: the mode’s (${d === 1 ? '1' : d}) and yours (0.5, transmitting half the time). ${p} W × ${d === 1 ? '1' : d} × 0.5 = <b>${num(ans)} W</b>. ${
					d < 1 ? 'Leaving either factor out makes the answer too big.' : 'FM’s factor of 1 changes nothing, but leaving out your 0.5 doubles the answer.'
				}`
			};
		}
	},
	{
		id: 'tx-rtty-derate',
		type: 'mc',
		difficulty: 3,
		block: 'duty-cycle',
		prompt: 'A 100 W transceiver’s manual says: “For RTTY, set the power to 50 W or less.” Why?',
		choices: [
			'RTTY keeps the transmitter at full power all the time, so the average power and the heat in the finals equal the PEP',
			'RTTY needs a linear amplifier, and this transceiver’s final amplifier is class C',
			'Above 50 W, RTTY would break the licence power limit',
			'RTTY makes a higher PEP than SSB voice does at the same power setting'
		],
		correct: 0,
		explain:
			'On SSB voice the average is only about 20 % of PEP, so the finals easily shed the heat at 100 W. RTTY never rests: its average equals its PEP, and many radios can’t shed 100 W worth of heat continuously. The PEP and the licence limit are the same in both modes; it is the duty cycle that differs.'
	},
	{
		id: 'tx-op-duty',
		type: 'mc',
		difficulty: 1,
		block: 'duty-cycle',
		prompt: 'What is the <b>operational</b> duty cycle?',
		choices: [
			'The share of an averaging period, such as 6 minutes, that the operator actually transmits',
			'The share of time a mode spends at full power',
			'The RF output power divided by the power taken from the supply',
			'The share of the rated PEP that the manual allows for data modes'
		],
		correct: 0,
		explain:
			'The operational duty cycle belongs to you: how much of the time you are transmitting rather than listening (often about 50 % in a chat). The share of time a mode spends at full power is the modulation duty cycle, which belongs to the mode. Output ÷ input is efficiency.'
	},

	// ── efficiency, heat and the 50 Ω output ─────────────────────────────
	{
		id: 'tx-eff-calc',
		type: 'gen',
		difficulty: 2,
		block: 'efficiency',
		generate: (r) => {
			const all: [number, number, number][] = [
				[50, 50, 100],
				[100, 50, 200],
				[100, 80, 125],
				[60, 60, 100],
				[120, 60, 200],
				[100, 40, 250],
				[20, 40, 50],
				[25, 25, 100]
			];
			const kind = r.pick(['in', 'eta', 'heat'] as const);
			const [out, eta, pin] = r.pick(kind === 'heat' ? all.filter((t) => t[1] !== 50) : all);
			const heat = pin - out;
			if (kind === 'in')
				return {
					type: 'numeric',
					prompt: `A transmitter gives ${out} W of RF at ${eta} % efficiency. How much power does it take from its supply? Answer in W.`,
					answer: pin,
					unit: 'W',
					distractors: [(out * eta) / 100, heat === out ? out * 3 : heat, out === heat ? pin * 2 : out],
					explain: `Efficiency = P<sub>out</sub> ÷ P<sub>DC</sub>, so P<sub>DC</sub> = P<sub>out</sub> ÷ efficiency = ${out} W ÷ ${eta / 100} = <b>${pin} W</b>. The supply power is always bigger than the RF out; multiplying by ${eta / 100} would make it smaller, which can’t be right.`
				};
			if (kind === 'eta') {
				// near misses, all possible values: the heat's share, the heat in watts read as a percentage, then nearby slips
				const wrong = [100 - eta, heat, eta + 15, eta - 15, eta + 25, eta - 25].filter((x) => x > 0 && x < 100 && x !== eta);
				return {
					type: 'numeric',
					prompt: `A transmitter takes ${pin} W from its supply and gives ${out} W of RF. What is its efficiency? Answer in %.`,
					answer: eta,
					unit: '%',
					distractors: [...new Set(wrong)].slice(0, 3),
					explain: `Efficiency = P<sub>out</sub> ÷ P<sub>DC</sub> × 100 % = ${out} ÷ ${pin} × 100 = <b>${eta} %</b>. The rest, ${heat} W (${100 - eta} % of the supply power), becomes heat: that share is the waste, not the efficiency. Dividing the other way (P<sub>DC</sub> ÷ P<sub>out</sub>) gives more than 100 %, which is impossible.`
				};
			}
			return {
				type: 'numeric',
				prompt: `A transmitter takes ${pin} W from its supply and gives ${out} W of RF. How much power becomes heat? Answer in W.`,
				answer: heat,
				unit: 'W',
				distractors: [pin, out, pin + out],
				explain: `Whatever doesn’t leave as RF becomes heat: ${pin} W − ${out} W = <b>${heat} W</b>. That is why the finals need a heatsink and often a fan.`
			};
		}
	},
	{
		id: 'tx-eff-current',
		type: 'gen',
		difficulty: 3,
		block: 'efficiency',
		generate: (r) => {
			const [p, eta] = r.pick<[number, number]>([
				[50, 50],
				[100, 50],
				[100, 40],
				[25, 50],
				[100, 60]
			]);
			const pin = p / (eta / 100);
			const ans = sig(pin / 13.8, 3);
			return {
				type: 'numeric',
				prompt: `A mobile transceiver gives ${p} W of RF from a 13.8 V supply, at ${eta} % efficiency. About what current does it draw? Answer in A.`,
				answer: ans,
				unit: 'A',
				tolerance: 0.03,
				distractors: [sig(p / 13.8, 3), sig((p * eta) / 100 / 13.8, 3), sig((2 * pin) / 13.8, 3)],
				explain: `First the supply power: P<sub>DC</sub> = ${p} W ÷ ${eta / 100} = ${w(pin)} W. Then I = P<sub>DC</sub> ÷ V = ${w(pin)} W ÷ 13.8 V ≈ <b>${num(ans)} A</b>. Dividing ${p} W straight by 13.8 V (${num(sig(p / 13.8, 3))} A) forgets the ${w(pin - p)} W that turns into heat.`
			};
		}
	},
	{
		id: 'tx-class-for-mode',
		type: 'gen',
		difficulty: 3,
		block: 'efficiency',
		generate: (r) => {
			const kind = r.pick(['ssb', 'cw', 'fm', 'sdr'] as const);
			const mode = { ssb: 'an SSB transmitter', cw: 'a CW transmitter', fm: 'an FM transmitter', sdr: 'an all-mode SDR transmitter' }[kind];
			const linear = kind === 'ssb' || kind === 'sdr';
			const choices = linear
				? [
						'Class AB: linear enough for this signal, and more efficient than class A',
						'Class C: it is the most efficient class, and that matters most here',
						'Class A: it is the most efficient class',
						'Class C: this signal’s amplitude never changes'
					]
				: [
						kind === 'cw'
							? 'Class C: the carrier is only ever fully on or fully off, so there are no in-between levels to keep'
							: 'Class C: FM’s amplitude is constant and carries no information, so its distortion doesn’t matter',
						'Class AB: this signal must be amplified linearly',
						'Class A: it is the most efficient class',
						'Class C: it is the most linear class'
					];
			const why = {
				ssb: 'SSB carries your voice in its amplitude: every in-between level matters, so the final amplifier must be linear.',
				sdr: 'An all-mode radio may send SSB or AM, whose amplitude carries the message, so its final amplifier must be linear.',
				cw: 'CW’s message is in its timing: the carrier is either fully on or fully off, with no in-between levels for an amplifier to get wrong, so linearity doesn’t matter.',
				fm: 'FM’s message is in its frequency: its amplitude stays constant, so linearity doesn’t matter.'
			}[kind];
			return {
				type: 'mc',
				prompt: `Which class suits the final amplifier of ${mode} best?`,
				choices,
				correct: 0,
				explain: linear
					? `${why} Class A is the most linear but wastes most of its power (up to about 30 % efficient); class AB is linear enough and up to about 60 % efficient. Class C would distort the signal and splatter.`
					: `${why} The efficient class C (around 80 %) is fine, with good filtering for its harmonics. Class C is the least linear class, not the most, and class A is the least efficient.`
			};
		}
	},
	{
		id: 'tx-nominal-50',
		type: 'mc',
		difficulty: 1,
		block: 'efficiency',
		prompt: 'What load impedance do commercial transmitters and amplifiers expect at their antenna socket?',
		choices: ['25 Ω', '50 Ω', '75 Ω', '300 Ω'],
		correct: 1,
		keepOrder: true,
		explain:
			'Commercial radios and amplifiers are designed to deliver their power into 50 Ω, which matches the common coax cables. 75 Ω is TV coax and 300 Ω is old ribbon cable. Inside, an output network converts between the final amplifier and that 50 Ω.'
	},
	{
		id: 'tx-output-network',
		type: 'mc',
		difficulty: 2,
		block: 'efficiency',
		prompt: 'What does a transmitter’s <b>output network</b> (often a pi network, also called a pi tank) do?',
		choices: [
			'Matches the final amplifier to the 50 Ω load, without distorting the signal',
			'Isolates the oscillator, so that keying can’t pull its frequency',
			'Removes the unwanted sideband from an SSB signal',
			'Measures the power going to the antenna'
		],
		correct: 0,
		explain:
			'The output network sits between the final amplifier and the antenna socket. It converts between the impedance the amplifier works best into and the 50 Ω the feeder expects, and, being made of capacitors and a coil in a π shape (hence “pi tank”), it also acts as a low-pass filter. Isolating the oscillator is the buffer’s job; removing a sideband is the SSB filter’s.'
	},

	{
		id: 'tx-amp-heat',
		type: 'gen',
		difficulty: 3,
		block: 'efficiency',
		generate: (r) => {
			const pep = r.pick([100, 200, 400]);
			const [mode, dPct] = r.pick<[string, number]>([
				['SSB voice (no speech processor)', 20],
				['CW', 40],
				['RTTY', 100]
			]);
			// SSB needs a linear amplifier, so it never gets the class C figure of 80 %
			const eta = r.pick(dPct === 20 ? [40, 50] : [40, 80]);
			const avg = (pep * dPct) / 100;
			const pin = (avg * 100) / eta;
			const heat = pin - avg;
			const atPep = (pep * 100) / eta - pep;
			const wrong = [atPep, pin, avg, (avg * (100 - eta)) / 100].filter((x) => Math.abs(x - heat) > 1e-9);
			return {
				type: 'numeric',
				prompt: `An amplifier is ${eta} % efficient. You run it at ${pep} W PEP on ${mode}, sending steadily for several minutes. On average, how much power does it turn into heat while you transmit? Answer in W.`,
				answer: heat,
				unit: 'W',
				distractors: [...new Set(wrong)].slice(0, 3),
				explain: `Three steps. 1. Average RF out: ${pep} W × ${dPct === 100 ? '1' : dPct / 100} = ${num(avg)} W. 2. Power from the supply: ${num(avg)} W ÷ ${eta / 100} = ${num(pin)} W. 3. Heat = in − out = ${num(pin)} − ${num(avg)} = <b>${num(heat)} W</b>.${
					dPct < 100
						? ` Forgetting the duty cycle gives ${num(atPep)} W: the heat if the amplifier sat at full PEP all the time.`
						: ' RTTY never rests, so its average is its PEP.'
				} Taking ${100 - eta} % of the RF out (${num((avg * (100 - eta)) / 100)} W) is a trap: the waste is a share of the supply power, not of the output.`
			};
		}
	},

	// ── the CW transmitter ───────────────────────────────────────────────
	{
		id: 'tx-cw-order',
		type: 'order',
		difficulty: 1,
		block: 'cw-tx',
		prompt: 'Put the stages of a simple CW transmitter in order, from where the signal starts to the antenna.',
		items: chainLabels('cw'),
		explain:
			'The master oscillator makes the carrier and runs all the time. The buffer/driver isolates it and is the stage the Morse key switches. The power amplifier comes last and raises the power. (A real transmitter also needs filtering after it, but the classic diagram stops at these three.)'
	},
	{
		id: 'tx-buffer-why',
		type: 'mc',
		difficulty: 2,
		block: 'cw-tx',
		prompt: 'Why does a CW transmitter have a buffer stage between the master oscillator and the power amplifier?',
		choices: [
			'It isolates the oscillator, so the keying and the amplifier’s load can’t pull its frequency',
			'It raises the signal to the full output power',
			'It multiplies the frequency up to the band',
			'It removes the harmonics before the antenna'
		],
		correct: 0,
		explain:
			'An oscillator is easily disturbed. Connected straight to the power amplifier, it would be loaded every time you key: its frequency would wander (be “pulled”), or it could even stop. The buffer shields it. Raising the power is the power amplifier’s job, and removing harmonics is the low-pass filter’s.'
	},
	{
		id: 'tx-chirp-cause',
		type: 'mc',
		difficulty: 2,
		block: 'cw-tx',
		prompt:
			'Stations tell you that your battery-powered CW transmitter’s note slides in pitch at the start of every dot and dash. What is the most likely cause?',
		choices: [
			'The battery voltage dips each time you key, and the oscillator’s frequency shifts with it',
			'The keying edges are too sharp',
			'The linear amplifier is overdriven',
			'The SWR on the antenna is too high'
		],
		correct: 0,
		explain:
			'A note that slides each time the key goes down is <b>chirp</b>: the oscillator’s frequency is moving. A sagging supply (a tired battery, poor regulation) or a poor buffer causes it. Sharp keying edges cause key clicks instead, overdrive causes splatter, and the antenna can’t change your oscillator’s frequency.'
	},
	{
		id: 'tx-keyclick-cure',
		type: 'mc',
		difficulty: 2,
		block: 'cw-tx',
		prompt: 'Stations close to your frequency hear a click every time you press or release the key. What is the cure?',
		choices: [
			'Soften the keying: longer rise and fall times, for example with a key-click filter',
			'Fit a 30 MHz low-pass filter at the antenna socket',
			'Use a regulated power supply instead of a battery',
			'Turn the output power down to a few watts'
		],
		correct: 0,
		explain:
			'Key clicks come from switching the carrier on and off too abruptly: sharp edges spread energy far either side. Shaping each edge over a few milliseconds (a key-click filter, or a menu setting) keeps the signal narrow. A 30 MHz low-pass filter only removes harmonics far away, a regulated supply cures chirp, and less power just makes the clicks quieter.'
	},

	// ── the SSB transmitter ──────────────────────────────────────────────
	{
		id: 'tx-ssb-missing',
		type: 'gen',
		difficulty: 2,
		block: 'ssb-tx',
		generate: (r) => {
			const pool = ['speech', 'balmod', 'filter', 'mixer', 'vfo', 'linear'];
			const blank = r.pick(pool);
			const right = labelOf('ssb', blank);
			const { choices, correct } = choicesFrom(r, right, [...pool.map((id) => labelOf('ssb', id)), 'Frequency multiplier']);
			return {
				type: 'mc',
				prompt: 'One block of this SSB transmitter has been replaced by a question mark. Which block is missing?',
				figure: diagramHtml('ssb', { blank }),
				choices,
				correct,
				explain: `It is the <b>${right}</b>. ${TX_DIAGRAMS.ssb.reasons[blank]} The full order: microphone → speech amplifier → balanced modulator (fed by the oscillator) → filter → mixer (fed by the VFO) → linear amplifier.`
			};
		}
	},
	{
		id: 'tx-balmod-out',
		type: 'mc',
		difficulty: 1,
		block: 'ssb-tx',
		prompt: 'What comes out of the <b>balanced modulator</b> in an SSB transmitter?',
		choices: [
			'Both sidebands, with the carrier suppressed',
			'One sideband plus the carrier',
			'The carrier and both sidebands, as in AM',
			'One sideband only, with no carrier'
		],
		correct: 0,
		explain:
			'The balanced modulator does AM, but it is balanced so that the carrier cancels itself out: both sidebands remain. Removing one of them is the next stage’s job, the filter. One sideband with no carrier is what you have after the filter.'
	},
	{
		id: 'tx-ssb-filter-bw',
		type: 'mc',
		difficulty: 1,
		block: 'ssb-tx',
		prompt: 'About how wide is the crystal filter in a typical SSB transmitter?',
		choices: ['About 250 Hz', 'About 2.4 kHz', 'About 6 kHz', 'About 12 kHz'],
		correct: 1,
		keepOrder: true,
		explain:
			'SSB filters are typically 1.8–2.4 kHz wide: just enough for speech, one sideband only. 250 Hz is a CW filter, about 6 kHz is AM with both sidebands, and 12 kHz is in the range of an FM signal.'
	},
	{
		id: 'tx-mixer',
		type: 'gen',
		difficulty: 3,
		block: 'ssb-tx',
		generate: (r) => {
			const v = r.int(0, 2);
			if (v === 0) {
				const vfo = r.pick([4.8, 5.0, 5.2, 5.25, 5.35, 5.5]);
				return {
					type: 'mc',
					prompt: `An SSB signal made at 9.000 MHz goes into a mixer, together with a VFO at ${mhz(vfo)} MHz. Which two main frequencies does the mixing produce, before the mixer stage’s own filter picks one?`,
					choices: [
						`${mhz(9 + vfo)} MHz and ${mhz(9 - vfo)} MHz`,
						`${mhz(9 + vfo)} MHz only`,
						`${mhz(9 * vfo)} MHz`,
						`9.000 MHz and ${mhz(vfo)} MHz, unchanged`
					],
					correct: 0,
					explain: `A mixer makes the sum and the difference: 9.000 + ${mhz(vfo)} = <b>${mhz(9 + vfo)} MHz</b> and 9.000 − ${mhz(vfo)} = <b>${mhz(9 - vfo)} MHz</b> (plus weaker by-products). A filter after the mixer keeps the one you want. Mixing adds and subtracts frequencies; it never multiplies them.`
				};
			}
			if (v === 1) {
				const f = r.pick([14.1, 14.2, 14.25, 14.3]);
				const ans = sig(f - 9, 6);
				return {
					type: 'numeric',
					prompt: `An SSB transmitter makes its signal at 9.000 MHz, and the filter after its mixer keeps the <b>sum</b>. What VFO frequency puts the signal on ${mhz(f)} MHz? Answer in MHz.`,
					answer: ans,
					unit: 'MHz',
					tolerance: 0.001,
					distractors: [sig(f + 9, 6), f, sig(9 - ans, 6)],
					explain: `Sum: 9.000 + VFO = ${mhz(f)}, so VFO = ${mhz(f)} − 9.000 = <b>${mhz(ans)} MHz</b>. Check: 9.000 + ${mhz(ans)} = ${mhz(f)}. The same mixer also makes the difference, ${mhz(9 - ans)} MHz: that is a mixer product its filter removes, not the VFO. A ${mhz(f + 9)} MHz VFO would land the <i>difference</i> on ${mhz(f)} MHz (${mhz(f + 9)} − 9.000), but this filter keeps the sum.`
				};
			}
			const f = r.pick([3.6, 3.7, 3.75, 3.8]);
			const ans = sig(9 - f, 6);
			return {
				type: 'numeric',
				prompt: `An SSB transmitter makes its signal at 9.000 MHz. Its VFO runs below 9 MHz, and the filter after the mixer keeps the <b>difference</b>. What VFO frequency puts the signal on ${mhz(f)} MHz? Answer in MHz.`,
				answer: ans,
				unit: 'MHz',
				tolerance: 0.001,
				distractors: [sig(9 + f, 6), f, sig(9 + ans, 6)],
				explain: `The difference is always the bigger frequency minus the smaller one. This VFO runs below 9 MHz, so 9.000 − VFO = ${mhz(f)}, and VFO = 9.000 − ${mhz(f)} = <b>${mhz(ans)} MHz</b>. A ${mhz(9 + f)} MHz VFO would also give a ${mhz(f)} MHz difference (${mhz(9 + f)} − 9.000), but it isn’t below 9 MHz. ${mhz(9 + ans)} MHz is the sum this mixer also makes, which its filter removes.`
			};
		}
	},
	{
		id: 'tx-fixed-if',
		type: 'mc',
		difficulty: 2,
		block: 'ssb-tx',
		prompt: 'Why does a classic SSB transmitter make its SSB signal at one fixed frequency, and only then mix it to the band?',
		choices: [
			'A very sharp crystal filter can only be built for one fixed frequency',
			'SSB can only be generated at frequencies below 1 MHz',
			'The mixer is what removes the carrier',
			'It lets the final amplifier be class C'
		],
		correct: 0,
		explain:
			'Cutting off one sideband needs a very steep filter, and a crystal filter is only that steep at the one frequency it was made for. So the SSB is made there, at the fixed IF, and the mixer and VFO move the finished signal to wherever you want to transmit. The balanced modulator removes the carrier, and the final amplifier must still be linear.'
	},

	// ── the FM transmitter ───────────────────────────────────────────────
	{
		id: 'tx-fm-order',
		type: 'order',
		difficulty: 3,
		block: 'fm-tx',
		prompt: 'Put the stages of a classic FM transmitter in order, from the microphone to the antenna.',
		items: chainLabels('fm').slice(1),
		explain:
			'Speech amplifier → modulator (turns the audio into a frequency swing) → oscillator (whose frequency it swings) → frequency multiplier (up to VHF or UHF) → power amplifier. The modulator acts on the oscillator, so it comes before it.'
	},
	{
		id: 'tx-multiplier-osc',
		type: 'gen',
		difficulty: 2,
		block: 'fm-tx',
		generate: (r) => {
			if (r.chance(0.6)) {
				const [f, stages] = r.pick<[number, number[]]>([
					[145.5, [3]],
					[51, [3]],
					[70.5, [3]],
					[145.2, [2, 3]],
					[144, [2, 4]],
					[145.5, [3, 2]],
					[145.6, [4, 4]],
					[432, [2, 3, 4]]
				]);
				const n = stages.reduce((a, b) => a * b, 1);
				const ans = sig(f / n, 6);
				const chain = stages.map((k) => `×${k}`).join(', then ');
				if (stages.length === 1)
					return {
						type: 'numeric',
						prompt: `The oscillator of an FM transmitter feeds a ×${n} frequency multiplier. The output is on ${mhz(f)} MHz. What frequency does the oscillator run at? Answer in MHz.`,
						answer: ans,
						unit: 'MHz',
						tolerance: 0.001,
						distractors: [sig(f - n, 6), sig(f / (n + 1), 6), sig(f / (2 * n), 6)],
						explain: `The multiplier multiplies, so go backwards by dividing: ${mhz(f)} ÷ ${n} = <b>${mhz(ans)} MHz</b>. Check: ${mhz(ans)} × ${n} = ${mhz(f)} MHz. Subtracting ${n} instead (${mhz(f - n)} MHz) treats it like a mixer.`
					};
				const sum = stages.reduce((a, b) => a + b, 0);
				return {
					type: 'numeric',
					prompt: `The oscillator of an FM transmitter feeds a chain of frequency multipliers: ${chain}. The output is on ${mhz(f)} MHz. What frequency does the oscillator run at? Answer in MHz.`,
					answer: ans,
					unit: 'MHz',
					tolerance: 0.001,
					distractors: [sig(f / sum, 6), sig(f / stages[0], 6), sig(f - n, 6)],
					explain: `Stages in a row multiply their factors: ${stages.map((k) => `×${k}`).join(' × ')} = ×${n} in total, not ×${sum} (factors don’t add). Go backwards by dividing: ${mhz(f)} ÷ ${n} = <b>${mhz(ans)} MHz</b>. Dividing by the first stage’s ${stages[0]} alone (${mhz(f / stages[0])} MHz) forgets the other stages.`
				};
			}
			const [f, a, b] = r.pick<[number, number, number]>([
				[12, 3, 4],
				[12.125, 3, 4],
				[24.25, 2, 3],
				[16, 3, 3],
				[18, 2, 4]
			]);
			const ans = sig(f * a * b, 6);
			return {
				type: 'numeric',
				prompt: `A ${mhz(f)} MHz oscillator feeds a ×${a} frequency multiplier, which feeds a ×${b} multiplier. What is the output frequency? Answer in MHz.`,
				answer: ans,
				unit: 'MHz',
				tolerance: 0.001,
				distractors: [sig(f * (a + b), 6), sig(f * a, 6), sig(f + a + b, 6)],
				explain: `Each stage multiplies what it is given: ${mhz(f)} × ${a} = ${mhz(f * a)} MHz, then × ${b} = <b>${mhz(ans)} MHz</b>. Two stages of ×${a} and ×${b} make ×${a * b} in total, not ×${a + b}.`
			};
		}
	},
	{
		id: 'tx-multiplier-how',
		type: 'mc',
		difficulty: 2,
		block: 'fm-tx',
		prompt: 'How does a frequency multiplier work?',
		choices: [
			'A small amplifier is overdriven so that it makes strong harmonics, and its tuned output keeps the wanted one',
			'It mixes the signal with a VFO and keeps the sum',
			'It adds several copies of the signal together in phase',
			'It samples the signal and plays the samples back faster'
		],
		correct: 0,
		explain:
			'Distortion makes harmonics: exact multiples of the input frequency. A multiplier is overdriven on purpose to make plenty, then a tuned circuit picks one, often the 3rd. Mixing with a VFO is frequency conversion, not multiplication, and adding copies in phase makes a bigger signal at the same frequency.'
	},
	{
		id: 'tx-fm-class',
		type: 'mc',
		difficulty: 1,
		block: 'fm-tx',
		prompt: 'Why may an FM transmitter use a class C power amplifier?',
		choices: [
			'FM carries its information in the frequency, so amplitude distortion doesn’t matter',
			'FM needs a linear amplifier, and class C is the most linear class',
			'Class C removes FM’s sidebands',
			'FM’s duty cycle is only 20 %, so efficiency doesn’t matter'
		],
		correct: 0,
		explain:
			'An FM signal’s amplitude is constant and carries no information, so the amplifier needn’t be linear, and the efficient class C is ideal. Class C is in fact the least linear class. FM’s duty cycle is 100 %, which makes efficiency matter more, not less.'
	},
	{
		id: 'tx-fm-low-osc',
		type: 'mc',
		difficulty: 2,
		block: 'fm-tx',
		prompt: 'In a classic FM transmitter for the 2 m band, why does the oscillator run at a fraction of the output frequency?',
		choices: [
			'Stable oscillators are hard to make directly at VHF and UHF from crystals, so a lower one is multiplied up',
			'A lower frequency uses less of the band',
			'The licence forbids oscillators above 30 MHz',
			'FM can only be generated at audio frequencies'
		],
		correct: 0,
		explain:
			'Crystals make excellent, stable oscillators at a few to a few tens of MHz, but not directly at 145 MHz. So the oscillator runs lower, the modulator swings its frequency there, and frequency multipliers carry the signal up to the band. (Newer designs use a frequency converter instead.)'
	},

	// ── linear amplifiers, ALC and data modes ────────────────────────────
	{
		id: 'tx-ssb-needs-linear',
		type: 'mc',
		difficulty: 2,
		block: 'linear',
		prompt: 'Why must the final amplifier of an SSB transmitter be <b>linear</b>?',
		choices: [
			'The SSB signal’s amplitude follows the voice; a non-linear amplifier distorts it and spreads it onto nearby frequencies',
			'Only a linear amplifier can remove the carrier',
			'Linear amplifiers are more efficient than class C amplifiers',
			'A linear amplifier keeps the VFO on frequency'
		],
		correct: 0,
		explain:
			'In SSB the strength of the signal rises and falls with your voice. An amplifier that isn’t linear changes that shape, creating harmonic and intermodulation distortion: harsh audio and splatter on other people’s frequencies. Linear amplifiers are less efficient than class C, not more, and the carrier was removed long before, in the balanced modulator.'
	},
	{
		id: 'tx-alc-what',
		type: 'mc',
		difficulty: 1,
		block: 'linear',
		prompt: 'What does <b>ALC</b> (automatic level control) do in a transmitter?',
		choices: [
			'It feeds back from the power amplifier and turns the drive down when it gets too strong',
			'It keeps the loudspeaker volume the same for strong and weak stations',
			'It keeps the transmitter on frequency as it warms up',
			'It matches the antenna to 50 Ω'
		],
		correct: 0,
		explain:
			'ALC is a feedback loop: when the power amplifier is being pushed too hard, it turns the incoming audio down, and the ALC meter shows how much. Keeping the receiver’s volume steady is a receiver job (AGC, in the Receivers module), and matching the antenna is the tuner’s.'
	},
	{
		id: 'tx-alc-data',
		type: 'mc',
		difficulty: 1,
		block: 'linear',
		prompt: 'You are sending FT8 through your SSB transceiver. What should the ALC meter show?',
		choices: ['No ALC action at all', 'A small flicker on the peaks, as on voice', 'About half scale', 'Full scale, for the most power'],
		correct: 0,
		explain:
			'For data, set the computer’s audio so the ALC never acts: any ALC action means the stages are being driven into distortion, which smears the tones and splatters. A little flicker is acceptable on voice, not on data, and full-scale ALC never adds power, only mess.'
	},
	{
		id: 'tx-speech-proc-data',
		type: 'mc',
		difficulty: 1,
		block: 'linear',
		prompt: 'You switch your transceiver from SSB voice to sending FT8 from a computer. Which of these should you turn <b>off</b>?',
		choices: [
			'The speech processor (compressor)',
			'Upper sideband (USB): data needs a different mode',
			'The ALC: data needs all the drive it can get',
			'The transmit filter: data needs more bandwidth'
		],
		correct: 0,
		explain:
			'A speech processor squashes and reshapes the audio to make a voice sound punchier. Data tones must reach the air undistorted, so the processor and any tone controls go off for data. FT8 is sent on upper sideband, the ALC is a safety net you keep (just never drive into it), and the transmit filter keeps your signal narrow.'
	},
	{
		id: 'tx-diagnose',
		type: 'gen',
		difficulty: 3,
		block: 'linear',
		generate: (r) => {
			const FAULTS: [string, string, string][] = [
				[
					'the note slides in pitch at the start of every dot and dash',
					'Chirp: the oscillator’s frequency shifts each time you key',
					'A note that slides each time the key goes down means the oscillator itself moves: chirp, from a sagging supply or a poor buffer.'
				],
				[
					'there are clicks up to a kilohertz either side every time you key',
					'Key clicks: the keying edges are too sharp',
					'Clicks on every press and release come from switching the carrier on and off too abruptly: key clicks. Shape the edges.'
				],
				[
					'your SSB sounds harsh and is several kHz too wide',
					'Splatter: the amplifier is overdriven',
					'A harsh, wide SSB signal is splatter from an overdriven amplifier, usually because the microphone gain, the speech processor or the computer audio is turned up too far. Turn the drive down until the ALC barely flickers: more power or a better antenna won’t help.'
				],
				[
					'your old home-built analogue transmitter creeps slowly up the band during its first half hour',
					'Drift: poor frequency stability as it warms up',
					'A slow, steady creep as the set warms up is drift: an analogue oscillator changes with temperature.'
				],
				[
					'your 7 MHz signal also turns up weakly on 14 and 21 MHz',
					'Harmonics: the low-pass filter after the amplifier is missing or faulty',
					'Exact multiples of your frequency are harmonics. The low-pass filter after the amplifier should stop them.'
				]
			];
			const k = r.int(0, FAULTS.length - 1);
			const [symptom, right, why] = FAULTS[k];
			const { choices, correct } = choicesFrom(
				r,
				right,
				FAULTS.map((f) => f[1])
			);
			return {
				type: 'mc',
				prompt: `Diagnose the signal. Other stations report that ${symptom}. What is wrong?`,
				choices,
				correct,
				explain: why
			};
		}
	},
	{
		id: 'tx-rx-audio',
		type: 'mc',
		difficulty: 2,
		block: 'linear',
		prompt: 'The audio from your receiver into the FT8 software on your computer is set far too high. What happens?',
		choices: [
			'The audio clips and distorts in the software modem, so it decodes fewer stations',
			'Your transmitted signal splatters onto other stations',
			'The ALC turns your transmitter down',
			'Your receiver drifts off frequency'
		],
		correct: 0,
		explain:
			'Levels matter in both directions. Too much audio into the computer overloads (clips) it, and the distorted tones won’t decode. Too much audio from the computer into the transmitter is the other problem: overdrive and splatter. The receive level has no effect on what you transmit.'
	},

	// ── modern SDR transmitters ──────────────────────────────────────────
	{
		id: 'tx-sdr-full-order',
		type: 'order',
		difficulty: 3,
		block: 'sdr-tx',
		prompt: 'Put the stages of a fully digital SDR transmitter in order, from the microphone to the antenna.',
		items: chainLabels('sdr-full').slice(1),
		explain:
			'Speech amplifier (analogue audio) → ADC (audio to numbers) → DSP (modulation in software) → DDS (numbers to a real RF wave) → band-pass filter (clean up) → linear amplifier (power, which software can’t make).'
	},
	{
		id: 'tx-sdr-hybrid-diff',
		type: 'mc',
		difficulty: 2,
		block: 'sdr-tx',
		prompt: 'What is the main difference between a <b>hybrid</b> SDR transmitter and a <b>fully digital</b> one?',
		choices: [
			'In the hybrid, the DSP and DDS work at a low IF, and an analogue frequency converter moves the signal up to RF',
			'The hybrid modulates with analogue circuits; only its display is digital',
			'The hybrid needs no band-pass filter',
			'The hybrid’s power amplifier is done in software'
		],
		correct: 0,
		explain:
			'Both use DSP to make the modulated signal. The fully digital design’s DDS makes it straight at the output frequency; the hybrid’s DDS makes it at a low IF, and an analogue frequency converter (a mixer or multiplier) carries it to RF. Both still need an analogue band-pass filter and an analogue linear amplifier.'
	},
	{
		id: 'tx-sdr-analogue-parts',
		type: 'mc',
		difficulty: 1,
		block: 'sdr-tx',
		prompt: 'Which job in an SDR transmitter must still be done by analogue hardware?',
		choices: ['Raising the signal to full output power', 'Shaping the CW keying edges', 'Generating the SSB signal', 'Compressing the speech'],
		correct: 0,
		explain:
			'Software can’t make watts: the final linear amplifier is always a real analogue circuit, and so are the filters that deal with strong signals. Keying shapes, SSB generation and speech compression are exactly the jobs DSP does well.'
	},
	{
		id: 'tx-sdr-missing',
		type: 'gen',
		difficulty: 2,
		block: 'sdr-tx',
		generate: (r) => {
			const kind: TxKind = r.pick(['sdr-full', 'sdr-hybrid'] as const);
			const pool = ['speech', 'adc', 'dsp', 'dds', 'bpf', 'linear', ...(kind === 'sdr-hybrid' ? ['conv'] : [])];
			const blank = r.pick(pool);
			const right = labelOf(kind, blank);
			const wrong = [...pool.map((id) => labelOf(kind, id)), 'Balanced modulator', 'Morse key', 'VFO'];
			const { choices, correct } = choicesFrom(r, right, wrong);
			return {
				type: 'mc',
				prompt: `One block of this ${TX_DIAGRAMS[kind].name} has been replaced by a question mark. Which block is missing?`,
				figure: diagramHtml(kind, { blank }),
				choices,
				correct,
				explain: `It is the <b>${right}</b>. ${TX_DIAGRAMS[kind].reasons[blank]} ${
					kind === 'sdr-hybrid'
						? 'In the hybrid design the DDS works at a low IF and the frequency converter moves the signal up to RF.'
						: 'In the fully digital design the DDS makes the signal straight at the output frequency.'
				}`
			};
		}
	},
	{
		id: 'tx-sdr-cw-shape',
		type: 'mc',
		difficulty: 1,
		block: 'sdr-tx',
		prompt: 'In an SDR transmitter, what usually prevents CW key clicks?',
		choices: [
			'The DSP shapes the rise and fall of every dot and dash in software',
			'A class C final amplifier',
			'Keying the oscillator directly',
			'Running at low power'
		],
		correct: 0,
		explain:
			'Because the DSP builds the signal as numbers, it can give every element exactly the right rise and fall time: clean, with no clicks. Class C amplifiers and keying the oscillator don’t shape anything, and lower power only makes the clicks quieter.'
	},

	// ── transverters, big amplifiers and the HF station ──────────────────
	{
		id: 'tx-transverter-what',
		type: 'mc',
		difficulty: 1,
		block: 'station',
		prompt: 'What is a <b>transverter</b>?',
		choices: [
			'A transmit-and-receive frequency converter that moves a whole transceiver to another band',
			'An amplifier that boosts only the transmit power on another band',
			'A box that converts SSB into FM',
			'A switch that changes between two antennas'
		],
		correct: 0,
		explain:
			'A transverter converts both directions: your transmit signal up (or down) to the new band and the received signals back to the band your transceiver works on. Example: a 28 ↔ 144 MHz transverter puts an HF rig on 2 m, keeping all its modes. It doesn’t change the mode and isn’t just an amplifier.'
	},
	{
		id: 'tx-transverter-dial',
		type: 'gen',
		difficulty: 2,
		block: 'station',
		generate: (r) => {
			const f = r.pick([144.1, 144.2, 144.3, 144.4, 145.5]);
			const ans = sig(f - 116, 6);
			return {
				type: 'numeric',
				prompt: `A 28 ↔ 144 MHz transverter adds 116 MHz to the frequency of the HF transceiver driving it. To transmit on ${mhz(f)} MHz, what frequency do you set on the HF transceiver? Answer in MHz.`,
				answer: ans,
				unit: 'MHz',
				tolerance: 0.0001,
				distractors: [sig(f / 5, 6), sig(28 - (f - 144), 6), sig(f - 144, 6)],
				explain: `The transverter adds 116 MHz, so go backwards by subtracting it: ${mhz(f)} − 116 = <b>${mhz(ans)} MHz</b>, in the 10 m band. Check: ${mhz(ans)} + 116 = ${mhz(f)} MHz. A transverter is a mixer, not a multiplier, so dividing by 5 (${mhz(f / 5)} MHz) is wrong; and ${mhz(f - 144)} MHz is only how far you are above 144 MHz, which the HF dial adds to 28 MHz, never takes away from it.`
			};
		}
	},
	{
		id: 'tx-amp-drive-db',
		type: 'gen',
		difficulty: 3,
		block: 'station',
		generate: (r) => {
			const [g, ratio] = r.pick<[number, number]>([
				[6, 4],
				[9, 8],
				[10, 10],
				[13, 20],
				[16, 40]
			]);
			const ans = 400 / ratio;
			const asRatio = sig(400 / g, 3); // decibels used as a plain ratio
			const asWatts = 26 - g; // dBW read as watts
			const asVolts = sig(400 / 10 ** (g / 20), 3); // the 20 log rule for voltages
			const wrong = [asRatio, asWatts, asVolts, ans * 2].filter((x) => Math.abs(x - ans) > 1e-9);
			const traps = [
				asRatio !== ans && `Dividing 400 by ${g} treats decibels as a plain ratio.`,
				asWatts !== ans && `${26 - g} dBW is not ${26 - g} W.`
			].filter(Boolean);
			return {
				type: 'numeric',
				prompt: `You want 400 W PEP (26 dBW) from an external linear amplifier with a gain of ${g} dB. About what drive power does it need? Answer in W.`,
				answer: ans,
				unit: 'W',
				tolerance: 0.03,
				distractors: [...new Set(wrong)].slice(0, 3),
				explain: `Work in dBW: 26 dBW − ${g} dB = ${26 - g} dBW = <b>${num(ans)} W</b>. Check in watts: ${g} dB is a power ratio of ${ratio}, and ${num(ans)} W × ${ratio} = 400 W. ${traps.join(' ')}`
			};
		}
	},
	{
		id: 'tx-station-order',
		type: 'order',
		difficulty: 2,
		block: 'station',
		prompt: 'Put the parts of an HF station in order, from the transceiver to the antenna.',
		items: ['Transceiver', 'Linear amplifier', 'Low-pass filter', 'Antenna tuner (ATU)', 'Antenna'],
		explain:
			'The linear amplifier comes straight after the transceiver. The low-pass filter goes after the amplifier, because the amplifier makes harmonics too. The tuner sits on the antenna side, matching the antenna system to the 50 Ω the rest of the station expects. (The SWR bridge also sits on the 50 Ω side, next to the low-pass filter.)'
	},
	{
		id: 'tx-station-box',
		type: 'gen',
		difficulty: 1,
		block: 'station',
		generate: (r) => {
			const BOXES: [string, string, string][] = [
				[
					'SWR bridge',
					'Shows how well the antenna system matches the 50 Ω the transmitter expects',
					'The SWR bridge (SWR meter) only measures: it shows how well the antenna system matches 50 Ω, and 1:1 is perfect. It changes nothing; improving the match is the tuner’s job.'
				],
				[
					'low-pass filter',
					'Passes everything below about 30 MHz and blocks the harmonics above it',
					'The low-pass filter lets the HF bands (up to 30 MHz) through and stops the harmonics above. It goes after any amplifier, because amplifiers make harmonics too.'
				],
				[
					'antenna tuner (ATU)',
					'Matches the antenna system to the transmitter, bringing the SWR towards 1:1',
					'The antenna tuner is a matching box: it brings the SWR towards 1:1. The SWR bridge only shows how well that worked.'
				],
				[
					'dummy load',
					'Turns the power into heat, so you can tune up and test without radiating',
					'A dummy load is a big 50 Ω resistor that soaks up the power as heat, so you can tune up, test and fault-find without putting a signal on the air. Check its power and time ratings, or it overheats.'
				]
			];
			const [box, job, why] = BOXES[r.int(0, BOXES.length - 1)];
			const { choices, correct } = choicesFrom(
				r,
				job,
				BOXES.map((b) => b[1])
			);
			return { type: 'mc', prompt: `In an HF station, what does the <b>${box}</b> do?`, choices, correct, explain: why };
		}
	},
	{
		id: 'tx-atu-position',
		type: 'mc',
		difficulty: 2,
		block: 'station',
		prompt: 'Where is the <b>best</b> place to fit an antenna tuner (ATU)?',
		choices: [
			'At the antenna, where it matches the antenna itself to the feeder',
			'Right after the transceiver, before the linear amplifier, so it only has to handle low power',
			'Before the low-pass filter, so that the filter sees the antenna’s impedance',
			'Anywhere: a tuner does exactly the same job wherever it sits'
		],
		correct: 0,
		explain:
			'Fitted at the antenna, the tuner matches the antenna’s own impedance to the feeder, so the feeder is matched too. Fitted in the shack it still works, but it only matches the feeder and antenna together to the transmitter. Never put it before the amplifier or the low-pass filter: both are designed to see 50 Ω.'
	},
	{
		id: 'tx-amp-overdrive',
		type: 'mc',
		difficulty: 2,
		block: 'station',
		prompt: 'What happens if you drive an external linear amplifier harder than it is designed for?',
		choices: [
			'It becomes non-linear: distortion, splatter and harmful interference, and it may be damaged',
			'Nothing: the ALC makes overdrive harmless',
			'Its output keeps rising in step, so you simply get more power',
			'It becomes more efficient and runs cooler'
		],
		correct: 0,
		explain:
			'Past its limit, even a good amplifier stops being an exact bigger copy: it distorts, splatters and interferes with other stations, and it can be damaged. Don’t rely on an ALC loop between the radio and an external amplifier: watch the signal and set the drive by hand.'
	}
]);
