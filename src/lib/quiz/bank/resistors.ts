import { defineBank, choicesFrom } from './define';
import { si, sig, num } from '../format';
import type { Rng } from '../rng';
import { R, S, P, req, drawNetwork, symbolSvg, type Net } from '../../circuits/network';
import { mixedCircuit } from '../../circuits/generate';

const ohms = (r: number) => si(r, 'Ω', 3);
const fig = (n: Net, battery?: number) => drawNetwork(n, { battery });
/** "a, b and c" */
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
const RATINGS = [0.125, 0.25, 0.5, 1, 2, 5, 10];

function e12(r: Rng, min = 10, max = 10000) {
	for (;;) {
		const v = r.pick(E12) * 10 ** r.int(0, 3);
		if (v >= min && v <= max) return v;
	}
}

/** Answer unit for a resistance: kΩ for big values, Ω otherwise. */
function rUnit(v: number) {
	return v >= 1000 ? { unit: 'kΩ', f: 1e-3 } : { unit: 'Ω', f: 1 };
}

export default defineBank('resistors', 'A4', [
	// ── meet the resistor ────────────────────────────────────────────────
	{
		id: 'rs-tolerance',
		type: 'gen',
		difficulty: 2,
		block: 'resistor',
		generate: (r) => {
			const v = e12(r, 100, 10000);
			const t = r.pick([1, 5, 10]);
			const lo = v * (1 - t / 100);
			const hi = v * (1 + t / 100);
			// 4 significant figures: the limits are exact (142.5 Ω, 3.705 kΩ), and ±1 % ranges stay distinguishable
			const range = (a: number, b: number) => `${si(a, 'Ω', 4)} to ${si(b, 'Ω', 4)}`;
			const { choices, correct } = choicesFrom(r, range(lo, hi), [
				range(v - t, v + t),
				range(v * (1 - t / 50), v * (1 + t / 50)),
				range(v, hi),
				range(v * (1 - t / 200), v * (1 + t / 200)),
				range(v * (1 - t / 10), v * (1 + t / 10)),
				range(lo, v)
			]);
			return {
				type: 'mc',
				prompt: `A resistor is marked <b>${ohms(v)} ±${t} %</b>. What are the lowest and highest values it may really have?`,
				choices,
				correct,
				explain: `${t} % of ${ohms(v)} is ${ohms((v * t) / 100)}. So the real value can be anywhere from ${range(lo, hi)}. Tolerance is a percentage of the value, not a fixed number of ohms.`
			};
		}
	},
	{
		id: 'rs-tolerance-meaning',
		type: 'mc',
		difficulty: 1,
		block: 'resistor',
		prompt: 'What does the <b>tolerance</b> of a resistor tell you?',
		choices: [
			'How far its real value may differ from the value printed on it',
			'The most power it can handle before it overheats',
			'How much its value changes with frequency',
			'The highest voltage it can be connected to'
		],
		correct: 0,
		explain:
			'No factory makes resistors perfectly. A ±5 % 100 Ω resistor may really be anything from 95 Ω to 105 Ω. The power limit is a different spec: the power rating.'
	},
	{
		id: 'rs-e12',
		type: 'mc',
		difficulty: 2,
		block: 'resistor',
		prompt: 'Why do resistors come in “odd” values such as 4.7 kΩ, 5.6 kΩ and 6.8 kΩ, rather than 4, 5 and 6 kΩ?',
		choices: [
			'They follow a standard series of preferred values, spaced so that each value’s tolerance range roughly meets the next one’s',
			'Round numbers are reserved for military and professional equipment',
			'The values are what is left after the resistor has been trimmed by heat',
			'Odd values make the colour code easier to read'
		],
		correct: 0,
		explain:
			'The E12 series has 12 values per decade (1.0, 1.2, 1.5 … 6.8, 8.2), each about 20 % above the last. With ±10 % tolerance the ranges just about touch, so there is always a standard part close to the value you need.'
	},
	{
		id: 'rs-wirewound-rf',
		type: 'mc',
		difficulty: 3,
		block: 'resistor',
		prompt: 'Why is a wire-wound resistor a poor choice for a dummy load used at radio frequencies?',
		choices: [
			'A coil of wire fights fast-changing current, so at radio frequencies it no longer behaves like its marked value',
			'Wire-wound resistors cannot handle much power',
			'Its tolerance is too wide for RF use',
			'Wire-wound resistors only work with DC'
		],
		correct: 0,
		explain:
			'A coil of wire fights any current that changes quickly, and RF changes direction millions of times a second. So a wire-wound resistor no longer looks like its marked value to the transmitter. Dummy loads use non-inductive (carbon or thick-film) resistors. (The Inductors, Capacitors & Resonance module explains why coils do this.)'
	},

	// ── reading diagrams ─────────────────────────────────────────────────
	{
		id: 'rs-symbol-iec',
		type: 'mc',
		difficulty: 1,
		block: 'symbols',
		prompt: 'Which of these is the symbol for a fixed resistor, as drawn in Ireland and the rest of Europe (IEC style)?',
		choices: (['resistor', 'cell', 'pot', 'crossing'] as const).map((k) => symbolSvg(k, 110, 56, 'Circuit symbol')),
		correct: 0,
		explain: 'The IEC resistor is a plain rectangle in the line. The rectangle with an arrow pointing at its side is a potentiometer.'
	},
	{
		id: 'rs-symbol-ansi',
		type: 'mc',
		difficulty: 1,
		block: 'symbols',
		prompt: 'On an American circuit diagram you see this symbol. What is it?',
		figure: symbolSvg('resistor-ansi', 160, 60, 'Circuit symbol'),
		choices: ['A resistor (ANSI zig-zag style)', 'A battery', 'A potentiometer', 'Two wires joined together'],
		correct: 0,
		explain: 'The zig-zag is the older ANSI (US) resistor symbol. It means exactly the same as the European rectangle: you need to recognise both.'
	},
	{
		id: 'rs-symbol-pot',
		type: 'mc',
		difficulty: 1,
		block: 'symbols',
		prompt: 'What component does this symbol represent?',
		figure: symbolSvg('pot', 160, 64, 'Circuit symbol'),
		choices: ['A potentiometer: a resistor with a sliding contact (wiper)', 'A fixed resistor', 'A cell', 'A fuse'],
		correct: 0,
		explain: 'The arrow pointing at the side of the resistor is the wiper, a third terminal that slides along the resistance. A volume knob is a potentiometer.'
	},
	{
		id: 'rs-junction',
		type: 'mc',
		difficulty: 1,
		block: 'symbols',
		prompt: 'Two lines on a circuit diagram cross, and there is <b>no dot</b> where they cross. What does this mean?',
		figure: symbolSvg('crossing', 90, 70, 'Two lines crossing'),
		choices: ['The wires cross over each other but are not connected', 'The wires are joined', 'There is a fault in the drawing', 'The wires are twisted together'],
		correct: 0,
		explain: 'A dot marks a connection. Lines crossing without a dot are just passing over each other, like two roads on a bridge.'
	},
	{
		id: 'rs-notation',
		type: 'gen',
		difficulty: 2,
		block: 'symbols',
		generate: (r) => {
			const cases: [string, number][] = [
				['4k7', 4700],
				['2R2', 2.2],
				['1M5', 1.5e6],
				['470R', 470],
				['68k', 68000],
				['3k3', 3300],
				['8R2', 8.2],
				['2M2', 2.2e6],
				['1k0', 1000]
			];
			const [code, v] = r.pick(cases);
			const { choices, correct } = choicesFrom(r, ohms(v), [ohms(v * 10), ohms(v / 10), ohms(v * 1000), ohms(v / 1000)]);
			return {
				type: 'mc',
				prompt: `A resistor on a circuit diagram is labelled <b class="mono">${code}</b>. What is its value?`,
				choices,
				correct,
				explain: `The letter takes the place of the decimal point and gives the multiplier: R = ×1, k = ×1000, M = ×1 000 000. So ${code} = ${ohms(v)}. Writing it this way means a lost decimal point cannot cause a ×10 mistake.`
			};
		}
	},
	{
		id: 'rs-pot-terminals',
		type: 'mc',
		difficulty: 1,
		block: 'symbols',
		prompt: 'How many terminals does a potentiometer have, and what is a typical use?',
		choices: [
			'Three: the two ends and a sliding wiper. Used as a volume control',
			'Two: used to limit the current to an LED',
			'Four: used to join two circuits together',
			'One: used to connect a circuit to earth'
		],
		correct: 0,
		explain: 'A pot has two end terminals and a wiper. The voltage on the wiper can be anywhere between the voltages at the ends, which makes it an adjustable voltage divider.'
	},
	{
		id: 'rs-rheostat',
		type: 'mc',
		difficulty: 2,
		block: 'symbols',
		prompt: 'A variable resistor connected using only <b>two</b> of its terminals, to adjust a current, is called a:',
		choices: ['Rheostat', 'Thermistor', 'Voltage divider', 'Shunt'],
		correct: 0,
		explain: 'Used with two terminals it is a rheostat: an adjustable resistance in series with the load. Using all three terminals makes it a potentiometer (a voltage divider).'
	},

	// ── power rating ─────────────────────────────────────────────────────
	{
		id: 'rs-power-rating',
		type: 'gen',
		difficulty: 2,
		block: 'power-rating',
		generate: (r) => {
			for (;;) {
				const Rv = e12(r, 10, 10000);
				const I = r.pick([0.005, 0.01, 0.02, 0.03, 0.05, 0.1, 0.2, 0.5]);
				// round off float noise: 0.1 × 0.1 × 100 comes out a hair above 1, which would mark “2 W” as right
				const Pw = sig(I * I * Rv, 6);
				const ok = RATINGS.find((x) => x >= Pw);
				if (!ok || Pw < 0.05 || ok / Pw < 1.15) continue;
				const comfortable = RATINGS.find((x) => x >= 2 * Pw);
				const practice =
					comfortable === ok
						? 'That is already at least double the power, so it is a comfortable choice too.'
						: `In practice, following the “at least double” rule, you would fit ${comfortable ? `a ${comfortable} W` : 'a bigger'} part, which runs cooler and lasts longer.`;
				const idx = RATINGS.indexOf(ok);
				const wrong = RATINGS.filter((x, i) => i !== idx && Math.abs(i - idx) <= 3);
				const { choices, correct } = choicesFrom(
					r,
					`${ok} W`,
					wrong.map((x) => `${x} W`)
				);
				return {
					type: 'mc',
					prompt: `A current of ${si(I, 'A')} flows through ${/^(8|18 )/.test(ohms(Rv)) ? 'an' : 'a'} ${ohms(Rv)} resistor. What is the <b>smallest</b> standard power rating that will not be exceeded?`,
					choices,
					correct,
					explain: `P = I² × R = ${I} × ${I} × ${Rv} = ${num(Pw)} W. The smallest rating at or above that is ${ok} W. Anything smaller would overheat. ${practice}`
				};
			}
		}
	},
	{
		id: 'rs-power-calc',
		type: 'gen',
		difficulty: 2,
		block: 'power-rating',
		generate: (r) => {
			const Rv = r.pick([100, 220, 470, 1000, 2200, 4700, 10000]);
			const V = r.pick([5, 10, 12, 20, 50, 100]);
			const Pw = (V * V) / Rv;
			const ans = sig(Pw, 3);
			return {
				type: 'numeric',
				prompt: `${V} V is connected across a ${ohms(Rv)} resistor. How much power does it dissipate as heat? Answer in W.`,
				answer: ans,
				unit: 'W',
				distractors: [sig(V / Rv, 3), sig((V * Rv) / 1000, 3), sig(Pw * 10, 3), sig((V * V) / (Rv / 1000), 3)],
				explain: `P = V² ÷ R = (${V} × ${V}) ÷ ${Rv} = ${num(Pw)} W. On a simple calculator, square by multiplying the number by itself.`
			};
		}
	},
	{
		id: 'rs-power-rating-meaning',
		type: 'mc',
		difficulty: 1,
		block: 'power-rating',
		prompt: 'A resistor is rated at <b>0.5 W</b>. What does this mean?',
		choices: [
			'It can safely turn up to 0.5 W of electrical energy into heat',
			'It will always use exactly 0.5 W',
			'It can only be used in circuits of 0.5 V or less',
			'It reduces the power in a circuit by 0.5 W'
		],
		correct: 0,
		explain: 'The rating is the most heat the resistor can get rid of without damage. How much it actually dissipates depends on the circuit: P = I²R.'
	},
	{
		id: 'rs-exceed-rating',
		type: 'mc',
		difficulty: 1,
		block: 'power-rating',
		prompt: 'What is most likely to happen if a resistor dissipates much more power than its rating?',
		choices: [
			'It overheats, may change value, and can burn out (go open circuit)',
			'Its resistance drops to zero and it works better',
			'It stores the extra energy and releases it later',
			'Nothing: the rating is only a recommendation'
		],
		correct: 0,
		explain: 'Excess heat damages the resistive material. It drifts in value, discolours, smokes and finally burns open, which breaks the circuit.'
	},

	// ── series ───────────────────────────────────────────────────────────
	{
		id: 'rs-series',
		type: 'gen',
		difficulty: 1,
		block: 'series',
		generate: (r) => {
			const n = r.int(2, 3);
			let vals: number[];
			// the small parts must still show: 10 Ω + 22 kΩ rounds to "22 kΩ", which looks like "equal to the largest one"
			do vals = Array.from({ length: n }, () => e12(r, 10, 47000));
			while (vals.reduce((a, b) => a + b, 0) - Math.max(...vals) < 0.01 * Math.max(...vals));
			const total = vals.reduce((a, b) => a + b, 0);
			const { unit, f } = rUnit(total);
			const ans = sig(total * f, 4);
			// the classic slip: adding the printed numbers and ignoring the prefixes (1 k + 470 = 471)
			const naive = vals.reduce((a, b) => a + (b >= 1000 ? b / 1000 : b), 0);
			return {
				type: 'numeric',
				prompt: `Resistors of ${list(vals.map(ohms))} are connected in <b>series</b>. What is the total resistance? Answer in ${unit}.`,
				answer: ans,
				unit,
				tolerance: 0.005,
				distractors: [sig(naive, 4), sig(req(P(...vals.map((v, i) => R(`R${i}`, v)))) * f, 4), sig(Math.max(...vals) * f, 4), sig(ans * 10, 4)],
				// show the exact sum in ohms: 15 000 + 39 000 + 82 is 54 082, and only the kΩ form is rounded
				explain: `In series, just add them, after converting to the same unit: ${vals.map((v) => `${num(v, 6)} Ω`).join(' + ')} = ${num(total, 6)} Ω${total >= 1000 ? ` ${sig(total, 4) === total ? '=' : '≈'} ${si(total, 'Ω', 4)}` : ''}.`,
				figure: fig(S(...vals.map((v, i) => R(`R${i + 1}`, v))))
			};
		}
	},
	{
		id: 'rs-series-bigger',
		type: 'mc',
		difficulty: 1,
		block: 'series',
		prompt: 'The total resistance of several resistors connected in <b>series</b> is always:',
		choices: ['Greater than the largest one', 'Less than the smallest one', 'Equal to the average of them', 'Equal to the largest one'],
		correct: 0,
		explain: 'Each resistor adds more opposition along the single path, so the total is the sum: bigger than any one of them.'
	},
	{
		id: 'rs-same-current-series',
		type: 'mc',
		difficulty: 1,
		block: 'series',
		prompt: 'Three different resistors are connected in series across a battery. Which statement is true?',
		choices: [
			'The same current flows through all three',
			'The same voltage appears across all three',
			'The current is largest through the largest resistor',
			'The current gets smaller after each resistor because it is used up'
		],
		correct: 0,
		explain: 'There is only one path, so every electron that passes one resistor passes them all. Current is not “used up”: energy is. The voltages differ, with the largest across the largest resistor.'
	},
	{
		id: 'rs-largest-power-series',
		type: 'mc',
		difficulty: 2,
		block: 'series',
		prompt: 'A 100 Ω, a 220 Ω and a 470 Ω resistor are in series across a battery. Which one gets hottest?',
		choices: ['The 470 Ω', 'The 100 Ω', 'The 220 Ω', 'They all get equally hot'],
		correct: 0,
		explain: 'In series the current is the same in each, so P = I² × R is largest where R is largest.'
	},
	{
		id: 'rs-kvl',
		type: 'gen',
		difficulty: 2,
		block: 'series',
		generate: (r) => {
			const V = r.pick([9, 12, 13.8, 24]);
			const v1 = sig(r.pick([0.2, 0.25, 0.3, 0.4, 0.6, 0.75]) * V, 3);
			// 4 figures, so 13.8 − 2.76 stays 11.04 and the sum in the explanation is exact
			const ans = sig(V - v1, 4);
			return {
				type: 'numeric',
				prompt: `Two resistors are in series across a ${V} V battery. The voltage across the first is ${v1} V. What is the voltage across the second? Answer in V.`,
				answer: ans,
				unit: 'V',
				distractors: [v1, V, sig(V + v1, 4), sig(V / 2, 3)],
				explain: `Around a loop the voltages add up to the supply (Kirchhoff’s voltage law): ${V} − ${v1} = ${ans} V.`
			};
		}
	},

	// ── parallel ─────────────────────────────────────────────────────────
	{
		id: 'rs-parallel-two',
		type: 'gen',
		difficulty: 2,
		block: 'parallel',
		generate: (r) => {
			const [a, b] = r.pick([
				[12, 24],
				[30, 60],
				[20, 30],
				[10, 40],
				[40, 60],
				[100, 150],
				[220, 330],
				[1000, 1500],
				[2200, 3300],
				[470, 470],
				[6800, 6800]
			]);
			const k = r.pick([1, 1, 10, 100].filter((x) => a * x <= 100000));
			const [A, B] = [a * k, b * k];
			const total = (A * B) / (A + B);
			const { unit, f } = rUnit(total);
			const ans = sig(total * f, 3);
			return {
				type: 'numeric',
				prompt: `A ${ohms(A)} and a ${ohms(B)} resistor are connected in <b>parallel</b>. What is the combined resistance? Answer in ${unit}.`,
				answer: ans,
				unit,
				distractors: [sig((A + B) * f, 3), sig(((A + B) / 2) * f, 3), sig((1 / A + 1 / B) / f, 3), sig(Math.min(A, B) * f, 3)],
				explain: `For two in parallel use “product over sum”: (${A} × ${B}) ÷ (${A} + ${B}) = ${num(total, 4)} Ω. Check: it must be less than the smaller one (${ohms(Math.min(A, B))}).`,
				figure: fig(P(R('R1', A), R('R2', B)))
			};
		}
	},
	{
		id: 'rs-parallel-equal',
		type: 'gen',
		difficulty: 1,
		block: 'parallel',
		generate: (r) => {
			const n = r.int(2, 5);
			const v = r.pick([100, 120, 200, 470, 1000, 2200, 10000]);
			const total = v / n;
			const { unit, f } = rUnit(total);
			const ans = sig(total * f, 3);
			return {
				type: 'numeric',
				prompt: `${n} resistors, each ${ohms(v)}, are connected in parallel. What is the total resistance? Answer in ${unit}.`,
				answer: ans,
				unit,
				distractors: [sig(v * n * f, 3), sig(v * f, 3), sig((v / (n + 1)) * f, 3), sig(n / v / f, 3)],
				explain: `${n} equal resistors in parallel: divide one value by ${n}. ${ohms(v)} ÷ ${n} = ${ohms(total)}. (This is how a dummy load can be built from many small resistors.)`
			};
		}
	},
	{
		id: 'rs-parallel-three',
		type: 'gen',
		difficulty: 3,
		block: 'parallel',
		generate: (r) => {
			const [vals, total] = r.pick<[number[], number]>([
				[[30, 60, 60], 15],
				[[20, 30, 60], 10],
				[[12, 12, 6], 3],
				[[40, 40, 20], 10],
				[[90, 180, 180], 45],
				[[100, 100, 50], 25],
				[[300, 600, 200], 100]
			]);
			const vs = r.shuffle(vals);
			const sumInv = vs.reduce((a, v) => a + 1 / v, 0);
			return {
				type: 'numeric',
				prompt: `Three resistors of ${list(vs.map(ohms))} are connected in parallel. What is the total resistance? Answer in Ω.`,
				answer: total,
				unit: 'Ω',
				distractors: [vs.reduce((a, b) => a + b, 0), sig(sumInv, 3), sig(vs.reduce((a, b) => a + b, 0) / 3, 3), Math.min(...vs)],
				explain: `1/R = ${vs.map((v) => `1/${v}`).join(' + ')} = ${sig(sumInv, 3)}. Now flip it: R = 1 ÷ ${sig(sumInv, 3)} = ${total} Ω. Forgetting to flip is the classic mistake!`,
				figure: fig(P(...vs.map((v, i) => R(`R${i + 1}`, v))))
			};
		}
	},
	{
		id: 'rs-parallel-smaller',
		type: 'mc',
		difficulty: 1,
		block: 'parallel',
		prompt: 'The total resistance of several resistors connected in <b>parallel</b> is always:',
		choices: ['Less than the smallest one', 'Greater than the largest one', 'Equal to their sum', 'Equal to the average of them'],
		correct: 0,
		explain: 'Every extra resistor in parallel is another path for current, so the total opposition goes down. It ends up below even the smallest one.'
	},
	{
		id: 'rs-add-parallel-current',
		type: 'mc',
		difficulty: 2,
		block: 'parallel',
		prompt: 'A resistor is connected across a battery. You connect a second resistor in <b>parallel</b> with it. What happens to the current taken from the battery?',
		choices: ['It increases', 'It decreases', 'It stays the same', 'It drops to zero'],
		correct: 0,
		explain: 'The new resistor gets the full battery voltage and draws its own current, on top of the first one. More paths means less total resistance and more total current.'
	},
	{
		id: 'rs-largest-power-parallel',
		type: 'mc',
		difficulty: 2,
		block: 'parallel',
		prompt: 'A 100 Ω, a 220 Ω and a 470 Ω resistor are in <b>parallel</b> across a battery. Which one gets hottest?',
		choices: ['The 100 Ω', 'The 470 Ω', 'The 220 Ω', 'They all get equally hot'],
		correct: 0,
		explain: 'In parallel every resistor has the same voltage, so P = V² ÷ R is largest where R is smallest. This is the opposite of the series case!'
	},
	{
		id: 'rs-kcl',
		type: 'gen',
		difficulty: 2,
		block: 'parallel',
		generate: (r) => {
			const total = r.pick([0.5, 1, 1.5, 2, 3]);
			// 4 figures, so 1.5 − 0.375 stays 1.125 (not 1.13)
			const a = sig(total * r.pick([0.2, 0.25, 0.4, 0.6, 0.75]), 4);
			const ans = sig(total - a, 4);
			return {
				type: 'numeric',
				prompt: `A current of ${total} A flows into a junction where the circuit splits into two parallel branches. One branch carries ${a} A. How much flows in the other branch? Answer in A.`,
				answer: ans,
				unit: 'A',
				distractors: [a, total, sig(total + a, 4), sig(total / 2, 3)],
				explain: `What flows into a junction must flow out (Kirchhoff’s current law): ${total} − ${a} = ${ans} A.`
			};
		}
	},

	// ── networks ─────────────────────────────────────────────────────────
	{
		id: 'rs-mixed',
		type: 'gen',
		difficulty: 2,
		block: 'networks',
		generate: (r) => {
			const shapes: { net: Net; wrong: number[] }[] = [];
			const [a, b] = r.pick([
				[100, 100],
				[30, 60],
				[12, 24],
				[220, 220],
				[20, 30]
			]);
			const c = r.pick([47, 50, 100, 150, 220, 10]);
			const n1 = S(R('R1', c), P(R('R2', a), R('R3', b)));
			const n2 = P(S(R('R1', a), R('R2', b)), R('R3', a + b));
			shapes.push(
				{ net: n1, wrong: [c + a + b, 1 / (1 / c + 1 / a + 1 / b), c + (a + b) / 2, (a * b) / (a + b)] },
				{ net: n2, wrong: [a + b + a + b, 1 / (1 / a + 1 / b + 1 / (a + b)), a + b, (a * b) / (a + b) + a + b] }
			);
			const s = r.pick(shapes);
			const total = req(s.net);
			return {
				type: 'numeric',
				prompt: 'What is the total resistance between the two ends of this network? Answer in Ω.',
				answer: sig(total, 4),
				unit: 'Ω',
				distractors: s.wrong.map((x) => sig(x, 4)),
				explain:
					s.net === n1
						? `First the parallel pair: (${a} × ${b}) ÷ (${a} + ${b}) = ${num((a * b) / (a + b))} Ω. Then add R1 in series: ${c} + ${num((a * b) / (a + b))} = ${num(total)} Ω.`
						: `First the series pair R1 + R2 = ${a + b} Ω. That is in parallel with R3 (${a + b} Ω): two equal values in parallel give half, ${num(total)} Ω.`,
				figure: fig(s.net)
			};
		}
	},
	{
		id: 'rs-network-steps',
		type: 'order',
		difficulty: 2,
		block: 'networks',
		prompt: 'Put the steps for solving a mixed series–parallel circuit in order.',
		items: [
			'Replace each group of resistors that are purely in parallel (or purely in series) with one equivalent resistor',
			'Keep simplifying until only one total resistance is left',
			'Use Ohm’s law with the battery voltage to find the total current',
			'Work back through the circuit to find each resistor’s voltage, current and power'
		],
		explain: 'Simplify from the inside out, find the total current, then expand back out to each part.'
	},
	{
		id: 'rs-match-formulas',
		type: 'match',
		difficulty: 2,
		block: 'networks',
		prompt: 'Match each situation with the quickest way to find the total resistance.',
		pairs: [
			['Resistors in series', 'Add the values'],
			['Two different resistors in parallel', 'Product over sum'],
			['Two equal resistors in parallel', 'Half of one value'],
			['Five equal resistors in parallel', 'One fifth of one value']
		],
		explain: 'Series: add. Parallel: product over sum for two, or divide by how many there are when they are all equal.'
	},

	// ── voltage divider ──────────────────────────────────────────────────
	{
		id: 'rs-divider',
		type: 'gen',
		difficulty: 2,
		block: 'divider',
		generate: (r) => {
			const [r1, r2] = r.pick([
				[1000, 1000],
				[2000, 1000],
				[1000, 2000],
				[3000, 1000],
				[1000, 3000],
				[4700, 4700],
				[10000, 5000],
				[1500, 500],
				[6800, 3200]
			]);
			const Vin = r.pick([6, 9, 12, 24]);
			const Vout = (Vin * r2) / (r1 + r2);
			const ans = sig(Vout, 3);
			return {
				type: 'numeric',
				prompt: `A voltage divider is made from R1 = ${ohms(r1)} (top, connected to +${Vin} V) and R2 = ${ohms(r2)} (bottom, connected to 0 V). What is the output voltage across R2? Answer in V.`,
				answer: ans,
				unit: 'V',
				// the last two only get used when equal resistors leave too few others (they beat “30 V out of 6 V”)
				distractors: [sig((Vin * r1) / (r1 + r2), 3), sig((Vin * r2) / r1, 3), sig(Vin / 2, 3), Vin, sig(Vin / 4, 3), sig((Vin * 2) / 3, 3)].filter(
					(x) => Math.abs(x - ans) > 0.01
				),
				explain: `V<sub>out</sub> = V<sub>in</sub> × R2 ÷ (R1 + R2) = ${Vin} × ${r2} ÷ ${r1 + r2} = ${num(Vout)} V. ${r1 === r2 ? 'Two equal resistors split the supply in half.' : 'The bigger resistor always takes the bigger share of the voltage.'}`
			};
		}
	},
	{
		id: 'rs-divider-bigger-share',
		type: 'mc',
		difficulty: 1,
		block: 'divider',
		prompt: 'Two resistors in series across a supply act as a voltage divider. Which one has the larger voltage across it?',
		choices: ['The one with the larger resistance', 'The one with the smaller resistance', 'The one nearer the positive terminal', 'They always share the voltage equally'],
		correct: 0,
		explain: 'The same current flows through both, so V = I × R is larger where R is larger. The voltage divides in proportion to the resistances.'
	},
	{
		id: 'rs-load-divider',
		type: 'mc',
		difficulty: 3,
		block: 'divider',
		prompt: 'A divider gives 6 V with nothing connected. You connect a load across its output. What happens to the output voltage?',
		choices: [
			'It falls, because the load is in parallel with the bottom resistor and lowers its effective resistance',
			'It rises, because the load draws extra current',
			'It stays at exactly 6 V',
			'It becomes equal to the supply voltage'
		],
		correct: 0,
		explain: 'The load is in parallel with R2, so the bottom half of the divider gets a smaller resistance and a smaller share of the voltage. Dividers are fine for signals and reference voltages, but not for powering things.'
	},

	// ── worked example ───────────────────────────────────────────────────
	{
		id: 'rs-mixed-current',
		type: 'gen',
		difficulty: 3,
		block: 'worked-example',
		generate: (r) => {
			const c = mixedCircuit(r);
			return {
				type: 'numeric',
				prompt: `In the circuit shown, what current flows from the ${num(c.V)} V battery? Answer in A.`,
				answer: c.I,
				unit: 'A',
				distractors: [
					sig(c.V / (c.R1 + c.R2 + c.R3), 3),
					sig(c.V / c.Rp, 3),
					sig(c.V / c.R1, 3),
					sig(c.V / (c.R1 + (c.R2 + c.R3) / 2), 3)
				],
				explain: `R2 ∥ R3 = (${c.R2} × ${c.R3}) ÷ (${c.R2} + ${c.R3}) = ${num(c.Rp)} Ω. Total = ${c.R1} + ${num(c.Rp)} = ${num(c.Rt)} Ω. I = ${num(c.V)} ÷ ${num(c.Rt)} = ${num(c.I)} A.`,
				figure: fig(c.net, c.V)
			};
		}
	},
	{
		id: 'rs-branch-current',
		type: 'gen',
		difficulty: 3,
		block: 'worked-example',
		generate: (r) => {
			const c = mixedCircuit(r);
			const which = r.pick(['R2', 'R3'] as const);
			const ans = which === 'R2' ? c.I2 : c.I3;
			const Rx = which === 'R2' ? c.R2 : c.R3;
			return {
				type: 'numeric',
				prompt: `In the circuit shown, what current flows through <b>${which}</b>? Answer in A.`,
				answer: sig(ans, 3),
				unit: 'A',
				distractors: [sig(c.I, 3), sig(c.V / Rx, 3), sig(c.I / 2, 3), sig(which === 'R2' ? c.I3 : c.I2, 3)].filter((x) => Math.abs(x - ans) > 1e-6),
				explain: `Total resistance ${num(c.Rt)} Ω, so I = ${num(c.I)} A. R1 drops ${num(c.V1)} V, leaving ${num(c.Vp)} V across the pair. Current through ${which} = ${num(c.Vp)} ÷ ${Rx} = ${num(ans)} A. Not ${num(c.V)} ÷ ${Rx}: the parallel pair does not get the full battery voltage.`,
				figure: fig(c.net, c.V)
			};
		}
	},
	{
		id: 'rs-worked-power',
		type: 'gen',
		difficulty: 3,
		block: 'worked-example',
		generate: (r) => {
			const c = mixedCircuit(r);
			return {
				type: 'numeric',
				prompt: `In the circuit shown, how much power does <b>R1</b> dissipate? Answer in W.`,
				answer: sig(c.P1, 3),
				unit: 'W',
				distractors: [sig(c.V * c.I, 3), sig((c.V * c.V) / c.R1, 3), sig(c.I * c.R1, 3), sig(c.P2 + c.P3, 3)].filter((x) => Math.abs(x - c.P1) > 1e-6),
				explain: `Total resistance ${num(c.Rt)} Ω, current ${num(c.I)} A. R1 carries all of it: P1 = I² × R1 = ${num(c.I)} × ${num(c.I)} × ${c.R1} = ${num(c.P1)} W. (V²/R with the battery voltage would be wrong: R1 does not get the whole ${num(c.V)} V.)`,
				figure: fig(c.net, c.V)
			};
		}
	}
]);
