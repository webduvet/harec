<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import WaveBuilder from '#lib/widgets/WaveBuilder.svelte';
	import MysteryTones from '#lib/widgets/MysteryTones.svelte';
	import Sampler from '#lib/widgets/Sampler.svelte';
	import Quantiser from '#lib/widgets/Quantiser.svelte';
	import DspChain from '#lib/widgets/DspChain.svelte';
	import Waterfall from '#lib/widgets/Waterfall.svelte';
	import { plotPath } from '#lib/waves/wave';

	const SQUARE = {
		v: { sym: 'v', name: 'The square wave’s voltage at this moment', unit: 'volts (V)' },
		theta: { sym: 'θ', name: 'How far through the cycle we are', unit: 'degrees (°)' }
	};
	const CAPTURE = {
		f_max: { sym: 'f_max', name: 'Highest frequency that can be captured at this sample rate', unit: 'hertz (Hz)' }
	};
	const LEVELS = {
		N: { sym: 'N', name: 'Number of different levels the converter can tell apart', unit: 'a plain number' },
		b: { sym: 'b', name: 'Resolution: how many bits each sample has', unit: 'bits' }
	};

	// time and frequency views of the same signal: 2 Hz (amplitude 3) + 9 Hz (amplitude 1)
	const sum = (t: number) => 3 * Math.sin(2 * Math.PI * 2 * t) + Math.sin(2 * Math.PI * 9 * t);
	const timePath = plotPath(sum, 0, 1, (t) => 26 + t * 294, (v) => 80 - v * 15, 600);
	const FX = (f: number) => 34 + f * 24;
	const FY = (a: number) => 140 - a * 30;
	// two separate drawings, so that they stack (and stay readable) on a narrow screen
	const figStyle = 'style="flex:1 1 260px;min-width:0;max-width:330px"';
	const yLabel = (text: string) => `<text transform="translate(14 80) rotate(-90)" font-size="10" text-anchor="middle" fill="var(--muted)">${text}</text>`;
	const timeFig = `<svg viewBox="0 0 330 175" role="img" aria-label="One second of the signal: a slow wave with fast ripples on it." ${figStyle}>
		<text x="26" y="14" font-size="11" font-weight="700" fill="var(--muted)">TIME DOMAIN (oscilloscope)</text>
		${yLabel('voltage →')}
		<line x1="26" y1="80" x2="320" y2="80" stroke="var(--line-strong)" />
		<path d="${timePath}" fill="none" stroke="var(--series)" stroke-width="2" />
		<text x="26" y="160" font-size="10" fill="var(--muted)">0 s</text><text x="320" y="160" font-size="10" text-anchor="end" fill="var(--muted)">1 s</text>
		<text x="173" y="172" font-size="10" text-anchor="middle" fill="var(--muted)">time →</text>
	</svg>`;
	const spectrumFig = `<svg viewBox="0 0 330 175" role="img" aria-label="The spectrum of the same signal: a tall spike at 2 hertz and a short spike at 9 hertz." ${figStyle}>
		<text x="26" y="14" font-size="11" font-weight="700" fill="var(--muted)">FREQUENCY DOMAIN (spectrum)</text>
		${yLabel('amplitude →')}
		<line x1="26" y1="140" x2="310" y2="140" stroke="var(--line-strong)" />
		<rect x="${FX(2) - 5}" y="${FY(3)}" width="10" height="${140 - FY(3)}" rx="2" fill="var(--series)" />
		<rect x="${FX(9) - 5}" y="${FY(1)}" width="10" height="${140 - FY(1)}" rx="2" fill="var(--series)" />
		<text x="${FX(2) + 10}" y="${FY(3) + 10}" font-size="11" fill="var(--ink)">2 Hz, size 3</text>
		<text x="${FX(9) - 10}" y="${FY(1) + 10}" font-size="11" text-anchor="end" fill="var(--ink)">9 Hz, size 1</text>
		${[0, 2, 4, 6, 8, 10].map((f) => `<text x="${FX(f)}" y="156" font-size="10" text-anchor="middle" fill="var(--muted)">${f}</text>`).join('')}
		<text x="168" y="172" font-size="10" text-anchor="middle" fill="var(--muted)">frequency (Hz) →</text>
	</svg>`;
</script>

<Block id="shapes" title="Not every wave is a sine" gist="Square waves, sawtooths and speech are all made of many sine waves added together. Sharp edges need lots of harmonics." ref="§6.1">
	<p>
		In <a href="/learn/ac-signals#harmonics"><AbbrText text="AC" interactive={false} /> &amp; Sine Waves</a> you met the perfect sine wave and its harmonics. Real signals are often
		messier. Some still repeat the same shape over and over: they are <b>periodic</b>, like the mains or a steady whistle. Others never repeat
		exactly: talking, music and noise are <b>non-periodic</b>.
	</p>
	<p>
		Here is the surprising part: <b>any repeating shape, however spiky, can be built by adding sine waves together</b>: the fundamental plus some
		of its harmonics, each with the right size. A square wave, for example, is a sine plus a third of its 3rd harmonic, plus a fifth of its
		5th, and so on:
	</p>
	<Formula block tex={'v = \\sin\\theta + \\tfrac{1}{3}\\sin 3\\theta + \\tfrac{1}{5}\\sin 5\\theta + \\tfrac{1}{7}\\sin 7\\theta + \\dots'} symbols={SQUARE} />
	<Callout kind="analogy">
		<p>
			Think of a smoothie. You taste one drink, but it was made from a recipe: so much banana, so much strawberry, a splash of milk. A wave
			shape is the smoothie; the harmonics are the ingredients, and their sizes are the recipe.
		</p>
	</Callout>
	<Widget id="wave-builder" title="Build a wave from sines" challenge="Build a square wave and a sawtooth from harmonics, without using the recipe.">
		<WaveBuilder />
	</Widget>
	<p>
		Notice what the sharp corners needed: the higher harmonics. The <b>sharper the edge, the more high harmonics it contains</b>. This matters on
		air. A square wave fed straight to an antenna would also transmit its 3rd, 5th, 7th… harmonics, and interfere with whoever is using those
		frequencies. Even the way a carrier is switched matters: if a <Abbr t="CW" /> transmitter switches it on and off instantly, those hard edges
		contain lots of high frequencies. They spread the signal out onto neighbouring frequencies, where other operators hear <b>key clicks</b>. Good
		transmitters round off the start and end of every dot and dash slightly, so the signal stays narrow.
	</p>
	<p>
		Digital data signals that jump between a few fixed levels are not sine waves either, and their sharp steps need filtering for the same reason.
	</p>
	<h3>The frequencies in a voice</h3>
	<p>
		A young, healthy ear hears from about <b>20 Hz</b> (a deep rumble) to about <b>20 kHz</b> (a faint whine). Speech uses less: what matters most
		for understanding the words sits between about <b>300 Hz and 2.7 kHz</b> (you will often see it rounded to 300 Hz–3 kHz). That is why voice
		modes such as <Abbr t="SSB" /> send only that slice, less than 3 kHz wide. The voice sounds a bit thin, like a phone call, but it is perfectly
		clear and the signal stays narrow, so more stations fit on a band.
	</p>
	<Drill title="Why exactly odd harmonics for a square wave?">
		<p>
			A square wave is symmetrical: the second half of each cycle is an exact upside-down copy of the first half. Odd harmonics (3rd, 5th…) flip
			over in step with the fundamental every half cycle, so they keep that symmetry. Even harmonics (2nd, 4th…) do not flip, so they would make
			the top and bottom halves different. A sawtooth isn't symmetrical like that, so it needs every harmonic.
		</p>
	</Drill>
	<Check qid="ds-square-harmonics" />
</Block>

<Block id="domains" title="Two ways to look at a signal" gist="The time domain shows a signal changing over time; the frequency domain shows which frequencies are in it. The FFT turns one into the other." ref="§6.2.1–6.2.2">
	<p>There are two completely different ways to draw the same signal:</p>
	<ul>
		<li>
			<b>Time domain</b>: voltage up the side, time along the bottom. This is what an oscilloscope shows: the wave wiggling as time passes.
		</li>
		<li>
			<b>Frequency domain</b>: strength up the side, <i>frequency</i> along the bottom. This is a <b>spectrum</b>. Each sine wave hidden in the
			signal becomes one spike: its position is the frequency, its height is the amplitude.
		</li>
	</ul>
	<div class="fig">{@html timeFig}{@html spectrumFig}</div>
	<p>
		Both pictures above show the <i>same</i> one second of signal: a 2 Hz sine of size 3 added to a 9 Hz sine of size 1. In the time view you
		have to squint to see the two ingredients. In the frequency view they are obvious.
	</p>
	<Callout kind="analogy">
		<p>
			Play a chord on a piano and record it: the microphone voltage is a complicated wiggle (time domain). A musician listening says “C, E and
			G”: which notes, and how loud (frequency domain). Same sound, two descriptions.
		</p>
	</Callout>
	<p>
		The maths that turns a time-domain signal into its spectrum is the <b>Fourier transform</b>, named after the French mathematician Joseph
		Fourier. It also works backwards: add the sine waves of a spectrum together and you get the original signal back.
	</p>
	<p>
		Computers use a quick version of it, the <b>fast Fourier transform</b> (<Abbr t="FFT" />). It works on a block of measurements (samples)
		taken from the signal, which you'll meet properly in “Snapshots of a wave” below. <Abbr t="FFT" text="FFTs" /> are everywhere: they draw the spectrum and waterfall
		on a modern radio, decode data signals, and run inside every phone.
	</p>
	<Widget id="mystery-tones" title="Find the hidden tones" challenge="Solve 3 mysteries: name every tone hiding in the signal.">
		<MysteryTones />
	</Widget>
	<Drill title="Filters without the FFT" level="rabbit">
		<p>
			Not every digital job needs a trip into the frequency domain. Digital filters called <Abbr t="FIR" /> and <Abbr t="IIR" /> work directly
			on the stream of samples in the time domain: each output number is a weighted mix of recent input numbers (and, for <Abbr t="IIR" />, recent outputs
			too). You'll meet filters properly in a later module.
		</p>
	</Drill>
	<Check qid="ds-two-tones" />
</Block>

<Block id="dsp" title="Radio by numbers" gist="DSP turns a signal into a stream of numbers, does maths on them, and can turn the result back into a signal." ref="§6.2">
	<p>
		For most of radio's history, every job inside a radio (filtering, tuning, demodulating) was done by real components: coils, capacitors,
		valves and transistors. <b>Digital signal processing</b> (<Abbr t="DSP" />) does those jobs with maths instead.
	</p>
	<div class="chain" role="img" aria-label="Microphone, then ADC, then DSP, then DAC, then loudspeaker">
		<span class="box">Microphone<small>sound → voltage</small></span><span class="arr">→</span>
		<span class="box dig"><Abbr t="ADC" /><small>voltage → numbers</small></span><span class="arr">→</span>
		<span class="box dig"><Abbr t="DSP" /><small>maths on numbers</small></span><span class="arr">→</span>
		<span class="box dig"><Abbr t="DAC" /><small>numbers → voltage</small></span><span class="arr">→</span>
		<span class="box">Loudspeaker<small>voltage → sound</small></span>
	</div>
	<p>
		An <b>analogue-to-digital converter</b> (<Abbr t="ADC" />) measures the voltage thousands or millions of times a second and turns each
		measurement into a number. A processor runs software on those numbers. A <b>digital-to-analogue converter</b> (<Abbr t="DAC" />) turns the
		results back into a voltage, for example for a loudspeaker. The output doesn't have to be sound: it can be a picture (a spectrum or waterfall)
		or text decoded from a data signal.
	</p>
	<p>You already use this every day. A music <Abbr t="CD" /> stores each second of each channel as 44 100 numbers. Your phone does <Abbr t="DSP" /> constantly.</p>
	<h3>What <Abbr t="DSP" /> does in a radio</h3>
	<ul>
		<li><b>Filters</b> with shapes no coil-and-capacitor filter could manage, narrowed or widened at the turn of a knob.</li>
		<li><b>Noise reduction</b>, and <b>notch filters</b> that find and remove an annoying whistle.</li>
		<li><b>Demodulation</b>: getting the voice or data back out of a radio signal, for every mode, in software.</li>
		<li><b>Displays</b>: spectrum and waterfall pictures of a whole band.</li>
	</ul>
	<p>
		<Abbr t="DSP" /> can work at different points in a radio: on the <b>audio</b> (<Abbr t="AF" />, audio frequency), on an <b>intermediate frequency</b>
		(<Abbr t="IF" />: a fixed in-between frequency that a radio converts signals to before filtering and processing them; classic receivers use
		for example 455 kHz or 10.7 MHz, while <Abbr t="DSP" /> radios usually pick a low <Abbr t="IF" /> of about 12 to 200 kHz), or even directly on the <b>radio frequency</b> (<Abbr t="RF" />) from the antenna. <Abbr t="DSP" /> working on <Abbr t="RF" /> or <Abbr t="IF" /> signals is the heart
		of software-defined radio, at the end of this module.
	</p>
	<Drill title="Why bother with numbers?">
		<p>
			Numbers don't drift when the shack warms up, and two radios running the same software behave identically. A filter that would need a
			dozen precision parts is a few lines of code. And a software update can add a new mode or a better noise reducer to a radio you already
			own.
		</p>
	</Drill>
	<Check qid="ds-dsp-numbers" />
	<Check qid="ds-dsp-where" label="Another check" />
</Block>

<Block id="sampling" title="Snapshots of a wave" gist="Sampling measures the voltage at regular instants. Sample more than twice per cycle of the highest frequency, or false signals (aliases) appear." ref="§6.3.1, 6.3.3–6.3.5">
	<p>
		An <Abbr t="ADC" /> does its job in two steps. The first is <b>sampling</b>: measuring the voltage at regular, very short intervals, like taking photos of
		a moving wave. How many samples it takes each second is the <b>sample rate</b>, counted in hertz (samples per second).
	</p>
	<Callout kind="analogy">
		<p>
			A film is a series of still photos, usually 24 a second. That is plenty for people walking. But in car adverts the wheels sometimes seem to
			turn slowly <i>backwards</i>: the spokes move almost a full gap between frames, so the camera catches them in the wrong place. The film
			is too slow for the spokes. Sampling a wave too slowly fails in exactly the same way.
		</p>
	</Callout>
	<p>
		How fast is fast enough? The rule, worked out by Harry Nyquist and Claude Shannon in the 20th century, is that you need <b>at least two
		samples for every cycle</b> of the highest frequency in the signal (and in practice a little more):
	</p>
	<Formula block tex={'f_s \\geq 2 \\times f_{\\text{max}}'} label="the minimum sampling rate" />
	<p>
		So to capture everything up to 20 kHz (all of human hearing) you need at least 40 000 samples a second. A <Abbr t="CD" /> uses 44 100. Looked at the other
		way round, an <Abbr t="ADC" /> can capture frequencies up to <b>half its sample rate</b>:
	</p>
	<Formula block tex={'f_{\\text{max}} = \\frac{f_s}{2}'} symbols={CAPTURE} />
	<p>
		Break the rule and the samples fit a <i>different, lower</i> wave, a frequency that was never there. That false signal is an <b>alias</b>.
		Once it is in the numbers, no software can tell it from a real signal. So every <Abbr t="ADC" /> has an <b>anti-aliasing filter</b> in front of it: a
		low-pass filter that blocks everything above half the sample rate <i>before</i> sampling.
	</p>
	<Widget id="sampler" title="Sample a wave" challenge="Complete all three missions.">
		<Sampler />
	</Widget>
	<Callout kind="exam">
		<p>
			The <b>minimum sampling rate</b> is <b>twice the highest frequency</b> in the signal. Highest frequency 5 kHz → at least 10 kHz. Sample
			rate 48 kHz → frequencies up to 24 kHz.
		</p>
	</Callout>
	<h3>Oversampling</h3>
	<p>
		In theory, a bit more than twice is enough. Real designs usually sample faster still: <b>oversampling</b>. It gives the anti-aliasing filter
		room to roll off gently instead of needing an impossibly sharp cut, and it spreads rounding errors and noise more thinly. The benefit levels
		off, though, so there's no point sampling endlessly faster.
	</p>
	<Drill title="Nyquist rate or Nyquist frequency?" level="rabbit">
		<p>
			Two names that are easy to mix up. The <b>Nyquist rate</b> is the minimum sampling rate for a given signal: twice its highest frequency.
			The <b>Nyquist frequency</b> is a property of an <Abbr t="ADC" />: half its sample rate, the highest frequency it can capture. A 40 kHz <Abbr t="ADC" /> has a
			Nyquist frequency of 20 kHz. For the exam, know the minimum sampling rate.
		</p>
		<p>
			A sample isn't a number yet, by the way: it's a voltage briefly held on a tiny capacitor while the next step measures it. And because
			that grab takes a tiny but real time, a little extra error creeps in, another reason designers like to oversample.
		</p>
	</Drill>
	<Check qid="ds-nyquist-min" />
	<Check qid="ds-alias-what" label="Another check" />
</Block>

<Block id="quantisation" title="Rounding to the nearest step" gist="Each sample is rounded to one of a fixed set of levels. More bits mean finer steps, less noise and more dynamic range." ref="§6.3.2–6.3.3">
	<p>
		The second step inside an <Abbr t="ADC" /> is <b>quantisation</b>: rounding each sample to the nearest of a fixed set of levels, so it can be stored as a
		number.
	</p>
	<Callout kind="analogy">
		<p>
			Imagine measuring your friends' heights with a stick marked only every 10 cm. Everyone gets rounded to 150, 160 or 170 cm, and the
			differences between people of 166 and 174 cm vanish: both are written down as 170. A tape measure marked in millimetres would capture them. An
			<Abbr t="ADC" />’s levels are those
			markings.
		</p>
	</Callout>
	<p>
		The number of levels is set by the <b>resolution</b>, counted in <b>bits</b>. One bit can be 0 or 1: two levels. Every extra bit doubles the
		count:
	</p>
	<Formula block tex={'N = 2^{b}'} symbols={LEVELS} />
	<table class="mini">
		<thead><tr><th>Bits</th><th>1</th><th>2</th><th>3</th><th>8</th><th>12</th><th>14</th><th>16</th></tr></thead>
		<tbody><tr><th>Levels</th><td>2</td><td>4</td><td>8</td><td>256</td><td>4 096</td><td>16 384</td><td>65 536</td></tr></tbody>
	</table>
	<p>Rounding leaves small errors in every sample. They sound like a faint hiss: <b>quantisation noise</b>. More bits mean smaller steps and less of it.</p>
	<p>
		Something else matters too: the levels stop at a top and a bottom. A signal bigger than the top level gets its peaks chopped flat:
		<b>clipping</b>, which badly distorts it. Many <Abbr t="SDR" text="SDRs" /> light an overload warning when it happens. The span from the weakest signal the <Abbr t="ADC" /> can
		still see above its own noise to the strongest it can take without clipping is its <b>dynamic range</b>, and more bits give more of it. They also
		give a better <b>signal-to-noise ratio</b> (<Abbr t="SNR" />): the wanted signal stands further above the noise.
	</p>
	<Widget id="quantiser" title="Squeeze a wave into levels" challenge="Complete all three missions.">
		<Quantiser />
	</Widget>
	<h3>Two separate qualities</h3>
	<p>
		The <b>sample rate</b> decides <i>which frequencies</i> an <Abbr t="ADC" /> can handle (up to half the rate): its <b>bandwidth</b>. The <b>resolution</b> decides <i>how
		finely</i> each sample is measured, and so its noise and dynamic range. They're independent: a converter can be very fast but coarse, or
		slow but very fine. Cheap stick-sized <Abbr t="SDR" /> dongles often use 8 bits; good <Abbr t="HF" /> transceivers use 14 or 16.
	</p>
	<Drill title="About 6 dB per bit">
		<p>
			Each extra bit roughly doubles the ratio between the biggest signal and the rounding noise. In the units you'll meet in the Decibels
			module, that is about <b>6 <Abbr t="dB" /> per bit</b>, so a 16-bit converter has about 48 dB more range than an 8-bit one.
		</p>
	</Drill>
	<Check qid="ds-levels" />
</Block>

<Block id="dac" title="Back to analogue" gist="A DAC turns numbers back into voltages and a reconstruction filter smooths the steps. DDS uses an NCO and a DAC to make any wave from numbers." ref="§6.4">
	<p>
		A <Abbr t="DAC" /> does the reverse of an <Abbr t="ADC" />: it takes each number and outputs the matching voltage, holding it until the next number
		arrives. The raw result is a <b>staircase</b>. Those sharp steps are high-frequency junk (remember: sharp edges mean high harmonics), so a
		low-pass <b>reconstruction filter</b> after the <Abbr t="DAC" /> removes everything above half the sample rate and leaves a smooth wave.
	</p>
	<Callout kind="memory">
		<p>Two filters, one rule: <b>anti-aliasing</b> filter <i>before</i> the <Abbr t="ADC" />, <b>reconstruction</b> filter <i>after</i> the <Abbr t="DAC" />. Both are analogue low-pass filters set to half the sample rate.</p>
	</Callout>
	<h3>Direct digital synthesis</h3>
	<p>
		A radio constantly needs to <i>make</i> signals: a carrier to transmit, or the steady signal a receiver uses to shift incoming stations to
		its <Abbr t="IF" /> (its <i>local oscillator</i>, which you'll meet properly in the Receivers module). <b>Direct digital synthesis</b>
		(<Abbr t="DDS" />) makes them from numbers. It has three parts:
	</p>
	<ul>
		<li>
			a <b>numerically controlled oscillator</b> (<Abbr t="NCO" />): logic that works out, for each tick of a very precise clock, the value the
			wanted wave should have at that instant;
		</li>
		<li>a <b><Abbr t="DAC" /></b> that turns each value into a voltage;</li>
		<li>a <b>reconstruction filter</b> that smooths the steps.</li>
	</ul>
	<Callout kind="analogy">
		<p>
			A player piano: the paper roll holds the music as holes (the numbers), a motor turns the roll at a perfectly steady speed (the clock), the
			mechanism reads which keys to press at each moment (the <Abbr t="NCO" />), and the piano strings make the actual sound (the <Abbr t="DAC" />).
		</p>
	</Callout>
	<p>
		Change one number and the frequency changes instantly and exactly: no knobs to drift. The catch: the output can only be as steady as the
		<b>reference clock</b>, usually a quartz crystal oscillator (a tiny slice of quartz that vibrates at one very exact frequency; see
		<a href="/learn/resonance#oscillators">Oscillators</a>). Any wobble (jitter) in the clock shows up as noise on the signal.
	</p>
	<Widget id="dsp-chain" title="Follow a voice through the chain" challenge="Complete all three missions.">
		<DspChain />
	</Widget>
	<Check qid="ds-dds-parts" />
</Block>

<Block id="sdr" title="Software-defined radio" gist="An SDR samples the radio signal itself and does tuning, filtering and demodulation in software. Some jobs still need real hardware." ref="§6.5">
	<p>
		A <b>software-defined radio</b> (<Abbr t="SDR" />) puts everything from this module together. Instead of sampling just the audio, it samples
		the <i>radio</i> signal (or a lower <Abbr t="IF" /> made from it) and does the radio's work in software: choosing the frequency, filtering,
		demodulating, cleaning up, drawing displays. To transmit, software creates the modulated signal and a <Abbr t="DAC" /> or <Abbr t="DDS" />
		turns it into real <Abbr t="RF" />.
	</p>
	<p>
		The processor can be an ordinary computer, the chip inside the radio, or an <Abbr t="FPGA" />: a chip whose logic can be rewired for fast
		maths such as <Abbr t="FFT" text="FFTs" />. An <Abbr t="SDR" /> can be as small as a memory stick or as big as a top-end transceiver.
	</p>
	<h3>What software still can't do</h3>
	<ul>
		<li><b>Make power.</b> The final amplifier that drives 100 W into an antenna is real hardware.</li>
		<li>
			<b>Protect the <Abbr t="ADC" />.</b> A very strong signal on another band could overload (clip) the <Abbr t="ADC" /> before software ever sees it, and anything above
			half the sample rate would alias. Filters in front of the <Abbr t="ADC" /> must be analogue.
		</li>
		<li><b>Smooth the <Abbr t="DAC" />.</b> The reconstruction filter is analogue too.</li>
	</ul>
	<h3>Seeing a whole band at once</h3>
	<p>
		An ordinary receiver listens to one frequency. A <b>broadband</b> <Abbr t="SDR" /> digitises a whole slice of spectrum at once, and an <Abbr t="FFT" /> turns it into a
		live picture of every signal on the band. A <b>waterfall</b> stacks those pictures: frequency runs across, each new line appears at the top
		and older lines slide down, and brightness shows strength. Even very cheap <Abbr t="SDR" text="SDRs" /> do this well, because a picture doesn't need hi-fi quality.
	</p>
	<p>
		You met the main modes (<Abbr t="CW" />, <Abbr t="AM" /> and <Abbr t="SSB" />) in <a href="/learn/regulations#emissions">Emissions</a>, and the Modulation module explains them in
		depth. Here is how they look on a waterfall:
	</p>
	<table class="looks">
		<tbody>
			<tr><th><Abbr t="CW" /> (Morse)</th><td>one thin line that keeps breaking on and off</td></tr>
			<tr><th><Abbr t="SSB" /> voice</th><td>a band about 3 kHz wide that flickers with the speech</td></tr>
			<tr><th>Data modes</th><td>neat groups of narrow tones that start and stop together</td></tr>
			<tr><th><Abbr t="AM" /> broadcast</th><td>a steady carrier line with fuzzy sidebands on both sides</td></tr>
		</tbody>
	</table>
	<Widget id="waterfall" title="Read the waterfall" challenge="Identify all four kinds of signal on the band.">
		<Waterfall />
	</Widget>
	<h3>Two ways to build one</h3>
	<p>
		<b>Fully digital (direct sampling).</b> After some analogue filtering, the <Abbr t="ADC" /> samples the <Abbr t="RF" /> from the antenna directly; everything after it
		is software. On transmit, the <Abbr t="DSP" /> makes the signal and <Abbr t="DDS" /> creates it at the final frequency. This works well on <Abbr t="HF" /> (the
		short-wave bands, 3 to 30 MHz): up to 30 MHz needs a bit over 60 million samples a second. On the 2 m band (144 MHz) you'd need more than
		288 million, and <Abbr t="ADC" text="ADCs" /> that fast with enough bits are still difficult and expensive, so designs for <Abbr t="VHF" /> (30 to 300 MHz) and
		<Abbr t="UHF" /> (300 MHz to 3 GHz) are more of a compromise. The bands get their names properly in
		<a href="/learn/radio-waves#bands">Radio Waves &amp; the Spectrum</a>.
	</p>
	<p>
		<b>Hybrid.</b> Traditional analogue circuits (a <i>mixer</i>, which shifts a signal to a new frequency; more in the Receivers module) first
		convert the signal down to a low <Abbr t="IF" />, and the <Abbr t="DSP" /> takes over from there. A low <Abbr t="IF" /> can be
		sampled slowly, so an affordable <Abbr t="ADC" /> can have lots of bits and therefore excellent dynamic range. The <Abbr t="DSP" /> still demodulates every mode, so
		one receiver handles them all. Transmitting works the same way in reverse: <Abbr t="DSP" /> makes the signal at a low <Abbr t="IF" /> and analogue mixing moves it up
		to the final frequency.
	</p>
	<Callout kind="tip">
		<p>
			Commercial transceivers began using <Abbr t="DSP" /> in hybrid designs around 1995, and all-analogue ones have not been made since about
			2005. New radios do essentially all modulation and demodulation digitally, and many modern <Abbr t="HF" /> rigs now sample directly. You can
			try an <Abbr t="SDR" /> without owning one: search for “WebSDR” and tune a
			receiver somewhere in the world from your browser.
		</p>
	</Callout>
	<Callout kind="warn">
		<p>
			An older radio with <Abbr t="DSP" /> noise reduction on its audio output is <b>not</b> an <Abbr t="SDR" />. Its <Abbr t="DSP" /> never touches the radio or <Abbr t="IF" /> signal; it only
			polishes the sound afterwards.
		</p>
	</Callout>
	<Check qid="ds-sdr-analogue" />
	<Check qid="ds-vhf-hard" label="Another check" />
</Block>

<style>
	.fig {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		justify-content: center;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.75rem;
		margin: 0.75rem 0;
	}
	.chain {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.35rem;
		justify-content: center;
		margin: 0.9rem 0;
	}
	.box {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 0.45rem 0.7rem;
		border: 1.5px solid var(--line-strong);
		border-radius: 8px;
		background: var(--surface);
		font-weight: 700;
		font-size: 0.9rem;
	}
	.box.dig {
		background: var(--info-soft);
	}
	.box small {
		font-weight: 400;
		font-size: 0.72rem;
		color: var(--muted);
	}
	.arr {
		color: var(--muted);
		font-weight: 700;
	}
	.mini {
		font-size: 0.88rem;
		margin: 0.5rem 0 0.75rem;
	}
	.mini td,
	.mini th {
		text-align: center;
		padding: 0.2rem 0.55rem;
	}
	.looks th {
		text-align: left;
		white-space: nowrap;
		padding-right: 1rem;
		vertical-align: top;
	}
	.looks td {
		padding: 0.15rem 0;
	}
</style>
