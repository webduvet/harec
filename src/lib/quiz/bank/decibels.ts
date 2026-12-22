import { defineBank } from './define';
import { DBW_TABLE, dbOf, dbwOf, levelText, ratioOf, ratioText, ratioWords, recipe, wattsText } from '../../content/data/decibels';
import { levelSvg } from '../../content/data/decibels-figures';

const tidy = (v: number) => Number(v.toPrecision(6));
/** wrong answers: tidied, finite, distinct and different from the answer */
const wrong = (answer: number, list: number[]) => [...new Set(list.map(tidy))].filter((x) => Number.isFinite(x) && x !== tidy(answer));
const W = wattsText;
/** the plain number of watts, for "Answer in W" questions */
const wn = (w: number) => tidy(w);
/** "−6" with a true minus sign */
const sg = (v: number) => (v < 0 ? `−${Math.abs(v)}` : String(v));
const oneHop = (d: number) => !recipe(d).dbs.includes(' ');
/** "A" or "An" before a spoken number: an 8 W transmitter, an 11 dB gain, a 10 W radio */
const An = (s: string) => (/^(8|11(?!\d)|18(?!\d))/.test(s) ? 'An' : 'A');
/** "13 dB = 10 + 3 dB → ×10 ×2 = ×20", or "3 dB → ×2" for a single hop */
const build = (d: number) => {
	const rec = recipe(d);
	return oneHop(d) ? `${sg(d)} dB is ${ratioText(ratioOf(d))}` : `${sg(d)} dB = ${rec.dbs} dB → ${rec.times} = ${ratioText(ratioOf(d))}`;
};
/** "×20 = ×10 ×2 → 10 + 3 = 13 dB", or "×10 is 10 dB" for a single hop */
const back = (d: number) => {
	const rec = recipe(d);
	return oneHop(d) ? `${ratioText(ratioOf(d))} is ${sg(d)} dB` : `${ratioText(ratioOf(d))} = ${rec.times} → ${rec.dbs} = ${sg(d)} dB`;
};

/** how each Table 9-B entry follows from 1 W = 0 dBW or 100 W = 20 dBW */
const DBW_WHY: Record<number, string> = {
	10: '10 W is 1 W × 10: 0 + 10 = 10 dBW.',
	12: 'One to memorise: 12 dBW is about 15 W (really 15.8 W). 10 W is 10 dBW, and 15 W sits just above it.',
	14: '25 W is 100 W ÷ 4: 20 − 6 = 14 dBW.',
	17: '50 W is 100 W ÷ 2: 20 − 3 = 17 dBW.',
	20: '100 W is 1 W × 10 × 10: 0 + 10 + 10 = 20 dBW.',
	26: '400 W is 100 W × 4: 20 + 6 = 26 dBW.',
	30: '1 kW is 1 W × 10 × 10 × 10: 30 dBW.',
	32: 'One to memorise: 32 dBW is about 1.5 kW (really 1.58 kW). 1 kW is 30 dBW, and 1.5 kW sits just above it.'
};
const TABLE_DBW = DBW_TABLE.map(([d]) => d);
const neighbours = (d: number) => {
	const i = TABLE_DBW.indexOf(d);
	return [TABLE_DBW[i - 1], TABLE_DBW[i + 1]].filter((x) => x !== undefined);
};

export default defineBank('decibels', 'A3', [
	// ── ratios ───────────────────────────────────────────────────────────
	{
		id: 'db-relative',
		type: 'mc',
		difficulty: 1,
		block: 'ratios',
		prompt: 'An amplifier is sold as having “20 dB of gain”. What does the 20 dB tell you?',
		choices: [
			'How many times more power comes out than goes in',
			'How many watts the amplifier puts out',
			'How much power the amplifier draws from the mains',
			'What voltage the amplifier needs'
		],
		correct: 0,
		explain:
			'A decibel figure is a comparison: out compared with in. 20 dB means ×100, whatever goes in: 1 W in gives 100 W out, 0.1 W in gives 10 W out. On its own it says nothing in watts: not the watts that come out, and not the watts the amplifier takes from its power supply.'
	},
	{
		id: 'db-bel',
		type: 'numeric',
		difficulty: 1,
		block: 'ratios',
		prompt: 'How many decibels make one bel? Answer in dB.',
		answer: 10,
		unit: 'dB',
		distractors: [100, 1000, 0.1],
		explain: '<i>Deci-</i> means a tenth, as in a decimetre (a tenth of a metre). So 1 dB is a tenth of a bel, and 1 bel = 10 dB. ×10 in power is 1 bel, or 10 dB.'
	},
	{
		id: 'db-zero',
		type: 'mc',
		difficulty: 1,
		block: 'ratios',
		prompt: 'Exactly the same power comes out of a device as goes into it. What is its gain?',
		choices: ['0 dB', '1 dB', '10 dB', '−10 dB'],
		correct: 0,
		explain:
			'Out ÷ in = 1: nothing changed, and ×1 is 0 dB. 1 dB would be a small gain (about ×1.26), not ×1. And 0 dB does not mean “no signal”: it means “no change”.'
	},
	{
		id: 'db-negative',
		type: 'mc',
		difficulty: 1,
		block: 'ratios',
		prompt: 'A filter has a gain of −10 dB. What does it do to the power passing through it?',
		choices: ['Lets one tenth of the power through', 'Takes 10 W away from the signal', 'Makes the signal ten times stronger', 'Makes the power negative'],
		correct: 0,
		explain:
			'A negative gain is a loss: −10 dB is ×1/10, so 50 W in gives 5 W out. Decibels are not watts, so no fixed number of watts is “taken away”, and power never drops below zero: −10 dB only means a smaller share gets through.'
	},
	{
		id: 'db-why',
		type: 'mc',
		difficulty: 2,
		block: 'ratios',
		prompt: 'Why do radio amateurs give gains and losses in decibels instead of as plain ratios?',
		choices: [
			'Gains and losses along a chain can simply be added up',
			'Decibels are more precise than ratios',
			'A decibel is a fixed amount of power, like the watt',
			'Only decibels can describe a loss'
		],
		correct: 0,
		explain:
			'Decibels turn multiplying into adding: +10 dB then −3 dB is +7 dB overall, instead of ×10 × ½ = ×5. They are no more precise than ratios, they are not an amount of power (that needs a reference, as in dBW), and a ratio below 1 describes a loss just as well.'
	},

	// ── three and ten ────────────────────────────────────────────────────
	{
		id: 'db-table-ratio',
		type: 'gen',
		difficulty: 1,
		block: 'three-and-ten',
		generate: (r) => {
			const [d, choices, slip] = r.pick<[number, string[], string]>([
				[30, ['×1000', '×30', '×300', '×100'], 'Not ×30: decibels are not multipliers.'],
				[20, ['×100', '×20', '×200', '×2'], 'Not ×20: decibels are not multipliers.'],
				[10, ['×10', '×100', '×20', '×1000'], 'Ten decibels make one bel: ×10.'],
				[9, ['×8', '×9', '×6', '×4'], 'Not ×9, and not 2 + 2 + 2 = 6: the ratios multiply.'],
				[6, ['×4', '×6', '×2', '×8'], 'Not ×6, and not ×2: 6 dB is two doublings.'],
				[3, ['×2', '×3', '×1.5', '×4'], 'Not ×3: 3 dB is (almost exactly) a doubling.'],
				[-3, ['×½ (half)', '×⅓ (a third)', '×¼ (a quarter)', '×2 (double)'], 'Minus means less comes out: halve, don’t double.'],
				[-6, ['×¼ (a quarter)', '×½ (half)', '×1/6', '×4'], 'Two halvings make a quarter.'],
				[-10, ['×1/10', '×1/100', '×10', '×1/20'], 'Minus means less comes out: divide by ten.'],
				[-20, ['×1/100', '×1/20', '×1/10', '×100'], 'Two lots of ÷10 make ÷100.']
			]);
			return {
				type: 'mc',
				prompt: `Roughly what power ratio is ${d > 0 ? '+' : ''}${sg(d)} dB?`,
				choices,
				correct: 0,
				explain: `${build(d)}. ${slip} The two facts to know: +3 dB ≈ ×2 and +10 dB = ×10.`
			};
		}
	},
	{
		id: 'db-ratio-to-db',
		type: 'gen',
		difficulty: 2,
		block: 'three-and-ten',
		generate: (r) => {
			const N = r.pick([2, 4, 8, 10, 100, 1000, 0.5, 0.25, 0.1, 0.01]);
			const d = dbOf(N)!;
			return {
				type: 'numeric',
				prompt:
					N >= 1
						? `The power coming out of a stage is ${N} times the power going in. What is its gain? Answer in dB.`
						: `The power coming out of a stage is ${ratioWords(N)} of the power going in. What is its gain? Answer in dB.`,
				answer: d,
				unit: 'dB',
				distractors: wrong(d, [2 * d, -d, d / 10, N]),
				explain: `${back(d)}.${d < 0 ? ' Less power out means a negative gain: a loss.' : ''} Doubling the dB is only for voltage ratios, and ${sg(d / 10)} would be the answer in bels.`
			};
		}
	},
	{
		id: 'db-build-derived',
		type: 'gen',
		difficulty: 2,
		block: 'three-and-ten',
		generate: (r) => {
			const [d, wrongs, note] = r.pick<[number, number[], string]>([
				[7, [7, 20, 8], 'Not ×7, and not ×20: the 3 dB is taken away, so halve.'],
				[13, [13, 12, 30], 'Adding the ratios (10 + 2 = 12) is the classic slip: they multiply.'],
				[16, [16, 14, 60], 'Not 10 + 4 = 14: the ratios multiply.'],
				[17, [17, 200, 98], 'Not 100 − 2 = 98: taking away 3 dB halves the power.'],
				[23, [23, 102, 300], 'Not 100 + 2 = 102: the ratios multiply.'],
				[26, [26, 104, 600], 'Not 100 + 4 = 104: the ratios multiply.'],
				[4, [4, 6, 40], 'Not 10 − 4 = 6: taking away 6 dB divides by 4.'],
				[14, [14, 96, 400], 'Not 100 − 4 = 96: taking away 6 dB divides by 4.'],
				[19, [19, 18, 90], 'Not 10 + 8 = 18: the ratios multiply.']
			]);
			const ans = ratioOf(d);
			const rec = recipe(d);
			return {
				type: 'numeric',
				prompt: `Using +3 dB ≈ ×2 and +10 dB = ×10, how many times more power is a gain of ${d} dB?`,
				answer: ans,
				unit: '',
				distractors: wrong(ans, wrongs),
				explain: `${d} dB = ${rec.dbs} → ${rec.times} = ×${ans}. ${note}`
			};
		}
	},
	{
		id: 'db-add-gains',
		type: 'mc',
		difficulty: 1,
		block: 'three-and-ten',
		prompt: 'Two amplifiers, each with 10 dB of gain, are connected one after the other. What is the total gain?',
		choices: ['20 dB, which is ×100', '20 dB, which is ×20', '100 dB, which is ×100', '10 dB, the same as one of them'],
		correct: 0,
		explain:
			'Decibels add: 10 + 10 = 20 dB. The ratios multiply: ×10 × 10 = ×100. ×20 comes from adding the ratios, and 100 dB from multiplying the decibels.'
	},
	{
		id: 'db-order-mixed',
		type: 'order',
		difficulty: 2,
		block: 'three-and-ten',
		prompt: 'Put these changes in power in order, from the biggest increase to the biggest decrease.',
		items: ['×100', '+10 dB', '×4', '+3 dB', '0 dB', '−6 dB'],
		explain:
			'Turn them all into decibels: ×100 = 20 dB and ×4 = 6 dB. So 20 > 10 > 6 > 3 > 0 > −6 dB. 0 dB is no change at all, and −6 dB is a quarter of the power.'
	},
	{
		id: 'db-match-table',
		type: 'match',
		difficulty: 1,
		block: 'three-and-ten',
		prompt: 'Match each change in decibels to its power ratio.',
		pairs: [
			['+3 dB', '×2'],
			['+6 dB', '×4'],
			['+10 dB', '×10'],
			['+20 dB', '×100'],
			['−3 dB', '×½'],
			['−10 dB', '×1/10']
		],
		explain: 'Two facts build them all: +3 dB ≈ ×2 and +10 dB = ×10. Two lots of +3 dB make ×4, two lots of +10 dB make ×100, and negative decibels divide instead.'
	},

	// ── power gains and losses ───────────────────────────────────────────
	{
		id: 'db-pout-pin',
		type: 'gen',
		difficulty: 2,
		block: 'power-gain',
		section: 'A4',
		generate: (r) => {
			const [pin, pout, d] = r.pick<[number, number, number]>([
				[5, 50, 10],
				[2, 8, 6],
				[10, 80, 9],
				[5, 100, 13],
				[4, 100, 14],
				[10, 500, 17],
				[2, 400, 23],
				[1, 1000, 30],
				[25, 100, 6],
				[4, 400, 20],
				[3, 30, 10],
				[0.5, 50, 20],
				[5, 25, 7]
			]);
			const ratio = pout / pin;
			return {
				type: 'numeric',
				prompt: `An amplifier is fed ${W(pin)} and delivers ${W(pout)}. What is its gain? Answer in dB.`,
				answer: d,
				unit: 'dB',
				distractors: wrong(d, [2 * d, -d, ratio, pout - pin]),
				explain: `Ratio = out ÷ in = ${W(pout)} ÷ ${W(pin)} = ×${tidy(ratio)}, and ${back(d)}. Dividing in by out would give −${d} dB, a loss, but the power went up. And doubling the dB is only for voltages.`
			};
		}
	},
	{
		id: 'db-gain-out',
		type: 'gen',
		difficulty: 2,
		block: 'power-gain',
		section: 'A4',
		generate: (r) => {
			const [pin, d] = r.pick<[number, number]>([
				[5, 10],
				[10, 3],
				[2, 20],
				[25, 6],
				[1, 30],
				[50, 3],
				[10, 9],
				[4, 10]
			]);
			const ratio = ratioOf(d);
			const ans = pin * ratio;
			return {
				type: 'numeric',
				prompt: `${W(pin)} goes into an amplifier with ${d} dB of gain. How much power comes out? Answer in W.`,
				answer: wn(ans),
				unit: 'W',
				distractors: wrong(ans, [pin + d, pin * d, pin / ratio, pin * ratioOf(2 * d)]),
				explain: `${build(d)}. ${W(pin)} × ${ratio} = ${W(ans)}. ${
					d === 10
						? 'Adding 10 to the watts treats decibels as if they were watts: they are not.'
						: `Adding ${d} to the watts, or multiplying by ${d}, treats decibels as if they were watts or ratios: they are neither.`
				}`
			};
		}
	},
	{
		id: 'db-loss-out',
		type: 'gen',
		difficulty: 2,
		block: 'power-gain',
		section: 'A4',
		generate: (r) => {
			const [pin, loss] = r.pick<[number, number]>([
				[100, 3],
				[100, 6],
				[400, 10],
				[50, 3],
				[20, 6],
				[10, 10],
				[200, 3],
				[80, 9],
				[100, 20]
			]);
			const what = r.pick(['a long cable', 'an attenuator', 'a filter']);
			const ratio = ratioOf(loss);
			const ans = pin / ratio;
			return {
				type: 'numeric',
				prompt: `${W(pin)} goes into ${what} with a loss of ${loss} dB. How much power comes out? Answer in W.`,
				answer: wn(ans),
				unit: 'W',
				distractors: wrong(ans, [pin - loss, pin * ratio, pin / loss, pin / ratioOf(2 * loss)]),
				explain: `A ${loss} dB loss means a gain of −${loss} dB. ${build(-loss)}, so divide by ${ratio}: ${W(pin)} ÷ ${ratio} = ${W(ans)}. Taking ${loss} away from the watts mixes up decibels and watts, and multiplying would be a gain.`
			};
		}
	},
	{
		id: 'db-input',
		type: 'gen',
		difficulty: 2,
		block: 'power-gain',
		section: 'A4',
		generate: (r) => {
			const [pout, d] = r.pick<[number, number]>([
				[100, 10],
				[400, 13],
				[50, 10],
				[200, 20],
				[400, 16],
				[100, 6],
				[50, 3],
				[1000, 30]
			]);
			const ratio = ratioOf(d);
			const ans = pout / ratio;
			return {
				type: 'numeric',
				prompt: `An amplifier with ${d} dB of gain delivers ${W(pout)}. How much drive power is going into it? Answer in W.`,
				answer: wn(ans),
				unit: 'W',
				distractors: wrong(ans, [pout * ratio, pout - d, pout / d, pout / ratioOf(2 * d)]),
				explain: `${build(d)}. The amplifier multiplies by ${ratio}, so the input is the output divided by ${ratio}: ${W(pout)} ÷ ${ratio} = ${W(ans)}. Multiplying would make the input bigger than the output.`
			};
		}
	},
	{
		id: 'db-loss-sign',
		type: 'mc',
		difficulty: 1,
		block: 'power-gain',
		section: 'A4',
		prompt: 'A cable has a loss of 6 dB. Written as a gain, what is that, and how much of the power reaches the far end?',
		choices: ['−6 dB: a quarter of the power', '+6 dB: four times the power', '−6 dB: all but 6 W of the power', '−6 dB: half of the power'],
		correct: 0,
		explain:
			'A loss of 6 dB is a gain of −6 dB: ÷2 ÷2, a quarter. 100 W in gives 25 W out. Decibels are never a number of watts, and 6 dB is ×4 (or ÷4), not ×2.'
	},
	{
		id: 'db-negative-power',
		type: 'mc',
		difficulty: 1,
		block: 'power-gain',
		section: 'A4',
		prompt: 'Can a gain in decibels be negative?',
		choices: [
			'Yes: a negative gain is a loss, and the power that comes out is still positive',
			'No: decibels can never be negative',
			'Yes: and then the power that comes out is a negative number of watts',
			'Only for voltages, never for power'
		],
		correct: 0,
		explain:
			'Out ÷ in smaller than 1 gives negative decibels: ×½ is −3 dB, ×1/10 is −10 dB. That is a loss, like a long cable. The power itself is still positive (half of 100 W is 50 W), never “minus” watts.'
	},

	// ── voltage and current ratios ───────────────────────────────────────
	{
		id: 'db-voltage-double',
		type: 'mc',
		difficulty: 1,
		block: 'voltage-ratios',
		section: 'A4',
		prompt: 'The voltage across a 50 Ω load doubles. What happens to the power in the load?',
		choices: ['It rises by 6 dB: four times the power', 'It rises by 3 dB: twice the power', 'It rises by 6 dB: twice the power', 'It rises by 12 dB: sixteen times the power'],
		correct: 0,
		explain:
			'P = V² ÷ R: twice the voltage gives 2 × 2 = 4 times the power, which is +6 dB. From the voltage side: ×2 is 3 dB, doubled for a voltage ratio: 6 dB. In power, 6 dB is always ×4, never ×2.'
	},
	{
		id: 'db-voltage-gain',
		type: 'gen',
		difficulty: 2,
		block: 'voltage-ratios',
		section: 'A4',
		generate: (r) => {
			const [vin, vout, d] = r.pick<[number, number, number]>([
				[1, 10, 20],
				[0.5, 5, 20],
				[2, 4, 6],
				[1, 2, 6],
				[0.1, 10, 40],
				[5, 50, 20],
				[1, 100, 40],
				[4, 2, -6],
				[10, 1, -20],
				[0.2, 0.8, 12],
				[2, 0.5, -12]
			]);
			const vr = vout / vin;
			const half = d / 2;
			return {
				type: 'numeric',
				prompt: `A stage has 50 Ω at both its input and its output, with ${vin} V across the input and ${vout} V across the output. What is its power gain? Answer in dB.`,
				answer: d,
				unit: 'dB',
				distractors: wrong(d, [half, 2 * d, -d, vr]),
				explain: `Voltage ratio = ${vout} ÷ ${vin} = ${ratioText(vr)}. Looked up like a power ratio that is ${sg(half)} dB, and voltage counts double: ${sg(half)} × 2 = ${sg(d)} dB. Check: the power ratio is ${ratioText(vr * vr)}, which is ${sg(d)} dB too.`
			};
		}
	},
	{
		id: 'db-current-gain',
		type: 'gen',
		difficulty: 2,
		block: 'voltage-ratios',
		section: 'A4',
		generate: (r) => {
			const [i1, i2, d] = r.pick<[number, number, number]>([
				[0.1, 1, 20],
				[0.5, 1, 6],
				[2, 1, -6],
				[1, 4, 12],
				[0.2, 2, 20]
			]);
			const ir = i2 / i1;
			return {
				type: 'numeric',
				prompt: `The current through a 50 Ω dummy load changes from ${i1} A to ${i2} A. What is the change in the load’s power, written as a gain (a fall is negative)? Answer in dB.`,
				answer: d,
				unit: 'dB',
				distractors: wrong(d, [d / 2, 2 * d, -d]),
				explain: `P = I² × R, so a current ratio works like a voltage ratio. ${i2} ÷ ${i1} = ${ratioText(ir)} → ${sg(d / 2)} dB, doubled: ${sg(d)} dB. (The power changes ${ratioText(ir * ir)}.)`
			};
		}
	},
	{
		id: 'db-volts-other-r',
		type: 'gen',
		difficulty: 3,
		block: 'voltage-ratios',
		section: 'A4',
		generate: (r) => {
			// [V in, R in, V out, R out]: the two resistances differ, so the doubling rule fails
			const [vin, rin, vout, rout] = r.pick<[number, number, number, number]>([
				[1, 100, 10, 25],
				[2, 200, 10, 50],
				[1, 50, 10, 200],
				[5, 500, 10, 20],
				[2, 400, 20, 40]
			]);
			const pin = (vin * vin) / rin;
			const pout = (vout * vout) / rout;
			const ratio = tidy(pout / pin);
			const d = dbOf(ratio)!;
			const vr = vout / vin;
			const vRule = 2 * dbOf(vr)!;
			return {
				type: 'numeric',
				prompt: `An amplifier has ${vin} V across its ${rin} Ω input and puts ${vout} V across a ${rout} Ω load. What is its power gain? Answer in dB.`,
				answer: d,
				unit: 'dB',
				distractors: wrong(d, [vRule, vRule / 2, 2 * d]),
				explain: `The two resistances differ, so the voltage shortcut doesn’t work: find both powers with P = V² ÷ R. In: ${vin} × ${vin} ÷ ${rin} = ${W(pin)}. Out: ${vout} × ${vout} ÷ ${rout} = ${W(pout)}. Ratio: ${W(pout)} ÷ ${W(pin)} = ${ratioText(ratio)}, and ${back(d)}. The voltage rule (${ratioText(vr)} → ${vRule} dB) only works when both voltages sit across the same resistance.`
			};
		}
	},
	{
		id: 'db-half-power-v',
		type: 'mc',
		difficulty: 3,
		block: 'voltage-ratios',
		section: 'A4',
		prompt: 'The power in a resistor falls by 3 dB, to half. What happened to the voltage across it?',
		choices: ['It fell to about 0.707 of what it was', 'It fell to half', 'It fell to a quarter', 'It fell to about 0.637 of what it was'],
		correct: 0,
		explain:
			'Half the power needs V × V to halve, and 0.707 × 0.707 = 0.5, so the voltage falls to 0.707 of what it was. That is still a change of −3 dB: across the same resistance, the voltage and the power always agree on the number of decibels. Half the voltage would be a quarter of the power (−6 dB). 0.637 is the half-cycle average of a sine wave, something else entirely.'
	},

	// ── dBW and dBm ──────────────────────────────────────────────────────
	{
		id: 'db-zero-dbw',
		type: 'mc',
		difficulty: 1,
		block: 'dbw',
		prompt: 'What power is 0 dBW?',
		choices: ['1 W', '0 W', '1 mW', '10 W'],
		correct: 0,
		explain: 'dBW is measured from a starting point of 1 W. Zero decibels from the start means you haven’t moved: you are still at 1 W, not at zero watts. 1 mW is the starting point of dBm, the milliwatt version, so 1 mW is 0 dBm.'
	},
	{
		id: 'db-dbw-table',
		type: 'gen',
		difficulty: 1,
		block: 'dbw',
		generate: (r) => {
			const [d, w] = r.pick(DBW_TABLE);
			const loose = d === 12 || d === 32;
			if (r.chance(0.5)) {
				const near = neighbours(d).map((x) => DBW_TABLE.find(([dd]) => dd === x)![1]);
				return {
					type: 'numeric',
					prompt: `What power is ${d} dBW? Answer in W.`,
					answer: w,
					unit: 'W',
					tolerance: loose ? 0.07 : 0.03,
					distractors: wrong(w, [d, ...near, w * 10]),
					explain: `${d} dBW = ${W(w)}. ${DBW_WHY[d]} ${
						d === w
							? 'Here the two numbers happen to match, but only because 10 dB is exactly ×10. That is a coincidence: 17 dBW is 50 W, not 17 W.'
							: `${d} dBW is not ${d} W: the number counts decibels above 1 W.`
					}`
				};
			}
			return {
				type: 'numeric',
				prompt: `What is ${W(w)} in dBW? Answer in dBW.`,
				answer: d,
				unit: 'dBW',
				distractors: wrong(d, [d + 30, ...neighbours(d), d - 3, w <= 100 ? w : d + 10]),
				explain: `${W(w)} = ${d} dBW. ${DBW_WHY[d]} (${d + 30} would be the answer in dBm.)`
			};
		}
	},
	{
		id: 'db-dbw-derive',
		type: 'gen',
		difficulty: 2,
		block: 'dbw',
		generate: (r) => {
			const [d, wrongs] = r.pick<[number, number[]]>([
				[-10, [-10, 10, 0.01]],
				[-3, [-3, 2, 0.05]],
				[3, [3, 0.5, 20]],
				[7, [7, 20, 50]],
				[13, [13, 5, 200]],
				[16, [16, 60, 400]],
				[23, [23, 50, 2000]]
			]);
			const ans = ratioOf(d);
			const rec = recipe(d);
			return {
				type: 'numeric',
				prompt: `Using +3 dB ≈ ×2 and +10 dB = ×10, what power is ${sg(d)} dBW? Answer in W.`,
				answer: ans,
				unit: 'W',
				distractors: wrong(ans, wrongs),
				explain: `${sg(d)} dBW is ${rec.dbs} dB from 1 W: 1 W ${rec.times} = ${W(ans)}.${d < 0 ? ' Negative dBW is still a real, positive power, just less than 1 W.' : ''}`
			};
		}
	},
	{
		id: 'db-dbm',
		type: 'gen',
		difficulty: 2,
		block: 'dbw',
		generate: (r) => {
			if (r.chance(0.6)) {
				const d = r.pick([0, 10, 20, 23, 27, 30, 37, 40]);
				const mw = ratioOf(d);
				const inW = d >= 30;
				const ans = inW ? mw / 1000 : mw;
				const unit = inW ? 'W' : 'mW';
				const k = inW ? 1 / 1000 : 1;
				const list = inW ? [mw, d, ratioOf(d + 3) * k, ratioOf(d - 3) * k] : [d, ratioOf(d + 3), ratioOf(d - 3), ans * 10];
				const rec = recipe(d);
				const shown = `${tidy(ans)} ${unit}`;
				return {
					type: 'numeric',
					prompt: `A WSPR beacon is set to ${d} dBm. What power is that? Answer in ${unit}.`,
					answer: tidy(ans),
					unit,
					distractors: wrong(ans, list),
					explain: `dBm counts decibels from 1 mW. ${d ? `${d} dBm is ${rec.dbs} dB above it: 1 mW ${rec.times}` : '0 dBm is 0 dB above it: 1 mW × 1'} = ${shown}.${inW ? ` Read as dBW it would be ${W(mw)}: a thousand times too much.` : d === 0 ? ' Zero dBm is not zero power.' : ''}`
				};
			}
			const d = r.pick([0, 10, 17, 20, 26]);
			const w = DBW_TABLE.find(([dd]) => dd === d)?.[1] ?? ratioOf(d);
			return {
				type: 'numeric',
				prompt: `A transmitter delivers ${d} dBW (${W(w)}). What is that in dBm? Answer in dBm.`,
				answer: d + 30,
				unit: 'dBm',
				tolerance: 0.5 / (d + 30), // ±0.5 dB: the default 2 % would pass 57 for 56
				distractors: wrong(d + 30, [d - 30, d, d + 10]),
				explain: `1 W is 1000 mW, which is 30 dB above 1 mW. So dBm = dBW + 30: ${d} + 30 = ${d + 30} dBm. Same power, bigger number, because the starting point is a thousand times smaller.`
			};
		}
	},
	{
		id: 'db-dbw-vs-dbm',
		type: 'mc',
		difficulty: 2,
		block: 'dbw',
		prompt: 'How does 20 dBW compare with 20 dBm?',
		choices: ['20 dBW is 1000 times more power', 'They are the same power', '20 dBm is 1000 times more power', '20 dBW is 30 times more power'],
		correct: 0,
		explain:
			'Same 20 dB, different starting points: 20 dBW = 100 W, but 20 dBm = 100 mW. 1 W is 1000 mW, so the dBW figure is always 30 dB (×1000) more power. 30 dB is ×1000, not ×30.'
	},
	{
		id: 'db-irish-limit',
		type: 'gen',
		difficulty: 1,
		block: 'dbw',
		tags: ['ireland'],
		generate: (r) => {
			const [where, w] = r.pick<[string, number]>([
				['the 2 m band (144–146 MHz)', 400],
				['the 20 m band (14.000–14.350 MHz)', 400],
				['the 6 m band (50–52 MHz)', 100],
				['the 4 m band (69.9–70.5 MHz)', 50],
				['160 m above 1.850 MHz', 10],
				['mobile (/M) operation on most bands', 50],
				['mobile (/M) operation on 4 m', 25],
				['maritime mobile (/MM) operation', 10]
			]);
			const d = dbwOf(w)!;
			return {
				type: 'numeric',
				prompt: `In Ireland the power limit for ${where} is ${W(w)}. The licence conditions also give it in dBW. What is it in dBW? Answer in dBW.`,
				answer: d,
				unit: 'dBW',
				distractors: wrong(d, [...neighbours(d), w <= 100 ? w : d + 30, d + 30, d - 3]),
				explain: `${W(w)} = ${d} dBW. ${DBW_WHY[d]}`
			};
		}
	},

	// ── adding up a chain ────────────────────────────────────────────────
	{
		id: 'db-chain-db',
		type: 'gen',
		difficulty: 2,
		block: 'chain',
		generate: (r) => {
			const GAINS = [
				['an amplifier with 10 dB of gain', 10],
				['an amplifier with 13 dB of gain', 13],
				['an amplifier with 6 dB of gain', 6]
			] as const;
			const LOSSES = [
				['a cable that loses 3 dB', -3],
				['a cable that loses 6 dB', -6],
				['a switch box that loses 1 dB', -1],
				['a filter that loses 2 dB', -2]
			] as const;
			const parts = [r.pick(GAINS), ...r.sample(LOSSES, r.int(2, 3))];
			const order = [parts[0], ...r.shuffle(parts.slice(1))];
			const total = order.reduce((s, p) => s + p[1], 0);
			const sumAbs = order.reduce((s, p) => s + Math.abs(p[1]), 0);
			const gains = order.filter((p) => p[1] > 0).reduce((s, p) => s + p[1], 0);
			// a sign slip on the last loss: counted as a gain instead of a loss
			const slip = total - 2 * order[order.length - 1][1];
			return {
				type: 'numeric',
				prompt: `A signal passes through ${order.map((p) => p[0]).join(', then ')}. What is the total gain? Answer in dB.`,
				answer: total,
				unit: 'dB',
				distractors: wrong(total, [slip, sumAbs, gains, -total, total - order[0][1]]),
				explain: `Add the gains and subtract the losses: ${order.map((p, i) => (i ? (p[1] < 0 ? `− ${-p[1]}` : `+ ${p[1]}`) : `${p[1]}`)).join(' ')} = ${sg(total)} dB.${total < 0 ? ' Negative: the losses win, so less comes out than goes in.' : ''}`
			};
		}
	},
	{
		id: 'db-chain-watts',
		type: 'gen',
		difficulty: 3,
		block: 'chain',
		generate: (r) => {
			const [p, g, l] = r.pick<[number, number, number]>([
				[10, 16, 3],
				[2, 20, 6],
				[1, 23, 3],
				[10, 13, 6],
				[4, 20, 3],
				[25, 10, 3],
				[20, 13, 10],
				[8, 10, 9]
			]);
			const mid = p * ratioOf(g);
			const ans = mid / ratioOf(l);
			const pd = dbwOf(p)!;
			return {
				type: 'numeric',
				prompt: `${An(W(p))} ${W(p)} transmitter drives an amplifier with ${g} dB of gain. The amplifier feeds a cable that loses ${l} dB. How much power reaches the far end of the cable? Answer in W.`,
				answer: wn(ans),
				unit: 'W',
				distractors: wrong(ans, [p + g - l, mid, p * ratioOf(g + l), p * (g - l)]),
				explain: `Step by step: ${W(p)} × ${ratioOf(g)} (${g} dB) = ${W(mid)}, then ÷ ${ratioOf(l)} for the ${l} dB loss = ${W(ans)}. In dBW: ${pd} + ${g} − ${l} = ${pd + g - l} dBW = ${W(ans)}. Never add decibels to watts: ${p} W + ${g} dB − ${l} dB is not ${p + g - l} W.`
			};
		}
	},
	{
		id: 'db-chain-method',
		type: 'mc',
		difficulty: 2,
		block: 'chain',
		prompt: 'A 10 W radio feeds a 10 dB amplifier, followed by a cable that loses 3 dB. Which working is right?',
		choices: ['10 dBW + 10 dB − 3 dB = 17 dBW = 50 W', '10 W + 10 dB − 3 dB = 17 W', '10 W × 10 × 3 = 300 W', '10 dBW × 10 dB ÷ 3 dB ≈ 33 dBW'],
		correct: 0,
		explain:
			'Turn the watts into dBW first (10 W = 10 dBW), then add and subtract decibels: 17 dBW = 50 W. Check with ratios: 10 W × 10 ÷ 2 = 50 W. Adding dB to watts, using 3 dB as ×3, or multiplying decibels all go wrong.'
	},
	{
		id: 'db-chain-rank',
		type: 'order',
		difficulty: 3,
		block: 'chain',
		prompt: 'Rank these stations by the power that reaches the antenna, highest first.',
		items: ['400 W into a cable that loses 6 dB', '5 W into an amplifier with 10 dB of gain', '50 W into a cable that loses 3 dB', '1 W into an amplifier with 13 dB of gain'],
		explain: '400 W ÷ 4 = 100 W. 5 W × 10 = 50 W. 50 W ÷ 2 = 25 W. 1 W × 20 = 20 W. The big transmitter still wins, even after losing three quarters of its power in the cable.'
	},
	{
		id: 'db-level-figure',
		type: 'gen',
		difficulty: 2,
		block: 'chain',
		generate: (r) => {
			const v = r.pick([
				{
					start: 10,
					radio: '10 W',
					stages: [
						{ name: 'Amplifier', change: 10 },
						{ name: 'Cable', change: -3 }
					],
					choices: ['50 W', '17 W', '100 W', '200 W'],
					why: '10 dBW + 10 dB − 3 dB = 17 dBW = 50 W. 17 W reads the dBW number as watts, 100 W forgets the cable, and 200 W adds the loss instead of taking it away.'
				},
				{
					start: 7,
					radio: '5 W',
					stages: [
						{ name: 'Amplifier', change: 16 },
						{ name: 'Cable', change: -3 }
					],
					choices: ['100 W', '20 W', '200 W', '400 W'],
					why: '7 dBW + 16 dB − 3 dB = 20 dBW = 100 W. 20 W reads the dBW number as watts, 200 W forgets the cable, and 400 W adds the loss instead of taking it away.'
				},
				{
					start: 20,
					radio: '100 W',
					stages: [
						{ name: 'Cable', change: -1 },
						{ name: 'Attenuator', change: -10 }
					],
					choices: ['8 W', '9 W', '10 W', '80 W'],
					why: '20 dBW − 1 dB − 10 dB = 9 dBW. 9 dB = 3 + 3 + 3 → ×8, so 9 dBW = 8 W. 9 W reads the dBW number as watts, 10 W forgets the cable, and 80 W forgets the attenuator.'
				}
			]);
			return {
				type: 'mc',
				prompt: `The level diagram shows the power in dBW after each part of a station, starting from a ${v.radio} radio. What power comes out at the end?`,
				choices: v.choices,
				correct: 0,
				explain: v.why,
				figure: levelSvg(v.start, 'Radio', v.stages, {
					label: `Level diagram: radio at ${levelText(v.start)}, then ${v.stages.map((s) => `${s.name.toLowerCase()} ${sg(s.change)} dB`).join(', then ')}; the final level is hidden.`,
					hideLast: true,
					maxWidth: 420
				})
			};
		}
	},
	{
		id: 'db-cable-length',
		type: 'gen',
		difficulty: 3,
		block: 'chain',
		section: 'A6',
		generate: (r) => {
			const [rate, len, loss] = r.pick<[number, number, number]>([
				[6, 50, 3],
				[10, 30, 3],
				[3, 200, 6],
				[2, 150, 3],
				[5, 200, 10],
				[20, 50, 10],
				[12, 50, 6],
				[4, 75, 3]
			]);
			const p = r.pick([10, 50, 100]);
			const ans = p / ratioOf(loss);
			return {
				type: 'numeric',
				prompt: `A coax cable is rated at a loss of ${rate} dB per 100 m. You feed ${W(p)} into ${len} m of it. How much power reaches the far end? Answer in W.`,
				answer: wn(ans),
				unit: 'W',
				distractors: wrong(ans, [p / ratioOf(rate), p - loss, p * ratioOf(loss), p / ratioOf(2 * loss)]),
				explain: `The loss grows in step with the length: ${rate} dB × ${len}/100 = ${loss} dB. ${build(loss)}, so ${W(p)} ÷ ${ratioOf(loss)} = ${W(ans)}. Using the rated ${rate} dB as it stands would be right only for exactly 100 m.`
			};
		}
	},

	// ── effective power: EIRP ────────────────────────────────────────────
	{
		id: 'db-eirp-meaning',
		type: 'mc',
		difficulty: 1,
		block: 'effective-power',
		section: 'A6',
		prompt: 'What is EIRP?',
		choices: [
			'The transmitter’s power, minus cable losses, plus the antenna gain in dBi',
			'The power the transmitter takes from its power supply',
			'The power reflected back from the antenna to the transmitter',
			'The transmitter’s output power, measured before the cable'
		],
		correct: 0,
		explain:
			'Effective isotropic radiated power: start with the transmitter’s output, take away the losses on the way, add the antenna gain. It is the power an isotropic antenna would need to match your signal in your best direction.'
	},
	{
		id: 'db-isotropic',
		type: 'mc',
		difficulty: 1,
		block: 'effective-power',
		section: 'A6',
		prompt: 'An antenna gain given in dBi compares the antenna with…',
		choices: ['an imaginary antenna that radiates equally in every direction', 'a half-wave dipole', 'a power of 1 W', 'a perfect cable with no loss'],
		correct: 0,
		explain:
			'The “i” stands for isotropic: an imaginary antenna that sends the same power in every direction. Gain against a half-wave dipole is written dBd, and the unit tied to 1 W is dBW.'
	},
	{
		id: 'db-gain-focus',
		type: 'mc',
		difficulty: 2,
		block: 'effective-power',
		section: 'A6',
		prompt: 'An antenna has a gain of 6 dBi. What does that mean?',
		choices: [
			'It squeezes the power into one direction: ×4 there, compared with isotropic',
			'It adds extra power, taken from its own supply',
			'It radiates 6 W more than the cable delivers to it',
			'It makes the signal ×4 stronger in every direction'
		],
		correct: 0,
		explain:
			'An antenna cannot make power. Gain means it sends more of the same power one way and less in others, like the reflector of a torch. +6 dB = ×4, but only in the best direction. Decibels are not watts, either.'
	},
	{
		id: 'db-eirp-calc',
		type: 'gen',
		difficulty: 3,
		block: 'effective-power',
		section: 'A6',
		generate: (r) => {
			const [p, l, g] = r.pick<[number, number, number]>([
				[25, 2, 8],
				[50, 3, 12],
				[100, 3, 9],
				[50, 1, 4],
				[10, 2, 12],
				[100, 1, 11],
				[25, 1, 4],
				[100, 2, 8]
			]);
			const pd = dbwOf(p)!;
			const e = pd - l + g;
			const ew = ratioOf(e);
			const stem = `${An(W(p))} ${W(p)} transmitter feeds an antenna with ${g} dBi of gain through a cable that loses ${l} dB.`;
			const work = `${W(p)} = ${pd} dBW. EIRP = ${pd} − ${l} + ${g} = ${e} dBW = ${W(ew)}.`;
			if (r.chance(1 / 3)) {
				return {
					type: 'numeric',
					prompt: `${stem} What is the EIRP? Answer in dBW.`,
					answer: e,
					unit: 'dBW',
					distractors: wrong(e, [pd + g, pd + g + l, p - l + g]),
					explain: `${work} Forgetting the cable gives ${pd + g} dBW, adding its loss gives ${pd + g + l} dBW.`
				};
			}
			return {
				type: 'numeric',
				prompt: `${stem} What is the EIRP? Answer in W.`,
				answer: wn(ew),
				unit: 'W',
				distractors: wrong(ew, [p * ratioOf(g), p * ratioOf(g + l), e, p + g - l]),
				explain: `${work} The antenna doesn’t add watts: it concentrates the power into its best direction. ${e} W would be the dBW number read as watts.`
			};
		}
	},
	{
		id: 'db-eirp-limit',
		type: 'gen',
		difficulty: 3,
		block: 'effective-power',
		section: 'A6',
		tags: ['ireland'],
		generate: (r) => {
			const [l, g] = r.pick<[number, number]>([
				[1, 3],
				[2, 4],
				[1, 6],
				[3, 5],
				[1, 9],
				[2, 8],
				[3, 9]
			]);
			const tx = 12 - g + l;
			const ans = ratioOf(tx);
			const stem = `On the main Irish 60 m range (5.3515–5.3665 MHz) the limit is 15 W EIRP (12 dBW). Your cable loses ${l} dB and your antenna has ${g} dBi of gain. What is the most power your transmitter may deliver?`;
			const work = `Work backwards from the limit: transmitter power = EIRP − antenna gain + cable loss = 12 − ${g} + ${l} = ${sg(tx)} dBW`;
			if (r.chance(0.5)) {
				return {
					type: 'numeric',
					prompt: `${stem} Answer in dBW.`,
					answer: tx,
					unit: 'dBW',
					distractors: wrong(tx, [12 + g - l, 12 - g - l, 12, 12 - g]),
					explain: `${work}, which is ${W(ans)}. Working forwards instead of backwards (12 + ${g} − ${l} = ${12 + g - l} dBW) would let you run far too much, and forgetting the cable (${12 - g} dBW) wastes the power it eats.`
				};
			}
			// 15 W is the table's rounding of 12 dBW (really 15.8 W), so working in watts lands a few per cent lower: accept both
			const inWatts = Number((15 / ratioOf(g - l)).toPrecision(2));
			return {
				type: 'numeric',
				prompt: `${stem} Answer in W.`,
				answer: wn(ans),
				unit: 'W',
				tolerance: 0.08,
				distractors: wrong(ans, [15, 12, ratioOf(12 + g - l)]),
				explain: `${work} = ${W(ans)}. Starting from 15 W and working in watts gives about ${inWatts} W instead: the same answer give or take the rounding, because 12 dBW is really 15.8 W. 15 W ignores the antenna and cable, and 12 W reads the dBW number as watts.`
			};
		}
	},
	{
		id: 'db-dbd-dbi',
		type: 'gen',
		difficulty: 2,
		block: 'effective-power',
		section: 'A6',
		generate: (r) => {
			const g = r.pick([3, 4, 6, 7, 8, 10, 12]);
			const ans = tidy(g + 2.15);
			return {
				type: 'numeric',
				prompt: `An antenna’s gain is given as ${g} dBd. What is its gain in dBi? Answer in dBi.`,
				answer: ans,
				unit: 'dBi',
				tolerance: 0.06 / ans, // ±0.06 dB: with the default 2 %, 14 would pass for 14.15, dropping the very thing asked
				distractors: wrong(ans, [g - 2.15, g, g * 2.15]),
				explain: `A dipole already has 2.15 dB of gain over the isotropic antenna. So a gain counted from the dipole is 2.15 dB bigger when you count it from the isotropic antenna instead: ${g} + 2.15 = ${ans} dBi. Taking 2.15 away goes the wrong way, and 2.15 is decibels to add, not a number to multiply by.`
			};
		}
	},
	{
		id: 'db-erp-calc',
		type: 'gen',
		difficulty: 3,
		block: 'effective-power',
		section: 'A6',
		generate: (r) => {
			const [p, l, g] = r.pick<[number, number, number]>([
				[50, 2, 6],
				[25, 1, 4],
				[10, 2, 8],
				[100, 3, 7],
				[400, 2, 3],
				[50, 1, 9]
			]);
			const pd = dbwOf(p)!;
			const erp = pd - l + g;
			const eirp = tidy(erp + 2.15);
			return {
				type: 'numeric',
				prompt: `${An(W(p))} ${W(p)} transmitter feeds an antenna with ${g} dBd of gain through a cable that loses ${l} dB. What is the ERP? Answer in dBW.`,
				answer: erp,
				unit: 'dBW',
				distractors: wrong(erp, [eirp, tidy(erp - 2.15), pd + g + l, pd + g]),
				explain: `ERP counts the antenna’s gain from a dipole, so the dBd figure goes in just as it is: ${W(p)} = ${pd} dBW, and ERP = ${pd} − ${l} + ${g} = ${erp} dBW. ${eirp} dBW is the EIRP of the same station: 2.15 dB more, because a dipole already beats the isotropic antenna by 2.15 dB. Adding the cable loss instead of taking it away gives ${pd + g + l} dBW.`
			};
		}
	},
	{
		id: 'db-limit-where',
		type: 'mc',
		difficulty: 2,
		block: 'effective-power',
		section: 'B10',
		tags: ['ireland'],
		prompt: 'Where are most Irish amateur power limits, such as 400 W (26 dBW), measured?',
		choices: [
			'Where the power leaves the transmitter, or the amplifier if you add one',
			'As EIRP, after the cable losses and the antenna gain',
			'At the mains socket that powers the station',
			'At the receiving station'
		],
		correct: 0,
		explain:
			'Irish limits count the power coming out of your transmitter (or your amplifier, if you add one): what the cable and antenna do afterwards doesn’t change the number. 60 m is the odd one out: on its main range the limit is 15 W EIRP, so there the cable loss and the antenna gain count as well.'
	},

	// ── decibels on the air ─────────────────────────────────────────────
	{
		id: 'db-s-unit',
		type: 'mc',
		difficulty: 1,
		block: 'in-the-wild',
		section: 'A5',
		prompt: 'One S-unit on an S-meter stands for a change in signal power of…',
		choices: ['6 dB: four times the power', '3 dB: twice the power', '10 dB: ten times the power', '1 dB'],
		correct: 0,
		explain: 'Each S-unit is 6 dB, which is ×4 in power. Above S9 the meter switches to dB over S9 (S9 + 10 dB, S9 + 20 dB…).'
	},
	{
		id: 'db-s-units-power',
		type: 'gen',
		difficulty: 2,
		block: 'in-the-wild',
		section: 'A5',
		generate: (r) => {
			if (r.chance(0.5)) {
				const n = r.pick([1, 2, 3]);
				const x = r.int(3, 9 - n);
				const ans = 4 ** n;
				return {
					type: 'numeric',
					prompt: `A signal rises from S${x} to S${x + n} on an S-meter. How many times more power is that?`,
					answer: ans,
					unit: '',
					distractors: wrong(ans, [2 ** n, 6 * n, 4 * n, 10 ** n]),
					explain:
						n > 1
							? `${n} S-units = ${n} × 6 = ${6 * n} dB. Each 6 dB is ×4, so ${Array(n).fill('×4').join(' ')} = ×${ans}. The ×4s multiply; they don’t add.`
							: 'One S-unit is 6 dB, and 6 dB is two doublings: ×2 × 2 = ×4. Not ×2 (that is only 3 dB), and not ×6 (decibels are not multipliers).'
				};
			}
			const [p1, p2, n] = r.pick<[number, number, number]>([
				[100, 400, 1],
				[25, 400, 2],
				[10, 40, 1],
				[5, 80, 2]
			]);
			const ratio = p2 / p1;
			return {
				type: 'numeric',
				prompt: `You raise your power from ${p1} W to ${p2} W. Roughly how many S-units higher will your signal read on the other station’s meter?`,
				answer: n,
				unit: '',
				distractors: wrong(n, [ratio, ratio / 2, 6 * n]),
				explain: `${p2} ÷ ${p1} = ×${ratio} = ${6 * n} dB, and one S-unit is 6 dB: ${n} S-unit${n > 1 ? 's' : ''}. A lot of extra power for a small move of the needle!`
			};
		}
	},
	{
		id: 'db-over-s9',
		type: 'mc',
		difficulty: 2,
		block: 'in-the-wild',
		section: 'A5',
		prompt: 'A station reports your signal as “59 plus 20 dB”. Compared with a signal that just reaches S9, yours is…',
		choices: ['100 times stronger in power', '20 times stronger in power', '20 S-units stronger', 'twice as strong in power'],
		correct: 0,
		explain:
			'In “59” the 5 is readability and the 9 the S-meter reading. “Plus 20 dB” is 20 dB above S9: 10 + 10 dB → ×10 × 10 = ×100. Not ×20 (decibels are not multipliers), and not 20 S-units (that would be 120 dB).'
	},
	{
		id: 'db-amp-worth',
		type: 'mc',
		difficulty: 2,
		block: 'in-the-wild',
		section: 'A5',
		prompt: 'Your 100 W signal reads S5 on a friend’s S-meter. You switch on an amplifier and run 400 W. What will the meter read now?',
		choices: ['About S6', 'About S7', 'About S9', 'Halfway between S5 and S6'],
		correct: 0,
		explain:
			'400 W ÷ 100 W = ×4 = +6 dB, which is one S-unit: S5 → S6. S7 assumes 3 dB per S-unit, S9 counts the ×4 as four S-units, and halfway would be just a doubling (+3 dB).'
	},
	{
		id: 'db-snr-zero',
		type: 'mc',
		difficulty: 1,
		block: 'in-the-wild',
		prompt: 'A receiver measures a signal-to-noise ratio (SNR) of 0 dB. What does that mean?',
		choices: ['The signal is exactly as strong as the noise', 'There is no signal at all', 'There is no noise at all', 'The signal is perfectly clear'],
		correct: 0,
		explain:
			'0 dB is a ratio of 1: the signal power divided by the noise power is 1, so they are equally strong. Hard to copy! Receivers quote their sensitivity for an SNR of 10 dB: a signal ten times stronger than the noise.'
	},
	{
		id: 'db-half-power-bw',
		type: 'mc',
		difficulty: 1,
		block: 'in-the-wild',
		prompt: 'A filter’s bandwidth is measured between its “−3 dB points”. At those frequencies the filter passes…',
		choices: [
			'half the power it passes in the middle',
			'3 W less than it passes in the middle',
			'a third of the power it passes in the middle',
			'a quarter of the power it passes in the middle'
		],
		correct: 0,
		explain:
			'−3 dB is ×½, so the edges are where the power has dropped to half: the half-power bandwidth. Decibels are never watts, 3 dB is not ×3, and a quarter would be −6 dB.'
	}
]);
