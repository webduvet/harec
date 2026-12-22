import { defineBank, choicesFrom } from './define';
import { sig, num } from '../format';
import { CASES, CAUSES, CAUSE_ORDER, TOOLS, toolInText, type Tool } from '../../content/data/emc-cases';
import { SERVICES, HARMONIC_HITS, serviceAt, mhzExact } from '../../content/data/emc-services';

const ORD: Record<number, string> = { 2: '2nd', 3: '3rd', 4: '4th', 5: '5th' };
const mhz = (x: number) => x.toFixed(3);
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
/** how a power or field ratio reads in words */
const TIMES: Record<string, string> = { '4': 'four times', '16': 'sixteen times', '0.25': 'a quarter of', '0.0625': 'a sixteenth of' };
const FIELD_TIMES: Record<string, string> = { '2': 'twice', '4': 'four times', '0.5': 'half', '0.25': 'a quarter of' };

export default defineBank('emc', 'A2', [
	// ── what is EMC ──────────────────────────────────────────────────────
	{
		id: 'em-emc-meaning',
		type: 'mc',
		difficulty: 1,
		block: 'what-is-emc',
		prompt: 'What does electromagnetic compatibility (EMC) mean?',
		choices: [
			'Equipment working side by side without upsetting each other',
			'Every device carrying the CE mark for the EU market',
			'A transmitter matched to its antenna with a low SWR',
			'Shielding that stops every device from giving off any RF at all'
		],
		correct: 0,
		explain:
			'EMC is about getting along: devices close together work properly without interfering with each other. A CE mark shows the maker followed the EMC rules, but it isn’t EMC itself. No device gives off zero RF, and matching is a different subject.'
	},
	{
		id: 'em-victim-led',
		type: 'mc',
		difficulty: 2,
		block: 'what-is-emc',
		prompt: 'Every evening your receiver fills with a buzz on 40 m. It stops the moment next door’s new LED garden lights switch off. What is going on?',
		choices: [
			'You are the victim: the lights are giving off the interference',
			'You are the source: your own transmitter is upsetting the lights',
			'Your own harmonics are coming back into your receiver',
			'Normal evening fading as the band conditions change'
		],
		correct: 0,
		explain:
			'EMC trouble works both ways. Here the noise comes and goes with the lights, and it is there while you only listen, so you are the victim. Poorly designed LED lighting can spray noise across the HF bands. Fading has nothing to do with a neighbour’s light switch.'
	},
	{
		id: 'em-examples',
		type: 'gen',
		difficulty: 1,
		block: 'what-is-emc',
		generate: (r) => {
			const right = r.pick([
				'A security light switches on whenever a nearby amateur transmits',
				'Computer speakers crackle in time with a neighbour’s transmissions',
				'A solar panel inverter fills the 20 m band with noise',
				'A house alarm goes off whenever the station next door is on the air',
				'Poorly made LED lamps cause a buzz across the HF bands'
			]);
			const { choices, correct } = choicesFrom(r, right, [
				'Signals fade slowly as the ionosphere changes through the day',
				'A signal is weak because the antenna is mounted too low',
				'A battery goes flat halfway through a field day',
				'A band is empty because it is closed for long-distance contacts',
				'A handheld can’t reach a repeater because it is out of range'
			]);
			return {
				type: 'mc',
				prompt: 'Which of these is an EMC (interference) problem?',
				choices,
				correct,
				explain:
					'EMC problems are about equipment upsetting other equipment: a transmitter upsetting a light, an alarm or speakers, or a noisy gadget drowning out your receiver. Fading, range and flat batteries are not interference.'
			};
		}
	},

	// ── routes ───────────────────────────────────────────────────────────
	{
		id: 'em-radiated-def',
		type: 'mc',
		difficulty: 1,
		block: 'routes',
		prompt: 'What is a radiated emission?',
		choices: [
			'RF that travels through the air as a radio wave',
			'RF that travels along the mains and other wiring',
			'Heat given off by a transmitter’s power amplifier',
			'Noise that a receiver makes inside its own circuits'
		],
		correct: 0,
		explain:
			'Radiated means through the air, as a radio wave. Real antennas send and receive it, and so do accidental ones: speaker leads, computer cables, even the tracks on a circuit board. RF travelling along wiring is the other route: conducted. “Radiated” here has nothing to do with heat.'
	},
	{
		id: 'em-entry-match',
		type: 'match',
		difficulty: 2,
		block: 'routes',
		prompt: 'Match each way your signal gets into a neighbour’s equipment to its name.',
		pairs: [
			['A TV’s rooftop aerial picks you up', 'Through the antenna input'],
			['Long speaker wires pick you up', 'Leads acting as an antenna'],
			['RF travels along the house wiring', 'Conducted along the mains'],
			['A circuit board inside a box picks you up', 'Direct pickup']
		],
		explain:
			'Radiated RF gets in through a real aerial (the antenna input), through leads acting as accidental antennas, or straight into the circuit board. Conducted RF arrives along wiring such as the mains.'
	},
	{
		id: 'em-entry-path',
		type: 'gen',
		difficulty: 2,
		block: 'routes',
		generate: (r) => {
			const C = ['Through its antenna input', 'Through its leads, acting as antennas', 'Conducted along the mains wiring', 'Directly into its circuit board'];
			const [story, k, why] = r.pick<[string, number, string]>([
				['A TV breaks up when you transmit, but only while its rooftop aerial is plugged in.', 0, 'Unplugging the aerial stops it, so the aerial is the way in.'],
				[
					'A neighbour’s hi-fi only started buzzing after they fitted 10 m long speaker wires. With short wires it was fine.',
					1,
					'Long wires make better accidental antennas: the speaker leads are picking you up.'
				],
				[
					'A filter fitted where the electricity supply enters a house cures buzzing in every room.',
					2,
					'A filter on the incoming supply only helps if the RF is travelling along the mains wiring.'
				],
				[
					'A battery kitchen timer, with no leads and no aerial, beeps when you transmit right next to it.',
					3,
					'With no leads and no aerial, the field must be reaching the circuit board directly.'
				]
			]);
			return {
				type: 'mc',
				prompt: `${story} How is the RF getting in?`,
				choices: C,
				correct: k,
				explain: `${why} The four ways in are the antenna input, leads acting as antennas, conduction along the mains, and direct pickup by the circuit board.`
			};
		}
	},

	// ── breakthrough or spurious ─────────────────────────────────────────
	{
		id: 'em-breakthrough-def',
		type: 'mc',
		difficulty: 1,
		block: 'immunity',
		prompt: 'A device misbehaves because it can’t cope with a clean, legal transmission nearby. What is this called?',
		choices: ['Breakthrough', 'A spurious emission', 'Harmonic radiation', 'Splatter'],
		correct: 0,
		explain:
			'Breakthrough: the signal is legitimate and clean, but the device isn’t immune enough. Spurious emissions, harmonics and splatter are all faults of the transmitter: real signals where they shouldn’t be.'
	},
	{
		id: 'em-two-categories',
		type: 'mc',
		difficulty: 3,
		block: 'immunity',
		prompt:
			'An analyser shows your signal is clean: no harmonics, no splatter. Yet next door’s old alarm goes off whenever you transmit. Which statement is right?',
		choices: [
			'Breakthrough: the alarm isn’t immune enough to a clean signal',
			'A spurious emission: interference is always the transmitter’s fault',
			'Your harmonics must be landing on the alarm’s radio channel',
			'Coincidence: the alarm would go off at those times anyway'
		],
		correct: 0,
		explain:
			'A clean signal means nothing unwanted is coming out of your transmitter, so this is breakthrough: the alarm lacks immunity. Interference isn’t always the transmitter’s fault. That doesn’t mean you shrug it off: you help with fixes at the alarm’s end, and with less power or more distance.'
	},
	{
		id: 'em-pir',
		type: 'mc',
		difficulty: 2,
		block: 'immunity',
		prompt: 'Why can an old PIR (passive infrared) security light switch on when a nearby station transmits on HF?',
		choices: [
			'It lacks immunity: its sensitive electronics react to the HF field',
			'Your signal heats the air in front of it, like a warm body',
			'Your harmonics land right on the frequency that its sensor listens on',
			'It is built to switch on when it detects any radio signal'
		],
		correct: 0,
		explain:
			'A PIR sensor watches for a tiny change in infrared, so its electronics are very sensitive. An old one with little immunity can react to a strong HF field as if something warm had moved: breakthrough. Newer sensors must be immune. A PIR has no radio frequency to land on, and your signal doesn’t warm anything noticeably.'
	},
	{
		id: 'em-audio-detect',
		type: 'mc',
		difficulty: 2,
		block: 'immunity',
		prompt: 'A neighbour’s hi-fi has no radio inside, yet your SSB voice comes out of its speakers as garbled speech. How?',
		choices: [
			'Its audio amplifier detects your RF, like a simple AM radio',
			'Its speaker cones are pushed directly by your radio waves',
			'Your harmonics fall right in the audio range it amplifies',
			'Your transmitter sends audio along the mains wiring to its socket'
		],
		correct: 0,
		explain:
			'Transistors are not perfectly linear, so an audio amplifier with RF on its leads acts as a detector, like the diode in a simple AM radio: the rise and fall of your signal’s strength comes out as sound. Harmonics are above your frequency, never down at audio, and a speaker cone can’t follow millions of cycles a second.'
	},
	{
		id: 'em-blocking',
		type: 'mc',
		difficulty: 3,
		block: 'immunity',
		prompt: 'Your 2 m signal is clean, but whenever you transmit, the station on next door’s FM radio fades away. What is happening, and what helps?',
		choices: [
			'Blocking: you overload its input; a filter at its aerial helps',
			'A spurious emission: fit a low-pass filter after your transmitter',
			'Splatter from overdrive: turn your microphone gain down',
			'Ordinary fading on the FM band: nothing to do with you'
		],
		correct: 0,
		explain:
			'Your clean 145 MHz signal is so strong at the radio’s input that its first stage overloads, and the station it wants fades: blocking, a kind of breakthrough. A filter in its aerial lead keeps your signal out. A low-pass filter at your transmitter can’t help: your signal is clean, and a 30 MHz low-pass filter would block 2 m altogether. Real fading doesn’t follow your transmissions.'
	},
	{
		id: 'em-ce-immunity',
		type: 'mc',
		difficulty: 1,
		block: 'immunity',
		prompt: 'Electronics sold in the EU must meet the EMC rules. What do these rules ask of a new TV’s immunity?',
		choices: [
			'A reasonable level of immunity to legitimate radio signals',
			'Complete immunity to any radio field, however strong',
			'Nothing: immunity rules apply to transmitters only',
			'Only that it gives off no RF of its own, nothing more'
		],
		correct: 0,
		explain:
			'The rules ask for reasonable immunity to legitimate signals, not perfect immunity: a transmitter right next to a TV can still upset it. They cover receiving equipment too, and they ask about both what a device gives off and what it can cope with. Older equipment, made before the rules, may have very little immunity.'
	},
	{
		id: 'em-spurious-where',
		type: 'mc',
		difficulty: 2,
		block: 'immunity',
		prompt: 'A harmonic from your transmitter is upsetting radios across a whole town. Where must the problem be fixed?',
		choices: [
			'At your transmitter, where the harmonic is made',
			'With a filter on every radio that is affected',
			'By each neighbour, who must fit their own filters',
			'At your antenna, by changing its polarisation'
		],
		correct: 0,
		explain:
			'Spurious emissions are real signals on other people’s frequencies, and they can reach a long way. Fixing every victim is not enough and is often impossible, so they must be cured at the transmitter.'
	},

	// ── field strength ───────────────────────────────────────────────────
	{
		id: 'em-field-factors',
		type: 'mc',
		difficulty: 1,
		block: 'field-strength',
		prompt: 'The strength of your field at a neighbour’s house depends mainly on which three things?',
		choices: [
			'The antenna type, the power and the distance',
			'The age, brand and price of their equipment',
			'The mode, the time of day and the band plan',
			'The SWR, the feeder length and the rig’s age'
		],
		correct: 0,
		explain:
			'Field strength depends on the antenna type, the power fed to it, and the distance. The neighbour’s equipment decides how much field it can cope with (its immunity), not how strong the field is.'
	},
	{
		id: 'em-field-distance',
		type: 'gen',
		difficulty: 2,
		block: 'field-strength',
		generate: (r) => {
			// distances in the far field for each band: beyond about one wavelength (2 m, 6 m, about 21 m)
			const [band, fields, distances] = r.pick<[string, number[], number[]]>([
				['2 m', [2, 3, 4, 6, 8], [5, 8, 10, 12, 15]],
				['6 m', [2, 3, 4, 6], [10, 12, 15, 20]],
				['20 m', [1.5, 2, 3, 4], [25, 30, 40, 50]]
			]);
			const E1 = r.pick(fields);
			const d1 = r.pick(distances);
			const k = r.pick([2, 3, 4]);
			const ans = sig(E1 / k, 3);
			return {
				type: 'numeric',
				prompt: `On the ${band} band, ${d1} m from your antenna (in the far field, beyond about one wavelength), the field is ${num(E1)} V/m. What is it at ${d1 * k} m, in the same direction? Answer in V/m.`,
				answer: ans,
				unit: 'V/m',
				// loose enough that two significant figures pass (1.3 for 1.33)
				tolerance: 0.03,
				distractors: [sig(E1 / (k * k), 3), sig(E1 * k, 3), E1],
				explain: `In the far field, the field strength falls in proportion to distance: ${k} times as far gives 1/${k} of the field. ${num(E1)} ÷ ${k} = ${num(ans)} V/m. Dividing by ${k * k} would be the rule for power density, not field strength.`
			};
		}
	},
	{
		id: 'em-field-power',
		type: 'gen',
		difficulty: 3,
		block: 'field-strength',
		generate: (r) => {
			const [P1, P2] = r.pick<[number, number]>([
				[25, 100],
				[100, 400],
				[400, 100],
				[100, 25],
				[10, 160],
				[160, 10]
			]);
			const E1 = r.pick([1.5, 2, 3, 5]);
			const ratio = P2 / P1;
			const fr = Math.sqrt(ratio);
			const ans = sig(E1 * fr, 3);
			const rule =
				ratio > 1
					? `${cap(TIMES[String(ratio)])} the power gives only ${FIELD_TIMES[String(fr)]} the field`
					: `${cap(TIMES[String(ratio)])} the power still leaves ${FIELD_TIMES[String(fr)]} the field`;
			return {
				type: 'numeric',
				prompt: `At ${P1} W your antenna makes a field of ${E1} V/m at a neighbour’s house. You change to ${P2} W, with the same antenna in the same place. What is the field there now? Answer in V/m.`,
				answer: ans,
				unit: 'V/m',
				distractors: [sig(E1 * ratio, 3), E1, sig(E1 / fr, 3)],
				explain: `Field strength goes with the square root of the power. ${P1} W → ${P2} W is ${TIMES[String(ratio)]} the power, and √${num(ratio, 4)} = ${num(fr)}: ${E1} × ${num(fr)} = ${num(ans)} V/m. ${rule}; changing the field by the full power ratio forgets the square root.`
			};
		}
	},
	{
		id: 'em-near-field-metal',
		type: 'mc',
		difficulty: 1,
		block: 'field-strength',
		prompt: 'What do metal gutters, fences and pipes in your antenna’s near field do?',
		choices: [
			'They soak up energy and re-radiate it, like extra antennas',
			'They shield the house behind them from your signal',
			'Nothing: only the far field can affect metal objects',
			'They earth the field, draining it all safely into the ground'
		],
		correct: 0,
		explain:
			'Close to the antenna the fields are strong. Metal there soaks up energy and sends it out again, like an extra, unplanned antenna, sometimes right next to someone’s electronics. It doesn’t shield anything, and being connected to the ground doesn’t make the RF vanish.'
	},
	{
		id: 'em-antenna-choice',
		type: 'mc',
		difficulty: 2,
		block: 'field-strength',
		prompt: 'Which set-up is least likely to cause EMC trouble?',
		choices: [
			'A half-wave dipole up in the garden, well away from the house',
			'An end-fed half-wave wire fed right at the shack window',
			'A small magnetic loop on the windowsill beside the computer',
			'A Yagi beam on the roof, aimed at the neighbour’s house'
		],
		correct: 0,
		explain:
			'Symmetrical antennas such as a dipole, kept away from houses, cause the least trouble. An end-fed wire often puts its feed point by the shack; a small loop has a surprisingly big near field and tempts you to put it close; and a Yagi should never be aimed at electronics.'
	},

	// ── common mode ──────────────────────────────────────────────────────
	{
		id: 'em-cm-what',
		type: 'mc',
		difficulty: 1,
		block: 'common-mode',
		prompt: 'Where does common-mode current flow on a coax feeder?',
		choices: ['On the outside of the braid', 'Along the centre conductor', 'On the inside surface of the braid', 'Through the plastic between the conductors'],
		correct: 0,
		explain:
			'The wanted signal flows along the centre conductor and back along the inside of the braid: equal and opposite, so it doesn’t radiate. Common-mode current is extra RF on the outside of the braid, and that does radiate.'
	},
	{
		id: 'em-choke-design',
		type: 'mc',
		difficulty: 2,
		block: 'common-mode',
		prompt: 'Which of these works as a common-mode choke on a coax feeder?',
		choices: [
			'Several turns of the coax wound through a ferrite ring',
			'One turn of insulating tape wrapped round the coax',
			'A capacitor connected across the coax connector',
			'A longer, straight run of coax with no coils in it'
		],
		correct: 0,
		explain:
			'Winding the coax through a ferrite ring (or threading ferrite rings over it, or coiling the coax) blocks current on the outside while the signal inside passes untouched. Coiling helps rather than hurts; tape does nothing; and a capacitor across the connector would short the signal.'
	},
	{
		id: 'em-ladder-line',
		type: 'mc',
		difficulty: 2,
		block: 'common-mode',
		prompt: 'Ladder line runs down a wall right beside a metal downpipe. What is likely to happen?',
		choices: [
			'Its two currents stop being equal and opposite, so it radiates',
			'Nothing: ladder line doesn’t notice metal close to it',
			'The downpipe earths the line, which cures any common-mode current',
			'The line works better, as the pipe acts as a shield'
		],
		correct: 0,
		explain:
			'Ladder line only stays quiet while its two currents are equal and opposite. Metal close by (or the ground, or sharp bends) upsets that balance and the line starts to radiate. A pipe beside it is no earth and no shield. If you can’t route it well, use coax.'
	},
	{
		id: 'em-coax-water',
		type: 'mc',
		difficulty: 2,
		block: 'common-mode',
		prompt: 'Water gets into a coax feeder. Which of these can happen?',
		choices: [
			'Its impedance changes, causing standing waves and radiation',
			'Nothing: the signal travels inside, away from the water',
			'Its loss falls, because water conducts electricity well',
			'Nothing until it freezes, which can then split the cable'
		],
		correct: 0,
		explain:
			'Once water is in, it creeps along the braid the way tea climbs a sugar cube. The cable no longer has the impedance the rig expects, so standing waves appear and it can radiate, especially near the connectors; in the end it may short for good. The water does harm long before any frost. Seal connectors, and bury only cable built for it.'
	},
	{
		id: 'em-balun-why',
		type: 'mc',
		difficulty: 2,
		block: 'common-mode',
		prompt: 'Why fit a 1:1 current balun where coax meets a dipole, even though no impedance change is needed?',
		choices: [
			'To stop common-mode current spilling onto the coax',
			'To change the 50 Ω coax to suit a 200 Ω antenna',
			'To filter out the harmonics before they reach the wire',
			'To earth the antenna and give lightning a path down'
		],
		correct: 0,
		explain:
			'A 1:1 balun changes no impedance (a 1:4 would do the 50 to 200 Ω job). Its job here is to keep RF off the outside of the braid. Removing harmonics is a filter’s job, and lightning protection is a separate matter.'
	},

	// ── cures ────────────────────────────────────────────────────────────
	{
		id: 'em-power-test',
		type: 'mc',
		difficulty: 1,
		block: 'cures',
		prompt: 'Your neighbour’s speakers buzz when you transmit. You turn the power down and the buzz stops. What should you do next?',
		choices: [
			'Find the cause and cure it before going back to full power',
			'Stay at low power for good and do nothing else',
			'Go straight back to full power: the test is over',
			'Fit an RF earth straight away, because earthing cures everything'
		],
		correct: 0,
		explain:
			'Less power is the first test: if the trouble goes away, it is linked to you. Then work out the cause (breakthrough, common mode or spurious) and fix that before going back up. No single fix cures everything.'
	},
	{
		id: 'em-hf-lpf',
		type: 'mc',
		difficulty: 1,
		block: 'cures',
		prompt: 'An HF station fits a low-pass filter after the transmitter. What cut-off frequency should it have?',
		choices: ['1.8 MHz', '3 MHz', '30 MHz', '300 MHz'],
		correct: 2,
		keepOrder: true,
		explain:
			'30 MHz: the top of HF. Every HF band passes, but harmonics above 30 MHz (falling on FM radio, TV and aircraft bands) are blocked. A lower cut-off would block your own bands; 300 MHz would let most harmonics through.'
	},
	{
		id: 'em-vhf-filter',
		type: 'gen',
		difficulty: 2,
		block: 'cures',
		generate: (r) => {
			const LPF = 'A low-pass filter with a 30 MHz cut-off';
			const BPF = 'A band-pass filter for that band';
			const [band, hf] = r.pick<[string, boolean]>([
				['the 40 m band (7 MHz)', true],
				['the 20 m band (14 MHz)', true],
				['the 10 m band (28 MHz)', true],
				['the 6 m band (50 MHz)', false],
				['the 2 m band (145 MHz)', false],
				['the 70 cm band (435 MHz)', false]
			]);
			const right = hf ? LPF : BPF;
			return {
				type: 'mc',
				prompt: hf
					? `Your HF station covers all the HF bands; today you are on ${band}. Which filter is the usual choice after the transmitter to cut harmonics?`
					: `You transmit on ${band} and want to stop your harmonics. Which filter is the usual choice after the transmitter?`,
				choices: [right, hf ? BPF : LPF, 'A high-pass filter with a 30 MHz cut-off', 'None: modern transmitters make no harmonics'],
				correct: 0,
				explain: hf
					? 'On HF, a 30 MHz low-pass filter passes every HF band and blocks harmonics above 30 MHz, so it is the usual choice; a band-pass filter suits only one band, so you would have to swap it as you changed bands. A high-pass filter would block your own signal, and every transmitter makes some harmonics.'
					: 'Above 30 MHz a 30 MHz low-pass filter would block your own signal completely. VHF and UHF stations use a band-pass filter that lets only their band through.'
			};
		}
	},
	{
		id: 'em-lpf-least',
		type: 'mc',
		difficulty: 3,
		block: 'cures',
		prompt: 'A neighbour’s hi-fi crackles when you transmit on 40 m. An analyser shows your signal is clean. Which of these is LEAST likely to help?',
		choices: [
			'A low-pass filter at your transmitter',
			'Ferrite chokes on the hi-fi’s speaker leads',
			'Moving your antenna further from their house',
			'Using less power'
		],
		correct: 0,
		explain:
			'The hi-fi is reacting to your clean 7 MHz signal (breakthrough). A low-pass filter passes 7 MHz untouched, so it changes nothing. Ferrites on the leads, more distance and less power all weaken what reaches the hi-fi.'
	},
	{
		id: 'em-decoupling',
		type: 'mc',
		difficulty: 1,
		block: 'cures',
		prompt: 'Why fit a small capacitor from a speaker lead to the metal case, right where the lead enters an amplifier?',
		choices: [
			'It gives RF a short cut to the case, while audio passes on',
			'It blocks the audio so that only the RF gets through',
			'It stores charge to keep the speaker voltage steady',
			'It turns the RF into heat inside, the way a ferrite ring does'
		],
		correct: 0,
		explain:
			'That is decoupling. A small capacitor has a low reactance at RF and a high one at audio, so RF takes the short cut to the case and never reaches the circuit, while the audio carries on. It works by diverting RF, not by heating like ferrite, and it often works alongside a ferrite ring.'
	},
	{
		id: 'em-covers-off',
		type: 'mc',
		difficulty: 1,
		block: 'cures',
		prompt: 'Why should you never transmit with an amplifier’s covers or shields removed?',
		choices: [
			'RF leaks in and out, and you face dangerous voltages',
			'The output power rises, as nothing is holding it back',
			'The SWR meter reads wrongly without the metal lid',
			'The amplifier runs cooler, which lowers its output'
		],
		correct: 0,
		explain:
			'The earthed metal box is a shield: it keeps RF in (and out). With the covers off you get EMC trouble, plus high voltages and strong fields right where your hands are. The lid doesn’t limit the power, and the meter and cooling are beside the point.'
	},
	{
		id: 'em-rf-earth-ie',
		type: 'mc',
		difficulty: 1,
		block: 'cures',
		prompt: 'In Ireland, what is required of an RF earth at home?',
		choices: [
			'Bond it to the protective earth and have an electrician certify it',
			'Keep it completely separate from the house’s own protective earth',
			'Connect it to the nearest metal water pipe, which counts as an earth',
			'Nothing: it only carries RF, so no safety checks are needed'
		],
		correct: 0,
		explain:
			'In Ireland an RF earth is treated like every other earth in a house: tied into the protective earth and certified by a qualified electrician. A separate, unbonded earth or a water pipe can be dangerous in a fault, and no earth is exempt from the wiring rules.'
	},
	{
		id: 'em-ferrite-turns',
		type: 'mc',
		difficulty: 2,
		block: 'cures',
		prompt: 'You fit a ferrite ring to a speaker lead to stop breakthrough. What works best?',
		choices: [
			'Several turns of the lead through one ring of a suitable grade',
			'A single clip-on ring: one pass is always the best',
			'A ring taped beside the lead, so the lead needn’t pass through it',
			'Any ferrite at all, since the grade makes no difference'
		],
		correct: 0,
		explain:
			'Several turns through one ring beat one pass through a single clip-on (a long row of rings on the cable works too). The grade matters: pick one made for the band that is causing trouble. A ring beside the lead does nothing: the lead must pass through it.'
	},

	// ── overdrive ────────────────────────────────────────────────────────
	{
		id: 'em-overdrive-main',
		type: 'mc',
		difficulty: 1,
		block: 'overdrive',
		prompt: 'What is the most common cause of distortion in a transmitter?',
		choices: ['Overdriving an amplifier', 'A badly matched antenna', 'Too long a coax feeder', 'Too little microphone gain'],
		correct: 0,
		explain:
			'Overdrive is the main culprit: an amplifier pushed past its limit flattens the peaks and creates harmonics and intermodulation products. The antenna and feeder carry the signal but don’t distort it, and too little mic gain only makes you quieter.'
	},
	{
		id: 'em-overdrive-internal',
		type: 'mc',
		difficulty: 2,
		block: 'overdrive',
		prompt: 'You don’t use an external amplifier. Can your transmitter still be overdriven?',
		choices: [
			'Yes: too much audio overdrives its own internal amplifiers',
			'No: only an external amplifier can ever be overdriven',
			'No: its automatic level control makes overdrive impossible',
			'Only on FM, where the amplifier always runs flat out'
		],
		correct: 0,
		explain:
			'Every transmitter has amplifiers inside. Feed it too much audio (microphone gain too high, or the computer’s output too loud for data modes) and they are overdriven. An overactive automatic level control can even make it worse.'
	},
	{
		id: 'em-harmonic-service',
		type: 'gen',
		difficulty: 2,
		block: 'overdrive',
		generate: (r) => {
			const hit = r.pick(HARMONIC_HITS);
			const fh = +(hit.f * hit.n).toFixed(2);
			const svc = serviceAt(fh)!;
			const { choices, correct } = choicesFrom(
				r,
				cap(svc.name),
				SERVICES.filter((s) => s !== svc).map((s) => cap(s.name))
			);
			return {
				type: 'mc',
				prompt: `You transmit on ${mhzExact(hit.f)} MHz and your transmitter’s ${ORD[hit.n]} harmonic is strong. Which service could it upset?`,
				choices,
				correct,
				explain: `The ${ORD[hit.n]} harmonic is ${hit.n} × ${mhzExact(hit.f)} = ${mhzExact(fh)} MHz, inside ${mhzExact(svc.lo)}–${mhzExact(svc.hi)} MHz: the band used for ${svc.name}. Harmonics can land far outside the amateur bands.`
			};
		}
	},
	{
		id: 'em-imd3',
		type: 'gen',
		difficulty: 3,
		block: 'overdrive',
		generate: (r) => {
			const [f1, f2] = r.pick<[number, number]>([
				[7.05, 7.052],
				[14.2, 14.203],
				[145.0, 145.025],
				[433.1, 433.15],
				[3.7, 3.705],
				[21.2, 21.202]
			]);
			const where = r.pick(['pass through an overdriven amplifier', 'reach an overloaded receiver’s first amplifier']);
			const above = r.chance(0.5);
			const ans = above ? 2 * f2 - f1 : 2 * f1 - f2;
			const wrong = r.sample([f1 + f2, (f1 + f2) / 2, above ? 2 * f2 : 2 * f1, f2 - f1], 3);
			const all = [ans, ...wrong].map((x) => +x.toFixed(4)).sort((a, b) => a - b);
			const working = above
				? `Just above: 2f₂ − f₁ = 2 × ${mhz(f2)} − ${mhz(f1)} = ${mhz(ans)} MHz. It sits as far above f₂ as f₂ is above f₁, too close to filter out.`
				: `Just below: 2f₁ − f₂ = 2 × ${mhz(f1)} − ${mhz(f2)} = ${mhz(ans)} MHz. It sits as far below f₁ as f₂ is above f₁, too close to filter out.`;
			return {
				type: 'mc',
				prompt: `Two signals, ${mhz(f1)} MHz and ${mhz(f2)} MHz, ${where}. At what frequency is the third-order intermodulation product just ${above ? 'above' : 'below'} the two signals?`,
				choices: all.map((x) => `${mhz(x)} MHz`),
				correct: all.indexOf(+ans.toFixed(4)),
				keepOrder: true,
				explain: `${working} The others don’t fit: the sum (${mhz(f1 + f2)} MHz) and the difference (${mhz(f2 - f1)} MHz) are second-order products, far away where a filter catches them; ${mhz(above ? 2 * f2 : 2 * f1)} MHz is just a 2nd harmonic; and the halfway point between the two isn’t a product at all.`
			};
		}
	},
	{
		id: 'em-alc',
		type: 'mc',
		difficulty: 2,
		block: 'overdrive',
		prompt: 'How can an overactive automatic level control (ALC) make distortion worse?',
		choices: [
			'It clamps down suddenly on peaks, which clips the signal',
			'It raises the SWR, so the amplifier sees a bad match',
			'It shifts the transmit frequency up into the next channel',
			'It switches the low-pass filter out when the drive is high'
		],
		correct: 0,
		explain:
			'ALC pulls the drive back when peaks get too big. Fed audio that is far too hot, it yanks the level about abruptly, and those sudden changes clip the signal, adding harmonics and splatter. It doesn’t touch the SWR, the frequency or the filter. The cure is sensible audio levels in the first place.'
	},

	// ── too wide ─────────────────────────────────────────────────────────
	{
		id: 'em-key-click-cause',
		type: 'mc',
		difficulty: 1,
		block: 'too-wide',
		prompt: 'What usually causes key clicks on a CW signal?',
		choices: [
			'Keying edges that are too sharp (rise time too short)',
			'Rise and fall times that are too long and gentle',
			'The frequency sliding a little when the key goes down',
			'An antenna that is badly matched, with a high SWR'
		],
		correct: 0,
		explain:
			'Sharp keying edges spread the signal over a wide range of frequencies: clicks. Rounded edges (a longer rise time, about 4–6 ms) keep it narrow. A frequency slide on key-down is chirp, a different fault, and the antenna can’t add clicks to a clean signal.'
	},
	{
		id: 'em-splatter-sound',
		type: 'mc',
		difficulty: 1,
		block: 'too-wide',
		prompt: 'What does SSB splatter sound like on a nearby frequency?',
		choices: [
			'Someone’s voice, loud and harsh but impossible to follow',
			'A steady whistle that doesn’t change with their voice',
			'A slow rise and fall in the strength of the signal',
			'Sharp clicks in time with somebody sending Morse'
		],
		correct: 0,
		explain:
			'Splatter is an overdriven voice spilling sideways: choppy, harsh noise that rises and falls with someone’s speech but can’t be understood. Clicks in time with Morse are key clicks; a steady whistle is a carrier; slow rising and falling is fading.'
	},
	{
		id: 'em-rise-time',
		type: 'mc',
		difficulty: 1,
		block: 'too-wide',
		prompt: 'Which CW rise and fall time is a good choice to avoid key clicks?',
		choices: ['Instant (0 ms)', '0.05 ms', '0.5 ms', '4–6 ms'],
		correct: 3,
		keepOrder: true,
		explain: 'About 4–6 ms rounds the edges enough to keep the signal narrow while still allowing fast Morse. Faster edges are not cleaner: they make clicks.'
	},
	{
		id: 'em-bandwidth-match',
		type: 'match',
		difficulty: 2,
		block: 'too-wide',
		prompt: 'Match each signal to the bandwidth it takes up.',
		pairs: [
			['Clean SSB voice', 'About 2.7 kHz'],
			['Overdriven SSB voice', 'Over 7 kHz'],
			['Clean CW', '50–200 Hz'],
			['Clean FSK data', 'About 300 Hz'],
			['FSK data with no pulse shaping', 'Over 3 kHz']
		],
		explain:
			'Fair shares: SSB about 2.7 kHz, CW 50–200 Hz, FSK about 300 Hz. Distortion makes each one far wider: overdriven SSB over 7 kHz, unshaped FSK over 3 kHz, and CW with key clicks well over 2 kHz.'
	},
	{
		id: 'em-fsk-shaping',
		type: 'mc',
		difficulty: 2,
		block: 'too-wide',
		prompt: 'An FSK data signal that should be about 300 Hz wide spreads over more than 3 kHz. What is the most likely cause?',
		choices: [
			'No pulse shaping, perhaps with an overdriven amplifier too',
			'A badly matched antenna reflecting some of the power back',
			'The automatic gain control in the receiving stations’ radios',
			'A 1:1 balun fitted at the antenna feed point'
		],
		correct: 0,
		explain:
			'Data modes need their switching rounded off (pulse shaping) just as CW does. Sudden jumps between tones spray clicks across kilohertz, and overdrive makes it worse. A mismatch or a balun doesn’t widen a signal, and the width is real, not something the receiver adds.'
	},
	{
		id: 'em-lpf-splatter',
		type: 'mc',
		difficulty: 3,
		block: 'too-wide',
		prompt: 'You are splattering 3 kHz either side of your 14.2 MHz signal. Will a 30 MHz low-pass filter fix it?',
		choices: [
			'No: splatter sits right beside 14.2 MHz and passes through',
			'Yes: a low-pass filter removes every kind of distortion',
			'Yes, as long as it goes after the antenna tuner',
			'No: only a high-pass filter can remove splatter'
		],
		correct: 0,
		explain:
			'A low-pass filter removes harmonics far above 30 MHz. Splatter sits a few kHz from your signal, so it goes through the filter with your signal. The cure is less drive or mic gain.'
	},

	// ── spurious ─────────────────────────────────────────────────────────
	{
		id: 'em-spurious-def',
		type: 'mc',
		difficulty: 1,
		block: 'spurious',
		prompt: 'What are spurious emissions?',
		choices: [
			'Unwanted signals sent besides the one you mean to send',
			'Any signal sent from inside an amateur band',
			'Signals reflected back down by the ionosphere',
			'Noise from other people’s gadgets that you hear in your receiver'
		],
		correct: 0,
		explain:
			'Spurious emissions (or spurious radiation) are the unwanted extras a transmitter sends: harmonics, mixing products, oscillations, noise. A small amount is allowed; too much is illegal. Noise from a neighbour’s gadget is interference you receive, not something you emit.'
	},
	{
		id: 'em-spurious-causes',
		type: 'gen',
		difficulty: 2,
		block: 'spurious',
		generate: (r) => {
			const right = r.pick([
				'An amplifier that isn’t perfectly linear',
				'A parasitic oscillation in an amplifier',
				'An amplifier oscillating slightly near its working frequency',
				'Phase noise from a frequency synthesiser',
				'Unwanted products from a mixer',
				'Unwanted frequencies a filter doesn’t fully remove',
				'Overmodulating an AM or SSB transmitter',
				'FM over-deviation'
			]);
			const { choices, correct } = choicesFrom(r, right, [
				'An antenna that is well matched to the feeder',
				'A choke balun where the coax meets the antenna',
				'Good-quality coax with sound connectors',
				'A gentle 5 ms rise time on CW keying',
				'Running the amplifier well below its limit',
				'A band-pass filter after a 2 m transmitter'
			]);
			return {
				type: 'mc',
				prompt: 'Which of these can cause spurious emissions?',
				choices,
				correct,
				explain:
					'Spurious emissions come from inside the transmitter: non-linear amplifiers, filter leftovers, mixer products, self-oscillation, parasitic oscillation, synthesiser spurs and phase noise, overmodulation and over-deviation. Good matching, good coax, a balun, gentle keying, modest drive and a band-pass filter all help to keep things clean.'
			};
		}
	},
	{
		id: 'em-parasitic',
		type: 'mc',
		difficulty: 2,
		block: 'spurious',
		prompt: 'What is a parasitic oscillation?',
		choices: [
			'Oscillation from a stray feedback loop, on an unrelated frequency',
			'A whole-number multiple of your transmit frequency',
			'An amplifier oscillating slightly near its working frequency',
			'A mixer leftover that moves along step for step whenever you retune'
		],
		correct: 0,
		explain:
			'A parasitic oscillation comes from a stray feedback loop and can be on a frequency quite unrelated to the one you are working on, so it typically doesn’t follow you when you retune. Oscillating near the working frequency is self-oscillation; multiples of your frequency are harmonics; a product that follows you as you retune comes from a mixer.'
	},
	{
		id: 'em-homebrew-harmonic',
		type: 'mc',
		difficulty: 2,
		block: 'spurious',
		section: 'B10',
		prompt: 'You built your own HF amplifier. A friend finds that its 3rd harmonic is far above the spurious emission limits. Who has to fix it?',
		choices: [
			'You: with home-built gear, keeping it clean is your job',
			'Nobody: home-built gear is exempt from emission limits',
			'The neighbours, by fitting filters to their own receivers',
			'The shop that sold you the parts for the amplifier'
		],
		correct: 0,
		explain:
			'Home-built gear needs no CE mark, but it isn’t exempt from the emission limits. With no maker to vouch for it, you are responsible for keeping it clean: an excessive harmonic must be fixed at the source, for example with a suitable output filter. Filtering every victim is not the answer, and the parts shop never promised anything about your design.'
	},
	{
		id: 'em-ie-spur-limits',
		type: 'mc',
		difficulty: 1,
		block: 'spurious',
		section: 'B10',
		prompt: 'Where are the spurious emission limits for Irish amateur stations set out?',
		choices: [
			'ComReg’s Amateur Station Licence Guidelines (09/45)',
			'The IARU Region 1 band plan for each band',
			'The ICNIRP guidelines on exposure to RF fields',
			'CEPT recommendation T/R 61-01 on operating abroad'
		],
		correct: 0,
		explain:
			'ComReg’s guidelines (09/45) set the limits, which depend on the band and when the transmitter was installed. You don’t need the numbers for the exam. Band plans organise the bands; ICNIRP covers human exposure; T/R 61-01 is about operating abroad.'
	},

	// ── detective ────────────────────────────────────────────────────────
	{
		id: 'em-diagnose',
		type: 'gen',
		difficulty: 3,
		block: 'detective',
		generate: (r) => {
			const c = r.pick(CASES);
			return {
				type: 'mc',
				prompt: `${c.story} ${c.clues.join(' ')} What is the root of the problem?`,
				choices: CAUSE_ORDER.map((k) => CAUSES[k].long),
				correct: CAUSE_ORDER.indexOf(c.cause),
				explain: c.verdict
			};
		}
	},
	{
		id: 'em-cure',
		type: 'gen',
		difficulty: 3,
		block: 'detective',
		generate: (r) => {
			const c = r.pick(CASES);
			const good = r.pick(c.good);
			// only clearly useless tools are offered as wrong answers, never the ones that partly help
			const wrong = r.sample(Object.keys(c.why) as Tool[], 3);
			const choices = [TOOLS[good], ...wrong.map((t) => TOOLS[t])];
			return {
				type: 'mc',
				prompt: `${c.story} ${c.clues.join(' ')} Which of these would cure it?`,
				choices,
				correct: 0,
				explain: `${c.verdict} Why not “${toolInText(wrong[0])}”? ${c.why[wrong[0]]}`
			};
		}
	},
	{
		id: 'em-steps-order',
		type: 'order',
		difficulty: 3,
		block: 'detective',
		prompt: 'A neighbour complains about interference. Put the steps in a sensible order.',
		items: [
			'Check it happens only when you transmit, and note the band, mode, power and time',
			'Try again with less power',
			'Work out what is reaching the victim',
			'Fix it at the right end, then go back to normal power and check'
		],
		explain:
			'First prove the link to you and keep notes. Less power is a quick test. Then decide what is reaching the victim (your wanted signal, junk from your transmitter, or not you at all), cure it at the right end, and check again at normal power.'
	}
]);
