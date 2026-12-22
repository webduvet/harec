import { defineBank, choicesFrom } from './define';
import { si, sig, num } from '../format';
import type { Rng } from '../rng';

const PREFIX_EXP: Record<string, number> = { p: -12, n: -9, µ: -6, m: -3, '': 0, k: 3, M: 6, G: 9 };
const E_SERIES = [1, 1.5, 2.2, 3.3, 4.7, 6.8, 10, 12, 15, 22, 33, 47, 68, 100, 150, 220, 330, 470, 680];
const RESISTORS = [10, 22, 47, 100, 150, 220, 330, 470, 680, 1000, 1500, 2200, 4700, 10000];

/** Best unit (prefix) for a current answer. */
function currentUnit(amps: number): { unit: string; factor: number } {
	return amps < 1 ? { unit: 'mA', factor: 1e3 } : { unit: 'A', factor: 1 };
}

function ohms(r: number): string {
	return si(r, 'Ω');
}

const QUANTITIES: [string, string][] = [
	['Current', 'ampere (A)'],
	['Voltage / emf', 'volt (V)'],
	['Resistance', 'ohm (Ω)'],
	['Power', 'watt (W)'],
	['Energy', 'joule (J)'],
	['Electric charge', 'coulomb (C)'],
	['Frequency', 'hertz (Hz)'],
	['Capacitance', 'farad (F)'],
	['Inductance', 'henry (H)']
];

/** Extra line for the quantities where radio people mostly use a different, practical unit. */
const PRACTICAL_UNITS: Record<string, string> = {
	Energy: ' For batteries and electricity bills you will also meet Wh and kWh.',
	'Electric charge': ' Batteries are usually rated in ampere-hours (Ah) instead.'
};

function prefixConversion(r: Rng) {
	const pairs: [string, string, string][] = [
		['k', '', 'Ω'],
		['', 'k', 'Ω'],
		['M', 'k', 'Ω'],
		['m', '', 'A'],
		['', 'm', 'A'],
		['µ', 'm', 'A'],
		['M', 'k', 'Hz'],
		['k', 'M', 'Hz'],
		['G', 'M', 'Hz'],
		['n', 'p', 'F'],
		['µ', 'n', 'F'],
		['k', '', 'W'],
		['m', '', 'V']
	];
	const [from, to, unit] = r.pick(pairs);
	const value = r.pick(E_SERIES);
	const answer = sig(value * Math.pow(10, PREFIX_EXP[from] - PREFIX_EXP[to]), 4);
	const diff = PREFIX_EXP[from] - PREFIX_EXP[to];
	return {
		type: 'numeric' as const,
		prompt: `Convert <b>${value} ${from}${unit}</b> into <b>${to}${unit}</b>.`,
		answer,
		unit: `${to}${unit}`,
		tolerance: 0.001,
		distractors: [answer * 10, answer / 10, value * Math.pow(10, -diff)],
		explain: `1 ${from}${unit} = 10<sup>${String(diff).replace('-', '−')}</sup> ${to}${unit}${diff > 0 ? ' (moving to a smaller prefix makes the number bigger)' : ' (moving to a bigger prefix makes the number smaller)'}. So ${value} ${from}${unit} = ${num(answer, 4)} ${to}${unit}.`
	};
}

export default defineBank('electricity', 'A3', [
	// ── generators ───────────────────────────────────────────────────────
	{ id: 'el-prefix', type: 'gen', difficulty: 1, block: 'units', generate: prefixConversion },
	{
		id: 'el-ohm-current',
		type: 'gen',
		difficulty: 1,
		block: 'ohms-law',
		generate: (r) => {
			const V = r.pick([3, 5, 6, 9, 12, 13.8, 24]);
			const R = r.pick(RESISTORS);
			const I = V / R;
			const { unit, factor } = currentUnit(I);
			const ans = sig(I * factor, 3);
			return {
				type: 'numeric',
				prompt: `A ${V} V supply is connected across a ${ohms(R)} resistor. What current flows? Answer in ${unit}.`,
				answer: ans,
				unit,
				// upside-down formula, and slips of the decimal point or prefix
				distractors: [sig(R / V, 3), sig(ans * 10, 3), sig(ans / 10, 3), sig(ans * 1000, 3)],
				explain: `I = V / R = ${V} V / ${num(R)} Ω = ${num(I)} A${unit === 'A' ? '' : ` = ${num(ans)} ${unit}`}.`
			};
		}
	},
	{
		id: 'el-ohm-voltage',
		type: 'gen',
		difficulty: 1,
		block: 'ohms-law',
		generate: (r) => {
			const R = r.pick([10, 22, 47, 100, 220, 470, 1000, 2200]);
			const I = r.pick([0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.25, 0.5]);
			const V = sig(I * R, 3);
			return {
				type: 'numeric',
				prompt: `A current of ${si(I, 'A')} flows through a ${ohms(R)} resistor. What is the voltage across it? Answer in V.`,
				answer: V,
				unit: 'V',
				distractors: [sig(R / I, 3), sig(I / R, 3), sig(V * 1000, 3)],
				explain: `V = I × R = ${I} A × ${R} Ω = ${num(V)} V. Convert milliamps to amps first!`
			};
		}
	},
	{
		id: 'el-ohm-resistance',
		type: 'gen',
		difficulty: 2,
		block: 'ohms-law',
		generate: (r) => {
			const V = r.pick([5, 9, 12, 24, 50, 100]);
			const I = r.pick([0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 2]);
			const R = V / I;
			return {
				type: 'numeric',
				prompt: `A component draws ${si(I, 'A')} when ${V} V is applied. What is its resistance? Answer in Ω.`,
				answer: sig(R, 3),
				unit: 'Ω',
				distractors: [sig(V * I, 3), sig(I / V, 3), sig(R / 1000, 3)],
				explain: `R = V / I = ${V} V / ${I} A = ${num(R)} Ω${R >= 1000 ? ` (${ohms(R)})` : ''}.${I < 1 ? ' Change milliamps to amps before dividing.' : ''}`
			};
		}
	},
	{
		id: 'el-power-vi',
		type: 'gen',
		difficulty: 1,
		block: 'power',
		generate: (r) => {
			const V = r.pick([12, 13.8, 24, 28]);
			const I = r.pick([1.5, 2, 4, 8, 10, 15, 20, 22]);
			const P = sig(V * I, 3);
			return {
				type: 'numeric',
				prompt: `A transceiver draws ${I} A from a ${V} V supply while transmitting. What power does it take from the supply? Answer in W.`,
				answer: P,
				unit: 'W',
				distractors: [sig(V / I, 3), sig(I * I * V, 3), sig(V + I, 3)],
				explain: `P = V × I = ${V} V × ${I} A = ${num(P)} W. That is input power. The RF output is lower, because no transmitter is 100 % efficient.`
			};
		}
	},
	{
		id: 'el-power-i2r',
		type: 'gen',
		difficulty: 2,
		block: 'power',
		generate: (r) => {
			const I = r.pick([0.1, 0.2, 0.5, 1, 2, 3]);
			const R = r.pick([10, 22, 47, 50, 100]);
			const P = sig(I * I * R, 3);
			return {
				type: 'numeric',
				prompt: `${I} A flows through a ${R} Ω resistor. How much power does the resistor dissipate as heat? Answer in W.`,
				answer: P,
				unit: 'W',
				distractors: [sig(I * R, 3), sig((I * I) / R, 3), sig(I * R * R, 3)],
				explain: `P = I² × R = ${I}² × ${R} = ${num(P)} W. Doubling the current quadruples the heat.`
			};
		}
	},
	{
		id: 'el-power-v2r',
		type: 'gen',
		difficulty: 2,
		block: 'power',
		generate: (r) => {
			const V = r.pick([5, 10, 12, 20, 50, 100]);
			const R = r.pick([10, 25, 50, 100, 200]);
			const P = sig((V * V) / R, 3);
			return {
				type: 'numeric',
				prompt: `${V} V is applied across a ${R} Ω load. What power is dissipated? Answer in W.`,
				answer: P,
				unit: 'W',
				distractors: [sig(V / R, 3), sig(V * R, 3), sig((V * V) / (2 * R), 3)],
				explain: `P = V² / R = ${V}² / ${R} = ${num(P)} W.`
			};
		}
	},
	{
		id: 'el-battery-hours',
		type: 'gen',
		difficulty: 1,
		block: 'energy',
		generate: (r) => {
			const Ah = r.pick([2, 7, 12, 18, 40, 100]);
			const I = r.pick([0.5, 1, 2, 4]);
			const h = sig(Ah / I, 3);
			return {
				type: 'numeric',
				prompt: `${Ah === 18 ? 'An' : 'A'} ${Ah} Ah battery powers a receiver drawing a steady ${I} A. Roughly how long will it last (ideal battery)? Answer in hours.`,
				answer: h,
				unit: 'h',
				distractors: [sig(Ah * I, 3), sig(I / Ah, 3), sig(h / 2, 3)],
				explain: `Hours ≈ capacity / current = ${Ah} Ah / ${I} A = ${num(h)} h. Real batteries deliver less, especially at high currents or in the cold.`
			};
		}
	},
	{
		id: 'el-battery-duty',
		type: 'gen',
		difficulty: 3,
		block: 'energy',
		generate: (r) => {
			const Ah = r.pick([18, 40, 60, 100]);
			const rx = r.pick([0.8, 1, 1.5]);
			const tx = r.pick([10, 15, 20]);
			const share = r.pick([0.1, 0.2, 0.25, 0.5]);
			const avg = rx * (1 - share) + tx * share;
			const h = sig(Ah / avg, 3);
			return {
				type: 'numeric',
				prompt: `Field day! Your radio draws ${rx} A on receive and ${tx} A on transmit. You transmit ${share * 100}% of the time. How long will ${Ah === 18 ? 'an' : 'a'} ${Ah} Ah battery last (ideal battery)? Answer in hours.`,
				answer: h,
				unit: 'h',
				tolerance: 0.03,
				distractors: [sig(Ah / tx, 3), sig(Ah / rx, 3), sig(Ah / (rx + tx), 3)],
				explain: `Average current = ${rx} × ${1 - share} + ${tx} × ${share} = ${sig(avg, 3)} A. Time ≈ ${Ah} Ah / ${sig(avg, 3)} A ≈ ${num(h)} h.`
			};
		}
	},
	{
		id: 'el-energy-kwh',
		type: 'gen',
		difficulty: 2,
		block: 'energy',
		generate: (r) => {
			const P = r.pick([50, 100, 150, 400, 500, 1000]);
			const t = r.pick([2, 3, 4, 5, 8, 10]);
			const kWh = sig((P * t) / 1000, 3);
			return {
				type: 'numeric',
				prompt: `A station power supply draws a steady ${P} W from the mains for ${t} hours. How much energy does it use? Answer in kWh.`,
				answer: kWh,
				unit: 'kWh',
				distractors: [sig(P * t, 3), sig(P / t / 1000, 3), sig((P * t) / 100, 3)],
				explain: `Energy = power × time = ${P} W × ${t} h = ${num(P * t)} Wh = ${num(kWh)} kWh.`
			};
		}
	},
	{
		id: 'el-cells-series',
		type: 'gen',
		difficulty: 1,
		block: 'emf',
		generate: (r) => {
			const cell = r.pick([1.2, 1.5, 2, 3.7]);
			const n = r.pick([2, 3, 4, 6, 8]);
			const V = sig(cell * n, 3);
			return {
				type: 'numeric',
				prompt: `${n} cells of ${cell} V each are connected in <b>series</b>. What is the total emf? Answer in V.`,
				answer: V,
				unit: 'V',
				distractors: [cell, sig(cell / n, 3), sig(V * 2, 3)],
				explain: `In series the cells’ emfs add: ${n} × ${cell} V = ${num(V)} V. (In parallel the voltage would stay ${cell} V, but the capacity would add.)`
			};
		}
	},
	{
		id: 'el-internal-r',
		type: 'gen',
		difficulty: 3,
		block: 'voltage',
		generate: (r) => {
			const emf = r.pick([12.6, 13.2, 12.8]);
			const rint = r.pick([0.02, 0.04, 0.1]);
			const I = r.pick([5, 10, 20]);
			const Vt = sig(emf - I * rint, 3);
			return {
				type: 'numeric',
				prompt: `A battery has an emf of ${emf} V and an internal resistance of ${rint} Ω. What is the voltage at its terminals while it delivers ${I} A? Answer in V.`,
				answer: Vt,
				unit: 'V',
				tolerance: 0.005,
				distractors: [emf, sig(emf + I * rint, 3), sig(I * rint, 3)],
				explain: `Some of the emf is “lost” inside the battery: I × r = ${I} × ${rint} = ${sig(I * rint, 3)} V. Terminal voltage = ${emf} − ${sig(I * rint, 3)} = ${num(Vt)} V.`
			};
		}
	},
	{
		id: 'el-units',
		type: 'gen',
		difficulty: 1,
		block: 'units',
		generate: (r) => {
			const [q, unit] = r.pick(QUANTITIES);
			const { choices, correct } = choicesFrom(r, unit, QUANTITIES.map((x) => x[1]));
			return {
				type: 'mc',
				prompt: `What is the SI unit of <b>${q.toLowerCase()}</b>?`,
				choices,
				correct,
				explain: `The SI unit of ${q.toLowerCase()} is the ${unit}.${PRACTICAL_UNITS[q] ?? ''}`
			};
		}
	},
	{
		id: 'el-units-match',
		type: 'gen',
		difficulty: 1,
		block: 'units',
		generate: (r) => {
			const picks = r.sample(QUANTITIES, 4);
			return {
				type: 'match',
				prompt: 'Match each quantity with its unit.',
				pairs: picks,
				explain: picks.map(([q, u]) => `${q}: ${u}`).join('; ') + '.'
			};
		}
	},

	// ── fixed questions ─────────────────────────────────────────────────
	{
		id: 'el-prefix-order',
		type: 'order',
		difficulty: 2,
		block: 'units',
		prompt: 'Order these prefixes from the <b>smallest</b> to the <b>largest</b>.',
		items: ['pico (p)', 'nano (n)', 'micro (µ)', 'milli (m)', 'kilo (k)', 'mega (M)', 'giga (G)'],
		explain: 'p = 10⁻¹², n = 10⁻⁹, µ = 10⁻⁶, m = 10⁻³, k = 10³, M = 10⁶, G = 10⁹. Each step is a factor of 1000.'
	},
	{
		id: 'el-electron-charge',
		type: 'mc',
		difficulty: 1,
		block: 'atoms',
		prompt: 'What electric charge does an electron carry?',
		choices: ['Negative', 'Positive', 'No charge', 'It depends on the material'],
		correct: 0,
		explain: 'Electrons are negative, protons positive. In metals it is the electrons that move and carry the current.'
	},
	{
		id: 'el-carriers',
		type: 'mc',
		difficulty: 1,
		block: 'atoms',
		prompt: 'Which particles move along a copper wire to make an electric current?',
		choices: ['Electrons', 'Protons', 'Whole copper atoms', 'Neutrons'],
		correct: 0,
		explain: 'In metals the charge carriers are the loosely held electrons. The protons stay locked in the centres of the atoms, and the atoms themselves stay put.'
	},
	{
		id: 'el-centi',
		type: 'numeric',
		difficulty: 1,
		block: 'units',
		prompt: 'One amateur band is called “70 cm”. How long is 70 cm in metres? Answer in m.',
		answer: 0.7,
		unit: 'm',
		tolerance: 0.001,
		distractors: [7, 0.07, 700],
		explain: 'c means centi, one hundredth (10<sup>−2</sup>), so 70 cm = 70 / 100 m = 0.7 m.'
	},
	{
		id: 'el-short-circuit',
		type: 'mc',
		difficulty: 2,
		block: 'voltage',
		prompt: 'The two terminals of a battery are accidentally joined by a thick wire. What mainly limits the current?',
		choices: [
			'The battery’s internal resistance',
			'The battery’s capacity in Ah',
			'Nothing at all: the current is infinite',
			'The emf falling to zero the moment the wire touches'
		],
		correct: 0,
		explain: 'With a short circuit there is no load, so only the internal resistance r (plus the little resistance of the wire) is left: I = E / r. That can be hundreds of amps, which is why battery leads are fused.'
	},
	{
		id: 'el-resistance-double',
		type: 'mc',
		difficulty: 2,
		block: 'ohms-law',
		prompt: 'The voltage across a resistor stays the same, but the resistor is swapped for one of <b>twice</b> the resistance. The current will:',
		choices: ['Halve', 'Double', 'Stay the same', 'Fall to a quarter'],
		correct: 0,
		explain: 'I = V / R: current is inversely proportional to resistance, so twice the resistance gives half the current.'
	},
	{
		id: 'el-conductor',
		type: 'mc',
		difficulty: 1,
		block: 'current',
		prompt: 'Which of these is a good electrical conductor?',
		choices: ['Copper', 'PVC', 'Glass', 'Dry wood'],
		correct: 0,
		explain: 'Metals such as silver, copper and aluminium have loosely bound electrons that move easily. PVC, glass and dry wood are insulators.'
	},
	{
		id: 'el-insulator',
		type: 'mc',
		difficulty: 1,
		block: 'current',
		prompt: 'Which material would you choose as an insulator for an antenna support?',
		choices: ['Ceramic', 'Aluminium', 'Copper', 'Steel'],
		correct: 0,
		explain: 'Ceramics, glass and many plastics hardly conduct, so they make good insulators. Metals are conductors.'
	},
	{
		id: 'el-semiconductor',
		type: 'mc',
		difficulty: 1,
		block: 'current',
		prompt: 'Which of these is a semiconductor material used to make diodes and transistors?',
		choices: ['Silicon', 'Copper', 'Mica', 'Rubber'],
		correct: 0,
		explain: 'Silicon (and germanium) conduct somewhere between a metal and an insulator, and adding impurities controls how. That is the basis of solid-state electronics.'
	},
	{
		id: 'el-dc-def',
		type: 'mc',
		difficulty: 1,
		block: 'current',
		prompt: 'A current that always flows in the same direction is called:',
		choices: ['Direct current (DC)', 'Alternating current (AC)', 'Radio frequency (RF)', 'Eddy current'],
		correct: 0,
		explain: 'DC flows one way, as from a battery. AC keeps reversing direction, as from the mains or an RF oscillator.'
	},
	{
		id: 'el-conventional-current',
		type: 'mc',
		difficulty: 2,
		block: 'atoms',
		prompt: 'In a wire connected to a battery, in which direction do the electrons actually move through the external circuit?',
		choices: [
			'From the negative terminal towards the positive terminal',
			'From the positive terminal towards the negative terminal',
			'They do not move; only the charge moves',
			'Back and forth at the mains frequency'
		],
		correct: 0,
		explain: '“Conventional current” is drawn from + to −. That was agreed before the electron was discovered. Electrons actually drift the other way, from − to +.'
	},
	{
		id: 'el-emf-def',
		type: 'mc',
		difficulty: 2,
		block: 'voltage',
		prompt: 'The emf of a battery is best described as:',
		choices: [
			'The voltage it produces with no load connected',
			'The current it can deliver into a short circuit',
			'The voltage across its terminals under heavy load',
			'The energy stored in it'
		],
		correct: 0,
		explain: 'The emf is the “push” of the source itself. Under load, internal resistance drops some voltage, so the terminal voltage is a little lower.'
	},
	{
		id: 'el-terminal-drop',
		type: 'mc',
		difficulty: 2,
		block: 'voltage',
		prompt: 'When your transceiver starts transmitting, the voltage at the battery terminals drops slightly. Why?',
		choices: [
			'Current through the battery’s internal resistance causes a voltage drop',
			'The battery’s emf suddenly falls to zero',
			'RF energy flows back into the battery',
			'The transmitter generates a negative voltage'
		],
		correct: 0,
		explain: 'Every real source has internal resistance r. Drawing current I loses I × r inside the source, so less is left at the terminals.'
	},
	{
		id: 'el-cells-parallel',
		type: 'mc',
		difficulty: 1,
		block: 'emf',
		prompt: 'Two identical 12 V, 7 Ah batteries are connected in <b>parallel</b>. The result is:',
		choices: ['12 V, 14 Ah', '24 V, 7 Ah', '24 V, 14 Ah', '12 V, 7 Ah'],
		correct: 0,
		explain: 'Parallel: the voltage stays the same and the capacities add. Series: the voltages add and the capacity stays the same.'
	},
	{
		id: 'el-series-current',
		type: 'mc',
		difficulty: 1,
		block: 'circuits',
		prompt: 'In a <b>series</b> circuit, which quantity is the same through every component?',
		choices: ['Current', 'Voltage', 'Power', 'Resistance'],
		correct: 0,
		explain: 'There is only one path, so the same current flows through everything. The voltages across the components add up to the supply voltage.'
	},
	{
		id: 'el-parallel-voltage',
		type: 'mc',
		difficulty: 1,
		block: 'circuits',
		prompt: 'In a <b>parallel</b> circuit, which quantity is the same across every branch?',
		choices: ['Voltage', 'Current', 'Power', 'Resistance'],
		correct: 0,
		explain: 'All branches connect to the same two points, so they share the same voltage. The branch currents add up to the total current.'
	},
	{
		id: 'el-series-lamps',
		type: 'mc',
		difficulty: 2,
		block: 'circuits',
		prompt: 'Two lamps are in series across 12 V. The voltage across the first lamp is 8 V. What is across the second?',
		choices: ['4 V', '8 V', '12 V', '20 V'],
		correct: 0,
		explain: 'In series the voltages add up to the supply: 12 − 8 = 4 V.'
	},
	{
		id: 'el-wire-length',
		type: 'mc',
		difficulty: 2,
		block: 'resistance',
		prompt: 'A copper wire is replaced with one of the same thickness but twice as long. Its resistance:',
		choices: ['Doubles', 'Halves', 'Stays the same', 'Quadruples'],
		correct: 0,
		explain: 'Resistance is proportional to length and inversely proportional to cross-sectional area. Twice the length means twice the resistance.'
	},
	{
		id: 'el-wire-area',
		type: 'mc',
		difficulty: 2,
		block: 'resistance',
		prompt: 'Why do high-current supply leads for a 100 W transceiver use thick cable?',
		choices: [
			'A larger cross-section has lower resistance, so less voltage drop and heat',
			'Thick cable has higher resistance, which limits the current safely',
			'Thick cable blocks RF from the supply',
			'Thick cable stores charge like a battery'
		],
		correct: 0,
		explain: 'Doubling the cross-sectional area halves the resistance. At 20 A even 0.1 Ω loses 2 V and 40 W, so use short, thick leads.'
	},
	{
		id: 'el-temp-copper',
		type: 'mc',
		difficulty: 2,
		block: 'resistance',
		prompt: 'As a copper conductor heats up, its resistance:',
		choices: ['Increases', 'Decreases', 'Stays exactly the same', 'Drops to zero'],
		correct: 0,
		explain: 'In metals, hotter atoms vibrate more and get in the way of the drifting electrons, so resistance rises with temperature.'
	},
	{
		id: 'el-ohms-law-statement',
		type: 'mc',
		difficulty: 1,
		block: 'ohms-law',
		prompt: 'For a resistor at constant temperature, if the voltage across it is doubled the current will:',
		choices: ['Double', 'Halve', 'Stay the same', 'Quadruple'],
		correct: 0,
		explain: 'Ohm’s law: I = V / R. With R fixed, current is proportional to voltage.'
	},
	{
		id: 'el-power-formula',
		type: 'mc',
		difficulty: 1,
		block: 'power',
		prompt: 'Which formula is <b>not</b> a correct expression for electrical power?',
		choices: ['P = V / I', 'P = V × I', 'P = I² × R', 'P = V² / R'],
		correct: 0,
		explain: 'P = V × I, and substituting Ohm’s law gives P = I²R and P = V²/R. V / I is resistance, not power.'
	},
	{
		id: 'el-resistor-rating',
		type: 'mc',
		difficulty: 2,
		block: 'power',
		prompt: 'A 0.25 W resistor in a circuit is found to be dissipating 0.5 W. What is likely to happen?',
		choices: [
			'It overheats and may burn out or change value',
			'Nothing: the rating only applies at RF',
			'It will automatically limit the power to 0.25 W',
			'Its resistance will fall to zero, protecting it'
		],
		correct: 0,
		explain: 'The power rating is how much heat the resistor can shed safely. Exceed it and it gets hot, drifts in value, smokes or fails. Choose a rating with margin.'
	},
	{
		id: 'el-kwh-unit',
		type: 'mc',
		difficulty: 1,
		block: 'energy',
		prompt: 'The kilowatt-hour (kWh) is a unit of:',
		choices: ['Energy', 'Power', 'Current', 'Charge'],
		correct: 0,
		explain: 'Power × time = energy. 1 kWh = 1000 W for one hour = 3.6 million joules.'
	},
	{
		id: 'el-ah-meaning',
		type: 'mc',
		difficulty: 1,
		block: 'energy',
		prompt: 'A battery is rated at 10 Ah. Ideally, this means it can deliver:',
		choices: ['1 A for 10 hours', '10 A for 10 hours', '10 V for 1 hour', '10 W for 1 hour'],
		correct: 0,
		explain: 'Ampere-hours = current × time. 10 Ah ≈ 1 A for 10 h, or 2 A for 5 h. At high currents real batteries give noticeably less.'
	}
]);
