import { defineBank, choicesFrom } from './define';
import { num, sig } from '../format';
import { bjtSymbolSvg, classOutputSvg, diodeSymbolSvg, rectifierTraceSvg, type ClassKey, type DiodeKind } from '../../circuits/components-symbols';

const CLASSES: ClassKey[] = ['A', 'AB', 'B', 'C'];
const CLASS_EFF = ['About 25–30 %', 'About 50–60 %', 'About 65 %', 'About 80 %'];
const DIODE_CHOICES: Record<Exclude<DiodeKind, 'varicap'>, { name: string; why: string }> = {
	diode: { name: 'Rectifier diode', why: 'A plain triangle pointing at a straight bar is an ordinary (rectifier) diode.' },
	zener: { name: 'Zener diode', why: 'The bar has little bent ends, like a flattened Z: that marks a Zener diode.' },
	led: { name: 'Light-emitting diode (LED)', why: 'Two arrows point away from the diode: light is coming out, so it is an LED.' },
	photo: { name: 'Photodiode', why: 'Two arrows point at the diode: light is coming in, so it is a photodiode.' }
};
/** kHz as MHz with three decimals: 7037 → "7.037 MHz" */
const mhz = (khz: number) => `${(khz / 1000).toFixed(3)} MHz`;

export default defineBank('components', 'A4', [
	// ── diodes ───────────────────────────────────────────────────────────
	{
		id: 'cp-diode-direction',
		type: 'mc',
		difficulty: 1,
		block: 'diode',
		prompt: 'When does a silicon diode conduct?',
		choices: [
			'When its anode is at least about 0.6 V more positive than its cathode',
			'Whenever any voltage is applied to it, in either direction',
			'When its cathode is more positive than its anode',
			'Only when it is fed with AC'
		],
		correct: 0,
		explain:
			'A diode is a one-way street. It conducts when pushed the way its triangle points: anode (A) more positive than cathode (K), by about 0.6–0.7 V for silicon. Pushed the other way it blocks. It works on DC just as well as on AC: that is how it can protect a radio from a battery connected backwards.'
	},
	{
		id: 'cp-diode-drop',
		type: 'gen',
		difficulty: 2,
		block: 'diode',
		generate: (r) => {
			const V = r.pick([5, 6, 9, 12, 13.8]);
			const ans = sig(V - 0.7, 3);
			return {
				type: 'numeric',
				prompt: `A ${V} V battery feeds a radio through a silicon diode that protects it against reverse polarity. About what voltage reaches the radio when the battery is connected the right way round? Answer in V.`,
				answer: ans,
				unit: 'V',
				// anything from a 0.6 V to a 0.8 V drop is a fair answer
				tolerance: 0.11 / ans,
				distractors: [V, sig(V + 0.7, 3), sig(V - 1.4, 3)],
				explain: `A conducting silicon diode keeps about 0.6–0.7 V for itself: its forward voltage drop. So the radio gets ${V} − 0.7 ≈ ${ans} V. The full ${V} V would need a perfect switch. ${num(V - 1.4)} V would be two diode drops, as in a bridge rectifier.`
			};
		}
	},
	{
		id: 'cp-piv-def',
		type: 'mc',
		difficulty: 1,
		block: 'diode',
		prompt: 'What is a diode’s <b>peak inverse voltage</b> (PIV)?',
		choices: [
			'The highest reverse voltage it can block before it breaks down',
			'The forward voltage it needs before it starts to conduct',
			'The largest forward current it can carry',
			'The peak AC voltage it produces at its output'
		],
		correct: 0,
		explain:
			'“Inverse” means backwards. The PIV is the most reverse voltage the diode can hold off. Beyond it the diode breaks down, current rushes back through it, and it is usually destroyed. The 0.6–0.7 V needed to conduct is the forward voltage, a different number, and a diode never produces a voltage of its own.'
	},
	{
		id: 'cp-leakage',
		type: 'mc',
		difficulty: 1,
		block: 'diode',
		prompt: 'A silicon diode is connected backwards (reverse-biased), well below its PIV. What current flows through it?',
		choices: [
			'A tiny leakage current, far smaller than the forward current',
			'Exactly zero: a reverse-biased diode is a perfect insulator',
			'The same current as when it is forward-biased',
			'A large current, limited only by the rest of the circuit'
		],
		correct: 0,
		explain:
			'A real diode is almost, but not quite, a perfect insulator backwards: a tiny leakage current creeps through, typically billionths to millionths of an amp. It depends on the material and grows with temperature. A large reverse current only flows once the PIV is exceeded and the diode breaks down.'
	},
	{
		id: 'cp-piv-peak',
		type: 'gen',
		difficulty: 2,
		block: 'diode',
		generate: (r) => {
			const X = r.pick([12, 18, 24, 50]);
			const ans = sig(1.414 * X, 3);
			return {
				type: 'numeric',
				prompt: `A transformer winding gives ${X} V rms. A single diode rectifies it into a resistor, with no smoothing capacitor. On every other half-cycle the diode is reverse-biased. What is the highest reverse voltage it has to block? Answer in V.`,
				answer: ans,
				unit: 'V',
				distractors: [X, sig(2.828 * X, 3), sig(0.707 * X, 3)],
				explain: `During the blocking half-cycle the whole winding voltage sits across the diode, and it reaches its peak: 1.414 × ${X} = ${ans} V. So choose a diode whose PIV is comfortably above ${ans} V. ${X} V is only the rms value, but a diode must survive the peak. ${num(2.828 * X)} V would be the peak-to-peak.`
			};
		}
	},
	{
		id: 'cp-diode-heat',
		type: 'gen',
		difficulty: 2,
		block: 'diode',
		generate: (r) => {
			const { I, t } = r.pick([
				{ I: 0.5, t: '500 mA' },
				{ I: 1.5, t: '1.5 A' },
				{ I: 2, t: '2 A' },
				{ I: 3, t: '3 A' },
				{ I: 5, t: '5 A' }
			]);
			const ans = sig(0.7 * I, 3);
			return {
				type: 'numeric',
				prompt: `A silicon rectifier diode carries ${t}, with its usual 0.7 V forward drop across it. How much power does it turn into heat? Answer in W.`,
				answer: ans,
				unit: 'W',
				distractors: [sig(0.7 / I, 3), sig(I * I * 0.7, 3), sig(I / 0.7, 3)],
				explain: `Power is volts times amps: P = V<sub>F</sub> × I = 0.7 × ${num(I)} = ${num(ans)} W, all of it heat. That is why big rectifier diodes are bolted to heatsinks. Dividing instead of multiplying gives a number that isn’t a power at all, and I² × 0.7 would treat the 0.7 V drop as if it were a 0.7 Ω resistance.`
			};
		}
	},

	// ── the diode family ─────────────────────────────────────────────────
	{
		id: 'cp-diode-match',
		type: 'match',
		difficulty: 1,
		block: 'diode-family',
		prompt: 'Match each kind of diode with its job.',
		pairs: [
			['Rectifier diode', 'Turns AC into DC in power supplies'],
			['Zener diode', 'Used in reverse to hold a voltage steady'],
			['LED', 'Gives out light when current flows'],
			['Photodiode', 'Lets current through when light falls on it']
		],
		explain:
			'All four are the same one-way junction, built for different jobs. Rectifiers are the power-supply workhorses. A Zener breaks down safely at an exact voltage when pushed backwards, which makes it a voltage reference. An LED turns current into light; a photodiode does the reverse and conducts when light reaches it.'
	},
	{
		id: 'cp-diode-symbols',
		type: 'gen',
		difficulty: 1,
		block: 'diode-family',
		generate: (r) => {
			const kind = r.pick(['diode', 'zener', 'led', 'photo'] as const);
			const all = Object.values(DIODE_CHOICES).map((d) => d.name);
			const { choices, correct } = choicesFrom(r, DIODE_CHOICES[kind].name, all);
			return {
				type: 'mc',
				prompt: 'What does this circuit symbol show?',
				figure: diodeSymbolSvg(kind, 170, 84, { label: 'A diode-family circuit symbol' }),
				choices,
				correct,
				explain: `${DIODE_CHOICES[kind].why} Remember: LED arrows point out (light leaves), photodiode arrows point in (light arrives), and the Zener has a bent bar.`
			};
		}
	},
	{
		id: 'cp-zener-reverse',
		type: 'mc',
		difficulty: 2,
		block: 'diode-family',
		prompt: 'How is a 5.1 V Zener diode connected so that it holds a supply’s output steady at 5.1 V?',
		choices: [
			'Reverse-biased across the output, fed through a series resistor',
			'Forward-biased in series with the load, dropping 5.1 V the way an ordinary diode drops 0.7 V',
			'Reverse-biased across the output, with no resistor, so it can take all the current it needs',
			'In series with the load, pointing towards it'
		],
		correct: 0,
		explain:
			'A Zener is made to break down safely at its rated voltage when pushed backwards. Across the output, with its bar towards +, it conducts just enough to hold 5.1 V. The series resistor limits that current: without it the Zener would overheat. Forward-biased, a Zener is just an ordinary 0.7 V diode.'
	},

	// ── transistors ──────────────────────────────────────────────────────
	{
		id: 'cp-bjt-terminals',
		type: 'mc',
		difficulty: 1,
		block: 'transistor',
		prompt: 'What are the three terminals of a bipolar junction transistor (BJT) called?',
		choices: ['Base, collector and emitter', 'Gate, drain and source', 'Anode, cathode and grid', 'Primary, secondary and core'],
		correct: 0,
		explain:
			'A BJT has a base, a collector and an emitter. Gate, drain and source are the FET’s names; anode, cathode and grid belong to a valve; primary, secondary and core describe a transformer.'
	},
	{
		id: 'cp-npn-pnp',
		type: 'gen',
		difficulty: 1,
		block: 'transistor',
		generate: (r) => {
			const type = r.pick(['npn', 'pnp'] as const);
			const all = ['NPN: its emitter arrow points out', 'PNP: its emitter arrow points in', 'NPN: its emitter arrow points in', 'PNP: its emitter arrow points out'];
			const right = type === 'npn' ? all[0] : all[1];
			const { choices, correct } = choicesFrom(r, right, all);
			return {
				type: 'mc',
				prompt: 'Which kind of transistor does this symbol show, and why?',
				figure: bjtSymbolSvg(type, { label: 'Transistor symbol with base, collector and emitter marked' }),
				choices,
				correct,
				explain: `Look at the arrow on the emitter: here it points ${type === 'npn' ? 'out, away from the base' : 'in, towards the base'}, so it is ${type.toUpperCase()}. Memory aid: NPN = “Not Pointing iN”. The arrow also shows which way conventional current flows in the emitter.`
			};
		}
	},
	{
		id: 'cp-bjt-turn-on',
		type: 'mc',
		difficulty: 1,
		block: 'transistor',
		prompt: 'Roughly what base–emitter voltage does a silicon transistor need before it starts to conduct?',
		choices: ['0.06–0.07 V', '0.6–0.7 V', '1.2–1.4 V', '6–7 V'],
		correct: 1,
		keepOrder: true,
		explain:
			'The base–emitter junction is a diode, so it needs the same 0.6–0.7 V as any silicon diode. Below that no base current flows, and so no collector current either. 1.2–1.4 V would be two junctions in series, as in a bridge rectifier.'
	},
	{
		id: 'cp-beta',
		type: 'gen',
		difficulty: 2,
		block: 'transistor',
		generate: (r) => {
			const IB = r.pick([20, 25, 40, 50]);
			const beta = r.pick([50, 80, 100, 120, 150, 200, 250]);
			const IC = sig((beta * IB) / 1000, 4);
			if (r.chance(0.5)) {
				return {
					type: 'numeric',
					prompt: `A transistor’s base current is ${IB} µA and its collector current is ${num(IC)} mA. What is its current gain, β?`,
					answer: beta,
					unit: '',
					distractors: [sig(beta / 1000, 3), sig(1 / beta, 3), beta * 1000],
					explain: `β = I<sub>C</sub> ÷ I<sub>B</sub>, with both in the same unit. ${IB} µA = ${num(IB / 1000)} mA, so β = ${num(IC)} ÷ ${num(IB / 1000)} = ${beta}. The collector current is ${beta} times the base current. Dividing ${num(IC)} mA by ${IB} µA without converting gives ${num(beta / 1000)}, a thousand times too small; converting the wrong way gives ${num(beta * 1000)}, a thousand times too big; and I<sub>B</sub> ÷ I<sub>C</sub> turns it upside down.`
				};
			}
			return {
				type: 'numeric',
				prompt: `A transistor has a current gain β of ${beta}. Its base current is ${IB} µA. What is its collector current? Answer in mA.`,
				answer: IC,
				unit: 'mA',
				distractors: [sig(IC * 1000, 3), sig(IC / 1000, 3), sig(IB / beta, 3)],
				explain: `I<sub>C</sub> = β × I<sub>B</sub> = ${beta} × ${IB} µA = ${beta * IB} µA = ${num(IC)} mA. A small base current controls a collector current ${beta} times bigger. Watch the prefixes: 1000 µA make 1 mA.`
			};
		}
	},
	{
		id: 'cp-emitter-current',
		type: 'gen',
		difficulty: 2,
		block: 'transistor',
		generate: (r) => {
			const IC = r.pick([100, 200, 300, 500]);
			const IB = r.pick([2, 4, 5, 10]);
			const IE = IC + IB;
			return {
				type: 'numeric',
				prompt: `In a transistor amplifier the emitter current is ${IE} mA and the collector current is ${IC} mA. What is the base current? Answer in mA.`,
				answer: IB,
				unit: 'mA',
				distractors: [IE + IC, IC, IB * 1000],
				explain: `Both the base current and the collector current leave by the emitter: I<sub>E</sub> = I<sub>C</sub> + I<sub>B</sub>. So I<sub>B</sub> = I<sub>E</sub> − I<sub>C</sub> = ${IE} − ${IC} = ${IB} mA. Adding them (${IE + IC} mA) would count the collector current twice, and ${IB * 1000} would be the answer in µA, not mA.`
			};
		}
	},
	{
		id: 'cp-fet-vs-bjt',
		type: 'mc',
		difficulty: 2,
		block: 'transistor',
		prompt: 'What is the main difference between how a FET and a BJT are controlled?',
		choices: [
			'A FET is controlled by the voltage on its gate; a BJT by the current into its base',
			'A FET is controlled by the current into its gate; a BJT by the voltage on its base',
			'A FET can only switch; a BJT can only amplify',
			'A FET works only on AC; a BJT works only on DC'
		],
		correct: 0,
		explain:
			'A field-effect transistor responds to the voltage on its gate and draws almost no current from whatever drives it. A bipolar transistor needs a base current, and its collector current is β times that. Both kinds can amplify and switch, and both work with AC and DC.'
	},
	{
		id: 'cp-saturation',
		type: 'mc',
		difficulty: 1,
		block: 'transistor',
		prompt: 'A transistor switches a lamp. Its base gets so much current that the lamp is fully on, and even more base current changes nothing. What is the transistor doing?',
		choices: [
			'It is saturated: working as a switch that is fully on',
			'It is cut off: working as a switch that is fully off',
			'It is amplifying: the lamp current is still β times the base current',
			'It has broken down, like a diode pushed past its PIV'
		],
		correct: 0,
		explain:
			'With plenty of base current the transistor is switched hard on, or saturated: the lamp already gets all the current the rest of the circuit allows, so more base current can’t add any. That is a transistor used as an on–off switch. Cut off is the opposite, with no base current at all. It only amplifies (I<sub>C</sub> = β × I<sub>B</sub>) in between the two.'
	},

	// ── valves and ICs ───────────────────────────────────────────────────
	{
		id: 'cp-triode-parts',
		type: 'match',
		difficulty: 1,
		block: 'valves-ics',
		prompt: 'Match each part of a triode valve with what it does.',
		pairs: [
			['Heater', 'Gets hot so that the cathode can give off electrons'],
			['Cathode', 'Gives off electrons when hot (thermionic emission)'],
			['Anode', 'Positive plate that attracts the electrons'],
			['Control grid', 'Wire mesh whose voltage controls the flow']
		],
		explain:
			'The heater warms the cathode until electrons boil off it. The anode, held at a high positive voltage, pulls them across the vacuum. The grid, a mesh in between, lets a small voltage control that big flow of electrons.'
	},
	{
		id: 'cp-triode-control',
		type: 'mc',
		difficulty: 2,
		block: 'valves-ics',
		prompt: 'In a basic triode amplifier, how does the input signal control the big anode current?',
		choices: [
			'As a small changing voltage on the control grid',
			'As a changing current into the grid, the way a BJT is driven at its base',
			'By changing how hot the heater is',
			'As a large voltage applied to the anode'
		],
		correct: 0,
		explain:
			'The grid sits between cathode and anode. Make it a little more negative and it pushes electrons back; a little less negative and more get through. So a small grid voltage controls a large anode current, much as a FET’s gate voltage does. The heater only keeps the cathode hot, and it is far too slow to follow a signal.'
	},
	{
		id: 'cp-valve-safety',
		type: 'mc',
		difficulty: 2,
		block: 'valves-ics',
		prompt: 'You want to look inside a valve amplifier that was unplugged an hour ago. What must you do before touching anything inside?',
		choices: [
			'Discharge the high-voltage capacitors, then check with a meter that they really are discharged',
			'Nothing: unplugging it has made it safe',
			'Wait until the valves have cooled down, which also discharges them',
			'Touch the metal case first to discharge yourself'
		],
		correct: 0,
		explain:
			'Valves run on thousands of volts, and the smoothing capacitors can hold that charge for months after switch-off. Cooling has nothing to do with it, and touching the case does nothing for the capacitors. Discharge them (the Safety module shows how), then measure before you trust them.'
	},
	{
		id: 'cp-valve-advantage',
		type: 'mc',
		difficulty: 2,
		block: 'valves-ics',
		prompt: 'Why are valves still used in some high-power RF amplifiers?',
		choices: [
			'They give a lot of RF power fairly cheaply and cope better with a badly matched load',
			'They last longer than transistors and never need replacing',
			'They work at low, safe voltages',
			'They need no warm-up and waste no power in a heater'
		],
		correct: 0,
		explain:
			'A big valve can deliver hundreds of watts or more at a fair price, and it shrugs off a load that isn’t the impedance it expects better than transistors do. The other three are the opposite of the truth: valves wear out, need thousands of volts, and must warm up their heaters, which waste power.'
	},
	{
		id: 'cp-ic-type',
		type: 'gen',
		difficulty: 1,
		block: 'valves-ics',
		generate: (r) => {
			const digital = ['A microprocessor', 'A logic gate', 'A digital counter', 'An FPGA (field-programmable gate array)', 'A DSP processor'];
			const analogue = ['An audio power amplifier', 'A voltage regulator', 'An op-amp', 'A linear RF amplifier', 'An analogue AM radio chip'];
			const wantDigital = r.chance(0.5);
			const right = r.pick(wantDigital ? digital : analogue);
			const { choices, correct } = choicesFrom(r, right, wantDigital ? analogue : digital);
			return {
				type: 'mc',
				prompt: `Which of these is ${wantDigital ? 'a <b>digital</b>' : 'an <b>analogue</b> (linear)'} integrated circuit?`,
				choices,
				correct,
				explain:
					'Digital ICs (“chips”) work with numbers, ones and zeros: logic gates, counters, microprocessors, DSP processors and FPGAs. Analogue, or linear, ICs handle smoothly varying voltages: audio and RF amplifiers, op-amps, voltage regulators, even a whole analogue radio.'
			};
		}
	},

	// ── transformers ─────────────────────────────────────────────────────
	{
		id: 'cp-xfmr-dc',
		type: 'mc',
		difficulty: 1,
		block: 'transformer',
		prompt: 'A transformer’s primary is connected to a steady DC supply. Once the moment of switching on has passed, what does the secondary give?',
		choices: ['Nothing: only a changing current induces a voltage', 'DC, multiplied by the turns ratio', 'AC at 50 Hz', 'The same DC voltage as the primary'],
		correct: 0,
		explain:
			'A transformer works by a changing magnetic field passing from one coil to the other. Steady DC makes a steady field, which induces nothing. You get one brief blip as the current switches on (and another as it switches off), then nothing at all.'
	},
	{
		id: 'cp-xfmr-facts',
		type: 'gen',
		difficulty: 1,
		block: 'transformer',
		generate: (r) => {
			const kind = r.pick(['up', 'down', 'loss'] as const);
			if (kind === 'loss')
				return {
					type: 'mc',
					prompt: 'Roughly how much of the power fed into a typical transformer is lost, mostly as heat?',
					choices: ['None at all', 'About 5 %', 'About 50 %', 'About 95 %'],
					correct: 1,
					keepOrder: true,
					explain:
						'A real transformer is good but not perfect: typically about 5 % of the power is lost, mostly as heat in its windings and core. An ideal one would lose nothing, which is why the turns-ratio sums assume power in = power out. Losing half or nearly all of it would make transformers useless for power supplies.'
				};
			const up = kind === 'up';
			return {
				type: 'mc',
				prompt: `A transformer has ${up ? 'more' : 'fewer'} turns on its secondary than on its primary. What kind of transformer is it?`,
				choices: up
					? ['Step-up: the secondary voltage is higher', 'Step-down: the secondary voltage is lower', 'Step-up: the secondary current is higher', 'Isolation: the voltage stays the same']
					: ['Step-down: the secondary voltage is lower', 'Step-up: the secondary voltage is higher', 'Step-down: the secondary current is lower', 'Isolation: the voltage stays the same'],
				correct: 0,
				explain: `Voltage follows the turns, so ${up ? 'more' : 'fewer'} turns on the secondary means a ${up ? 'higher' : 'lower'} voltage there: a <b>step-${up ? 'up' : 'down'}</b> transformer. The current does the opposite: it goes ${up ? 'down' : 'up'} by the same factor, since power in = power out. Equal turns would make a 1 : 1 isolation transformer.`
			};
		}
	},
	{
		id: 'cp-xfmr-vs',
		type: 'gen',
		difficulty: 2,
		block: 'transformer',
		generate: (r) => {
			const [Vp, Np, Ns] = r.pick([
				[230, 920, 48],
				[230, 460, 36],
				[230, 100, 1000],
				[120, 400, 40],
				[50, 100, 300],
				[12, 50, 500]
			]);
			const ans = sig((Vp * Ns) / Np, 3);
			const kind = Ns < Np ? 'step-down' : 'step-up';
			return {
				type: 'numeric',
				prompt: `A transformer has ${Np} turns on its primary and ${Ns} turns on its secondary. ${Vp} V AC is applied to the primary. What voltage appears across the secondary? Answer in V.`,
				answer: ans,
				unit: 'V',
				distractors: [sig((Vp * Np) / Ns, 3), sig(Vp * (Ns / Np) ** 2, 3), Vp],
				explain: `Voltage follows the turns: V<sub>s</sub> = V<sub>p</sub> × N<sub>s</sub> ÷ N<sub>p</sub> = ${Vp} × ${Ns} ÷ ${Np} = ${num(ans)} V. The secondary has ${Ns < Np ? 'fewer' : 'more'} turns, so this is a ${kind} transformer. Only impedance follows the square of the turns ratio.`
			};
		}
	},
	{
		id: 'cp-xfmr-is',
		type: 'gen',
		difficulty: 2,
		block: 'transformer',
		generate: (r) => {
			const n = r.pick([10, 20, 25]);
			const Is = r.pick([2, 5, 10]);
			const ans = sig(Is / n, 3);
			return {
				type: 'numeric',
				prompt: `A step-down transformer has a turns ratio of ${n} : 1. Its secondary supplies ${Is} A to a load. Ignoring losses, what current flows in the primary? Answer in A.`,
				answer: ans,
				unit: 'A',
				distractors: [Is * n, Is, sig(Is / (n * n), 3)],
				explain: `Power in = power out. The voltage is ${n} times lower on the secondary, so the current there is ${n} times higher. Back on the primary: I<sub>p</sub> = I<sub>s</sub> ÷ ${n} = ${Is} ÷ ${n} = ${num(ans)} A. The current ratio is the turns ratio turned upside down.`
			};
		}
	},
	{
		id: 'cp-xfmr-z',
		type: 'gen',
		difficulty: 3,
		block: 'transformer',
		generate: (r) => {
			const n = r.pick([2, 3, 4, 5]);
			const ans = 50 * n * n;
			return {
				type: 'numeric',
				prompt: `A transformer with a turns ratio of 1 : ${n} (primary : secondary) is used for matching. A 50 Ω transmitter is connected to the primary. What load on the secondary will it match? Answer in Ω.`,
				answer: ans,
				unit: 'Ω',
				distractors: [50 * n, sig(50 / (n * n), 3), sig(50 / n, 3)],
				explain: `Impedance follows the turns ratio <b>squared</b>: Z<sub>s</sub> = Z<sub>p</sub> × (N<sub>s</sub> ÷ N<sub>p</sub>)² = 50 × ${n}² = 50 × ${n * n} = ${ans} Ω. Voltage goes up ${n} times and current down ${n} times, so volts per amp goes up ${n * n} times. Using the plain turns ratio gives ${50 * n} Ω, the classic mistake.`
			};
		}
	},
	{
		id: 'cp-xfmr-match-ratio',
		type: 'gen',
		difficulty: 3,
		block: 'transformer',
		generate: (r) => {
			const X = r.pick([200, 450, 800, 1250, 3200, 12.5]);
			const z = X / 50;
			if (X < 50) {
				const { choices, correct } = choicesFrom(r, '2 : 1', ['4 : 1', '1 : 2', '16 : 1']);
				return {
					type: 'mc',
					prompt: `A transformer must make a ${X} Ω load on its secondary look like 50 Ω on its primary. What turns ratio (primary : secondary) does it need?`,
					choices,
					correct,
					explain: `The impedance has to go up from ${X} Ω to 50 Ω: a factor of 50 ÷ ${X} = 4. Impedance follows the turns ratio squared, so the turns ratio is √4 = 2, with more turns on the primary: 2 : 1. Using 4 : 1 forgets the square root.`
				};
			}
			const n = Math.sqrt(z);
			const right = `1 : ${n}`;
			const { choices, correct } = choicesFrom(r, right, [`1 : ${z}`, `${n} : 1`, `1 : ${z * z}`]);
			return {
				type: 'mc',
				prompt: `A transformer must make a ${X} Ω load on its secondary look like 50 Ω on its primary. What turns ratio (primary : secondary) does it need?`,
				choices,
				correct,
				explain: `The impedance ratio is ${X} ÷ 50 = ${z}. Impedance follows the turns ratio squared, so the turns ratio is its square root: √${z} = ${n}. The secondary faces the higher impedance, so it gets more turns: ${right}. Using ${z} directly (1 : ${z}) forgets the square root.`
			};
		}
	},
	{
		id: 'cp-isolation',
		type: 'mc',
		difficulty: 2,
		block: 'transformer',
		prompt: 'What is a 1 : 1 isolation transformer used for on the workbench?',
		choices: [
			'It separates the circuit from the mains earth, which reduces the risk of a shock through your body to ground',
			'It doubles the current available to the circuit',
			'It turns the AC mains into DC',
			'It steps 230 V down to a safe 12 V'
		],
		correct: 0,
		explain:
			'Equal turns means 230 V in, 230 V out: nothing is stepped down. But no wire joins the two windings, so the circuit is no longer tied to the mains earth, and touching one side plus earth doesn’t drive current through you. Touching both secondary wires is still dangerous.'
	},

	// ── rectifiers ───────────────────────────────────────────────────────
	{
		id: 'cp-psu-order',
		type: 'order',
		difficulty: 1,
		block: 'rectifier',
		prompt: 'Put the stages of a linear power supply in order, from the 230 V mains socket to the 13.8 V radio.',
		items: ['Transformer: steps 230 V AC down', 'Rectifier: turns AC into bumpy DC', 'Smoothing capacitor: fills in the dips', 'Regulator: holds the output steady'],
		explain:
			'First make the voltage smaller (transformer), then make it flow one way (rectifier), then fill in the gaps between the bumps (smoothing capacitor), and finally hold it at exactly the right value whatever the mains and the load do (regulator).'
	},
	{
		id: 'cp-halfwave-trace',
		type: 'mc',
		difficulty: 1,
		block: 'rectifier',
		prompt: 'A transformer feeds a resistor through a single diode, with no capacitor. Which trace shows the voltage across the resistor?',
		// one neutral accessible name for all four: a shape description would read out the answer (the letters A–D tell them apart)
		choices: (['half', 'full', 'smoothed', 'ac'] as const).map((k) => rectifierTraceSvg(k, { w: 220, h: 100, label: 'A trace of voltage against time' })),
		correct: 0,
		explain:
			'One diode passes only the halves that push the right way and blocks the others, so you get bumps with flat gaps between them: half-wave rectification. Bumps with no gaps need a bridge of four diodes, and the nearly steady line needs a smoothing capacitor too.'
	},
	{
		id: 'cp-bridge-diodes',
		type: 'mc',
		difficulty: 1,
		block: 'rectifier',
		prompt: 'How many diodes does a bridge rectifier have, and how many of them conduct at any one moment?',
		choices: ['Four, with two conducting at a time', 'Four, all conducting together', 'Two, with one conducting at a time', 'Four, with one conducting at a time'],
		correct: 0,
		explain:
			'A bridge has four diodes. In each half-cycle one pair steers the current into the top of the load and the other pair is reverse-biased. Next half-cycle the pairs swap. So two conduct at a time, and both halves of the AC are used.'
	},
	{
		id: 'cp-bridge-loss',
		type: 'mc',
		difficulty: 2,
		block: 'rectifier',
		prompt: 'Roughly how much voltage is lost across the diodes of a silicon bridge rectifier?',
		choices: ['About 0.7 V', 'About 1.4 V', 'About 2.1 V', 'About 2.8 V'],
		correct: 1,
		keepOrder: true,
		explain:
			'In each half-cycle the current passes through two diodes in series, and each keeps about 0.7 V: 1.4 V in all. It isn’t 2.8 V, because only two of the four conduct at a time. A single-diode half-wave rectifier loses just 0.7 V.'
	},

	// ── smoothing, regulation, switch-mode ───────────────────────────────
	{
		id: 'cp-smoothing-cap',
		type: 'mc',
		difficulty: 1,
		block: 'smoothing-regulation',
		prompt: 'What does the smoothing (reservoir) capacitor in a power supply do?',
		choices: [
			'Charges up on each peak and feeds the load in between, reducing the ripple',
			'Turns the AC into DC',
			'Steps the mains voltage down',
			'Blocks DC so that only AC reaches the radio'
		],
		correct: 0,
		explain:
			'The rectifier gives bumps with dips between them. The capacitor fills up at the top of every bump and then supplies the load while the bump falls away, so the voltage only sags a little (the ripple) before the next top-up. Rectifying is the diodes’ job, and stepping down is the transformer’s.'
	},
	{
		id: 'cp-ripple-freq',
		type: 'gen',
		difficulty: 2,
		block: 'smoothing-regulation',
		generate: (r) => {
			const f = 50;
			const half = r.chance(0.5);
			const ans = half ? f : 2 * f;
			return {
				type: 'numeric',
				prompt: `A power supply runs from ${f} Hz mains and uses ${half ? 'a single diode (a half-wave rectifier)' : 'a bridge rectifier'}. What is the frequency of the ripple on its output? Answer in Hz.`,
				answer: ans,
				unit: 'Hz',
				distractors: [half ? 2 * f : f, f / 2, 4 * f],
				explain: half
					? `A single diode passes one bump per cycle, so the capacitor is topped up ${f} times a second: the ripple is at ${f} Hz. A bridge would use both halves and double it to ${2 * f} Hz.`
					: `A bridge passes both halves of every cycle: two bumps per cycle, so the capacitor is topped up ${2 * f} times a second and the ripple is at ${2 * f} Hz. A single diode would give only ${f} Hz, and is harder to smooth.`
			};
		}
	},
	{
		id: 'cp-cap-peak',
		type: 'gen',
		difficulty: 3,
		block: 'smoothing-regulation',
		generate: (r) => {
			const V = r.pick([6, 8, 9, 10]);
			const pk = sig(1.414 * V, 3);
			const ans = sig(pk - 1.4, 3);
			return {
				type: 'numeric',
				prompt: `A transformer gives ${V} V rms into a bridge rectifier with a large smoothing capacitor and almost no load. Roughly what DC voltage does the capacitor charge to? Answer in V.`,
				answer: ans,
				unit: 'V',
				tolerance: 0.04,
				distractors: [V, pk, sig(V - 1.4, 3)],
				explain: `With almost no load, the capacitor charges right up to the peak of the AC: 1.414 × ${V} = ${pk} V. Two diodes conduct in a bridge, losing about 1.4 V, so it reaches about ${pk} − 1.4 = ${ans} V. ${V} V is the rms value; the capacitor sees the peaks.`
			};
		}
	},
	{
		id: 'cp-regulator-job',
		type: 'gen',
		difficulty: 1,
		block: 'smoothing-regulation',
		generate: (r) =>
			r.chance(0.5)
				? {
						type: 'mc',
						prompt: 'What is the job of the voltage regulator (stabiliser) in a power supply?',
						choices: [
							'Holds the output voltage steady when the mains or the load current changes',
							'Turns the AC into DC',
							'Steps 230 V down to a lower voltage',
							'Stores energy between the peaks of the rectified AC'
						],
						correct: 0,
						explain:
							'Without a regulator, the output follows the mains up and down and sags when the radio starts to transmit. The regulator holds it at, say, 13.8 V whatever happens, as long as it has a few volts of headroom. Storing energy between the peaks is the smoothing capacitor’s job.'
					}
				: {
						type: 'mc',
						prompt: 'Which of these could you use to build a simple voltage regulator?',
						choices: [
							'A Zener diode and a transistor (or a ready-made regulator IC)',
							'A transformer and a fuse',
							'Two LEDs in series',
							'A photodiode and a smoothing capacitor'
						],
						correct: 0,
						explain:
							'The Zener holds a steady reference voltage, and a transistor passes the big current the radio needs while following that reference. Regulator ICs put the same idea, and more, on one chip. A transformer only changes AC voltage, a fuse only protects, and LEDs and photodiodes are about light.'
					}
	},
	{
		id: 'cp-smps-why',
		type: 'mc',
		difficulty: 2,
		block: 'smoothing-regulation',
		prompt: 'Why can a switched-mode power supply be much smaller and lighter than a linear one of the same power?',
		choices: [
			'It works at tens or hundreds of kHz instead of 50 Hz, and a transformer for a high frequency can be tiny',
			'It uses a big resistor instead of a transformer',
			'It uses a bigger smoothing capacitor instead of a regulator',
			'It runs from DC, which needs no transformer at all'
		],
		correct: 0,
		explain:
			'A transformer’s size depends on its frequency: at 50 Hz it needs a heavy iron core, at 100 kHz a thumb-sized ferrite one carries the same power. A switched-mode supply chops the mains at a high frequency before transforming it. A resistor would just waste the power as heat.'
	},
	{
		id: 'cp-smps-noise',
		type: 'mc',
		difficulty: 2,
		block: 'smoothing-regulation',
		section: 'A2',
		prompt: 'You hear a rough buzzing noise across much of the HF band. It stops the moment you unplug your phone charger. What is the most likely cause?',
		choices: [
			'The charger’s switched-mode circuit is radiating RF noise',
			'The charger is overloading your radio’s power supply',
			'Mains hum at 50 Hz is leaking into the loudspeaker',
			'The phone transmits on the HF band while it charges'
		],
		correct: 0,
		explain:
			'Cheap switched-mode chargers and LED lamp supplies switch very fast, and the harmonics of that switching spread across the radio bands unless they are well filtered and shielded. Unplugging suspects one at a time while you listen is the classic way to find them. 50 Hz hum is a low audio note, not noise across HF.'
	},

	// ── amplifiers ───────────────────────────────────────────────────────
	{
		id: 'cp-gain-ratio',
		type: 'gen',
		difficulty: 2,
		block: 'amplifiers',
		generate: (r) => {
			const [Pin, Pout] = r.pick([
				[2, 50],
				[5, 100],
				[0.5, 25],
				[1, 40],
				[25, 400],
				[4, 100]
			]);
			const ans = Pout / Pin;
			return {
				type: 'numeric',
				prompt: `An amplifier turns ${Pin} W of input into ${Pout} W of output. What is its power gain, as a plain number (how many times bigger)?`,
				answer: ans,
				unit: '',
				distractors: [Pout - Pin, sig(Pin / Pout, 3), sig(10 * Math.log10(ans), 2)].filter((x) => x !== ans),
				explain: `Power gain = P<sub>out</sub> ÷ P<sub>in</sub> = ${Pout} ÷ ${Pin} = ${ans}. Gain is a ratio, “how many times”, so you divide rather than subtract (${Pout} − ${Pin} = ${Pout - Pin} W is only the extra power), and out over in, not in over out. ${num(10 * Math.log10(ans), 2)} would be the same gain in decibels, not as a plain number.`
			};
		}
	},
	{
		id: 'cp-drive-db',
		type: 'gen',
		difficulty: 2,
		block: 'amplifiers',
		generate: (r) => {
			const HOW: Record<number, string> = {
				3: '3 dB = ×2',
				6: '6 dB = 3 dB + 3 dB = ×2 × 2 = ×4',
				10: '10 dB = ×10',
				13: '13 dB = 10 dB + 3 dB = ×10 × 2 = ×20',
				20: '20 dB = 10 dB + 10 dB = ×10 × 10 = ×100'
			};
			for (;;) {
				const [dB, ratio] = r.pick([
					[3, 2],
					[6, 4],
					[10, 10],
					[13, 20],
					[20, 100]
				]);
				const out = r.pick([50, 100, 400, 1000]);
				const ans = out / ratio;
				// keep the drive realistic: from half a watt up to what a 100 W transceiver can comfortably give
				if (ans < 0.5 || ans > 50) continue;
				const wrong = [out * ratio, sig(out / dB, 3), out - dB, sig(out / 10 ** (dB / 20), 3)].filter((x) => x > 0 && x !== ans);
				return {
					type: 'numeric',
					prompt: `A power amplifier has a gain of ${dB} dB and is rated at ${out} W output. What is the most drive power you can feed it without overdriving it? Answer in W.`,
					answer: ans,
					unit: 'W',
					distractors: wrong,
					explain: `Turn the decibels into a power ratio: ${HOW[dB]}. Maximum drive = rated output ÷ gain = ${out} ÷ ${ratio} = ${num(ans)} W. Any more and the amplifier is overdriven. ${dB === 10 ? '' : `Dividing by ${dB} would treat the decibels as a plain ratio, and `}${num(out / 10 ** (dB / 20))} W comes from using the voltage rule (dB = 20 × log) on a power gain.`
				};
			}
		}
	},
	{
		id: 'cp-efficiency',
		type: 'gen',
		difficulty: 3,
		block: 'amplifiers',
		generate: (r) => {
			const [V, I, Pout] = r.pick([
				// never exactly 50 %: then 100 − η would equal η
				[12.5, 20, 100],
				[50, 10, 300],
				[24, 10, 60],
				[50, 20, 800],
				[13.8, 25, 138],
				[28, 25, 455]
			]);
			const Pdc = sig(V * I, 4);
			const eff = sig((Pout / Pdc) * 100, 3);
			const wrong = [sig((Pdc / Pout) * 100, 3), sig(100 - eff, 3), sig(Pout / Pdc, 3)].filter((x) => x !== eff);
			return {
				type: 'numeric',
				prompt: `A transmitter’s power amplifier runs from ${V} V and draws ${I} A while giving ${Pout} W of RF output. What is its efficiency? Answer in %.`,
				answer: eff,
				unit: '%',
				distractors: wrong,
				explain: `DC power in = V × I = ${V} × ${I} = ${num(Pdc)} W. Efficiency = RF out ÷ DC in × 100 % = ${Pout} ÷ ${num(Pdc)} × 100 = ${eff} %. The other ${num(100 - eff)} % (${num(Pdc - Pout)} W) becomes heat, so ${num(100 - eff)} % is the share lost, not the efficiency. Dividing the other way round gives more than 100 %, which is impossible, and ${num(Pout / Pdc)} is the right ratio before it has been turned into a percentage.`
			};
		}
	},
	{
		id: 'cp-amp-characteristics',
		type: 'match',
		difficulty: 1,
		block: 'amplifiers',
		prompt: 'Match each amplifier characteristic with what it means.',
		pairs: [
			['Power gain', 'How many times bigger the output power is than the input'],
			['Linearity', 'The gain stays the same for weak and strong signals'],
			['Stability', 'It never oscillates or adds signals of its own'],
			['Efficiency', 'How much of the DC power drawn ends up as output signal'],
			['Frequency range', 'Which frequencies it can amplify']
		],
		explain:
			'Gain is the ratio out ÷ in. Linearity means a faithful, bigger copy, with no distortion. Stability means it amplifies only what you feed it, without howling or oscillating. Efficiency compares output with the DC power drawn; the rest becomes heat. Frequency range says where it works: an HF amplifier won’t work on 2 m.'
	},
	{
		id: 'cp-af-range',
		type: 'mc',
		difficulty: 1,
		block: 'amplifiers',
		prompt: 'An audio (AF) power amplifier in a voice radio only needs to cover roughly which range of frequencies?',
		choices: ['300 Hz to 3 kHz', '20 Hz to 20 kHz', '3 MHz to 30 MHz', '3 kHz to 3000 GHz'],
		correct: 0,
		explain:
			'Speech is understandable with just 300 Hz to 3 kHz, so a radio’s audio amplifier can be simpler than a music amplifier, which needs the whole 20 Hz–20 kHz of human hearing. 3–30 MHz is the HF radio range, and 3 kHz–3000 GHz is the whole radio spectrum.'
	},

	// ── classes ──────────────────────────────────────────────────────────
	{
		id: 'cp-class-conduction',
		type: 'match',
		difficulty: 1,
		block: 'classes',
		prompt: 'Match each amplifier class with how much of every cycle its transistor conducts.',
		pairs: [
			['Class A', 'The whole cycle (360°)'],
			['Class AB', 'More than half, but less than the whole cycle'],
			['Class B', 'Exactly half the cycle (180°)'],
			['Class C', 'Less than half the cycle']
		],
		explain:
			'The bias decides it. Class A is biased so high that it never switches off; class B sits right at turn-on and conducts for one half; AB is in between; class C is biased below turn-on, so only the tops of the input get through as short pulses.'
	},
	{
		id: 'cp-class-efficiency-order',
		type: 'order',
		difficulty: 2,
		block: 'classes',
		prompt: 'Put these amplifier classes in order from the least efficient to the most efficient.',
		items: ['Class A', 'Class AB', 'Class B', 'Class C'],
		explain:
			'The less of each cycle a transistor conducts, the less time it spends half-on and heating up. Class A (about 25–30 %) conducts all the time; AB (50–60 %), B (about 65 %) and C (about 80 %) conduct for less and less of each cycle. The price is linearity: C is the least linear.'
	},
	{
		id: 'cp-class-figure',
		type: 'gen',
		difficulty: 2,
		block: 'classes',
		generate: (r) => {
			const cls = r.pick(CLASSES);
			const why: Record<ClassKey, string> = {
				A: 'The output never drops to zero: the transistor conducts for the whole cycle. That is class A.',
				AB: 'The output is cut off for a short stretch of each cycle: it conducts for more than half but not all of it. That is class AB.',
				B: 'The output is a clean half-wave: current for exactly half of every cycle, none for the other half. That is class B.',
				C: 'Only short pulses come out, at the very tops of the input: less than half of each cycle. That is class C.'
			};
			return {
				type: 'mc',
				prompt: 'The dashed line is the input signal; the solid line is the amplifier’s output current. In which class is it working?',
				figure: classOutputSvg(cls, { w: 320, h: 160 }),
				choices: CLASSES.map((c) => `Class ${c}`),
				correct: CLASSES.indexOf(cls),
				keepOrder: true,
				explain: `${why[cls]} Compare how much of each cycle has output: all of it (A), most (AB), half (B) or less than half (C).`
			};
		}
	},
	{
		id: 'cp-class-efficiency',
		type: 'gen',
		difficulty: 1,
		block: 'classes',
		generate: (r) => {
			const k = r.int(0, 3);
			return {
				type: 'mc',
				prompt: `Roughly what efficiency is typical of a class ${CLASSES[k]} power amplifier?`,
				choices: CLASS_EFF,
				correct: k,
				keepOrder: true,
				explain: `Typical figures: class A 25–30 %, AB 50–60 %, B about 65 %, C about 80 %. The less of each cycle the device conducts, the less power it wastes as heat, so efficiency climbs from A to C while linearity falls.`
			};
		}
	},
	{
		id: 'cp-class-use',
		type: 'gen',
		difficulty: 3,
		block: 'classes',
		generate: (r) => {
			const cases = [
				{
					prompt:
						'You are choosing the class for an SSB transmitter’s power amplifier. The strength of an SSB signal carries your voice, and you want reasonable efficiency. Which class fits best?',
					choices: ['Class AB', 'Class C, because it is the most efficient', 'A single class-B transistor', 'Class A, because no other class is linear at all'],
					explain:
						'SSB carries the voice in its strength, so it needs a linear amplifier. Class AB is linear enough and runs at 50–60 %, which is why almost every transceiver uses it. Class C would mangle the strength; a single class-B device amplifies only half of each cycle; class A is linear but wastes most of its power as heat.'
				},
				{
					prompt: 'An amplifier will only ever amplify FM, whose strength never changes. You want the longest possible battery life. Which class fits best?',
					choices: ['Class C', 'Class A, because FM must be amplified linearly', 'Class AB, because it is the most efficient class', 'Class A, because it wastes the least power'],
					explain:
						'FM carries its message in its frequency, and its strength stays constant, so linearity doesn’t matter. Class C, at about 80 %, is the most efficient, and a tuned circuit after it rebuilds a clean sine wave. Class A is the least efficient of all.'
				},
				{
					prompt: 'A transmitter’s power amplifier only ever sends CW: a carrier switched on and off, always at full strength. Which class gives the best efficiency without spoiling the signal?',
					choices: ['Class C', 'Class A, because CW must be amplified linearly', 'Class AB, because it is the most efficient class', 'Class A, because it runs the coolest'],
					explain:
						'While the key is down, a CW signal is a constant-strength carrier, so the amplifier doesn’t need to be linear. Class C gives the best efficiency (about 80 %), with a tuned circuit at the output to restore the sine wave. Class A runs the hottest, not the coolest.'
				},
				{
					prompt: 'Which class would you choose for the audio amplifier that drives a radio’s loudspeaker, where low distortion matters most?',
					choices: ['Class A or AB', 'Class C', 'A single class-B transistor', 'Class C with a tuned circuit at its output'],
					explain:
						'Audio needs a faithful copy, so the amplifier must be linear: class A, or AB for better efficiency. Class C chops the wave into pulses, and a tuned circuit can only rebuild a single frequency, not speech. A single class-B transistor would throw away half of every cycle.'
				}
			];
			const c = r.pick(cases);
			return { type: 'mc', prompt: c.prompt, choices: c.choices, correct: 0, explain: c.explain };
		}
	},
	{
		id: 'cp-class-c-modes',
		type: 'gen',
		difficulty: 2,
		block: 'classes',
		generate: (r) => {
			const why =
				'Class C mangles a signal’s strength, so it suits only signals whose strength stays constant while they are sent: FM, CW (full carrier or nothing), and data modes that send one steady tone at a time, such as RTTY, WSPR and FT8 (which must still be kept free of intermodulation). AM and SSB carry their message in their strength, so they need a linear amplifier: class A, AB or B push-pull.';
			if (r.chance(0.5))
				return {
					type: 'mc',
					prompt: 'A class C power amplifier is very efficient but not linear. Which group of signals can it amplify without spoiling them?',
					choices: ['FM, CW, RTTY and FT8', 'AM and SSB', 'Every mode, including AM and SSB', 'None: class C is only used for audio'],
					correct: 0,
					explain: why
				};
			const right = r.pick(['SSB voice', 'AM voice']);
			const { choices, correct } = choicesFrom(r, right, ['FM voice', 'CW', 'RTTY', 'FT8']);
			return { type: 'mc', prompt: 'Which of these signals would a class C amplifier spoil?', choices, correct, explain: why };
		}
	},

	// ── distortion ───────────────────────────────────────────────────────
	{
		id: 'cp-overdrive-effect',
		type: 'mc',
		difficulty: 1,
		block: 'distortion',
		prompt: 'What happens when a power amplifier is overdriven (fed more input than its rating allows)?',
		choices: [
			'Its peaks flatten, creating harmonics and intermodulation, and its output transistors can be damaged',
			'It gives more clean power than its rating, with no side effects',
			'Its gain rises, so it becomes more linear',
			'Nothing, as long as the ALC is switched on'
		],
		correct: 0,
		explain:
			'Past its rating the amplifier can’t follow the peaks any more, so they flatten. A flattened wave contains new frequencies: harmonics far away and intermodulation products right beside your signal. The finals run hot and can fail. ALC helps, but it can’t rescue grossly excessive drive.'
	},
	{
		id: 'cp-imd-def',
		type: 'mc',
		difficulty: 2,
		block: 'distortion',
		prompt: 'What is intermodulation distortion (IMD) in an amplifier?',
		choices: [
			'New frequencies made when two or more signals mix in a non-linear stage, such as 2f₁ − f₂',
			'Exact multiples of one signal’s frequency, such as 2f and 3f',
			'A hum at the mains frequency from the power supply',
			'The slow rise and fall in strength of a distant signal'
		],
		correct: 0,
		explain:
			'When two or more frequencies pass through a stage that isn’t perfectly linear, they mix and make new ones. The troublesome third-order products, 2f₁ − f₂ and 2f₂ − f₁, land right beside the wanted signal. Exact multiples are harmonics; slow changes in strength are fading.'
	},
	{
		id: 'cp-imd-product',
		type: 'gen',
		difficulty: 3,
		block: 'distortion',
		generate: (r) => {
			const [f1, f2] = r.pick([
				[7040, 7043],
				[14200, 14202],
				[3700, 3703],
				[21150, 21153],
				[145000, 145025]
			]);
			const low = 2 * f1 - f2;
			const high = 2 * f2 - f1;
			const right = r.chance(0.5) ? low : high;
			const { choices, correct } = choicesFrom(r, mhz(right), [mhz(f1 + f2), mhz(2 * f1), mhz(3 * f1 - 2 * f2)]);
			return {
				type: 'mc',
				prompt: `Two signals, on ${mhz(f1)} and ${mhz(f2)}, pass through an amplifier that is being overdriven. Which of these is a third-order intermodulation product?`,
				choices,
				correct,
				explain: `The third-order products are at 2f₁ − f₂ = ${mhz(low)} and 2f₂ − f₁ = ${mhz(high)}: right beside the two signals, one more ${f2 - f1} kHz step out on each side. ${mhz(f1 + f2)} is f₁ + f₂, a second-order product far away; ${mhz(2 * f1)} is the second harmonic of f₁; ${mhz(3 * f1 - 2 * f2)} is 3f₁ − 2f₂, a fifth-order product, one step further out again.`
			};
		}
	},
	{
		id: 'cp-lpf-imd',
		type: 'mc',
		difficulty: 3,
		block: 'distortion',
		prompt: 'An overdriven transmitter produces both harmonics and intermodulation products. You fit a low-pass filter to its output. What does the filter cure?',
		choices: [
			'The harmonics, but not the intermodulation products beside the signal',
			'Both the harmonics and the intermodulation products',
			'The intermodulation products, but not the harmonics',
			'Neither: filters only work in receivers'
		],
		correct: 0,
		explain:
			'Harmonics sit at 2f, 3f and so on, far above the signal, so a low-pass filter can block them and pass your signal. Intermodulation products land a few kHz either side of the signal, inside the filter’s passband, so they go straight through. The only cure for them is to stop overdriving.'
	},
	{
		id: 'cp-alc',
		type: 'gen',
		difficulty: 2,
		block: 'distortion',
		generate: (r) =>
			r.chance(0.5)
				? {
						type: 'mc',
						prompt: 'What does ALC (automatic level control) do in a transmitter?',
						choices: [
							'Turns the drive down automatically when the amplifier nears its maximum output',
							'Keeps the received audio at a steady volume',
							'Tunes the antenna automatically',
							'Holds the power supply at 13.8 V'
						],
						correct: 0,
						explain:
							'ALC is feedback from the power amplifier: as the output approaches its limit, it reduces the drive to stop the amplifier being overdriven. Keeping received audio steady is the receiver’s AGC; tuning the antenna is an ATU’s job; holding 13.8 V is the regulator’s.'
					}
				: {
						type: 'mc',
						prompt: 'A transmitter’s ALC is working, but the operator has turned the microphone gain far too high. What comes out?',
						choices: [
							'A distorted signal: ALC can’t rescue grossly excessive drive, and a poor ALC can even add distortion',
							'A clean signal: the ALC removes all the distortion',
							'Twice the rated power, cleanly',
							'Nothing: the ALC switches the transmitter off'
						],
						correct: 0,
						explain:
							'ALC turns the drive down as the output nears its limit, but with far too much drive the strongest parts of the signal still get squashed, so the output stays distorted. A badly designed ALC can make it worse. The cure is the right microphone gain (or audio level for data modes), so the ALC barely moves.'
					}
	}
]);
