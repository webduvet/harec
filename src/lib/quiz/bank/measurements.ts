import { defineBank, choicesFrom } from './define';
import { sig, num, si } from '../format';
import { scaledText, scopeSignal, scopeSvg } from '../../waves/scope';
import { meterCircuitSvg } from '../../circuits/measurements-figs';
import { crossNeedleSvg, NEEDLE_POOL, sweepSvg, swrText } from '../../waves/measurements-meters';
import { envelopeSvg, randomCase, ACTIVITY, type EnvKind } from '../../waves/measurements-envelope';
import { PARTS, TEST_POINTS, FAULTS, partInText, partsInPath, swrLabel } from '../../circuits/measurements-station';

const kOhm = (v: number) => `${num(v, 3)} kΩ`;

const DIAG_TEXT: Record<EnvKind, string> = {
	'cw-good': 'A healthy signal: nothing wrong',
	'two-tone-good': 'A healthy signal: nothing wrong',
	'ssb-good': 'A healthy signal: nothing wrong',
	'am-good': 'A healthy signal: nothing wrong',
	'cw-clicks': 'Key clicks: the edges are far too sharp',
	'two-tone-flat': 'Flat-topping: a stage is overdriven',
	'ssb-overprocessed': 'Over-processing: the signal never rests',
	'am-overmod': 'Overmodulation: the carrier is cut off in the troughs'
};
const DIAG_WHY: Record<EnvKind, string> = {
	'cw-good': 'The dot rises and falls smoothly over a few milliseconds: exactly what good keying looks like.',
	'two-tone-good': 'Smooth, rounded humps that dip cleanly to zero: the transmitter is linear.',
	'ssb-good': 'The envelope comes in bursts and rests at zero between syllables, as SSB should: no carrier is sent in the pauses.',
	'am-good': 'The outline follows the audio, but the troughs stay above zero: on AM the carrier never stops.',
	'cw-clicks': 'The dot switches on and off almost instantly. Edges that sharp spread key clicks either side of the signal.',
	'two-tone-flat': 'The tops of the humps are sliced flat: a stage is running out of room. Turn the drive down.',
	'ssb-overprocessed': 'The envelope never falls back towards zero between syllables: too much compression or mic gain.',
	'am-overmod': 'The troughs are squashed to zero and stay there for a while: the carrier is switched off, which causes splatter.'
};

export default defineBank('measurements', 'A8', [
	// ── the multimeter ─────────────────────────────────────────────────────
	{
		id: 'ms-meter-units',
		type: 'match',
		difficulty: 1,
		block: 'multimeter',
		prompt: 'Match each meter to what it measures.',
		pairs: [
			['Ammeter', 'Current, in amperes (A)'],
			['Voltmeter', 'Voltage, in volts (V)'],
			['Ohmmeter', 'Resistance, in ohms (Ω)'],
			['Multimeter', 'All three, chosen with a dial']
		],
		explain: 'Each meter is named after its unit: the ammeter reads amperes, the voltmeter volts, the ohmmeter ohms. A multimeter (multi-range meter) does all three, and often more, in one box.'
	},
	{
		id: 'ms-meter-ac-dc',
		type: 'mc',
		difficulty: 2,
		block: 'multimeter',
		prompt: 'You check a new 9 V battery with a multimeter and it reads 0.00. The dial is set to <b>V~</b>. What is the most likely reason?',
		choices: [
			'V~ is the AC volts setting; a battery gives DC, so switch to V⎓',
			'The battery is completely flat',
			'The probes are on the wrong way round',
			'The range is too low for 9 V'
		],
		correct: 0,
		explain:
			'V~ measures AC. A battery’s voltage is steady DC, so on V~ the meter sees no AC at all. Switch to V⎓. Reversed probes would just add a minus sign, and a range that is too low shows “OL”, not 0.00.'
	},
	{
		id: 'ms-meter-range',
		type: 'gen',
		difficulty: 2,
		block: 'multimeter',
		generate: (r) => {
			const RANGES = ['200 mV', '2 V', '20 V', '200 V', '1000 V'];
			const LIMITS = [0.2, 2, 20, 200, 1000];
			const [what, v] = r.pick<[string, number]>([
				['a 13.8 V power supply', 13.8],
				['a 1.5 V AA cell', 1.5],
				['a 48 V battery bank', 48],
				['a DC voltage of about 120 mV', 0.12],
				['a 9 V battery', 9],
				['a 3.3 V supply on a circuit board', 3.3]
			]);
			const idx = LIMITS.findIndex((l) => l > v);
			const start = Math.max(0, Math.min(idx - 1, RANGES.length - 4));
			const choices = RANGES.slice(start, start + 4);
			const below = idx > 0 ? RANGES[idx - 1] : null;
			return {
				type: 'mc',
				prompt: `A manual-ranging meter has DC volts ranges of 200 mV, 2 V, 20 V, 200 V and 1000 V. Which range is best for measuring ${what}?`,
				choices,
				correct: choices.indexOf(RANGES[idx]),
				keepOrder: true,
				explain: `Pick the lowest range that is still above what you expect: ${RANGES[idx]}. It shows the most digits without overloading.${below ? ` On ${below} the meter would show “OL” (overload), because ${num(v)} V is too big for it.` : ''} A much higher range works, but shows fewer useful digits.`
			};
		}
	},

	// ── connecting the meter ───────────────────────────────────────────────
	{
		id: 'ms-voltmeter-parallel',
		type: 'mc',
		difficulty: 1,
		block: 'connect',
		prompt: 'How is a voltmeter connected to measure the voltage across a resistor?',
		choices: [
			'Across the resistor, in parallel with it',
			'In series, so the current flows through the meter',
			'In place of the resistor, after taking it out',
			'Across the battery, whichever part you want to measure'
		],
		correct: 0,
		explain: 'Voltage is the difference between two points, so the voltmeter’s two probes go either side of the part: across it, in parallel. Nothing needs to be disconnected. “In series” is the rule for an ammeter.'
	},
	{
		id: 'ms-ammeter-series',
		type: 'gen',
		difficulty: 2,
		block: 'connect',
		generate: (r) => {
			const current = r.chance(0.6);
			const right = meterCircuitSvg(current ? 'amp' : 'volt', { maxWidth: 230 });
			const wrong = current
				? [meterCircuitSvg('amp-across', { maxWidth: 230 }), meterCircuitSvg('amp-battery', { maxWidth: 230 }), meterCircuitSvg('volt-series', { maxWidth: 230 })]
				: [meterCircuitSvg('volt-series', { maxWidth: 230 }), meterCircuitSvg('amp-across', { maxWidth: 230 }), meterCircuitSvg('amp-battery', { maxWidth: 230 })];
			return {
				type: 'mc',
				prompt: current ? 'Which drawing shows the right way to measure the <b>current</b> through R?' : 'Which drawing shows the right way to measure the <b>voltage</b> across R?',
				choices: [right, ...wrong],
				correct: 0,
				explain: current
					? 'An ammeter (A) goes in series: break the circuit and let the current flow through the meter. An ammeter across R or across the battery is almost a short circuit, and a voltmeter (V) in series blocks the current.'
					: 'A voltmeter (V) goes across the part, in parallel. In series it blocks the current; an ammeter (A) across a part shorts it out, and across the battery it can blow its fuse.'
			};
		}
	},
	{
		id: 'ms-ohmmeter-rules',
		type: 'gen',
		difficulty: 1,
		block: 'connect',
		generate: (r) =>
			r.chance(0.5)
				? {
						type: 'mc',
						prompt: 'Why must the power be switched off before you measure a resistor with an ohmmeter?',
						choices: [
							'The ohmmeter sends its own small test current; the circuit’s voltage would spoil the reading and could damage the meter',
							'Resistance only exists while no current flows',
							'The ohmmeter would short-circuit the power supply',
							'Only to save the ohmmeter’s battery'
						],
						correct: 0,
						explain: 'An ohmmeter works out resistance from the small current its own battery pushes through the part. Any other voltage in the circuit upsets that and can harm the meter. A resistor’s resistance is there whether or not current flows.'
					}
				: {
						type: 'mc',
						prompt: 'Why take care when you use an ohmmeter on transistors, diodes and other semiconductor parts?',
						choices: [
							'The voltage from the meter’s own battery can be enough to damage some of them',
							'Semiconductors have no resistance, so the meter cannot read them',
							'The ohmmeter’s fuse always blows on semiconductors',
							'Semiconductors only conduct at radio frequencies, so the reading is always zero'
						],
						correct: 0,
						explain: 'An ohmmeter applies a voltage from its internal battery. Some delicate semiconductor parts can be damaged by it, so check what the part can take, and measure it out of the circuit where you can.'
					}
	},
	{
		id: 'ms-in-circuit',
		type: 'gen',
		difficulty: 3,
		block: 'connect',
		generate: (r) => {
			const [a, b] = r.pick<[number, number]>([
				[3, 6],
				[12, 6],
				[1.5, 3],
				[4, 12],
				[20, 5],
				[6, 3],
				[10, 40],
				[15, 10]
			]);
			const ans = sig((a * b) / (a + b), 3);
			return {
				type: 'numeric',
				prompt: `A ${kOhm(a)} resistor is soldered into a circuit, with a ${kOhm(b)} resistor connected across it (in parallel). The power is off. What does an ohmmeter read across the ${kOhm(a)} resistor? Answer in kΩ.`,
				answer: ans,
				unit: 'kΩ',
				distractors: [a, a + b, b],
				explain: `The meter sees every path between its probes, so it reads both resistors in parallel: ${num(a)} × ${num(b)} ÷ (${num(a)} + ${num(b)}) = ${num(a * b)} ÷ ${num(a + b)} = ${num(ans)} kΩ. To read ${kOhm(a)} on its own, lift one end of it out of the circuit. Adding them (${num(a + b)} kΩ) would be the series rule.`
			};
		}
	},
	{
		id: 'ms-ammeter-across',
		type: 'gen',
		difficulty: 2,
		block: 'connect',
		generate: (r) =>
			r.chance(0.6)
				? {
						type: 'mc',
						prompt: 'A multimeter is set to its 10 A current range, and someone touches the probes straight across a 12 V car battery. What happens?',
						choices: [
							'A huge current flows through the meter, which is almost a short circuit: the fuse blows or the meter is damaged',
							'The meter reads 12 V',
							'The meter reads zero, because the circuit has not been broken',
							'The meter shows the current the car normally uses'
						],
						correct: 0,
						explain: 'On a current range the meter has almost no resistance inside, so across a battery it is nearly a dead short. A car battery can push hundreds of amps. An ammeter must go in series with a load, never across a supply.'
					}
				: {
						type: 'mc',
						prompt: 'A multimeter’s 10 A current range is marked “10 A max, 10 s”. Why should you use it only for short readings?',
						choices: [
							'A large current heats the meter’s low-resistance shunt and its fuse; given time, the fuse blows or the meter is damaged',
							'After 10 seconds the meter switches itself to the volts range',
							'A large current drains the meter’s internal battery',
							'Current readings drift, so only the first few seconds are accurate'
						],
						correct: 0,
						explain: 'On a high-current range, all of the current flows through a tiny resistor (the shunt) and the fuse inside the meter. At 10 A even a small resistance gets hot, so these ranges are for quick readings, with a pause to cool down between them. The meter’s battery only runs its display.'
					}
	},

	// ── meter errors ────────────────────────────────────────────────────────
	{
		id: 'ms-ideal-meter',
		type: 'gen',
		difficulty: 1,
		block: 'meter-errors',
		generate: (r) => {
			const volt = r.chance(0.5);
			return {
				type: 'mc',
				prompt: volt ? 'An ideal voltmeter should have:' : 'An ideal ammeter should have:',
				choices: volt
					? ['A very high resistance', 'A very low resistance', 'A resistance of exactly 50 Ω', 'The same resistance as the circuit it measures']
					: ['A very low resistance', 'A very high resistance', 'A resistance of exactly 50 Ω', 'The same resistance as the circuit it measures'],
				correct: 0,
				explain: volt
					? 'A voltmeter sits across the part, so any current it draws is stolen from the circuit. A very high resistance (a good digital meter has about 10 MΩ) takes almost nothing. A low-resistance “voltmeter” would short the part out.'
					: 'An ammeter sits in the line, so its own resistance adds to the circuit’s and reduces the current. A very low resistance changes almost nothing. A high-resistance “ammeter” would block the very current it is meant to measure.'
			};
		}
	},
	{
		id: 'ms-loading-which',
		type: 'mc',
		difficulty: 2,
		block: 'meter-errors',
		prompt: 'You need to measure a voltage in a circuit built from 1 MΩ resistors. Which meter gives the most accurate reading?',
		choices: [
			'A digital meter with 10 MΩ inside on its volts ranges',
			'An old analogue meter with 200 kΩ inside',
			'A basic digital meter with 1 MΩ inside',
			'Any of them: a meter doesn’t change what it measures'
		],
		correct: 0,
		explain: 'The meter’s own resistance goes in parallel with what you measure. 10 MΩ across a 1 MΩ resistor makes it about 0.91 MΩ, under 10 % less. A 1 MΩ meter in parallel with 1 MΩ makes the bottom resistor 500 kΩ, half its value, so the reading drops a lot. 200 kΩ drags it down further still. Every meter changes the circuit a little: the trick is to make that little.'
	},
	{
		id: 'ms-loading-calc',
		type: 'gen',
		difficulty: 3,
		block: 'meter-errors',
		generate: (r) => {
			const vs = r.pick([10, 12, 20]);
			const [R, Rm] = r.pick<[number, number]>([
				[100e3, 200e3],
				[200e3, 200e3],
				[1e6, 1e6],
				[1e6, 200e3],
				[47e3, 47e3]
			]);
			const par = (R * Rm) / (R + Rm);
			const ans = sig((vs * par) / (R + par), 3);
			return {
				type: 'numeric',
				prompt: `Two ${si(R, 'Ω')} resistors are in series across a ${vs} V supply, so ${vs / 2} V should appear across the bottom one. You measure it with a meter that has ${si(Rm, 'Ω')} inside. What does the meter read? Answer in V.`,
				answer: ans,
				unit: 'V',
				distractors: [vs / 2, vs, sig((vs * par) / (2 * R), 3)],
				explain: `The meter is in parallel with the bottom resistor: ${si(R, 'Ω')} ∥ ${si(Rm, 'Ω')} = ${si(par, 'Ω', 4)}. Now the divider is ${si(R, 'Ω')} on top and ${si(par, 'Ω', 4)} below: ${vs} × ${num(par / 1000, 4)} ÷ ${num((R + par) / 1000, 4)} = ${num(ans)} V. ${vs / 2} V is what a perfect meter would show; the meter pulled the voltage down by being part of the circuit.`
			};
		}
	},
	{
		id: 'ms-meter-rf',
		type: 'gen',
		difficulty: 2,
		block: 'meter-errors',
		generate: (r) =>
			r.chance(0.5)
				? {
						type: 'mc',
						prompt: 'Your multimeter shows a steady 13.8 V on your power supply, but the reading jumps about wildly every time you transmit. What is the most likely cause?',
						choices: [
							'RF from the transmitter is getting into the meter and its leads',
							'The supply voltage really doubles while you transmit',
							'The meter’s battery is going flat',
							'The meter is set to the AC range'
						],
						correct: 0,
						explain: 'Near a transmitter or its antenna, the meter’s leads act like a little antenna and pick up RF, which upsets an ordinary meter. A supply cannot double its voltage, and a flat meter battery or wrong range would not come and go with your transmissions.'
					}
				: {
						type: 'mc',
						prompt: 'Why can an ordinary multimeter on its AC volts range give a wrong reading of a 7 MHz signal?',
						choices: [
							'Its AC ranges are made for a limited range of frequencies, such as mains and audio',
							'RF signals have no voltage, only power',
							'Multimeters only show the peak value of RF',
							'It should be measured on the current range instead'
						],
						correct: 0,
						explain: 'Unless a meter is designed for radio work, its AC ranges only cope with low frequencies (mains, audio). At several MHz it reads wrongly or not at all; use an RF power meter, an RF probe or a scope instead.'
					}
	},
	{
		id: 'ms-true-rms',
		type: 'mc',
		difficulty: 3,
		block: 'meter-errors',
		prompt: 'A cheap multimeter (not a “true-rms” type) is used on its AC range to measure a square wave. What should you expect?',
		choices: [
			'The reading may be noticeably wrong, because the meter assumes the wave is a sine wave',
			'An exact rms reading: every meter shows true rms',
			'Zero, because a square wave has no rms value',
			'Exactly half of the true value, always'
		],
		correct: 0,
		explain: 'Simple meters measure an average and scale it as if the wave were a sine. For a sine that gives the right rms; for a square wave or other shapes it can be noticeably off. A true-rms meter measures the real heating value of any wave shape.'
	},

	// ── SWR and power ───────────────────────────────────────────────────────
	{
		id: 'ms-power-vi',
		type: 'gen',
		difficulty: 2,
		block: 'swr-power',
		generate: (r) => {
			if (r.chance(0.6)) {
				const v = r.pick([12, 13.5, 13.8, 14]);
				const i = r.pick([2, 2.5, 5, 8, 10, 12, 15, 18, 20, 22, 25]);
				const p = sig(v * i, 3);
				return {
					type: 'numeric',
					prompt: `While you transmit, a voltmeter shows your power supply at ${num(v)} V and an ammeter shows the transceiver drawing ${num(i)} A. How much DC power is the transceiver taking from the supply? Answer in W.`,
					answer: p,
					unit: 'W',
					distractors: [sig(v / i, 3), sig(v + i, 3), sig((v * v) / i, 3)],
					explain: `Power = voltage × current: P = V × I = ${num(v)} × ${num(i)} = ${num(p)} W. Dividing (${num(v)} ÷ ${num(i)}) gives a resistance in ohms, not a power, and adding volts to amps means nothing. Only part of this comes out as RF; the rest becomes heat.`
				};
			}
			const v = r.pick([10, 20, 30, 50, 100]);
			const p = (v * v) / 50;
			return {
				type: 'numeric',
				prompt: `An RF voltmeter across a 50 Ω dummy load reads ${v} V rms. How much power is the transmitter delivering? Answer in W.`,
				answer: p,
				unit: 'W',
				distractors: [v / 50, 2 * p, p / 2],
				explain: `With the rms voltage and the resistance, use P = V² ÷ R = ${v} × ${v} ÷ 50 = ${num(p)} W. ${v} ÷ 50 = ${num(v / 50)} is the current in amps, not the power. The reading is already rms, so there is nothing to convert: ${num(p / 2)} W treats it as a peak value, and ${num(2 * p)} W comes from turning it into a peak value first.`
			};
		}
	},
	{
		id: 'ms-swr-names',
		type: 'gen',
		difficulty: 1,
		block: 'swr-power',
		generate: (r) => ({
			type: 'mc',
			prompt: 'Which of these is another name for an SWR meter?',
			...choicesFrom(r, r.pick(['Reflectometer', 'SWR bridge']), ['Spectrum analyser', 'Frequency counter', 'Field-strength meter', 'Signal generator', 'Ohmmeter']),
			explain: 'An SWR meter samples the power going out (forward) and the power coming back (reflected). It is also called an SWR bridge or a reflectometer: a meter of reflections.'
		})
	},
	{
		id: 'ms-net-power',
		type: 'gen',
		difficulty: 2,
		block: 'swr-power',
		generate: (r) => {
			const [f, ref] = r.pick<[number, number]>([
				[100, 4],
				[100, 11],
				[50, 2],
				[75, 3],
				[90, 10],
				[40, 10],
				[60, 15],
				[25, 1],
				[400, 16],
				[1000, 40]
			]);
			const net = f - ref;
			if (r.chance(0.65))
				return {
					type: 'numeric',
					prompt: `An SWR meter shows ${f} W forward and ${ref} W reflected. How much power is actually going to the antenna? Answer in W.`,
					answer: net,
					unit: 'W',
					distractors: [f + ref, f, ref],
					explain: `Net power = forward − reflected = ${f} − ${ref} = ${net} W. The reflected power comes back down the line, so it isn’t delivered: adding it (${f + ref} W) gets it backwards.`
				};
			return {
				type: 'numeric',
				prompt: `The forward power is ${f} W and the antenna receives a net ${net} W. How much power is being reflected? Answer in W.`,
				answer: ref,
				unit: 'W',
				distractors: [f + net, net, f],
				explain: `Net = forward − reflected, so reflected = forward − net = ${f} − ${net} = ${ref} W.`
			};
		}
	},
	{
		id: 'ms-crossneedle-read',
		type: 'gen',
		difficulty: 2,
		block: 'swr-power',
		generate: (r) => {
			if (r.chance(0.5)) {
				const m = r.pick(NEEDLE_POOL);
				const ladder = [1, 1.5, 2, 3, 5, Infinity];
				const i = ladder.indexOf(m.swr);
				const start = Math.max(0, Math.min(i - 1, ladder.length - 4));
				const opts = ladder.slice(start, start + 4);
				return {
					type: 'mc',
					prompt: 'Read this cross-needle SWR meter. What is the SWR?',
					choices: opts.map((s) => (Number.isFinite(s) ? `${swrText(s)}:1` : '∞')),
					correct: opts.indexOf(m.swr),
					keepOrder: true,
					explain: `The needles cross on the curve marked ${swrText(m.swr)}. Forward ${m.pf} W, reflected ${m.pr} W.${m.pr === 0 ? ' The reflected needle hasn’t moved at all: nothing comes back, so the SWR is 1:1.' : ''}${Number.isFinite(m.swr) ? '' : ' Everything sent out is coming back: stop transmitting and find the fault.'}`,
					figure: crossNeedleSvg(m.pf, m.pr, { maxWidth: 400 })
				};
			}
			const m = r.pick(NEEDLE_POOL.filter((p) => p.pr > 0 && Number.isFinite(p.swr)));
			return {
				type: 'numeric',
				prompt: 'Read this cross-needle SWR meter. How much power is reaching the antenna? Answer in W.',
				answer: m.pf - m.pr,
				unit: 'W',
				tolerance: 0.03,
				distractors: [m.pf, m.pf + m.pr, m.pr],
				explain: `The FWD needle points at ${m.pf} W on the forward scale, the REF needle at ${m.pr} W on the reflected scale. Net power = ${m.pf} − ${m.pr} = ${m.pf - m.pr} W.`,
				figure: crossNeedleSvg(m.pf, m.pr, { maxWidth: 400 })
			};
		}
	},
	{
		id: 'ms-swr-infinite',
		type: 'mc',
		difficulty: 1,
		block: 'swr-power',
		prompt: 'While you are transmitting, your SWR meter suddenly shows ∞ (infinity). What should you do?',
		choices: ['Stop transmitting at once and find the fault', 'Carry on: it is only a reading', 'Turn the power up to push through', 'Retune the ATU while transmitting at full power'],
		correct: 0,
		explain: 'An infinite SWR means everything is coming back: an open or short circuit somewhere in the feed line or antenna. Keep transmitting and the reflected power can damage the transmitter, especially a solid-state one.'
	},
	{
		id: 'ms-swr-placement',
		type: 'mc',
		difficulty: 2,
		block: 'swr-power',
		prompt: 'An HF station has a transceiver, a linear amplifier and a low-pass filter. Where does a separate SWR and power meter normally go?',
		choices: [
			'After the linear amplifier, before the low-pass filter',
			'After the low-pass filter, right at the antenna',
			'Between the transceiver and the linear amplifier',
			'After the ATU, at the start of the coax'
		],
		correct: 0,
		explain: 'After the amplifier it measures the power you really send out. Its detector diodes can create tiny harmonics, so it goes before the final low-pass filter, which removes them. Between the rig and the amplifier it would miss the amplifier’s output.'
	},
	{
		id: 'ms-station-order',
		type: 'order',
		difficulty: 2,
		block: 'swr-power',
		prompt: 'Put these parts of an HF station in order, from the transceiver to the antenna.',
		items: ['Transceiver', 'Linear amplifier', 'SWR meter', 'Low-pass filter', 'ATU', 'Antenna'],
		explain: 'Transceiver → linear amplifier → SWR meter (sees the full output) → low-pass filter (the last thing that can make harmonics comes before it) → ATU → antenna.'
	},
	{
		id: 'ms-avg-vs-pep',
		type: 'mc',
		difficulty: 2,
		block: 'swr-power',
		prompt: 'A transmitter set to 100 W PEP feeds an ordinary average-reading power meter. While you talk on SSB, the meter only flicks up to about 20–30 W. Why?',
		choices: [
			'Speech peaks are short, so the average power is far below the peak envelope power',
			'The power meter must be faulty',
			'The SWR must be very high',
			'The transmitter must be in FM mode'
		],
		correct: 0,
		explain: 'On SSB the output follows your voice: strong only for brief peaks and nothing in the pauses. An average-reading meter shows far less than the PEP. On FM or a steady carrier the power is constant, so average and peak would agree.'
	},

	// ── the oscilloscope ───────────────────────────────────────────────────
	{
		id: 'ms-scope-axes',
		type: 'gen',
		difficulty: 1,
		block: 'oscilloscope',
		generate: (r) =>
			r.chance(0.5)
				? {
						type: 'mc',
						prompt: 'On an oscilloscope, what does the <b>horizontal</b> axis show?',
						choices: ['Time', 'Frequency', 'Voltage', 'Current'],
						correct: 0,
						explain: 'A scope draws the signal in the time domain: time runs across the screen (set by TIME/DIV) and voltage goes up the screen (set by VOLTS/DIV). Frequency across is the spectrum analyser.'
					}
				: {
						type: 'mc',
						prompt: 'On an oscilloscope, what does the <b>vertical</b> axis show?',
						choices: ['Voltage: the size of the signal', 'Time', 'Frequency', 'Power'],
						correct: 0,
						explain: 'Up the screen is the signal’s amplitude, its voltage (set by VOLTS/DIV). Across the screen is time (TIME/DIV).'
					}
	},
	{
		id: 'ms-scope-read',
		type: 'gen',
		difficulty: 3,
		block: 'oscilloscope',
		generate: (r) => {
			const s = scopeSignal(r);
			const rms = s.peak * Math.SQRT1_2;
			const f = scaledText(s.f, 'Hz');
			const pair = (ff: string, v: number) => `${ff}, ${si(v, 'V')} rms`;
			const ten = r.chance(0.5) ? s.f * 10 : s.f / 10;
			return {
				type: 'mc',
				prompt: 'The oscilloscope shows a sine wave. What are its frequency and its rms voltage?',
				choices: [pair(f, rms), pair(f, 2 * s.peak), pair(f, s.peak), pair(scaledText(ten, 'Hz'), rms)],
				correct: 0,
				explain: `One cycle spans ${s.periodDivs} divisions × ${scaledText(s.tDiv, 's')} = ${scaledText(s.period, 's')}, so f = 1 ÷ ${scaledText(s.period, 's')} = ${f}. The peak is ${s.peakDivs} division${s.peakDivs === 1 ? '' : 's'} × ${scaledText(s.vDiv, 'V')} = ${si(s.peak, 'V')}, so rms = 0.707 × ${si(s.peak, 'V')} = ${si(rms, 'V')}. ${si(2 * s.peak, 'V')} is the peak-to-peak value and ${si(s.peak, 'V')} the peak, not rms.`,
				figure: scopeSvg(s, { maxWidth: 380 })
			};
		}
	},
	{
		id: 'ms-scope-settings',
		type: 'mc',
		difficulty: 2,
		block: 'oscilloscope',
		prompt: 'Only a small part of one cycle of a wave fills the whole width of a scope screen. Which control should you change, and which way, to see a few whole cycles?',
		choices: [
			'TIME/DIV, to more time per division',
			'TIME/DIV, to less time per division',
			'VOLTS/DIV, to more volts per division',
			'VOLTS/DIV, to fewer volts per division'
		],
		correct: 0,
		explain: 'Across the screen is time, set by TIME/DIV. More time per division squeezes more of the wave onto the screen. VOLTS/DIV only changes the height.'
	},

	// ── the RF envelope ──────────────────────────────────────────────────────
	{
		id: 'ms-envelope-def',
		type: 'mc',
		difficulty: 1,
		block: 'envelope',
		prompt: 'What is the RF envelope of a signal?',
		choices: [
			'The outline traced by the peaks of the RF signal as it changes over time',
			'The range of frequencies the signal takes up',
			'The average power of the signal',
			'The metal box that screens the transmitter'
		],
		correct: 0,
		explain: 'On a scope with a slow time base, thousands of RF cycles blur into a band. Its outline, rising and falling with the modulation, is the envelope. The range of frequencies is the bandwidth, seen on a spectrum analyser.'
	},
	{
		id: 'ms-envelope-diagnose',
		type: 'gen',
		difficulty: 2,
		block: 'envelope',
		generate: (r) => {
			const kind = r.pick<EnvKind>(['cw-clicks', 'cw-clicks', 'two-tone-flat', 'two-tone-flat', 'ssb-overprocessed', 'ssb-overprocessed', 'am-overmod', 'cw-good', 'two-tone-good', 'ssb-good', 'am-good']);
			const c = randomCase(r, kind);
			const pool = [...new Set(Object.values(DIAG_TEXT))];
			return {
				type: 'mc',
				prompt: `A scope shows a transmitter’s RF envelope while the operator is ${ACTIVITY[kind]}. What does it show?`,
				...choicesFrom(r, DIAG_TEXT[kind], pool),
				explain: DIAG_WHY[kind],
				figure: envelopeSvg(c, { maxWidth: 380 })
			};
		}
	},
	{
		id: 'ms-keyclick-cause',
		type: 'mc',
		difficulty: 2,
		block: 'envelope',
		prompt: 'On a scope, the dots of a CW transmitter switch on and off almost instantly, with near-vertical edges. What will other stations hear?',
		choices: ['Key clicks either side of the signal', 'Chirp: a note that slides in pitch', 'Mains hum on the signal', 'Nothing unusual: sharp edges are ideal'],
		correct: 0,
		explain: 'A sudden step needs many extra frequencies to build it, so a hard-keyed signal spreads clicks above and below its frequency. Shaping each edge over a few milliseconds cures it. Chirp is a frequency problem, not an edge problem.'
	},
	{
		id: 'ms-two-tone-purpose',
		type: 'mc',
		difficulty: 1,
		block: 'envelope',
		prompt: 'What is a two-tone test used for?',
		choices: [
			'Checking an SSB transmitter’s linearity: overdrive and flat-topping show up clearly',
			'Measuring the SWR of an antenna',
			'Checking that the transmitter is on the right frequency',
			'Measuring how much gain an antenna has'
		],
		correct: 0,
		explain: 'Two steady audio tones go into the microphone input, giving a steady, easy-to-judge envelope instead of jumpy speech. Flat tops show overdrive; it also helps set the ALC and speech compression.'
	},
	{
		id: 'ms-flat-top',
		type: 'mc',
		difficulty: 2,
		block: 'envelope',
		prompt: 'During a two-tone test, the humps of the envelope on the scope have flat tops. What does this tell you?',
		choices: [
			'A stage is overdriven: turn down the drive or microphone gain',
			'The SWR is too high',
			'The drive is too low: turn it up',
			'The wrong sideband is selected'
		],
		correct: 0,
		explain: 'A linear transmitter copies the rounded humps faithfully. Flat tops mean a stage has run out of room and is clipping: that distortion creates splatter. Less drive, not more, is the cure.'
	},
	{
		id: 'ms-pep-from-scope',
		type: 'gen',
		difficulty: 3,
		block: 'envelope',
		generate: (r) => {
			const v = r.pick([50, 70, 100, 150, 200]);
			const ans = sig((0.707 * v) ** 2 / 50, 3);
			return {
				type: 'numeric',
				prompt: `A transmitter feeds a 50 Ω dummy load. On the scope, the highest peaks of the RF envelope reach ${v} V. What is the peak envelope power (PEP)? Answer in W.`,
				answer: ans,
				unit: 'W',
				distractors: [sig((v * v) / 50, 3), sig((4 * v * v) / 50, 3), sig(ans / 2, 3)],
				explain: `Turn the peak into rms first: 0.707 × ${v} = ${num(0.707 * v, 4)} V. Then P = V² ÷ R = ${num(0.707 * v, 4)} × ${num(0.707 * v, 4)} ÷ 50 = ${num(ans)} W. Using the peak voltage directly gives ${num((v * v) / 50)} W, twice too much.`
			};
		}
	},

	// ── test signals and the spectrum analyser ───────────────────────────────
	{
		id: 'ms-domains-match',
		type: 'gen',
		difficulty: 1,
		block: 'spectrum',
		generate: (r) =>
			r.chance(0.5)
				? {
						type: 'mc',
						prompt: 'On a spectrum analyser, what does the horizontal axis show?',
						choices: ['Frequency', 'Time', 'Voltage', 'SWR'],
						correct: 0,
						explain: 'A spectrum analyser works in the frequency domain: frequency across, signal level up the screen. Time across is the oscilloscope.'
					}
				: {
						type: 'match',
						prompt: 'Match each instrument to what it shows or does.',
						pairs: [
							['Oscilloscope', 'Voltage against time'],
							['Spectrum analyser', 'Signal level against frequency'],
							['Signal generator', 'Makes a known test signal'],
							['Waterfall display', 'Frequency across, with time scrolling down']
						],
						explain: 'The scope shows the time domain; the spectrum analyser the frequency domain; a waterfall stacks spectra over time. The signal generator doesn’t show anything: it makes the test signal you feed in.'
					}
	},
	{
		id: 'ms-sa-shows',
		type: 'gen',
		difficulty: 2,
		block: 'spectrum',
		generate: (r) => ({
			type: 'mc',
			prompt: 'Which of these can a spectrum analyser show you about your transmitter?',
			...choicesFrom(r, r.pick(['Harmonics', 'Key clicks', 'Splatter onto nearby frequencies', 'Parasitic oscillations', 'Intermodulation products', 'Spurious signals']), [
				'The SWR on your feed line',
				'The current drawn from the power supply',
				'The resistance of the dummy load',
				'The shape of the envelope over time'
			]),
			explain: 'A spectrum analyser shows every frequency present: harmonics, spurious signals, parasitic oscillations, intermodulation products, splatter and key clicks. SWR needs an SWR meter, current an ammeter, and the envelope over time is the scope’s job.'
		})
	},
	{
		id: 'ms-sa-vs-waterfall',
		type: 'mc',
		difficulty: 2,
		block: 'spectrum',
		prompt: 'Your transceiver has a waterfall display. What can a dedicated spectrum analyser do that the waterfall can’t?',
		choices: [
			'Measure inside a transmitter on the bench, at any stage, with nothing going on the air, and read calibrated levels',
			'Show frequency across the screen',
			'Show the signal in the time domain',
			'Work only while you are receiving'
		],
		correct: 0,
		explain: 'Both show frequency across the screen. A waterfall can only show what your receiver hears off the air. A spectrum analyser is a measuring instrument: with an attenuator to protect it, you can clip it onto any stage of a transmitter that is feeding a dummy load, and read the level of every frequency in calibrated decibels.'
	},
	{
		id: 'ms-siggen-use',
		type: 'mc',
		difficulty: 2,
		block: 'spectrum',
		prompt: 'You want to measure the gain of an amplifier you have built. Which instruments do you need?',
		choices: [
			'A signal generator to feed it, and a scope or analyser to compare what goes in with what comes out',
			'A frequency counter and a dummy load',
			'An SWR meter and a field-strength meter',
			'An ohmmeter and an ammeter'
		],
		correct: 0,
		explain: 'Feed a known signal from a signal generator into the device under test, then measure the input and the output with a scope, an analyser or even a voltmeter. Gain = how much bigger the output is.'
	},

	// ── frequency counter and field-strength meter ───────────────────────────
	{
		id: 'ms-counter-why',
		type: 'mc',
		difficulty: 1,
		block: 'counter-field',
		prompt: 'When do you most need a separate frequency counter?',
		choices: [
			'With home-built or older equipment that has no accurate, calibrated frequency display',
			'Before every contact, whatever rig you use',
			'Only on the VHF bands',
			'To measure the SWR of your antenna'
		],
		correct: 0,
		explain: 'You must transmit only inside your bands. Modern rigs have an accurate, calibrated display; with home-built or old gear, a frequency counter tells you where you really are.'
	},
	{
		id: 'ms-counter-band-edge',
		type: 'gen',
		difficulty: 2,
		block: 'counter-field',
		generate: (r) => {
			const [name, lo, hi] = r.pick<[string, number, number]>([
				['80 m', 3500, 3800],
				['40 m', 7000, 7200],
				['20 m', 14000, 14350],
				['15 m', 21000, 21450]
			]);
			const low = r.chance(0.5);
			const inside = r.pick([2, 3]);
			const out = r.pick([1.5, 2.5]);
			const dial = low ? lo + inside : hi - inside;
			const counter = low ? lo - out : hi + out;
			return {
				type: 'mc',
				prompt: `The ${name} band runs from ${num(lo, 6)} to ${num(hi, 6)} kHz. Your home-built transmitter’s dial says ${num(dial, 6)} kHz, but a frequency counter on its output reads ${num(counter, 6)} kHz. What should you do?`,
				choices: [
					'Stop: you are outside the band, so retune and recalibrate the dial',
					'Carry on: the dial says you are inside the band',
					'Carry on: a couple of kHz outside the band is allowed',
					'Ignore the counter: a dial is more accurate than a counter'
				],
				correct: 0,
				explain: `The counter measures what you really transmit: ${num(counter, 6)} kHz is ${low ? 'below' : 'above'} the band edge at ${num(low ? lo : hi, 6)} kHz. Transmitting outside the band is never allowed, however close. The dial of home-built gear is only as good as its calibration.`
			};
		}
	},
	{
		id: 'ms-field-meter-use',
		type: 'mc',
		difficulty: 1,
		block: 'counter-field',
		prompt: 'What is a simple field-strength meter useful for?',
		choices: [
			'Comparing RF strength: finding the best direction of a beam antenna, or RF hot spots',
			'Proving that your station meets the RF exposure limits',
			'Measuring the SWR on your coax',
			'Measuring your exact transmit frequency'
		],
		correct: 0,
		explain: 'A field-strength meter gives relative readings: stronger here, weaker there. That is perfect for checking which way a beam radiates or finding RF hot spots, but it cannot certify safety.'
	},
	{
		id: 'ms-field-compliance',
		type: 'mc',
		difficulty: 2,
		block: 'counter-field',
		prompt: 'Why can’t a hand-held field-strength meter prove that your station meets the RF exposure limits?',
		choices: [
			'It isn’t professionally calibrated, and your own body near it can upset the reading by as much as 90 %',
			'It measures frequency, not field strength',
			'RF exposure limits only apply indoors',
			'It reacts too slowly to follow SSB'
		],
		correct: 0,
		explain: 'Exposure checks need calibrated equipment, read remotely so no one is standing next to it: a person holding the meter distorts the field, by as much as 90 %. A simple meter is fine for comparisons only.'
	},
	{
		id: 'ms-field-near',
		type: 'mc',
		difficulty: 3,
		block: 'counter-field',
		prompt: 'A simple field-strength meter measures only the electric field and works out the magnetic field from it. Where does this shortcut go wrong?',
		choices: [
			'Close to the antenna (the near field), where the two fields must be measured separately',
			'Far from the antenna (the far field)',
			'Only on frequencies above 30 MHz',
			'Only with vertical antennas'
		],
		correct: 0,
		explain: 'Far from the antenna the electric and magnetic fields keep a fixed ratio, so one can be worked out from the other. Close in, in the near field, they are very different and both must be measured: that needs a better meter.'
	},
	{
		id: 'ms-instrument-match',
		type: 'match',
		difficulty: 1,
		block: 'counter-field',
		prompt: 'Match each question to the instrument that answers it.',
		pairs: [
			['Is my home-built transmitter inside the band?', 'Frequency counter'],
			['Which way does my beam antenna radiate best?', 'Field-strength meter'],
			['Is my SSB signal spilling onto other frequencies?', 'Spectrum analyser'],
			['What does my signal’s envelope look like over time?', 'Oscilloscope']
		],
		explain: 'Frequency: counter. Relative field strength around an antenna: field-strength meter. Unwanted frequencies: spectrum analyser (frequency domain). Envelope shape over time: oscilloscope (time domain).'
	},

	// ── the antenna analyser ─────────────────────────────────────────────────
	{
		id: 'ms-analyser-parts',
		type: 'gen',
		difficulty: 1,
		block: 'analyser',
		generate: (r) =>
			r.chance(0.5)
				? {
						type: 'mc',
						prompt: 'An antenna analyser is basically:',
						choices: [
							'A small, tunable, low-power test oscillator plus an SWR bridge',
							'A power amplifier plus a dummy load',
							'A receiver plus a field-strength meter',
							'An ohmmeter plus a frequency counter'
						],
						correct: 0,
						explain: 'It makes its own tiny test signal at any frequency you choose and measures how much comes back, so you can check an antenna without transmitting.'
					}
				: {
						type: 'mc',
						prompt: 'What can a vector network analyser (VNA) tell you about an antenna that a simple SWR meter can’t?',
						choices: [
							'Its resistance and reactance, because it also measures the timing (phase) of the signal that comes back',
							'Its gain in dBi',
							'The exact power your transmitter is sending into it',
							'Whether it meets the RF exposure limits'
						],
						correct: 0,
						explain: 'An SWR meter only measures how much comes back. A VNA also measures when the echo arrives compared with what was sent (its phase), so it can split the impedance into resistance R and reactance X, and plot them across a band. It makes its own tiny test signal, so it says nothing about your transmitter’s power, and gain or exposure need other measurements.'
					}
	},
	{
		id: 'ms-analyser-measures',
		type: 'gen',
		difficulty: 1,
		block: 'analyser',
		generate: (r) => ({
			type: 'mc',
			prompt: 'Which of these can an antenna analyser measure?',
			...choicesFrom(r, r.pick(['The SWR across a whole band', 'The resistance and reactance of the antenna', 'The frequency where the antenna is resonant']), [
				'The level of your transmitter’s harmonics',
				'How much gain the antenna has',
				'Your transmitter’s peak envelope power',
				'The current your rig draws'
			]),
			explain: 'An analyser sweeps a small test signal across frequencies and measures what comes back: SWR, resistance R and reactance X, and so the resonant frequency and bandwidth. Harmonics need a spectrum analyser; power needs a power meter.'
		})
	},
	{
		id: 'ms-analyser-read',
		type: 'gen',
		difficulty: 2,
		block: 'analyser',
		generate: (r) => {
			const f0 = r.pick([3550, 3600, 3650, 3700, 3750]);
			const wrong = r.sample([...new Set([3500, 3650, 3800, f0 + 100, f0 - 100])].filter((x) => x !== f0 && x >= 3500 && x <= 3800), 3);
			const opts = [f0, ...wrong].sort((a, b) => a - b);
			return {
				type: 'mc',
				prompt: 'An antenna analyser swept this 80 m antenna. At about which frequency is the antenna resonant?',
				choices: opts.map((x) => `${x} kHz`),
				correct: opts.indexOf(f0),
				keepOrder: true,
				explain: `Resonance is where the SWR dips lowest (the reactance is about zero there): ${f0} kHz. The band centre or a band edge only matters if the dip happens to be there.`,
				figure: sweepSvg(f0, { maxWidth: 420 })
			};
		}
	},
	{
		id: 'ms-analyser-resonance',
		type: 'mc',
		difficulty: 2,
		block: 'analyser',
		prompt: 'At an antenna’s resonant frequency, an antenna analyser shows the reactance X as:',
		choices: ['About zero', 'Exactly 50 Ω', 'Its highest value', 'Equal to the resistance R'],
		correct: 0,
		explain: 'At resonance the coil-like and capacitor-like effects cancel, so X ≈ 0 and only resistance is left. That is usually where the SWR is lowest. 50 Ω is the coax, not a property of resonance.'
	},
	{
		id: 'ms-analyser-too-long',
		type: 'gen',
		difficulty: 3,
		block: 'analyser',
		generate: (r) => {
			const tooLong = r.chance(0.6);
			const [dip, want] = tooLong ? r.pick([[3550, 3700], [3520, 3650], [7020, 7120]]) : r.pick([[3780, 3650], [7180, 7050], [3750, 3600]]);
			return {
				type: 'mc',
				prompt: `An analyser shows your dipole’s lowest SWR at ${dip} kHz, but you want it at ${want} kHz. What should you do?`,
				choices: tooLong
					? ['Shorten the antenna a little at a time', 'Lengthen the antenna a little at a time', 'Use a longer piece of coax', 'Turn the transmitter power up']
					: ['Lengthen the antenna a little at a time', 'Shorten the antenna a little at a time', 'Use a longer piece of coax', 'Turn the transmitter power up'],
				correct: 0,
				explain: tooLong
					? `A longer antenna resonates lower. The dip is too low (${dip} kHz), so the antenna is too long: trim a little off and sweep again. Coax length and power don’t move the resonance.`
					: `A shorter antenna resonates higher. The dip is too high (${dip} kHz), so the antenna is too short: add a little wire and sweep again.`
			};
		}
	},

	// ── the dummy load ───────────────────────────────────────────────────────
	{
		id: 'ms-dummy-purpose',
		type: 'mc',
		difficulty: 1,
		block: 'dummy-load',
		prompt: 'Why connect a transmitter to a dummy load for testing?',
		choices: [
			'So it can transmit without radiating a signal that could cause interference',
			'To get more output power',
			'To improve the antenna’s SWR',
			'To measure the antenna’s gain'
		],
		correct: 0,
		explain: 'A dummy load turns the transmitter’s output into heat instead of radio waves, so you can test and adjust at full power without bothering anyone on the air.'
	},
	{
		id: 'ms-dummy-props',
		type: 'mc',
		difficulty: 1,
		block: 'dummy-load',
		prompt: 'A good dummy load for an HF transmitter is:',
		choices: ['A 50 Ω load that is purely resistive', 'A 50 Ω coil', 'A 1 MΩ resistor, so less power is wasted', 'A large capacitor'],
		correct: 0,
		explain: 'It must look exactly like a perfect antenna: 50 Ω, with no reactance, so the transmitter sees an SWR of 1:1. A coil or capacitor has reactance; 1 MΩ is a terrible mismatch.'
	},
	{
		id: 'ms-dummy-rating',
		type: 'mc',
		difficulty: 2,
		block: 'dummy-load',
		prompt: 'A dummy load is rated “1 kW for 20 seconds, or 150 W for 4 minutes”. Which test is most likely to overheat it?',
		choices: ['A 1 kW carrier for a whole minute', '100 W for 2 minutes', '1 kW for 10 seconds', '50 W for 1 minute'],
		correct: 0,
		explain: 'Dummy-load ratings are power for a time: it soaks up heat and needs time to get rid of it. 1 kW for 60 s is three times as long as its 20-second limit at 1 kW; overheated loads can leak oil or burn. The others are inside the rating.'
	},
	{
		id: 'ms-substitution-order',
		type: 'order',
		difficulty: 2,
		block: 'dummy-load',
		prompt: 'Your SWR is high and you want to find out which part is to blame. Put the steps in order.',
		items: [
			'Disconnect everything and put the dummy load straight on the transceiver',
			'Transmit briefly at low power: with only the dummy load connected, the SWR should be 1:1',
			'Reconnect the next part, and move the dummy load to its far end',
			'With that part added, transmit briefly again and read the SWR',
			'When the SWR jumps up, the part you just added is the suspect'
		],
		explain: 'Start with nothing but the rig and the dummy load, and check the SWR: 1:1 shows the rig itself is fine. Then add one part at a time, always with the dummy load at its far end, and test again each time. The first part that sends the SWR up is the faulty one.'
	},
	{
		id: 'ms-substitution-diagnose',
		type: 'gen',
		difficulty: 3,
		block: 'dummy-load',
		generate: (r) => {
			const k = r.int(0, 4);
			const lines: string[] = [];
			for (let j = 0; j <= 5; j++) {
				const swr = k < partsInPath(j) ? FAULTS[k].swr : 1 + r.int(0, 1) / 10;
				lines.push(`${j < 5 ? `Dummy load ${TEST_POINTS[j]}` : 'Antenna connected, no dummy load'}: SWR <b>${swrLabel(swr)}</b>`);
				if (k < partsInPath(j)) break;
			}
			const others = PARTS.filter((_, i) => i !== k).map(String);
			return {
				type: 'mc',
				prompt: `Hunting for a high SWR, you move a dummy load step by step along the station. Your log:<br>${lines.join('<br>')}<br>Which part is most likely faulty?`,
				...choicesFrom(r, PARTS[k], [...others, 'Transceiver']),
				explain: `The SWR was fine with the dummy load just before the ${partInText(k)}, and went high as soon as the ${partInText(k)} was added. Everything before it has passed the test, so the ${partInText(k)} is the suspect.`
			};
		}
	}
]);
