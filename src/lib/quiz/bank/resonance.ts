import { defineBank, choicesFrom } from './define';
import { sig, num, plain } from '../format';
import { wavesSvg, WAVE_A, WAVE_B } from '../../waves/wave';
import { partSymbolSvg, ladderSvg, responseSketchSvg, type SymbolKind } from '../../circuits/resonance-draw';
import type { Board } from '../../circuits/resonance-math';

const PI = 3.14;
/** Pretty value with unit: 0.000002 H → "2 µH" style is done by hand below; this just trims float noise. */
const t = (v: number, d = 3) => num(sig(v, d), d);

export default defineBank('resonance', 'A4', [
	// ── inductors ────────────────────────────────────────────────────────
	{
		id: 'rc-inductor-field',
		type: 'mc',
		difficulty: 1,
		block: 'inductor',
		prompt: 'A coil (inductor) stores energy in:',
		choices: ['A magnetic field, in and around the coil', 'An electric field between two plates', 'A chemical reaction, like a battery', 'The heat of its wire'],
		correct: 0,
		explain:
			'Current in a coil makes a magnetic field, and that field holds the energy. Two plates with an electric field between them is a capacitor. A battery stores chemical energy, and heat is energy lost in resistance, not stored.'
	},
	{
		id: 'rc-inductance-increase',
		type: 'gen',
		difficulty: 1,
		block: 'inductor',
		generate: (r) => {
			const up = ['Winding more turns on it', 'Making the coil wider (a bigger diameter)', 'Pushing the turns closer together', 'Putting a ferrite rod inside it'];
			const down = ['Spreading the turns further apart', 'Using fewer turns', 'Putting a brass slug inside it', 'Making the coil narrower (a smaller diameter)'];
			const raise = r.chance(0.6);
			const correct = r.pick(raise ? up : down);
			return {
				type: 'mc',
				prompt: raise ? 'Which change would <b>increase</b> the inductance of a coil?' : 'Which change would make the inductance of a coil <b>smaller</b>?',
				...choicesFrom(r, correct, raise ? down : up),
				explain:
					'More turns, a wider coil, turns packed closer together and a ferrite core all raise the inductance. Fewer turns, a narrower coil, spreading the turns out and a brass core all lower it. Brass is the surprise: at radio frequencies it pushes the coil’s field out instead of helping it.'
			};
		}
	},
	{
		id: 'rc-back-emf',
		type: 'mc',
		difficulty: 2,
		block: 'inductor',
		prompt: 'What does the back emf in a coil do?',
		choices: [
			'It opposes any change in the current through the coil',
			'It helps the current grow faster',
			'It is the voltage left on the coil after it is disconnected',
			'It is the voltage lost in the resistance of the wire'
		],
		correct: 0,
		explain:
			'A changing current makes a changing magnetic field, which makes a voltage in the coil that pushes against the change, as if the coil wanted the current to stay as it is. It never helps the change. Holding a voltage after disconnection is what a charged capacitor does, and wire resistance is a different, steady loss.'
	},
	{
		id: 'rc-inductor-dc',
		type: 'gen',
		difficulty: 2,
		block: 'inductor',
		generate: (r) =>
			r.chance(0.5)
				? {
						type: 'mc',
						prompt: 'A coil is connected to a battery through a switch. What does the current do after the switch is closed?',
						choices: [
							'It rises gradually to a steady value, then the coil no longer opposes it',
							'A quick burst flows, then the current stops completely',
							'No current flows at all, because a coil blocks DC',
							'It keeps rising and falling for as long as the switch is closed'
						],
						correct: 0,
						explain:
							'At switch-on the back emf holds the current back, so it climbs gradually. Once it is steady nothing is changing, so the coil is just a piece of wire. A burst that then stops is how a capacitor behaves on DC. Rising and falling would need AC.'
					}
				: {
						type: 'mc',
						prompt: 'A coil called an <b>RF choke</b> is fitted in the wire that brings DC power to a radio-frequency circuit. What does it do?',
						choices: [
							'It lets the DC through but blocks the RF',
							'It blocks the DC but lets the RF through',
							'It blocks both the DC and the RF',
							'It turns the RF into DC'
						],
						correct: 0,
						explain:
							'On steady DC a coil is just a piece of wire, so the supply gets through. RF reverses millions of times a second, so the coil’s back emf fights it all the time and holds it back: that is what “choke” means. Blocking DC while passing RF is what a capacitor does, and turning AC into DC is a rectifier’s job.'
					}
	},

	// ── capacitors ───────────────────────────────────────────────────────
	{
		id: 'rc-cap-increase',
		type: 'gen',
		difficulty: 1,
		block: 'capacitor',
		generate: (r) => {
			const up = ['Using bigger plates', 'Moving the plates closer together', 'Putting mica between the plates instead of air'];
			const down = ['Moving the plates further apart', 'Using smaller plates', 'Replacing the mica between the plates with air', 'Putting a thicker layer of the same insulator between the plates'];
			const neutral = ['Raising the voltage across it'];
			const raise = r.chance(0.6);
			const correct = r.pick(raise ? up : down);
			return {
				type: 'mc',
				prompt: raise ? 'Which change would <b>increase</b> the capacitance of a capacitor?' : 'Which change would make the capacitance of a capacitor <b>smaller</b>?',
				...choicesFrom(r, correct, [...(raise ? down : up), ...neutral]),
				explain:
					'Capacitance goes up with bigger plates, plates closer together, and a dielectric with a higher dielectric constant (mica beats air). A thicker insulator means the plates are further apart, so less capacitance. The voltage you apply does not change the capacitance at all; it only has to stay below the working voltage.'
			};
		}
	},
	{
		id: 'rc-electrolytic',
		type: 'mc',
		difficulty: 1,
		block: 'capacitor',
		prompt: 'What is special about an electrolytic capacitor?',
		choices: [
			'It is polarised: it must be connected the right way round, and too much voltage damages it',
			'It uses air as its dielectric, so it suits high-voltage tuning',
			'It has no maximum working voltage',
			'Its value can be changed by turning a knob'
		],
		correct: 0,
		explain:
			'Electrolytics pack a large capacitance into a small can, but they have a + and a − lead. Connected backwards or over-volted they are damaged, sometimes violently. Air-spaced and variable capacitors are different types, and every capacitor has a maximum working voltage.'
	},
	{
		id: 'rc-stored-charge',
		type: 'mc',
		difficulty: 2,
		block: 'capacitor',
		section: 'A1',
		prompt: 'A mains power supply has just been unplugged. Why should you still be careful before touching anything inside it?',
		choices: [
			'Its large capacitors can hold a dangerous charge for a long time after switch-off',
			'Its transformer keeps making a voltage while it is still warm',
			'Its wiring picks up mains voltage through the air',
			'Its coils keep a current flowing for several minutes'
		],
		correct: 0,
		explain:
			'A capacitor keeps its charge until something discharges it, which can take minutes or much longer. Many supplies have bleeder resistors to drain them, but never assume they worked. A coil’s current dies away almost instantly once the circuit is broken; it cannot keep flowing for minutes.'
	},
	{
		id: 'rc-cap-dc',
		type: 'mc',
		difficulty: 2,
		block: 'capacitor',
		prompt: 'A capacitor is connected to a battery and left connected. Once the first moment has passed, what current flows through it?',
		choices: [
			'Only a tiny leakage current that creeps through the dielectric',
			'A steady current set by the battery voltage, as in a resistor',
			'None at first, then a current that slowly rises to a steady value',
			'A current that keeps reversing direction'
		],
		correct: 0,
		explain:
			'At switch-on a quick burst of current charges the plates, and it stops once the capacitor’s voltage matches the battery’s: a capacitor blocks DC. No insulator is perfect, though, so a tiny leakage current still creeps through the dielectric. A current that starts at zero and slowly rises is what a coil does, and a current that keeps reversing needs AC.'
	},
	{
		id: 'rc-symbol-id',
		type: 'gen',
		difficulty: 1,
		block: 'capacitor',
		generate: (r) => {
			const SYMS: { k: SymbolKind; name: string; why: string }[] = [
				{ k: 'coil', name: 'A fixed coil (inductor)', why: 'a row of humps means a coil' },
				{ k: 'coil-core', name: 'A coil with a ferrite core', why: 'straight lines alongside the humps mean a core inside the coil' },
				{ k: 'coil-var', name: 'A variable coil', why: 'an arrow through a coil means it can be adjusted' },
				{ k: 'cap', name: 'A fixed capacitor', why: 'two parallel plates mean a capacitor' },
				{ k: 'cap-var', name: 'A variable capacitor', why: 'an arrow through the plates means it can be adjusted' },
				{ k: 'cap-pol', name: 'A polarised (electrolytic) capacitor', why: 'one curved plate and a + sign mean it must go the right way round' }
			];
			const s = r.pick(SYMS);
			const isCoil = s.k.startsWith('coil');
			const siblings = SYMS.filter((x) => x !== s && x.k.startsWith('coil') === isCoil).map((x) => x.name);
			const other = SYMS.filter((x) => x.k.startsWith('coil') !== isCoil && !x.k.endsWith('pol')).map((x) => x.name);
			return {
				type: 'mc',
				prompt: 'What does this circuit symbol show?',
				figure: partSymbolSvg(s.k, 170, 64),
				choices: [s.name, ...siblings, r.pick(other)],
				correct: 0,
				explain: `It is ${s.name.toLowerCase()}: ${s.why}. In short, humps mean a coil, parallel plates a capacitor, and an arrow through a symbol means it can be adjusted.`
			};
		}
	},
	{
		id: 'rc-dielectric',
		type: 'gen',
		difficulty: 2,
		block: 'capacitor',
		generate: (r) => {
			const CH = ['Air, with wide gaps between the vanes', 'Electrolytic (metal oxide)', 'Silvered mica', 'High-capacitance (hi-k) ceramic'];
			const [job, correct, why] = r.pick<[string, number, string]>([
				[
					'a variable capacitor in an antenna tuning unit, which must survive high voltages',
					0,
					'Air-spaced vanes can be turned to tune, and wide gaps stop high voltages from sparking across.'
				],
				[
					'a very large capacitor (thousands of microfarads) to smooth a power supply',
					1,
					'Only electrolytics pack that much capacitance into a small can. They are polarised and no good for RF tuning.'
				],
				[
					'a small capacitor that must keep a very stable value in an RF tuned circuit',
					2,
					'Mica (and stable ceramic types) hardly change with temperature and waste very little energy at RF.'
				]
			]);
			return {
				type: 'mc',
				prompt: `Which kind of capacitor would you choose for ${job}?`,
				choices: CH,
				correct,
				explain: `${CH[correct]}. ${why} High-capacitance (hi-k) ceramic packs a lot of capacitance into a small part, but its value drifts and it is lossy: it is not suitable for RF work.`
			};
		}
	},

	// ── combining ────────────────────────────────────────────────────────
	{
		id: 'rc-l-combo',
		type: 'gen',
		difficulty: 2,
		block: 'combining',
		generate: (r) => {
			if (r.chance(0.5)) {
				const vals = r.pick([
					[4.7, 10],
					[2.2, 3.3, 4.7],
					[12, 33],
					[1, 2.2, 6.8],
					[15, 39]
				]);
				const ans = sig(vals.reduce((a, v) => a + v, 0), 4);
				const avg = sig(ans / vals.length, 3);
				const par = sig(1 / vals.reduce((a, v) => a + 1 / v, 0), 3);
				// two coils: multiplying instead of adding; three coils: leaving one out
				const slip = vals.length === 2 ? sig(vals[0] * vals[1], 3) : sig(vals[0] + vals[2], 4);
				return {
					type: 'numeric',
					prompt: `Coils of ${vals.map((v) => `${v} µH`).join(', ').replace(/, ([^,]*)$/, ' and $1')} are connected in series, far apart so their fields don’t interact. What is the total inductance? Answer in µH.`,
					answer: ans,
					unit: 'µH',
					distractors: [par, avg, slip].filter((x) => x !== ans),
					explain: `Coils in series add up, just like resistors: ${vals.join(' + ')} = ${t(ans, 4)} µH. The total is bigger than the largest coil. ${t(par)} µH would be the parallel answer, and averaging (${t(avg)} µH) is not the rule for anything.`
				};
			}
			const [a, b] = r.pick([
				[30, 60],
				[10, 40],
				[15, 15],
				[12, 24],
				[100, 150]
			]);
			const ans = sig((a * b) / (a + b), 4);
			const inv = sig(1 / a + 1 / b, 3);
			return {
				type: 'numeric',
				prompt: `A ${a} µH coil and a ${b} µH coil are connected in parallel, far apart so their fields don’t interact. What is the total inductance? Answer in µH.`,
				answer: ans,
				unit: 'µH',
				distractors: [a + b, inv, (a + b) / 2, sig(a * b, 4)].filter((x) => x !== ans),
				explain: `Coils in parallel combine like resistors in parallel. Product over sum: (${a} × ${b}) ÷ (${a} + ${b}) = ${a * b} ÷ ${a + b} = ${t(ans)} µH, smaller than the smaller coil. With the other formula, 1 ÷ ${a} + 1 ÷ ${b} = ${t(inv)}, and that is 1/L: flip it (1 ÷ ${t(inv)}) to get L. Adding them (${a + b} µH) is the series answer.`
			};
		}
	},
	{
		id: 'rc-c-series',
		type: 'gen',
		difficulty: 3,
		block: 'combining',
		generate: (r) => {
			// [first, second] as shown, both in pF for the maths, and the unit to answer in
			const [c1, c2, show1, show2, unit] = r.pick<[number, number, string, string, 'pF' | 'nF']>([
				[100, 400, '100 pF', '400 pF', 'pF'],
				[10000, 40000, '10 nF', '40 nF', 'nF'],
				[1000, 1000, '1 nF', '1000 pF', 'pF'],
				[220, 220, '220 pF', '220 pF', 'pF'],
				[200, 300, '200 pF', '300 pF', 'pF'],
				[2200, 2200, '2.2 nF', '2.2 nF', 'nF'],
				[47000, 47000, '47 nF', '47 nF', 'nF'],
				[30, 60, '30 pF', '60 pF', 'pF']
			]);
			const k = unit === 'nF' ? 1000 : 1;
			const ans = sig((c1 * c2) / (c1 + c2) / k, 3);
			const sum = sig((c1 + c2) / k, 3);
			const mixed = show1.slice(-2) !== show2.slice(-2);
			const inv = sig(k / c1 + k / c2, 3);
			// mixed units: using the shown numbers (1 and 1000) without converting
			const n1 = parseFloat(show1);
			const n2 = parseFloat(show2);
			const slip = sig((n1 * n2) / (n1 + n2), 3);
			return {
				type: 'numeric',
				prompt: `A ${show1} capacitor and a ${show2} capacitor are connected in series. What is the total capacitance? Answer in ${unit}.`,
				answer: ans,
				unit,
				distractors: [...(mixed ? [slip] : []), sum, inv, sig(sum / 2, 3)].filter((x) => x !== ans),
				explain: `Capacitors in series work like resistors in <i>parallel</i>: product over sum. ${mixed ? `First put both in the same unit: ${show1} = ${c1} pF. ` : ''}(${plain(c1 / k)} × ${plain(c2 / k)}) ÷ (${plain(c1 / k)} + ${plain(c2 / k)}) = ${t(ans)} ${unit}, smaller than either capacitor. Adding them (${t(sum)} ${unit}) is the parallel answer. With the 1/C formula, 1 ÷ ${plain(c1 / k)} + 1 ÷ ${plain(c2 / k)} = ${t(inv)} is 1/C: flip it to get C.${mixed ? ` Using 1 and 1000 without converting gives ${t(slip)} pF.` : ''}`
			};
		}
	},
	{
		id: 'rc-c-parallel',
		type: 'gen',
		difficulty: 1,
		block: 'combining',
		generate: (r) => {
			const [vals, shows, unit] = r.pick<[number[], string[], 'pF' | 'nF']>([
				[[100, 220], ['100 pF', '220 pF'], 'pF'],
				[[47, 100, 330], ['47 pF', '100 pF', '330 pF'], 'pF'],
				[[1000, 470], ['1 nF', '470 pF'], 'pF'],
				[[10, 22], ['10 nF', '22 nF'], 'nF'],
				[[150, 150, 150], ['150 pF', '150 pF', '150 pF'], 'pF'],
				[[2.2, 4.7], ['2.2 nF', '4.7 nF'], 'nF']
			]);
			const ans = sig(vals.reduce((a, v) => a + v, 0), 4);
			const ser = sig(1 / vals.reduce((a, v) => a + 1 / v, 0), 3);
			const mixed = shows.some((s) => s.endsWith('nF')) && unit === 'pF';
			// mixed units: adding the shown numbers (1 + 470) without converting
			const slip = mixed ? [sig(vals.reduce((a, v) => a + (v >= 1000 ? v / 1000 : v), 0), 4)] : [];
			const avg = sig(ans / vals.length, 3);
			const partial = sig(vals[0] + vals[1], 4);
			return {
				type: 'numeric',
				prompt: `Capacitors of ${shows.join(', ').replace(/, ([^,]*)$/, ' and $1')} are connected in parallel. What is the total capacitance? Answer in ${unit}.`,
				answer: ans,
				unit,
				distractors: [ser, ...slip, avg, Math.max(...vals), partial].filter((x) => x !== ans),
				explain: `Capacitors in parallel simply add up, because the plate areas add: ${vals.join(' + ')} = ${t(ans, 4)} ${unit}, bigger than the biggest one.${unit === 'pF' && shows.some((s) => s.endsWith('nF')) ? ' Convert first: 1 nF = 1000 pF.' : ''} The series rule would give ${ser} ${unit}, smaller than the smallest, which can’t be right for capacitors side by side.`
			};
		}
	},
	{
		id: 'rc-combine-estimate',
		type: 'gen',
		difficulty: 2,
		block: 'combining',
		generate: (r) => {
			const coil = r.chance(0.5);
			const series = r.chance(0.5);
			const vals = coil ? r.pick([['10 µH', '22 µH', '47 µH'], ['1 mH', '2.2 mH', '4.7 mH']]) : r.pick([['100 pF', '220 pF', '470 pF'], ['10 nF', '22 nF', '33 nF']]);
			const big = coil === series; // L in series or C in parallel → bigger than the largest
			const CH = ['Less than the smallest one', 'More than the largest one', 'Somewhere between the smallest and the largest', 'Exactly the average of the three'];
			return {
				type: 'mc',
				prompt: `Three ${coil ? 'coils' : 'capacitors'} of ${vals.join(', ')} are connected in <b>${series ? 'series' : 'parallel'}</b>. Without calculating, the total ${coil ? 'inductance' : 'capacitance'} is:`,
				choices: CH,
				correct: big ? 1 : 0,
				explain: `${coil ? 'Coils follow the resistor rules' : 'Capacitors follow the opposite rules to resistors'}: ${coil ? (series ? 'in series they add, so the total is more than the largest.' : 'in parallel the total is less than the smallest.') : series ? 'in series the gaps stack up, so the total is less than the smallest.' : 'in parallel the plate areas add, so the total is more than the largest.'} Combining never gives an average.`
			};
		}
	},

	// ── reactance ────────────────────────────────────────────────────────
	{
		id: 'rc-xl-calc',
		type: 'gen',
		difficulty: 2,
		block: 'reactance',
		generate: (r) => {
			const [L, Lshow, f, fshow] = r.pick<[number, string, number, string]>([
				[2e-6, '2 µH', 7e6, '7 MHz'],
				[10e-6, '10 µH', 3.5e6, '3.5 MHz'],
				[100e-6, '100 µH', 1e6, '1 MHz'],
				[25e-3, '25 mH', 1e3, '1 kHz'],
				[5e-6, '5 µH', 14e6, '14 MHz'],
				[1e-6, '1 µH', 28e6, '28 MHz']
			]);
			const ans = sig(2 * Math.PI * f * L, 3);
			return {
				type: 'numeric',
				prompt: `What is the reactance of a ${Lshow} coil at ${fshow}? Answer in Ω.`,
				answer: ans,
				unit: 'Ω',
				distractors: [sig(f * L, 3), sig(1 / (2 * Math.PI * f * L), 3), sig(ans * 1000, 3), sig(ans / 1000, 3)].filter((x) => x !== ans),
				explain: `X<sub>L</sub> = 2πfL with f in hertz and L in henrys: 2 × ${PI} × ${plain(f)} × ${plain(L)} ≈ ${t(ans)} Ω. Forgetting 2π gives ${t(f * L)} Ω; 1 ÷ (2πfL) is the capacitor formula, the wrong way up for a coil.`
			};
		}
	},
	{
		id: 'rc-xc-calc',
		type: 'gen',
		difficulty: 3,
		block: 'reactance',
		generate: (r) => {
			const [C, Cshow, f, fshow] = r.pick<[number, string, number, string]>([
				[100e-12, '100 pF', 7e6, '7 MHz'],
				[1e-9, '1 nF', 3.5e6, '3.5 MHz'],
				[10e-9, '10 nF', 1e6, '1 MHz'],
				[1e-6, '1 µF', 1e3, '1 kHz'],
				[47e-12, '47 pF', 14e6, '14 MHz'],
				[220e-12, '220 pF', 2e6, '2 MHz']
			]);
			const ans = sig(1 / (2 * Math.PI * f * C), 3);
			const bottom = 2 * PI * f * C;
			return {
				type: 'numeric',
				prompt: `What is the reactance of a ${Cshow} capacitor at ${fshow}? Answer in Ω.`,
				answer: ans,
				unit: 'Ω',
				distractors: [sig(1 / (f * C), 3), sig(ans * 1000, 3), sig(2 * Math.PI * f * C, 3), sig(ans / 1000, 3)].filter((x) => x !== ans),
				explain: `X<sub>C</sub> = 1 ÷ (2πfC), with f in hertz and C in farads. Bottom line first: 2 × ${PI} × ${plain(f)} × ${plain(C)} = ${plain(sig(bottom, 4))}. Then 1 ÷ ${plain(sig(bottom, 4))} ≈ ${t(ans)} Ω. Forgetting the 2π gives ${t(1 / (f * C))} Ω, and stopping at the bottom line (without dividing 1 by it) leaves a tiny ${plain(sig(bottom, 3))}. Answers 1000 times too big or small come from a prefix slip.`
			};
		}
	},
	{
		id: 'rc-reactance-trend',
		type: 'gen',
		difficulty: 1,
		block: 'reactance',
		generate: (r) => {
			const coil = r.chance(0.5);
			const [change, k] = r.pick<[string, number]>([
				['doubled', 2],
				['halved', 0.5],
				['tripled', 3]
			]);
			const WORDS: [number, string][] = [
				[2, 'It doubles'],
				[0.5, 'It halves'],
				[3, 'It triples'],
				[1 / 3, 'It falls to a third'],
				[4, 'It becomes four times bigger'],
				[0.25, 'It falls to a quarter'],
				[9, 'It becomes nine times bigger'],
				[1 / 9, 'It falls to a ninth']
			];
			const word = (x: number) => WORDS.find(([v]) => Math.abs(v - x) < 1e-9)![1];
			const verb = (x: number) => word(x).replace(/^It /, '');
			if (r.chance(0.25)) {
				return {
					type: 'mc',
					prompt: `The frequency applied to a ${coil ? 'coil' : 'capacitor'} is ${change}. What happens to its ${coil ? 'inductance' : 'capacitance'}?`,
					choices: ['Nothing: it stays the same', word(k), word(1 / k), word(k * k)],
					correct: 0,
					explain: `${coil ? 'Inductance' : 'Capacitance'} is set by how the part is built, not by the frequency. What changes is its <i>reactance</i>: ${coil ? 'a coil’s reactance follows the frequency' : 'a capacitor’s reactance goes the opposite way to the frequency'}.`
				};
			}
			const ans = coil ? k : 1 / k;
			return {
				type: 'mc',
				prompt: `The frequency applied to a ${coil ? 'coil' : 'capacitor'} is ${change}. What happens to its reactance?`,
				choices: [word(ans), word(1 / ans), 'It stays the same', word(ans * ans)],
				correct: 0,
				explain: coil
					? `X<sub>L</sub> = 2πfL: the reactance is proportional to frequency, so it changes by the same factor. Frequency ${change}: reactance ${verb(ans)}.`
					: `X<sub>C</sub> = 1 ÷ (2πfC): frequency is on the bottom, so the reactance goes the opposite way. Frequency ${change}: reactance ${verb(ans)}.`
			};
		}
	},
	{
		id: 'rc-dc-zero-hz',
		type: 'mc',
		difficulty: 2,
		block: 'reactance',
		prompt: 'Steady DC can be thought of as AC with a frequency of 0 Hz. What are the reactances of a coil and a capacitor at 0 Hz?',
		choices: [
			'Coil: zero. Capacitor: infinitely large.',
			'Coil: infinitely large. Capacitor: zero.',
			'Both are zero.',
			'Both are infinitely large.'
		],
		correct: 0,
		explain:
			'X<sub>L</sub> = 2πfL is zero when f is zero: on steady DC a coil is just a piece of wire. X<sub>C</sub> = 1 ÷ (2πfC) grows without limit as f falls to zero: a capacitor blocks DC. Swapping them is the classic slip.'
	},
	{
		id: 'rc-x-ohms-law',
		type: 'gen',
		difficulty: 2,
		block: 'reactance',
		generate: (r) => {
			const [V, X, part] = r.pick<[number, number, string]>([
				[10, 200, 'capacitor'],
				[5, 250, 'coil'],
				[12, 800, 'coil'],
				[20, 800, 'capacitor'],
				[9, 450, 'coil'],
				[6, 150, 'capacitor']
			]);
			const ans = sig((V / X) * 1000, 3);
			return {
				type: 'numeric',
				prompt: `A ${part} has a reactance of ${X} Ω at the frequency in use, and ${V} V rms is applied across it. What rms current flows? Answer in mA.`,
				answer: ans,
				unit: 'mA',
				distractors: [sig(ans / 1000, 3), sig(X / V, 3), sig(ans * 2, 3), sig(ans / 2, 3)].filter((x) => x !== ans),
				explain: `Reactance works in Ohm’s law just like resistance: I = V ÷ X = ${V} ÷ ${X} = ${plain(sig(V / X, 3))} A = ${t(ans)} mA. X ÷ V would give ${t(X / V)}, the wrong way up.`
			};
		}
	},
	{
		id: 'rc-units-match',
		type: 'match',
		difficulty: 1,
		block: 'reactance',
		prompt: 'Match each quantity to its unit.',
		pairs: [
			['Inductance', 'henry (H)'],
			['Capacitance', 'farad (F)'],
			['Reactance', 'ohm (Ω)'],
			['Frequency', 'hertz (Hz)']
		],
		explain:
			'Inductance is in henrys and capacitance in farads (both huge units, so we use µH, pF and friends). Reactance is an opposition to current, so it is measured in ohms, like resistance.'
	},

	// ── lead and lag ─────────────────────────────────────────────────────
	{
		id: 'rc-current-leads',
		type: 'mc',
		difficulty: 1,
		block: 'lead-lag',
		prompt: 'In which part does the current reach its peak a quarter of a cycle <b>before</b> the voltage across it?',
		choices: ['A capacitor', 'A coil', 'A resistor', 'A series LC circuit at resonance'],
		correct: 0,
		explain:
			'In a capacitor the current leads the voltage by 90°: charge has to flow in before the voltage can build up. In a coil the current lags by 90°. A resistor, and a tuned circuit at resonance, keep current and voltage in step. Memory aid: CIVIL.'
	},
	{
		id: 'rc-phase-which',
		type: 'gen',
		difficulty: 1,
		block: 'lead-lag',
		generate: (r) => {
			const CH = ['The current lags the voltage by 90°', 'The current leads the voltage by 90°', 'Current and voltage are in phase', 'Current and voltage are 180° apart'];
			const [part, correct] = r.pick<[string, number]>([
				['an ideal coil', 0],
				['an ideal capacitor', 1],
				['a resistor', 2]
			]);
			return {
				type: 'mc',
				prompt: `An AC voltage is applied to ${part}. Which is true?`,
				choices: CH,
				correct,
				explain: 'CIVIL: in a <b>C</b>apacitor, <b>I</b> leads <b>V</b>; <b>V</b> leads <b>I</b> in an inductor (<b>L</b>), so there the current lags. A resistor keeps them in step. 180° apart (antiphase) does not happen in any single one of these parts.'
			};
		}
	},
	{
		id: 'rc-phase-figure',
		type: 'gen',
		difficulty: 2,
		block: 'lead-lag',
		generate: (r) => {
			const lags = r.chance(0.5);
			const figure = wavesSvg(
				[
					{ stroke: WAVE_A, label: 'V' },
					{ stroke: WAVE_B, dash: '8 5', label: 'I', amp: 0.75, phase: lags ? -90 : 90 }
				],
				{ cycles: 1, width: 460, height: 170, maxWidth: 420, label: 'Voltage V (solid) and current I (dashed) on an oscilloscope' }
			);
			return {
				type: 'mc',
				prompt: 'The trace shows the voltage across a part (V, solid) and the current through it (I, dashed). Which part could it be?',
				figure,
				choices: ['A coil', 'A capacitor', 'A resistor', 'A series LC circuit at resonance'],
				correct: lags ? 0 : 1,
				explain: lags
					? 'Follow the peaks: V peaks at 90°, I only at 180°, a quarter-cycle later. The current lags, so it is a coil (V leads I in L: CIVIL). A resistor or a resonant circuit would keep them in step.'
					: 'Follow the peaks: I peaks at 0°, a quarter-cycle before V at 90°. The current leads, so it is a capacitor (in C, I leads V: CIVIL). A resistor or a resonant circuit would keep them in step.'
			};
		}
	},
	{
		id: 'rc-lag-time',
		type: 'gen',
		difficulty: 3,
		block: 'lead-lag',
		generate: (r) => {
			const [f, fshow, unit] = r.pick<[number, string, 'ms' | 'µs']>([
				[100, '100 Hz', 'ms'],
				[250, '250 Hz', 'ms'],
				[1000, '1 kHz', 'µs'],
				[2000, '2 kHz', 'µs'],
				[5000, '5 kHz', 'µs'],
				[10000, '10 kHz', 'µs']
			]);
			const k = unit === 'ms' ? 1e3 : 1e6;
			const T = (1 / f) * k;
			const ans = sig(T / 4, 3);
			return {
				type: 'numeric',
				prompt: `A ${fshow} AC voltage is applied to a coil. How long after the voltage peaks does the current reach its peak? Answer in ${unit}.`,
				answer: ans,
				unit,
				distractors: [sig(T / 2, 3), sig(T, 3), sig(T / 8, 3), sig(ans * 1000, 3)].filter((x) => x !== ans),
				explain: `In a coil the current lags by 90°, a quarter of a cycle. One cycle at ${fshow} lasts T = 1 ÷ ${f} s = ${t(T)} ${unit}, so the delay is ${t(T)} ÷ 4 = ${t(ans)} ${unit}. Half a cycle (${t(T / 2)} ${unit}) would be 180°.`
			};
		}
	},

	// ── resonance and impedance ──────────────────────────────────────────
	{
		id: 'rc-net-reactance',
		type: 'gen',
		difficulty: 2,
		block: 'resonance',
		generate: (r) => {
			const [xL, xC] = r.pick([
				[85, 120],
				[150, 90],
				[40, 95],
				[210, 130],
				[60, 25],
				[300, 340]
			]);
			const x = xL - xC;
			const kind = x > 0 ? 'inductive' : 'capacitive';
			const other = x > 0 ? 'capacitive' : 'inductive';
			const d = Math.abs(x);
			return {
				type: 'mc',
				prompt: `At one frequency a coil has ${xL} Ω of reactance and the capacitor in series with it has ${xC} Ω. What is the total reactance?`,
				choices: [`${d} Ω, ${kind}`, `${d} Ω, ${other}`, `${xL + xC} Ω, ${kind}`, `${xL + xC} Ω, ${other}`],
				correct: 0,
				explain: `They pull opposite ways, so subtract: X = X<sub>L</sub> − X<sub>C</sub> = ${xL} − ${xC} = ${x > 0 ? '+' : '−'}${d} Ω. ${x > 0 ? 'Positive means more coil than capacitor: inductive.' : 'Negative means more capacitor than coil: capacitive.'} Adding them (${xL + xC} Ω) is the trap.`
			};
		}
	},
	{
		id: 'rc-resonance-meaning',
		type: 'mc',
		difficulty: 1,
		block: 'resonance',
		prompt: 'In radio, what does it mean when we say a circuit containing a coil and a capacitor is <b>resonant</b>?',
		choices: [
			'Its inductive and capacitive reactances are equal, so they cancel and leave no reactance',
			'Its resistance has fallen to zero',
			'Its inductance in henrys equals its capacitance in farads',
			'No current can flow through it'
		],
		correct: 0,
		explain:
			'At resonance X<sub>L</sub> = X<sub>C</sub>, so the total reactance X<sub>L</sub> − X<sub>C</sub> is zero. Only resistance is left, and every real circuit has some. Henrys and farads are different units, so “L equals C” means nothing.'
	},
	{
		id: 'rc-res-trend',
		type: 'gen',
		difficulty: 2,
		block: 'resonance',
		generate: (r) => {
			const part = r.pick(['coil', 'capacitor']);
			const what = part === 'coil' ? 'inductance' : 'capacitance';
			if (r.chance(0.5)) {
				const up = r.chance(0.5);
				const CH = ['It goes down', 'It goes up', 'It stays the same', 'The circuit can no longer resonate'];
				return {
					type: 'mc',
					prompt: `In a tuned circuit, the ${part} is swapped for one with <b>${up ? 'more' : 'less'}</b> ${what}. What happens to the resonant frequency?`,
					choices: CH,
					correct: up ? 0 : 1,
					explain: `The resonant frequency depends on both L and C, and goes the opposite way to either: more L or more C means a lower resonant frequency. So ${up ? 'more' : 'less'} ${what} moves it ${up ? 'down' : 'up'}. That is how a tuning capacitor tunes a radio.`
				};
			}
			const up = r.chance(0.5);
			return {
				type: 'mc',
				prompt: `In a tuned circuit, the ${what} is made <b>${up ? 'four times bigger' : 'four times smaller'}</b>. What happens to the resonant frequency?`,
				choices: [up ? 'It halves' : 'It doubles', up ? 'It doubles' : 'It halves', up ? 'It falls to a quarter' : 'It becomes four times higher', 'It stays the same'],
				correct: 0,
				explain: `f<sub>res</sub> = 1 ÷ (2π√(LC)): L and C sit under a square root on the bottom of the fraction. ${up ? `Four times the ${what} makes the bottom √4 = 2 times bigger, so the frequency halves.` : `A quarter of the ${what} makes the bottom √¼ = ½ as big, so the frequency doubles.`} It changes by the square root, not by four.`
			};
		}
	},
	{
		id: 'rc-fres-calc',
		type: 'gen',
		difficulty: 3,
		block: 'resonance',
		generate: (r) => {
			// L in µH, C in pF
			const [L, C] = r.pick([
				[2, 250],
				[10, 100],
				[25, 100],
				[1, 100],
				[2.5, 100]
			]);
			const root = Math.sqrt(L * C);
			const bottom = 2 * PI * root;
			const ans = sig(1000 / (2 * Math.PI * root), 3);
			return {
				type: 'numeric',
				prompt: `A ${L} µH coil and a ${C} pF capacitor form a tuned circuit. Using f<sub>res</sub> = 1 ÷ (2π√(LC)), roughly what is its resonant frequency? Answer in MHz.`,
				answer: ans,
				unit: 'MHz',
				distractors: [sig(ans * 10, 3), sig(ans / 10, 3), sig(1000 / root, 3), sig(1000 / (2 * Math.PI * L * C), 3)].filter((x) => x !== ans && x > 0),
				explain: `f<sub>res</sub> = 1 ÷ (2π√(LC)). A handy trick: with L in µH and C in pF, 1000 ÷ (2π√(LC)) comes out straight in MHz. L × C = ${L} × ${C} = ${plain(L * C)}; √${plain(L * C)} ≈ ${t(root)}; 2 × ${PI} × ${t(root)} ≈ ${t(bottom, 4)}; 1000 ÷ ${t(bottom, 4)} ≈ ${ans} MHz. Forgetting 2π gives an answer about 6 times too high. For the Irish exam you don’t need to memorise this formula, only to know that both L and C set the frequency.`
			};
		}
	},
	{
		id: 'rc-impedance-meaning',
		type: 'gen',
		difficulty: 1,
		block: 'resonance',
		generate: (r) => {
			if (r.chance(0.5))
				return {
					type: 'mc',
					prompt: 'What is impedance?',
					choices: [
						'Resistance and reactance together: the total opposition to AC, in ohms',
						'The resistance of a circuit measured with DC',
						'The reactance of the coil on its own',
						'One divided by the resistance'
					],
					correct: 0,
					explain:
						'Impedance (Z) combines resistance and reactance into the total opposition a circuit offers to AC, and it is measured in ohms. A DC measurement only sees resistance, and a coil’s reactance is only one part of the story.'
				};
			const coil = r.chance(0.5);
			return {
				type: 'mc',
				prompt: `The frequency applied to an ideal ${coil ? 'coil' : 'capacitor'} is raised. What happens to its impedance?`,
				choices: [
					coil ? 'It rises, because its reactance rises with frequency' : 'It falls, because its reactance falls with frequency',
					coil ? 'It falls, because its reactance falls with frequency' : 'It rises, because its reactance rises with frequency',
					'It stays the same: impedance does not depend on frequency',
					'It is always zero, because an ideal part has no resistance'
				],
				correct: 0,
				explain: `An ideal ${coil ? 'coil' : 'capacitor'} has no resistance, so its impedance is just its reactance, and that depends on frequency: ${coil ? 'X<sub>L</sub> = 2πfL rises as f rises' : 'X<sub>C</sub> = 1 ÷ (2πfC) falls as f rises'}. Only a circuit with no reactance at all (a resistor, or coax at radio frequencies) has an impedance that stays the same. No resistance does not mean no opposition: reactance still opposes AC.`
			};
		}
	},
	{
		id: 'rc-purely-resistive',
		type: 'gen',
		difficulty: 2,
		block: 'resonance',
		generate: (r) =>
			r.chance(0.5)
				? {
						type: 'mc',
						prompt: 'A series LC circuit is exactly at resonance. Its impedance is:',
						choices: ['Purely resistive: no reactance is left', 'Always exactly zero ohms', 'Purely capacitive', 'Purely inductive'],
						correct: 0,
						explain:
							'At resonance the reactances cancel, so only resistance remains: the impedance is purely resistive. It is not zero, because every real coil and wire has some resistance. Below resonance it would be capacitive, above it inductive.'
					}
				: {
						type: 'mc',
						prompt: 'A 50 Ω coaxial cable connects a radio to its antennas on bands from 3.5 MHz to 144 MHz. What is the cable’s characteristic impedance like on those bands?',
						choices: [
							'Purely resistive: 50 Ω on every band',
							'Inductive, and higher on the higher bands',
							'Capacitive, and lower on the higher bands',
							'Close to zero, because the cable is just copper wire'
						],
						correct: 0,
						explain:
							'At the frequencies we use it for, the characteristic impedance of coax is purely resistive and the same on every amateur band: 50 Ω for a 50 Ω cable. Coils and capacitors, which have reactance, change their impedance with frequency; this doesn’t. The 50 Ω is not the resistance of the copper, which is tiny. (What the radio actually sees also depends on the antenna at the far end: that comes in Transmission Lines & SWR.)'
					}
	},
	{
		id: 'rc-antenna-reactance',
		type: 'gen',
		difficulty: 2,
		block: 'resonance',
		section: 'A6',
		generate: (r) => {
			if (r.chance(0.5)) {
				const pos = r.chance(0.5);
				const x = r.pick([20, 35, 48, 60]);
				const R = r.pick([30, 45, 50, 70]);
				return {
					type: 'mc',
					prompt: `An antenna analyser shows R = ${R} Ω and X = ${pos ? '+' : '−'}${x} Ω at your operating frequency. What does this tell you?`,
					choices: [
						`The antenna is ${pos ? 'inductive' : 'capacitive'} at this frequency`,
						`The antenna is ${pos ? 'capacitive' : 'inductive'} at this frequency`,
						'The antenna is resonant at this frequency',
						`The antenna has ${R + x} Ω of resistance`
					],
					correct: 0,
					explain: `The sign of X tells you which reactance wins: ${pos ? 'plus means inductive' : 'minus means capacitive'}. Resonant would mean X = 0. Resistance and reactance are not simply added together.`
				};
			}
			const x = r.pick([25, 40, 60, 75]);
			const f = r.pick(['3.6 MHz', '7.1 MHz', '14.2 MHz']);
			return {
				type: 'mc',
				prompt: `An antenna has ${x} Ω of capacitive reactance at ${f}. What could you connect in series with it to make it resonant there?`,
				choices: [`A coil with ${x} Ω of inductive reactance`, `A capacitor with ${x} Ω of capacitive reactance`, `A ${x} Ω resistor`, `A coil with ${2 * x} Ω of inductive reactance`],
				correct: 0,
				explain: `To cancel ${x} Ω of capacitive reactance you need the same amount of the opposite kind: ${x} Ω of inductive reactance, from a coil in series. More capacitance would make it worse, a resistor adds no reactance, and twice the amount overshoots to ${x} Ω inductive. Where you can, changing the antenna’s length is an even better fix.`
			};
		}
	},

	// ── tuned circuits ───────────────────────────────────────────────────
	{
		id: 'rc-acceptor-rejector',
		type: 'gen',
		difficulty: 1,
		block: 'tuned-circuits',
		generate: (r) => {
			const series = r.chance(0.5);
			return {
				type: 'mc',
				prompt: `At its resonant frequency, a <b>${series ? 'series' : 'parallel'}</b> LC circuit has:`,
				choices: [
					series ? 'A very low impedance: it is an acceptor' : 'A very high impedance: it is a rejector',
					series ? 'A very high impedance: it is a rejector' : 'A very low impedance: it is an acceptor',
					series ? 'A very low impedance: it is a rejector' : 'A very high impedance: it is an acceptor',
					series ? 'A very high impedance: it is an acceptor' : 'A very low impedance: it is a rejector'
				],
				correct: 0,
				explain: series
					? 'In a series LC the reactances cancel at resonance, leaving only a little resistance: very low impedance. In the signal path it accepts the resonant frequency, so it is called an acceptor.'
					: 'In a parallel LC at resonance the energy swings back and forth between the coil and the capacitor and almost no current is drawn from outside: very high impedance. In the signal path it rejects the resonant frequency, so it is called a rejector.'
			};
		}
	},
	{
		id: 'rc-lc-placement',
		type: 'gen',
		difficulty: 2,
		block: 'tuned-circuits',
		generate: (r) => {
			const [lc, pos, ans, why] = r.pick<['seriesLC' | 'parallelLC', 'S1' | 'P1', number, string]>([
				['seriesLC', 'S1', 0, 'A series LC is almost a plain wire at resonance, so in the signal path it lets that frequency through: band-pass.'],
				['seriesLC', 'P1', 1, 'A series LC across the line is a shortcut home at resonance: that frequency goes back to the source instead of the load. Band-stop.'],
				['parallelLC', 'S1', 1, 'A parallel LC has a very high impedance at resonance, so in the signal path it blocks that frequency: band-stop.'],
				['parallelLC', 'P1', 0, 'A parallel LC across the line is a shortcut for every frequency except its resonant one, where its impedance is very high. Only that frequency reaches the load: band-pass.']
			]);
			const board: Board = { [pos]: lc };
			return {
				type: 'mc',
				prompt: `A ${lc === 'seriesLC' ? 'series' : 'parallel'} LC circuit is connected ${pos === 'S1' ? 'in series with the load (in the signal path)' : 'across the load (from the signal line to the return line)'}, as drawn. Around its resonant frequency it acts as:`,
				figure: ladderSvg(board, { compact: true, maxWidth: 460, bigLabels: true }),
				choices: ['A band-pass filter', 'A band-stop filter', 'A low-pass filter', 'A high-pass filter'],
				correct: ans,
				explain: `${why} Moving a tuned circuit from in series to across the load reverses what it does.`
			};
		}
	},
	{
		id: 'rc-lc-match',
		type: 'match',
		difficulty: 2,
		block: 'tuned-circuits',
		prompt: 'Match each part or circuit to how it behaves.',
		pairs: [
			['Series LC at resonance', 'Very low impedance: an acceptor'],
			['Parallel LC at resonance', 'Very high impedance: a rejector'],
			['A coil on its own', 'Passes DC, opposes high frequencies'],
			['A capacitor on its own', 'Blocks DC, passes high frequencies easily']
		],
		explain:
			'At resonance a series LC’s reactances cancel (very low impedance, accepts) while a parallel LC’s energy circulates inside it (very high impedance, rejects). On their own, a coil’s reactance rises with frequency from zero at DC, and a capacitor’s falls from infinite at DC.'
	},
	{
		id: 'rc-trap-scenario',
		type: 'mc',
		difficulty: 3,
		block: 'tuned-circuits',
		prompt:
			'A powerful medium-wave broadcast station on 1.2 MHz keeps overloading your HF receiver. Which of these would remove just that one frequency from the antenna lead, and let the rest through?',
		choices: [
			'A parallel LC tuned to 1.2 MHz, in series with the antenna lead',
			'A series LC tuned to 1.2 MHz, in series with the antenna lead',
			'A parallel LC tuned to 1.2 MHz, across the antenna lead',
			'A coil in series with the antenna lead'
		],
		correct: 0,
		explain:
			'In the signal path a parallel LC blocks its resonant frequency (a rejector) and passes everything else: a band-stop. A series LC in the path would do the opposite and pass only 1.2 MHz. A parallel LC across the lead is a band-pass for 1.2 MHz. A coil in series is a low-pass, which would cut your HF signals more than the broadcaster.'
	},

	// ── filters ──────────────────────────────────────────────────────────
	{
		id: 'rc-filter-response',
		type: 'gen',
		difficulty: 1,
		block: 'filters',
		generate: (r) => {
			const kinds = ['low-pass', 'high-pass', 'band-pass', 'band-stop'] as const;
			const i = r.int(0, 3);
			return {
				type: 'mc',
				prompt: 'This graph shows how much signal a filter lets through (A, up) at each frequency (f, across). What type of filter is it?',
				figure: responseSketchSvg(kinds[i], { caption: false, maxWidth: 240 }),
				choices: ['A low-pass filter', 'A high-pass filter', 'A band-pass filter', 'A band-stop filter'],
				correct: i,
				explain: 'Read it left to right. Low-pass: high on the left (low frequencies pass), then drops. High-pass: the mirror image. Band-pass: one hump in the middle. Band-stop: a dip in the middle, with everything else passing.'
			};
		}
	},
	{
		id: 'rc-filter-purpose',
		type: 'gen',
		difficulty: 2,
		block: 'filters',
		generate: (r) => {
			const CH = ['A low-pass filter', 'A high-pass filter', 'A band-pass filter', 'A band-stop (notch) filter'];
			const [s, c, why] = r.pick<[string, number, string]>([
				[
					'Harmonics from your HF transmitter are causing interference on higher frequencies. What should you fit at the transmitter’s output?',
					0,
					'Harmonics are always above the wanted signal, so a low-pass filter lets your signal out and stops everything higher.'
				],
				[
					'Strong medium-wave broadcast stations all across 0.5–1.6 MHz are overloading your HF receiver (3.5–30 MHz). What should you fit at the receiver’s input?',
					1,
					'The trouble is a whole range below every band you want, so a high-pass filter lets HF through and stops all the lower frequencies. A notch would only remove one station.'
				],
				[
					'You want only the 2 m band (144–146 MHz) to reach a receiver, with everything above and below it kept out. What do you need?',
					2,
					'One range wanted, both sides unwanted: a band-pass filter.'
				],
				[
					'One steady whistle on a single frequency spoils an otherwise good signal. What would remove just that whistle?',
					3,
					'One narrow range unwanted, everything else wanted: a band-stop filter, called a notch when it is very narrow.'
				]
			]);
			return { type: 'mc', prompt: s, choices: CH, correct: c, explain: why };
		}
	},
	{
		id: 'rc-filter-circuit',
		type: 'gen',
		difficulty: 2,
		block: 'filters',
		generate: (r) => {
			const [board, ans, why] = r.pick<[Board, number, string]>([
				[{ S1: 'res', P1: 'cap' }, 0, 'A resistor in the line and a capacitor across it: the capacitor’s reactance falls as frequency rises, so high frequencies take the shortcut home. Low-pass.'],
				[{ S1: 'cap', P1: 'res' }, 1, 'A capacitor in the line blocks low frequencies and passes high ones. High-pass.'],
				[{ P0: 'cap', S1: 'coil', P1: 'cap' }, 0, 'Capacitors across the line (shortcuts for high frequencies) and a coil in the line (blocks high frequencies): a low-pass Pi filter.'],
				[{ P0: 'coil', S1: 'cap', P1: 'coil' }, 1, 'A capacitor in the line passes high frequencies; coils across the line are shortcuts for low ones: a high-pass Pi filter.'],
				[{ S1: 'coil', P1: 'cap', S2: 'coil' }, 0, 'Coils in the line and a capacitor across it: low-pass, in a T layout.'],
				[{ S1: 'cap', P1: 'coil', S2: 'cap' }, 1, 'Capacitors in the line and a coil across it: high-pass, in a T layout.']
			]);
			return {
				type: 'mc',
				prompt: 'The signal goes from the source on the left to the load on the right, and the bottom line is the return path. What kind of filter is this?',
				figure: ladderSvg(board, { tags: true, maxWidth: 440, compact: !board.S2 && !board.P0, bigLabels: true }),
				choices: ['A low-pass filter', 'A high-pass filter', 'A band-pass filter', 'A band-stop filter'],
				correct: ans,
				explain: `${why} Quick rule: capacitors across the line (below the signal path) mean low-pass; capacitors along the line mean high-pass.`
			};
		}
	},
	{
		id: 'rc-pi-t-name',
		type: 'gen',
		difficulty: 1,
		block: 'filters',
		generate: (r) => {
			const pi = r.chance(0.5);
			const board: Board = pi ? r.pick<Board>([{ P0: 'cap', S1: 'coil', P1: 'cap' }, { P0: 'coil', S1: 'cap', P1: 'coil' }]) : r.pick<Board>([{ S1: 'coil', P1: 'cap', S2: 'coil' }, { S1: 'cap', P1: 'coil', S2: 'cap' }]);
			return {
				type: 'mc',
				prompt: 'What is the name of this filter layout?',
				figure: ladderSvg(board, { tags: true, maxWidth: 440, bigLabels: true }),
				choices: ['A Pi (Π) filter', 'A T filter', 'An RC filter', 'A notch filter'],
				correct: pi ? 0 : 1,
				explain: pi
					? 'Across, in line, across: two legs down to the return line with a bar across the top, like the Greek letter Π. A Pi filter.'
					: 'In line, across, in line: a bar along the top with one leg down the middle, like the letter T. A T filter.'
			};
		}
	},
	{
		id: 'rc-iir-fir',
		type: 'mc',
		difficulty: 2,
		block: 'filters',
		prompt: 'Which kind of digital filter feeds some of its own earlier outputs back in, and can imitate any classic coil-and-capacitor filter?',
		choices: ['IIR (infinite impulse response)', 'FIR (finite impulse response)', 'FFT (fast Fourier transform)', 'DDS (direct digital synthesis)'],
		correct: 0,
		explain:
			'IIR filters use feedback: each output depends on earlier outputs too, which lets them copy any classic analogue filter and make very sharp edges cheaply. FIR filters use no feedback and need more computing. The FFT works out which frequencies are present (it is not a filter), and DDS makes signals.'
	},
	{
		id: 'rc-analogue-vs-digital',
		type: 'gen',
		difficulty: 3,
		block: 'filters',
		generate: (r) => {
			const [prompt, choices, explain] = r.pick<[string, string[], string]>([
				[
					'Why does an SDR receiver still need an analogue band-pass filter in front of its ADC?',
					[
						'Strong signals just outside the band would overload the ADC before any software could remove them',
						'Digital filters cannot make sharp edges',
						'The ADC needs the filter to turn its numbers back into a voltage',
						'Analogue filters can be reshaped in software'
					],
					'Software can only filter what the ADC has already captured. A huge out-of-band signal overloads the ADC first, so it must be stopped before it gets there, by a real coil-and-capacitor filter. Digital filters are very sharp, and turning numbers back into voltage is a DAC’s job.'
				],
				[
					'Why is the filter at the output of a 100 W transmitter usually built from coils and capacitors rather than software?',
					[
						'A DAC can only make a weak signal, so filtering 100 W needs real components',
						'Software filters only work on received signals',
						'Coils and capacitors always give sharper edges than any digital filter',
						'Digital filters cannot handle radio frequencies at all'
					],
					'A digital filter ends with a DAC, which only produces a small signal. Anything handling full transmitter power after the amplifier has to be built from real parts. Digital filters are often sharper, and they work on transmit as well as receive.'
				],
				[
					'What can a digital (DSP) filter do that is hard to do with coils and capacitors?',
					[
						'Make very sharp edges, and change its shape at once in software',
						'Handle hundreds of watts of transmitter power',
						'Protect the ADC from very strong signals',
						'Work without the signal being sampled first'
					],
					'Once a signal is numbers, a filter is just a calculation: very sharp edges and instant changes cost nothing but computing power. Power handling and protecting the ADC are jobs for analogue filters, and a digital filter needs the signal to be sampled first.'
				]
			]);
			return { type: 'mc', prompt, choices, correct: 0, explain };
		}
	},

	// ── bandwidth, Q and crystals ────────────────────────────────────────
	{
		id: 'rc-q-bandwidth',
		type: 'mc',
		difficulty: 1,
		block: 'q-factor',
		prompt: 'The Q factor of a tuned circuit is raised. What happens to its bandwidth?',
		choices: ['It gets narrower', 'It gets wider', 'It stays the same', 'It moves to a higher frequency'],
		correct: 0,
		explain:
			'B = f ÷ Q: Q is on the bottom, so a higher Q means a narrower bandwidth and a sharper response. “Higher Q, wider bandwidth” is the classic wrong answer. The resonant frequency is set by L and C, not by Q.'
	},
	{
		id: 'rc-q-bw-calc',
		type: 'gen',
		difficulty: 2,
		block: 'q-factor',
		generate: (r) => {
			if (r.chance(0.5)) {
				const [fMHz, BkHz] = r.pick([
					[7.1, 71],
					[3.6, 36],
					[7, 35],
					[3.5, 14],
					[14, 70],
					[10, 25]
				]);
				const ans = sig((fMHz * 1000) / BkHz, 3);
				return {
					type: 'numeric',
					prompt: `A tuned circuit resonates at ${fMHz} MHz and its half-power bandwidth is ${BkHz} kHz. What is its Q (a plain number: Q has no unit)?`,
					answer: ans,
					unit: '',
					distractors: [sig(fMHz / BkHz, 3), sig(BkHz / (fMHz * 1000), 3), sig(ans * 2, 3)].filter((x) => x !== ans),
					explain: `Q = f ÷ B, with both in the same unit: ${fMHz} MHz = ${plain(fMHz * 1000)} kHz, so Q = ${plain(fMHz * 1000)} ÷ ${BkHz} = ${t(ans)}. Q has no unit. Dividing MHz by kHz without converting gives ${t(fMHz / BkHz)}, a thousand times too small. B ÷ f is upside down, and using half the bandwidth (from the centre to one edge) doubles the answer.`
				};
			}
			const [fMHz, Q] = r.pick([
				[14.2, 200],
				[7.1, 100],
				[21, 300],
				[3.6, 120],
				[10.1, 50]
			]);
			const ans = sig((fMHz * 1000) / Q, 3);
			return {
				type: 'numeric',
				prompt: `A tuned circuit resonates at ${fMHz} MHz and has a Q of ${Q}. What is its half-power bandwidth? Answer in kHz.`,
				answer: ans,
				unit: 'kHz',
				distractors: [sig(fMHz / Q, 3), sig(fMHz * Q, 3), sig(ans / 2, 3), sig(ans * 1000, 3)].filter((x) => x !== ans),
				explain: `B = f ÷ Q = ${plain(fMHz * 1000)} kHz ÷ ${Q} = ${t(ans)} kHz. Working in MHz gives ${t(fMHz / Q)} MHz, which is the same thing: just remember to convert to kHz. Multiplying f by Q is upside down: a higher Q must give a narrower bandwidth, not a wider one. And B is the whole width between the two half-power points, not just from the centre to one edge.`
			};
		}
	},
	{
		id: 'rc-q-from-xr',
		type: 'gen',
		difficulty: 2,
		block: 'q-factor',
		generate: (r) => {
			const [X, R] = r.pick([
				[300, 1.5],
				[500, 2.5],
				[150, 1.5],
				[440, 4],
				[250, 5],
				[628, 3.14]
			]);
			const ans = sig(X / R, 3);
			return {
				type: 'numeric',
				prompt: `A coil has ${X} Ω of reactance at its working frequency and ${R} Ω of loss resistance. What is its Q (a plain number: Q has no unit)?`,
				answer: ans,
				unit: '',
				distractors: [sig(R / X, 3), sig(X * R, 3), sig(X + R, 4)].filter((x) => x !== ans),
				explain: `Q = X ÷ R = ${X} ÷ ${R} = ${t(ans)}. The less loss resistance compared with the reactance, the higher the Q. R ÷ X is upside down (a tiny ${t(R / X)}), multiplying them means nothing, and resistance and reactance are not simply added together. Q has no unit.`
			};
		}
	},
	{
		id: 'rc-half-power',
		type: 'gen',
		difficulty: 1,
		block: 'q-factor',
		generate: (r) => {
			if (r.chance(0.5)) {
				return {
					type: 'mc',
					prompt: 'The bandwidth of a tuned circuit is measured between its half-power points. There, the <b>voltage</b> has fallen to about what fraction of its peak?',
					choices: ['0.707', '0.5', '0.25', '0.9'],
					correct: 0,
					explain:
						'Power goes with voltage squared (P = V² ÷ R). Half the power needs the voltage to fall to √½ ≈ 0.707 of its peak, the same 0.707 you met with rms. 0.5 of the voltage would be only a quarter of the power.'
				};
			}
			return {
				type: 'mc',
				prompt: 'At the edges of a tuned circuit’s bandwidth (its “−3 dB points”), what has happened to the <b>power</b>?',
				choices: ['It has fallen to half its peak', 'It has fallen to a quarter of its peak', 'It has fallen to 0.707 of its peak', 'It has fallen to a tenth of its peak'],
				correct: 0,
				explain:
					'The edges are the half-power points, also called the −3 dB points because 3 dB down means half the power. The 0.707 belongs to the voltage, not the power.'
			};
		}
	},
	{
		id: 'rc-band-terms',
		type: 'gen',
		difficulty: 1,
		block: 'q-factor',
		generate: (r) => {
			const CH = ['The passband', 'The stopband', 'The transition band', 'The shape factor'];
			const [prompt, correct, why] = r.pick<[string, number, string]>([
				[
					'What is the name for the range of frequencies a band-pass filter lets through, between its two half-power points?',
					0,
					'The passband is the part that gets through; its width is the bandwidth.'
				],
				[
					'Well away from a band-pass filter’s centre, on both sides, signals are almost completely blocked. What is each of those ranges called?',
					1,
					'Where the filter blocks almost everything is a stopband: one below the passband and one above it.'
				],
				[
					'What is the name for the sloping part of a filter’s response, between where signals get through and where they are blocked?',
					2,
					'Real filters can’t cut off like a wall; the slope in between is the transition band. The steeper the slope, the narrower it is.'
				]
			]);
			return {
				type: 'mc',
				prompt,
				choices: CH,
				correct,
				explain: `${why} In order across a band-pass response: stopband, transition band, passband, transition band, stopband. The shape factor is not a range of frequencies at all: it is a number saying how steep the sides are.`
			};
		}
	},
	{
		id: 'rc-shape-factor',
		type: 'mc',
		difficulty: 3,
		block: 'q-factor',
		prompt:
			'Two band-pass filters have shape factors of 1.5:1 and 3:1 (the width where the signal is almost completely stopped, divided by the width where it is only slightly reduced). Which is true?',
		choices: [
			'The 1.5:1 filter has the steeper sides',
			'The 3:1 filter has the steeper sides',
			'Both have equally steep sides',
			'The 1.5:1 filter must have the wider passband'
		],
		correct: 0,
		explain:
			'A shape factor close to 1 means the “almost stopped” width is hardly bigger than the passband: the sides drop like a cliff. 3:1 means the response takes much longer to fall away. The shape factor says nothing about how wide the passband itself is.'
	},
	{
		id: 'rc-piezo',
		type: 'mc',
		difficulty: 1,
		block: 'q-factor',
		prompt: 'What is the piezo-electric effect in a quartz crystal?',
		choices: [
			'Squeezing it makes a voltage, and a voltage makes it flex',
			'It glows when current flows through it',
			'It lets current flow in one direction only',
			'It stores charge like a small battery'
		],
		correct: 0,
		explain:
			'Quartz turns mechanical strain into voltage and voltage into strain. That two-way link lets an electric circuit keep a crystal vibrating at its own exact frequency. Glowing, one-way conduction and storing charge belong to other parts.'
	},
	{
		id: 'rc-crystal-overtone',
		type: 'gen',
		difficulty: 2,
		block: 'q-factor',
		generate: (r) => {
			const f = r.pick([5, 6, 7, 8, 9, 10]);
			const n = r.pick([3, 5]);
			return {
				type: 'mc',
				prompt: `A quartz crystal’s fundamental frequency is ${f} MHz. On which of these frequencies could it also resonate, as an overtone?`,
				choices: [`${f * n} MHz`, `${f * 2} MHz`, `${f * 4} MHz`, `${f / 2} MHz`],
				correct: 0,
				explain: `Crystal overtones are odd multiples of the fundamental: 3×, 5×, 7×… So ${f} × ${n} = ${f * n} MHz works. ${f * 2} and ${f * 4} MHz are even multiples, and a crystal does not resonate below its fundamental.`
			};
		}
	},

	// ── oscillators ──────────────────────────────────────────────────────
	{
		id: 'rc-osc-purpose',
		type: 'gen',
		difficulty: 1,
		block: 'oscillators',
		generate: (r) =>
			r.chance(0.5)
				? {
						type: 'mc',
						prompt: 'What does an oscillator do?',
						choices: [
							'It makes AC at a chosen frequency, powered from DC',
							'It turns AC into DC',
							'It removes unwanted frequencies from a signal',
							'It stores energy, like a battery'
						],
						correct: 0,
						explain:
							'An oscillator takes a steady DC supply and produces a steady AC signal at its own frequency. Turning AC into DC is a rectifier’s job (a power supply), removing frequencies is a filter’s, and storing energy is what batteries and capacitors do.'
					}
				: {
						type: 'mc',
						prompt: 'What kind of output does a well-made LC or crystal oscillator give?',
						choices: [
							'A clean sine wave at one frequency',
							'A square wave, full of harmonics',
							'Steady DC',
							'A messy mix of many frequencies at once'
						],
						correct: 0,
						explain:
							'The tuned circuit or crystal in the loop lets only one frequency survive, and one frequency on its own is a sine wave. Square waves come from other kinds of oscillator. DC is what an oscillator runs on, not what it makes, and a messy mix of frequencies is what you get with no filter in the loop.'
					}
	},
	{
		id: 'rc-osc-recipe',
		type: 'mc',
		difficulty: 2,
		block: 'oscillators',
		prompt: 'Which of these is the recipe for an oscillator?',
		choices: [
			'An amplifier whose output is fed back to its input in step, through a tuned circuit or crystal',
			'An amplifier whose output is fed back upside down through a tuned circuit',
			'A capacitor charged once from a battery',
			'Two resistors forming a voltage divider'
		],
		correct: 0,
		explain:
			'The feedback must arrive in step (positive feedback) with enough gain to make up the losses, and the tuned circuit or crystal in the loop picks the one frequency that survives. Upside-down feedback cancels the signal instead of building it up.'
	},
	{
		id: 'rc-osc-jobs',
		type: 'match',
		difficulty: 2,
		block: 'oscillators',
		prompt: 'Match each oscillator to its job.',
		pairs: [
			['Master (carrier) oscillator', 'Makes the transmitter’s carrier'],
			['VFO (variable frequency oscillator)', 'Lets you tune across a band'],
			['LO (local oscillator)', 'Is mixed with incoming signals in a receiver to shift their frequency'],
			['BFO (beat frequency oscillator)', 'Makes received CW audible as a tone'],
			['CIO (carrier insertion oscillator)', 'Puts back the carrier an SSB transmitter left out']
		],
		explain:
			'The master oscillator makes the carrier; the VFO is the tunable one (and the tuning knob’s nickname); the LO is mixed in a receiver; the BFO beats with a CW signal to make a tone; the CIO restores the missing carrier so SSB speech makes sense.'
	},
	{
		id: 'rc-osc-name',
		type: 'gen',
		difficulty: 1,
		block: 'oscillators',
		generate: (r) => {
			const ALL: [string, string, string][] = [
				['makes a received CW signal audible as a tone', 'BFO', 'The beat frequency oscillator beats against the CW signal to make a tone you can hear.'],
				['puts back the carrier that an SSB transmitter left out', 'CIO', 'The carrier insertion oscillator restores the missing carrier so the speech makes sense.'],
				['lets you tune a radio across a band', 'VFO', 'The variable frequency oscillator is the tunable one: the tuning knob itself is often called the VFO.'],
				['is mixed with the incoming signal in a receiver to move it to another frequency', 'LO', 'The local oscillator lives inside the receiver and is mixed with what comes in.'],
				['generates the carrier of a transmitter', 'Master oscillator', 'The master (carrier) oscillator makes the transmitter’s carrier, which is then keyed or modulated.']
			];
			const [job, name, why] = r.pick(ALL);
			// names whose jobs overlap in real radios are never offered together (a VFO is often the LO or the master oscillator; a BFO can stand in for a CIO)
			const OVERLAP: Record<string, string> = { VFO: 'LO', LO: 'VFO', 'Master oscillator': 'VFO', BFO: 'CIO', CIO: 'BFO' };
			return {
				type: 'mc',
				prompt: `Which oscillator ${job}?`,
				...choicesFrom(
					r,
					name,
					ALL.map((a) => a[1]).filter((n) => n !== OVERLAP[name])
				),
				explain: why
			};
		}
	},
	{
		id: 'rc-osc-stability',
		type: 'mc',
		difficulty: 2,
		block: 'oscillators',
		prompt: 'Why do most radio-frequency oscillators use a quartz crystal rather than an LC circuit to set their frequency?',
		choices: [
			'An LC circuit drifts as it warms up; a crystal stays almost exactly on frequency',
			'A crystal can be tuned over a much wider range',
			'An LC circuit cannot oscillate at radio frequencies',
			'A crystal oscillator needs no amplifier'
		],
		correct: 0,
		explain:
			'Warmth changes a coil and capacitor slightly, so an LC oscillator drifts. A crystal’s very high Q and stable vibration keep it put. Crystals barely tune at all, LC oscillators work fine at RF, and every oscillator needs an amplifier to keep it going.'
	},
	{
		id: 'rc-loop-gain',
		type: 'gen',
		difficulty: 3,
		block: 'oscillators',
		generate: (r) => {
			const [g, p] = r.pick([
				[3, 0.25],
				[2, 0.4],
				[10, 0.2],
				[4, 0.5],
				[8, 0.1],
				[5, 0.25]
			]);
			const loop = sig(g * p, 3);
			const runs = loop >= 1;
			return {
				type: 'mc',
				prompt: `An amplifier with a gain of ${g} feeds its output back, in step, through a tuned circuit that passes ${p} of the signal. Does it keep oscillating?`,
				choices: [
					'Yes: the signal grows on every trip round the loop until the amplifier limits it',
					'No: the signal shrinks on every trip round the loop and dies away',
					'Only if the feedback is turned upside down',
					'Yes, but at every frequency at once'
				],
				correct: runs ? 0 : 1,
				explain: `Each trip round the loop multiplies the signal by ${g} × ${p} = ${loop}. ${runs ? 'That is at least 1, so any small wobble builds up until the amplifier can’t go any bigger.' : 'That is less than 1, so the signal gets smaller every trip and dies.'} Upside-down feedback would cancel it, and the tuned circuit makes sure only one frequency survives.`
			};
		}
	}
]);
