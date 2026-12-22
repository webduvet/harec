import { defineBank, choicesFrom } from './define';
import { sig, num } from '../format';
import { vEnvelope } from '../../waves/feedlines-line';

/** Ratios like 2 → "2:1", 1.5 → "1.5:1", 0.5 → "0.5:1". */
const ratioText = (r: number) => `${num(r, 3)}:1`;

/** Choices sorted from smallest to largest ratio, with the correct one tracked. */
function ratioChoices(correct: number, wrong: number[]) {
	const all = [correct, ...wrong.filter((w, i, a) => Math.abs(w - correct) > 1e-9 && a.findIndex((x) => Math.abs(x - w) < 1e-9) === i)].slice(0, 4);
	all.sort((a, b) => a - b);
	return { choices: all.map(ratioText), correct: all.indexOf(correct) };
}

/** A standing-wave figure: voltage along the line, with the highest and lowest values marked. */
function standingFig(vmax: number, vmin: number): string {
	const g = (vmax - vmin) / (vmax + vmin);
	const vf = (vmax + vmin) / 2;
	const W = 440;
	const H = 170;
	const x0 = 52;
	const x1 = W - 16;
	const top = 16;
	const bot = 132;
	const Y = (v: number) => bot - (v / (vmax * 1.15)) * (bot - top);
	let d = '';
	for (let i = 0; i <= 240; i++) {
		const dd = (1.25 * (240 - i)) / 240;
		d += `${i ? 'L' : 'M'}${(x0 + ((x1 - x0) * i) / 240).toFixed(1)} ${Y(vEnvelope(g, dd, vf)).toFixed(1)}`;
	}
	const ink = 'var(--ink, #1b2232)';
	const muted = 'var(--muted, #6f778a)';
	const line = 'var(--line-strong, #cbc2ad)';
	const blue = 'var(--series, #257de0)';
	const t = (x: number, y: number, s: string, anchor = 'end') =>
		`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="11" font-family="var(--font-mono, monospace)" fill="${muted}">${s}</text>`;
	return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block" role="img" aria-label="Voltage along a feeder: it rises and falls between ${vmax} volts and ${vmin} volts">
<line x1="${x0}" y1="${bot}" x2="${x1}" y2="${bot}" stroke="${line}" stroke-width="1.5"/>
<line x1="${x0}" y1="${top - 6}" x2="${x0}" y2="${bot}" stroke="${line}" stroke-width="1.5"/>
<line x1="${x0}" y1="${Y(vmax)}" x2="${x1}" y2="${Y(vmax)}" stroke="${muted}" stroke-dasharray="3 3"/>
<line x1="${x0}" y1="${Y(vmin)}" x2="${x1}" y2="${Y(vmin)}" stroke="${muted}" stroke-dasharray="3 3"/>
${t(x0 - 6, Y(vmax) + 4, `${vmax} V`)}${t(x0 - 6, Y(vmin) + 4, `${vmin} V`)}${t(x0 - 6, bot + 4, '0 V')}
<path d="${d}" fill="none" stroke="${blue}" stroke-width="2.5"/>
${t((x0 + x1) / 2, H - 14, 'distance along the feeder →', 'middle')}
<text x="${x1}" y="${H - 14}" text-anchor="end" font-size="11" font-family="var(--font-sans, sans-serif)" fill="${ink}">antenna end</text>
</svg>`;
}

export default defineBank('feedlines', 'A6', [
	// ── the feeder's job ─────────────────────────────────────────────────
	{
		id: 'fl-why-not-one-wire',
		type: 'mc',
		difficulty: 1,
		block: 'feeders',
		prompt: 'Why can’t a single bare wire be used as the feeder between a transmitter and its antenna?',
		choices: [
			'It would radiate all along its length, like an antenna',
			'A single wire cannot carry an alternating current',
			'Its resistance would be far too high for RF currents',
			'It would short-circuit the transmitter’s output'
		],
		correct: 0,
		explain:
			'An RF current in a lone wire radiates: that is exactly what an antenna is. The power would leak out all along the way. A wire carries AC perfectly well, and its resistance is low; the problem is radiation, not loss or a short circuit.'
	},
	{
		id: 'fl-cancel-principle',
		type: 'mc',
		difficulty: 1,
		block: 'feeders',
		prompt: 'Why does a well-installed twin feeder radiate almost nothing?',
		choices: [
			'Equal and opposite currents in its two wires make fields that cancel',
			'Its plastic spacers soak up the radio waves before they can escape',
			'Currents flowing the same way in both wires keep it inside',
			'Its wires are too thin to radiate any useful amount of power'
		],
		correct: 0,
		explain:
			'Equal and opposite currents make fields that are in antiphase, so far away they cancel. Plastic does not absorb the signal, and thin wires radiate just fine. Currents flowing the same way (common mode) are the opposite of what you want: their fields add up and the feeder radiates.'
	},
	{
		id: 'fl-line-families',
		type: 'match',
		difficulty: 1,
		block: 'feeders',
		prompt: 'Match each kind of line to its description.',
		pairs: [
			['Twin line (ladder or window line)', 'Two parallel wires held a fixed distance apart'],
			['Coax', 'A centre conductor inside a tubular shield'],
			['Waveguide', 'A hollow metal pipe, used for microwaves'],
			['A single bare wire', 'Radiates along its length: no good as a feeder']
		],
		explain:
			'Twin line keeps two wires at a constant spacing; coax hides the centre conductor inside a shield; a waveguide is a hollow pipe the wave bounces along. A lone wire is an antenna, not a feeder.'
	},

	// ── characteristic impedance ─────────────────────────────────────────
	{
		id: 'fl-z0-length',
		type: 'mc',
		difficulty: 1,
		block: 'impedance',
		prompt: 'A 10 m piece of 50 Ω coax is replaced by a 20 m piece of the same coax. What is the characteristic impedance of the longer piece?',
		choices: ['50 Ω', '100 Ω', '25 Ω', 'A little over 50 Ω, because of the extra copper'],
		correct: 0,
		explain:
			'Characteristic impedance depends on the cross-section (conductor sizes, spacing, dielectric), not on the length. Any length of 50 Ω coax is 50 Ω. The extra copper does add loss, but loss is a separate property.'
	},
	{
		id: 'fl-z0-depends',
		type: 'gen',
		difficulty: 2,
		block: 'impedance',
		generate: (r) => {
			const right = r.pick([
				'The sizes of the centre conductor and the shield',
				'The dielectric material between the conductors',
				'The ratio of the shield size to the centre size'
			]);
			const { choices, correct } = choicesFrom(r, right, [
				'How long the cable is, from one end to the other',
				'How much power the transmitter feeds into it',
				'The SWR of the antenna that is connected at its far end',
				'The thickness of the tough plastic jacket on the outside',
				'The impedance of the antenna at its far end'
			]);
			return {
				type: 'mc',
				prompt: 'Which of these helps to set the characteristic impedance of a coaxial cable?',
				choices,
				correct,
				explain:
					'Z₀ is fixed when the cable is made: by the sizes of the centre conductor and the shield (really, their ratio) and by the dielectric between them. Length, power, SWR and whatever is connected at the end make no difference to it. The jacket sits outside the shield, so it has no say either.'
			};
		}
	},
	{
		id: 'fl-z0-twin-spacing',
		type: 'mc',
		difficulty: 2,
		block: 'impedance',
		prompt: 'The two wires of a twin line are moved further apart, using the same wires and the same insulation. What happens to its characteristic impedance?',
		choices: ['It rises', 'It falls', 'It stays the same: only the wire thickness counts', 'It depends on how long the line is'],
		correct: 0,
		explain:
			'Wider spacing gives a higher Z₀ (that is why 450 Ω line is wider than 300 Ω line). Thicker wires lower it, and the length never changes it.'
	},

	// ── line loss ────────────────────────────────────────────────────────
	{
		id: 'fl-loss-calc',
		type: 'gen',
		difficulty: 2,
		block: 'loss',
		generate: (r) => {
			const per = r.pick([2, 2.5, 3, 4, 5, 6, 7, 8, 10, 12]);
			const len = r.pick([10, 20, 25, 30, 40, 50, 60, 75, 80]);
			const ans = sig((per * len) / 100, 3);
			return {
				type: 'numeric',
				prompt: `A feeder loses ${per} dB per 100 m at the frequency you use. What is the loss of a ${len} m piece? Answer in dB.`,
				answer: ans,
				unit: 'dB',
				distractors: [per, sig((per * len) / 10, 3), sig((per * 100) / len, 3), sig(ans * 2, 3)],
				explain: `Loss in dB grows in proportion to the length: ${per} dB × ${len} ÷ 100 = ${num(ans)} dB. Using ${per} dB as it stands forgets that the piece is not 100 m long.`
			};
		}
	},
	{
		id: 'fl-loss-power',
		type: 'gen',
		difficulty: 2,
		block: 'loss',
		generate: (r) => {
			const P = r.pick([10, 20, 40, 50, 100, 200, 400]);
			const [db, frac, words] = r.pick<[number, number, string]>([
				[3, 1 / 2, '3 dB halves the power'],
				[6, 1 / 4, '6 dB is two halvings: a quarter'],
				[9, 1 / 8, '9 dB is three halvings: an eighth'],
				[10, 1 / 10, '10 dB leaves a tenth'],
				[13, 1 / 20, '13 dB is 10 dB (a tenth) and 3 dB (a half): a twentieth'],
				[20, 1 / 100, '20 dB is 10 dB twice: a hundredth']
			]);
			const ans = sig(P * frac, 3);
			return {
				type: 'numeric',
				prompt: `${P} W goes into a feeder with a total loss of ${db} dB. About how much power comes out at the antenna end? Answer in W.`,
				answer: ans,
				unit: 'W',
				tolerance: 0.03,
				distractors: [P - db, sig(P / db, 3), sig(ans * 2, 3), sig(ans / 2, 3)].filter((x) => x > 0),
				explain: `${words}. ${P} W × ${frac === 1 / 2 ? '½' : `1/${Math.round(1 / frac)}`} = ${num(ans)} W. dB are not watts: you can’t subtract ${db} from ${P}.`
			};
		}
	},
	{
		id: 'fl-loss-chain',
		type: 'gen',
		difficulty: 3,
		block: 'loss',
		generate: (r) => {
			const [per, len] = r.pick<[number, number]>([
				[6, 50],
				[3, 100],
				[4, 75],
				[10, 30],
				[5, 60],
				[12, 50],
				[8, 75],
				[20, 50]
			]);
			const P = r.pick([50, 100, 400]);
			const db = (per * len) / 100;
			const frac = db === 3 ? 0.5 : db === 6 ? 0.25 : 0.1;
			const ans = sig(P * frac, 3);
			return {
				type: 'numeric',
				prompt: `${P} W is fed into ${len} m of cable that loses ${per} dB per 100 m. About how much power reaches the far end? Answer in W.`,
				answer: ans,
				unit: 'W',
				tolerance: 0.03,
				distractors: [P - db, sig(P * frac * 2, 3), sig(P * 0.707 ** (db / 3), 3), sig(P * frac * 0.5, 3)],
				explain: `First the loss: ${per} dB × ${len} ÷ 100 = ${num(db)} dB. ${db === 3 ? '3 dB halves the power' : db === 6 ? '6 dB is two halvings, a quarter' : '10 dB leaves a tenth'}, so ${P} W × ${frac === 0.5 ? '½' : frac === 0.25 ? '¼' : '1/10'} = ${num(ans)} W reaches the far end. The rest becomes heat in the cable.`
			};
		}
	},
	{
		id: 'fl-loss-frequency',
		type: 'mc',
		difficulty: 1,
		block: 'loss',
		prompt: 'How does the loss of a given coax cable change as the frequency goes up?',
		choices: ['It increases', 'It decreases', 'It stays the same at every frequency', 'It depends only on the SWR'],
		correct: 0,
		explain:
			'Both the conductor loss and the dielectric loss grow with frequency, so the same cable loses more on 2 m than on 80 m. That is why VHF and UHF stations need good, low-loss cable.'
	},
	{
		id: 'fl-loss-causes',
		type: 'mc',
		difficulty: 2,
		block: 'loss',
		prompt: 'Which two effects turn some of your power into heat inside a feeder?',
		choices: [
			'Resistance in the conductors, and heating of the dielectric',
			'Its characteristic impedance, and the velocity factor of the line',
			'Current leaking out through the jacket into the damp ground',
			'The feeder radiating some of its power away, like an antenna'
		],
		correct: 0,
		explain:
			'Current through the conductors’ resistance makes heat, and the dielectric warms a little as the RF passes (more at UHF and above). Z₀ and velocity factor are properties, not heaters. The jacket is a good insulator, so no current leaks out through it. A radiating feeder wastes power too, but as radio waves, not heat.'
	},
	{
		id: 'fl-loss-order',
		type: 'order',
		difficulty: 2,
		block: 'loss',
		prompt: 'Put these 100 m feeders in order of loss, lowest loss first.',
		items: ['Window line at 28 MHz', 'RG-213 coax at 28 MHz', 'RG-58 coax at 28 MHz', 'RG-58 coax at 145 MHz'],
		explain:
			'Twin line is far better than coax (well under 1 dB per 100 m). Thick RG-213 beats thin RG-58 at the same frequency (about 3.5 dB against 7 dB at 28 MHz). And the same RG-58 loses much more at 145 MHz than at 28 MHz, because loss rises with frequency.'
	},

	// ── velocity factor ──────────────────────────────────────────────────
	{
		id: 'fl-vf-meaning',
		type: 'mc',
		difficulty: 1,
		block: 'velocity',
		prompt: 'A coax has a velocity factor of 0.66. What does that mean?',
		choices: [
			'Waves travel along it at 66 % of the speed of light',
			'66 % of the power fed in reaches the far end',
			'A piece must be cut 66 % longer than the free-space length',
			'Its characteristic impedance is 66 % of 50 Ω'
		],
		correct: 0,
		explain:
			'The velocity factor K is the wave’s speed in the line as a fraction of the speed of light. It says nothing about loss or impedance, and because the wave is slower, a piece of cable is shorter, not longer, than the free-space length.'
	},
	{
		id: 'fl-vf-cut',
		type: 'gen',
		difficulty: 2,
		block: 'velocity',
		generate: (r) => {
			const f = r.pick([3.6, 7.1, 10.12, 14.2, 18.1, 21.2, 28.5, 50.2, 70.2, 145, 435]);
			const [K, cable] = r.pick<[number, string]>([
				[0.66, 'solid-polyethylene coax'],
				[0.82, 'foam-dielectric coax'],
				[0.9, 'window line']
			]);
			const [frac, name, other, otherName] = r.pick<[number, string, number, string]>([
				[0.5, 'half-wave', 0.25, 'a quarter-wave'],
				[0.25, 'quarter-wave', 0.5, 'a half-wave']
			]);
			const free = (300 / f) * frac;
			const cutM = free * K;
			const cm = cutM < 1;
			const k = cm ? 100 : 1;
			const unit = cm ? 'cm' : 'm';
			const ans = sig(cutM * k, 3);
			return {
				type: 'numeric',
				prompt: `You need an electrical ${name} of ${cable} (velocity factor ${K}) for ${f} MHz. How long a piece do you cut? Answer in ${unit}.`,
				answer: ans,
				unit,
				distractors: [sig(free * k, 3), sig((free / K) * k, 3), sig((300 / f) * other * K * k, 3), sig((300 / f) * K * k, 3)],
				explain: `λ = 300 ÷ ${f} = ${num(300 / f)} m. A ${name} in free space is ${num(free)} m. The wave is slower in the cable, so multiply by K: ${num(free)} × ${K} = ${num(cutM)} m${cm ? ` = ${num(ans)} cm` : ''}. Dividing by K, or forgetting it, gives a piece that is too long; using ${otherName} gives the wrong fraction.`
			};
		}
	},
	{
		id: 'fl-vf-highest',
		type: 'mc',
		difficulty: 1,
		block: 'velocity',
		prompt: 'Which of these feeders has the highest velocity factor?',
		choices: [
			'Open-wire ladder line, with mostly air between the wires',
			'RG-58 coax with a solid polyethylene dielectric',
			'RG-213 coax with a solid polyethylene dielectric',
			'None: waves always travel at the speed of light in every feeder'
		],
		correct: 0,
		explain:
			'The more solid insulation the wave has to pass through, the slower it goes. Open-wire line is mostly air (K about 0.85 to 0.95); solid-polyethylene coax such as RG-58 and RG-213 is about 0.66.'
	},
	{
		id: 'fl-vf-from-length',
		type: 'gen',
		difficulty: 3,
		block: 'velocity',
		generate: (r) => {
			const f = r.pick([7.1, 10.1, 14.2, 21.2, 28.5, 50.2]);
			const K = r.pick([0.66, 0.8, 0.85, 0.9, 0.95]);
			const half = 150 / f;
			const len = Math.round(half * K * 100) / 100;
			const ans = sig(len / half, 2);
			// wrong ways round: dividing the other way, 1 − K, and K ÷ 2 (measuring against a full wave instead of a half).
			// For K = 0.66 the last two (0.34 and 0.33) are too close, so use 2K there (measuring against a quarter-wave).
			const wrong = [sig(half / len, 2), sig(1 - ans, 2), sig(ans / 2, 2)];
			if (Math.abs(wrong[1] / wrong[2] - 1) < 0.1) wrong[2] = sig(ans * 2, 2);
			return {
				type: 'numeric',
				prompt: `An electrical half-wave of a certain cable for ${f} MHz turns out to be ${len.toFixed(2)} m long. What is the cable’s velocity factor? Answer in decimal form.`,
				answer: ans,
				unit: '',
				tolerance: 0.03,
				distractors: wrong,
				explain: `In free space a half-wave at ${f} MHz is 300 ÷ ${f} ÷ 2 = ${num(half)} m. The cable piece is ${len.toFixed(2)} m, so K = ${len.toFixed(2)} ÷ ${num(half)} ≈ ${ans}. K is always less than 1: if you get more than 1, you divided the wrong way round.`
			};
		}
	},

	// ── twin line ────────────────────────────────────────────────────────
	{
		id: 'fl-twin-install',
		type: 'mc',
		difficulty: 2,
		block: 'twin-line',
		prompt: 'Which of these will upset a ladder-line feeder?',
		choices: [
			'Running it flat along a metal gutter',
			'Holding it away from the wall on stand-off insulators',
			'Leading it away from the antenna at right angles',
			'Making gentle, wide bends'
		],
		correct: 0,
		explain:
			'Twin line only works while its two currents stay equal and opposite. Metal close to one wire upsets that balance, so the line starts to radiate. Stand-offs, a right-angle path and gentle bends are exactly what you should do.'
	},
	{
		id: 'fl-twin-z0',
		type: 'gen',
		difficulty: 1,
		block: 'twin-line',
		generate: (r) => {
			const right = r.pick(['300 Ω', '450 Ω', '600 Ω']);
			const { choices, correct } = choicesFrom(r, right, ['50 Ω', '25 Ω', '2000 Ω', '5000 Ω']);
			return {
				type: 'mc',
				prompt: 'Which of these is a typical characteristic impedance for twin (ladder or window) line?',
				choices,
				correct,
				explain:
					'Twin lines usually come in 300, 450 or 600 Ω (and a 75 Ω version exists too). 50 Ω is the usual coax value, and 25 Ω would need the wires almost touching. Thousands of ohms would need the wires impossibly far apart: Z₀ only creeps up slowly as the spacing grows.'
			};
		}
	},
	{
		id: 'fl-twin-vs-coax',
		type: 'mc',
		difficulty: 2,
		block: 'twin-line',
		prompt: 'Compared with coax, open-wire (ladder) line usually has:',
		choices: [
			'Much lower loss, but it must be kept clear of metal',
			'Higher loss, but it can be buried straight in the ground',
			'About the same loss, and a lower characteristic impedance',
			'Higher loss, and it doesn’t mind rain or nearby metal'
		],
		correct: 0,
		explain:
			'Twin line loses very little (often under 1 dB per 100 m at HF) but it is fussy: keep it away from metal, the ground and other feeders, so it can’t be buried. Its Z₀ is higher than coax (300 to 600 Ω), not lower. Coax is the opposite: more loss, but it doesn’t care what it is near.'
	},
	{
		id: 'fl-twin-balance',
		type: 'mc',
		difficulty: 3,
		block: 'twin-line',
		prompt: 'A wire antenna is fed with ladder line that runs right beside a wire fence for several metres. What is the likely result?',
		choices: [
			'The currents become unequal, so the feeder radiates',
			'Nothing: twin line always balances its own currents',
			'The fence doubles the line’s characteristic impedance',
			'The fence shields the line, so it radiates even less'
		],
		correct: 0,
		explain:
			'Nearby metal couples more strongly to one wire than the other, so the currents are no longer equal and opposite. The difference is common-mode current, and the feeder radiates. The old idea that twin line balances itself is wrong, and a fence beside one wire is no shield. It upsets the balance rather than doubling Z₀.'
	},

	// ── coax ─────────────────────────────────────────────────────────────
	{
		id: 'fl-coax-parts',
		type: 'match',
		difficulty: 1,
		block: 'coax',
		prompt: 'Match each part of a coax cable to its job.',
		pairs: [
			['Centre conductor', 'Carries the signal current along the middle'],
			['Dielectric', 'Insulation that holds the centre exactly in the middle'],
			['Braid (shield)', 'Carries the return current and screens the inside'],
			['Jacket', 'Tough plastic cover that keeps water out']
		],
		explain:
			'From the inside out: centre conductor, dielectric, braid, jacket. The jacket matters more than it looks: water that gets into the braid ruins the cable for good.'
	},
	{
		id: 'fl-connector',
		type: 'mc',
		difficulty: 1,
		block: 'coax',
		prompt: 'A short HF coax lead connects a transceiver to a linear amplifier. Which connectors does it normally have?',
		choices: ['A PL-259 plug at each end', 'An SO-239 socket at each end', 'A PL-259 plug at one end and an SO-239 socket at the other', 'None: the coax is soldered straight to the sockets'],
		correct: 0,
		explain:
			'Equipment has SO-239 sockets, and cables have PL-259 plugs on both ends. (Memory hook: PL = plug, SO = socket.)'
	},
	{
		id: 'fl-three-conductors',
		type: 'mc',
		difficulty: 2,
		block: 'coax',
		prompt: 'At HF, where does common-mode current flow on a coax cable?',
		choices: [
			'On the outside surface of the braid',
			'On the inside surface of the braid',
			'Deep inside the centre conductor',
			'Through the dielectric, between the conductors'
		],
		correct: 0,
		explain:
			'At RF, current keeps to the surfaces of conductors (skin effect). The signal uses the centre conductor and the inside surface of the braid. The outside surface of the braid is a separate third conductor, and that is where unwanted common-mode current flows.'
	},
	{
		id: 'fl-rg58-vs-213',
		type: 'mc',
		difficulty: 2,
		block: 'coax',
		prompt: 'You need a 40 m coax run to an HF antenna. Why choose RG-213 rather than RG-58?',
		choices: [
			'It is thicker, so it loses less over a long run',
			'RG-58 is a 75 Ω cable, while RG-213 is a 50 Ω cable',
			'RG-213 has a much higher velocity factor than RG-58',
			'Thin RG-58 cannot be used at all above about 10 MHz'
		],
		correct: 0,
		explain:
			'Both are 50 Ω with a velocity factor of about 0.66. The difference is size: RG-213 (about 10 mm) has fatter conductors and loses roughly half as much as thin RG-58 (about 5 mm), and it handles more power.'
	},
	{
		id: 'fl-waveguide-safety',
		type: 'mc',
		difficulty: 1,
		block: 'coax',
		section: 'A1',
		prompt: 'Why must you never look into the open end of a waveguide that may be in use?',
		choices: [
			'It may carry concentrated microwave power that can harm your eyes',
			'Your head in front of it detunes it and can damage the transmitter',
			'Light getting into the open end interferes with the microwave signal',
			'The polished metal inside reflects sunlight that can dazzle you'
		],
		correct: 0,
		explain:
			'All the power is squeezed into the small opening, and microwaves heat whatever they hit. Eyes are especially easy to damage, because the lens has little blood flow to carry the heat away. The risk is to you, not to the transmitter, and light has nothing to do with it. Always make sure it is switched off before looking in.'
	},

	// ── standing waves ───────────────────────────────────────────────────
	{
		id: 'fl-matched-def',
		type: 'mc',
		difficulty: 1,
		block: 'standing-waves',
		prompt: 'A feeder is said to be matched when the load at its end is:',
		choices: [
			'Purely resistive, and equal to the feeder’s characteristic impedance',
			'Any impedance at all, as long as the feeder is short',
			'Exactly twice the feeder’s characteristic impedance',
			'Purely reactive, and equal in size to the feeder’s characteristic impedance'
		],
		correct: 0,
		explain:
			'Matched means the load takes everything the feeder delivers: no reactance, and a resistance equal to Z₀. Then nothing is reflected and the voltage is the same all along the line.'
	},
	{
		id: 'fl-net-power',
		type: 'gen',
		difficulty: 2,
		block: 'standing-waves',
		generate: (r) => {
			const [F, R] = r.pick<[number, number]>([
				[55, 5],
				[110, 10],
				[27, 2],
				[420, 20],
				[12, 2],
				[150, 50],
				[88, 8]
			]);
			return {
				type: 'numeric',
				prompt: `A power meter at the transmitter shows ${F} W forward and ${R} W reflected. Ignoring feeder loss, how much power is the antenna getting? Answer in W.`,
				answer: F - R,
				unit: 'W',
				distractors: [F + R, F, R],
				explain: `Net power = forward − reflected = ${F} − ${R} = ${F - R} W. That is what the antenna really gets. Adding them, or reading only the forward figure, counts the bouncing power twice.`
			};
		}
	},
	{
		id: 'fl-forward-reads',
		type: 'gen',
		difficulty: 3,
		block: 'standing-waves',
		generate: (r) => {
			const P = r.pick([10, 25, 50, 100, 400]);
			const R = sig(P * r.pick([0.05, 0.1, 0.2]), 3);
			return {
				type: 'numeric',
				prompt: `A transmitter makes ${P} W. Because of a mismatch, ${num(R)} W comes back from the antenna, and the transmitter end sends all of it back up the line. What does the meter show as forward power? Answer in W.`,
				answer: sig(P + R, 3),
				unit: 'W',
				distractors: [sig(P - R, 3), P, R],
				explain: `The reflected power is sent up the line again on top of what the transmitter makes, so forward = ${P} + ${num(R)} = ${num(P + R)} W. The net power is still forward − reflected = ${P} W.`
			};
		}
	},
	{
		id: 'fl-reflected-lost',
		type: 'mc',
		difficulty: 2,
		block: 'standing-waves',
		prompt: 'What happens to the power reflected by a mismatched antenna?',
		choices: [
			'It is sent up again, and the antenna takes it on later trips',
			'It travels back and is all lost as heat in the transmitter',
			'It is radiated by the feeder on its way back, not by the antenna',
			'It cancels part of the forward wave, so less power is radiated'
		],
		correct: 0,
		explain:
			'Reflected power is not simply lost: it travels back down the feeder, is sent up again, and on every arrival the antenna takes another share. The real costs are the extra feeder loss on the way, and a transmitter that may not like the mismatch. Inside a well-behaved feeder the reflected wave doesn’t radiate, and it adds to the forward wave in some places and subtracts in others (the standing wave) rather than cancelling it.'
	},
	{
		id: 'fl-sw-spacing',
		type: 'mc',
		difficulty: 2,
		block: 'standing-waves',
		prompt: 'On a mismatched feeder, how far apart are two neighbouring voltage peaks of the standing wave? (Distances are electrical wavelengths in the line.)',
		choices: ['¼ wavelength', '½ wavelength', '1 wavelength', '2 wavelengths'],
		correct: 1,
		keepOrder: true,
		explain:
			'The pattern repeats every half wavelength. A quarter wavelength is the distance from a peak to the nearest dip, which is where the current has its peak.'
	},
	{
		id: 'fl-input-impedance',
		type: 'gen',
		difficulty: 2,
		block: 'standing-waves',
		generate: (r) => {
			const [z0, cable, loads] = r.pick<[number, string, number[]]>([
				[50, 'coax', [25, 100, 150, 200]],
				[75, 'coax', [25, 150, 300]],
				[450, 'window line', [50, 150, 900]]
			]);
			const load = r.pick(loads);
			return {
				type: 'mc',
				prompt: `A ${z0} Ω ${cable} ends in a purely resistive ${load} Ω load. What impedance does the transmitter see at the other end of the ${cable}?`,
				choices: [
					`It depends on how long the ${cable} is, in wavelengths`,
					`${z0} Ω, because that is the line’s own impedance`,
					`${load} Ω, because the line just passes the load through`,
					`${z0 + load} Ω, the line and the load added together`
				],
				correct: 0,
				explain: `With a mismatched load the forward and reflected waves add up differently at every point along the line, so the impedance at the transmitter end changes with the line’s length in wavelengths: in general it is neither Z₀ (${z0} Ω) nor the load (${load} Ω). Only a matched load makes the line look like Z₀ at any length, and impedances on a line never simply add up. That is why a tuner in the shack needs new settings if you change the length of the coax.`
			};
		}
	},

	// ── SWR ──────────────────────────────────────────────────────────────
	{
		id: 'fl-swr-def',
		type: 'mc',
		difficulty: 1,
		block: 'swr',
		prompt: 'What does the SWR on a feeder tell you?',
		choices: [
			'The highest voltage along the line divided by the lowest',
			'The forward power divided by the reflected power',
			'The characteristic impedance divided by the length',
			'The transmitter’s power divided by the power at the antenna'
		],
		correct: 0,
		explain:
			'SWR (or VSWR) is Vmax ÷ Vmin of the standing wave. A perfect match has no standing wave, so the ratio is 1:1. It is not a power ratio and not an efficiency.'
	},
	{
		id: 'fl-swr-resistive',
		type: 'gen',
		difficulty: 2,
		block: 'swr',
		generate: (r) => {
			const combos: [number, number][] = [];
			for (const z0 of [50, 75, 300, 450])
				for (const k of [1.5, 2, 3, 4])
					for (const R of [z0 * k, z0 / k]) if (Number.isInteger(R) && R >= 10) combos.push([z0, R]);
			const [z0, R] = r.pick(combos);
			const s = R >= z0 ? R / z0 : z0 / R;
			const { choices, correct } = ratioChoices(s, [1 / s, s * s, s + 1, 1]);
			return {
				type: 'mc',
				prompt: `A ${z0} Ω feeder ends in a purely resistive load of ${R} Ω. What is the SWR on the feeder?`,
				choices,
				correct,
				keepOrder: true,
				explain: `For a purely resistive load, SWR = the bigger of R and Z₀ divided by the smaller: ${Math.max(R, z0)} ÷ ${Math.min(R, z0)} = ${num(s)}, so ${ratioText(s)}. SWR is never below 1, so “${ratioText(1 / s)}” can’t be right, and it is a straight ratio, not a squared one.`
			};
		}
	},
	{
		id: 'fl-swr-vmax',
		type: 'gen',
		difficulty: 2,
		block: 'swr',
		generate: (r) => {
			const [vmax, vmin] = r.pick<[number, number]>([
				[60, 30],
				[90, 30],
				[75, 50],
				[100, 25],
				[120, 40],
				[45, 30],
				[80, 40],
				[150, 50]
			]);
			const s = vmax / vmin;
			const { choices, correct } = ratioChoices(s, [s - 1, s + 1, s * s, 1 / s]);
			return {
				type: 'mc',
				prompt: 'The graph shows the voltage measured along a feeder. What is the SWR?',
				choices,
				correct,
				keepOrder: true,
				figure: standingFig(vmax, vmin),
				explain: `SWR = highest ÷ lowest voltage = ${vmax} ÷ ${vmin} = ${num(s)}, written ${ratioText(s)}. Subtracting (${vmax} − ${vmin}) or squaring the ratio are the usual slips.`
			};
		}
	},
	{
		id: 'fl-swr-reflected-pct',
		type: 'gen',
		difficulty: 3,
		block: 'swr',
		generate: (r) => {
			const s = r.pick([1.5, 2, 3, 5, 9]);
			const g = (s - 1) / (s + 1);
			const ans = sig(g * g * 100, 3);
			return {
				type: 'numeric',
				prompt: `An antenna gives an SWR of ${s}:1 on its feeder. What percentage of the forward power does it reflect? Answer in %.`,
				answer: ans,
				unit: '%',
				tolerance: 0.03,
				distractors: [sig(g * 100, 3), sig((1 - g * g) * 100, 3), sig(100 / s, 3)],
				explain: `Reflected share = ((SWR − 1) ÷ (SWR + 1))² = (${num(s - 1)} ÷ ${num(s + 1)})² = ${num(g, 3)}² = ${num(g * g, 3)}, which is ${num(ans)} %. Forgetting to square gives ${num(g * 100)} %; ${num((1 - g * g) * 100)} % is the share the antenna takes.`
			};
		}
	},
	{
		id: 'fl-swr-loss-cable',
		type: 'mc',
		difficulty: 2,
		block: 'swr',
		prompt: 'The antenna end of each feeder has the same SWR of 3. In which one does the mismatch add the most extra loss?',
		choices: ['60 m of thin, lossy coax', '10 m of ladder line', '60 m of ladder line', 'They all lose the same, because the SWR is the same'],
		correct: 0,
		explain:
			'Standing waves make an already lossy feeder lose more. The extra loss depends on the feeder’s own loss: a long run of thin coax suffers most, while low-loss ladder line hardly notices.'
	},
	{
		id: 'fl-lossy-flatters',
		type: 'mc',
		difficulty: 3,
		block: 'swr',
		prompt: 'At the transmitter end of 60 m of thin, lossy coax, the meter shows an SWR of 1.3. What is the SWR at the antenna end most likely to be?',
		choices: ['Higher than 1.3', 'Exactly 1.3: the SWR is the same everywhere on the line', 'Lower than 1.3', 'Always exactly 1:1'],
		correct: 0,
		explain:
			'The reflected wave loses power on its way back down a lossy feeder, so the meter at the transmitter sees less of it than there really is. The SWR at the antenna is higher. A long, lossy feeder can hide a poor antenna.'
	},
	{
		id: 'fl-multiband-feeder',
		type: 'mc',
		difficulty: 2,
		block: 'swr',
		prompt: 'A wire antenna used on several bands has an SWR between 5 and 10 on most of them. You will match it with a tuner. Which feeder wastes the least power?',
		choices: [
			'Ladder line, because its tiny loss hardly grows with SWR',
			'Thin RG-58 coax, because it is the most flexible feeder',
			'75 Ω TV coax, because 75 Ω is closer to the antenna',
			'Any of them: with a tuner, the SWR on the feeder costs nothing'
		],
		correct: 0,
		explain:
			'The extra loss from a mismatch depends on the feeder’s own loss. Ladder or window line loses so little that even an SWR of 6 to 10 costs only a fraction of a dB, so a multiband wire is often fed with ladder line and a (balanced) tuner. Thin coax would turn much of the power into heat, a slightly different coax impedance doesn’t fix an SWR of 5 to 10, and a tuner in the shack doesn’t remove the SWR on the feeder.'
	},

	// ── the ATU ──────────────────────────────────────────────────────────
	{
		id: 'fl-atu-location',
		type: 'mc',
		difficulty: 2,
		block: 'atu',
		prompt: 'A badly matched multiband antenna is fed with a long coax. Where should the ATU go to keep the feeder loss as low as possible?',
		choices: ['At the antenna’s feed point', 'Next to the transmitter', 'Halfway along the coax', 'It makes no difference where it goes'],
		correct: 0,
		explain:
			'At the feed point the ATU makes the antenna look like 50 Ω to the coax, so the whole run is matched: no standing waves and no extra loss. In the shack it only keeps the transmitter happy, and the coax still carries the mismatch.'
	},
	{
		id: 'fl-atu-fixes',
		type: 'mc',
		difficulty: 3,
		block: 'atu',
		prompt: 'An antenna gives an SWR of 5 on its coax. An ATU in the shack is tuned until the transmitter sees 1:1. What is the SWR on the coax between the ATU and the antenna now?',
		choices: ['Still about 5', '1:1, the same as the transmitter sees', 'About 10, twice as much', 'Zero, because the ATU soaks up the reflections'],
		correct: 0,
		explain:
			'The ATU only changes what the transmitter sees. The coax still ends in the same mismatched antenna, so its SWR (and the extra loss that comes with it) is unchanged. An SWR can never be zero either: 1:1 is the best possible.'
	},
	{
		id: 'fl-atu-parts',
		type: 'mc',
		difficulty: 1,
		block: 'atu',
		prompt: 'What is inside a typical ATU?',
		choices: [
			'Adjustable capacitors and an adjustable coil',
			'Resistors that soak up the reflected power as heat',
			'A transistor amplifier that boosts the weak signal',
			'A short length of coax wound on a ferrite ring'
		],
		correct: 0,
		explain:
			'An ATU is built from coils and capacitors (adjustable, or switched in and out by relays), which store energy instead of wasting it. Turning them changes how the antenna system looks to the transmitter. Resistors would just turn your power into heat, an ATU doesn’t amplify, and coax wound on a ferrite ring is a choke balun, not a tuner.'
	},
	{
		id: 'fl-atu-when',
		type: 'mc',
		difficulty: 1,
		block: 'atu',
		prompt: 'With which antenna is an ATU most useful?',
		choices: [
			'A wire antenna used on several bands',
			'A single-band antenna that is already matched to 50 Ω',
			'A 50 Ω resistor used in place of an antenna',
			'An antenna fed through a waveguide'
		],
		correct: 0,
		explain:
			'A multiband wire shows a different impedance on every band, and the ATU brings each one to 50 Ω. A single-band antenna that is already matched has nothing for it to fix.'
	},
	{
		id: 'fl-atu-tnet',
		type: 'mc',
		difficulty: 2,
		block: 'atu',
		prompt: 'Which of these describes the T-network used in many ATUs?',
		choices: [
			'Two series capacitors, with a coil to ground between them',
			'Two capacitors to ground, with a coil in series between them',
			'One coil in series, then a single capacitor to ground',
			'Two series coils, with a resistor to ground between them'
		],
		correct: 0,
		explain:
			'A T-network is shaped like the letter T: two capacitors along the signal path and a coil down to ground from the middle. A coil in series with a capacitor to ground at each end is the pi-network, and one coil plus one capacitor is the L-match. All of them are made only of coils and capacitors: a resistor would just waste power.'
	},

	// ── baluns and chokes ────────────────────────────────────────────────
	{
		id: 'fl-cm-cure',
		type: 'mc',
		difficulty: 2,
		block: 'baluns',
		prompt: 'A dipole is fed straight from coax, with nothing at the feed point. When you transmit, the microphone gives you small RF burns. What is the best first fix?',
		choices: [
			'Fit a 1:1 current (choke) balun at the feed point',
			'Fit a 4:1 voltage balun at the antenna’s feed point',
			'Use a longer coax, so the RF dies away on the way',
			'Fit an ATU in the shack to bring the SWR down to 1:1'
		],
		correct: 0,
		explain:
			'The burns come from common-mode current on the outside of the coax braid. A choke balun at the feed point stops it there. A voltage balun does not stop common-mode current, and a 4:1 ratio would also spoil the match. A longer coax just gives the current more wire to flow on, and an ATU in the shack only changes what the transmitter sees: the current on the braid is still there.'
	},
	{
		id: 'fl-current-vs-voltage',
		type: 'mc',
		difficulty: 2,
		block: 'baluns',
		prompt: 'What does a current balun do that a voltage balun does not?',
		choices: [
			'It forces equal and opposite currents, so it chokes common-mode current',
			'It forces equal and opposite voltages, so it chokes common-mode current',
			'It steps the impedance up by 4:1, which a voltage balun cannot do',
			'It cancels the antenna’s reactance, so no ATU is ever needed'
		],
		correct: 0,
		explain:
			'A current balun makes the two output currents equal and opposite, which is exactly what stops common-mode current (it is a choke). Equal and opposite voltages are what a voltage balun gives, and they don’t stop common-mode current. Either kind can be 1:1 or 4:1, so the ratio is not the difference, and neither is there to cancel an antenna’s reactance.'
	},
	{
		id: 'fl-balun-ratio',
		type: 'gen',
		difficulty: 3,
		block: 'baluns',
		generate: (r) => {
			if (r.chance(0.5)) {
				const n = r.pick([2, 3, 7]);
				const { choices, correct } = ratioChoices(n * n, [n, 2 * n, n ** 3, 1]);
				return {
					type: 'mc',
					prompt: `A transformer balun has ${n} times as many turns on one winding as on the other (a ${n}:1 turns ratio). What impedance ratio does it give?`,
					choices,
					correct,
					keepOrder: true,
					explain: `Impedance ratio = turns ratio squared: ${n}² = ${n * n}, so ${n * n}:1. Taking the turns ratio itself (${n}:1) is the classic slip.`
				};
			}
			const [ratio, low] = r.pick<[number, number]>([
				[4, 50],
				[4, 75],
				[9, 50],
				[49, 50]
			]);
			const ans = ratio * low;
			return {
				type: 'numeric',
				prompt: `A ${ratio}:1 ${ratio === 49 ? 'unun' : 'transformer balun'} is fed with ${low} Ω coax. Which antenna feed-point impedance does it match to the coax? Answer in Ω.`,
				answer: ans,
				unit: 'Ω',
				distractors: [sig(low * Math.sqrt(ratio), 3), sig(low / ratio, 3), low],
				explain: `A ${ratio}:1 transformer turns ${ratio} × ${low} = ${ans} Ω on the antenna side into ${low} Ω on the coax side. ${ratio === 49 ? 'This is the unun used to feed an end-fed half-wave wire, whose feed point is very high. ' : ''}Dividing goes the wrong way, and ${num(low * Math.sqrt(ratio))} Ω uses the turns ratio instead of the impedance ratio.`
			};
		}
	},
	{
		id: 'fl-ugly-balun',
		type: 'mc',
		difficulty: 1,
		block: 'baluns',
		prompt: 'What is an “ugly balun”?',
		choices: [
			'Several turns of the feeder coax, coiled up at the feed point',
			'A 4:1 voltage balun wound on a ferrite ring at the feed point',
			'A short piece of twin line between the coax and the antenna',
			'A row of ferrite beads slipped over the coax'
		],
		correct: 0,
		explain:
			'Coiling the coax turns the outside of the braid into a coil, and a coil opposes RF. So common-mode current is choked, while the signal inside the coax passes untouched. It is simple, but it works over only a narrow range of frequencies. Ferrite beads over the coax are a different choke (sometimes called a Maxwell balun), and a 4:1 voltage balun is a transformer.'
	},
	{
		id: 'fl-cm-symptom',
		type: 'mc',
		difficulty: 2,
		block: 'baluns',
		section: 'A2',
		prompt: 'Whenever you transmit, the computer mouse in your shack goes haywire. Which is the most likely cause?',
		choices: [
			'Common-mode current on the outside of the coax braid',
			'Reflected power from a high SWR leaking out of the transmitter',
			'The coax has a velocity factor that is too low for HF',
			'The coax is 75 Ω instead of the usual 50 Ω'
		],
		correct: 0,
		explain:
			'Common-mode current on the outside of the coax carries RF right into the shack, where it upsets computers and their leads. Reflected power stays inside the coax (it is part of the wanted signal’s journey), the velocity factor only sets the wave’s speed, and a 75 Ω cable only changes the SWR a little. None of them puts RF on the outside of the braid.'
	},
	{
		id: 'fl-rf-earth',
		type: 'mc',
		difficulty: 2,
		block: 'baluns',
		prompt: 'How does connecting the coax braid to a good RF earth compare with fitting a choke balun?',
		choices: [
			'It can help, but it is no replacement for a choke balun',
			'It is the same as the mains safety earth, so it always works',
			'It removes the need for a balun at the feed point completely',
			'It raises the SWR on the coax, so it should be avoided'
		],
		correct: 0,
		explain:
			'An RF earth can help drain common-mode current, but a good one is much harder to make than a mains safety earth: it needs a low impedance at radio frequencies. A choke balun at the feed point is usually the better cure, and the best one where no good RF earth is possible. The two can be used together. The earth is on the outside of the braid, so it doesn’t change the SWR.'
	},
	{
		id: 'fl-unun',
		type: 'mc',
		difficulty: 1,
		block: 'baluns',
		prompt: 'What is an unun?',
		choices: [
			'A transformer with unbalanced connections on both sides',
			'A balun that joins two balanced lines together',
			'A choke made of ferrite beads slipped over the coax',
			'A balun that has no core, just air inside its windings'
		],
		correct: 0,
		explain:
			'UN-UN: unbalanced to unbalanced. It changes the impedance between two unbalanced connections, for example 49:1 to bring the very high impedance at the end of a half-wave wire down towards 50 Ω. An ATU is usually still needed. “Un” means unbalanced, so it can’t be balanced on both sides, and the name says nothing about beads or a core.'
	}
]);
