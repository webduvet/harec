import { defineBank, choicesFrom } from './define';
import { sig, num } from '../format';
import { DIPOLE_DBI, wattsOf, dbwOf } from '../../antennas/antennas-model';
import { dipoleElevationSvg, yagiSvg } from '../../antennas/antennas-draw';

/** band centres in MHz that an exam would use */
const HF_SPOTS = [3.6, 3.7, 7.05, 7.1, 10.12, 14.1, 14.2, 18.1, 21.2, 24.94, 28.5];
const VHF_SPOTS = [50.2, 70.2, 145, 435];

/** Up to three distractors that are positive, finite, and at least 10 % away from the answer and from each other. */
function spaced(answer: number, candidates: number[], fallbacks: number[] = []): number[] {
	const out: number[] = [];
	const far = (a: number, b: number) => Math.abs(a - b) >= 0.1 * Math.max(Math.abs(a), Math.abs(b));
	for (const c of [...candidates, ...fallbacks]) {
		if (out.length >= 3) break;
		if (!Number.isFinite(c) || c <= 0) continue;
		if (!far(c, answer) || out.some((o) => !far(o, c))) continue;
		out.push(c);
	}
	return out;
}

/** watts for a dBW value: exact for the exam's table, otherwise two significant figures */
const watts = (dbw: number) => {
	const w = wattsOf(Math.round(dbw * 100) / 100);
	return Number.isInteger(w) && [10, 15, 25, 50, 100, 400, 1000, 1500].includes(w) ? w : sig(w, 2);
};

const dbTxt = (v: number) => num(Math.round(v * 100) / 100, 4);

/** a length in metres, to 3 significant figures (20.1 m, 2.84 m, 0.983 m): the same precision exam mode prints */
const metres = (v: number) => sig(v, 3);

export default defineBank('antennas', 'A6', [
	// ── from wire to wave: near and far fields ───────────────────────────
	{
		id: 'an-what-antenna-does',
		type: 'mc',
		difficulty: 1,
		block: 'wire-to-wave',
		prompt: 'What does a transmitting antenna do?',
		choices: [
			'It turns the RF current from the feeder into a radio wave that travels away',
			'It amplifies the signal before it leaves the station',
			'It turns the microphone’s audio into a radio-frequency signal',
			'It filters out the transmitter’s harmonics'
		],
		correct: 0,
		explain:
			'An antenna converts RF current into an electromagnetic wave, and on receive does the reverse: a passing wave pushes a tiny RF current into it. It cannot add power (that is the amplifier’s job), it doesn’t modulate (the transmitter does), and harmonics are removed by a low-pass filter.'
	},
	{
		id: 'an-field-order',
		type: 'order',
		difficulty: 1,
		block: 'wire-to-wave',
		prompt: 'Put the regions around a transmitting half-wave dipole in order, starting at the wire and moving outwards.',
		items: ['The antenna wire', 'Reactive near field', 'Radiating near field', 'Far field'],
		explain:
			'Right around the wire is the reactive near field (energy parked and sloshing back), then the radiating near field (the hand-over zone), then the far field, which goes on for ever. For a dipole: reactive to λ/4–λ/2, radiating to about λ, far field beyond.'
	},
	{
		id: 'an-far-boundary',
		type: 'gen',
		difficulty: 2,
		block: 'wire-to-wave',
		section: 'A1',
		generate: (r) => {
			const f = r.pick([3.65, 7.1, 14.2, 21.2, 28.5, 50.2, 145]);
			const lambda = 300 / f;
			const ans = sig(lambda, 3);
			return {
				type: 'numeric',
				prompt: `A half-wave dipole is used on its own band, ${f} MHz. Using the rule of thumb, roughly how far from it does the far field begin? Answer in m.`,
				answer: ans,
				unit: 'm',
				tolerance: 0.06,
				distractors: spaced(ans, [sig(lambda / 4, 3), sig(lambda / 2, 3), sig(10 * lambda, 3)]),
				explain: `The far field starts about one wavelength out. λ = 300 ÷ ${f} ≈ ${num(ans)} m. The reactive near field ends somewhere between λ/4 (${num(sig(lambda / 4, 3))} m) and λ/2 (${num(sig(lambda / 2, 3))} m); between there and λ is the radiating near field.`
			};
		}
	},
	{
		id: 'an-doubling',
		type: 'gen',
		difficulty: 2,
		block: 'wire-to-wave',
		generate: (r) => {
			const far = r.chance(0.5);
			const opts = ['It halves', 'It drops to a quarter, or even less', 'It stays the same', 'It doubles'];
			return far
				? {
						type: 'mc',
						prompt: 'You are in the far field of a transmitting antenna and you double your distance from it. What happens to the field strength, in volts per metre?',
						choices: opts,
						correct: 0,
						keepOrder: true,
						explain:
							'In the far field the field strength falls in step with distance: twice as far, half the volts per metre. (The power per square metre falls to a quarter.) The reactive near field fades much faster: a quarter or less for each doubling.'
					}
				: {
						type: 'mc',
						prompt: 'You are in the reactive near field, close to a transmitting antenna, and you double your distance from it. What happens to the strength of the reactive field?',
						choices: opts,
						correct: 1,
						keepOrder: true,
						explain:
							'The reactive (parked) field falls off at least as the square of distance: twice as far leaves a quarter of the field, or less. That is why it only matters close in. The travelling wave in the far field only halves.'
					};
		}
	},
	{
		id: 'an-near-field-public',
		type: 'mc',
		difficulty: 1,
		block: 'wire-to-wave',
		section: 'A1',
		prompt: 'As a rule of thumb, which region around a transmitting antenna should members of the public be kept out of?',
		choices: [
			'The reactive near field, close to the antenna',
			'The far field, where the radio wave has fully formed',
			'A fixed 100 m around it, whatever the band',
			'None: RF only matters at the feed point'
		],
		correct: 0,
		explain:
			'Right next to the antenna the fields peak, and their tangled shape makes them hard to measure. The reactive near field’s size depends on the wavelength (out to λ/4–λ/2 for a dipole), so no single distance suits every band. The far field is weaker, and the whole antenna radiates, not just the feed point.'
	},
	{
		id: 'an-field-traits',
		type: 'gen',
		difficulty: 3,
		block: 'wire-to-wave',
		generate: (r) => {
			const ZONES = {
				reactive: {
					name: 'reactive near field',
					facts: [
						'Energy is mostly parked there, flowing out and back into the antenna every cycle',
						'The electric and magnetic fields keep no fixed ratio: either one can dominate',
						'Nearby metal, such as gutters or house wiring, can detune the antenna',
						'It is also called the induction field'
					],
					invented: 'It ends exactly one tenth of a wavelength from the wire',
					explain:
						'Close to the wire the energy is mostly stored, not travelling: it sloshes out and back each cycle, E or H can dominate, and nearby metal interacts with it. Its other name is the induction field. The far-field facts (E and H at right angles, spherical wavefront, half the field per doubling) do not apply yet, and the boundaries are rules of thumb, not exact lines.'
				},
				radiating: {
					name: 'radiating near field',
					facts: [
						'It is the hand-over zone, where the parked field fades and the travelling wave takes over',
						'It is also called the intermediate field, or the Fresnel region',
						'For a half-wave dipole it reaches out to about one wavelength'
					],
					invented: 'It is where the field strength is exactly zero',
					explain:
						'Between the reactive near field and the far field lies the hand-over zone, the radiating near field, also called the intermediate field or Fresnel region. For a dipole it runs out to about one wavelength. Induction field is the reactive near field’s other name; Fraunhofer region is the far field’s.'
				},
				far: {
					name: 'far field',
					facts: [
						'The electric and magnetic fields are at right angles, in a fixed ratio',
						'The wavefront is a sphere that no longer depends on the antenna’s shape',
						'Double the distance and the field strength halves',
						'It is also called the Fraunhofer region'
					],
					invented: 'It begins exactly ten wavelengths from the wire',
					explain:
						'In the far field the wave is fully formed: E and H at right angles in a fixed ratio, a spherical wavefront that has forgotten the antenna’s shape, and half the field strength each time the distance doubles. It is also called the Fraunhofer region. Parked energy and detuning by nearby metal belong to the reactive near field.'
				}
			};
			const which = r.pick(['reactive', 'radiating', 'far'] as const);
			const zone = ZONES[which];
			// wrong options: true facts about the other zones. In the hand-over zone some far-field and near-field traits are
			// already half true, so for that zone only the clear-cut ones are used.
			const FUZZY = ['Nearby metal', 'The electric and magnetic fields are at right angles', 'The electric and magnetic fields keep no fixed ratio', 'Double the distance'];
			const others = (['reactive', 'radiating', 'far'] as const)
				.filter((k) => k !== which)
				.flatMap((k) => ZONES[k].facts)
				.filter((f) => !(which === 'radiating' && FUZZY.some((x) => f.startsWith(x))));
			const { choices, correct } = choicesFrom(r, r.pick(zone.facts), [...r.sample(others, 2), zone.invented]);
			return {
				type: 'mc',
				prompt: `Which statement is true of the <b>${zone.name}</b> of an antenna?`,
				choices,
				correct,
				explain: zone.explain
			};
		}
	},

	// ── the half-wave antenna ─────────────────────────────────────────────
	{
		id: 'an-hw-voltage-ends',
		type: 'mc',
		difficulty: 1,
		block: 'half-wave',
		section: 'A1',
		prompt: 'A resonant half-wave dipole is fed at its centre and you are transmitting. Where is the RF voltage on the wire highest?',
		choices: ['At the two ends of the wire', 'At the feed point in the centre', 'At the balun', 'It is the same all along the wire'],
		correct: 0,
		explain:
			'Electrons pile up at the ends, where they can go no further, so the voltage peaks there (with opposite polarity at the two ends). The current is highest at the centre feed point, where the voltage is low. Touching the end of an active wire can give an RF burn.'
	},
	{
		id: 'an-hw-current',
		type: 'mc',
		difficulty: 1,
		block: 'half-wave',
		prompt: 'Where along a resonant half-wave antenna is the RF current highest?',
		choices: ['In the middle', 'At the two ends', 'Halfway along each leg', 'It is the same everywhere along the wire'],
		correct: 0,
		explain:
			'The current peaks in the middle and falls to almost nothing at the ends, where the electrons have nowhere to go. Voltage does the opposite. A steady, equal current all along is DC thinking.'
	},
	{
		id: 'an-hw-impedance-ends',
		type: 'mc',
		difficulty: 2,
		block: 'half-wave',
		prompt: 'Why is the impedance very high at the ends of a half-wave antenna?',
		choices: [
			'The voltage is high there and the current is almost zero',
			'The current is highest there',
			'The ends are closest to the ground',
			'The end insulators add resistance'
		],
		correct: 0,
		explain:
			'Impedance is voltage ÷ current. At the ends the voltage is at its peak and the current almost zero, so the ratio is thousands of ohms. At the centre it is the other way round: low voltage, high current, about 73–74 Ω.'
	},
	{
		id: 'an-hw-length',
		type: 'gen',
		difficulty: 2,
		block: 'half-wave',
		generate: (r) => {
			const f = r.pick([...HF_SPOTS, ...VHF_SPOTS]);
			const free = 150 / f;
			const cut = 0.95 * free;
			const ans = metres(cut);
			return {
				type: 'numeric',
				prompt: `Roughly how long should you cut a half-wave dipole for ${f} MHz, allowing for the usual 5 % shortening? Answer in m.`,
				answer: ans,
				unit: 'm',
				tolerance: 0.04,
				distractors: spaced(ans, [metres(cut / 2), metres(cut * 2), metres(cut * 4)]),
				explain: `Half a wavelength in free space is 150 ÷ ${f} = ${num(metres(free))} m. Cut about 5 % shorter: × 0.95 ≈ ${num(ans)} m, then trim once it is up. Don’t forget to halve: a whole wavelength would be twice as long.`
			};
		}
	},
	{
		id: 'an-hw-trim',
		type: 'gen',
		difficulty: 2,
		block: 'half-wave',
		generate: (r) => {
			const f = r.pick([3.7, 7.1, 14.2, 21.2, 28.5]);
			const free = sig(150 / f, 3);
			const m = (v: number) => num(sig(v, 3));
			return {
				type: 'mc',
				prompt: `Half a wavelength in free space at ${f} MHz is ${m(free)} m. How long should you cut the wire for a half-wave dipole?`,
				choices: [
					`About ${m(free * 0.95)} m (about 5 % shorter), then trim it once it is up`,
					`Exactly ${m(free)} m: half a wavelength is half a wavelength`,
					`About ${m(free * 1.05)} m (about 5 % longer), because the insulation slows the wave`,
					`About ${m(free * 2)} m: a whole wavelength`
				],
				correct: 0,
				explain: `The wave travels a little slower along a real wire (velocity factor 0.95–0.99), and the end insulators make the ends act a little longer. Both make the wire resonate when it is shorter than the free-space figure: ${m(free)} × 0.95 ≈ ${m(free * 0.95)} m. A slower wave means a <i>shorter</i> wire, not a longer one.`
			};
		}
	},
	{
		id: 'an-band-not-length',
		type: 'mc',
		difficulty: 1,
		block: 'half-wave',
		prompt: 'Roughly how long is a half-wave dipole for the 40 m band?',
		choices: ['10 m', '20 m', '40 m', '80 m'],
		correct: 1,
		keepOrder: true,
		explain:
			'The band’s name is its wavelength. A half-wave dipole is half of that: about 20 m (150 ÷ 7.1 = 21 m, cut about 5 % shorter). 40 m is the whole wavelength, 10 m a quarter wave, 80 m twice the wavelength.'
	},

	// ── radiation patterns and polarisation ───────────────────────────────
	{
		id: 'an-isotropic',
		type: 'mc',
		difficulty: 1,
		block: 'patterns',
		prompt: 'What is an isotropic antenna?',
		choices: [
			'An imaginary point antenna that radiates equally in every direction',
			'A vertical antenna that radiates equally all round the compass',
			'A carefully built reference antenna kept in a laboratory',
			'A half-wave dipole in free space'
		],
		correct: 0,
		explain:
			'An isotropic antenna is theoretical: a single point in free space whose pattern is a perfect sphere. It can’t be built, but it is the yardstick for dBi and EIRP. A vertical is equal all round the compass (omnidirectional) but not up and down; the half-wave dipole is the other yardstick (dBd).'
	},
	{
		id: 'an-pattern-reciprocal',
		type: 'mc',
		difficulty: 1,
		block: 'patterns',
		prompt: 'How does an antenna’s receiving pattern compare with its transmitting pattern?',
		choices: [
			'They are the same: it hears best in the directions it sends best',
			'They are opposites: it hears best where it transmits worst',
			'Every antenna is omnidirectional when receiving',
			'Receiving antennas have no pattern; only transmitting matters'
		],
		correct: 0,
		explain: 'An antenna works the same both ways. A beam that sends strongly to the north also hears best from the north and rejects signals from behind.'
	},
	{
		id: 'an-dipole-broadside',
		type: 'gen',
		difficulty: 2,
		block: 'patterns',
		generate: (r) => {
			const CASES: { wire: string; best: string; ends: string; diag: string }[] = [
				{ wire: 'north–south', best: 'East and west', ends: 'North and south', diag: 'North-east and south-west' },
				{ wire: 'east–west', best: 'North and south', ends: 'East and west', diag: 'North-west and south-east' },
				{ wire: 'north-east to south-west', best: 'North-west and south-east', ends: 'North-east and south-west', diag: 'North and south' },
				{ wire: 'north-west to south-east', best: 'North-east and south-west', ends: 'North-west and south-east', diag: 'East and west' }
			];
			const c = r.pick(CASES);
			return {
				type: 'mc',
				prompt: `A horizontal half-wave dipole, half a wavelength above the ground, runs ${c.wire}. In which compass directions does it radiate most strongly?`,
				choices: [c.best, c.ends, c.diag, 'Equally in every compass direction'],
				correct: 0,
				explain: `A dipole is strongest broadside, at right angles to the wire, and weakest off its ends. A wire running ${c.wire} fires ${c.best.toLowerCase()}. Off the ends (${c.ends.toLowerCase()}) it is several dB weaker. Equal all round would be a vertical antenna.`
			};
		}
	},
	{
		id: 'an-plot-names',
		type: 'match',
		difficulty: 2,
		block: 'patterns',
		prompt: 'Match each part of a radiation plot with what it means.',
		pairs: [
			['Azimuth plot', 'The horizontal plane, seen from above'],
			['Elevation plot', 'The vertical plane, seen from the side'],
			['0 dB ring', 'The antenna’s strongest direction'],
			['−3 dB ring', 'Half the power of the strongest direction']
		],
		explain:
			'An azimuth (horizontal-plane) plot is a map view: which compass directions. An elevation (vertical-plane) plot is a side view: how high above the horizon. Rings are in dB below the strongest direction: −3 dB is half the power, −10 dB a tenth.'
	},
	{
		id: 'an-dipole-elevation',
		type: 'gen',
		difficulty: 3,
		block: 'patterns',
		generate: (r) => {
			const h = r.pick([0.25, 0.5, 1]);
			const choices = ['About 15° above the horizon', 'About 30° above the horizon', 'About 45° above the horizon', 'Straight up (90°)'];
			const correct = h === 1 ? 0 : h === 0.5 ? 1 : 3;
			const height = h === 1 ? 'one wavelength (λ)' : h === 0.5 ? 'half a wavelength (λ/2)' : 'a quarter wavelength (λ/4)';
			const shows =
				h === 1
					? 'On each side of the wire it has two lobes, and the lower one, at 15°, is the one that reaches furthest.'
					: h === 0.5
						? 'It has a single lobe on each side of the wire, at about 30°, and almost nothing goes straight up.'
						: 'Its single big lobe points straight up, which suits nearby stations rather than distant ones.';
			return {
				type: 'mc',
				prompt:
					'This elevation plot is for a horizontal half-wave dipole over perfect ground, seen looking along the wire. Which way does its <b>lowest</b> lobe (the one nearest the horizon) point?',
				choices,
				correct,
				keepOrder: true,
				figure: dipoleElevationSvg(h),
				explain: `This dipole is ${height} high. ${shows} In general: at λ/4 almost everything goes straight up; at λ/2 the main lobe is about 30° up; at λ there is a low lobe near 15° and a higher one about 45–50° up, with a gap at 30°.`
			};
		}
	},
	{
		id: 'an-polarisation',
		type: 'gen',
		difficulty: 2,
		block: 'patterns',
		generate: (r) => {
			const STEMS = [
				{
					prompt: 'A half-wave dipole is strung horizontally between two trees. What polarisation does it transmit?',
					choices: ['Horizontal', 'Vertical', 'Circular', 'It depends on the frequency'],
					explain:
						'Polarisation is the direction of the electric field, and for a wire antenna that is the way the wire lies. Horizontal wire, horizontal polarisation, on any frequency.'
				},
				{
					prompt: 'Your friend’s 2 m FM station across town uses a vertical antenna. For the strongest direct signal, how should your antenna be mounted?',
					choices: ['Vertically, the same as theirs', 'Horizontally, at right angles to theirs', 'It makes no difference with FM', 'At 45°, to catch some of both'],
					explain:
						'On line-of-sight VHF and UHF paths, match the other station’s polarisation. Crossed antennas lose most of the signal, whatever the mode. At 45° you lose some signal either way.'
				},
				{
					prompt: 'Why does antenna polarisation matter much less for long-distance HF contacts than for line-of-sight VHF?',
					choices: [
						'The ionosphere twists the wave, so it arrives with a changing mix of polarisations',
						'HF waves have no polarisation',
						'HF antennas are always omnidirectional',
						'Regulations require horizontal antennas on HF'
					],
					explain:
						'Every radio wave is polarised, but a sky wave bent back by the ionosphere arrives elliptically polarised, a changing mix of horizontal and vertical, so either antenna hears it.'
				}
			];
			const s = r.pick(STEMS);
			return { type: 'mc', prompt: s.prompt, choices: s.choices, correct: 0, explain: s.explain };
		}
	},

	// ── feeding a half-wave: centre, end or folded ────────────────────────
	{
		id: 'an-dipole-balun',
		type: 'mc',
		difficulty: 1,
		block: 'dipole-family',
		prompt: 'You feed a centre-fed half-wave dipole with 50 Ω coax. What is usually fitted at the feed point?',
		choices: ['A 1:1 choke balun', 'A 49:1 unun', 'A trap tuned to the next band up', 'A low-pass filter'],
		correct: 0,
		explain:
			'The centre of a dipole is already about 50–75 Ω, so no impedance change is needed: a 1:1 choke balun just keeps RF off the outside of the coax. The 49:1 unun is for an end-fed half-wave; traps make a multiband dipole; the low-pass filter belongs at the transmitter.'
	},
	{
		id: 'an-efhw-transformer',
		type: 'mc',
		difficulty: 2,
		block: 'dipole-family',
		prompt: 'Why does an end-fed half-wave antenna need a high-ratio transformer, such as a 49:1 unun?',
		choices: [
			'It is fed at an end, where the impedance is a few thousand ohms',
			'It is about 50 Ω at its end; the transformer adds gain',
			'It is about 300 Ω at its end, like a folded dipole',
			'It is about 35 Ω, and the transformer replaces the radials'
		],
		correct: 0,
		explain:
			'The end of a half-wave wire is a high-voltage, low-current point: 1000–5000 Ω. A 49:1 transformer brings that down towards 50 Ω (2450 Ω ÷ 49 = 50 Ω). Transformers never add gain, and 300 Ω is the folded dipole.'
	},
	{
		id: 'an-efhw-ends',
		type: 'mc',
		difficulty: 1,
		block: 'dipole-family',
		section: 'A1',
		prompt: 'Why should the ends of an end-fed half-wave antenna be at least 2.4 m out of reach of people and animals?',
		choices: [
			'The RF voltage there is very high and can cause RF burns',
			'The RF current is highest there',
			'The wire gets hot there',
			'The ends store a DC charge after you stop transmitting'
		],
		correct: 0,
		explain:
			'The ends of any half-wave antenna carry the highest RF voltage and the strongest electric field, so touching them while transmitting can burn. The current there is almost zero, so the wire does not heat up.'
	},
	{
		id: 'an-folded-bandwidth',
		type: 'mc',
		difficulty: 2,
		block: 'dipole-family',
		prompt: 'Compared with a plain half-wave dipole, what is the main advantage of a folded dipole?',
		choices: [
			'It keeps a low SWR over a wider range of frequencies',
			'It works much better on its harmonics',
			'It has much more gain in one direction',
			'It can be fed straight with 50 Ω coax'
		],
		correct: 0,
		explain:
			'A folded dipole has a wider bandwidth: its impedance and SWR change more slowly as you tune away. Its pattern is the same as a dipole’s, it works poorly on harmonics, and its feed point is about 300 Ω, so it suits 300 Ω ribbon rather than 50 Ω coax.'
	},
	{
		id: 'an-skin-tubing',
		type: 'mc',
		difficulty: 1,
		block: 'dipole-family',
		prompt: 'Why can an antenna element be made from hollow aluminium tube instead of a solid rod, without losing performance?',
		choices: [
			'RF current flows only near the surface of a conductor (the skin effect)',
			'Tubes have a lower DC resistance than rods',
			'The air inside the tube speeds up the wave',
			'The tube resonates like an organ pipe'
		],
		correct: 0,
		explain:
			'At radio frequencies the current crowds into a thin skin at the surface, so the middle of a solid rod carries almost nothing. A tube has the same surface, weighs less and is stiffer.'
	},

	// ── off resonance and multiband ──────────────────────────────────────
	{
		id: 'an-off-res-reactance',
		type: 'gen',
		difficulty: 2,
		block: 'multiband',
		generate: (r) => {
			const short = r.chance(0.5);
			const cap = 'Resistance plus capacitive reactance';
			const ind = 'Resistance plus inductive reactance';
			return {
				type: 'mc',
				prompt: `A half-wave dipole is a little too <b>${short ? 'short' : 'long'}</b> for the frequency you are using. What does its feed point look like to the feeder?`,
				choices: [short ? cap : ind, short ? ind : cap, 'Pure resistance, just a little higher', 'Pure reactance, with no resistance'],
				correct: 0,
				explain: `At resonance the feed point is pure resistance. A little too short and capacitive reactance appears; a little too long and it turns inductive (L for long). The resistance is still there: the antenna still radiates. ${short ? 'Lengthen it' : 'Shorten it'} to bring it back to resonance.`
			};
		}
	},
	{
		id: 'an-resonant-not-magic',
		type: 'mc',
		difficulty: 2,
		block: 'multiband',
		prompt: 'A non-resonant wire antenna is matched to the transmitter with an ATU. Compared with a resonant antenna, how well does it radiate?',
		choices: [
			'Just as well: resonance only makes matching easier',
			'Hardly at all: only resonant antennas radiate',
			'Worse: the extra power is turned into harmonics',
			'Just as well, because the ATU makes the antenna itself resonant'
		],
		correct: 0,
		explain:
			'Resonant and non-resonant antennas radiate equally well. Resonance just means no reactance at the feed point, which is easy to match. An ATU at the radio makes the transmitter see a good load; it does not change the antenna, which stays non-resonant.'
	},
	{
		id: 'an-harmonic-bands',
		type: 'gen',
		difficulty: 3,
		block: 'multiband',
		generate: (r) => {
			const f = r.pick([3.55, 3.6, 7.05, 7.1]);
			const opts = [f / 2, 1.5 * f, 2 * f, 3 * f].map((v) => sig(v, 4));
			return {
				type: 'mc',
				prompt: `A half-wave dipole is resonant at ${f} MHz. On which of these frequencies is it also close to resonance, with an impedance that is just as easy to match?`,
				choices: opts.map((v) => `${num(v, 4)} MHz`),
				correct: 3,
				keepOrder: true,
				explain: `On ${num(3 * f, 4)} MHz (3 × ${f}) the wire is three half-waves long: resonant again with a low resistance. Odd harmonics are easy. On ${num(2 * f, 4)} MHz (2×) it is a whole wavelength: it has no reactance, but its resistance is thousands of ohms, so it is hard to match. On ${num(f / 2, 4)} MHz it is far too short (capacitive).`
			};
		}
	},
	{
		id: 'an-trap-how',
		type: 'gen',
		difficulty: 2,
		block: 'multiband',
		generate: (r) =>
			r.chance(0.5)
				? {
						type: 'mc',
						prompt: 'A two-band trap dipole covers 7 MHz and 14 MHz. To what frequency are its traps tuned?',
						choices: ['14 MHz, the higher band', '7 MHz, the lower band', '10.5 MHz, halfway between', '28 MHz, twice the higher band'],
						correct: 0,
						explain:
							'Each trap is a coil and capacitor in parallel, tuned to the higher band. On 14 MHz it blocks the signal, so only the inner section (a half-wave for 14 MHz) works. On 7 MHz it lets the signal through and the whole wire works.'
					}
				: {
						type: 'mc',
						prompt: 'On the lower of its two bands, how do the traps of a trap dipole behave?',
						choices: [
							'Like small coils, which make the wire electrically longer',
							'Like open switches that cut off the outer wires',
							'Like capacitors, which make the wire electrically shorter',
							'Like resistors that waste some of the power'
						],
						correct: 0,
						explain:
							'Below their tuned frequency, coil-and-capacitor traps look inductive: small coils in series with the wire. They add electrical length, so the outer wires can be shorter than you would expect. Acting as open switches is what they do on the higher band.'
					}
	},
	{
		id: 'an-multiband-pick',
		type: 'gen',
		difficulty: 2,
		block: 'multiband',
		generate: (r) => {
			const POOL = [
				{ name: 'A doublet: a non-resonant dipole', text: 'one long wire, centre-fed with ladder line into an ATU, used on many bands' },
				{ name: 'A trap dipole', text: 'a dipole with a coil-and-capacitor unit in each leg, resonant on two bands without an ATU' },
				{ name: 'A G5RV-type antenna', text: 'a dipole fed through a section of parallel line that acts as an impedance transformer, then coax; a moderate SWR on several HF bands' },
				{ name: 'An end-fed half-wave', text: 'a half-wave wire fed at one end through a 49:1 transformer, with an RF earth' }
			];
			const c = r.pick(POOL);
			const { choices, correct } = choicesFrom(
				r,
				c.name,
				POOL.filter((p) => p !== c).map((p) => p.name)
			);
			return {
				type: 'mc',
				prompt: `Which antenna is this? “${c.text[0].toUpperCase()}${c.text.slice(1)}.”`,
				choices,
				correct,
				explain:
					'Doublet: a non-resonant wire made to work on many bands by an ATU. Trap dipole: traps switch sections in and out, resonant on each band. G5RV-type: a length of parallel line works as a transformer, so coax can be used. End-fed half-wave: fed at its high-impedance end through a 49:1 unun.'
			};
		}
	},

	// ── the quarter-wave vertical ────────────────────────────────────────
	{
		id: 'an-gp-length',
		type: 'gen',
		difficulty: 2,
		block: 'ground-plane',
		generate: (r) => {
			const f = r.pick([28.5, 50.2, 70.2, 145, 435]);
			const cut = (0.95 * 75) / f;
			const ans = metres(cut);
			return {
				type: 'numeric',
				prompt: `Roughly how long should the vertical element of a quarter-wave ground plane for ${f} MHz be, allowing for the usual 5 % shortening? Answer in m.`,
				answer: ans,
				unit: 'm',
				tolerance: 0.04,
				distractors: spaced(ans, [metres(cut * 2), metres(cut * 4), metres(cut / 2)]),
				explain: `A quarter wavelength is 300 ÷ ${f} ÷ 4 = 75 ÷ ${f} = ${num(metres(75 / f))} m. About 5 % shorter: × 0.95 ≈ ${num(ans)} m. Twice that would be a half-wave, four times a whole wavelength.`
			};
		}
	},
	{
		id: 'an-gp-coax',
		type: 'mc',
		difficulty: 1,
		block: 'ground-plane',
		prompt: 'How is the coax connected to a quarter-wave ground plane antenna?',
		choices: [
			'Centre conductor to the vertical element, braid to the radials',
			'Braid to the vertical element, centre conductor to the radials',
			'Both conductors to the vertical element',
			'Centre conductor to the element; the braid is left unconnected'
		],
		correct: 0,
		explain:
			'The centre conductor feeds the vertical element; the braid goes to the radials (and to earth). The radials are not connected to the element: they stand in for the missing half of a dipole.'
	},
	{
		id: 'an-gp-pattern-angle',
		type: 'gen',
		difficulty: 1,
		block: 'ground-plane',
		generate: (r) =>
			r.chance(0.5)
				? {
						type: 'mc',
						prompt: 'Seen from above, what does the radiation pattern of a quarter-wave ground plane look like?',
						choices: [
							'A circle: equally strong in every compass direction',
							'A figure of eight, strongest along the radials',
							'One big lobe pointing in a single direction',
							'A small dot: almost everything goes straight up'
						],
						correct: 0,
						explain:
							'A vertical element radiates equally all round the compass: omnidirectional. In the side view it is strongest at a low angle, which suits long-distance HF.'
					}
				: {
						type: 'mc',
						prompt: 'Over good ground, at roughly what angle above the horizon does a quarter-wave vertical radiate most strongly?',
						choices: ['Exactly 0°, along the ground', 'About 20°', 'About 45°', 'Straight up (90°)'],
						correct: 1,
						keepOrder: true,
						explain:
							'Its strongest radiation leaves at a shallow angle, about 20° above the horizon over good ground. Low angles reach far away, so verticals are popular for long-distance HF. Real ground soaks up the very lowest angles, so the peak is not right on the horizon.'
					}
	},
	{
		id: 'an-gp-radials',
		type: 'gen',
		difficulty: 2,
		block: 'ground-plane',
		generate: (r) => {
			const STEMS = [
				{
					prompt: 'A quarter-wave vertical has its radials laid on the ground. Roughly what is its feed impedance?',
					choices: ['About 35 Ω', 'About 75 Ω', 'About 300 Ω', 'A few thousand ohms'],
					correct: 0,
					keepOrder: true,
					explain: 'With radials on the ground a quarter-wave vertical is about 35 Ω: half of a dipole’s 70-odd ohms, since it is half a dipole. 300 Ω is a folded dipole; thousands of ohms is the end of a half-wave.'
				},
				{
					prompt: 'A 2 m ground plane has elevated radials. What does tilting the radials downwards do?',
					choices: [
						'It raises the feed impedance to about 50 Ω, a good match for coax',
						'It lowers the feed impedance to about 20 Ω',
						'It raises the feed impedance to about 300 Ω, to suit ribbon',
						'Nothing: the radials only hold the antenna up'
					],
					correct: 0,
					keepOrder: false,
					explain:
						'Drooping the radials (by about 25–30°) raises the impedance towards 50 Ω, a near-perfect match for coax. The radials are part of the antenna: they replace the missing half of the dipole. The downside of elevated radials is RF current on the outside of the coax.'
				},
				{
					prompt: 'Roughly how many radials does a ground-mounted quarter-wave vertical need?',
					choices: [
						'At least four; more help, but little is gained beyond about a dozen',
						'One is enough',
						'Exactly two, one on each side',
						'At least a hundred, or it will not work at all'
					],
					correct: 0,
					keepOrder: false,
					explain:
						'Each extra radial helps less than the one before: the first dozen or so give most of the benefit, and four is about the least that works. A broadcast mast may sit on over a hundred, but an amateur vertical does fine with far fewer. One is not a ground plane at all.'
				}
			];
			const s = r.pick(STEMS);
			return { type: 'mc', prompt: s.prompt, choices: s.choices, correct: s.correct, keepOrder: s.keepOrder, explain: s.explain };
		}
	},

	// ── the Yagi beam ────────────────────────────────────────────────────
	{
		id: 'an-yagi-elements',
		type: 'match',
		difficulty: 1,
		block: 'yagi',
		prompt: 'Match each part of a Yagi with its description.',
		pairs: [
			['Reflector', 'The longest element, at the back'],
			['Driven element', 'The only element connected to the feed line'],
			['Director', 'A shorter element, at the front'],
			['Boom', 'Holds the elements; not part of the antenna']
		],
		explain:
			'Only the driven element (a half-wave dipole) is fed. The reflector is about 5 % longer and sits behind it; directors are about 5 % shorter and sit in front. The beam points towards the directors. The boom is just the support.'
	},
	{
		id: 'an-yagi-direction',
		type: 'gen',
		difficulty: 2,
		block: 'yagi',
		generate: (r) => {
			const rotation = r.pick([0, 90, 180, 270]);
			const elements = r.pick([3, 4, 5]);
			const choices = ['Towards the top of the picture', 'Towards the right', 'Towards the bottom', 'Towards the left'];
			const correct = rotation === 0 ? 1 : rotation === 90 ? 2 : rotation === 180 ? 3 : 0;
			const way = ['top', 'right', 'bottom', 'left'][correct];
			return {
				type: 'mc',
				prompt: `This ${elements}-element Yagi is drawn from above, without labels. In which direction does it beam most strongly?`,
				choices,
				correct,
				keepOrder: true,
				figure: yagiSvg({ labels: false, rotation, elements, aria: `A ${elements}-element Yagi seen from above. Its elements get shorter towards the ${way} of the picture.` }),
				explain: `The elements get shorter towards the ${way}: those short ones are the directors, at the front. The longest element is the reflector, at the back. The beam points towards the directors. Off the sides, along the elements, a Yagi is almost deaf.`
			};
		}
	},
	{
		id: 'an-feed-match',
		type: 'match',
		difficulty: 3,
		block: 'yagi',
		prompt: 'Match each antenna feed point with its typical impedance.',
		pairs: [
			['Centre of a half-wave dipole in free space', 'About 73–74 Ω'],
			['Centre of a folded dipole', 'About 300 Ω'],
			['End of a half-wave wire', 'A few thousand ohms'],
			['Driven element of a 3-element Yagi', 'About 20 Ω'],
			['Quarter-wave vertical, radials on the ground', 'About 35 Ω']
		],
		explain:
			'Dipole centre about 73–74 Ω (40–70 Ω at usual heights); folded dipole about four times that, 300 Ω; the end of a half-wave, thousands of ohms; a 3-element Yagi drops to about 20 Ω (hence folded driven elements and gamma matches); a quarter-wave vertical over ground radials about 35 Ω.'
	},
	{
		id: 'an-fb-calc',
		type: 'gen',
		difficulty: 2,
		block: 'yagi',
		generate: (r) => {
			const [g, b] = r.pick<[number, number]>([
				[7, -8],
				[9, -8],
				[9, -15],
				[10, -13],
				[12, -8],
				[6, -18]
			]);
			const ans = g - b;
			return {
				type: 'numeric',
				prompt: `A beam antenna has a gain of ${g} dBi towards the front and ${b < 0 ? '−' : ''}${Math.abs(b)} dBi towards the back. What is its front-to-back ratio? Answer in dB.`,
				answer: ans,
				unit: 'dB',
				distractors: spaced(ans, [Math.abs(g + b), Math.abs(b), g], [ans + 6, ans - 6]),
				explain: `Front-to-back = front − back, in dB: ${g} − (−${Math.abs(b)}) = ${g} + ${Math.abs(b)} = ${ans} dB. Subtracting a negative number adds it.`
			};
		}
	},
	{
		id: 'an-fb-sunits',
		type: 'gen',
		difficulty: 3,
		block: 'yagi',
		generate: (r) => {
			const fb = r.pick([12, 18, 24, 30]);
			const s = (n: number) => `S${Math.max(1, Math.round(n))}`;
			const correctS = s(9 - fb / 6);
			const opts = [...new Set(['S9', s(9 - fb / 10), correctS, s(9 - fb / 3)])];
			const sorted = opts.sort((a, b) => Number(b.slice(1)) - Number(a.slice(1)));
			return {
				type: 'mc',
				prompt: `Your beam points at a station and your S-meter reads S9. The beam’s front-to-back ratio is ${fb} dB. Roughly what does the S-meter read after you turn the beam to point exactly away?`,
				choices: sorted,
				correct: sorted.indexOf(correctS),
				keepOrder: true,
				explain: `Each S-unit is 6 dB. ${fb} dB ÷ 6 = ${fb / 6} S-units, so S9 drops to ${correctS}. A beam’s pattern works on receive too, so the reading certainly changes.`
			};
		}
	},
	{
		id: 'an-yagi-height',
		type: 'mc',
		difficulty: 3,
		block: 'yagi',
		prompt: 'A 3-element Yagi is raised from half a wavelength to one wavelength above the ground. What is the main change in its pattern?',
		choices: [
			'A new low lobe appears near 15°, with a deep gap near 30°',
			'Its front-to-back ratio doubles',
			'Its pattern seen from above becomes a circle',
			'Its gain halves'
		],
		correct: 0,
		explain:
			'Height mostly changes the side (elevation) view. At λ/2 the main lobe is just under 30°; at λ there is a low lobe near 15° (good for long distance) and one near 45°, with a deep gap at 30°. The view from above barely changes.'
	},

	// ── directivity, efficiency, gain ────────────────────────────────────
	{
		id: 'an-dbi-dbd',
		type: 'gen',
		difficulty: 2,
		block: 'gain',
		generate: (r) => {
			const toDbi = r.chance(0.5);
			if (toDbi) {
				const v = r.pick([3, 5, 7]);
				const ans = sig(v + DIPOLE_DBI, 4);
				return {
					type: 'numeric',
					prompt: `An antenna’s gain is given as ${v} dBd. What is its gain in dBi? Answer in dBi.`,
					answer: ans,
					unit: 'dBi',
					distractors: spaced(ans, [sig(v - DIPOLE_DBI, 4), v, sig(v + 2 * DIPOLE_DBI, 4)]),
					explain: `dBi = dBd + 2.15, because a half-wave dipole already has 2.15 dB of gain over an isotropic antenna. ${v} + 2.15 = ${num(ans, 4)} dBi. The dBi figure is always the bigger one.`
				};
			}
			const v = r.pick([5.15, 8.15, 9.15, 12, 6]);
			const ans = sig(v - DIPOLE_DBI, 4);
			return {
				type: 'numeric',
				prompt: `An antenna’s gain is given as ${num(v, 4)} dBi. What is its gain in dBd? Answer in dBd.`,
				answer: ans,
				unit: 'dBd',
				distractors: spaced(ans, [sig(v + DIPOLE_DBI, 4), v, sig(v - 2 * DIPOLE_DBI, 4)]),
				explain: `dBd = dBi − 2.15, because the dipole yardstick is itself 2.15 dB above isotropic. ${num(v, 4)} − 2.15 = ${num(ans, 4)} dBd. The dBd figure is always the smaller one.`
			};
		}
	},
	{
		id: 'an-dipole-dbi',
		type: 'mc',
		difficulty: 1,
		block: 'gain',
		prompt: 'What is the gain of a half-wave dipole in free space, compared with an isotropic antenna?',
		choices: ['0 dBi', '2.15 dBi', '3 dBi', '6 dBi'],
		correct: 1,
		keepOrder: true,
		explain:
			'A dipole squeezes its power into a doughnut, so in its best direction it is 2.15 dB stronger than an isotropic antenna: 2.15 dBi, which is 0 dBd. 0 dBi is the isotropic antenna itself.'
	},
	{
		id: 'an-gain-no-free-power',
		type: 'gen',
		difficulty: 2,
		block: 'gain',
		generate: (r) => {
			const [g, ratio] = r.pick<[number, number]>([
				[6, 4],
				[9, 8],
				[10, 10],
				[13, 20]
			]);
			const p = r.pick([50, 100]);
			return {
				type: 'mc',
				prompt: `A Yagi with ${g} dBi of gain is fed ${p} W, with no feeder loss. How much power does it radiate in total, in all directions together?`,
				choices: [`No more than ${p} W`, `${num(p * ratio)} W`, `${p + g} W`, `${num(p / ratio)} W`],
				correct: 0,
				explain: `An antenna can’t create power: it only squeezes it into some directions and away from others. In total it radiates no more than the ${p} W it is fed. In its best direction, though, a distant station hears it as if ${num(p * ratio)} W (${p} W × ${ratio}, since ${g} dB is ×${ratio}) were fed to an isotropic antenna. Adding dB to watts makes no sense.`
			};
		}
	},
	{
		id: 'an-gain-losses',
		type: 'gen',
		difficulty: 3,
		block: 'gain',
		generate: (r) => {
			const k = r.int(0, 2);
			if (k === 0)
				return {
					type: 'mc',
					prompt: 'A small magnetic loop has about the same directivity as a dipole, yet much less gain. Why?',
					choices: [
						'Much of the power fed to it is lost as heat',
						'It is vertically polarised',
						'It cannot be matched to coax',
						'Gain is only measured on receive'
					],
					correct: 0,
					explain:
						'Gain = directivity minus losses. A small loop aims its power much like a dipole, but on the low bands it can turn 30–75 % of the power into heat. Polarisation and matching don’t change gain, and gain applies to transmitting and receiving alike.'
				};
			if (k === 1) {
				const x = r.pick([40, 60, 75, 95, 98]);
				return {
					type: 'mc',
					prompt: `An antenna is fed 100 W and radiates ${x} W; the rest is lost as heat. What is its efficiency?`,
					choices: [`${x} %`, `${100 - x} %`, '100 %, because energy is never lost', 'It depends only on its directivity'],
					correct: 0,
					explain: `Efficiency = power radiated ÷ power fed in = ${x} ÷ 100 = ${x} %. The other ${100 - x} W warms the antenna and the ground. Energy isn’t destroyed, but heat is not radio waves.`
				};
			}
			return {
				type: 'mc',
				prompt: 'How are an antenna’s gain and its directivity related?',
				choices: [
					'Gain is the directivity minus the losses, so it is always a little less',
					'Gain is the directivity plus the transmitter’s power',
					'They are the same thing measured in different units',
					'Directivity compares with an isotropic antenna, gain with a dipole'
				],
				correct: 0,
				explain:
					'Directivity says how tightly the power is aimed; gain also takes off what is lost as heat. For big, efficient antennas (dipoles, Yagis, over 95 %) they are almost equal; for a small loop gain is much lower. Either can be given in dBi or dBd.'
			};
		}
	},

	// ── dishes, horns and capture area ───────────────────────────────────
	{
		id: 'an-capture-area',
		type: 'mc',
		difficulty: 2,
		block: 'aperture',
		prompt: 'What does an antenna’s capture area (effective aperture) tell you?',
		choices: [
			'How big a patch of a passing wave it collects power from',
			'How much wind and ice load it must survive',
			'The range of frequencies it covers',
			'Which polarisation it receives'
		],
		correct: 0,
		explain:
			'A receiving antenna gathers power from a patch of the passing wave: its capture area. A dish’s capture area is about the size of its mouth; a Yagi’s is bigger than its metal. Bigger capture area, more gain.'
	},
	{
		id: 'an-dish-feed',
		type: 'gen',
		difficulty: 1,
		block: 'aperture',
		generate: (r) => {
			const k = r.int(0, 2);
			if (k === 0)
				return {
					type: 'mc',
					prompt: 'Where is the feed antenna of a parabolic dish placed?',
					choices: ['At the dish’s focal point', 'At the centre of the dish’s surface', 'Behind the dish, facing away', 'On the rim of the dish'],
					correct: 0,
					explain:
						'The curved dish reflects a parallel wave from a distant station so that it all meets at the focal point, where the small feed antenna sits. On transmit it works backwards: the feed’s signal leaves the dish as a narrow beam.'
				};
			if (k === 1)
				return {
					type: 'mc',
					prompt: 'What is a horn antenna?',
					choices: [
						'A waveguide flared open into a wide mouth, used at microwaves',
						'A loudspeaker-shaped wire antenna for HF',
						'A short vertical whip with a loading coil',
						'A coil wound on a ferrite rod'
					],
					correct: 0,
					explain:
						'A horn is a waveguide (a metal pipe that guides microwaves) opened out like a trumpet. Its mouth gives it a big capture area, so it is highly directional with good gain. Horns are microwave antennas; at HF one would be enormous.'
				};
			return {
				type: 'mc',
				prompt: 'A dish reflector can be made of metal mesh instead of solid sheet. What is the condition?',
				choices: [
					'The holes must be much smaller than the wavelength: about λ/12 or less',
					'The holes must be about half a wavelength across',
					'The mesh must be earthed, whatever the size of the holes',
					'The mesh must be painted to stop it rusting'
				],
				correct: 0,
				explain:
					'To a radio wave, mesh with holes much smaller than a wavelength looks solid: about 12 times smaller, so holes up to about 2 cm on 23 cm. Mesh also lets rain, snow and wind through, so the dish keeps its shape.'
			};
		}
	},
	{
		id: 'an-aperture-safety',
		type: 'mc',
		difficulty: 1,
		block: 'aperture',
		section: 'A1',
		prompt: 'Where is it most dangerous to be near an active microwave dish or horn antenna?',
		choices: ['Directly in front of it, in its beam', 'Directly behind the dish', 'At the foot of its mast', 'Anywhere: the field is the same all round'],
		correct: 0,
		explain:
			'A dish or horn concentrates its power into a narrow beam in front, and small dishes concentrate it even more. Never stand in front of one or point it at people or animals; the area near the feed, and beside a horn, can also have intense fields. Never look into an active horn or waveguide.'
	},

	// ── EIRP and ERP ─────────────────────────────────────────────────────
	{
		id: 'an-eirp-def',
		type: 'mc',
		difficulty: 1,
		block: 'eirp',
		prompt: 'What is the only difference between EIRP and ERP?',
		choices: [
			'EIRP compares with an isotropic antenna; ERP with a half-wave dipole',
			'ERP includes the feeder loss; EIRP leaves it out',
			'EIRP is for receiving; ERP is for transmitting',
			'ERP is the transmitter’s PEP output, before the antenna'
		],
		correct: 0,
		explain:
			'Both add up the whole station (transmitter, amplifier, feeder losses, antenna gain) in the best direction. EIRP uses gain in dBi (isotropic); ERP uses gain in dBd (half-wave dipole in free space). So ERP = EIRP − 2.15 dB.'
	},
	{
		id: 'an-eirp-calc',
		type: 'gen',
		difficulty: 2,
		block: 'eirp',
		generate: (r) => {
			// one time in three: the one-step conversion from EIRP to ERP
			if (r.chance(1 / 3)) {
				const x = r.pick([20, 26, 30, 32]);
				const ans = sig(x - DIPOLE_DBI, 4);
				return {
					type: 'numeric',
					prompt: `A station’s EIRP is ${x} dBW. What is its ERP? Answer in dBW.`,
					answer: ans,
					unit: 'dBW',
					distractors: [sig(x + DIPOLE_DBI, 4), x, sig(x - 2 * DIPOLE_DBI, 4)],
					explain: `ERP = EIRP − 2.15 dB, because the dipole yardstick is 2.15 dB above the isotropic one: ${x} − 2.15 = ${num(ans, 4)} dBW, about ${num(ans, 3)} dBW. The ERP is always the smaller number.`
				};
			}
			// pick a combination whose antenna gain is a sensible whole number
			const combos: { p: number; loss: number; target: number; g: number }[] = [];
			for (const p of [10, 25, 50, 100])
				for (const loss of [1, 2, 3])
					for (const target of [20, 26, 30, 32]) {
						const g = target - dbwOf(p) + loss;
						if (g >= 3 && g <= 16) combos.push({ p, loss, target, g });
					}
			const c = r.pick(combos);
			const pd = dbwOf(c.p);
			const ans = wattsOf(c.target);
			return {
				type: 'numeric',
				prompt: `A ${c.p} W transmitter feeds an antenna with ${c.g} dBi of gain through a feeder that loses ${c.loss} dB. What is the EIRP? Answer in W.`,
				answer: ans,
				unit: 'W',
				distractors: spaced(ans, [watts(c.target + c.loss), watts(c.target - DIPOLE_DBI), c.p * c.g, watts(c.target + 2 * c.loss)], [ans * 2, ans / 2]),
				explain: `${c.p} W = ${pd} dBW. EIRP = ${pd} − ${c.loss} + ${c.g} = ${c.target} dBW = ${num(ans)} W. Losses are subtracted, the dBi gain added; then use the dBW table. Multiplying watts by the dB figure (${c.p} × ${c.g}) mixes two different kinds of number.`
			};
		}
	},
	{
		id: 'an-erp-calc',
		type: 'gen',
		difficulty: 3,
		block: 'eirp',
		generate: (r) => {
			const [p, loss, g] = r.pick<[number, number, number]>([
				[100, 1, 9.15],
				[50, 2, 7.15],
				[25, 1, 15.15],
				[100, 3, 15.15],
				[10, 1, 13.15],
				[100, 1, 15.15]
			]);
			const pd = dbwOf(p);
			const erp = Math.round((pd - loss + g - DIPOLE_DBI) * 100) / 100;
			const ans = wattsOf(erp);
			return {
				type: 'numeric',
				prompt: `A ${p} W transmitter feeds an antenna with ${num(g, 4)} dBi of gain through a feeder that loses ${loss} dB. What is the ERP? Answer in W.`,
				answer: ans,
				unit: 'W',
				distractors: spaced(ans, [watts(erp + DIPOLE_DBI), watts(erp + 2 * DIPOLE_DBI), watts(erp + loss)], [ans * 2, ans / 2]),
				explain: `ERP needs the gain in dBd: ${num(g, 4)} − 2.15 = ${num(g - DIPOLE_DBI, 4)} dBd. ${p} W = ${pd} dBW. ERP = ${pd} − ${loss} + ${num(g - DIPOLE_DBI, 4)} = ${dbTxt(erp)} dBW = ${num(ans)} W. Using the dBi figure directly gives the EIRP instead.`
			};
		}
	},
	{
		id: 'an-eirp-meaning',
		type: 'mc',
		difficulty: 2,
		block: 'eirp',
		prompt: 'A station feeds 100 W into a beam antenna and its EIRP is 1 kW. What does that mean?',
		choices: [
			'In its best direction the signal is as strong as 1 kW fed to an isotropic antenna',
			'The antenna radiates 1 kW in total',
			'It is illegal: EIRP may never be more than the transmitter power',
			'Every direction gets as much signal as 1 kW would give'
		],
		correct: 0,
		explain:
			'The antenna radiates no more than the 100 W it is fed. It squeezes that power into its best direction, where a distant station hears as much as 1 kW into an isotropic antenna would give. In other directions it is weaker. Licence limits are mostly set on transmitter power, not EIRP.'
	},
	{
		id: 'an-60m-limit',
		type: 'gen',
		difficulty: 3,
		block: 'eirp',
		generate: (r) => {
			const [g, loss] = r.pick<[number, number]>([
				[5, 3],
				[3, 1],
				[4, 2],
				[1, 3],
				[2, 4]
			]);
			const txDbw = 12 - g + loss;
			const ans = wattsOf(txDbw);
			return {
				type: 'numeric',
				prompt: `In Ireland, the 60 m range 5.3515–5.3665 MHz has a limit of 15 W EIRP (12 dBW). Your antenna has a gain of ${g} dBi and your feeder loses ${loss} dB. What is the most transmitter power you may use? Answer in W.`,
				answer: ans,
				unit: 'W',
				distractors: spaced(ans, [15, watts(12 + g - loss), watts(12 - g - loss)], [ans * 2, ans / 2]),
				explain: `Work backwards from the limit: transmitter = EIRP − antenna gain + feeder loss = 12 − ${g} + ${loss} = ${txDbw} dBW = ${num(ans)} W. The feeder loss helps (it eats some power before the antenna), the antenna gain counts against you.`
			};
		}
	}
]);
