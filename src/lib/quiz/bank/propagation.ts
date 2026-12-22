import { defineBank } from './define';
import { sig, num, plain } from '../format';

export default defineBank('propagation', 'A7', [
	// ── generators ───────────────────────────────────────────────────────
	{
		id: 'pr-horizon',
		type: 'gen',
		difficulty: 2,
		block: 'line-of-sight',
		generate: (r) => {
			const h1 = r.pick([4, 9, 16, 25, 36]);
			const h2 = r.pick([25, 49, 100, 225, 400, 900]);
			const sum = Math.sqrt(h1) + Math.sqrt(h2);
			const d = sig(4.12 * sum, 3);
			// common slips, most tempting first; skip any within 2.5 % of the answer or of one already taken
			const wrong: number[] = [];
			for (const v of [
				4.12 * Math.sqrt(h2), // forgot your own antenna
				3.57 * sum, // optical horizon
				4.12 * Math.sqrt(h1 + h2), // added the heights before the root
				4.12 * Math.sqrt(h1), // forgot the repeater
				4.12 * Math.sqrt(h1 * h2), // multiplied instead of adding
				4.74 * sum // added the 15 % a second time
			]) {
				if ([d, ...wrong].every((o) => Math.abs(v - o) > 0.025 * o)) wrong.push(sig(v, 3));
			}
			return {
				type: 'numeric',
				prompt: `Using the radio-horizon rule <i>d ≈ 4.12 × (√h₁ + √h₂)</i> (d in km, h in metres), what is the maximum VHF line-of-sight range between an antenna ${h1} m high and a repeater antenna ${h2} m above the ground? Answer in km.`,
				answer: d,
				unit: 'km',
				tolerance: 0.03,
				distractors: wrong.slice(0, 3),
				explain: `√${h1} = ${Math.sqrt(h1)}, √${h2} = ${Math.sqrt(h2)}. d ≈ 4.12 × (${Math.sqrt(h1)} + ${Math.sqrt(h2)}) ≈ ${num(d)} km. Each antenna sees its own horizon, and the two distances add.`
			};
		}
	},
	{
		id: 'pr-muf-rule',
		type: 'gen',
		difficulty: 2,
		block: 'muf-luf',
		generate: (r) => {
			const layer = r.pick(['F2', 'F2', 'E'] as const);
			const fc = layer === 'F2' ? r.pick([3, 4, 5, 6, 7, 8, 9]) : r.pick([2, 2.5, 3, 3.5]);
			const k = layer === 'F2' ? 3 : 5;
			const muf = sig(fc * k, 3);
			return {
				type: 'numeric',
				prompt: `The ${layer} layer critical frequency is ${fc} MHz. Using the rule of thumb (MUF ≈ ${k} × critical frequency for a long single hop off the ${layer} layer), what is the approximate MUF? Answer in MHz.`,
				answer: muf,
				unit: 'MHz',
				distractors: [fc, sig(fc / k, 3), sig(fc * (k === 3 ? 5 : 3), 3)],
				explain: `Waves hitting the layer at a slant are bent back more easily than vertical ones. For a long hop the MUF is ≈ ${k} × ${fc} = ${num(muf)} MHz. Anything higher escapes into space.`
			};
		}
	},
	{
		id: 'pr-hops',
		type: 'gen',
		difficulty: 2,
		block: 'ground-sky',
		generate: (r) => {
			const paths = [
				['Ireland', 'Brazil (≈ 8 900 km)', 8900],
				['Ireland', 'Japan (≈ 9 600 km)', 9600],
				['Ireland', 'South Africa (≈ 9 800 km)', 9800],
				['Ireland', 'western Australia (≈ 14 900 km)', 14900],
				['Ireland', 'eastern Australia (≈ 17 200 km)', 17200],
				['Ireland', 'New Zealand (≈ 18 200 km)', 18200]
			] as const;
			const [from, to, km] = r.pick(paths);
			const hops = Math.ceil(km / 4000);
			return {
				type: 'numeric',
				prompt: `A single F2-layer hop covers at most about 4 000 km. What is the minimum number of hops for a contact from ${from} to ${to}?`,
				answer: hops,
				unit: 'hops',
				tolerance: 0,
				distractors: [hops + 1, hops - 1, hops + 2],
				explain: `${plain(km)} km ÷ 4 000 km = ${sig(km / 4000, 3)}, so at least ${hops} hops (round up: the last part of the way still needs a whole hop). Every extra hop means another lossy bounce off the ground, and on the day side the D layer absorbs some too.`
			};
		}
	},
	{
		id: 'pr-inverse-square',
		type: 'gen',
		difficulty: 3,
		block: 'waves-travel',
		generate: (r) => {
			const k = r.pick([2, 3, 4, 10]);
			const frac = sig(1 / (k * k), 3);
			return {
				type: 'numeric',
				prompt: `In free space, if you move ${k} times further from a transmitter, the power density falls to what fraction of its original value? Answer in decimal form.`,
				answer: frac,
				unit: '',
				tolerance: 0.02,
				distractors: [sig(1 / k, 3), sig(1 / (k * k * k), 3), k === 2 ? 0.0625 : sig(1 / (2 * k), 3)],
				explain: `Free-space power density follows the inverse-square law: (1/${k})² = 1/${k * k} ${k === 3 ? '≈' : '='} ${num(frac)}. The energy spreads over a sphere whose area grows with distance².`
			};
		}
	},

	// ── fixed questions ─────────────────────────────────────────────────
	{
		id: 'pr-speed',
		type: 'mc',
		difficulty: 1,
		block: 'waves-travel',
		prompt: 'At what speed do radio waves travel in free space?',
		choices: ['About 300 000 km/s', 'About 300 km/s', 'About 343 m/s', 'About 3 000 000 km/s'],
		correct: 0,
		explain: 'Radio waves are electromagnetic waves, like light, so they travel at about 3 × 10⁸ m/s. 343 m/s is the speed of sound.'
	},
	{
		id: 'pr-diffraction',
		type: 'mc',
		difficulty: 1,
		block: 'waves-travel',
		prompt: 'A station behind a hill can just be heard because part of the wave bends round the sharp edge of the hilltop. What is this called?',
		choices: ['Diffraction', 'Refraction', 'Reflection', 'Absorption'],
		correct: 0,
		explain: 'Diffraction is bending round an edge. Refraction is bending while passing through layers of different density, reflection is bouncing off a surface, and absorption turns the wave into heat.'
	},
	{
		id: 'pr-solar-cycle',
		type: 'mc',
		difficulty: 1,
		block: 'sun',
		prompt: 'How long is a typical solar (sunspot) cycle?',
		choices: ['About 11 years', 'About 27 days', 'About 1 year', 'About 3.5 days'],
		correct: 0,
		explain: 'Solar activity rises and falls over roughly 11 years. 27 days is the Sun’s rotation as seen from Earth.'
	},
	{
		id: 'pr-27-days',
		type: 'mc',
		difficulty: 2,
		block: 'sun',
		prompt: 'Good HF conditions caused by an active sunspot group may repeat after about:',
		choices: ['27 days', '11 years', '24 hours', '7 days'],
		correct: 0,
		explain: 'The Sun rotates (as seen from Earth) roughly every 27 days, bringing the same active region back to face us.'
	},
	{
		id: 'pr-solar-max',
		type: 'mc',
		difficulty: 1,
		block: 'sun',
		prompt: 'Near the solar maximum, which HF bands typically improve the most for long-distance contacts?',
		choices: ['The higher HF bands such as 15 m, 12 m and 10 m', '160 m and 80 m', 'Only the 2 m band', 'None: propagation is worse at maximum'],
		correct: 0,
		explain: 'More sunspots mean more UV, a denser ionosphere and a higher MUF, which opens the higher HF bands for worldwide DX.'
	},
	{
		id: 'pr-flare',
		type: 'mc',
		difficulty: 2,
		block: 'sun',
		prompt: 'A strong solar flare suddenly wipes out HF signals on the sunlit side of the Earth. What is happening?',
		choices: [
			'X-rays from the flare greatly increase D-layer ionisation and absorption',
			'The flare removes the F2 layer at night',
			'The Moon blocks the signal path',
			'Tropospheric ducting is too strong'
		],
		correct: 0,
		explain: 'Radiation from a flare reaches Earth in about 8 minutes and ionises the D layer heavily. HF is absorbed: a sudden ionospheric disturbance or radio blackout.'
	},
	{
		id: 'pr-geomag-storm',
		type: 'mc',
		difficulty: 2,
		block: 'sun',
		prompt: 'A coronal mass ejection reaches Earth a few days after leaving the Sun. Which effect is most likely?',
		choices: [
			'A geomagnetic storm: disturbed HF, higher noise, and possible aurora',
			'Better HF propagation everywhere for weeks',
			'Ground-wave range on 80 m doubles',
			'No effect on radio'
		],
		correct: 0,
		explain: 'The CME’s particles disturb Earth’s magnetic field. HF becomes unstable or blacked out, especially near the poles, while VHF operators may enjoy auroral propagation.'
	},
	{
		id: 'pr-d-layer',
		type: 'mc',
		difficulty: 1,
		block: 'layers',
		prompt: 'Which ionospheric layer exists only in daytime and mainly <b>absorbs</b> LF and MF signals?',
		choices: ['D layer', 'E layer', 'F1 layer', 'F2 layer'],
		correct: 0,
		explain: 'The D layer (≈ 50–90 km) forms when the Sun is up and disappears soon after sunset. It absorbs lower frequencies, which is why 160 m and 80 m DX happens at night.'
	},
	{
		id: 'pr-f2-height',
		type: 'mc',
		difficulty: 2,
		block: 'layers',
		prompt: 'Roughly how high is the F2 layer during the day?',
		choices: ['250–400 km', '50–90 km', '90–150 km', '1 000–1 500 km'],
		correct: 0,
		explain: 'D: 50–90 km; E: 90–150 km; F1: 150–250 km; F2: 250–400 km. At night F1 and F2 merge into one F layer around 300–450 km.'
	},
	{
		id: 'pr-night-f',
		type: 'mc',
		difficulty: 2,
		block: 'layers',
		prompt: 'What happens to the F1 and F2 layers at night?',
		choices: [
			'They merge into a single F layer',
			'They both disappear completely',
			'They drop to below 90 km',
			'They split into three layers'
		],
		correct: 0,
		explain: 'Without the Sun’s UV the ionisation decays. The two F layers combine into one F layer, which survives the night and keeps HF going.'
	},
	{
		id: 'pr-layer-order',
		type: 'order',
		difficulty: 1,
		block: 'layers',
		prompt: 'Order these daytime ionospheric layers from <b>lowest</b> to <b>highest</b> altitude.',
		items: ['D layer', 'E layer', 'F1 layer', 'F2 layer'],
		explain: 'D (≈ 50–90 km) → E (≈ 90–150 km) → F1 (≈ 150–250 km) → F2 (≈ 250–400 km).'
	},
	{
		id: 'pr-troposphere',
		type: 'mc',
		difficulty: 1,
		block: 'layers',
		prompt: 'The troposphere is:',
		choices: [
			'The lowest ~10 km of the atmosphere, where weather happens',
			'The highest ionised layer',
			'The layer that reflects HF at night',
			'The magnetic field around Earth'
		],
		correct: 0,
		explain: 'Weather lives in the troposphere. Its humidity and temperature changes bend VHF/UHF signals (tropo, ducting).'
	},
	{
		id: 'pr-radio-horizon',
		type: 'mc',
		difficulty: 2,
		block: 'line-of-sight',
		prompt: 'Why does the VHF “radio horizon” lie a little beyond the visible horizon?',
		choices: [
			'The lower atmosphere bends (refracts) the waves slightly towards the ground',
			'VHF waves reflect from the F2 layer',
			'VHF waves travel faster than light',
			'Ground wave carries VHF around the Earth'
		],
		correct: 0,
		explain: 'Air density and humidity decrease with height, so the wave bends gently downward. The radio horizon is about 15 % further than the optical one.'
	},
	{
		id: 'pr-height-helps',
		type: 'mc',
		difficulty: 1,
		block: 'line-of-sight',
		prompt: 'What is the simplest way to increase your range on 2 m FM simplex?',
		choices: ['Raise the antenna higher', 'Use a longer coax cable', 'Transmit at night', 'Switch to AM'],
		correct: 0,
		explain: 'VHF is mostly line-of-sight, so height is king. A hilltop or a mast moves the horizon further out.'
	},
	{
		id: 'pr-ground-wave',
		type: 'mc',
		difficulty: 2,
		block: 'ground-sky',
		prompt: 'Ground-wave propagation is most useful on:',
		choices: ['LF and MF, over seawater, with vertical polarisation', 'UHF, over dry sand', 'HF above 20 MHz', 'Microwave links'],
		correct: 0,
		explain: 'Ground waves hug the Earth and follow its curve. Losses rise with frequency and over poorly conducting ground. Seawater is excellent, and vertical polarisation is needed.'
	},
	{
		id: 'pr-skip-zone',
		type: 'mc',
		difficulty: 2,
		block: 'ground-sky',
		prompt: 'What is the “skip zone”?',
		choices: [
			'The area between the end of the ground wave and where the first sky wave returns to Earth',
			'The area beyond the radio horizon where VHF cannot be heard',
			'The part of a band reserved for beacons',
			'The area under an aurora'
		],
		correct: 0,
		explain: 'Stations in the skip zone are too far for the ground wave but too close for the sky wave, so they hear nothing.'
	},
	{
		id: 'pr-sky-polarisation',
		type: 'mc',
		difficulty: 3,
		block: 'ground-sky',
		prompt: 'Why doesn’t it matter much whether you use horizontal or vertical antennas for HF sky-wave contacts?',
		choices: [
			'The ionosphere changes the polarisation of the wave along the way',
			'HF waves have no polarisation',
			'Sky waves are always vertically polarised',
			'The receiver corrects the polarisation automatically'
		],
		correct: 0,
		explain: 'Refraction in the ionosphere rotates and scrambles the polarisation. For line-of-sight VHF, though, both stations should match: vertical for FM, horizontal for SSB and CW.'
	},
	{
		id: 'pr-80m-day',
		type: 'mc',
		difficulty: 1,
		block: 'hf-bands',
		prompt: 'Why is 80 m usually limited to short-range contacts during the day?',
		choices: [
			'The D layer absorbs the sky wave, leaving mostly ground wave',
			'The F2 layer is too high in daytime',
			'80 m signals escape into space during the day',
			'Sporadic E blocks 80 m'
		],
		correct: 0,
		explain: 'Daytime D-layer absorption is strongest at low frequencies. After dark the D layer vanishes and 80 m opens up for longer distances.'
	},
	{
		id: 'pr-20m',
		type: 'mc',
		difficulty: 2,
		block: 'hf-bands',
		prompt: 'Which band is the classic “daytime DX band”, often open somewhere in the world in most parts of the solar cycle?',
		choices: ['20 m (14 MHz)', '160 m (1.8 MHz)', '2 m (144 MHz)', '70 cm (432 MHz)'],
		correct: 0,
		explain: '14 MHz is high enough to avoid most D-layer absorption and low enough to be below the MUF on many paths, even near solar minimum.'
	},
	{
		id: 'pr-es',
		type: 'mc',
		difficulty: 2,
		block: 'vhf-modes',
		prompt: 'Late on a June morning, the 6 m band suddenly opens from Ireland to Spain and Italy with strong signals for an hour. The most likely mode is:',
		choices: ['Sporadic E', 'Meteor scatter', 'Earth-Moon-Earth', 'Ground wave'],
		correct: 0,
		explain: 'Sporadic E: dense patches of E-layer ionisation, most common from May to August, give sudden VHF openings up to about 2 500 km.'
	},
	{
		id: 'pr-ducting',
		type: 'mc',
		difficulty: 2,
		block: 'vhf-modes',
		prompt: 'During a stable high-pressure system, 2 m and 70 cm signals travel well over 1 000 km for many hours. The cause is:',
		choices: [
			'Tropospheric ducting due to a temperature inversion',
			'F2-layer reflection',
			'D-layer absorption',
			'Aircraft scatter'
		],
		correct: 0,
		explain: 'A layer of warm air over cooler air (an inversion) can trap VHF/UHF in a “duct” that guides it far beyond the horizon.'
	},
	{
		id: 'pr-meteor',
		type: 'mc',
		difficulty: 2,
		block: 'vhf-modes',
		prompt: 'Which feature is typical of meteor-scatter contacts?',
		choices: [
			'Short bursts of signal lasting from a fraction of a second to about a minute',
			'Steady signals for several hours',
			'A rough, buzzing tone on all signals',
			'An echo delay of about 2.5 seconds'
		],
		correct: 0,
		explain: 'Ionised meteor trails reflect VHF for only a moment. Special digital modes (e.g. MSK144 in WSJT-X) squeeze the exchange into those bursts.'
	},
	{
		id: 'pr-aurora',
		type: 'mc',
		difficulty: 3,
		block: 'vhf-modes',
		prompt: 'Signals reflected by an aurora usually sound:',
		choices: ['Raspy and distorted, so CW works best', 'Exceptionally clear and stable', 'Delayed by exactly one second', 'Louder on FM than on CW'],
		correct: 0,
		explain: 'The moving auroral curtain spreads the signal in frequency, so speech becomes a hiss and CW turns into a buzz. Operators point beams north towards the aurora.'
	},
	{
		id: 'pr-eme',
		type: 'mc',
		difficulty: 2,
		block: 'vhf-modes',
		prompt: 'For an Earth-Moon-Earth (EME) contact, both stations must:',
		choices: ['See the Moon at the same time', 'Be in daylight', 'Use HF below 10 MHz', 'Be within 500 km of each other'],
		correct: 0,
		explain: 'The Moon acts as a passive reflector. VHF/UHF/microwaves pass through the ionosphere, and both stations need the Moon above their horizon.'
	},
	{
		id: 'pr-aircraft',
		type: 'mc',
		difficulty: 3,
		block: 'vhf-modes',
		prompt: 'How can aircraft scatter be told apart from tropospheric scatter?',
		choices: [
			'It lasts only a few minutes while a plane crosses the path, whatever the weather',
			'It only happens at night',
			'It only works on HF',
			'It needs a geomagnetic storm'
		],
		correct: 0,
		explain: 'Planes at cruising altitude reflect VHF/UHF for the few minutes they are well placed. Troposcatter depends on the weather and lasts longer.'
	},
	{
		id: 'pr-mode-match',
		type: 'match',
		difficulty: 2,
		block: 'vhf-modes',
		prompt: 'Match each VHF/UHF propagation mode with its tell-tale sign.',
		pairs: [
			['Meteor scatter', 'Bursts lasting seconds'],
			['Sporadic E', 'Summer openings up to ~2 500 km'],
			['Tropospheric ducting', 'High pressure, temperature inversion'],
			['Aurora', 'Buzzing CW, beams pointed north'],
			['EME', 'Both stations see the Moon']
		],
		explain: 'Recognising the signature tells you which mode is at work and how long the opening will last.'
	},
	{
		id: 'pr-satellite',
		type: 'mc',
		difficulty: 1,
		block: 'vhf-modes',
		prompt: 'Amateur satellites mainly use VHF, UHF and microwaves because:',
		choices: [
			'These frequencies pass through the ionosphere with little effect',
			'HF cannot be generated in space',
			'Only VHF travels at the speed of light',
			'The ionosphere amplifies VHF'
		],
		correct: 0,
		explain: 'HF would be reflected or absorbed by the ionosphere. Higher frequencies get through to the satellite and back.'
	},
	{
		id: 'pr-fading',
		type: 'mc',
		difficulty: 2,
		block: 'fading',
		prompt: 'A common cause of fading (QSB) on HF is:',
		choices: [
			'Signals arriving by several paths that add and cancel as the ionosphere moves',
			'The transmitter’s power supply ripple',
			'Using too thick a coax cable',
			'The receiver’s AGC being switched off'
		],
		correct: 0,
		explain: 'Multipath: two or more copies of the signal arrive with changing phase. Polarisation changes and shifting ionisation also cause fading.'
	},
	{
		id: 'pr-critical',
		type: 'mc',
		difficulty: 2,
		block: 'muf-luf',
		prompt: 'The critical frequency of a layer is:',
		choices: [
			'The highest frequency reflected back when sent straight up',
			'The lowest frequency the layer absorbs',
			'The frequency of the strongest beacon',
			'The frequency at which the D layer disappears'
		],
		correct: 0,
		explain: 'Ionosondes measure it by sending pulses vertically. Waves at a slant can be reflected at higher frequencies, which is why the MUF is larger.'
	},
	{
		id: 'pr-muf-def',
		type: 'mc',
		difficulty: 1,
		block: 'muf-luf',
		prompt: 'The Maximum Usable Frequency (MUF) between two places is:',
		choices: [
			'The highest frequency that will be returned to Earth by the ionosphere on that path',
			'The highest frequency your transmitter can produce',
			'The highest frequency allowed by your licence',
			'The frequency with the most stations'
		],
		correct: 0,
		explain: 'Above the MUF the wave passes through the layer and is lost to space. It depends on ionisation and path geometry.'
	},
	{
		id: 'pr-muf-power',
		type: 'mc',
		difficulty: 2,
		block: 'muf-luf',
		prompt: 'Increasing your transmitter power from 100 W to 400 W will change the MUF on a path by:',
		choices: ['Nothing: the MUF does not depend on power', 'Raising it 4×', 'Raising it 2×', 'Lowering it'],
		correct: 0,
		explain: 'The MUF is set by the ionosphere and the angle. More power cannot make the layer reflect a higher frequency. (It can help a little with the LUF, though.)'
	},
	{
		id: 'pr-above-muf',
		type: 'mc',
		difficulty: 1,
		block: 'muf-luf',
		prompt: 'A signal well above the MUF for a path will:',
		choices: ['Pass through the ionosphere and escape into space', 'Be absorbed by the D layer', 'Travel as a ground wave', 'Be reflected twice as far'],
		correct: 0,
		explain: 'Too high a frequency is not bent enough to come back: it is an “escape wave”.'
	},
	{
		id: 'pr-luf',
		type: 'mc',
		difficulty: 2,
		block: 'muf-luf',
		prompt: 'Below the Lowest Usable Frequency (LUF) on a daytime path, signals are lost mainly because of:',
		choices: ['D-layer absorption', 'Escaping through the F2 layer', 'Tropospheric ducting', 'Sporadic E'],
		correct: 0,
		explain: 'Absorption grows rapidly as frequency falls. The usable window for a path is between the LUF and the MUF, and operators often aim just below the MUF.'
	}
]);
