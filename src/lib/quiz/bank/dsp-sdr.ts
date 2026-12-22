import { defineBank, choicesFrom } from './define';
import { sig } from '../format';

/** “a 9” but “an 8”, “an 11”, “an 18” (enough for the small numbers used here). */
const an = (n: number) => (/^(8|11$|18$)/.test(String(n)) ? 'an' : 'a');

/** A small spectrum plot: one labelled bar per tone. */
function spectrumFig(tones: { f: number; a: number }[]): string {
	const W = 340;
	const H = 150;
	const X = (f: number) => 30 + f * 20;
	const Y = (a: number) => 120 - a * 22;
	const grid = [1, 2, 3, 4]
		.map((a) => `<line x1="30" y1="${Y(a)}" x2="${W - 10}" y2="${Y(a)}" stroke="var(--line, #ddd)" /><text x="24" y="${Y(a) + 4}" font-size="10" text-anchor="end" fill="var(--muted, #666)">${a}</text>`)
		.join('');
	const ticks = Array.from({ length: 15 }, (_, i) => i)
		.filter((f) => f % 2 === 0)
		.map((f) => `<text x="${X(f)}" y="136" font-size="10" text-anchor="middle" fill="var(--muted, #666)">${f}</text>`)
		.join('');
	const bars = tones.map((t) => `<rect x="${X(t.f) - 4}" y="${Y(t.a)}" width="8" height="${120 - Y(t.a)}" rx="2" fill="var(--series, #257de0)" />`).join('');
	return `<svg viewBox="0 0 ${W} ${H}" width="${W}" role="img" aria-label="Spectrum with bars at ${tones.map((t) => `${t.f} hertz, height ${t.a}`).join(' and ')}" style="max-width:100%">${grid}<line x1="30" y1="120" x2="${W - 10}" y2="120" stroke="var(--ink, #222)" />${ticks}${bars}<text x="${W - 10}" y="148" font-size="10" text-anchor="end" fill="var(--muted, #666)">frequency (Hz)</text><text x="4" y="12" font-size="10" fill="var(--muted, #666)">amplitude</text></svg>`;
}

export default defineBank('dsp-sdr', 'A3', [
	// ── non-sinusoidal signals ───────────────────────────────────────────
	{
		id: 'ds-square-harmonics',
		type: 'mc',
		difficulty: 1,
		block: 'shapes',
		prompt: 'A square wave can be built by adding sine waves together. Which ones?',
		choices: [
			'The fundamental plus its odd harmonics (3rd, 5th, 7th…), each one smaller',
			'The fundamental plus its even harmonics (2nd, 4th, 6th…)',
			'Only the fundamental, made louder',
			'Random frequencies that happen to add up to flat tops'
		],
		correct: 0,
		explain:
			'Add a sine, a third of its 3rd harmonic, a fifth of its 5th, a seventh of its 7th… and the sum gets flatter on top and steeper at the edges: a square wave. Even harmonics would make it lopsided.'
	},
	{
		id: 'ds-square-missing',
		type: 'gen',
		difficulty: 2,
		block: 'shapes',
		generate: (r) => {
			const [f, unit] = r.pick<[number, string]>([
				[1, 'kHz'],
				[2, 'kHz'],
				[5, 'kHz'],
				[100, 'Hz'],
				[500, 'Hz'],
				[3, 'MHz']
			]);
			return {
				type: 'mc',
				prompt: `A perfect square wave has a fundamental frequency of ${f} ${unit}. Which of these frequencies is <b>not</b> in it?`,
				choices: [`${2 * f} ${unit}`, `${f} ${unit}`, `${3 * f} ${unit}`, `${5 * f} ${unit}`],
				correct: 0,
				explain: `A square wave contains the fundamental (${f} ${unit}) and only its odd harmonics: ${3 * f}, ${5 * f}, ${7 * f} ${unit}… ${2 * f} ${unit} is the 2nd harmonic, which is even, so it is missing.`
			};
		}
	},
	{
		id: 'ds-third-amp',
		type: 'mc',
		difficulty: 3,
		block: 'shapes',
		prompt: 'In a square wave, how big is the 3rd harmonic compared with the fundamental?',
		choices: ['One third as big', 'Three times as big', 'One ninth as big', 'The same size'],
		correct: 0,
		explain: 'Each odd harmonic n is 1/n the size of the fundamental: 1/3 for the 3rd, 1/5 for the 5th, and so on. (1/9 is the recipe for a triangle wave, which is much smoother.)'
	},
	{
		id: 'ds-periodic',
		type: 'gen',
		difficulty: 1,
		block: 'shapes',
		generate: (r) => {
			const { choices, correct } = choicesFrom(r, 'Someone speaking into a microphone', [
				'The mains supply',
				'A square wave from a signal generator',
				'A sawtooth wave',
				'The tone of a steady whistle',
				'A carrier from a transmitter'
			]);
			return {
				type: 'mc',
				prompt: 'Which of these signals is <b>not</b> periodic (does not keep repeating the same shape)?',
				choices,
				correct,
				explain: 'Speech changes all the time: every sound is different and nothing repeats exactly. The others repeat the same cycle over and over, so they are periodic.'
			};
		}
	},
	{
		id: 'ds-key-clicks',
		type: 'mc',
		difficulty: 2,
		block: 'shapes',
		prompt: 'A CW transmitter switches its carrier on and off instantly, with perfectly sharp edges. What problem does this cause?',
		choices: [
			'Key clicks: the sharp edges contain lots of high frequencies, which spread the signal onto nearby frequencies',
			'Nothing: sharp edges give the cleanest possible signal',
			'The transmitter frequency slowly drifts upwards',
			'The signal becomes too narrow for anyone to hear'
		],
		correct: 0,
		explain:
			'A sudden jump needs lots of high frequencies to build it, so the signal splatters onto the frequencies either side of its own. Others hear this as clicks. Rounding off the start and end of each dot and dash keeps the signal narrow.'
	},
	{
		id: 'ds-hearing',
		type: 'mc',
		difficulty: 1,
		block: 'shapes',
		prompt: 'Roughly what range of frequencies can a young, healthy human ear hear?',
		choices: ['20 Hz to 20 kHz', '300 Hz to 2.7 kHz', '20 kHz to 20 MHz', '2 Hz to 2 kHz'],
		correct: 0,
		explain: 'About 20 Hz (a deep rumble) up to about 20 kHz (a faint whine), and the top end drops with age. 300 Hz to 2.7 kHz is the narrower range that matters most for understanding speech.'
	},
	{
		id: 'ds-speech-band',
		type: 'mc',
		difficulty: 2,
		block: 'shapes',
		prompt: 'Voice modes such as SSB only send part of the audio range. Which range is enough to understand speech clearly?',
		choices: ['About 300 Hz to 2.7 kHz', 'About 20 Hz to 20 kHz', 'About 3 kHz to 30 kHz', 'About 30 Hz to 300 Hz'],
		correct: 0,
		explain:
			'What matters most for understanding the words sits between roughly 300 Hz and 2.7 kHz (often rounded to 300 Hz–3 kHz). Cutting the rest makes a voice sound a bit thin, but it keeps the signal narrow, so more stations fit on a band. Music needs the full 20 Hz to 20 kHz.'
	},
	{
		id: 'ds-shape-match',
		type: 'match',
		difficulty: 2,
		block: 'shapes',
		prompt: 'Match each signal with what its spectrum contains.',
		pairs: [
			['Pure sine wave', 'One single frequency'],
			['Square wave', 'The fundamental and odd harmonics only'],
			['Sawtooth wave', 'The fundamental and every harmonic'],
			['Speech', 'A constantly changing mix of frequencies']
		],
		explain: 'A sine is the only shape with just one frequency. Square: odd harmonics. Sawtooth: all harmonics. Speech never repeats, so its spectrum keeps changing.'
	},

	// ── time vs frequency domain, Fourier, FFT ───────────────────────────
	{
		id: 'ds-time-domain',
		type: 'mc',
		difficulty: 1,
		block: 'domains',
		prompt: 'An oscilloscope draws voltage going up and down as time passes. What is this view called?',
		choices: ['The time domain', 'The frequency domain', 'The digital domain', 'The spectrum'],
		correct: 0,
		explain: 'Time along the bottom, voltage up the side: the time domain. A spectrum display shows the frequency domain: frequency along the bottom, strength up the side.'
	},
	{
		id: 'ds-freq-domain',
		type: 'mc',
		difficulty: 1,
		block: 'domains',
		prompt: 'In a frequency-domain display (a spectrum), what runs along the horizontal axis?',
		choices: ['Frequency', 'Time', 'Voltage', 'Number of samples'],
		correct: 0,
		explain: 'A spectrum shows how strong each frequency is: frequency left to right, strength (amplitude) upwards. Each separate tone becomes one spike.'
	},
	{
		id: 'ds-sine-spectrum',
		type: 'mc',
		difficulty: 1,
		block: 'domains',
		prompt: 'What does a single, pure sine wave look like in the frequency domain?',
		choices: ['One spike at its frequency', 'A flat line across all frequencies', 'Spikes at all its harmonics', 'A wavy line'],
		correct: 0,
		explain: 'A pure sine has exactly one frequency, so the spectrum is a single spike. Its height shows the amplitude. Harmonics only appear when the wave is not a perfect sine.'
	},
	{
		id: 'ds-two-tones',
		type: 'gen',
		difficulty: 2,
		block: 'domains',
		generate: (r) => {
			const f1 = r.int(1, 5);
			const f2 = r.int(7, 13);
			const [a1, a2] = r.sample([1, 2, 3, 4], 2);
			return {
				type: 'mc',
				prompt: 'This is the frequency-domain view (spectrum) of a signal. What is the signal?',
				figure: spectrumFig([
					{ f: f1, a: a1 },
					{ f: f2, a: a2 }
				]),
				choices: [
					`A ${f1} Hz sine of amplitude ${a1} added to ${an(f2)} ${f2} Hz sine of amplitude ${a2}`,
					`A ${f1} Hz sine of amplitude ${a2} added to ${an(f2)} ${f2} Hz sine of amplitude ${a1}`,
					`One sine wave that keeps switching between ${f1} Hz and ${f2} Hz`,
					`One ${(f1 + f2) / 2} Hz sine of amplitude ${a1 + a2}`
				],
				correct: 0,
				explain: `Each spike is one sine wave that is present all the time: its position gives the frequency and its height gives the amplitude. So the signal is ${f1} Hz (height ${a1}) plus ${f2} Hz (height ${a2}), added together.`
			};
		}
	},
	{
		id: 'ds-fourier',
		type: 'mc',
		difficulty: 2,
		block: 'domains',
		prompt: 'What does a Fourier transform do?',
		choices: [
			'Splits a signal into the sine waves it is made of, turning a time-domain view into a frequency-domain view',
			'Turns an analogue signal into a digital one',
			'Makes a signal louder without adding noise',
			'Removes all harmonics from a signal'
		],
		correct: 0,
		explain: 'Any signal can be described as a sum of sine waves. The Fourier transform finds them (which frequencies, how strong), and the inverse transform adds them back up into the original signal.'
	},
	{
		id: 'ds-fft-name',
		type: 'mc',
		difficulty: 1,
		block: 'domains',
		prompt: 'In digital radio, what does FFT stand for?',
		choices: ['Fast Fourier transform', 'Frequency filter technique', 'Full frequency transmission', 'Fast filter tuning'],
		correct: 0,
		explain: 'The fast Fourier transform is a clever, quick way for a computer to do a Fourier transform on a block of samples. It is what draws the spectrum and waterfall on a modern radio.'
	},
	{
		id: 'ds-fft-uses',
		type: 'gen',
		difficulty: 2,
		block: 'domains',
		generate: (r) => {
			const { choices, correct } = choicesFrom(r, r.pick(['Drawing the spectrum and waterfall display of a band', 'Finding which tones are present in a received audio signal']), [
				'Raising the output power of a transmitter',
				'Measuring the resistance of a dummy load',
				'Converting the mains from AC to DC',
				'Choosing the length of a dipole'
			]);
			return {
				type: 'mc',
				prompt: 'Which of these is a typical job for an FFT in a modern radio?',
				choices,
				correct,
				explain: 'An FFT turns a block of samples into a list of frequencies and their strengths. That is exactly what a spectrum or waterfall display shows, and how software decoders find the tones of data signals.'
			};
		}
	},

	// ── what DSP is ──────────────────────────────────────────────────────
	{
		id: 'ds-dsp-numbers',
		type: 'mc',
		difficulty: 1,
		block: 'dsp',
		section: 'A4',
		prompt: 'What does a digital signal processor (DSP) actually work on?',
		choices: ['A stream of numbers (samples) that describe the signal', 'The radio waves directly, in the air', 'The voltage in the wires, using coils and capacitors', 'Sound waves in the air'],
		correct: 0,
		explain: 'DSP is maths on numbers. An ADC first turns the voltage into numbers; the processor filters, demodulates or cleans them; a DAC can turn the result back into a voltage.'
	},
	{
		id: 'ds-chain-short',
		type: 'order',
		difficulty: 1,
		block: 'dsp',
		section: 'A4',
		prompt: 'Put this digital audio chain in order, from sound in to sound out.',
		items: ['Microphone', 'ADC', 'DSP', 'DAC', 'Loudspeaker'],
		explain: 'Microphone (sound → voltage), ADC (voltage → numbers), DSP (maths on the numbers), DAC (numbers → voltage), loudspeaker (voltage → sound).'
	},
	{
		id: 'ds-converters',
		type: 'match',
		difficulty: 1,
		block: 'dsp',
		section: 'A4',
		prompt: 'Match each part with its job.',
		pairs: [
			['ADC', 'Turns a voltage into numbers'],
			['DAC', 'Turns numbers into a voltage'],
			['DSP', 'Does maths on the numbers: filtering, demodulating, cleaning'],
			['FFT', 'Works out which frequencies are in a block of samples']
		],
		explain: 'Analogue-to-digital in, processing in the middle, digital-to-analogue out. The FFT is one of the tools the processor uses.'
	},
	{
		id: 'ds-dsp-jobs',
		type: 'gen',
		difficulty: 1,
		block: 'dsp',
		section: 'A4',
		generate: (r) => {
			const { choices, correct } = choicesFrom(r, r.pick(['Reducing background noise', 'Cutting out an annoying whistle (a notch filter)', 'Narrowing the receive filter to separate two close stations', 'Demodulating a data signal']), [
				'Amplifying the signal to 100 W for the antenna',
				'Making the antenna resonate on a new band',
				'Stopping lightning from reaching the radio',
				'Charging the station battery'
			]);
			return {
				type: 'mc',
				prompt: 'Which of these is a typical job for DSP in a receiver?',
				choices,
				correct,
				explain: 'Filtering, noise reduction, notching out whistles and demodulating are all maths on samples, so DSP does them well. High power, antennas and lightning protection need real hardware.'
			};
		}
	},
	{
		id: 'ds-dsp-where',
		type: 'mc',
		difficulty: 2,
		block: 'dsp',
		section: 'A4',
		prompt: 'At which stage of a radio can DSP be used?',
		choices: [
			'On the audio (AF), on an intermediate frequency (IF), or even directly on the radio frequency (RF)',
			'Only on the audio, after the receiver has done its work',
			'Only on the radio frequency, straight from the antenna',
			'Only in the transmitter, never in the receiver'
		],
		correct: 0,
		explain: 'DSP can work wherever the signal has been sampled: on the audio, on a lower intermediate frequency, or right at RF. The closer to the antenna it starts, the more of the radio is done in software.'
	},
	{
		id: 'ds-cd-rate',
		type: 'mc',
		difficulty: 2,
		block: 'dsp',
		section: 'A4',
		prompt: 'How many samples per second does an audio CD store for each channel?',
		choices: ['44 100', '20 000', '1 000 000', '256'],
		correct: 0,
		explain: 'A CD uses 44 100 samples a second, 16 bits each. That is a little over twice the 20 kHz top of human hearing (you will see why in “Snapshots of a wave”).'
	},

	// ── sampling, Nyquist, aliasing ──────────────────────────────────────
	{
		id: 'ds-sample-what',
		type: 'mc',
		difficulty: 1,
		block: 'sampling',
		prompt: 'In an ADC, what is sampling?',
		choices: [
			'Measuring the signal’s voltage at regular, very short intervals',
			'Rounding each measurement to the nearest whole number',
			'Removing the noise from a signal',
			'Recording a short piece of the signal to play back later'
		],
		correct: 0,
		explain: 'Sampling takes snapshots of the voltage at a steady rate (the sample rate). Rounding each snapshot to a number is the next step, called quantisation.'
	},
	{
		id: 'ds-nyquist-min',
		type: 'gen',
		difficulty: 2,
		block: 'sampling',
		generate: (r) => {
			const [f, unit] = r.pick<[number, string]>([
				[3, 'kHz'],
				[4, 'kHz'],
				[5, 'kHz'],
				[8, 'kHz'],
				[12, 'kHz'],
				[15, 'kHz'],
				[20, 'kHz'],
				[250, 'Hz']
			]);
			return {
				type: 'numeric',
				prompt: `The highest frequency in a signal is ${f} ${unit}. What is the minimum sample rate needed to digitise it properly? Answer in ${unit}.`,
				answer: 2 * f,
				unit,
				distractors: [f, 4 * f, f / 2],
				explain: `You need at least two samples for every cycle of the highest frequency: 2 × ${f} ${unit} = ${2 * f} ${unit}. This is the minimum sampling rate (also called the Nyquist rate).`
			};
		}
	},
	{
		id: 'ds-nyquist-max',
		type: 'gen',
		difficulty: 2,
		block: 'sampling',
		generate: (r) => {
			const fs = r.pick([8, 16, 24, 48, 96, 192]);
			return {
				type: 'numeric',
				prompt: `An ADC takes ${fs} 000 samples per second. What is the highest frequency it can capture properly? Answer in kHz.`,
				answer: fs / 2,
				unit: 'kHz',
				distractors: [fs, 2 * fs, fs / 4],
				explain: `It needs at least two samples per cycle, so the limit is half the sample rate: ${fs} kHz ÷ 2 = ${fs / 2} kHz. Anything higher would alias, so a filter must block it before the ADC.`
			};
		}
	},
	{
		id: 'ds-cd-max',
		type: 'numeric',
		difficulty: 2,
		block: 'sampling',
		prompt: 'A CD stores 44 100 samples per second. What is the highest audio frequency it can hold? Answer in kHz.',
		answer: 22.05,
		unit: 'kHz',
		distractors: [44.1, 88.2, 11.025],
		explain: 'Half the sample rate: 44.1 kHz ÷ 2 = 22.05 kHz. That is just above the 20 kHz limit of hearing, leaving a little room for the anti-aliasing filter to roll off.'
	},
	{
		id: 'ds-alias-what',
		type: 'mc',
		difficulty: 2,
		block: 'sampling',
		prompt: 'What is aliasing?',
		choices: [
			'A false, lower frequency that appears when a signal is sampled fewer than two times per cycle',
			'Noise caused by rounding each sample to the nearest level',
			'The distortion you get when the input is too big for the ADC',
			'Using a nickname instead of your call sign'
		],
		correct: 0,
		explain: 'Too few samples per cycle and the dots fit a slower wave instead: a frequency that was never there. Rounding noise is quantisation noise; flattening of big signals is clipping.'
	},
	{
		id: 'ds-aaf',
		type: 'mc',
		difficulty: 2,
		block: 'sampling',
		prompt: 'Why is an anti-aliasing filter placed in front of an ADC?',
		choices: [
			'To remove frequencies above half the sample rate before they can be sampled and turn into false signals',
			'To remove frequencies below half the sample rate',
			'To round the samples to the nearest level',
			'To smooth the staircase coming out of a DAC'
		],
		correct: 0,
		explain: 'It is a low-pass filter: it lets through everything the ADC can capture and blocks anything above half the sample rate. Once an alias is in the samples, no software can tell it apart from a real signal. (Smoothing a DAC’s staircase is the reconstruction filter’s job.)'
	},
	{
		id: 'ds-alias-freq',
		type: 'gen',
		difficulty: 3,
		block: 'sampling',
		generate: (r) => {
			const fs = r.pick([10, 12, 16, 20, 40]);
			const f = r.int(fs / 2 + 1, fs - 1);
			const alias = fs - f;
			return {
				type: 'numeric',
				prompt: `An ADC samples at ${fs} kHz, but its anti-aliasing filter is missing. ${an(f) === 'an' ? 'An' : 'A'} ${f} kHz tone reaches it. What frequency do the samples show? Answer in kHz.`,
				answer: alias,
				unit: 'kHz',
				distractors: [f, fs + f, f / 2].filter((d) => d !== alias),
				explain: `${f} kHz is above half the sample rate (${fs / 2} kHz), so it folds back down: ${fs} − ${f} = ${alias} kHz. The samples look exactly like ${an(alias)} ${alias} kHz tone that was never there.`
			};
		}
	},
	{
		id: 'ds-oversampling',
		type: 'mc',
		difficulty: 2,
		block: 'sampling',
		prompt: 'Why do real ADCs often sample faster than the minimum sampling rate (oversampling)?',
		choices: [
			'It gives the anti-aliasing filter more room and reduces the effect of rounding errors and noise',
			'It is the only way to capture the highest frequency at all',
			'It reduces the number of bits needed to zero',
			'It makes the signal travel further'
		],
		correct: 0,
		explain: 'Sampling well above twice the highest frequency means the filter doesn’t need an impossibly sharp cut-off, and rounding errors and noise spread more thinly. The benefit levels off, so designers don’t go endlessly faster.'
	},

	// ── quantisation, resolution ─────────────────────────────────────────
	{
		id: 'ds-quant-what',
		type: 'mc',
		difficulty: 1,
		block: 'quantisation',
		prompt: 'In an ADC, what is quantisation?',
		choices: [
			'Rounding each sample to the nearest of a fixed set of levels, so it becomes a number',
			'Taking samples at regular intervals',
			'Removing frequencies above half the sample rate',
			'Counting how many samples are taken per second'
		],
		correct: 0,
		explain: 'Sampling grabs the voltage; quantisation turns it into a number by picking the nearest level, like reading a dial to the nearest tick mark.'
	},
	{
		id: 'ds-levels',
		type: 'gen',
		difficulty: 2,
		block: 'quantisation',
		generate: (r) => {
			const n = r.pick([3, 4, 6, 8, 10, 12, 14, 16]);
			const ans = 2 ** n;
			return {
				type: 'numeric',
				prompt: `How many different levels can a ${n}-bit ADC tell apart? Answer in levels.`,
				answer: ans,
				unit: 'levels',
				tolerance: 0,
				distractors: [2 * n, n * n, 2 ** (n - 1), 2 ** (n + 1), 10 * n].filter((d) => d !== ans),
				explain: `Each bit doubles the number of levels, so multiply ${n} twos together: 2<sup>${n}</sup> = ${ans.toLocaleString('en-GB').replace(/,/g, ' ')}.`
			};
		}
	},
	{
		id: 'ds-bits-for',
		type: 'gen',
		difficulty: 3,
		block: 'quantisation',
		generate: (r) => {
			const L = r.pick([100, 200, 500, 1000, 4000, 10000]);
			const ans = Math.ceil(Math.log2(L));
			return {
				type: 'numeric',
				prompt: `An ADC must tell apart at least ${L.toLocaleString('en-GB').replace(/,/g, ' ')} levels. What is the smallest number of bits that does it? Answer in bits.`,
				answer: ans,
				unit: 'bits',
				tolerance: 0,
				distractors: [ans - 1, ans + 1, ans + 2],
				explain: `Double until you pass ${L}: ${ans - 1} bits give ${2 ** (ans - 1)} levels (not enough), ${ans} bits give ${2 ** ans}.`
			};
		}
	},
	{
		id: 'ds-more-levels',
		type: 'gen',
		difficulty: 3,
		block: 'quantisation',
		generate: (r) => {
			const [n1, n2] = r.pick<[number, number]>([
				[8, 10],
				[10, 12],
				[12, 14],
				[14, 16],
				[8, 12],
				[12, 16]
			]);
			const d = n2 - n1;
			const ans = 2 ** d;
			const wrong = [...new Set([d, sig(n2 / n1, 3), 2 ** (d + 1), 2 ** (d - 1)])].filter((x) => x !== ans);
			return {
				type: 'numeric',
				prompt: `An SDR maker upgrades its ADC from ${n1} bits to ${n2} bits. How many times more levels can the new ADC tell apart? Answer in times.`,
				answer: ans,
				unit: 'times',
				tolerance: 0,
				distractors: wrong,
				explain: `Every extra bit doubles the levels. ${d} more bits: ${Array(d).fill(2).join(' × ')} = ${ans} times as many levels, so each step is about ${ans} times smaller.`
			};
		}
	},
	{
		id: 'ds-more-bits',
		type: 'mc',
		difficulty: 2,
		block: 'quantisation',
		prompt: 'What do you gain by using a 16-bit ADC instead of an 8-bit one, at the same sample rate?',
		choices: [
			'Finer steps, so less rounding noise and a bigger range between the weakest and strongest signals it can handle',
			'The ability to capture much higher frequencies',
			'Protection against aliasing, so no filter is needed',
			'Nothing, because the sample rate is the same'
		],
		correct: 0,
		explain:
			'Bits set how finely each sample is measured: more bits, smaller steps, less quantisation noise (a better signal-to-noise ratio) and a wider dynamic range. Which frequencies you can capture depends on the sample rate, not the bits.'
	},
	{
		id: 'ds-clipping',
		type: 'mc',
		difficulty: 2,
		block: 'quantisation',
		prompt: 'A very strong signal is bigger than the largest value the ADC can measure. What happens?',
		choices: [
			'The tops of the wave are chopped flat (clipping), which badly distorts the signal',
			'The ADC automatically adds more bits',
			'The signal is sampled faster to make up for it',
			'Nothing: the ADC simply records the true value'
		],
		correct: 0,
		explain: 'Anything above the top level is stuck at the top level, so peaks get flattened. Many SDRs show an overload or clip warning; turning down the gain or adding attenuation fixes it.'
	},
	{
		id: 'ds-rate-vs-res',
		type: 'match',
		difficulty: 2,
		block: 'quantisation',
		prompt: 'Match each term with what it decides or describes.',
		pairs: [
			['Sample rate', 'The highest frequency the converter can handle'],
			['Resolution (bits)', 'How finely each sample is measured'],
			['Quantisation noise', 'The small errors from rounding to the nearest level'],
			['Clipping', 'Peaks flattened because the input is too big']
		],
		explain: 'Rate sets the bandwidth (half the sample rate). Bits set the fineness and so the noise and dynamic range. Rounding creates quantisation noise; overload creates clipping.'
	},

	// ── DAC, reconstruction, DDS ─────────────────────────────────────────
	{
		id: 'ds-dac-staircase',
		type: 'mc',
		difficulty: 2,
		block: 'dac',
		section: 'A4',
		prompt: 'A DAC outputs each number as a voltage and holds it until the next one. What does its raw output look like, and what fixes it?',
		choices: [
			'A staircase; a low-pass reconstruction filter smooths it into a continuous wave',
			'A perfect sine wave; nothing needs fixing',
			'A series of short spikes; an anti-aliasing filter joins them up',
			'A square wave; an amplifier rounds it off'
		],
		correct: 0,
		explain: 'Held values make steps. The sharp corners are unwanted high frequencies, so a low-pass reconstruction filter after the DAC removes everything above half the sample rate, leaving a smooth wave.'
	},
	{
		id: 'ds-recon',
		type: 'mc',
		difficulty: 2,
		block: 'dac',
		section: 'A4',
		prompt: 'Where is the reconstruction filter, and what kind of filter is it?',
		choices: [
			'After the DAC; a low-pass filter',
			'Before the ADC; a low-pass filter',
			'After the DAC; a high-pass filter',
			'Inside the DSP software; a band-stop filter'
		],
		correct: 0,
		explain: 'Anti-aliasing filter: before the ADC. Reconstruction filter: after the DAC. Both are analogue low-pass filters that block everything above half the sample rate.'
	},
	{
		id: 'ds-dds-parts',
		type: 'mc',
		difficulty: 2,
		block: 'dac',
		section: 'A4',
		prompt: 'Direct digital synthesis (DDS) makes a signal from numbers. Which parts does it use?',
		choices: [
			'A numerically controlled oscillator (NCO) feeding a DAC, followed by a filter',
			'An ADC feeding a loudspeaker',
			'A crystal, a coil and a capacitor, with no digital parts',
			'An FFT feeding an antenna'
		],
		correct: 0,
		explain: 'The NCO works out the right number for every tick of a precise clock; the DAC turns those numbers into voltages; the reconstruction filter smooths the result.'
	},
	{
		id: 'ds-nco',
		type: 'mc',
		difficulty: 2,
		block: 'dac',
		section: 'A4',
		prompt: 'In a DDS, what does the numerically controlled oscillator (NCO) do?',
		choices: [
			'It produces, in step with a precise clock, the sequence of numbers that describes the wanted wave',
			'It turns the numbers into a voltage',
			'It removes frequencies above half the sample rate',
			'It amplifies the signal to full power'
		],
		correct: 0,
		explain: 'Like the mechanism of a player piano reading its roll, the NCO knows exactly which value to send at each clock tick. The DAC is like the piano strings: it turns those values into a real voltage.'
	},
	{
		id: 'ds-dds-clock',
		type: 'mc',
		difficulty: 3,
		block: 'dac',
		section: 'A4',
		prompt: 'What sets how accurate and clean the frequency from a DDS is?',
		choices: [
			'Its reference clock: any error or jitter in the clock shows up in the output',
			'The number of bits in the ADC',
			'How loud the audio is',
			'The length of the antenna'
		],
		correct: 0,
		explain: 'The NCO counts clock ticks to decide each value, so the output can only be as steady and accurate as the clock, usually a crystal oscillator. Clock jitter becomes phase noise.'
	},
	{
		id: 'ds-chain-full',
		type: 'order',
		difficulty: 3,
		block: 'dac',
		section: 'A4',
		prompt: 'Put the full digital audio chain in order, including both filters.',
		items: ['Microphone', 'Anti-aliasing filter', 'ADC', 'DSP', 'DAC', 'Reconstruction filter', 'Loudspeaker'],
		explain: 'Filter out anything too high to sample, sample and round (ADC), process (DSP), turn back into voltages (DAC), smooth the steps (reconstruction filter), then out to the speaker.'
	},

	// ── software-defined radio ───────────────────────────────────────────
	{
		id: 'ds-sdr-what',
		type: 'mc',
		difficulty: 1,
		block: 'sdr',
		section: 'A4',
		prompt: 'What is a software-defined radio (SDR)?',
		choices: [
			'A radio that samples the radio or IF signal and does jobs like filtering, tuning and demodulation in software',
			'Any radio that has a computer screen',
			'A radio that only works over the internet',
			'A radio whose software can never be changed'
		],
		correct: 0,
		explain: 'In an SDR, the work that coils, capacitors and mixers used to do is done by maths on samples of the radio signal. Change the software and you change the radio.'
	},
	{
		id: 'ds-sdr-analogue',
		type: 'gen',
		difficulty: 2,
		block: 'sdr',
		section: 'A4',
		generate: (r) => {
			const { choices, correct } = choicesFrom(
				r,
				r.pick(['The final power amplifier', 'The anti-aliasing filter in front of the ADC', 'The filter that keeps very strong out-of-band signals out']),
				['The SSB demodulator', 'The noise reduction', 'The narrow CW filter', 'Drawing the waterfall display']
			);
			return {
				type: 'mc',
				prompt: 'Which part of an SDR transceiver still has to be real, analogue hardware?',
				choices,
				correct,
				explain:
					'Software can demodulate, filter narrowly, reduce noise and draw displays. It cannot make 100 W of RF, and filters that protect the ADC from strong signals or aliases must act before sampling, so they are analogue.'
			};
		}
	},
	{
		id: 'ds-waterfall-axes',
		type: 'mc',
		difficulty: 1,
		block: 'sdr',
		section: 'A4',
		prompt: 'On a waterfall display, what do the across, downwards and colour directions show?',
		choices: [
			'Across: frequency. Down: time (older lines lower). Colour: signal strength',
			'Across: time. Down: frequency. Colour: signal strength',
			'Across: frequency. Down: signal strength. Colour: time',
			'Across: voltage. Down: current. Colour: power'
		],
		correct: 0,
		explain: 'Each new line is a spectrum (frequency across, strength as brightness) added at the top; older lines slide down. So a steady signal draws a long vertical line, and a short burst draws only a short mark.'
	},
	{
		id: 'ds-waterfall-modes',
		type: 'match',
		difficulty: 2,
		block: 'sdr',
		section: 'A4',
		prompt: 'Match what you see on a waterfall with the kind of signal it is.',
		pairs: [
			['A thin line that keeps breaking on and off', 'Morse code (CW)'],
			['A flickering band about 3 kHz wide', 'A voice on SSB'],
			['A steady line with fuzz on both sides', 'An AM broadcast station'],
			['A cluster of narrow tones starting and stopping together', 'Digital data signals']
		],
		explain: 'CW is a single tone switched on and off. SSB voice fills about 3 kHz and follows the speech. AM has a constant carrier with sidebands on both sides. Data modes appear as neat groups of narrow tones.'
	},
	{
		id: 'ds-broadband',
		type: 'mc',
		difficulty: 2,
		block: 'sdr',
		section: 'A4',
		prompt: 'What makes a broadband SDR receiver so useful for a waterfall display?',
		choices: [
			'It digitises a whole band at once, so the FFT can show every signal on it together',
			'It has a very sharp filter that lets only one station through',
			'It transmits on every frequency at once',
			'It needs no ADC'
		],
		correct: 0,
		explain: 'A normal receiver listens to one frequency. A broadband SDR samples a wide slice of spectrum, so the software can show the whole band at a glance, and even listen to several stations at once.'
	},
	{
		id: 'ds-direct',
		type: 'mc',
		difficulty: 2,
		block: 'sdr',
		section: 'A4',
		prompt: 'What is a direct-sampling SDR receiver?',
		choices: [
			'One whose ADC samples the radio-frequency signal from the antenna (after filtering) directly',
			'One that first converts the signal to a low IF with analogue mixers, then samples it',
			'One that only processes the audio after an ordinary receiver',
			'One that is connected straight to the mains'
		],
		correct: 0,
		explain: 'Direct sampling digitises the RF itself; everything after the ADC is software. Converting to a low IF first with analogue mixers is a hybrid design; processing only the audio is just DSP on the audio.'
	},
	{
		id: 'ds-hybrid',
		type: 'mc',
		difficulty: 2,
		block: 'sdr',
		section: 'A4',
		prompt: 'Why do many transceivers use a hybrid design (analogue conversion to a low IF, then DSP)?',
		choices: [
			'A low IF can be sampled slowly, so an affordable ADC can have many bits and a wide dynamic range',
			'Because DSP cannot demodulate SSB',
			'Because hybrid radios need no filters',
			'Because direct sampling is not allowed by the licence'
		],
		correct: 0,
		explain: 'Fast ADCs with lots of bits are expensive. Converting down to a low IF first means a slower, higher-resolution ADC is enough, and DSP still does all the demodulating and filtering.'
	},
	{
		id: 'ds-rf-rate',
		type: 'gen',
		difficulty: 2,
		block: 'sdr',
		section: 'A4',
		generate: (r) => {
			const f = r.pick([7, 14, 21, 28, 30, 50, 144, 430]);
			return {
				type: 'numeric',
				prompt: `A direct-sampling receiver must digitise signals up to ${f} MHz. What is the minimum sample rate, in millions of samples per second? Answer in MHz.`,
				answer: 2 * f,
				unit: 'MHz',
				distractors: [f, 4 * f, f / 2],
				explain: `Twice the highest frequency: 2 × ${f} MHz = ${2 * f} million samples per second.${f >= 100 ? ' That is why direct sampling at VHF and UHF is still hard and expensive.' : ''}`
			};
		}
	},
	{
		id: 'ds-vhf-hard',
		type: 'mc',
		difficulty: 2,
		block: 'sdr',
		section: 'A4',
		prompt: 'Why is direct sampling still difficult on the 2 m band (144 MHz) and above?',
		choices: [
			'The ADC would need to take more than 288 million samples per second, and fast ADCs with good resolution are hard and costly to make',
			'Signals above 30 MHz cannot be described by numbers',
			'The licence does not allow SDRs on VHF',
			'VHF signals contain no harmonics'
		],
		correct: 0,
		explain: 'Twice 144 MHz is 288 million samples per second. ADCs that fast exist, but with fewer bits and at a higher price, which costs dynamic range. On HF (up to 30 MHz) direct sampling is now common.'
	},
	{
		id: 'ds-sdr-upgrade',
		type: 'mc',
		difficulty: 1,
		block: 'sdr',
		section: 'A4',
		prompt: 'What is a big advantage of SDR over an all-analogue radio?',
		choices: [
			'New modes, filters and features can be added later by updating the software',
			'It never needs an antenna',
			'It cannot suffer from noise',
			'It works without any electronic parts'
		],
		correct: 0,
		explain: 'Because the radio’s behaviour is code, a software update can add a new mode or a better filter without changing the hardware.'
	},
	{
		id: 'ds-af-dsp',
		type: 'mc',
		difficulty: 3,
		block: 'sdr',
		section: 'A4',
		prompt: 'An older transceiver has DSP noise reduction working only on its audio output. Is it a software-defined radio?',
		choices: [
			'No: its DSP never touches the radio or IF signal, it only cleans up the audio',
			'Yes: any radio with DSP is an SDR',
			'Yes, but only on receive',
			'No: SDRs cannot do noise reduction'
		],
		correct: 0,
		explain: 'SDR means the radio work itself (tuning, filtering, demodulating the RF or IF signal) is done in software. DSP that only polishes the audio afterwards is useful, but it doesn’t make the radio an SDR.'
	}
]);
