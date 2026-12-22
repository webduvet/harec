import { defineBank, choicesFrom } from './define';
import { num, plain } from '../format';
import { diagramHtml, type DiagramKind } from '../../radio/receivers-diagrams';
import { beatNote, im3, imageOf, loFor, mixerOutputs, tidy } from '../../radio/receivers-maths';

const mhz3 = (x: number) => `${x.toFixed(3)} MHz`;
const khz = (x: number) => `${plain(x, 7)} kHz`;

type Missing = { kind: DiagramKind; slot: string; right: string; wrong: string[]; why: string };

/** "Name the missing block": which slot of which diagram, the right name, and wrong names that cannot fit that slot. */
const MISSING: Missing[] = [
	{ kind: 'superhet', slot: 'rf', right: 'RF amplifier', wrong: ['AF amplifier', 'Detector', 'IF amplifier'], why: 'The first stage after the antenna boosts the faint RF signal before the mixer. There is no IF yet (the mixer makes it) and no audio yet (the detector makes it).' },
	{ kind: 'superhet', slot: 'mixer', right: 'Mixer', wrong: ['Detector', 'Limiter', 'AF amplifier'], why: 'The box fed by both the RF amplifier and the local oscillator is the mixer: it makes the sum and difference, and the difference is the IF.' },
	{ kind: 'superhet', slot: 'filter', right: 'IF filter', wrong: ['Local oscillator', 'Detector', 'AF amplifier'], why: 'Straight after the mixer comes the IF filter: it keeps the IF (only as wide as the mode needs) and throws away the sum and every other by-product.' },
	{ kind: 'superhet', slot: 'ifamp', right: 'IF amplifier', wrong: ['AF amplifier', 'Local oscillator', 'Mixer'], why: 'Between the IF filter and the detector sits the IF amplifier, which provides most of the receiver’s gain at the fixed IF. The AF amplifier comes after the detector.' },
	{ kind: 'superhet', slot: 'det', right: 'Detector', wrong: ['RF amplifier', 'Local oscillator', 'IF filter'], why: 'The detector (demodulator) turns the IF signal back into audio, which the AF amplifier then makes loud enough for the speaker.' },
	{ kind: 'superhet', slot: 'af', right: 'AF amplifier', wrong: ['RF amplifier', 'IF amplifier', 'Mixer'], why: 'The last stage before the loudspeaker amplifies audio: the AF (audio frequency) amplifier. Its knob is the volume (AF gain).' },
	{ kind: 'superhet', slot: 'lo', right: 'Local oscillator', wrong: ['AF amplifier', 'Detector', 'IF filter'], why: 'The box feeding the mixer from the side has no input of its own: it is the local oscillator, the second input the mixer needs. Tuning the radio changes its frequency.' }
];

/** The same game on the AM, SSB/CW and FM receivers: the boxes that differ from mode to mode. */
const MODE_MISSING: Missing[] = [
	{ kind: 'am', slot: 'det', right: 'Diode (envelope) detector', wrong: ['Product detector', 'Limiter', 'Mixer'], why: 'An AM receiver’s detector is a diode with a capacitor and resistor: it follows the outline (envelope) of the signal, which is the audio. A product detector would need an oscillator feeding it from the side, and a limiter would flatten the very changes in strength that carry the sound.' },
	{ kind: 'ssb', slot: 'pd', right: 'Product detector', wrong: ['Limiter', 'FM discriminator', 'RF amplifier'], why: 'For SSB and CW the detector is a product detector: a mixer fed with the IF signal and a CIO or BFO. A limiter and a discriminator belong in an FM receiver.' },
	{ kind: 'ssb', slot: 'bfo', right: 'BFO / CIO (an oscillator)', wrong: ['AGC', 'Limiter', 'S-meter'], why: 'A product detector needs a second input from an oscillator: the BFO for CW (a little off the IF, to make a note) or the CIO for SSB (putting the carrier back).' },
	{ kind: 'fm', slot: 'lim', right: 'Limiter', wrong: ['Product detector', 'Local oscillator', 'Mixer'], why: 'In an FM receiver a limiter comes before the FM detector. It flattens every change in strength (noise, fading), because in FM only the frequency carries the sound.' },
	{ kind: 'fm', slot: 'fmd', right: 'FM detector (discriminator)', wrong: ['Product detector', 'Diode envelope detector', 'Mixer'], why: 'After the limiter comes the FM detector, a discriminator or a PLL detector, which turns frequency swings into audio. Diode and product detectors suit AM, CW and SSB.' }
];

const SDR_MISSING: Missing[] = [
	{ kind: 'direct', slot: 'adc', right: 'ADC', wrong: ['DAC', 'Product detector', 'Limiter'], why: 'Between the analogue band-pass filter and the DSP the signal must become numbers: an ADC (analogue-to-digital converter). A DAC does the opposite, after the DSP.' },
	{ kind: 'direct', slot: 'dsp', right: 'DSP', wrong: ['Product detector', 'Mixer', 'RF amplifier'], why: 'Once the ADC has turned the signal into numbers, the DSP does everything else: filtering, demodulating, noise reduction, the waterfall.' },
	{ kind: 'direct', slot: 'bpf', right: 'Band-pass filter', wrong: ['DAC', 'AF amplifier', 'Product detector'], why: 'The very first block is an analogue band-pass filter. It keeps strong out-of-band signals away from the ADC, which software could never undo.' },
	{ kind: 'direct', slot: 'dds', right: 'DDS or DAC', wrong: ['ADC', 'Limiter', 'Band-pass filter'], why: 'The DSP’s output is numbers. A DAC (or DDS) turns them back into an audio voltage for the AF amplifier, as in any music player.' },
	{ kind: 'hybrid', slot: 'adc', right: 'ADC', wrong: ['DAC', 'Detector', 'Limiter'], why: 'In a hybrid SDR the superhet delivers a low IF, and an ADC turns it into numbers for the DSP. No analogue detector is needed: the DSP demodulates.' },
	{ kind: 'hybrid', slot: 'mixer', right: 'Mixer', wrong: ['ADC', 'DSP', 'AF amplifier'], why: 'A hybrid SDR starts as an ordinary superhet: RF amplifier, then a mixer fed by the local oscillator, then the IF filter and amplifier. The digital part comes after.' }
];

export default defineBank('receivers', 'A5', [
	// ── what a receiver does ─────────────────────────────────────────────
	{
		id: 'rx-jobs-order',
		type: 'order',
		difficulty: 1,
		block: 'jobs',
		prompt: 'Put a receiver’s jobs in the order the signal meets them, from the antenna to the loudspeaker.',
		items: ['Amplify the faint signal from the antenna', 'Select the wanted station and reject the others', 'Demodulate: recover the voice or data', 'Amplify the audio for a loudspeaker'],
		explain:
			'Amplify (the antenna signal is tiny), select (pick one station out of the crowd), demodulate (get the message back off the carrier), then amplify again (detector audio is far too weak for a speaker).'
	},
	{
		id: 'rx-sens-def',
		type: 'mc',
		difficulty: 1,
		block: 'jobs',
		prompt: 'What does a receiver’s <b>sensitivity</b> describe?',
		choices: [
			'How well it receives very weak signals without adding much noise',
			'How well it separates stations that are very close in frequency',
			'How well it stays on one frequency as it warms up',
			'How well it copes with very strong signals without distorting'
		],
		correct: 0,
		explain:
			'Sensitivity is about weak signals. Separating close stations is selectivity, staying on frequency is stability, and coping with strong signals is dynamic range. Sensitivity and selectivity are the pair the exam loves to swap.'
	},
	{
		id: 'rx-why-af-amp',
		type: 'mc',
		difficulty: 1,
		block: 'jobs',
		prompt: 'Why does a receiver need an AF amplifier after the detector?',
		choices: [
			'The audio from the detector is far too weak to drive a loudspeaker',
			'To remove the carrier from the received signal',
			'To choose which station you hear',
			'To convert the signal to the intermediate frequency'
		],
		correct: 0,
		explain:
			'The detector’s audio is only millivolts, with almost no power. The AF amplifier raises it to drive a speaker or headphones. Removing the carrier is the detector’s job, choosing the station is the local oscillator’s and the IF filter’s, and converting to the IF is the mixer’s.'
	},
	{
		id: 'rx-tiny-power',
		type: 'gen',
		difficulty: 3,
		block: 'jobs',
		generate: (r) => {
			const v = r.pick([10, 20, 50, 100, 200]);
			const p = (v * v) / 50;
			return {
				type: 'numeric',
				prompt: `A station arrives at your receiver’s 50 Ω input at ${v} µV (rms). How much power does it deliver? Answer in pW.`,
				answer: p,
				unit: 'pW',
				distractors: [v * v, v * v * 50, v / 50, p * 1000],
				explain: `P = V² ÷ R. Handy shortcut: microvolts squared, divided by ohms, gives picowatts. ${v} × ${v} = ${plain(v * v)}, and ${plain(v * v)} ÷ 50 = ${num(p)} pW, which is ${plain(p / 1e12, 3)} W. Forgetting to square, or multiplying by 50 Ω instead of dividing, gives the tempting wrong answers.`
			};
		}
	},

	// ── mixing ───────────────────────────────────────────────────────────
	{
		id: 'rx-if-calc',
		type: 'gen',
		difficulty: 2,
		block: 'mixing',
		generate: (r) => {
			// MHz values with at most three significant figures, so exam mode's rounded choices still match the prompt
			const sig = r.pick([3.6, 7.1, 14.2, 18.1, 21.3, 24.9, 28.5]);
			const ifm = r.pick([9, 10.7]);
			// LO above when below would sit next to the IF itself (21.3 − 10.7 = 10.6 MHz), which practice tolerance would accept as the answer
			const above = sig < ifm + 1 || Math.abs(sig - 2 * ifm) < 1 ? true : r.chance(0.5);
			const lo = tidy(loFor(sig, ifm, above ? 'above' : 'below'), 3);
			const { diff, sum } = mixerOutputs(sig, lo);
			const out = tidy(diff, 3);
			return {
				type: 'numeric',
				prompt: `A receiver is tuned to a signal on ${sig} MHz. Its local oscillator runs at ${lo} MHz. Which intermediate frequency comes out of the mixer and through the IF filter? Answer in MHz.`,
				answer: out,
				unit: 'MHz',
				distractors: [tidy(sum, 3), lo, 2 * out],
				explain: `f IF = |f LO − f sig| = |${lo} − ${sig}| = ${out} MHz: take the bigger minus the smaller. The mixer also makes the sum, ${tidy(sum, 3)} MHz, but the IF filter throws that away. The LO’s own frequency is not the IF, and twice the IF is how far away the image is.`
			};
		}
	},
	{
		id: 'rx-mixer-outputs',
		type: 'gen',
		difficulty: 1,
		block: 'mixing',
		generate: (r) => {
			const [a, b] = r.pick([
				[5, 6],
				[10, 12],
				[3, 7],
				[9, 14],
				[21, 25],
				[6, 15]
			]);
			const { diff, sum } = mixerOutputs(a, b);
			const right = `${diff} MHz and ${sum} MHz`;
			return {
				type: 'mc',
				prompt: `A mixer is fed with ${a} MHz and ${b} MHz. Which two main new frequencies come out?`,
				...choicesFrom(r, right, [`${sum} MHz only`, `${2 * a} MHz and ${2 * b} MHz`, `${sum / 2} MHz only`, `${diff} MHz only`]),
				explain: `A mixer makes the difference (${b} − ${a} = ${diff} MHz) and the sum (${a} + ${b} = ${sum} MHz), plus weaker by-products. ${2 * a} and ${2 * b} MHz would be harmonics of each input, not the main mixer products. A receiver usually keeps the difference as its IF.`
			};
		}
	},
	{
		id: 'rx-lo-for-if',
		type: 'gen',
		difficulty: 2,
		block: 'mixing',
		generate: (r) => {
			const ifm = r.pick([0.455, 10.7]);
			const f = r.pick(ifm === 0.455 ? [3.65, 7.1, 14.2, 21.3, 28.5] : [14.2, 28.5, 144.3, 145.5, 433.5]);
			const above = f > 2 * ifm + 1 ? r.chance(0.5) : true;
			const side = above ? 'above' : 'below';
			const lo = loFor(f, ifm, side);
			const other = loFor(f, ifm, above ? 'below' : 'above');
			const pool = [other, imageOf(f, ifm, side), ifm, f].filter((x) => x > 0).map(mhz3);
			return {
				type: 'mc',
				prompt: `A receiver with a ${ifm === 0.455 ? '455 kHz' : '10.7 MHz'} IF must tune to ${f} MHz, with its local oscillator <b>${above ? 'above' : 'below'}</b> the signal. Which LO frequency does it need?`,
				...choicesFrom(r, mhz3(lo), pool),
				explain: `The LO sits one IF away from the signal: ${f} ${above ? '+' : '−'} ${ifm} = ${lo.toFixed(3)} MHz, and then |LO − signal| = ${ifm} MHz. ${other.toFixed(3)} MHz would also work, but that LO is ${above ? 'below' : 'above'} the signal. Two IFs away is the image, not the LO.`
			};
		}
	},
	{
		id: 'rx-tuning-what-moves',
		type: 'mc',
		difficulty: 1,
		block: 'mixing',
		prompt: 'When you turn the tuning knob of a superhet receiver, what actually changes?',
		choices: ['The frequency of the local oscillator', 'The intermediate frequency', 'The centre of the IF filter', 'The gain of the AF amplifier'],
		correct: 0,
		explain:
			'Tuning moves the local oscillator, so a different station lands on the IF. The IF and its filter never move: that is the whole point of a superhet. Each station is slid under the same fixed filter.'
	},

	// ── the superhet ─────────────────────────────────────────────────────
	{
		id: 'rx-superhet-order',
		type: 'order',
		difficulty: 1,
		block: 'superhet',
		prompt: 'Put the stages of a superhet receiver in signal order, from the antenna to the loudspeaker.',
		items: ['RF amplifier', 'Mixer', 'IF filter', 'IF amplifier', 'Detector', 'AF amplifier'],
		explain:
			'RF amplifier → mixer (fed by the local oscillator) → IF filter → IF amplifier → detector → AF amplifier. Before the mixer the signal is RF, between mixer and detector it is IF, and after the detector it is AF (audio).'
	},
	{
		id: 'rx-missing-block',
		type: 'gen',
		difficulty: 2,
		block: 'superhet',
		generate: (r) => {
			const c = r.pick(MISSING);
			return {
				type: 'mc',
				prompt: 'In this superhet receiver, which block is marked “?”',
				figure: diagramHtml(c.kind, { blank: c.slot }),
				...choicesFrom(r, c.right, c.wrong),
				explain: c.why
			};
		}
	},
	{
		id: 'rx-if-amp-fixed',
		type: 'mc',
		difficulty: 2,
		block: 'superhet',
		prompt: 'Why does a superhet get most of its gain and selectivity in its IF stages?',
		choices: [
			'The IF never changes, so the filter and amplifier can be built for that one frequency',
			'The IF is always higher than the frequency of the incoming signal',
			'The IF stages come after the detector, where audio is easy to amplify',
			'The IF amplifier is the stage that tunes the receiver to the station'
		],
		correct: 0,
		explain:
			'Every station is converted to the same fixed IF, so the IF filter and amplifier only ever work at one frequency and can be made sharp and high-gain. The IF is often lower than the signal, the IF stages come before the detector, and tuning is done by the local oscillator.'
	},
	{
		id: 'rx-stability',
		type: 'mc',
		difficulty: 1,
		block: 'superhet',
		prompt: 'An old valve receiver slowly drifts off the station as it warms up. Which quality of the receiver is poor?',
		choices: ['Stability', 'Selectivity', 'Sensitivity', 'Image rejection'],
		correct: 0,
		explain:
			'Stability is a receiver’s ability to stay where you tuned it. Heat changes the oscillator’s parts, so it drifts. Unlike transmitter drift, it only bothers you. Modern synthesised and SDR receivers hardly drift at all.'
	},

	// ── selectivity ──────────────────────────────────────────────────────
	{
		id: 'rx-selectivity-def',
		type: 'mc',
		difficulty: 1,
		block: 'selectivity',
		prompt: 'What is a receiver’s <b>selectivity</b>?',
		choices: [
			'Its ability to separate the wanted signal from others very close in frequency',
			'Its ability to receive very weak signals',
			'Its ability to stay tuned to one frequency',
			'Its ability to keep the output volume steady'
		],
		correct: 0,
		explain:
			'Selectivity means picking one station out of a crowd, mostly thanks to the IF filter. Weak signals are about sensitivity, staying on frequency is stability, and a steady volume is the AGC’s job.'
	},
	{
		id: 'rx-filter-width-match',
		type: 'match',
		difficulty: 2,
		block: 'selectivity',
		prompt: 'Match each kind of signal with a typical receiver filter width.',
		pairs: [
			['CW (Morse)', '100–500 Hz'],
			['SSB voice', '1.8–2.4 kHz'],
			['Several data signals decoded at once', '2.7–3 kHz'],
			['FM voice', 'about 12.5 kHz']
		],
		explain:
			'Each filter is matched to the signal’s own width. A CW signal is very narrow, SSB voice needs a couple of kilohertz, a computer decoding many data signals at once wants the whole 3 kHz audio slice, and FM voice is much wider.'
	},
	{
		id: 'rx-filter-too-wide',
		type: 'mc',
		difficulty: 2,
		block: 'selectivity',
		prompt: 'You’re copying a CW station with the 2.4 kHz SSB filter selected, and several other CW signals can be heard at the same time. What helps most?',
		choices: ['Switch to a narrower filter, a few hundred hertz wide', 'Turn up the RF gain', 'Turn up the squelch', 'Switch the AGC to fast'],
		correct: 0,
		explain:
			'The other CW signals are inside your 2.4 kHz passband. A filter only a few hundred hertz wide lets your station through and shuts the neighbours out: better selectivity. More RF gain amplifies everything alike, and the squelch only mutes when nothing is there.'
	},
	{
		id: 'rx-roofing-analogue',
		type: 'mc',
		difficulty: 2,
		block: 'selectivity',
		prompt: 'Even radios that do all their fine filtering in DSP keep crystal or ceramic filters near the front. Why?',
		choices: [
			'Strong signals outside the passband could overload the stages before the DSP can act',
			'A DSP filter cannot be made narrow enough for CW',
			'The crystal filter after the mixer is what stops the image frequency',
			'The crystal filter makes the receiver more sensitive to weak signals'
		],
		correct: 0,
		explain:
			'Digital filtering only works on what has already reached the converter in one piece. A strong signal just outside the band can swamp the amplifiers or the ADC first, and no software can undo that. So an analogue roofing filter keeps it out. DSP filters can be made very narrow, the image must be stopped before the mixer (not after it), and a filter improves selectivity, not sensitivity.'
	},

	// ── the image ────────────────────────────────────────────────────────
	{
		id: 'rx-image-calc',
		type: 'gen',
		difficulty: 3,
		block: 'image',
		generate: (r) => {
			const combo = r.pick([
				{ f: r.pick([3.65, 7.1, 14.2, 21.3]), ifm: 0.455 },
				{ f: r.pick([14.2, 21.3, 28.5]), ifm: 10.7 },
				{ f: r.pick([144.3, 145.5]), ifm: r.pick([10.7, 21.4]) },
				{ f: r.pick([432.2, 433.5]), ifm: 21.4 }
			]);
			const { f, ifm } = combo;
			const above = f > 2 * ifm + 1 ? r.chance(0.5) : true;
			const side = above ? 'above' : 'below';
			const flip = above ? 'below' : 'above';
			const image = imageOf(f, ifm, side);
			const lo = loFor(f, ifm, side);
			const pool = [lo, imageOf(f, ifm, flip), loFor(f, ifm, flip), ifm, lo + f].filter((x) => x > 0).map(mhz3);
			const ifName = ifm === 0.455 ? '455 kHz' : `${ifm} MHz`;
			return {
				type: 'mc',
				prompt: `A receiver with a ${ifName} IF is tuned to ${f} MHz, with its local oscillator <b>${above ? 'above' : 'below'}</b> the signal. On which frequency is its image?`,
				...choicesFrom(r, mhz3(image), pool),
				explain: `The image is two IFs from the wanted signal, on the same side as the LO: ${f} ${above ? '+' : '−'} 2 × ${ifm} = ${image.toFixed(3)} MHz. Check: the LO is at ${lo.toFixed(3)} MHz, and both ${f} MHz and ${image.toFixed(3)} MHz are exactly ${ifm} MHz from it. ${lo.toFixed(3)} MHz (one IF away) is the LO itself.`
			};
		}
	},
	{
		id: 'rx-image-def',
		type: 'mc',
		difficulty: 1,
		block: 'image',
		prompt: 'In a superhet, what is the <b>image frequency</b>?',
		choices: [
			'An unwanted frequency on the far side of the LO that also mixes down to the IF',
			'Another name for the intermediate frequency the mixer produces',
			'The second harmonic of the wanted signal, made in the RF amplifier',
			'An echo of the wanted signal that arrives a little later'
		],
		correct: 0,
		explain:
			'|LO − f| = IF has two answers: the wanted frequency, and its mirror image the same distance beyond the LO, 2 × IF from the wanted signal. A station there comes through too. It is not the IF itself, and has nothing to do with harmonics or echoes.'
	},
	{
		id: 'rx-image-filter',
		type: 'mc',
		difficulty: 2,
		block: 'image',
		prompt: 'Where must a superhet get rid of signals on its image frequency?',
		choices: ['Before the mixer, with a filter in front of it', 'In the IF filter, after the mixer', 'In the audio filter, before the loudspeaker', 'In the AGC, by turning the gain down'],
		correct: 0,
		explain:
			'Once the mixer has converted both the wanted signal and the image to the IF, they sit on exactly the same frequency and no later filter can tell them apart. Image rejection has to happen before the mixer.'
	},
	{
		id: 'rx-double-conv',
		type: 'mc',
		difficulty: 2,
		block: 'image',
		prompt: 'In a double-conversion superhet, what are the two IFs for?',
		choices: [
			'A high first IF for image rejection, then a low second IF for sharp selectivity',
			'A low first IF for image rejection, then a high second IF for sharp selectivity',
			'Both IFs are there to improve frequency stability',
			'Both IFs are there to lower the noise figure'
		],
		correct: 0,
		explain:
			'A high first IF (say 10.7 MHz) puts the image far away, where the front-end filter easily stops it. A low second IF (say 455 kHz) is where narrow, sharp filters are easy to build. Swapping the two is the classic trap.'
	},
	{
		id: 'rx-high-if-tradeoff',
		type: 'mc',
		difficulty: 3,
		block: 'image',
		prompt: 'A single-conversion receiver’s IF is raised from 455 kHz to 10.7 MHz. What gets better, and what gets worse?',
		choices: [
			'Image rejection improves, but narrow filters are harder to make, so selectivity suffers',
			'Selectivity improves, but the image moves closer to the wanted signal',
			'Sensitivity improves, but the local oscillator can no longer reach the band',
			'Stability improves, but the AGC no longer works'
		],
		correct: 0,
		explain:
			'With a 10.7 MHz IF the image is 21.4 MHz away instead of 910 kHz, so a front-end filter can stop it easily. But sharp, narrow filters are much harder to make at 10.7 MHz than at 455 kHz. Double conversion gets the best of both.'
	},

	// ── detectors ────────────────────────────────────────────────────────
	{
		id: 'rx-am-detector',
		type: 'mc',
		difficulty: 1,
		block: 'detectors',
		prompt: 'Which simple circuit demodulates AM?',
		choices: [
			'A diode followed by a capacitor and a resistor',
			'A product detector with a BFO',
			'A limiter followed by a discriminator',
			'A mixer fed by the local oscillator'
		],
		correct: 0,
		explain:
			'The diode keeps one half of the signal, and the capacitor with its resistor smooths away the RF, leaving the outline (envelope), which is the audio: an envelope detector. A product detector with a BFO is for CW and SSB, a limiter and discriminator for FM.'
	},
	{
		id: 'rx-bfo-pitch',
		type: 'gen',
		difficulty: 2,
		block: 'detectors',
		generate: (r) => {
			const ifk = r.pick([455, 9000, 10700]);
			const off = r.pick([500, 600, 700, 800, 900, 1000]);
			const up = r.chance(0.5);
			const bfo = tidy(ifk + (up ? off : -off) / 1000, 3);
			const pitch = Math.round(beatNote(bfo, ifk) * 1000);
			return {
				type: 'numeric',
				prompt: `A CW receiver’s IF is ${khz(ifk)}. Its BFO is set to ${khz(bfo)}. What pitch is the note you hear while the other station’s key is down? Answer in Hz.`,
				answer: pitch,
				unit: 'Hz',
				distractors: [2 * off, 10 * off, off / 10],
				explain: `The product detector makes the difference between the IF signal and the BFO: |${plain(bfo, 8)} − ${plain(ifk, 7)}| = ${off / 1000} kHz = ${off} Hz. It makes no difference which side of the IF the BFO sits. With the key up there is no carrier, so there is silence.`
			};
		}
	},
	{
		id: 'rx-demod-match',
		type: 'match',
		difficulty: 2,
		block: 'detectors',
		prompt: 'Match each mode with the detector that receives it.',
		pairs: [
			['AM', 'Diode (envelope) detector'],
			['CW', 'Product detector with a BFO set slightly off the IF'],
			['SSB', 'Product detector with a CIO that restores the carrier'],
			['FM', 'Limiter, then a discriminator or PLL detector']
		],
		explain:
			'AM: a diode follows the envelope. CW: the BFO sits a few hundred hertz off the IF, so the carrier beats into a note. SSB: the CIO puts the missing carrier back. FM: the limiter flattens the amplitude, then a discriminator or PLL turns frequency swings into audio.'
	},
	{
		id: 'rx-limiter-purpose',
		type: 'mc',
		difficulty: 1,
		block: 'detectors',
		prompt: 'In an FM receiver, what does the limiter do?',
		choices: [
			'It removes changes in amplitude (noise, fading) before the FM detector',
			'It limits the volume, so the loudspeaker is not damaged',
			'It limits the receiver’s bandwidth to one FM channel',
			'It limits how far the frequency can swing'
		],
		correct: 0,
		explain:
			'In FM only the frequency carries the sound, so any change in strength is noise or fading. The limiter clips the signal to a constant amplitude, which makes the FM detector’s job easier and removes much of the crackle. The name sounds like a volume limiter, but it isn’t one.'
	},
	{
		id: 'rx-direct-conversion',
		type: 'mc',
		difficulty: 3,
		block: 'detectors',
		prompt: 'In a direct-conversion receiver the local oscillator runs at (or a few hundred hertz from) the signal’s own frequency. What comes out of its mixer?',
		choices: [
			'Audio, ready for an AF amplifier: there is no IF',
			'A fixed 455 kHz IF for the IF filter',
			'A high first IF, followed by a lower second IF',
			'Numbers for a DSP, sampled straight from the antenna'
		],
		correct: 0,
		explain:
			'With the LO right next to the signal, the difference is already audio. A direct-conversion receiver is really a product detector working at RF: simple, popular for CW kits, but it needs lots of audio gain. Two IFs is double conversion, and sampling the antenna is direct sampling, a different thing despite the similar name.'
	},

	{
		id: 'rx-missing-mode',
		type: 'gen',
		difficulty: 2,
		block: 'detectors',
		generate: (r) => {
			const c = r.pick(MODE_MISSING);
			const name = c.kind === 'am' ? 'AM receiver' : c.kind === 'ssb' ? 'SSB and CW receiver' : 'FM receiver';
			return {
				type: 'mc',
				prompt: `In this ${name}, which block is marked “?”`,
				figure: diagramHtml(c.kind, { blank: c.slot }),
				...choicesFrom(r, c.right, c.wrong),
				explain: c.why
			};
		}
	},

	// ── AGC, S-meter, squelch ────────────────────────────────────────────
	{
		id: 'rx-agc-purpose',
		type: 'mc',
		difficulty: 1,
		block: 'agc-smeter',
		prompt: 'What does AGC (automatic gain control) do in a receiver?',
		choices: [
			'Keeps the output level steady by turning the gain down for strong signals',
			'Mutes the audio when no signal is present',
			'Keeps the receiver on frequency as it warms up',
			'Chooses the right IF filter for the mode'
		],
		correct: 0,
		explain:
			'AGC turns the RF and IF gain down for loud stations and back up for weak ones, so you don’t keep reaching for the volume, and loud signals don’t overload later stages. Muting with no signal is the squelch, a different control.'
	},
	{
		id: 'rx-squelch-high',
		type: 'mc',
		difficulty: 1,
		block: 'agc-smeter',
		prompt: 'What happens if an FM receiver’s squelch is set too high?',
		choices: [
			'Weak stations never open it, so you don’t hear them at all',
			'You hear constant hiss between transmissions',
			'Strong stations sound distorted',
			'The receiver slowly drifts off frequency'
		],
		correct: 0,
		explain:
			'The squelch only lets audio through when the signal is above its threshold. Set it too high and weak but perfectly readable stations stay silent. Too low, and you hear hiss whenever nobody is transmitting.'
	},
	{
		id: 'rx-s9-levels',
		type: 'mc',
		difficulty: 1,
		block: 'agc-smeter',
		prompt: 'By the amateur S-meter standard, which input voltage gives a reading of S9?',
		choices: ['50 µV on HF, 5 µV on VHF', '5 µV on HF, 50 µV on VHF', '50 mV on HF, 5 mV on VHF', '5 µV on HF, 0.5 µV on VHF'],
		correct: 0,
		explain:
			'S9 is 50 µV (rms, into 50 Ω) on HF and ten times less, 5 µV, on VHF, where bands are quieter. Mind the prefix: millivolts would be a thousand times too much.'
	},
	{
		id: 'rx-s-units-db',
		type: 'gen',
		difficulty: 2,
		block: 'agc-smeter',
		generate: (r) => {
			const from = r.int(5, 9);
			const k = r.int(1, Math.min(4, from - 1));
			const to = from - k;
			return {
				type: 'numeric',
				prompt: `A signal drops from S${from} to S${to}. By how many decibels has it fallen? Answer in dB.`,
				answer: 6 * k,
				unit: 'dB',
				distractors: [3 * k, 10 * k, k],
				explain: `Each S-unit is 6 dB. ${from} − ${to} = ${k} S-unit${k > 1 ? 's' : ''}, × 6 dB = ${6 * k} dB. That is a quarter of the power for every S-unit (half the voltage). 3 dB would only be half the power.`
			};
		}
	},
	{
		id: 'rx-s-power',
		type: 'gen',
		difficulty: 3,
		block: 'agc-smeter',
		generate: (r) => {
			const [p, n] = r.pick([
				[5, 1],
				[5, 2],
				[10, 1],
				[10, 2],
				[25, 1]
			]);
			const s = r.int(4, 7);
			const ans = p * 4 ** n;
			return {
				type: 'numeric',
				prompt: `A friend reads your ${p} W signal at S${s}. With everything else the same, how much power would you need to be read at S${s + n}? Answer in W.`,
				answer: ans,
				unit: 'W',
				distractors: [p * 2 ** n, p * 10 ** n, p * 6 * n],
				explain: `One S-unit is 6 dB, which is 4 × the power. ${n === 1 ? `One S-unit: ${p} × 4 = ${ans} W.` : `Two S-units: ${p} × 4 × 4 = ${ans} W.`} Doubling the power (3 dB) only buys half an S-unit, which is why a bigger amplifier often impresses less than you hope.`
			};
		}
	},
	{
		id: 'rx-s-voltage',
		type: 'gen',
		difficulty: 3,
		block: 'agc-smeter',
		generate: (r) => {
			const hf = r.chance(0.5);
			const s9 = hf ? 50 : 5;
			const other = hf ? 5 : 50;
			const band = hf ? 'HF' : 'VHF';
			/** three distinct wrong values, none too close to the answer */
			const wrong = (ans: number, xs: number[]) => [...new Set(xs)].filter((x) => x > 0 && Math.abs(x - ans) > ans * 0.1).slice(0, 3);
			if (r.chance(0.5)) {
				const k = r.int(1, 3);
				const ans = s9 / 2 ** k;
				// power rule (÷4 per S-unit), dB taken off the µV, the other band’s S9, going the wrong way, ÷2k
				const pool = wrong(ans, [s9 / 4 ** k, s9 - 6 * k, other / 2 ** k, s9 * 2 ** k, s9 / (2 * k)]);
				return {
					type: 'numeric',
					prompt: `On ${band}, which input voltage gives a reading of S${9 - k} on a meter that follows the amateur standard? Answer in µV.`,
					answer: ans,
					unit: 'µV',
					distractors: pool,
					explain: `S9 on ${band} is ${s9} µV. Each S-unit down is 6 dB, which halves the voltage: ${s9}${' ÷ 2'.repeat(k)} = ${num(ans)} µV. Dividing by 4 per S-unit is the power rule, not the voltage rule, and taking decibels straight off microvolts mixes two different things.`
				};
			}
			const d = r.pick([20, 40]);
			const ans = s9 * 10 ** (d / 20);
			return {
				type: 'numeric',
				prompt: `On ${band}, which input voltage gives a reading of S9 +${d} dB on a meter that follows the amateur standard? Answer in µV.`,
				answer: ans,
				unit: 'µV',
				// power slip, dB added to µV, the other band’s S9, dB used as a multiplier
				distractors: wrong(ans, [s9 * 10 ** (d / 10), s9 + d, other * 10 ** (d / 20), s9 * d]),
				explain: `S9 on ${band} is ${s9} µV. For voltage, every 20 dB is × 10, so +${d} dB is × ${plain(10 ** (d / 20))}: ${s9} × ${plain(10 ** (d / 20))} = ${plain(ans)} µV. Treating ${d} dB as a power ratio (× ${plain(10 ** (d / 10))}) is the classic slip.`
			};
		}
	},
	{
		id: 'rx-smeter-fm',
		type: 'mc',
		difficulty: 3,
		block: 'agc-smeter',
		prompt: 'In an FM receiver, why is the S-meter connected before the limiter and not after it?',
		choices: [
			'After the limiter every signal has the same strength, so the meter would always read the same',
			'After the limiter the signal has already become audio',
			'After the limiter the meter would show the FM deviation instead of the signal strength',
			'The squelch only works if the S-meter sits before the limiter'
		],
		correct: 0,
		explain:
			'The limiter clips every signal, weak or strong, to the same amplitude. A meter after it could not tell them apart. The signal is still at the IF after the limiter: it only becomes audio in the FM detector.'
	},

	// ── receivers in software ────────────────────────────────────────────
	{
		id: 'rx-sdr-missing',
		type: 'gen',
		difficulty: 2,
		block: 'sdr-rx',
		generate: (r) => {
			const c = r.pick(SDR_MISSING);
			return {
				type: 'mc',
				prompt: `In this ${c.kind === 'direct' ? 'direct-sampling' : 'hybrid'} SDR receiver, which block is marked “?”`,
				figure: diagramHtml(c.kind, { blank: c.slot }),
				...choicesFrom(r, c.right, c.wrong),
				explain: c.why
			};
		}
	},
	{
		id: 'rx-ds-nyquist',
		type: 'gen',
		difficulty: 2,
		block: 'sdr-rx',
		generate: (r) => {
			const [f, what] = r.pick<[number, string]>([
				[30, 'the whole HF range, up to 30 MHz'],
				[52, 'everything up to the top of the 6 m band, 52 MHz'],
				[146, 'everything up to the top of the 2 m band, 146 MHz'],
				[440, 'everything up to the top of the 70 cm band, 440 MHz']
			]);
			return {
				type: 'numeric',
				prompt: `A direct-sampling receiver must digitise ${what}. What is the lowest sampling rate that can do it, in millions of samples per second? Answer in MHz.`,
				answer: 2 * f,
				unit: 'MHz',
				distractors: [f, f / 2, 4 * f],
				explain: `Sample at least twice the highest frequency: 2 × ${f} = ${2 * f} MHz (${2 * f} million samples a second). Any slower and the top of the range would alias. Sampling at the highest frequency itself, or at half of it, is far too slow. That is why direct sampling is easy on HF but still hard at VHF and UHF.`
			};
		}
	},
	{
		id: 'rx-ds-bpf',
		type: 'mc',
		difficulty: 2,
		block: 'sdr-rx',
		prompt: 'Why does a direct-sampling SDR have an analogue band-pass filter in front of its ADC?',
		choices: [
			'Strong signals outside the band would overload the ADC, and software can’t remove them',
			'The ADC can only handle audio frequencies',
			'The band-pass filter produces the intermediate frequency',
			'The band-pass filter picks out the one station you listen to, like the IF filter in a superhet'
		],
		correct: 0,
		explain:
			'Everything that reaches the ADC shares its range of numbers. A strong out-of-band signal can fill that range (overload) or alias, and once it is in the numbers no software filter can take it out again. So real filters come first. The band-pass filter passes a whole band: picking out one station is the DSP’s job, and no IF is made in a direct-sampling receiver.'
	},
	{
		id: 'rx-hybrid-why',
		type: 'mc',
		difficulty: 2,
		block: 'sdr-rx',
		prompt: 'Why does a hybrid SDR let a superhet convert the signal down to a low IF before the ADC?',
		choices: [
			'A slow ADC can have more bits: better SNR and dynamic range, little delay, lower cost',
			'With a low IF the receiver needs no filters at all',
			'A low IF lets the ADC see the whole band at once',
			'A DSP cannot demodulate SSB at radio frequencies'
		],
		correct: 0,
		explain:
			'A low IF (tens of kilohertz) can be sampled slowly, and slow converters can afford many bits. More bits mean a better signal-to-noise ratio and dynamic range, with little delay and at lower cost. Filters are still needed. Seeing a whole band at once is the strength of direct sampling: the hybrid’s ADC only sees the narrow slice the superhet passes on.'
	},

	// ── sensitivity and noise ────────────────────────────────────────────
	{
		id: 'rx-sensitivity-best',
		type: 'gen',
		difficulty: 2,
		block: 'sensitivity',
		generate: (r) => {
			const vals = r.sample([0.12, 0.15, 0.2, 0.25, 0.3, 0.5, 0.8, 1.0], 4);
			const best = vals.indexOf(Math.min(...vals));
			const L = ['A', 'B', 'C', 'D'];
			return {
				type: 'mc',
				prompt: `Four receivers are tested on the same band. Each figure is the input voltage needed for 10 dB SNR in a 2.4 kHz bandwidth: ${vals.map((v, i) => `<b>${L[i]}</b> ${v} µV`).join(', ')}. Which receiver is the most sensitive?`,
				choices: L.map((l) => `Receiver ${l}`),
				correct: best,
				keepOrder: true,
				explain: `The most sensitive receiver needs the smallest signal to reach the same 10 dB SNR: receiver ${L[best]}, with ${vals[best]} µV. For sensitivity figures, smaller is better. Picking the biggest number is the usual trap.`
			};
		}
	},
	{
		id: 'rx-sensitivity-spec',
		type: 'mc',
		difficulty: 2,
		block: 'sensitivity',
		prompt: 'How is a receiver’s sensitivity usually stated?',
		choices: [
			'The smallest input voltage that gives a stated SNR (often 10 dB) in a stated bandwidth',
			'The weakest S-meter reading the receiver can show',
			'The strongest signal it can take before it distorts',
			'The width of its narrowest IF filter'
		],
		correct: 0,
		explain:
			'For example “0.2 µV for 10 dB SNR in 2.4 kHz at 14 MHz”. Volts are enough because the input is a known 50 Ω, so the voltage fixes the power. An S-meter reading says how strong a signal is, not how weak a signal the receiver can still use. The strongest signal belongs to dynamic range, and filter width to selectivity.'
	},
	{
		id: 'rx-nf-def',
		type: 'mc',
		difficulty: 1,
		block: 'sensitivity',
		prompt: 'What does the noise figure of an amplifier or receiver tell you?',
		choices: [
			'How much it worsens the signal-to-noise ratio of whatever passes through it',
			'How much noise the band itself brings in through the antenna',
			'The ratio of the strongest to the weakest signal it can handle',
			'How quickly its AGC reacts to bursts of noise'
		],
		correct: 0,
		explain:
			'Every amplifier adds a little hiss of its own, so the SNR coming out is worse than going in. The noise figure is that loss, in dB: lower is better. Written as a plain ratio instead of in dB, the same idea is called the noise factor. Band noise comes from outside, and strongest-to-weakest is the dynamic range.'
	},
	{
		id: 'rx-nf-calc',
		type: 'gen',
		difficulty: 2,
		block: 'sensitivity',
		generate: (r) => {
			const sin = r.pick([20, 25, 30, 35, 40]);
			const nf = r.pick([1, 2, 3, 5, 6, 8]);
			const sout = sin - nf;
			return {
				type: 'numeric',
				prompt: `A signal goes into a preamplifier with an SNR of ${sin} dB and comes out with an SNR of ${sout} dB. What is the preamplifier’s noise figure? Answer in dB.`,
				answer: nf,
				unit: 'dB',
				distractors: [sin + sout, sout, sin],
				explain: `Noise figure = SNR in − SNR out = ${sin} − ${sout} = ${nf} dB. The preamp made the signal stronger, but it made the noise stronger by a little more: that difference is its noise figure.`
			};
		}
	},
	{
		id: 'rx-nf-vhf',
		type: 'mc',
		difficulty: 2,
		block: 'sensitivity',
		prompt: 'On which band does a receiver with a low noise figure (or a low-noise preamp) make the biggest difference?',
		choices: ['2 m and 70 cm (VHF and UHF), where the band itself is quiet', '80 m at night, where the band is noisy', 'The medium-wave broadcast band', 'Every band, equally'],
		correct: 0,
		explain:
			'On HF the noise arriving from the band (lightning, gadgets) is far louder than the receiver’s own hiss, so a quieter receiver changes nothing. On quiet VHF and UHF bands the receiver’s own noise is what limits you, so a low noise figure really helps.'
	},

	// ── strong signals ───────────────────────────────────────────────────
	{
		id: 'rx-blocking-scenario',
		type: 'mc',
		difficulty: 2,
		block: 'strong-signals',
		prompt:
			'The weak station you’re listening to fades right down every time a strong local station, 20 kHz away, transmits. You never hear the local station itself. What is happening?',
		choices: [
			'Blocking (desensitisation): the strong signal overdrives an early amplifier',
			'Image response: the local station is on the image frequency',
			'Poor sensitivity: the receiver can’t hear weak signals',
			'Cross-modulation: the local station’s speech is printed onto yours'
		],
		correct: 0,
		explain:
			'The strong signal, though outside your filter, overloads an early stage, and the receiver’s gain for everything else collapses. Sensitivity comes back when it stops. An image would be heard, cross-modulation would put its speech on your station, and poor sensitivity wouldn’t come and go.'
	},
	{
		id: 'rx-crossmod',
		type: 'mc',
		difficulty: 2,
		block: 'strong-signals',
		prompt:
			'You’re listening to a weak AM station in a net. A very strong local station 100 kHz away is talking. You hear the local’s speech faintly, riding on your station. When your station ends its over and its carrier goes off, the local’s speech goes with it. What is this?',
		choices: ['Cross-modulation', 'Intermodulation', 'Image response', 'Poor selectivity'],
		correct: 0,
		explain:
			'The strong station’s modulation is being transferred onto your wanted signal by an overloaded, non-linear stage (even the AGC can do it). It needs your station’s signal to ride on, so it disappears when your station’s carrier goes off, but not in the pauses between words, because an AM carrier stays on while the speaker pauses. Intermodulation, an image or poor selectivity would let you hear the local even with your station off the air.'
	},
	{
		id: 'rx-imd-cause',
		type: 'mc',
		difficulty: 1,
		block: 'strong-signals',
		prompt: 'What causes intermodulation in a receiver?',
		choices: [
			'Two or more strong signals mixing in an overloaded, non-linear stage',
			'A receiver that is not sensitive enough',
			'The local oscillator drifting as it warms up',
			'The squelch being set too low'
		],
		correct: 0,
		explain:
			'An overdriven amplifier stops being a faithful amplifier and acts like an accidental mixer. Strong signals mix in it and make phantom signals on new frequencies. It harms only your own reception, but it can put a phantom right on the station you want.'
	},
	{
		id: 'rx-imd-product',
		type: 'gen',
		difficulty: 3,
		block: 'strong-signals',
		generate: (r) => {
			const [lo, hi] = r.pick<[number, number]>([
				[7.05, 7.15],
				[14.06, 14.3],
				[144.4, 145.9]
			]);
			const gap = r.pick([0.025, 0.03, 0.04, 0.05]);
			const f1 = lo + r.int(0, Math.round((hi - lo - gap) * 200)) / 200;
			const f2 = f1 + gap;
			const [a, b] = im3(f1, f2);
			const pair = (x: number, y: number) => `${x.toFixed(3)} MHz and ${y.toFixed(3)} MHz`;
			return {
				type: 'mc',
				prompt: `Two very strong signals on ${f1.toFixed(3)} MHz and ${f2.toFixed(3)} MHz overload your receiver. On which frequencies are the third-order intermodulation products, the phantoms most likely to land near the signals you want?`,
				...choicesFrom(r, pair(a, b), [pair(f2 - f1, f1 + f2), pair(2 * f1, 2 * f2), pair(f1 - gap / 2, f2 + gap / 2)]),
				explain: `Third-order products are at 2f₁ − f₂ and 2f₂ − f₁: 2 × ${f1.toFixed(3)} − ${f2.toFixed(3)} = ${a.toFixed(3)} MHz and 2 × ${f2.toFixed(3)} − ${f1.toFixed(3)} = ${b.toFixed(3)} MHz. They sit one spacing (${plain(gap * 1000)} kHz) beyond each signal, inside the band, where no filter in front of the receiver can stop them. Sum and difference, or doubles, are other products: they can be strong too, but they land far away, where filters remove them.`
			};
		}
	},
	{
		id: 'rx-dynamic-range-db',
		type: 'gen',
		difficulty: 2,
		block: 'strong-signals',
		generate: (r) => {
			const n = r.pick([9, 10, 11]);
			return {
				type: 'numeric',
				prompt: `The strongest signal a receiver can handle has ${plain(10 ** n, 12)} times the power of the weakest one it can hear. What is its dynamic range? Answer in dB.`,
				answer: 10 * n,
				unit: 'dB',
				distractors: [20 * n, n, 3 * n],
				explain: `For a power ratio, dB = 10 × log(ratio). 1 followed by ${n} zeros is 10 to the power ${n}, so 10 × ${n} = ${10 * n} dB. 20 × log is for voltage ratios. Good receivers manage about 90 to 110 dB.`
			};
		}
	},
	{
		id: 'rx-attenuator',
		type: 'mc',
		difficulty: 2,
		block: 'strong-signals',
		prompt: 'Your SDR’s overload warning lights up whenever a nearby amateur transmits. What should you try first?',
		choices: ['Switch in the attenuator (or turn the RF gain down)', 'Switch on the preamplifier', 'Select a wider filter', 'Turn up the AF gain'],
		correct: 0,
		explain:
			'The attenuator cuts everything reaching the receiver, strong signal included, so the front end and ADC stop overloading. It costs a little sensitivity, which hardly matters on a noisy HF band. A preamp makes overload worse, and filter width and volume act after the damage is done.'
	},
	{
		id: 'rx-reciprocal-mixing',
		type: 'mc',
		difficulty: 3,
		block: 'strong-signals',
		prompt:
			'A strong signal 5 kHz away, outside your filter, makes the hiss in your receiver rise whenever it transmits. You hear no speech from it, only extra noise. The cause is the noise on your own local oscillator’s signal. What is this called?',
		choices: ['Reciprocal mixing', 'Intermodulation', 'Image response', 'Cross-modulation'],
		correct: 0,
		explain:
			'A real oscillator has faint noise skirts around its frequency (phase noise). The strong neighbour mixes with those skirts and lands noise in your IF. The cure is a cleaner oscillator. Intermodulation needs two strong signals and makes clear phantom signals; cross-modulation would carry the neighbour’s speech.'
	}
]);
