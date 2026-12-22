import { defineBank, choicesFrom } from './define';
import { num, sig } from '../format';
import { MAINS_POOL, PLUG_FUSES, rightFuse, fmtA, fmtW } from '../../content/data/safety-fuses';

/** "a" or "an" by the sound of the next word: an electric drill, an 8 m mast, an 18 m mast, a 3D printer, a 10 m mast. */
const an = (next: string) => (/^(?:[aeio]|u(?!ni)|8|1[18](?!\d))/i.test(next) ? 'an' : 'a');
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Lower-case a name for use mid-sentence, but leave "3D printer" or an acronym alone. */
const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

/** Mains appliances drawing more than 1 A, so a 1 A fuse is always too small. */
const FUSE_POOL = MAINS_POOL.filter((a) => a.amps > 1.1);

export default defineBank('safety', 'A1', [
	// ── electricity and the body ────────────────────────────────────────
	{
		id: 'sf-current-kills',
		type: 'mc',
		difficulty: 1,
		block: 'body',
		prompt: 'In an electric shock, what actually does the harm to the body?',
		choices: [
			'The current that flows through the body',
			'The voltage on its own, whatever current it pushes',
			'The power rating of the equipment, in watts',
			'The frequency of the supply, and nothing else'
		],
		correct: 0,
		explain:
			'It is the current through the body that upsets nerves and the heart: about 50 mA across the chest can stop the heart pumping. Voltage matters because it decides how much current gets through your resistance (I = V ÷ R), but a high voltage with no path for current does nothing at all.'
	},
	{
		id: 'sf-heart-current',
		type: 'mc',
		difficulty: 1,
		block: 'body',
		prompt: 'Roughly how much current through the chest can throw the heart into fibrillation, a useless quiver instead of a beat?',
		choices: ['0.5 mA', '50 mA', '5 A', '50 A'],
		correct: 1,
		keepOrder: true,
		explain:
			'About 50 mA: a twentieth of an amp, far too small to blow a fuse. 0.5 mA is about what you would barely feel. 5 A and 50 A are fuse-sized currents: mixing up mA and A is the classic slip.'
	},
	{
		id: 'sf-low-voltage',
		type: 'mc',
		difficulty: 2,
		block: 'body',
		prompt: 'Which statement about low voltages is true?',
		choices: [
			'Even about 30 V can kill if the skin is wet and the contact is good',
			'Only the mains voltage and anything above it can cause a fatal shock',
			'Direct current (DC) can’t give a shock: only AC can',
			'A supply rated at only 1 A is always safe to touch'
		],
		correct: 0,
		explain:
			'With wet or broken skin and a firm grip, the body’s resistance can drop to a few hundred ohms: 30 V ÷ 550 Ω ≈ 55 mA, enough to stop a heart. DC shocks too. And a supply’s current rating says what it can deliver, not what flows through you: that is set by V ÷ R.'
	},
	{
		id: 'sf-shock-order',
		type: 'order',
		difficulty: 1,
		block: 'body',
		prompt: 'Someone is receiving an electric shock. Put these steps in the right order.',
		items: [
			'Switch off the power, without touching them',
			'Make sure they are in a safe place',
			'Call for help',
			'Start CPR if it is needed and you are trained to'
		],
		explain:
			'Power off first: touch them while the supply is on and you become part of the circuit too. Then make sure they are somewhere safe, call for help, and start CPR (chest compressions) only if it is needed and you know how.'
	},
	{
		id: 'sf-body-current',
		type: 'gen',
		difficulty: 2,
		block: 'body',
		generate: (r) => {
			const [V, R] = r.pick<[number, number]>([
				[30, 500],
				[50, 1000],
				[50, 2000],
				[110, 1000],
				[110, 2000],
				[230, 1000],
				[230, 2000],
				[230, 5000],
				[30, 1000],
				[110, 5000]
			]);
			const amps = V / R;
			const mA = sig(amps * 1000, 3);
			const verdict =
				mA >= 50
					? 'That is at or above the 50 mA that can stop a heart: potentially fatal.'
					: mA >= 10
						? 'That is below 50 mA, but enough to clamp your muscles so you can’t let go.'
						: 'That is painful but below the level that clamps muscles. With wetter skin it could be far more.';
			return {
				type: 'numeric',
				prompt: `With sweaty hands, the path through someone’s body from one hand to the other has a resistance of about ${num(R)} Ω. If they touch ${V} V, how much current flows through them? Answer in mA.`,
				answer: mA,
				unit: 'mA',
				distractors: [sig(amps, 3), sig(R / V, 3), sig(mA * 10, 3)],
				explain: `I = V ÷ R = ${V} V ÷ ${num(R)} Ω = ${num(amps, 3)} A = ${num(mA)} mA (1 A = 1000 mA). ${verdict}`
			};
		}
	},

	// ── mains: switch, RCD, earth ───────────────────────────────────────
	{
		id: 'sf-rcd-how',
		type: 'gen',
		difficulty: 1,
		block: 'mains',
		generate: (r) =>
			r.chance(0.5)
				? {
						type: 'mc',
						prompt: 'What makes an RCD (residual current device, on older installations called an ELCB) switch off the supply?',
						choices: [
							'Live and neutral currents differ by its rating, usually 30 mA',
							'The total current in the circuit rises above its rating of 30 A',
							'The mains voltage rises above its normal 230 V',
							'The earth wire in the circuit becomes warm'
						],
						correct: 0,
						explain:
							'An RCD compares the current going out on live with the current coming back on neutral. If they differ by its rating (usually 30 mA), some current is escaping another way, perhaps through a person, and it trips in a fraction of a second. Overcurrent is the fuse’s or breaker’s job.'
					}
				: {
						type: 'mc',
						prompt: 'How often should you press the TEST button on an RCD?',
						choices: ['Regularly: at least twice a year', 'Only after it has tripped by itself', 'Never: pressing it wears the RCD out', 'Just once, when it is first fitted'],
						correct: 0,
						explain:
							'Press TEST at least twice a year. It leaks a small current past the RCD on purpose, so a working RCD trips. An RCD that doesn’t trip on test won’t save anyone in a real fault.'
					}
	},
	{
		id: 'sf-fuse-vs-rcd',
		type: 'mc',
		difficulty: 3,
		block: 'mains',
		prompt:
			'An appliance with a broken earth wire develops a fault that makes its metal case live. The circuit has a 13 A fuse but no RCD. Someone touches the case and 50 mA flows through them to earth. What happens?',
		choices: [
			'Nothing trips: 50 mA is far too small to blow a 13 A fuse',
			'The fuse blows at once, because the current is dangerous',
			'The circuit breaker trips, because current is flowing to earth',
			'The voltage on the case drops to a safe level as current flows'
		],
		correct: 0,
		explain:
			'Fuses and circuit breakers (MCBs) react to amps, to protect cables: 50 mA is a tiny fraction of 13 A, so they hold and the current keeps flowing. Spotting current escaping to earth is exactly what an RCD does: it would have tripped at 30 mA.'
	},
	{
		id: 'sf-master-switch',
		type: 'mc',
		difficulty: 2,
		block: 'mains',
		prompt: 'Which is the best main power switch for a radio station?',
		choices: [
			'A double-pole switch, breaking live and neutral, that everyone in the house knows',
			'A single-pole switch in the neutral wire only, kept safely out of sight behind the desk',
			'A switch in the earth wire, so that the earth is cut off in a fault',
			'None: the on/off switch on each radio is enough on its own'
		],
		correct: 0,
		explain:
			'A double-pole switch disconnects both live and neutral, and in an emergency anyone in the house must be able to find it. Switching only the neutral leaves the equipment live. Never put a switch in the earth: it must always stay connected.'
	},
	{
		id: 'sf-earthing',
		type: 'gen',
		difficulty: 3,
		block: 'mains',
		generate: (r) => {
			const good: [string, string][] = [
				['Each unit has its own strap to one common earthing point', 'Each unit gets its own strap to one common earthing point, so unplugging one never leaves another unearthed.'],
				['Every earth in the station is bonded to the house’s protective earth', 'All earths, including any RF earth rod, must be bonded to the house’s protective earth: separate earths can sit at different voltages in a fault.'],
				['12 V radios are connected to the earthing point by their earth terminals', 'A 12–14 V radio gets no earth from its DC supply, so its earth terminal must be connected to the earthing point.'],
				['Microphones and keys are either fully insulated or properly earthed', 'Anything you touch while operating, such as microphones and keys, must be fully insulated or properly earthed.']
			];
			const bad = [
				'Earth straps run from one unit to the next, in a chain, ending at the earth',
				'The antenna has its own earth rod, kept separate from the house earth',
				'The earthing follows advice written for another country’s mains system',
				'The braid of the antenna coax is the only earth that the station has',
				'The thinnest wire that fits is used, since earth wires normally carry no current'
			];
			const [right, why] = r.pick(good);
			return {
				type: 'mc',
				prompt: 'Which of these is good earthing practice in a radio station?',
				...choicesFrom(r, right, bad),
				explain: `${why} The traps: chaining earths from unit to unit, unbonded separate earth rods, and foreign advice that doesn’t fit the local mains system.`
			};
		}
	},
	{
		id: 'sf-wire-colours',
		type: 'match',
		difficulty: 1,
		block: 'mains',
		prompt: 'Match each wire colour in a mains cable to its job.',
		pairs: [
			['Brown', 'Live'],
			['Blue', 'Neutral'],
			['Green with a yellow stripe', 'Earth']
		],
		explain: 'Brown is live (it brings the current), blue is neutral (it takes it back) and green/yellow is the protective earth, which normally carries nothing.'
	},
	{
		id: 'sf-safe-electric',
		type: 'mc',
		difficulty: 1,
		block: 'mains',
		tags: ['ireland'],
		prompt: 'In Ireland, who should install or certify the mains supply, safety devices and protective earth of your station, and what should you get at the end?',
		choices: [
			'A qualified electrician, who gives you a Safe Electric completion certificate',
			'You yourself, because your amateur licence covers the whole station’s wiring',
			'ComReg, which inspects each new station and issues a station safety certificate',
			'The shop that sold you the radio, which gives you a CE certificate for the wiring'
		],
		correct: 0,
		explain:
			'House wiring is a job for a qualified electrician: the supply to the station, its RCDs and switches, and any protective earth you add. In Ireland you should get a Safe Electric completion certificate, which confirms the work meets the national wiring rules and the protective earth works. Your licence covers radio, not wiring; ComReg doesn’t inspect house wiring; and a CE mark is about products, not installations.'
	},

	// ── plugs, cables and fuses ─────────────────────────────────────────
	{
		id: 'sf-fuse-pick',
		type: 'gen',
		difficulty: 2,
		block: 'fuses',
		generate: (r) => {
			const a = r.pick(FUSE_POOL);
			const fuse = rightFuse(a);
			const options = [1, ...PLUG_FUSES];
			return {
				type: 'mc',
				prompt: `${cap(an(a.name))} ${lowerFirst(a.name)} is rated ${fmtW(a.watts ?? 0)} W on 230 V mains. Which plug fuse should you fit?`,
				choices: options.map((f) => `${f} A`),
				correct: options.indexOf(fuse),
				keepOrder: true,
				explain: `I = P ÷ V = ${fmtW(a.watts ?? 0)} ÷ 230 = ${fmtA(a.amps)} A. The lowest rating above that, with a little margin, is ${fuse} A. A smaller fuse is below what the device draws in normal use, so it would blow; a bigger one would let a fault overheat the lead before it blew.`
			};
		}
	},
	{
		id: 'sf-fuse-max-power',
		type: 'gen',
		difficulty: 2,
		block: 'fuses',
		generate: (r) => {
			const F = r.pick([2, 3, 5, 7, 10, 13]);
			const P = 230 * F;
			return {
				type: 'numeric',
				prompt: `What is the most power a device can draw from 230 V mains before the current reaches the rating of a ${F} A fuse? Answer in W.`,
				answer: P,
				unit: 'W',
				distractors: [sig(230 / F, 3), sig(P * 1.414, 3), sig(P / 1000, 3)],
				explain: `P = V × I = 230 V × ${F} A = ${fmtW(P)} W. That leaves no margin at all, so keep the load a bit below it. (230 ÷ ${F} divides when it should multiply, and the 1.414 peak factor doesn’t belong here: 230 V is already the rms value.)`
			};
		}
	},
	{
		id: 'sf-fuse-live',
		type: 'mc',
		difficulty: 1,
		block: 'fuses',
		prompt: 'In a fused mains plug, which wire is the fuse connected in?',
		choices: ['The live (brown) wire', 'The neutral (blue) wire', 'The earth (green/yellow) wire', 'Both the live and the neutral wires'],
		correct: 0,
		explain:
			'The fuse goes in the live, on the equipment side of the switch, so a blown fuse disconnects the device from the live supply. In the neutral it would blow and still leave the device live. The earth must never be fused or switched.'
	},
	{
		id: 'sf-dc-fuse',
		type: 'mc',
		difficulty: 2,
		block: 'fuses',
		prompt: 'Where should the fuses go in the DC power leads of a 100 W transceiver running from a 13.8 V supply?',
		choices: [
			'In both the positive and negative leads, close to the supply',
			'In the negative lead only, as close as possible to the radio itself',
			'Nowhere: 13.8 V is too low to be dangerous',
			'In the positive lead only, right next to the radio’s own socket'
		],
		correct: 0,
		explain:
			'A fuse protects only the wire on the far side of it, so put it at the supply (or battery) end. Fusing both leads covers a fault on either side. 13.8 V won’t shock you, but a big supply or battery can push hundreds of amps into a short: a real fire risk.'
	},

	// ── high voltage ────────────────────────────────────────────────────
	{
		id: 'sf-bleeder',
		type: 'mc',
		difficulty: 1,
		block: 'high-voltage',
		prompt: 'What is the job of a bleeder resistor in a high-voltage power supply?',
		choices: [
			'To slowly discharge the smoothing capacitors after switch-off',
			'To limit the current flowing through the valves while transmitting',
			'To drain unwanted RF from the supply to earth',
			'To measure the high voltage for the front-panel meter'
		],
		correct: 0,
		explain:
			'A bleeder is a high-value resistor across each smoothing capacitor. It slowly lets the stored charge leak away after switch-off. But bleeders fail without warning, so never rely on one: use a shorting stick.'
	},
	{
		id: 'sf-shorting-stick',
		type: 'mc',
		difficulty: 2,
		block: 'high-voltage',
		prompt: 'A valve amplifier has been switched off and unplugged for an hour. Before you touch anything inside, you should:',
		choices: [
			'Discharge the capacitors with a shorting stick, then check them with a proven meter',
			'Go straight ahead: the bleeder resistors will certainly have drained the capacitors by now',
			'Wait another hour, which gives any remaining charge time to leak away',
			'Measure across the capacitors with your meter, and start work as soon as it reads 0 V'
		],
		correct: 0,
		explain:
			'Smoothing capacitors can hold a lethal charge for months, and bleeder resistors fail. Waiting proves nothing. Short them with a shorting stick, and measure with a meter you have just checked on a known live source: an unchecked meter can read 0 V because it is broken.'
	},
	{
		id: 'sf-interlock',
		type: 'mc',
		difficulty: 1,
		block: 'high-voltage',
		prompt: 'What does the micro-switch on the cover of a valve amplifier do?',
		choices: [
			'It cuts off the high-voltage supply when the cover is removed',
			'It switches the amplifier to standby whenever you are receiving',
			'It turns on the cooling fan when the cover gets warm',
			'It earths the antenna whenever the amplifier is off'
		],
		correct: 0,
		explain:
			'It is an interlock: lift the cover and the switch opens, disconnecting the high-voltage supply. It is a second line of defence only: the smoothing capacitors can still be charged, so switch off, unplug and discharge them as well.'
	},
	{
		id: 'sf-prove-meter',
		type: 'mc',
		difficulty: 2,
		block: 'high-voltage',
		prompt: 'You are about to use a multimeter to check that a circuit is dead. What should you do first?',
		choices: [
			'Check the meter on a known live source, to prove it works',
			'Set the meter to its highest current range',
			'Touch the two probes together to zero the meter',
			'Nothing: a digital meter always shows a warning when it is faulty'
		],
		correct: 0,
		explain:
			'A meter with a flat battery, a blown fuse or a broken lead reads 0 V on everything, including a live circuit. Checking it on a source you know is live is the only way to trust a 0 V reading. (On a current range, the meter is close to a short circuit: dangerous across a voltage.)'
	},
	{
		id: 'sf-rf-choke',
		type: 'mc',
		difficulty: 3,
		block: 'high-voltage',
		prompt: 'Why is an RF choke often fitted from the output socket of a valve amplifier to ground?',
		choices: [
			'If the DC-blocking capacitor fails short, it keeps the high voltage off the antenna',
			'It filters out all the harmonics of the transmitted signal before they can reach the antenna',
			'It matches the high impedance of the valve to the 50 Ω antenna cable',
			'It stops RF from the amplifier getting back into the mains supply'
		],
		correct: 0,
		explain:
			'A choke is a coil that passes DC easily but blocks RF, so normally it does nothing. A capacitor keeps the valve’s high DC voltage off the output. If that capacitor fails short, the choke shorts the DC to ground (blowing a fuse) instead of letting thousands of volts reach the coax and antenna. Harmonics need a filter, and matching needs a matching network.'
	},
	{
		id: 'sf-live-work',
		type: 'gen',
		difficulty: 2,
		block: 'high-voltage',
		generate: (r) => {
			const good: [string, string][] = [
				['Plug it in through a 30 mA plug-in RCD if the circuit has none', 'A 30 mA plug-in RCD cuts the power if current starts escaping through you to earth.'],
				['Take off your watch, rings and other jewellery first', 'Metal jewellery can short a circuit (and get red hot) or give current a path through you.'],
				['Work with one hand, keeping the other away from earthed metal', 'One hand only: then current can’t cross your chest from hand to hand.'],
				['Stand on a dry insulating mat while you work', 'An insulating mat takes away the path from your hand down to your feet.']
			];
			const bad = [
				'Hold the earthed chassis with your free hand to steady yourself',
				'Keep your metal watch on, so that you can time the adjustment exactly',
				'Use both hands, so that the job is over and done with more quickly',
				'Rely on the 13 A plug fuse to protect you from a shock'
			];
			const [right, why] = r.pick(good);
			return {
				type: 'mc',
				prompt: 'You have to adjust a circuit while it is switched on. Which of these is a sensible precaution?',
				...choicesFrom(r, right, bad),
				explain: `${why} Avoid live work whenever you can. When you can’t: plug-in RCD, no jewellery, one hand, and nothing earthed within reach of the other. A fuse never protects you from a shock.`
			};
		}
	},

	// ── batteries, vehicles and chemicals ───────────────────────────────
	{
		id: 'sf-battery-short',
		type: 'mc',
		difficulty: 1,
		block: 'batteries',
		prompt: 'What is the main danger of a large 12 V car battery in the shack?',
		choices: [
			'A short circuit across it can cause a fire or even an explosion',
			'A deadly electric shock if you touch both terminals with dry hands',
			'Strong radio interference coming from the battery itself',
			'None at all: 12 V is far too low to be dangerous'
		],
		correct: 0,
		explain:
			'12 V can’t push much current through dry skin. But a big battery can deliver hundreds of amps into a short: a dropped spanner glows red, cables melt and burn, and a lead-acid battery can explode. Fuse both leads, close to the battery.'
	},
	{
		id: 'sf-mobile',
		type: 'gen',
		difficulty: 1,
		block: 'batteries',
		generate: (r) => {
			const good = [
				'Fuses in both the positive and negative battery leads',
				'A hands-free microphone, so you can concentrate on driving',
				'Changing bands only when the car is parked',
				'Switching off the engine and the radio while refuelling',
				'Carrying a suitable fire extinguisher',
				'An easy-to-reach two-pole master switch',
				'Mounting the radio securely'
			];
			const bad = [
				'One fuse, in the negative battery lead only',
				'Changing bands while driving, as long as the road is quiet',
				'Leaving the radio on while refuelling, as long as you only listen',
				'Leaving the radio loose on the seat so that it is easy to reach',
				'Holding the microphone while driving, for short calls only'
			];
			const right = r.pick(good);
			return {
				type: 'mc',
				prompt: 'Which of these is good practice for a mobile station in a car?',
				...choicesFrom(r, right, bad),
				explain:
					'Good mobile practice: mount everything securely (a loose radio flies in a crash), fuse both battery leads, use a hands-free microphone and make big adjustments only when parked, fit a two-pole master switch you can reach, switch off the engine and radio when refuelling, and carry a fire extinguisher. Always obey the law on using radios while driving.'
			};
		}
	},
	{
		id: 'sf-soldering',
		type: 'mc',
		difficulty: 1,
		block: 'batteries',
		prompt: 'Which of these is good practice when soldering?',
		choices: [
			'Work in a well-ventilated room and wear eye protection',
			'Close the windows so that draughts don’t cool the joint',
			'Lean in close so you can see the joint through the smoke',
			'Skip the safety glasses: solder doesn’t spit when it melts'
		],
		correct: 0,
		explain:
			'The smoke from the flux irritates your lungs, so ventilate the room or use a fume extractor, and keep your face out of the smoke. Hot solder can spit: wear eye protection. Lead-free solder avoids handling lead at all.'
	},
	{
		id: 'sf-rohs',
		type: 'mc',
		difficulty: 2,
		block: 'batteries',
		prompt: 'A component is described as RoHS-compliant. What does that tell you?',
		choices: [
			'It contains only tiny amounts, if any, of substances such as lead and mercury',
			'It is rated for use at radio frequencies, all the way up to the microwave bands',
			'It has passed a test showing it is safe for RF exposure near people',
			'It is insulated well enough to connect directly to the mains'
		],
		correct: 0,
		explain:
			'RoHS is the EU’s Restriction of Hazardous Substances: it limits lead, mercury, cadmium and a few others in electronics. Old equipment built before these rules may still contain them, so handle it with care.'
	},

	// ── RF burns ────────────────────────────────────────────────────────
	{
		id: 'sf-rf-burn',
		type: 'gen',
		difficulty: 1,
		block: 'rf-burns',
		generate: (r) =>
			r.chance(0.5)
				? {
						type: 'mc',
						prompt: 'What is the most immediate danger of touching an antenna while it is transmitting?',
						choices: [
							'An RF burn, which can be deep and very painful',
							'Radioactive contamination of the skin',
							'None: amateur power levels are far too low to harm you',
							'A mains shock from the radio’s 230 V supply'
						],
						correct: 0,
						explain:
							'RF current flowing into your skin heats it fast: an RF burn, which can be skin-deep or go much deeper. A high RF voltage can even arc across a small gap before you touch. RF is not radioactive, and even modest power can burn.'
					}
				: {
						type: 'mc',
						prompt: 'How should you treat an RF burn?',
						choices: [
							'Cool it under tepid running water, and get medical help if it is large or deep',
							'Hold ice against it for as long as you can bear',
							'Spread butter or cream on it to keep the air out',
							'Leave it alone: RF burns are always skin-deep, so they quickly heal by themselves'
						],
						correct: 0,
						explain:
							'Treat it like any other burn: cool it under tepid (lukewarm) running water, not ice, and see a doctor if it is large or deep. RF burns can go much deeper than they look.'
					}
	},
	{
		id: 'sf-hot-spot',
		type: 'gen',
		difficulty: 1,
		block: 'rf-burns',
		generate: (r) => {
			const v = r.pick([
				{
					what: 'a half-wave dipole fed at its centre',
					right: 'At both ends of the wire',
					wrong: ['At the feed point in the centre', 'It is the same all along the wire', 'Halfway between the centre and each end'],
					why: 'On a half-wave dipole the current is biggest at the centre feed point and the voltage is biggest at the two ends.'
				},
				{
					what: 'a quarter-wave vertical fed at its base',
					right: 'At the top',
					wrong: ['At the base, where it is fed', 'Halfway up', 'It is the same all the way up'],
					why: 'On a quarter-wave vertical the current is biggest at the base (the feed point) and the voltage is biggest at the top.'
				},
				{
					what: 'an inverted-V dipole hung from a single mast',
					right: 'At its two ends, which are also its lowest points',
					wrong: ['At the feed point, high up at the very top of the mast', 'Halfway along each of its two sloping legs', 'It is the same all along the wire'],
					why: 'An inverted-V is a dipole with its legs sloping down: the voltage is highest at the ends, which are also the parts nearest the ground. Keep them out of reach.'
				}
			]);
			return {
				type: 'mc',
				prompt: `Where is the RF voltage highest on ${v.what}, so that arcs and burns are most likely there?`,
				choices: [v.right, ...v.wrong],
				correct: 0,
				explain: `${v.why} The feed point carries the most current but the least voltage: don’t mix the two up.`
			};
		}
	},
	{
		id: 'sf-touch-height',
		type: 'mc',
		difficulty: 1,
		block: 'rf-burns',
		prompt: 'To avoid touch burns, how high above any place where people can stand should every part of an antenna be?',
		choices: ['At least 1.2 m', 'At least 1.8 m', 'At least 2.4 m', 'At least 6.4 m'],
		correct: 2,
		keepOrder: true,
		explain:
			'At least 2.4 m: above anyone’s reach. 1.8 m is only head height. 1.2 m and 6.4 m come from the guidance on RF exposure from dipoles (how close people may come, and how high to mount one at 400 W), not from the touch rule.'
	},
	{
		id: 'sf-coax-bite',
		type: 'mc',
		difficulty: 3,
		block: 'rf-burns',
		prompt: 'Every time you transmit, your lips get a painful little bite from the metal microphone. What is the most likely cause?',
		choices: [
			'RF current on the outside of the coax, reaching poorly earthed equipment',
			'The battery inside the microphone is running flat and leaking its current',
			'The RCD in the fuse box has developed a fault and no longer trips',
			'The fuse in the radio’s mains plug is too big'
		],
		correct: 0,
		explain:
			'RF can flow back along the outside of the coax braid and onto metal cases that are not properly earthed, and from there to microphones and keys. It only happens while you transmit, which points to RF, not mains. The cure is good earthing and stopping RF on the outside of the coax.'
	},

	// ── masts and lightning ─────────────────────────────────────────────
	{
		id: 'sf-guy-anchor',
		type: 'gen',
		difficulty: 2,
		block: 'masts',
		generate: (r) => {
			const H = r.pick([5, 6, 8, 10, 12, 15]);
			const m = (x: number) => num(sig(x, 3));
			const choices = [`${m(0.2 * H)}–${m(0.4 * H)} m`, `${m(0.6 * H)}–${m(0.8 * H)} m`, `${m(H)}–${m(1.2 * H)} m`, `${m(2 * H)} m or more`];
			return {
				type: 'mc',
				prompt: `A mast is ${H} m tall. How far from its base should its guy ropes be anchored?`,
				choices,
				correct: 1,
				keepOrder: true,
				explain: `Guy anchors go 60–80 % of the mast’s height from its base: 0.6 × ${H} = ${m(0.6 * H)} m to 0.8 × ${H} = ${m(0.8 * H)} m. Much closer and the guys mostly pull down instead of holding the mast upright. Twice the height (${m(2 * H)} m) is the clearance from power lines, people and property, not the guy distance.`
			};
		}
	},
	{
		id: 'sf-mast-clearance',
		type: 'gen',
		difficulty: 2,
		block: 'masts',
		generate: (r) => {
			const H = r.pick([6, 8, 10, 12, 15, 18]);
			return {
				type: 'numeric',
				prompt: `You plan to put up ${an(String(H))} ${H} m mast. At least how far should it be from an overhead power line? Answer in m.`,
				answer: 2 * H,
				unit: 'm',
				distractors: [H, sig(0.7 * H, 2), 4 * H],
				explain: `At least twice its own height: 2 × ${H} = ${2 * H} m, so that if it falls it can’t reach the line (the same goes for people and property). ${H} m is just the mast’s length, with no margin; ${num(sig(0.7 * H, 2))} m is a guy-rope distance.`
			};
		}
	},
	{
		id: 'sf-lightning',
		type: 'gen',
		difficulty: 2,
		block: 'masts',
		generate: (r) => {
			const good: [string, string][] = [
				['Disconnect the feeders and earth them, outside the house if possible', 'When thunderstorms are forecast, disconnect the feeders and earth them, preferably outside.'],
				['Fit static dischargers (lightning arrestors) in the feeders', 'Static dischargers in the feeders protect against the surge from a nearby strike.'],
				['Put the lightning protection outdoors, where the feeders enter', 'Lightning protection belongs outdoors, not inside the house.'],
				['Earth the antennas whenever they are not in use', 'Antennas should be earthed whenever they are not in use.']
			];
			const bad = [
				'Switch the radio to receive and keep listening through the storm',
				'Rely on a lightning arrestor to protect the station from a direct strike',
				'Earth the feeder to a central-heating radiator pipe inside the house',
				'Turn the transmit power down to 5 W until the storm has fully passed',
				'Fit all the lightning protection indoors, next to the radio'
			];
			const [right, why] = r.pick(good);
			return {
				type: 'mc',
				prompt: 'Which of these is good lightning practice for a radio station?',
				...choicesFrom(r, right, bad),
				explain: `${why} Nothing protects a station from a direct strike; the aim is to survive the surge from a nearby one, outdoors, before it gets into the house. Being on receive or low power makes no difference to lightning.`
			};
		}
	},
	{
		id: 'sf-ground-rod',
		type: 'mc',
		difficulty: 2,
		block: 'masts',
		prompt: 'Which ground rod for a tall tower meets the usual guidance?',
		choices: [
			'Galvanised steel, 2 m long and 16 mm across',
			'Copper, 0.6 m long and 16 mm across',
			'Stainless steel, 2.4 m long and 8 mm across',
			'Aluminium, 2 m long and 16 mm across'
		],
		correct: 0,
		explain:
			'Ground rods should be at least 1.5–2.4 m long and at least 12.5 mm in diameter, made of copper, galvanised steel or stainless steel. 0.6 m is too short, 8 mm is too thin, and aluminium isn’t one of the recommended metals (it corrodes in the soil).'
	},

	// ── RF exposure ─────────────────────────────────────────────────────
	{
		id: 'sf-nir-effect',
		type: 'mc',
		difficulty: 1,
		block: 'rf-exposure',
		prompt: 'What is the main proven effect of strong radio-frequency fields on the human body?',
		choices: ['Heating of body tissue', 'Damage to DNA, as X-rays can cause', 'Making the body slightly radioactive', 'Magnetising the iron in the blood'],
		correct: 0,
		explain:
			'Radio waves are non-ionising: they don’t carry enough energy to break molecules, unlike X-rays. Their proven effect is heating, like a microwave oven warming food. It becomes a risk when the body can’t get rid of the heat fast enough.'
	},
	{
		id: 'sf-icnirp',
		type: 'mc',
		difficulty: 1,
		block: 'rf-exposure',
		prompt: 'Whose guidelines are RF exposure limits across Europe based on?',
		choices: [
			'ICNIRP, an independent scientific commission',
			'The IARU, the union of amateur radio societies',
			'The ITU, the UN agency for telecommunications',
			'CEPT, the conference of European regulators'
		],
		correct: 0,
		explain:
			'The International Commission on Non-Ionizing Radiation Protection (ICNIRP) publishes the exposure guidelines (1998 and 2020 editions). In Ireland, following them is a licence condition. The IARU unites amateur radio societies, the ITU coordinates radio worldwide and CEPT harmonises European rules, but none of them sets the exposure limits.'
	},
	{
		id: 'sf-exposure-vs-emission',
		type: 'mc',
		difficulty: 3,
		block: 'rf-exposure',
		prompt: 'Your antenna makes a field above the ICNIRP limit in one spot, high on your roof, where nobody can ever go. Is your station compliant?',
		choices: [
			'Yes: the limits are about exposure of people, and nobody can be exposed there',
			'No: a field above the limit anywhere at all, even where nobody goes, breaks the rules',
			'Only if you also turn your power down to 10 W or less',
			'Only if the antenna is properly earthed as well'
		],
		correct: 0,
		explain:
			'ICNIRP limits exposure, meaning what reaches and is absorbed by a person. It doesn’t limit emissions as such. If no one can get into the strong-field area while you transmit, nobody is exposed. That is why keeping people away from antennas works.'
	},
	{
		id: 'sf-exposure-facts',
		type: 'gen',
		difficulty: 2,
		block: 'rf-exposure',
		generate: (r) => {
			const good = [
				'Most exposure limits are averaged over several minutes, such as 6 or 30',
				'Eyes are easily damaged by heating, especially at microwave frequencies',
				'Below about 10 MHz, very strong fields can also stimulate nerves',
				'The limits include a large safety margin',
				'Pacemaker users should ask their doctor about strong fields near antennas',
				'Research has found no clear health effects from exposure below the limits',
				'The limits for the general public are stricter than those for people who work with RF'
			];
			const bad = [
				'RF energy slowly builds up in the body over the years, just like radioactivity',
				'Just one second above the limit is always enough to cause lasting harm to the body',
				'Exposure limits only apply to frequencies above 1 GHz, where the microwave bands start',
				'Studies have shown that amateur radio operators get more brain tumours than other people',
				'Radio waves knock electrons out of atoms, just as X-rays and gamma rays do',
				'The limits for people who work with RF are stricter than those for the general public'
			];
			const right = r.pick(good);
			return {
				type: 'mc',
				prompt: 'Which statement about RF exposure is true?',
				...choicesFrom(r, right, bad),
				explain:
					'RF heats; it doesn’t build up or ionise. Limits are averaged over minutes and carry a big safety margin, and the limits for the general public are stricter than those for RF workers. Eyes are vulnerable to heating (never look into a live waveguide or dish), nerves can be stimulated below about 10 MHz, and pacemaker users should ask their doctor. Research reviews have found no evident health effects below the limits.'
			};
		}
	},

	{
		id: 'sf-covers',
		type: 'mc',
		difficulty: 2,
		block: 'rf-exposure',
		prompt: 'Why must the screening covers stay on a high-power transmitter or amplifier whenever it transmits?',
		choices: [
			'They keep strong RF fields in: mainly electric with valves, mainly magnetic with transistors',
			'They trap the heat that the valves or the transistors need to reach their full rated output power',
			'They hold the output power down to the limit that is written in your amateur licence',
			'They only keep out dust and curious fingers, and make no difference while transmitting'
		],
		correct: 0,
		explain:
			'Inside a big transmitter or amplifier the RF fields are intense. A valve amplifier runs at high DC and RF voltages, so its strongest fields are electric; a transistor amplifier runs at lower voltages but huge RF currents, so its strongest fields are magnetic. The earthed metal case keeps them in. Never transmit with covers or shields off, and put every one back after a repair.'
	},

	// ── controlling exposure ────────────────────────────────────────────
	{
		id: 'sf-double-distance',
		type: 'mc',
		difficulty: 2,
		block: 'exposure-control',
		prompt: 'In the far field of an antenna, you double your distance from it. What happens to the electric field strength (in V/m)?',
		choices: ['It halves', 'It falls to a quarter', 'It doubles', 'It stays the same'],
		correct: 0,
		explain:
			'The power spreads over four times the area, so the power per square metre falls to a quarter. Field strength goes with the square root of that: √¼ = ½. So the field halves. “A quarter” is the power density, not the field strength.'
	},
	{
		id: 'sf-field-distance',
		type: 'gen',
		difficulty: 3,
		block: 'exposure-control',
		generate: (r) => {
			const k = r.pick([2, 3, 4, 5]);
			const E1 = k * r.pick([3, 4, 5, 6, 8, 10]);
			const d1 = r.pick([2, 3, 5, 10]);
			if (r.chance(0.5)) {
				const E2 = E1 / k;
				return {
					type: 'numeric',
					prompt: `In the far field of an antenna you measure ${E1} V/m at ${d1} m. What field strength do you expect at ${d1 * k} m, in the same direction? Answer in V/m.`,
					answer: E2,
					unit: 'V/m',
					distractors: [sig(E1 / (k * k), 3), E1 * k, E1],
					explain: `Field strength falls in proportion to distance: E₂ = E₁ × d₁ ÷ d₂ = ${E1} × ${d1} ÷ ${d1 * k} = ${num(E2)} V/m. ${k} times as far gives 1/${k} of the field. Dividing by ${k * k} would be the inverse-square rule, which applies to power density, not field strength.`
				};
			}
			const E2 = E1 / k;
			return {
				type: 'numeric',
				prompt: `In the far field of an antenna you measure ${E1} V/m at ${d1} m. How far away, in the same direction, will the field have fallen to ${num(E2)} V/m? Answer in m.`,
				answer: d1 * k,
				unit: 'm',
				distractors: [d1 * k * k, d1 * (k + 1), sig(d1 * Math.sqrt(k), 3)],
				explain: `Field strength falls in proportion to distance. ${num(E2)} V/m is 1/${k} of ${E1} V/m, so you need ${k} times the distance: ${d1} × ${k} = ${d1 * k} m. Squaring the factor (${d1} × ${k * k} = ${d1 * k * k} m) overshoots: the field falls in step with distance, so ${k} times weaker needs ${k} times as far. Power density falls with the square of the distance, so a power density ${k} times too high would need only √${k} times the distance (${d1} × √${k} ${Number.isInteger(Math.sqrt(k)) ? '=' : '≈'} ${num(sig(d1 * Math.sqrt(k), 3))} m): that is the other trap here.`
			};
		}
	},
	{
		id: 'sf-power-density',
		type: 'gen',
		difficulty: 2,
		block: 'exposure-control',
		generate: (r) => {
			const k = r.pick([2, 3, 4]);
			const F = k * k;
			const d1 = r.pick([3, 4, 5, 6, 8, 10]);
			return {
				type: 'numeric',
				prompt: `In the far field, ${d1} m from your antenna, the power density is worked out to be ${F} times the exposure limit. If nothing else changes, what is the shortest distance at which it meets the limit? Answer in m.`,
				answer: d1 * k,
				unit: 'm',
				distractors: [d1 * F, d1 * (k + 1), sig(d1 * Math.sqrt(k), 3)],
				explain: `Power density (in W/m²) falls with the square of the distance: twice as far, a quarter as much. To bring it down ${F} times (${F} = ${k} × ${k}) you need ${k} times the distance: ${d1} × ${k} = ${d1 * k} m. Multiplying by ${F} itself (${d1 * F} m) treats power density as if it fell in step with distance, which is what field strength in V/m does.`
			};
		}
	},
	{
		id: 'sf-near-field',
		type: 'gen',
		difficulty: 2,
		block: 'exposure-control',
		generate: (r) =>
			r.chance(0.5)
				? {
						type: 'mc',
						prompt: 'Why can’t simple far-field formulas be trusted very close to an antenna?',
						choices: [
							'Because close in, the electric and magnetic fields follow no simple rule and must be checked separately',
							'Because very close to any antenna, the electric and magnetic fields always cancel each other out completely',
							'Because the formulas were only ever worked out for vertical antennas',
							'Because close in, the fields are always much weaker than the formulas say'
						],
						correct: 0,
						explain:
							'Close to an antenna, in the reactive near field, energy is still sloshing back and forth around it. The electric and magnetic fields have their own shapes, are affected by nearby objects, and can be very strong, so they must be modelled or measured separately. Far-field calculators can badly mislead there.'
					}
				: {
						type: 'mc',
						prompt: 'Which of these antennas is known for a strong near field that reaches surprisingly far for its size, so it is easy to underestimate?',
						choices: [
							'A small magnetic loop, a metre or so across, on a balcony',
							'A full-size half-wave dipole strung high between two tall trees',
							'A quarter-wave vertical, fenced off at its base in the garden',
							'The short rubber-duck antenna on a 1 W handheld radio'
						],
						correct: 0,
						explain:
							'A magnetic loop looks small and harmless, but fed with real power its reactive near field is intense and reaches surprisingly far: easily onto a balcony next door or into the room behind it. Small size gives a false sense of security. A high dipole and a fenced-off vertical keep people away from the strong fields, and 1 W is very little power.'
					}
	},
	{
		id: 'sf-near-zones',
		type: 'gen',
		difficulty: 2,
		block: 'exposure-control',
		generate: (r) => {
			const band = r.pick([80, 40, 20, 10]);
			const m = (x: number) => num(sig(x, 2));
			if (r.chance(0.5))
				return {
					type: 'mc',
					prompt: `Roughly how far from a half-wave dipole for the ${band} m band does its reactive near field reach?`,
					choices: [`${m(band / 20)}–${m(band / 10)} m`, `${m(band / 4)}–${m(band / 2)} m`, `${m(band)}–${m(2 * band)} m`, `${m(4 * band)}–${m(8 * band)} m`],
					correct: 1,
					keepOrder: true,
					explain: `The reactive near field reaches about a quarter to a half of a wavelength, and a band’s name is roughly its wavelength: ¼ × ${band} m to ½ × ${band} m = ${m(band / 4)}–${m(band / 2)} m. Then comes the radiating near field, and from about one wavelength (${band} m) the far field. Keep people out of the reactive near field while you transmit.`
				};
			return {
				type: 'mc',
				prompt: `Beyond roughly what distance from a half-wave dipole for the ${band} m band can you treat its field as far field, which halves each time the distance doubles?`,
				choices: [`About ${m(band / 10)} m`, `About ${m(band / 4)} m`, `About ${m(band)} m`, `About ${m(10 * band)} m`],
				correct: 2,
				keepOrder: true,
				explain: `The far field starts about one wavelength from the antenna, and a band’s name is roughly its wavelength: about ${band} m here. ${m(band / 4)} m, a quarter of a wavelength, is only where the reactive near field ends; in between lies the radiating near field.`
			};
		}
	},
	{
		id: 'sf-avg-power',
		type: 'mc',
		difficulty: 3,
		block: 'exposure-control',
		prompt: 'When judging RF exposure, which power figure matters most?',
		choices: [
			'The average power reaching the antenna over the averaging time',
			'The peak envelope power (PEP) that your licence allows you to use',
			'The power the transmitter draws from the mains',
			'The power at the very loudest syllable you speak'
		],
		correct: 0,
		explain:
			'Exposure limits are averaged over minutes, so what counts is the average power that actually reaches the antenna (after any loss in the feeder). For SSB speech that is far below the PEP; FM and data modes run close to it. Your licence limit says nothing about exposure, and the mains input includes all the heat wasted inside the radio.'
	},
	{
		id: 'sf-handheld',
		type: 'mc',
		difficulty: 1,
		block: 'exposure-control',
		prompt: 'Above what power should you avoid using a handheld or body-worn radio with its antenna close to your head or body?',
		choices: ['0.5 W', '5 W', '50 W', '500 W'],
		correct: 1,
		keepOrder: true,
		explain: 'Above 5 W, keep the antenna away from your head and body: hold it away, or use a speaker-microphone. Typical handhelds give 5 W or less.'
	},
	{
		id: 'sf-paec',
		type: 'gen',
		difficulty: 2,
		block: 'exposure-control',
		generate: (r) => {
			const P = r.pick([100, 400]);
			return {
				type: 'mc',
				prompt: `Ready-made assessments say that a half-wave dipole for the 160–40 m bands is likely to meet the exposure limits at up to ${P} W average, if it is high enough and nobody can get too close. Which figures go with ${P} W?`,
				choices: [
					'At least 2.4 m up, and nobody closer to it than 0.6 m',
					'At least 3.7 m up, and nobody closer to it than 1.2 m',
					'At least 6.4 m up, and nobody closer to it than 2.2 m',
					'At least 12.8 m up, and nobody closer to it than 4.4 m'
				],
				correct: P === 100 ? 1 : 2,
				keepOrder: true,
				explain: `Up to 100 W average: at least 3.7 m up, with nobody closer than 1.2 m to any part of it. Up to 400 W average: at least 6.4 m up, nobody closer than 2.2 m. Four times the power needs more height and distance, but nowhere near four times as much. (2.4 m is the touch rule for RF burns.) Attic, indoor and small antennas may need much more.`
			};
		}
	},
	{
		id: 'sf-reduce-exposure',
		type: 'gen',
		difficulty: 3,
		block: 'exposure-control',
		generate: (r) => {
			const good = [
				'Lower the average transmit power',
				'Raise the antenna higher above the ground',
				'Move the antenna further away from their house',
				'Turn the beam so that it points away from their house',
				'Spend less of each half hour transmitting'
			];
			const bad = [
				'Switch from SSB to FM at the same peak power',
				'Aim a higher-gain beam straight at their house',
				'Mount the antenna lower, where it is less visible',
				'Fit lower-loss coax, keeping the same transmitter power',
				'Swap the dipole for a small magnetic loop on the balcony'
			];
			const right = r.pick(good);
			return {
				type: 'mc',
				prompt: 'A neighbour is worried about the fields from your station. Which change would reduce their exposure?',
				...choicesFrom(r, right, bad),
				explain:
					'Your levers are average power, height, distance, beam direction and time on air. The traps: FM at the same peak power averages far more than SSB speech; lower-loss coax delivers more power to the antenna; a lower antenna is closer to people; and a small magnetic loop has a surprisingly intense near field.'
			};
		}
	},

	// ── duties ──────────────────────────────────────────────────────────
	{
		id: 'sf-responsible',
		type: 'mc',
		difficulty: 1,
		block: 'duty',
		prompt: 'Who is legally responsible for the safety of an amateur station and its antennas?',
		choices: ['The licence holder', 'The manufacturer of the radio', 'The national radio regulator', 'The national amateur radio society'],
		correct: 0,
		explain:
			'The licence makes you, the licensee, responsible: for not endangering people or property, for keeping RF exposure within the limits, and for good engineering in your masts, antennas and wiring.'
	},
	{
		id: 'sf-duties',
		type: 'gen',
		difficulty: 2,
		block: 'duty',
		generate: (r) => {
			const good = [
				'Operate the station so that people and property are never endangered',
				'Keep people’s RF exposure within the limits, from all transmitters together',
				'Follow good engineering practice in masts, antennas and wiring',
				'Keep visitors away from the antennas at a field day',
				'Keep important controls out of reach of unqualified people'
			];
			const bad = [
				'Have the regulator inspect and approve the station before its first transmission',
				'Use only equipment that was bought new from a shop and carries a CE mark',
				'Never transmit more than 10 W from anywhere within 100 m of a house',
				'Get written permission from every one of your neighbours before transmitting'
			];
			const right = r.pick(good);
			return {
				type: 'mc',
				prompt: 'Which of these is one of a licensee’s safety duties?',
				...choicesFrom(r, right, bad),
				explain:
					'The licensee must not endanger people or property, must keep people’s RF exposure within the limits (counting all transmitters together), and must follow good engineering practice. That includes a duty of care to visitors and the public. There is no general rule requiring an inspection first, new CE-marked equipment only, a fixed power cap near houses, or neighbours’ written permission.'
			};
		}
	},
	{
		id: 'sf-labelling',
		type: 'mc',
		difficulty: 1,
		block: 'duty',
		prompt: 'Which information should be on the label of a piece of radio equipment?',
		choices: [
			'The maker’s trademark, the type designation and a serial number',
			'The owner’s call sign, home address and licence number',
			'The date the station’s RCD was last tested',
			'The highest power that the station’s antenna is able to radiate safely'
		],
		correct: 0,
		explain:
			'Equipment should be labelled with the manufacturer’s trademark, its type designation (the model) and a serial number. In Ireland ComReg requires this, together with clearly labelled controls, meters and terminals, and a marked power supply.'
	}
]);
