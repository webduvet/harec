import { defineBank, choicesFrom } from './define';
import { sig, num, plain } from '../format';
import { EXAM_BANDS, CARD_POOL, AMATEUR_ITU, ituBandOf, freqText, lengthText } from '../../content/data/radio-waves-spectrum';
import { emWaveSvg } from '../../waves/radio-waves-figs';

const BAND_NAMES = EXAM_BANDS.map((b) => b.abbr);
/** The three exam bands nearest to the right one (the tempting off-by-one-decade answers). */
const nearBands = (abbr: string) => {
	const i = BAND_NAMES.indexOf(abbr);
	return BAND_NAMES.filter((b) => b !== abbr)
		.sort((a, b) => Math.abs(BAND_NAMES.indexOf(a) - i) - Math.abs(BAND_NAMES.indexOf(b) - i))
		.slice(0, 3);
};
const bandOf = (abbr: string) => EXAM_BANDS.find((x) => x.abbr === abbr)!;
/** "3 MHz to 30 MHz" */
const rangeOf = (abbr: string) => `${freqText(bandOf(abbr).lo)} to ${freqText(bandOf(abbr).hi)}`;
/** "between 3 MHz and 30 MHz" */
const betweenOf = (abbr: string) => `between ${freqText(bandOf(abbr).lo)} and ${freqText(bandOf(abbr).hi)}`;
/** distance in metres as people say it */
const dist = (m: number) => (m >= 1000 ? `${sig(m / 1000)} km` : `${sig(m)} m`);

export default defineBank('radio-waves', 'A3', [
	// ── radio is electromagnetic radiation ───────────────────────────────
	{
		id: 'rw-c-meaning',
		type: 'mc',
		difficulty: 1,
		block: 'em-radiation',
		prompt: 'In the formula λ = c ÷ f, what does <b>c</b> stand for?',
		choices: ['The speed of light, about 300 000 000 m/s', 'The number of complete cycles in each second', 'The speed of sound in air, about 340 m/s', 'The capacitance of the antenna, in farads'],
		correct: 0,
		explain:
			'c is the speed of light, which is also the speed of every radio wave. The number of cycles each second is the frequency f. Sound is a different kind of wave and is about a million times slower.'
	},
	{
		id: 'rw-em-family',
		type: 'gen',
		difficulty: 1,
		block: 'em-radiation',
		generate: (r) => {
			const right = r.pick(['Infrared from a hot radiator', 'X-rays at the dentist', 'Light from a torch', 'Microwaves in a microwave oven', 'Ultraviolet from the Sun']);
			return {
				type: 'mc',
				prompt: 'Which of these is <b>electromagnetic radiation</b>, from the same family as radio waves?',
				...choicesFrom(r, right, ['Sound from a loudspeaker', 'Ultrasound used by bats', 'Ripples on a pond', 'An earthquake wave', 'A wave of fans standing up in a stadium']),
				explain: `${right}: that is electromagnetic radiation, like radio, made of electric and magnetic fields and travelling at the speed of light, even through empty space. Sound, ultrasound, ripples, earthquake waves and a stadium wave are not: they are movements of air, water, rock or people, and need something to travel through.`
			};
		}
	},
	{
		id: 'rw-vacuum',
		type: 'mc',
		difficulty: 1,
		block: 'em-radiation',
		prompt: 'Can a radio wave travel through empty space, where there is no air at all?',
		choices: ['Yes, at the speed of light', 'No: like sound, it needs air to travel through', 'Only signals on HF can', 'Only if the transmitter is powerful enough'],
		correct: 0,
		explain:
			'Radio is electromagnetic radiation, like light: it needs nothing to travel through. That is how we talk to spacecraft and bounce signals off the Moon. Sound is different: it is a movement of the air itself.'
	},
	{
		id: 'rw-light-time',
		type: 'gen',
		difficulty: 2,
		block: 'em-radiation',
		generate: (r) => {
			const [where, km] = r.pick<[string, number]>([
				['a satellite parked 36 000 km above the equator', 36000],
				['the Moon, about 384 000 km away', 384000],
				['a station 3000 km away (along the curve of the Earth)', 3000],
				['a station 6000 km away (along the curve of the Earth)', 6000],
				['the International Space Station, passing about 600 km away', 600]
			]);
			const s = km / 300000;
			const inMs = s < 1;
			const ans = sig(inMs ? s * 1000 : s, 3);
			const unit = inMs ? 'ms' : 's';
			return {
				type: 'numeric',
				prompt: `How long does a radio signal take to reach ${where}? Use c = 300 000 km per second. Answer in ${unit}.`,
				answer: ans,
				unit,
				distractors: [ans * 2, ans * 1000, ans / 1000, ans * 10],
				explain: `t = d ÷ c = ${plain(km)} km ÷ 300 000 km/s = ${num(s, 3)} s${inMs ? ` = ${num(ans)} ms` : ''}. That is one way only: an echo there and back would take twice as long. Keep both numbers in kilometres, or both in metres.`
			};
		}
	},
	{
		id: 'rw-300-why',
		type: 'mc',
		difficulty: 2,
		block: 'em-radiation',
		prompt: 'Why does λ = 300 ÷ f give the wavelength in metres when f is in MHz?',
		choices: [
			'c = 300 million m/s, and mega also means a million',
			'Radio waves travel about 300 times faster than sound',
			'It is a rough rule of thumb that only works on HF',
			'Light covers about 300 km in every second'
		],
		correct: 0,
		explain:
			'c = 300 000 000 m/s = 300 million m/s, and 1 MHz = 1 million cycles per second. 300 million ÷ (f million) = 300 ÷ f metres: the millions cancel. It works on every band. Light covers 300 000 km a second, not 300 km, and radio is about a million times faster than sound, not 300 times.'
	},

	// ── fields ───────────────────────────────────────────────────────────
	{
		id: 'rw-dc-magnetic',
		type: 'mc',
		difficulty: 1,
		block: 'fields',
		prompt: 'A steady DC current flows along a straight wire. Is there a magnetic field around the wire?',
		choices: ['Yes: a steady field that never changes', 'No: only AC can make a magnetic field', 'Yes, and that field sends out a radio wave', 'Only if the wire is wound into a coil'],
		correct: 0,
		explain:
			'Every current makes a magnetic field, even steady DC: a compass beside the wire swings when you switch on. Because the current never changes, the field never changes, so nothing is radiated. A coil just concentrates the field.'
	},
	{
		id: 'rw-field-sources',
		type: 'match',
		difficulty: 2,
		block: 'fields',
		prompt: 'Match each cause with what it produces.',
		pairs: [
			['A voltage between two points', 'An electric field (V/m)'],
			['A current flowing along a wire', 'A magnetic field (A/m)'],
			['A magnet moving in or out of a coil', 'A voltage across the coil'],
			['A magnet held still inside a coil', 'No voltage at all']
		],
		explain:
			'Voltage makes an electric field; current makes a magnetic field. A changing magnetic field (a moving magnet) makes a voltage in a coil, but a magnet that doesn’t move changes nothing, so it makes no voltage, however strong it is.'
	},
	{
		id: 'rw-induce',
		type: 'mc',
		difficulty: 2,
		block: 'fields',
		prompt: 'In a shake-to-charge torch, a magnet slides back and forth through a coil of wire. When is a voltage made in the coil?',
		choices: ['Only while the magnet is moving through it', 'Whenever the magnet is inside the coil, moving or not', 'Only at the moment the magnet stops', 'All the time, even when the torch is lying still'],
		correct: 0,
		explain:
			'A voltage appears only while the magnetic field through the coil is changing, which means only while the magnet moves. A magnet resting inside the coil gives no voltage at all. That is why you have to keep shaking.'
	},
	{
		id: 'rw-emf-letters',
		type: 'mc',
		difficulty: 2,
		block: 'fields',
		prompt: 'In radio-safety rules and in the exam, <b>EMF</b> in capitals means one thing and <b>emf</b> in small letters means another. Which is which?',
		choices: [
			'EMF: electromagnetic fields. emf: electromotive force',
			'EMF: electromotive force. emf: electromagnetic fields',
			'Both mean electromotive force',
			'EMF: electromagnetic frequency. emf: electric motor force'
		],
		correct: 0,
		explain:
			'In safety rules and in the exam, EMF means electromagnetic fields: the electric and magnetic fields around antennas and equipment. Electromotive force, the push a battery gives to charge, is written emf in small letters to tell the two apart. Some books write electromotive force in capitals too, so always read the sentence around the letters.'
	},
	{
		id: 'rw-static-energy',
		type: 'mc',
		difficulty: 2,
		block: 'fields',
		prompt: 'A fridge magnet holds a note on the door for years. How much energy does its magnetic field pass on to the note each day?',
		choices: ['None: a steady field passes on no energy', 'A little, which leaves the note as heat', 'Some, topped up from the fridge’s mains supply', 'A tiny amount, radiated away every second'],
		correct: 0,
		explain:
			'A steady field can hold things in place without doing any work, so it never runs down. Energy only moves when a field changes: when you slide the magnet, you are the one doing the work.'
	},
	{
		id: 'rw-shield',
		type: 'mc',
		difficulty: 3,
		block: 'fields',
		prompt: 'You put a closed box made of thin aluminium foil over a sensitive meter. Which of these will the box keep out?',
		choices: ['The electric field of a charged balloon', 'The steady magnetic field of a bar magnet', 'The steady magnetic field of the Earth', 'Neither: foil is far too thin to stop a field'],
		correct: 0,
		explain:
			'Any closed metal box keeps out an electric field: the electrons in the metal move round and cancel it inside. A steady magnetic field goes straight through aluminium and copper; to steer it away you need iron, steel or special alloys. (At radio frequencies a closed metal box stops both.)'
	},

	// ── how an antenna launches a wave ───────────────────────────────────
	{
		id: 'rw-what-radiates',
		type: 'mc',
		difficulty: 1,
		block: 'launch',
		prompt: 'What makes an antenna send out a radio wave?',
		choices: ['AC shaking the electrons back and forth', 'A steady DC current along the wire', 'A large, steady voltage between its two ends', 'The wire getting warm from the current'],
		correct: 0,
		explain:
			'Only changing fields break free and travel. AC keeps the electrons in the antenna changing speed and direction, so the fields keep changing and loops of field leave the antenna. Steady DC or a steady voltage gives fields that stay put. Warmth is just lost energy.'
	},
	{
		id: 'rw-receive',
		type: 'mc',
		difficulty: 1,
		block: 'launch',
		prompt: 'How does a receiving antenna pick up a passing radio wave?',
		choices: [
			'Its electric field shakes the electrons in the wire',
			'The wave bounces off the wire straight into the radio',
			'The wave makes the air around the wire vibrate',
			'The wave charges the wire up with static electricity'
		],
		correct: 0,
		explain:
			'Receiving is transmitting backwards: the wave’s electric field swings back and forth and pushes the electrons in the antenna with it, making a tiny AC at the wave’s frequency. The radio amplifies that.'
	},
	{
		id: 'rw-wave-freq',
		type: 'gen',
		difficulty: 1,
		block: 'launch',
		generate: (r) => {
			const f = r.pick([3.7, 7.1, 14.2, 21.2, 28.5, 50.2, 145, 435]);
			return {
				type: 'numeric',
				prompt: `A transmitter feeds its antenna with AC at ${f} MHz. What is the frequency of the radio wave that leaves the antenna? Answer in MHz.`,
				answer: f,
				unit: 'MHz',
				distractors: [f * 2, f / 2, sig(300 / f)],
				explain: `The same: ${f} MHz. The fields swing back and forth once for every cycle of the AC, so the wave has exactly the frequency of the AC. (300 ÷ ${f} = ${num(300 / f)} would be its wavelength in metres, not its frequency.)`
			};
		}
	},
	{
		id: 'rw-after-stop',
		type: 'mc',
		difficulty: 2,
		block: 'launch',
		prompt: 'A transmitter sends a signal for one second and then switches off. What happens to the radio wave that has already left the antenna?',
		choices: ['It carries on outward at the speed of light', 'It stops where it is and then slowly fades away', 'It is pulled back into the antenna and lost', 'It vanishes everywhere at the same moment'],
		correct: 0,
		explain:
			'Once the loops of field have broken free, they no longer need the antenna: the changing electric and magnetic fields keep each other going, so the wave carries on at the speed of light, getting weaker as it spreads. Switching off only stops new loops being made.'
	},
	{
		id: 'rw-loop-spacing',
		type: 'gen',
		difficulty: 3,
		block: 'launch',
		generate: (r) => {
			const f = r.pick([3.5, 5, 10, 14, 21, 28, 50, 145]);
			const ans = sig(150 / f);
			return {
				type: 'numeric',
				prompt: `An antenna is fed with AC at ${f} MHz. Loops of electric field break free and travel outward, each loop turning the opposite way to the one before. How far apart are two neighbouring loops? Answer in m.`,
				answer: ans,
				unit: 'm',
				distractors: [sig(300 / f), sig(75 / f), sig(600 / f)],
				explain: `A new loop leaves every half cycle, so neighbouring loops are half a wavelength apart. λ = 300 ÷ ${f} = ${num(300 / f)} m, so half of it is ${num(ans)} m. A whole wavelength (${num(300 / f)} m) is the distance between two loops that turn the same way; a quarter wavelength (${num(75 / f)} m) is too short, because the loops are made half a cycle apart, not a quarter.`
			};
		}
	},

	// ── inside an electromagnetic wave ───────────────────────────────────
	{
		id: 'rw-eh-angle',
		type: 'mc',
		difficulty: 1,
		block: 'em-wave',
		prompt: 'Far from the antenna, what is the angle between the electric field and the magnetic field of a radio wave?',
		choices: ['0°: they point the same way', '45°', '90°: at right angles', '180°: they point opposite ways'],
		correct: 2,
		keepOrder: true,
		explain: 'E and H are always at right angles (90°) to each other, and both are at right angles to the direction the wave travels.'
	},
	{
		id: 'rw-transverse',
		type: 'mc',
		difficulty: 2,
		block: 'em-wave',
		prompt: 'Which way do the electric and magnetic fields of a radio wave swing, compared with the direction the wave travels?',
		choices: [
			'Across it: both at 90° to the way it travels',
			'Along it, back and forth, just like sound',
			'The electric field along it, the magnetic field across it',
			'Both at 45° to the direction it travels'
		],
		correct: 0,
		explain:
			'Both fields swing across the path of the wave, at 90° to the direction of travel (and at 90° to each other). Sound is the one that pushes back and forth along its path.'
	},
	{
		id: 'rw-in-phase',
		type: 'mc',
		difficulty: 2,
		block: 'em-wave',
		prompt: 'Far from the antenna, the electric field at one spot is at its strongest. What is the magnetic field at that spot doing at the same moment?',
		choices: [
			'It is at its strongest too: they are in phase',
			'It is zero: it peaks a quarter cycle later',
			'It is at its strongest the other way: half a cycle out of step',
			'It is at half its strongest'
		],
		correct: 0,
		explain:
			'In a radio wave far from the antenna, E and H rise and fall together: in phase. A quarter cycle (90°) difference only happens very close to the antenna, where the wave is still forming.'
	},
	{
		id: 'rw-wave-figure',
		type: 'gen',
		difficulty: 2,
		block: 'em-wave',
		generate: (r) => {
			const antenna = r.pick(['vertical', 'horizontal'] as const);
			const letters = r.shuffle(['A', 'B', 'C']);
			const arrows = { up: letters[0], across: letters[1], along: letters[2] };
			const ask = r.pick(['up', 'across', 'along'] as const);
			const what = ask === 'along' ? 2 : (ask === 'up') === (antenna === 'vertical') ? 0 : 1;
			const choices = ['The electric field (E)', 'The magnetic field (H)', 'The direction of travel', 'The wavelength (λ)'];
			const eArrow = antenna === 'vertical' ? arrows.up : arrows.across;
			const hArrow = antenna === 'vertical' ? arrows.across : arrows.up;
			return {
				type: 'mc',
				prompt: `The drawing shows a radio wave leaving a <b>${antenna}</b> antenna. What does arrow <b>${arrows[ask]}</b> show?`,
				choices,
				correct: what,
				keepOrder: true,
				figure: emWaveSvg({ antenna, arrows }),
				explain: `The electric field is parallel to the transmitting antenna, so with a ${antenna} antenna E points ${antenna === 'vertical' ? 'up' : 'across the path'}: arrow ${eArrow}. H is at right angles to E and to the direction of travel: arrow ${hArrow}. Arrow ${arrows.along} points along the path, the direction of travel. A wavelength would be a distance along the path, not a direction.`
			};
		}
	},
	{
		id: 'rw-near-far',
		type: 'mc',
		difficulty: 3,
		block: 'em-wave',
		prompt: 'How do the electric and magnetic fields line up in time close to an antenna, compared with far away?',
		choices: [
			'Close: a quarter cycle (90°) apart. Far: in step',
			'Close: in step. Far: a quarter cycle (90°) apart',
			'In step everywhere, close and far',
			'Close: no magnetic field at all. Far: in step'
		],
		correct: 0,
		explain:
			'Near the antenna, E follows the voltage and H follows the current, and in the antenna those peak a quarter cycle apart. About a wavelength out the two have pulled into step, and in the far field they stay in phase.'
	},

	// ── weaker with distance ─────────────────────────────────────────────
	{
		id: 'rw-unit',
		type: 'gen',
		difficulty: 1,
		block: 'field-strength',
		generate: (r) => {
			const [name, unit, why] = r.pick<[string, string, string]>([
				['electric field strength (E)', 'V/m', 'volts per metre: how many volts the voltage changes by for each metre, in the direction of the push'],
				['magnetic field strength (H)', 'A/m', 'amperes per metre'],
				['power density (S)', 'W/m²', 'watts per square metre: the power landing on each square metre']
			]);
			return {
				type: 'mc',
				prompt: `What is the unit of <b>${name}</b> in a radio wave?`,
				...choicesFrom(r, unit, ['V/m', 'A/m', 'W/m²', 'V', 'W', 'A', 'V/m²', 'W/m']),
				explain: `${name[0].toUpperCase() + name.slice(1)} is measured in ${unit}, ${why}. The three to know: E in V/m, H in A/m, S in W/m².`
			};
		}
	},
	{
		id: 'rw-double-both',
		type: 'mc',
		difficulty: 2,
		block: 'field-strength',
		prompt: 'You measure a radio wave 50 m from an antenna, then walk out to 100 m. What happens to the field strength (V/m) and the power density (W/m²)?',
		choices: [
			'The field strength halves; the power density drops to a quarter',
			'Both halve',
			'Both drop to a quarter',
			'The field strength drops to a quarter; the power density halves'
		],
		correct: 0,
		explain:
			'Twice as far, the power is spread over four times the area, so the power density is a quarter (1/d²). The field strength only halves (1/d), because a quarter of the power needs only half the push.'
	},
	{
		id: 'rw-e-distance',
		type: 'gen',
		difficulty: 2,
		block: 'field-strength',
		generate: (r) => {
			const closer = r.chance(0.3);
			let d1: number;
			let k: number;
			if (closer)
				[d1, k] = r.pick<[number, number]>([
					[500, 5],
					[1000, 4],
					[2000, 10],
					[200, 2],
					[1000, 2],
					[2000, 4],
					[500, 2],
					[1000, 5]
				]);
			else [d1, k] = [r.pick([100, 200, 500, 1000, 2000]), r.pick([2, 3, 4, 5, 10])];
			const d2 = closer ? d1 / k : d1 * k;
			const [e1, unit] = r.pick<[number, string]>([
				[0.6, 'V/m'],
				[1.2, 'V/m'],
				[2, 'V/m'],
				[3, 'V/m'],
				[6, 'V/m'],
				[60, 'mV/m']
			]);
			const ratio = d1 / d2;
			const ans = sig(e1 * ratio);
			const third = k === 2 ? (closer ? e1 * 8 : e1 / 8) : closer ? e1 * 2 : e1 / 2;
			return {
				type: 'numeric',
				prompt: `The field strength ${dist(d1)} from an antenna is ${e1} ${unit}. What is it ${dist(d2)} from the antenna? Answer in ${unit}.`,
				answer: ans,
				unit,
				distractors: [sig(e1 * ratio * ratio), sig(e1 / ratio), sig(third)],
				explain: `Field strength goes as 1/d. ${closer ? `${k} times closer` : `${k} times further`}, so ${closer ? `${k} times stronger` : `1/${k} of the field`}: E₂ = E₁ × d₁ ÷ d₂ = ${e1} × ${plain(d1)} ÷ ${plain(d2)} = ${num(ans)} ${unit}. (${closer ? 'Multiplying' : 'Dividing'} by ${k}² = ${k * k} is the rule for power density, not field strength.)`
			};
		}
	},
	{
		id: 'rw-s-distance',
		type: 'gen',
		difficulty: 3,
		block: 'field-strength',
		generate: (r) => {
			const closer = r.chance(0.3);
			let d1: number;
			let k: number;
			if (closer)
				[d1, k] = r.pick<[number, number]>([
					[100, 2],
					[200, 2],
					[100, 4],
					[200, 4],
					[300, 3],
					[60, 3]
				]);
			else [d1, k] = [r.pick([10, 20, 50, 100, 200]), r.pick([2, 3, 4, 10])];
			const d2 = closer ? d1 / k : d1 * k;
			// each starting value goes with its k, so that the answer and every distractor come out tidy
			const s1 = closer
				? r.pick(({ 2: [4, 8, 20], 3: [9, 18, 36], 4: [16, 32] } as Record<number, number[]>)[k])
				: r.pick(({ 2: [8, 20, 40, 100], 3: [18, 36, 90], 4: [16, 32, 80], 10: [100] } as Record<number, number[]>)[k]);
			const f2 = closer ? k * k : 1 / (k * k);
			const ans = sig(s1 * f2);
			const lin = closer ? s1 * k : s1 / k;
			const wrongWay = closer ? s1 / (k * k) : s1 * k * k;
			const third = k === 2 ? (closer ? s1 * 8 : s1 / 8) : closer ? s1 * 2 * k : s1 / (2 * k);
			return {
				type: 'numeric',
				prompt: `The power density ${dist(d1)} from an antenna is ${s1} mW/m². What is it ${dist(d2)} from the antenna? Answer in mW/m².`,
				answer: ans,
				unit: 'mW/m²',
				distractors: [sig(lin), sig(wrongWay), sig(third)],
				explain: `Power density goes as 1/d². ${closer ? `${k} times closer` : `${k} times further`}, so ${closer ? `${k} × ${k} = ${k * k} times more` : `1/(${k} × ${k}) = 1/${k * k} of the power`}: S₂ = ${s1} × (${plain(d1)} ÷ ${plain(d2)})² = ${num(ans)} mW/m². (${closer ? 'Multiplying' : 'Dividing'} by just ${k} is the rule for field strength, not power density.)`
			};
		}
	},
	{
		id: 'rw-quarter',
		type: 'mc',
		difficulty: 3,
		block: 'field-strength',
		prompt: 'You measure 4 mV/m from a distant transmitter. How many times further from its antenna would you have to be to measure 1 mV/m?',
		choices: ['2 times as far', '4 times as far', '8 times as far', '16 times as far'],
		correct: 1,
		keepOrder: true,
		explain:
			'Field strength goes as 1/d: to bring it down to a quarter you must go 4 times as far. Twice as far brings the power density down to a quarter, but the field strength only to a half.'
	},
	{
		id: 'rw-pd-to-field',
		type: 'gen',
		difficulty: 3,
		block: 'field-strength',
		generate: (r) => {
			const n = r.pick([9, 16, 25, 100]);
			const ans = Math.sqrt(n);
			return {
				type: 'numeric',
				prompt: `You walk away from an antenna until the power density is <b>1/${n}</b> of what it was. How many times as far from the antenna are you now? Answer in times.`,
				answer: ans,
				unit: 'times',
				distractors: [n, n / 2, n * n],
				explain: `Power density goes as 1/d², so the distance went up by the square root of ${n}: ${ans} times as far, because ${ans} × ${ans} = ${n}. The field strength has dropped to 1/${ans}.`
			};
		}
	},
	{
		id: 'rw-far-field-rule',
		type: 'mc',
		difficulty: 2,
		block: 'field-strength',
		prompt: 'The rule “twice as far from the antenna, half the field strength” works:',
		choices: ['In the far field: about a wavelength or more from the antenna', 'Only in the near field, within a metre of the wire', 'Only for frequencies below about 1 MHz', 'Everywhere, even right next to the antenna'],
		correct: 0,
		explain:
			'The simple 1/d and 1/d² rules belong to the far field, where the wave has broken free. Close to the antenna (within about a wavelength) the fields are still forming and follow different rules.'
	},

	// ── polarisation ─────────────────────────────────────────────────────
	{
		id: 'rw-pol-field',
		type: 'mc',
		difficulty: 1,
		block: 'polarisation',
		prompt: 'The polarisation of a radio wave is the direction of its:',
		choices: ['Electric field (E)', 'Magnetic field (H)', 'Travel', 'Frequency, low or high'],
		correct: 0,
		explain: 'Polarisation is named after the electric field, measured against the ground: a vertically polarised wave has a vertical electric field.'
	},
	{
		id: 'rw-pol-decides',
		type: 'mc',
		difficulty: 1,
		block: 'polarisation',
		prompt: 'What decides the polarisation of the wave a station sends out?',
		choices: ['Which way its transmitting antenna points', 'Which frequency band it is transmitting on', 'How much power its transmitter puts out', 'Whether it is sending FM or SSB voice'],
		correct: 0,
		explain:
			'The electric field leaves parallel to the antenna, so a horizontal antenna sends horizontally polarised waves and a vertical one vertical. FM stations often use vertical antennas and SSB stations horizontal, but that is a habit: the antenna decides, not the mode.'
	},
	{
		id: 'rw-pol-antenna',
		type: 'gen',
		difficulty: 1,
		block: 'polarisation',
		generate: (r) => {
			const [what, pol] = r.pick<[string, string]>([
				['a horizontal wire antenna strung between two trees', 'Horizontal'],
				['a whip antenna standing upright on a car roof', 'Vertical'],
				['an upright handheld radio with its antenna pointing at the sky', 'Vertical'],
				['a beam antenna with its rods lying level with the ground', 'Horizontal'],
				['a vertical rod fixed to a chimney', 'Vertical']
			]);
			const other = pol === 'Vertical' ? 'Horizontal' : 'Vertical';
			return {
				type: 'mc',
				prompt: `What polarisation does a wave sent from <b>${what}</b> have?`,
				...choicesFrom(r, pol, [other, 'Elliptical', 'It depends on the frequency']),
				explain: `The electric field leaves parallel to the antenna, so ${what} sends ${pol.toLowerCase()}ly polarised waves, on any frequency. Elliptical polarisation usually comes from reflections on the way, for example off the ionosphere, not directly from one straight antenna.`
			};
		}
	},
	{
		id: 'rw-pol-h-dir',
		type: 'mc',
		difficulty: 3,
		block: 'polarisation',
		prompt: 'A radio wave is <b>vertically</b> polarised. Which way does its <b>magnetic</b> field point?',
		choices: ['Horizontally, at 90° to the electric field', 'Vertically, the same way as the electric field', 'Along the direction the wave travels', 'Nowhere: it has no magnetic field'],
		correct: 0,
		explain:
			'Vertically polarised means the electric field is vertical. The magnetic field is always at right angles to the electric field and to the direction of travel, so it is horizontal (across the path).'
	},
	{
		id: 'rw-pol-ionosphere',
		type: 'mc',
		difficulty: 2,
		block: 'polarisation',
		prompt: 'An HF signal arrives after bouncing off the ionosphere. What is its polarisation usually like?',
		choices: ['Elliptical: an ever-changing mix of both', 'Always vertical, whatever the antenna', 'Always horizontal, parallel to the ground', 'Exactly the same as when it left the antenna'],
		correct: 0,
		explain:
			'The ionosphere twists the polarisation, and keeps changing how much. The wave arrives elliptically polarised, so on long-distance HF paths the angle of your antenna matters much less.'
	},
	{
		id: 'rw-pol-mismatch',
		type: 'mc',
		difficulty: 3,
		block: 'polarisation',
		prompt:
			'You call a friend 15 km away on 2 m FM, holding your handheld radio upright. There is a clear line of sight between you, but your friend, using a horizontal beam antenna, hears you only very weakly. What is the most likely reason?',
		choices: ['The two antennas are cross-polarised', 'The ionosphere absorbs 2 m signals', 'FM can’t be received on a horizontal antenna', 'Signals on 2 m fade out long before 15 km'],
		correct: 0,
		explain:
			'Your upright handheld sends a vertical wave and their beam is horizontal: cross-polarised. On a direct, line-of-sight path the polarisation arrives unchanged, so very little signal gets in. Turning one antenna to match the other fixes it. The mode has nothing to do with it, the ionosphere plays no part on a 15 km line-of-sight path, and 2 m easily covers 15 km in line of sight.'
	},

	// ── the electromagnetic spectrum ─────────────────────────────────────
	{
		id: 'rw-ionising',
		type: 'gen',
		difficulty: 1,
		block: 'spectrum',
		generate: (r) => {
			const right = r.pick(['X-rays', 'Gamma rays']);
			return {
				type: 'mc',
				prompt: 'Which of these is <b>ionising</b> radiation?',
				...choicesFrom(r, right, ['Radio waves from a 400 W transmitter', 'Microwaves in a microwave oven', 'Infrared from a heater', 'Visible light', 'Wi-Fi signals at 2.4 GHz']),
				explain: `${right} carry enough energy to knock electrons off atoms. Everything from visible light downwards, including radio waves and microwaves at any power, is non-ionising. Ionising starts in the ultraviolet.`
			};
		}
	},
	{
		id: 'rw-radio-non-ionising',
		type: 'mc',
		difficulty: 2,
		block: 'spectrum',
		prompt: 'A powerful transmitter sends out 1000 W of radio waves. Is that ionising radiation?',
		choices: ['No: radio is non-ionising at any power', 'Yes: above about 1 kW radio becomes ionising', 'Only if it is on a microwave frequency', 'Yes: all radiation is ionising, like X-rays'],
		correct: 0,
		explain:
			'Whether radiation is ionising depends on its frequency, not its power. Radio is far below the ultraviolet, where ionising starts. Strong radio waves can still heat things, which is why the Safety module sets distances from antennas.'
	},
	{
		id: 'rw-spectrum-order',
		type: 'order',
		difficulty: 2,
		block: 'spectrum',
		prompt: 'Put these in order of frequency, lowest first.',
		items: ['Radio waves', 'Microwaves', 'Infrared', 'Visible light', 'Ultraviolet', 'X-rays', 'Gamma rays'],
		explain: 'Radio is at the bottom of the family and gamma rays at the top. Visible light sits between infrared (just below red) and ultraviolet (just above violet).'
	},
	{
		id: 'rw-rainbow',
		type: 'mc',
		difficulty: 1,
		block: 'spectrum',
		prompt: 'Which colour of visible light has the <b>lowest</b> frequency?',
		choices: ['Red', 'Violet', 'Green', 'Blue'],
		correct: 0,
		explain: 'Red is the lowest frequency we can see (about 400 THz), violet the highest (about 790 THz). Just below red comes infrared; just above violet, ultraviolet.'
	},
	{
		id: 'rw-radio-span',
		type: 'mc',
		difficulty: 2,
		block: 'spectrum',
		prompt: 'Roughly which frequencies does the <b>radio spectrum</b> cover?',
		choices: ['3 kHz to 3000 GHz', '30 kHz to 3 GHz', '400 THz to 790 THz', '20 Hz to 20 kHz'],
		correct: 0,
		explain:
			'The radio spectrum runs from 3 kHz to 3000 GHz (3 THz). 30 kHz to 3 GHz is just the five bands LF to UHF; 400 to 790 THz is visible light; 20 Hz to 20 kHz is what human ears can hear, as sound.'
	},
	{
		id: 'rw-light-vs-radio',
		type: 'mc',
		difficulty: 2,
		block: 'spectrum',
		prompt: 'Compared with visible light, radio waves have:',
		choices: [
			'A lower frequency, a longer wavelength, the same speed',
			'A higher frequency, a shorter wavelength, the same speed',
			'A lower frequency, a longer wavelength, a slower speed',
			'The same frequency, the same wavelength, a slower speed'
		],
		correct: 0,
		explain: 'All electromagnetic waves travel at the same speed, c. Radio has a much lower frequency than light, so its wavelength (c ÷ f) is much longer.'
	},
	{
		id: 'rw-terahertz',
		type: 'gen',
		difficulty: 2,
		block: 'spectrum',
		generate: (r) => {
			// distractors: converted the wrong way, not converted at all, and a million used where a thousand was needed (or the reverse)
			const [v, from, to, ans, wrong] = r.pick<[number, string, string, number, number[]]>([
				[3, 'THz', 'GHz', 3000, [0.003, 3, 3000000]],
				[400, 'THz', 'GHz', 400000, [0.4, 400, 400000000]],
				[1, 'THz', 'MHz', 1000000, [0.001, 1, 1000]],
				[3000, 'GHz', 'THz', 3, [3000000, 3000, 0.003]],
				[790, 'THz', 'GHz', 790000, [0.79, 790, 790000000]],
				[0.5, 'THz', 'GHz', 500, [0.0005, 0.5, 500000]]
			]);
			const how =
				to === 'MHz'
					? '1 THz = 1000 GHz = 1 000 000 MHz (tera is a million million, mega a million)'
					: from === 'THz'
						? `1 THz = 1000 GHz, so multiply by 1000: ${v} × 1000 = ${plain(ans)} GHz`
						: `1000 GHz = 1 THz, so divide by 1000: ${plain(v)} ÷ 1000 = ${ans} THz`;
			return {
				type: 'numeric',
				prompt: `How much is ${plain(v)} ${from} in ${to}? Answer in ${to}.`,
				answer: ans,
				unit: to,
				distractors: wrong,
				explain: `${how}. Going from a bigger unit to a smaller one, the number gets bigger; the other way round, it gets smaller.`
			};
		}
	},

	// ── the ITU bands ────────────────────────────────────────────────────
	{
		id: 'rw-itu-order',
		type: 'order',
		difficulty: 1,
		block: 'bands',
		prompt: 'Put these ITU bands in order of frequency, lowest first.',
		items: ['LF', 'MF', 'HF', 'VHF', 'UHF'],
		explain: 'Low, medium, high, very high, ultra high: LF 30–300 kHz, MF 300 kHz–3 MHz, HF 3–30 MHz, VHF 30–300 MHz, UHF 300 MHz–3 GHz. Each is ten times the one below.'
	},
	{
		id: 'rw-band-match',
		type: 'match',
		difficulty: 1,
		block: 'bands',
		prompt: 'Match each ITU band with its frequency range.',
		pairs: [
			['LF', '30–300 kHz'],
			['MF', '300 kHz–3 MHz'],
			['HF', '3–30 MHz'],
			['VHF', '30–300 MHz'],
			['UHF', '300 MHz–3 GHz']
		],
		explain: 'Every edge starts with a 3, and each band is ten times the one below: 30 k, 300 k, 3 M, 30 M, 300 M, 3 G.'
	},
	{
		id: 'rw-itu-band',
		type: 'gen',
		difficulty: 2,
		block: 'bands',
		generate: (r) => {
			const card = r.pick(CARD_POOL.filter((c) => c.lambda === undefined && !c.label.includes('amateur')));
			const band = ituBandOf(card.f)!.abbr;
			const [what, f] = card.label.split(' · ');
			return {
				type: 'mc',
				prompt: `${what} on <b>${f}</b>: which ITU band is that in?`,
				...choicesFrom(r, band, nearBands(band)),
				explain: `${f} is ${betweenOf(band)}, so it is ${band}.`
			};
		}
	},
	{
		id: 'rw-amateur-itu',
		type: 'gen',
		difficulty: 2,
		block: 'bands',
		generate: (r) => {
			const b = r.pick(AMATEUR_ITU);
			return {
				type: 'mc',
				prompt: `The <b>${b.band}</b> amateur band is in which ITU band?`,
				...choicesFrom(r, b.itu, nearBands(b.itu)),
				explain: `The ${b.band} band is around ${b.f}, which is in ${b.itu} (${rangeOf(b.itu)}). The pattern: 160 m is MF; all the bands from 80 m to 10 m are HF; 6 m, 4 m and 2 m are VHF; 70 cm and 23 cm are UHF.`
			};
		}
	},
	{
		id: 'rw-lambda-band',
		type: 'gen',
		difficulty: 3,
		block: 'bands',
		generate: (r) => {
			const m = r.pick([2000, 500, 40, 15, 5, 3, 0.6, 0.25]);
			const f = 3e8 / m;
			const band = ituBandOf(f)!.abbr;
			return {
				type: 'mc',
				prompt: `A radio wave is <b>${lengthText(m)}</b> long. Which ITU band is it in?`,
				...choicesFrom(r, band, nearBands(band)),
				explain: `First turn the wavelength into a frequency: f = 300 ÷ λ = 300 ÷ ${plain(m)} = ${num(300 / m)} MHz${f < 1e6 || f >= 1e9 ? ` = ${freqText(f)}` : ''}. That is ${betweenOf(band)}: ${band}.`
			};
		}
	},
	{
		id: 'rw-microwave-range',
		type: 'mc',
		difficulty: 1,
		block: 'bands',
		prompt: 'Which frequencies are called <b>microwaves</b>?',
		choices: ['1 GHz to 300 GHz', '300 MHz to 3 GHz', '3 GHz to 30 GHz', '400 THz to 790 THz'],
		correct: 0,
		explain: 'Microwaves run from 1 GHz to 300 GHz: they start inside UHF and carry on above it. 300 MHz to 3 GHz is UHF, 3 to 30 GHz is SHF, and 400 to 790 THz is visible light.'
	},
	{
		id: 'rw-microwave-which',
		type: 'gen',
		difficulty: 2,
		block: 'bands',
		generate: (r) => {
			// keys and distractors both come in MHz and in GHz, so the unit gives nothing away. Most distractors are UHF but
			// below 1 GHz: the classic trap (UHF starts at 300 MHz, microwaves only at 1 GHz).
			const right = r.pick(['1296 MHz', '2400 MHz', '3400 MHz', '1.3 GHz', '2.4 GHz', '5.7 GHz', '10 GHz', '24 GHz']);
			const mhz = (s: string) => parseFloat(s) * (s.endsWith('GHz') ? 1000 : 1);
			const ghz = r.pick(['0.43 GHz', '0.6 GHz', '0.9 GHz']);
			// never the same frequency twice (0.9 GHz and 900 MHz)
			const wrong = [ghz, ...r.sample(['435 MHz', '700 MHz', '900 MHz', '145 MHz', '50 MHz'].filter((s) => mhz(s) !== mhz(ghz)), 2)];
			const inMHz = (s: string) => (s.endsWith('GHz') ? `${s} = ${num(mhz(s), 4)} MHz` : s);
			const uhf = wrong.filter((s) => mhz(s) >= 300);
			const list = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0]);
			return {
				type: 'mc',
				prompt: 'Which of these frequencies is a <b>microwave</b> frequency?',
				choices: [right, ...wrong],
				correct: 0,
				explain: `Microwaves run from 1 GHz (1000 MHz) to 300 GHz, so ${inMHz(right)} is a microwave. The others are all below 1000 MHz: ${wrong.map(inMHz).join(', ')}.${uhf.length ? ` ${list(uhf)} ${uhf.length > 1 ? 'are' : 'is'} UHF, but UHF starts at 300 MHz and microwaves only at 1 GHz, so the bottom of UHF is not microwave.` : ''}`
			};
		}
	}
]);
