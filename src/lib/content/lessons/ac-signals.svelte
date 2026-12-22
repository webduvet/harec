<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import SineWheel from '#lib/widgets/SineWheel.svelte';
	import ScopeLab from '#lib/widgets/ScopeLab.svelte';
	import WaveRuler from '#lib/widgets/WaveRuler.svelte';
	import RmsMatch from '#lib/widgets/RmsMatch.svelte';
	import PhaseMixer from '#lib/widgets/PhaseMixer.svelte';
	import HarmonicHunter from '#lib/widgets/HarmonicHunter.svelte';
	import CarrierPreview from '#lib/widgets/CarrierPreview.svelte';
	import { readingsSvg, wavesSvg, WAVE_A, WAVE_B } from '#lib/waves/wave';

	const INSTANT = { v: { sym: 'v', name: 'Instantaneous voltage: the voltage at this exact moment', unit: 'volts (V)' } };
	const IN_MHZ = {
		f: { sym: 'f', name: 'Frequency, in megahertz', unit: 'MHz' },
		lambda: { sym: 'λ (lambda)', name: 'Wavelength', unit: 'metres (m)' }
	};
	const PHASE = {
		theta: { sym: 'θ', name: 'Phase difference', unit: 'degrees (°)' },
		t: { sym: 't', name: 'Time shift between the two waves', unit: 'seconds (s)' }
	};
	const HARM = { n: { sym: 'n', name: 'Harmonic number: 2 for the 2nd harmonic, 3 for the 3rd…', unit: 'a plain number' } };
	const readings = readingsSvg();
	const harmonicFig = wavesSvg(
		[
			{ stroke: WAVE_A, label: '1st' },
			{ stroke: WAVE_B, cycles: 2, dash: '8 5', label: '2nd', amp: 0.7 }
		],
		{ cycles: 1, width: 460, height: 160, label: 'A fundamental and its second harmonic, which fits two cycles into the same time' }
	);
</script>

<Block id="ac-dc" title="Back and forth: AC" gist="DC flows one way. AC keeps reversing, smoothly and regularly, many times a second." ref="§5">
	<p>
		You met <Abbr t="DC" /> and <Abbr t="AC" /> in <a href="/learn/electricity#current">Current</a>. The current from a battery always flows the
		same way round the circuit: that is <Abbr t="DC" />, direct current. <b>Alternating current</b> (<Abbr t="AC" />) keeps swapping direction: one way, then the other,
		then back again, over and over.
	</p>
	<Callout kind="analogy">
		<p>
			Think of a saw. The blade only moves back and forth and ends up exactly where it started, but it cuts on every stroke. With <Abbr t="AC" /> the electrons
			in the wire only shuffle back and forth a tiny distance, yet they deliver energy all the time.
		</p>
	</Callout>
	<p><Abbr t="AC" /> is everywhere in radio:</p>
	<ul>
		<li><b>The mains</b> in your house is <Abbr t="AC" />.</li>
		<li><b>Sound</b> from a microphone becomes an <Abbr t="AC" /> voltage that copies the vibration of the air.</li>
		<li>
			<b>Every radio signal</b> is <Abbr t="AC" />: the current in a transmitting antenna reverses millions of times a second. That is what makes it radiate.
		</li>
	</ul>
	<p>
		The <Abbr t="AC" /> we care about is not random: it changes in a smooth, perfectly regular pattern called a <b>sine wave</b>. The rest of this module is
		about that shape and the numbers that describe it.
	</p>
	<Check qid="ac-what-is-ac" />
</Block>

<Block id="sine" title="The sine wave" gist="Follow a point round a turning wheel and plot its height: that is a sine wave. One turn = one cycle = 360°." ref="§5.1, 5.1.1, 5.1.4">
	<p>
		Paint a dot on the rim of a wheel and turn it steadily. Watch only how high the dot is: it rises, slows at the top, falls, slows at the bottom
		and rises again. Plot that height against time and you get a <b>sine wave</b>. It is not just a picture: the simplest generator is a coil
		turning in a magnetic field, and its voltage follows exactly this pattern.
	</p>
	<p>
		Because one turn of the wheel is one <span class="key">cycle</span>, we measure how far through the cycle we are in degrees: <b>0°</b> start
		at zero, <b>90°</b> positive peak, <b>180°</b> back to zero, <b>270°</b> negative peak, <b>360°</b> back to the start, and the next cycle
		begins.
	</p>
	<ul>
		<li>
			The <b>amplitude</b>, or <b>peak</b> voltage (V<sub>pk</sub>, also written V<sub>max</sub>), is the highest the wave goes.
		</li>
		<li>
			A <b>negative</b> voltage is just as strong a push, in the <b>other direction</b>. −10 V means the current is flowing the other way round.
		</li>
		<li>The voltage at any one moment is the <b>instantaneous value</b>:</li>
	</ul>
	<Formula block tex={'v = V_{\\text{pk}} \\times \\sin\\theta'} symbols={INSTANT} />
	<Widget id="sine-wheel" title="Turn the wheel" challenge="Complete all four missions.">
		<SineWheel />
	</Widget>
	<Drill title="Handy sine values (no calculator needed)">
		<table class="mini">
			<thead><tr><th>Angle</th><th>0°</th><th>30°</th><th>90°</th><th>150°</th><th>180°</th><th>210°</th><th>270°</th><th>330°</th></tr></thead>
			<tbody><tr><th>sin</th><td>0</td><td>0.5</td><td>1</td><td>0.5</td><td>0</td><td>−0.5</td><td>−1</td><td>−0.5</td></tr></tbody>
		</table>
		<p class="small">So a 20 V peak sine is at 20 × 0.5 = 10 V at 30°, and at −20 V at 270°.</p>
	</Drill>
	<Check qid="ac-instantaneous" />
</Block>

<Block id="frequency" title="Period and frequency" gist="Period T is how long one cycle takes. Frequency f is how many cycles fit in one second. f = 1/T." ref="§5.1.2">
	<p>
		The <b>period</b> (T) is the time one complete cycle takes, in seconds. Radio signals repeat so fast that it is handier to count how many
		cycles happen in one second instead. That is the <b>frequency</b> (f), measured in <b>hertz</b> (Hz): 1 Hz is one cycle per second.
	</p>
	<Formula block tex={'f = \\frac{1}{T} \\qquad\\qquad T = \\frac{1}{f}'} />
	<table class="feel">
		<thead><tr><th>Frequency</th><th>What it is</th><th>One cycle lasts</th></tr></thead>
		<tbody>
			<tr><td class="mono">50 Hz</td><td>The mains in Europe</td><td class="mono">20 ms</td></tr>
			<tr><td class="mono">440 Hz</td><td>The note A that orchestras tune to</td><td class="mono">2.3 ms</td></tr>
			<tr><td class="mono">15 kHz</td><td>A very high whine that many older people can no longer hear</td><td class="mono">67 µs</td></tr>
			<tr><td class="mono">14 MHz</td><td>The 20 m amateur band: 14 million cycles a second</td><td class="mono">71 ns</td></tr>
			<tr><td class="mono">145 MHz</td><td>The 2 m band, used by handheld radios</td><td class="mono">6.9 ns</td></tr>
			<tr><td class="mono">2.4 GHz</td><td>Wi-Fi and your microwave oven</td><td class="mono">0.4 ns</td></tr>
		</tbody>
	</table>
	<Callout kind="warn">
		<p>
			Convert to plain seconds and hertz before you flip: a period of 2 ms is 0.002 s, so f = 1 ÷ 0.002 = 500 Hz. Then pick a tidy prefix for the
			answer.
		</p>
	</Callout>
	<p>
		The tool that lets you <i>see</i> a signal is the <b>oscilloscope</b>. It draws voltage up the screen against time across it, on a grid of
		squares called <span class="key">divisions</span> (<Abbr t="DIV" /> for short). Two knobs set the scale: <b><Abbr t="DIV" text="TIME/DIV" /></b> says how much time each square across is
		worth, and <b><Abbr t="DIV" text="VOLTS/DIV" /></b> how many volts each square up is worth.
	</p>
	<Widget id="scope-lab" title="Read the oscilloscope" challenge="Measure 3 signals on your own: period, frequency and peak voltage.">
		<ScopeLab />
	</Widget>
	<Check qid="ac-period-to-f" />
</Block>

<Block id="wavelength" title="Wavelength" gist="During one cycle a radio wave travels a fixed distance: its wavelength. λ = 300 ÷ f, with f in MHz." ref="§5.1.3">
	<p>
		A radio wave races away from the antenna at the speed of light, about <b>300 000 km every second</b>. During one cycle it covers a fixed
		distance: the <b>wavelength</b>, written λ (the Greek letter lambda). You can measure it between any two matching points one cycle apart,
		for example from crest to crest.
	</p>
	<Formula block tex={'\\lambda = \\frac{c}{f}'} />
	<p>
		The speed of light c is 300 000 000 m/s, and radio frequencies are usually given in MHz (millions of hertz). The millions cancel, which
		leaves a formula you can do in your head:
	</p>
	<Formula block tex={'\\lambda = \\frac{300}{f} \\qquad\\qquad f = \\frac{300}{\\lambda}'} symbols={IN_MHZ} label="f in MHz, λ in metres" />
	<div class="examples">
		<div class="card flat"><p class="eyebrow">Frequency → wavelength</p><p class="mono">50 MHz: 300 ÷ 50 = <b>6 m</b></p></div>
		<div class="card flat"><p class="eyebrow">Wavelength → frequency</p><p class="mono">2 m: 300 ÷ 2 = <b>150 MHz</b></p></div>
	</div>
	<p>
		This is why amateur bands have names in metres. 14 MHz has a wavelength of about 21 m, so its band is called the <b>20 m band</b>. The 2 m band
		is around 145 MHz, and the 70 cm band around 435 MHz. Higher frequency means a shorter wave.
	</p>
	<Callout kind="exam">
		<p>Frequency given in kHz? Convert to MHz first: 1500 kHz = 1.5 MHz, so λ = 300 ÷ 1.5 = 200 m (not 0.2 m).</p>
	</Callout>
	<Widget id="wave-ruler" title="How long is a wave?" challenge="Complete all three missions.">
		<WaveRuler />
	</Widget>
	<Drill title="Time along the bottom, or distance?">
		<p>
			Draw a wave with <b>time</b> along the bottom and the distance between crests is the <b>period</b>. Draw it with <b>distance</b> along the
			bottom (a snapshot of the wave spread out in space) and the same shape shows the <b>wavelength</b>. Same wave, two ways of looking at it.
		</p>
		<p class="small muted">
			Fun fact: mains at 50 Hz has a wavelength of 300 000 000 ÷ 50 = 6 000 000 m, which is 6000 km, about the distance from Dublin to Dubai.
		</p>
	</Drill>
	<Check qid="ac-f-to-lambda" />
	<Check qid="ac-which-band" label="Name that band" />
</Block>

<Block id="rms" title="Peak, peak-to-peak and rms" gist="Peak is the top of the wave, peak-to-peak is top to bottom, and rms is the DC that would make the same heat: 0.707 × peak." ref="§5.1.4–5.1.5">
	<p>
		An <Abbr t="AC" /> voltage never sits still, so which number do you use in a calculation? Not the average: over a whole cycle the positive half and the
		negative half cancel, so the average is <b>zero</b>. Yet a toaster on <Abbr t="AC" /> certainly gets hot! We need a better way to describe it.
	</p>
	<div class="fig">{@html readings}</div>
	<ul>
		<li><b>Peak</b> (V<sub>pk</sub>): from zero up to the top of the wave.</li>
		<li><b>Peak-to-peak</b> (V<sub>pp</sub>): from the very bottom to the very top, twice the peak. Easy to read on an oscilloscope.</li>
		<li>
			<b><Abbr t="rms" /></b> (V<sub><Abbr t="rms" /></sub>): the <b><Abbr t="DC" /> voltage that would produce the same heat</b> in a resistor. This is the useful one.
		</li>
	</ul>
	<Widget id="rms-match" title="Match the heat" challenge="Match the DC lamp to two different AC signals.">
		<RmsMatch />
	</Widget>
	<p>For any sine wave, the numbers are always in the same ratio:</p>
	<Formula block tex={'V_{\\text{rms}} = 0.707 \\times V_{\\text{pk}} \\qquad\\qquad V_{\\text{pk}} = 1.414 \\times V_{\\text{rms}}'} />
	<Formula block tex={'V_{\\text{pp}} = 2 \\times V_{\\text{pk}} = 2.828 \\times V_{\\text{rms}}'} />
	<p>
		The <Abbr t="rms" /> value is what an ordinary <Abbr t="AC" /> voltmeter shows. And because <Abbr t="rms" /> is the <Abbr t="DC" />-equivalent, the
		<Abbr t="DC" /> formulas you know for resistors (such as <a href="/learn/electricity#power">P = V²/R</a>) work for <Abbr t="AC" /> too, as long as
		you feed them <Abbr t="rms" /> values:
	</p>
	<Formula block tex={'P = \\frac{V_{\\text{rms}}^2}{R}'} />
	<div class="card flat example">
		<p class="eyebrow">Example</p>
		<p>
			A signal with a 50 V peak goes into a 50 Ω dummy load (the big resistor from
			<a href="/learn/resistors#resistor">Kinds of resistor</a>). V<sub><Abbr t="rms" /></sub> = 0.707 × 50 = 35.35 V. P = 35.35 × 35.35 ÷ 50 = <b>25 W</b>.
			Plugging in the peak instead would give 50 W, twice too much.
		</p>
	</div>
	<Callout kind="memory">
		<p>
			0.707 and 1.414 are a pair: one undoes the other. Peak → <Abbr t="rms" />, multiply by 0.707 (gets smaller). <Abbr t="rms" /> → peak, multiply by 1.414 (gets
			bigger). Peak-to-peak is simply double the peak.
		</p>
	</Callout>
	<Drill title="Don't mix it up: the half-cycle average">
		<p>
			Averaged over just <i>one half</i> of a cycle (all positive), a sine wave comes to <b>0.636 × peak</b>. That is a different thing from <Abbr t="rms" />
			(0.707 × peak), and it is not the heating value.
		</p>
		<Formula block tex={'V_{\\text{avg}} = 0.636 \\times V_{\\text{pk}}'} />
	</Drill>
	<Drill title="Why exactly 0.707?" level="rabbit">
		<p>
			Heat depends on voltage <i>squared</i> (P = V² ÷ R), so negative halves heat just as well as positive ones. If you <b>square</b> a sine wave
			and take its <b>mean</b>, you get exactly half of the peak squared. Take the square <b>root</b> to get back to volts: √½ = 0.707. Root of
			the mean of the square: <b>r.m.s.</b>, or <Abbr t="rms" />. The graph in the widget above shows exactly this: the heat curve averages to half its peak.
		</p>
	</Drill>
	<Check qid="ac-rms-power" />
</Block>

<Block id="mains" title="The mains supply" gist="230 V rms at 50 Hz in Europe: about 325 V peak, 650 V peak-to-peak, 20 ms per cycle." ref="§5.2">
	<p>The most familiar <Abbr t="AC" /> of all is the mains. Here are its numbers, worked out with the rules above:</p>
	<table class="feel">
		<tbody>
			<tr><th><Abbr t="rms" /> voltage</th><td class="mono">230 V</td><td>what the label on the socket means</td></tr>
			<tr><th>Peak voltage</th><td class="mono">1.414 × 230 ≈ 325 V</td><td>reached twice every cycle</td></tr>
			<tr><th>Peak-to-peak</th><td class="mono">2.828 × 230 ≈ 650 V</td><td>top to bottom</td></tr>
			<tr><th>Frequency</th><td class="mono">50 Hz</td><td>50 full cycles a second</td></tr>
			<tr><th>Period</th><td class="mono">1 ÷ 50 = 20 ms</td><td></td></tr>
		</tbody>
	</table>
	<Callout kind="ireland">
		<p>Irish and UK sockets supply 230 V at 50 Hz, like the rest of Europe. North America uses about 120 V at 60 Hz.</p>
	</Callout>
	<Callout kind="warn">
		<p>
			Anything connected to the mains, such as cables, switches or capacitors in a power supply, must survive the <b>peak</b> of 325 V, not just
			230 V. Mains voltage can kill: the Safety module covers how to work safely.
		</p>
	</Callout>
	<Check qid="ac-mains-peak" />
</Block>

<Block id="phase" title="Phase" gist="Two waves of the same frequency can be shifted in time. That shift, in degrees, is the phase difference. The earlier one leads." ref="§5.3">
	<Callout kind="analogy">
		<p>
			Two runners lap a circular track at exactly the same speed, but one started a quarter-lap ahead. They will always stay a quarter-lap, or
			90°, apart. The one ahead <b>leads</b>; the other <b>lags</b>.
		</p>
	</Callout>
	<p>
		Waves of the same frequency are just the same. If wave B reaches each peak a quarter of a cycle before wave A, then B <b>leads</b> A by 90°, and
		A <b>lags</b> B by 90°. Two special cases:
	</p>
	<ul>
		<li><b>In phase</b> (0°): the waves peak together. Added, they make a bigger wave.</li>
		<li>
			<b>Antiphase</b> (180°): one peaks while the other dips. If they are the same size, adding them gives <b>nothing</b>. Noise-cancelling
			headphones work exactly like this.
		</li>
	</ul>
	<p>To turn a phase difference into a time shift, take that fraction of the period:</p>
	<Formula block tex={'t = \\frac{\\theta}{360} \\times T'} symbols={PHASE} />
	<p class="small">For example, at 1 kHz (T = 1 ms) a 90° shift is a quarter of 1 ms = 0.25 ms.</p>
	<Widget id="phase-mixer" title="Shift the phase" challenge="Complete all four missions.">
		<PhaseMixer />
	</Widget>
	<p class="small muted">
		Phase comes back again and again: capacitors and coils shift current against voltage, and antennas can be combined in phase to beam a signal
		in one direction.
	</p>
	<Check qid="ac-phase-figure" />
</Block>

<Block id="harmonics" title="Harmonics" gist="Exact multiples of a frequency: 2×, 3×, 4×… A transmitter must keep them weak, or they cause interference on other frequencies." ref="§5.4">
	<p>
		A <b>harmonic</b> is a frequency that is an exact whole-number multiple of another. The original is the <b>fundamental</b>, also called the
		<b>1st harmonic</b>. Twice the frequency is the <b>2nd harmonic</b>, three times is the 3rd, and so on.
	</p>
	<Formula block tex={'f_n = n \\times f'} symbols={HARM} />
	<div class="fig">{@html harmonicFig}</div>
	<Callout kind="analogy">
		<p>
			Pluck a guitar string and it vibrates at its note and, more quietly, at 2×, 3×, 4× that frequency too. The mix of harmonics is why a guitar
			and a flute playing the same note still sound different.
		</p>
	</Callout>
	<p>
		In a transmitter, harmonics are bad news. Any slight distortion of the sine wave creates them, and they get radiated along with your signal.
		A 145 MHz signal’s 2nd harmonic at 290 MHz is outside every amateur band, on frequencies used by other services. Your licence (<a href="/learn/licence#technical">A well-engineered station</a>)
		makes you responsible for keeping harmonics very weak. The cure is a <b>low-pass filter</b>: it passes your signal and blocks everything above it.
	</p>
	<Widget id="harmonic-hunter" title="Harmonic hunter" challenge="Complete all three missions.">
		<HarmonicHunter />
	</Widget>
	<Drill title="Why are the old short-wave bands spaced like that?" level="rabbit">
		<p>
			Look at the classic short-wave, or <Abbr t="HF" />, bands: 3.5, 7, 14, 21 and 28 MHz. They are all harmonics of 3.5 MHz! When they were set up, transmitters had poor
			filters, so it helped if a station’s 2nd or 4th harmonic landed inside another amateur band instead of on someone else’s service.
		</p>
	</Drill>
	<Check qid="ac-harmonic-band" />
</Block>

<Block id="carrier" title="Carrying information" gist="A pure sine wave carries nothing but its own presence. Change it in step with voice or data and it becomes a carrier: that is modulation." ref="§5.5">
	<p>
		In <a href="/learn/regulations#emissions"><AbbrText text="ITU & CEPT Regulations" interactive={false} /></a> you saw a carrier being switched, dimmed and shifted to send
		information. Now you know what that carrier is: a sine wave. A perfect sine wave is the same, cycle after cycle. A receiver set for Morse or single sideband turns it into a steady whistle, which tells you only that someone is
		transmitting: no words, no call sign. Operators send a plain carrier for a moment while tuning up, but always identify afterwards.
	</p>
	<p>
		To send information, you change something about the wave in step with your voice or data. The sine wave becomes the <b>carrier</b>, and its
		frequency is what you set on the radio’s dial. Changing it is called <b>modulation</b>: switch it on and off (<Abbr t="CW" />, Morse), vary
		its strength (<Abbr t="AM" />) or vary its frequency (<Abbr t="FM" />). You met the carrier, <Abbr t="AM" />, <Abbr t="FM" /> and <Abbr t="SSB" /> in
		<a href="/learn/regulations#emissions">Emission designators</a>; the Modulation module goes deeper.
	</p>
	<Widget id="carrier-preview" title="What a carrier can carry">
		<CarrierPreview />
	</Widget>
	<Check qid="ac-carrier-info" />
</Block>

<style>
	.fig {
		display: flex;
		justify-content: center;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.75rem;
		margin: 0.75rem 0;
	}
	.examples {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
		margin: 0.75rem 0;
	}
	.examples .card,
	.example {
		padding: 0.75rem 0.9rem;
	}
	.examples p,
	.example p {
		margin: 0 0 0.3rem;
	}
	.example {
		margin: 0.75rem 0;
	}
	.feel td,
	.feel th {
		vertical-align: top;
	}
	.feel th {
		text-align: left;
		white-space: nowrap;
	}
	.mini {
		font-size: 0.88rem;
	}
	.mini td,
	.mini th {
		text-align: center;
		padding: 0.2rem 0.45rem;
	}
	@media (max-width: 640px) {
		.examples {
			grid-template-columns: 1fr;
		}
	}
</style>
