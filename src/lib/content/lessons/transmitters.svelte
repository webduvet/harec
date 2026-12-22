<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import DutyCycleLab from '#lib/widgets/transmitters/DutyCycleLab.svelte';
	import CwBench from '#lib/widgets/transmitters/CwBench.svelte';
	import SsbChain from '#lib/widgets/transmitters/SsbChain.svelte';
	import MultiplierChain from '#lib/widgets/transmitters/MultiplierChain.svelte';
	import DriveLevel from '#lib/widgets/transmitters/DriveLevel.svelte';
	import TxBuilder from '#lib/widgets/transmitters/TxBuilder.svelte';
	import { envelopeStripsHtml, DUTY_TABLE } from '#lib/waves/transmitters-power';
	import { diagramHtml } from '#lib/content/data/transmitters-diagrams';

	const PEP_V = {
		V_pk: { sym: 'V pk', name: 'Peak RF voltage at the highest crest of the envelope', unit: 'volts (V)' },
		R: { sym: 'R', name: 'Load resistance: usually a 50 Ω dummy load', unit: 'ohms (Ω)' }
	};
	const AVG = { P_avg: { sym: 'P avg', name: 'Average power over the time you choose', unit: 'watts (W)' } };
	const EFF = {
		eta: { sym: 'η (eta)', name: 'Efficiency: the share of the supply power that leaves as RF', unit: 'percent (%)' },
		P_out: { sym: 'P out', name: 'RF power out of the transmitter', unit: 'watts (W)' },
		P_DC: { sym: 'P DC', name: 'DC power taken from the supply: volts × amps', unit: 'watts (W)' },
		P_heat: { sym: 'P heat', name: 'Power turned into heat', unit: 'watts (W)' }
	};
	const CURRENT = {
		I: { sym: 'I', name: 'Current drawn from the supply', unit: 'amperes (A)' },
		P_DC: EFF.P_DC,
		V: { sym: 'V', name: 'Supply voltage, for example 13.8 V', unit: 'volts (V)' }
	};
	const MIX = {
		f_out: { sym: 'f out', name: 'Output frequency: where the signal goes on the air', unit: 'megahertz (MHz)' },
		f_IF: { sym: 'f IF', name: 'Intermediate frequency: the fixed frequency the SSB signal was made at', unit: 'megahertz (MHz)' }
	};
	const MULT = {
		f_out: MIX.f_out,
		n: { sym: 'n', name: 'Multiplication factor: which harmonic is kept. Stages in a row multiply their factors.', unit: 'a whole number' },
		f_osc: { sym: 'f osc', name: 'Oscillator frequency', unit: 'megahertz (MHz)' }
	};

	/** hover text for the emission codes (duty-cycle table and running text) */
	const CODES: Record<string, string> = {
		J3E: 'Emission code for SSB voice: single sideband with the carrier suppressed',
		A1A: 'Emission code for CW: a carrier keyed on and off, Morse read by ear',
		J2B: 'Emission code for data sent as audio tones into an SSB transmitter, read by machine',
		J2D: 'Emission code for general data (packets, for example) sent as audio tones into an SSB transmitter',
		F3E: 'Emission code for FM voice',
		'F1B, J2B…': 'Emission codes for data: F1B shifts the carrier’s frequency directly, J2B sends tones through an SSB transmitter',
		A3E: 'Emission code for AM voice with full carrier and both sidebands'
	};
	const strips = envelopeStripsHtml();
	const EFF_BARS = [
		{ cls: 'Class A', eta: 25, pin: 400 },
		{ cls: 'Class AB', eta: 50, pin: 200 },
		{ cls: 'Class C', eta: 80, pin: 125 }
	];
	const ssbFig = diagramHtml('ssb');
	const fmFig = diagramHtml('fm');
	const fullFig = diagramHtml('sdr-full');
	const hybridFig = diagramHtml('sdr-hybrid', { highlight: { id: 'conv', note: 'the difference' } });
</script>

<Block id="inside" title="Inside a transmitter" gist="Every transmitter does four jobs: make a steady wave, put your message on it, move it to the right frequency cleanly, and make it strong." ref="§12">
	<p>
		Your <b>radio rig</b> is all of your station’s equipment together. Its heart is usually a <b>transceiver</b>: a transmitter and a receiver
		built into one box, sharing the same tuning knob and display. Amateurs just call it “the radio”. This module opens up the transmitting half;
		the Receivers module does the other half.
	</p>
	<Callout kind="analogy">
		<p>
			Sending a signal is like posting a parcel. You need a sturdy box (a steady wave), you pack your message inside (modulation), you put the right
			address on it and trim off any loose packaging (move it to the right frequency, filter it), and a lorry carries it a long way (the power
			amplifier). Every block diagram in this module is a version of that.
		</p>
	</Callout>
	<div class="jobs" role="img" aria-label="The four jobs of a transmitter, from low power to high power: 1, make a wave (oscillator); 2, add the message (modulator or Morse key); 3, move it and clean it (mixer or multiplier, filters); 4, make it strong (driver, power amplifier); then the antenna.">
		<div class="job"><span class="n">1</span><b>Make a wave</b><span class="small">oscillator</span></div>
		<span class="arr" aria-hidden="true">→</span>
		<div class="job"><span class="n">2</span><b>Add the message</b><span class="small">modulator, or a Morse key</span></div>
		<span class="arr" aria-hidden="true">→</span>
		<div class="job"><span class="n">3</span><b>Move it and clean it</b><span class="small">mixer or multiplier, filters</span></div>
		<span class="arr" aria-hidden="true">→</span>
		<div class="job"><span class="n">4</span><b>Make it strong</b><span class="small">driver, power amplifier</span></div>
		<span class="arr" aria-hidden="true">→</span>
		<div class="job ant"><b>Antenna</b></div>
	</div>
	<p class="small muted scale">Left to right the power grows: thousandths of a watt at the oscillator, up to about 100 W out of the power amplifier.</p>
	<p>
		The last amplifier, the one that drives the antenna, is called the <b>final amplifier</b>, and its transistors (or, in old and very big
		amplifiers, valves) are <b>the finals</b>. They work hardest, get hottest and cost the most to replace, so you will hear a lot about keeping
		them happy.
	</p>
	<h3>Old diagrams, modern radios</h3>
	<p>
		Almost every radio sold since about 2005 does its modulating in software, with <Abbr t="DSP" /> (see
		<a href="/learn/dsp-sdr#dsp">Radio by numbers</a>). So why learn the classic <Abbr t="CW" />, <Abbr t="SSB" /> and <Abbr t="FM" /> diagrams?
	</p>
	<ul>
		<li>The exam draws them, often with one box left blank for you to fill in.</li>
		<li>Kits and home-built radios still follow them, stage for stage.</li>
		<li>
			Open up a modern software radio and you still find their hardware: mixers, filters and a power amplifier. Learn what each box is for
			here, and you will recognise it everywhere.
		</li>
	</ul>
	<Callout kind="tip">
		<p>
			Building is allowed! A <Abbr t="CEPT" /> amateur licence lets you build and use your own transmitters and receivers. Few radio services let
			their users do that.
		</p>
	</Callout>
	<Check qid="tx-jobs-match" />
</Block>

<Block id="power" title="PEP and average power" gist="Peak envelope power (PEP) is the power at the very top of the signal’s envelope. Power limits use PEP; the average depends on the mode." ref="§12.1">
	<Callout kind="analogy">
		<p>
			The volume meter in a music app jumps about during a song. Its highest jump and the average loudness are two different numbers, and both
			matter: the loudest moment decides whether the speaker crackles, the average decides how warm the amplifier gets. A radio signal is just
			the same.
		</p>
	</Callout>
	<p>
		Remember the <b>envelope</b> of an <Abbr t="AM" /> signal from <a href="/learn/modulation#am">AM and modulation depth</a>: the outline
		that joins the tops of the <Abbr t="RF" /> cycles. Some modes keep it perfectly flat; others make it rise and fall with your voice. Here
		are three signals from the same transmitter, all set to 100 W:
	</p>
	<div class="fig">{@html strips}</div>
	<h3>Peak envelope power</h3>
	<p>
		The <b><Abbr t="PEP" /></b> (peak envelope power) is the power at the <b>highest crest</b> of the envelope, worked out over <b>one whole <Abbr t="RF" />
		cycle</b> there. Why a whole cycle? Inside a single cycle the voltage swings from zero to its peak and back, so we use that cycle’s heating
		value, the <b><Abbr t="rms" /></b> voltage, exactly as in <a href="/learn/ac-signals#rms">Peak, peak-to-peak and rms</a>. Power limits are stated as <Abbr t="PEP" />.
	</p>
	<Formula block tex={'P_{\\text{PEP}} = \\frac{(0.707 \\times V_{\\text{pk}})^2}{R} = \\frac{V_{\\text{pk}}^2}{2R}'} symbols={PEP_V} />
	<div class="card flat example">
		<p class="eyebrow">Example</p>
		<p>
			An oscilloscope across a 50 Ω dummy load shows the highest crest of the envelope at 100 V peak. The <Abbr t="rms" /> value is 0.707 × 100 = 70.7 V, so
			<Abbr t="PEP" /> = 70.7 × 70.7 ÷ 50 = <b>100 W</b>. Squaring the 100 V peak directly would give 200 W: twice too much.
		</p>
	</div>
	<h3>Average power</h3>
	<p>
		The <b>average power</b> depends on the mode, and on how long you average over: a few seconds, or several minutes.
	</p>
	<ul>
		<li><b><Abbr t="FM" /></b> keeps its envelope flat at full power, so if you send without a break, its average equals its <Abbr t="PEP" />.</li>
		<li>
			<b><Abbr t="CW" /></b> is at full power only while the key is down, so the gaps between dots and dashes pull its average to about 40 %.
			<b><Abbr t="FSK" /></b> modes such as <Abbr t="RTTY" /> send one tone or the other the whole time, so their average equals their <Abbr t="PEP" />.
		</li>
		<li><b><Abbr t="SSB" /></b> follows your voice and touches <Abbr t="PEP" /> only on the loudest syllables, so its average is far below <Abbr t="PEP" />.</li>
	</ul>
	<p class="small muted">
		<Abbr t="AM" /> with its full carrier is a more complicated case, and we leave it out of the sums. Power is also often written in
		<Abbr t="dBW" />, decibels above 1 W (see <a href="/learn/decibels#dbw">dBW: decibels with an anchor</a>): 100 W = 20 dBW, 400 W = 26 dBW.
	</p>
	<Callout kind="ireland">
		<p>
			Irish power limits are stated as <b><Abbr t="PEP" /></b>, measured at the output of the transmitter, or of the amplifier if you use one, on almost every
			band. On most bands that limit is 400 W <Abbr t="PEP" /> (26 dBW); see <a href="/learn/bandplans#power-limits">Power limits</a>. The main exception is
			part of the 60 m band, where the limit is 15 W <Abbr t="EIRP" />: a figure that also counts the feeder loss and the antenna gain. To
			measure the <Abbr t="PEP" /> of an <Abbr t="SSB" /> transmitter the Irish way, feed its audio input with a steady <b>1 kHz tone</b>.
		</p>
	</Callout>
	<Callout kind="exam">
		<p><Abbr t="PEP" /> uses the <Abbr t="rms" /> voltage at the crest: (0.707 × V<sub>pk</sub>)² ÷ R. Squaring the raw peak voltage doubles the answer.</p>
	</Callout>
	<Drill title="Why a steady tone for measuring SSB?">
		<p>
			With speech, an <Abbr t="SSB" /> transmitter’s output dances up and down, and what a power meter shows depends on how fast its needle can follow. Feed it
			one steady tone instead and it sends one steady wave, just above the dial frequency (dial + 1 kHz on the upper sideband). Its envelope is
			flat, so average and <Abbr t="PEP" /> are the same and every meter agrees.
		</p>
	</Drill>
	<Check qid="tx-pep-from-volts" />
</Block>

<Block id="duty-cycle" title="Duty cycle: how hard the finals work" gist="The modulation duty cycle is how much of the time a mode runs at full power: about 20 % for SSB voice, 40 % for CW, 100 % for FM and RTTY." ref="§12.2">
	<Callout kind="analogy">
		<p>
			On its defrost setting, a microwave oven doesn’t run gently: it runs at full power, but only in bursts. On 30 % of the time, it delivers
			30 % of the heat. Same peak, lower average. A transmitter’s mode does exactly this to its final amplifier.
		</p>
	</Callout>
	<p>
		The <b>modulation duty cycle</b> is the share of the time a mode spends at full output power. It belongs to the <b>mode</b>, not to you:
		however you operate, <Abbr t="CW" /> is the same. Written as a decimal (40 % → 0.4) it is called the <b>duty factor</b>, or mode factor.
	</p>
	<table class="feel duty">
		<thead><tr><th>Mode</th><th>Designator</th><th>Modulation duty cycle</th></tr></thead>
		<tbody>
			{#each DUTY_TABLE as row (row.mode)}
				<tr><td><AbbrText text={row.mode} /></td><td class="mono"><abbr title={CODES[row.code]}>{row.code}</abbr></td><td>{row.duty}</td></tr>
			{/each}
		</tbody>
	</table>
	<p>Multiply the <Abbr t="PEP" /> by the duty factor and you have the average power while transmitting:</p>
	<Formula block tex={'P_{\\text{avg}} = P_{\\text{PEP}} \\times D_{\\text{mode}}'} symbols={AVG} />
	<p class="small">100 W <Abbr t="PEP" /> on <Abbr t="SSB" /> voice: 100 × 0.2 = <b>20 W</b> average. 100 W <Abbr t="PEP" /> on <Abbr t="RTTY" />: 100 × 1 = <b>100 W</b> average.</p>
	<h3>Why it matters: heat in the finals</h3>
	<p>
		The finals heat up with the <b>average</b> power, not the peak. That is why one radio can carry two power ratings. Turn to the data-modes
		page of a transceiver manual, or an add-on amplifier’s, and you will often read “about <b>half power</b> for <Abbr t="RTTY" /> and other continuous
		modes”: their average equals their <Abbr t="PEP" />, so the finals never get a rest. The same box runs its full rated <Abbr t="PEP" /> on <Abbr t="SSB" /> voice all evening,
		because speech averages only about a fifth of it. Ignore the data limit and the finals cook: the “heat in, heat out” problem of a resistor’s
		power rating (<a href="/learn/resistors#power-rating">Choosing a power rating</a>), only much more expensive.
	</p>
	<Widget id="duty-cycle-lab" title="Keep the finals cool" challenge="Complete all four missions.">
		<DutyCycleLab />
	</Widget>
	<h3>Why it matters: <Abbr t="RF" /> exposure</h3>
	<p>
		Safety limits for <Abbr t="RF" /> exposure (how much radio energy people near your antenna absorb) are based on <b>average</b> power over a set time,
		usually 6 minutes. The Safety module explains them. Here a second duty cycle joins in: the <b>operational duty cycle</b>, the share of those
		6 minutes you actually transmit. That one belongs to <b>you</b>. In a chat you talk about half the time and listen the rest, so it is often
		about 50 %.
	</p>
	<Formula block tex={'P_{\\text{avg}} = P_{\\text{PEP}} \\times D_{\\text{mode}} \\times D_{\\text{op}}'} symbols={AVG} />
	<p class="small">100 W <Abbr t="PEP" /> on <Abbr t="SSB" /> voice, talking half the time: 100 × 0.2 × 0.5 = <b>10 W</b> averaged over 6 minutes.</p>
	<Callout kind="memory">
		<p><b>2-4-10</b>: <Abbr t="SSB" /> voice 0.2, <Abbr t="CW" /> 0.4, <Abbr t="FM" /> 1.0. Modulation duty cycle = the mode. Operational duty cycle = you.</p>
	</Callout>
	<Callout kind="warn">
		<p>Running data modes on a 100 W radio? Look up the manual’s limit for continuous modes, often about 50 W, before you start.</p>
	</Callout>
	<Drill title="Where does FT8’s 42 % come from?">
		<p>
			<Abbr t="FT8" /> sends at full power, but only in time slots: just under 13 seconds of signal (12.6 s) in a 15-second slot, then the next
			slot is for listening. That is 12.6 s in every 30 s: 12.6 ÷ 30 = 0.42. The listening is already built into the 42 %, so for an exposure
			check you don’t multiply by an operator factor again. The rests also give your finals time to cool.
		</p>
	</Drill>
	<Drill title="Why does a speech processor double SSB’s duty cycle?">
		<p>
			A speech processor (compressor) lifts the quieter parts of every syllable up towards the peaks. The envelope spends much more time near the
			top, so the duty cycle rises from about 20 % to about 40 %. You sound louder at the far end, and the finals run hotter. Switch it off for
			data modes: it distorts them (more on that later in this module).
		</p>
	</Drill>
	<Check qid="tx-avg-from-duty" />
	<Check qid="tx-duty-match" label="Learn the table" />
</Block>

<Block id="efficiency" title="Efficiency, heat and the 50 Ω output" gist="No amplifier turns all its supply power into RF: the rest becomes heat. Transmitters manage 25–80 %, often about 60 %, and expect a 50 Ω load." ref="§12.3–12.4">
	<p>
		Touch an old-fashioned filament light bulb and you burn your finger: most of its power turns into heat, not light. Every amplifier has the
		same problem, to a smaller degree. You met <b>efficiency</b> in <a href="/learn/components#amplifiers">What makes a good amplifier</a>: the
		share of the power taken from the supply that comes out as signal. In a transmitter that signal is <Abbr t="RF" />, and whatever doesn’t
		leave as <Abbr t="RF" /> is turned into heat.
	</p>
	<Formula block tex={'\\eta = \\frac{P_{\\text{out}}}{P_{\\text{DC}}} \\times 100\\,\\%'} symbols={EFF} />
	<Formula block tex={'P_{\\text{heat}} = P_{\\text{DC}} - P_{\\text{out}}'} symbols={EFF} />
	<p>
		As in <a href="/learn/components#amplifiers">What makes a good amplifier</a>, P<sub><Abbr t="DC" /></sub> is the supply power, not the drive
		power that goes into the amplifier’s input. It is ordinary <Abbr t="DC" /> power, P = V × I (from <a href="/learn/electricity#power">Energy and power</a>), so the current
		drawn is:
	</p>
	<Formula block tex={'I = \\frac{P_{\\text{DC}}}{V}'} symbols={CURRENT} />
	<div class="card flat example">
		<p class="eyebrow">Example</p>
		<p>
			A 100 W transceiver at 50 % efficiency takes 100 ÷ 0.5 = <b>200 W</b> from its 13.8 V supply, so it draws 200 ÷ 13.8 ≈ <b>14.5 A</b>, and
			200 − 100 = <b>100 W</b> becomes heat. That is why a 100 W radio needs a power supply rated for 20 A or more, and a fan.
		</p>
	</div>
	<h3>Which amplifier class for which mode?</h3>
	<p>
		The final amplifier’s <b>class</b> sets its efficiency (<a href="/learn/components#classes">Amplifier classes A, AB, B and C</a>): class A
		is the most <b>linear</b> and the least efficient, class C the other way round. For a transmitter, the question is what the mode needs:
	</p>
	<ul>
		<li>
			<b><Abbr t="SSB" /></b> (and <Abbr t="AM" />) keeps its message in every in-between level of its amplitude, so the final must be linear. Class <b>AB</b>, up to
			about 60 % efficient, is the usual choice; class A (up to about 30 %) is kept for small stages. An all-mode <Abbr t="SSB" /> transceiver uses its
			linear class AB final for everything, and data modes that send several tones at once, or <Abbr t="PSK" />, need that linearity (and low
			<Abbr t="IMD" />) too.
		</li>
		<li>
			<b><Abbr t="CW" /></b> is only ever fully on or fully off, with no in-between levels to keep, and <b><Abbr t="FM" /></b>’s amplitude never changes. Both can use
			the efficient <b>class C</b> (about 80 %), with a filter to remove the harmonics it makes. So could single-tone data modes such as <Abbr t="RTTY" />,
			<Abbr t="FT8" /> and <Abbr t="WSPR" />, which keep a constant strength (see <a href="/learn/components#classes">Amplifier classes</a>).
		</li>
	</ul>
	<div class="effbars" role="img" aria-label="Power taken from the supply to make 100 watts of RF. Class A at 25 percent: 400 watts in, 300 watts of heat. Class AB at 50 percent: 200 watts in, 100 watts of heat. Class C at 80 percent: 125 watts in, 25 watts of heat.">
		<p class="small"><b>To make 100 W of <Abbr t="RF" />:</b></p>
		<div class="erows">
		{#each EFF_BARS as b (b.cls)}
			<div class="erow">
				<span class="ecls small"><b>{b.cls}</b> · {b.eta} %</span>
				<div class="etrack">
					<span class="erf" style:width="{(100 / 400) * 100}%"></span><span class="eheat" style:width="{((b.pin - 100) / 400) * 100}%"></span>
				</div>
				<span class="enote small">{b.pin} W in = 100 W <Abbr t="RF" /> + {b.pin - 100} W heat</span>
			</div>
		{/each}
		</div>
		<p class="tiny muted elegend">
			<span class="li"><span class="sw rf"></span> <span><Abbr t="RF" /> out</span></span>
			<span class="li"><span class="sw heat"></span> heat</span>
			<span>Bar length = power taken from the supply (0–400 W).</span>
		</p>
	</div>
	<p>
		Real transmitters land between <b>25 and 80 %</b>, commonly about <b>60 %</b>. Higher efficiency means more <Abbr t="RF" /> for the same supply, and less
		heat to get rid of. The radio as a whole does a little worse than its final amplifier alone, because the display, the <Abbr t="DSP" /> and the power
		supply also turn some power into heat.
	</p>
	<h3>The 50 Ω output</h3>
	<p>
		The most power reaches the feeder and antenna when they present the load the transmitter was designed for. Commercial radios and amplifiers
		are designed for <b>50 Ω</b>, which matches common coax cable. Inside, an <b>output network</b> sits between the final amplifier and the
		socket, converting between the two without distorting the signal. A favourite design is the <b>pi network</b>, also called the
		<b>pi tank</b>, named after its π shape: capacitor, coil, capacitor, just like the pi low-pass filter in <a href="/learn/resonance#filters">Filters</a>. So it also helps to remove
		harmonics.
	</p>
	<Callout kind="analogy">
		<p>
			Bicycle gears: your legs work best at one pedalling speed, and the gears match them to the wheel. The output network is the transmitter’s
			gearbox, set to deliver its power into 50 Ω.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>Efficiency is out ÷ in, never in ÷ out (that would be over 100 %). Heat is in − out. Work out the supply power first, then the current.</p>
	</Callout>
	<Drill title="Is the inside of a transmitter really 50 Ω?">
		<p>
			Not exactly. Designers choose the load that gives the best balance of efficiency and clean, undistorted power, and that usually means the
			amplifier’s own output impedance is something else. What the label promises is the <b>nominal</b> output impedance: the load the
			transmitter expects to see, 50 Ω.
		</p>
	</Drill>
	<Check qid="tx-eff-calc" />
</Block>

<Block id="cw-tx" title="The CW transmitter" gist="A master oscillator makes the carrier, a keyed buffer protects it, and a power amplifier makes it strong. Get it wrong and you hear chirp or key clicks." ref="§12.5–12.6">
	<p>
		<Abbr t="CW" /> switches a carrier on and off: <b>on-off keying</b> (<Abbr t="OOK" />), the simplest kind of <Abbr t="ASK" />, designator
		<span class="mono"><abbr title={CODES.A1A}>A1A</abbr></span> (from <a href="/learn/modulation#cw">CW: on, off, and key clicks</a>). The Morse key is simply a switch. The
		simplest transmitter, as the exam draws it, has three stages:
	</p>
	<ol class="stages">
		<li>
			<b>Master oscillator.</b> Makes the carrier: a pure sine wave at the operating frequency, from a crystal or a <Abbr t="VFO" /> (see
			<a href="/learn/resonance#oscillators">Oscillators</a>). It runs <b>all the time</b>, even between the dots and dashes.
		</li>
		<li>
			<b>Buffer/driver.</b> Stands between the oscillator and everything that might disturb it, and drives the next stage. <b>This</b> is the stage
			the Morse key switches.
		</li>
		<li>
			<b>Power amplifier.</b> Raises the power to the level you want, typically 5–100 W. <Abbr t="CW" /> is just full-on or off, so the efficient class C is
			fine here.
		</li>
	</ol>
	<p>
		The diagram stops there, but a transmitter this simple also needs <b>filtering</b> to be fit for the air: its keying must be softened (key
		clicks, below), and a low-pass filter after the power amplifier stops the harmonics that a class C stage makes. Think of the filter as an
		extra the diagram leaves out, not a fourth stage to learn.
	</p>
	<Callout kind="analogy">
		<p>
			The oscillator is a brilliant but easily distracted expert. The buffer is the receptionist who deals with every demanding visitor (the
			keying, the hungry power amplifier), so the expert can keep working undisturbed.
		</p>
	</Callout>
	<h3>Why not switch the oscillator itself?</h3>
	<p>
		An oscillator that is started and stopped wobbles in frequency every time it starts. And if the power amplifier hung straight onto the
		oscillator, it would draw power from it every time you keyed: the oscillator would be <b>pulled</b> off frequency, become unstable, or even
		stop. So the oscillator runs steadily and the buffer takes the knocks.
	</p>
	<h3>Three faults to recognise</h3>
	<ul>
		<li>
			<b>Chirp.</b> Each time the key goes down, the note slides in pitch: a quick “wheep” instead of a clean “beep”. The oscillator is
			moving: usually a power supply whose voltage sags when you key (poor regulation, a tired battery), or a poor buffer. Digital rigs don’t
			chirp, so if you hear it today, suspect an analogue set, often home-built and running from a battery.
		</li>
		<li>
			<b>Key clicks.</b> Switching the carrier on and off too abruptly sprays energy either side of your signal (sharp edges are made of many
			high frequencies: <a href="/learn/dsp-sdr#shapes">Not every wave is a sine</a>). Neighbours hear a click at every edge. The cure is to
			shape the keying: a rise and fall of a few milliseconds, or a key-click filter, as you saw in
			<a href="/learn/modulation#cw">CW: on, off, and key clicks</a>.
		</li>
		<li>
			<b>Drift.</b> Good <b>frequency stability</b> means staying exactly where you set it. Analogue oscillators drift as they warm up or get
			knocked; crystal-referenced digital designs are far steadier.
		</li>
	</ul>
	<Widget id="cw-bench" title="Key the transmitter" challenge="Complete all four missions.">
		<CwBench />
	</Widget>
	<Callout kind="memory">
		<p><b>Chirp</b> = the pitch slides: the oscillator moved. <b>Clicks</b> = the edges are too sharp: the keying.</p>
	</Callout>
	<Callout kind="exam">
		<p>A <Abbr t="CW" /> note that changes pitch at every key-down is chirp: check the supply regulation and the buffer. Never key the master oscillator directly.</p>
	</Callout>
	<Drill title="Pulling, step by step">
		<p>
			When the key goes down, the amplifier starts drawing current and its input suddenly looks different to whatever drives it. If that is the
			oscillator’s tuned circuit, the circuit’s effective values change slightly, and so does the frequency it resonates at. A buffer has a
			steady input that never changes, so the oscillator never notices the keying.
		</p>
	</Drill>
	<Check qid="tx-chirp-cause" />
	<Check qid="tx-buffer-why" label="Another check" />
</Block>

<Block id="ssb-tx" title="The SSB transmitter" gist="SSB is made at one fixed frequency, where a crystal filter can slice off one sideband. A mixer then moves it to the band and a linear amplifier makes it strong." ref="§12.7">
	<p>
		<Abbr t="SSB" /> (<span class="mono"><abbr title={CODES.J3E}>J3E</abbr></span>) is <Abbr t="AM" /> with the carrier and one sideband removed (from
		<a href="/learn/modulation#ssb">SSB: one sideband, no carrier</a>). It is the voice mode on <Abbr t="HF" />, and the same transmitter also
		sends <Abbr t="FT8" /> and other data modes (<span class="mono"><abbr title={CODES.J2B}>J2B</abbr></span>, <span class="mono"><abbr title={CODES.J2D}>J2D</abbr></span>) when a computer feeds it audio
		tones.
	</p>
	<h3>Why make it at one fixed frequency?</h3>
	<p>
		Cutting off one sideband needs a very steep filter, and a <b>crystal filter</b> (from <a href="/learn/resonance#q-factor"
			>Bandwidth, Q and the quartz crystal</a
		>) is that steep only at the one frequency it was made for. So the transmitter makes its <Abbr t="SSB" /> at a fixed <b>intermediate frequency</b>
		(<Abbr t="IF" />), then moves the finished signal to wherever you want to transmit.
	</p>
	<Callout kind="analogy">
		<p>
			A baker cuts all the biscuits on one tray with one cutter, then carries them to whichever table needs them. Nobody buys a new cutter for
			every table.
		</p>
	</Callout>
	<h3>Stage by stage</h3>
	<ul>
		<li>
			<b>Oscillator</b>: a steady wave at the fixed <Abbr t="IF" /> (in our example, 9.000 MHz).
		</li>
		<li>
			<b>Microphone and speech amplifier</b>: an audio (<Abbr t="AF" />) amplifier that lifts the microphone’s tiny signal to a useful level.
			Many add tone controls and a <b>speech processor</b>, which squeezes your voice so it punches through. Great for talking, bad for data:
			data tones must reach the air undistorted, so those extras go off when a computer does the talking.
		</li>
		<li>
			<b>Balanced modulator</b>: mixes the audio with the oscillator, like <Abbr t="AM" />, but it is balanced so the carrier cancels itself out, the same
			trick as two waves in antiphase in <a href="/learn/ac-signals#phase">Phase</a>. Out come <b>both sidebands, no carrier</b>.
		</li>
		<li>
			<b>Filter</b>: a crystal band-pass filter, typically <b>1.8–2.4 kHz</b> wide, keeps <b>one sideband</b>. The <Abbr t="LSB" />/<Abbr t="USB" />
			switch on the front panel picks which. Now we have real <Abbr t="SSB" />, still at 9 MHz. That is a little narrower than the 2.7 kHz (300 Hz–3 kHz)
			allowance you met in <a href="/learn/modulation#ssb">SSB: one sideband, no carrier</a>: real filters trim the deepest bass and highest
			hiss, so the signal stays comfortably inside it.
		</li>
		<li>
			<b>Mixer and <Abbr t="VFO" /></b>: new! A <b>mixer</b> takes two frequencies and produces their <b>sum</b> and their <b>difference</b> (plus weaker
			by-products). The <Abbr t="VFO" /> is the oscillator you tune. A filter inside the mixer stage keeps the product you want and removes the rest.
		</li>
		<li>
			<b>Linear amplifier</b>: raises the power to 5–100 W. It must be <b>linear</b>, because <Abbr t="SSB" />’s strength follows your voice (next blocks).
			A buffer/driver sits just before it, but simple diagrams leave it out.
		</li>
	</ul>
	<Formula block tex={'f_{\\text{out}} = f_{\\text{IF}} + f_{\\text{VFO}} \\quad\\text{or}\\quad f_{\\text{out}} = |f_{\\text{IF}} - f_{\\text{VFO}}|'} symbols={MIX} label="sum or difference (always the bigger minus the smaller): the filter after the mixer chooses" />
	<div class="card flat example">
		<p class="eyebrow">Example</p>
		<p>
			<Abbr t="IF" /> 9.000 MHz and <Abbr t="VFO" /> 5.250 MHz: the mixer makes 9.000 + 5.250 = <b>14.250 MHz</b> (the 20 m band) and 9.000 − 5.250 = <b>3.750 MHz</b> (the
			80 m band), both at once. Its filter picks one. A <Abbr t="VFO" /> <i>above</i> the <Abbr t="IF" /> works too: 12.750 MHz gives 12.750 − 9.000 = 3.750 MHz.
		</p>
	</div>
	<Callout kind="tip" title="Mixing is not adding">
		<p>
			Two guitar strings slightly out of tune go “wah-wah-wah”, but no new note is there: the two waves simply add up, drifting into step and out
			again. Adding can never create a new frequency. A mixer <b>multiplies</b> its two inputs instead, using a part that is deliberately
			non-linear, such as a diode, and multiplying really does make two brand-new frequencies, the sum and the difference, that a filter can
			pick out. You have seen this trick already: a modulator makes carrier + tone and carrier − tone (<a href="/learn/modulation#sidebands"
				>Sidebands and bandwidth</a
			>). A mixer does the same with two radio frequencies.
		</p>
	</Callout>
	<Widget id="ssb-chain" title="Follow the signal through an SSB transmitter" challenge="Complete all five missions.">
		<SsbChain />
	</Widget>
	<p>Here is the whole transmitter as the exam draws it:</p>
	<div class="fig">{@html ssbFig}</div>
	<Callout kind="memory">
		<p>The balanced modulator removes the <b>carrier</b>; the filter removes a <b>sideband</b>; the mixer moves it; the <Abbr t="VFO" /> says where to.</p>
	</Callout>
	<Callout kind="exam">
		<p>
			A favourite question shows this diagram with one box blank. Learn the order: speech amplifier → balanced modulator (fed by the oscillator) →
			filter → mixer (fed by the <Abbr t="VFO" />) → linear amplifier.
		</p>
	</Callout>
	<Drill title="What else comes out of a mixer?">
		<p>
			Besides the sum and the difference, a real mixer makes weaker mixtures involving harmonics, such as 2 × <Abbr t="VFO" /> + <Abbr t="IF" /> or 2 × <Abbr t="VFO" /> − <Abbr t="IF" />. The filter
			after the mixer is there to remove all of them. Anything that slips through is a <b>spurious emission</b>: a signal on a frequency you never
			meant to use (the Interference module comes back to those).
		</p>
	</Drill>
	<Check qid="tx-ssb-missing" />
	<Check qid="tx-mixer" label="Another check" />
</Block>

<Block id="fm-tx" title="The FM transmitter" gist="The audio swings an oscillator’s frequency at a fraction of the output frequency; multipliers carry it up to VHF, and an efficient class C amplifier finishes the job." ref="§12.8">
	<p>
		<Abbr t="FM" /> (<span class="mono"><abbr title={CODES.F3E}>F3E</abbr></span>) puts your voice into the <b>frequency</b> while the strength stays constant (from
		<a href="/learn/modulation#fm">FM: swinging the frequency</a>). It is the voice mode of the <Abbr t="VHF" /> and <Abbr t="UHF" /> bands,
		and the classic <Abbr t="FM" /> transmitter is simple:
	</p>
	<div class="fig">{@html fmFig}</div>
	<ul>
		<li>
			<b>Speech amplifier</b>: raises (and may tidy up) the audio, as in the <Abbr t="SSB" /> transmitter.
		</li>
		<li>
			<b>Modulator and oscillator</b>: together they make the <Abbr t="FM" />. The modulator swings the oscillator’s frequency in step with the audio: the
			louder the sound, the bigger the swing.
		</li>
		<li>
			<b>Frequency multiplier</b>: the oscillator runs at only a fraction of the output frequency, because stable oscillators are hard to make
			straight from crystals at <Abbr t="VHF" /> and <Abbr t="UHF" />. The multiplier carries the signal up to the band.
		</li>
		<li>
			<b>Power amplifier</b>: <Abbr t="FM" />’s message is in the frequency, not the amplitude, so this amplifier needn’t be linear. An efficient
			<b>class C</b> amplifier is ideal.
		</li>
	</ul>
	<h3>Multiplying a frequency</h3>
	<p>
		A frequency multiplier is a small amplifier <b>overdriven on purpose</b>. Distortion makes <b>harmonics</b>, exact multiples of the input
		frequency (see <a href="/learn/ac-signals#harmonics">Harmonics</a>), and the stage’s tuned output keeps just one of them, often the 3rd.
		Here distortion is not a fault to avoid: it is the whole point!
	</p>
	<Formula block tex={'f_{\\text{out}} = n \\times f_{\\text{osc}}'} symbols={MULT} />
	<p class="small">
		A 16.75 MHz oscillator and a ×3 multiplier give 50.25 MHz, in the 6 m band. Stages can be chained: ×3 then ×4 is ×12 in total, so
		12.125 MHz becomes 145.500 MHz.
	</p>
	<Callout kind="analogy">
		<p>
			Guitarists play “harmonics” by touching a string lightly a third of the way along and plucking it: the low note dies, and mainly the 3rd
			harmonic rings. The multiplier’s tuned circuit is that fingertip.
		</p>
	</Callout>
	<p>
		Newer <Abbr t="FM" /> transmitters often use a <b>frequency converter</b> instead: a mixer, exactly as in the <Abbr t="SSB" /> transmitter. Multipliers and converters
		both turn up again inside hybrid <Abbr t="SDR" /> (software-defined radio) transmitters.
	</p>
	<Widget id="multiplier-chain" title="Multiply your way to 2 m" challenge="Hit all three target frequencies.">
		<MultiplierChain />
	</Widget>
	<Callout kind="memory">
		<p><Abbr t="FM" /> doesn’t care about amplitude, so class C is fine. <Abbr t="SSB" /> does care, so it needs a linear amplifier.</p>
	</Callout>
	<Callout kind="exam">
		<p>Multiply, don’t add: 48.5 MHz × 3 = 145.5 MHz. Two stages of ×3 and ×4 make ×12, not ×7. Working backwards, divide.</p>
	</Callout>
	<Drill title="The multiplier multiplies the swing too">
		<p>
			If the oscillator’s frequency swings 200 Hz either side, a ×12 chain makes that 2.4 kHz either side at the output, close to the 2.5 kHz
			deviation used on 2 m (<a href="/learn/modulation#fm-bandwidth">Deviation, index and Carson’s rule</a>): every frequency the oscillator
			visits gets multiplied. So the modulator only has to make a small swing at the oscillator.
		</p>
	</Drill>
	<Drill title="FM in newer radios: VCO and PLL" level="rabbit">
		<p>
			Many <Abbr t="FM" /> radios make their signal with a <b>voltage-controlled oscillator</b> (<Abbr t="VCO" />): its frequency follows a control voltage.
			A <b>phase-locked loop</b> (<Abbr t="PLL" />) keeps it locked to a stable crystal reference, and the audio nudges the control voltage to
			make the frequency swing. No multiplier needed.
		</p>
	</Drill>
	<Check qid="tx-multiplier-osc" />
</Block>

<Block id="linear" title="Linear amplifiers, ALC and data modes" gist="SSB and data need a linear amplifier: an exact, bigger copy. Overdrive it and you splatter over your neighbours; ALC and careful audio levels keep you clean." ref="§12.5, 12.7.4, 12.9">
	<Callout kind="analogy">
		<p>
			Shout into your phone’s microphone and the recording crackles: the electronics ran out of room and chopped the tops off your voice. On the
			air, that crackle doesn’t stay on your frequency. It spreads onto everyone near you.
		</p>
	</Callout>
	<p>
		A <b>linear</b> amplifier gives an exact, bigger copy of its input: double the input power and the output power doubles too, right up to its
		rated maximum. Who needs one? Anything that keeps its message in the in-between levels of its amplitude: <Abbr t="SSB" /> (and <Abbr t="AM" />), data modes that send
		several tones at once or use <Abbr t="PSK" />, and every all-mode <Abbr t="SDR" /> transmitter, whose one final has to handle all of them. Who doesn’t? <Abbr t="CW" />, which is
		only ever fully on or off (with good filtering), and <Abbr t="FM" />, whose amplitude never changes: both can use class C. Single-tone data modes such as
		<Abbr t="RTTY" /> and <Abbr t="FT8" /> keep a constant strength too, so even class C could amplify them (see
		<a href="/learn/components#classes">Amplifier classes</a>), as long as the <Abbr t="IMD" /> stays low; in practice they go through the
		transceiver’s linear final like everything else.
	</p>
	<h3>Overdrive and splatter</h3>
	<p>
		By far the most common way to make any amplifier non-linear is to <b>overdrive</b> it: feed it more than it can handle (you saw the
		flattened peaks in <a href="/learn/components#distortion">Overdrive and distortion</a>). It then produces
		<b>harmonic distortion</b> (copies at 2×, 3×… the frequency) and <b>intermodulation distortion</b> (<Abbr t="IMD" />: parts of the signal
		mix with each other and create new frequencies right beside it). The result is <b>splatter</b>: harsh audio, a signal several kHz too wide,
		and harmful interference to other stations. The usual causes are microphone gain or speech processing set too high, computer audio set too
		high, or an over-busy <Abbr t="ALC" /> (below). Splatter is a transmitter fault: a better antenna or more power won’t cure it. The Interference module
		goes deeper.
	</p>
	<h3>Automatic level control</h3>
	<p>
		<b><Abbr t="ALC" /></b> (automatic level control) is a feedback loop from the power amplifier: when the amplifier is being pushed too hard,
		the <Abbr t="ALC" /> turns the incoming audio down. An <b><Abbr t="ALC" /> meter</b> on the front panel shows how much it is working.
	</p>
	<ul>
		<li><b>On voice</b>, a little flicker on the loudest syllables is normal. Lots of <Abbr t="ALC" /> makes you sound rough and squashed.</li>
		<li><b>On data</b>, aim for <b>no <Abbr t="ALC" /> action at all</b>.</li>
		<li>
			<b>With an external amplifier</b>, don’t rely on an <Abbr t="ALC" /> loop between the radio and the amplifier; it can cause distortion of its own. Watch
			your signal and set the drive by hand.
		</li>
	</ul>
	<h3>Data modes from a computer</h3>
	<div class="datafig" role="img" aria-label="A computer running modem software sends audio tones to the transceiver over audio cables or one USB cable. The transceiver sends them on the air with upper sideband. Received audio comes back the same way for the software to decode.">
		<div class="dbox"><b>Computer</b><span class="small">modem software, for example <Abbr t="WSJT-X" /></span></div>
		<div class="dlinks small">
			<span>tones to send <span class="ah">→</span><span class="av">↓</span></span>
			<span class="muted">audio cables, or one <Abbr t="USB" /> cable</span>
			<span><span class="ah">←</span><span class="av">↑</span> received audio</span>
		</div>
		<div class="dbox"><b>Transceiver</b><span class="small">on upper sideband</span></div>
		<span class="arr" aria-hidden="true">→</span>
		<div class="dbox ant"><b>Antenna</b></div>
	</div>
	<p>
		Most data modes today are made by <b>modem software</b> on a computer, such as <Abbr t="WSJT-X" /> for <Abbr t="FT8" /> and <Abbr t="WSPR" />. It turns the data into
		audio tones you could listen to (tune across a busy <Abbr t="FT8" /> band and you hear a choir of slow, warbling whistles): an audio <b>subcarrier</b>. The tones reach the transceiver through
		audio cables, or through a single <Abbr t="USB port" text="USB" /> cable, in which case the radio shows up on the computer as an extra sound
		card. The transceiver’s <Abbr t="SSB" /> (upper sideband) then shifts the tones up to <Abbr t="RF" />, exactly as it would a voice.
	</p>
	<p>Levels matter in both directions:</p>
	<ul>
		<li><b>Computer → radio</b> too high: the transmitter is overdriven, and you splatter and send “ghost” copies of your signal.</li>
		<li><b>Radio → computer</b> too high: the audio clips in the software modem, and it decodes fewer stations.</li>
	</ul>
	<Widget id="drive-level" title="Set the drive for FT8" challenge="Complete all three missions.">
		<DriveLevel />
	</Widget>
	<Callout kind="exam">
		<p>Splatter = overdrive. The fix is to turn the drive down (mic gain, processor, computer audio): not the antenna, not more power.</p>
	</Callout>
	<Callout kind="memory">
		<p><Abbr t="ALC" /> on voice: a flicker. <Abbr t="ALC" /> on data: zero. Speech processor and tone controls: off for data.</p>
	</Callout>
	<Callout kind="warn">
		<p>Splatter and key clicks land on other people’s frequencies. Your licence makes you responsible for a clean signal.</p>
	</Callout>
	<Drill title="Other ways to send data">
		<p>
			Many modern radios can send <Abbr t="RTTY" /> by themselves, from stored messages or a keyboard plugged into the radio, and can decode
			<Abbr t="RTTY" />, <Abbr t="PSK" /> and even <Abbr t="CW" /> on their screens (<Abbr t="CW" /> decoders still struggle with weak, hand-sent signals that a trained ear copies
			easily). Some setups skip the audio subcarrier and switch the transmitter directly instead, for example <Abbr t="FSK" /> keying for <Abbr t="RTTY" /> or
			computer-sent <Abbr t="CW" />. Direct keying only transmits, so a software modem still does the receiving.
		</p>
	</Drill>
	<Check qid="tx-alc-data" />
	<Check qid="tx-diagnose" label="Diagnose the signal" />
</Block>

<Block id="sdr-tx" title="Modern SDR transmitters" gist="DSP builds the signal as numbers and a DDS turns it into a wave, at a low IF (hybrid) or straight at RF (fully digital). The filters and the power amplifier stay analogue." ref="§12.10">
	<p>
		In <a href="/learn/dsp-sdr#dac">Back to analogue</a> and <a href="/learn/dsp-sdr#sdr">Software-defined radio</a> you met the parts: the
		<Abbr t="ADC" /> turns a voltage into numbers, the <Abbr t="DSP" /> does the maths, and <Abbr t="DDS" /> (an <Abbr t="NCO" /> and a
		<Abbr t="DAC" />) turns numbers back into a real wave. In a transmitter, software buys you a lot:
	</p>
	<ul>
		<li>every mode (<Abbr t="AM" />, <Abbr t="SSB" />, <Abbr t="FM" />, <Abbr t="CW" />, <Abbr t="FSK" />…) from one design, just by changing the software;</li>
		<li>speech compression and tone shaping in software;</li>
		<li>
			perfect control of the signal’s shape: for example, every <Abbr t="CW" /> dot and dash gets exactly the right rise and fall time, so there are no key
			clicks.
		</li>
	</ul>
	<p>
		Usually the <Abbr t="DSP" /> builds the fully modulated signal at a <b>low <Abbr t="IF" /></b>, often about 36 kHz (anywhere from about 12 to 192 kHz). Because it
		exists only as numbers, it is sometimes called a “pseudo <Abbr t="IF" />”. Then there are two ways to reach the band.
	</p>
	<h3>Fully digital, with an <Abbr t="RF" /> <Abbr t="DDS" /></h3>
	<div class="fig">{@html fullFig}</div>
	<p class="tiny muted figkey">Blue boxes work with numbers (digital); white boxes are analogue circuits.</p>
	<p>
		The <Abbr t="DSP" /> and the <Abbr t="DDS" /> work straight at the output frequency: the <Abbr t="DDS" /> makes the <Abbr t="RF" /> signal itself. A <b>band-pass filter</b> then removes the
		by-products of the digital-to-analogue conversion and limits the bandwidth. It is a little cleverer than an old-style filter, because it must
		suit every mode. It is not yet the most common design, but radios are heading this way.
	</p>
	<h3>Hybrid, with an <Abbr t="IF" /> <Abbr t="DDS" /></h3>
	<div class="fig">{@html hybridFig}</div>
	<p>
		The <Abbr t="DSP" /> and the <Abbr t="DDS" /> work at the low <Abbr t="IF" />, and an analogue <b>frequency converter</b> (a mixer, or a multiplier, often in several stages) carries
		the signal up to <Abbr t="RF" />: exactly the circuits you met in the <Abbr t="SSB" /> and <Abbr t="FM" /> transmitters. Very popular since the mid-1990s, though fully digital
		designs may replace it.
	</p>
	<h3>What software still can’t do</h3>
	<p>
		Two jobs still need real circuits. The first is <b>power</b>: a stream of numbers can’t push 100 W into an antenna, so the final stage is a
		real <b>linear</b> amplifier, class AB (or, less often, the less efficient class A), linear because the radio may send any mode. The second
		is keeping <b>strong signals from outside the band</b> where they belong: coils and capacitors do that, in the filters on the way in and on
		the way out.
	</p>
	<Callout kind="analogy">
		<p>
			A digital piano’s sound engine is all software, but to fill a concert hall you still need a real amplifier and real speakers. Software can’t
			push air, and it can’t push 100 W into an antenna either.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>Spot the difference: hybrid = <Abbr t="DDS" /> at a low <Abbr t="IF" /> <b>plus a frequency converter</b>; fully digital = <Abbr t="DDS" /> straight at <Abbr t="RF" />.</p>
	</Callout>
	<p>Now put every transmitter in this module together from memory:</p>
	<Widget id="tx-builder" title="Build the transmitter" challenge="Build all five block diagrams.">
		<TxBuilder />
	</Widget>
	<Callout kind="memory">
		<p>Software makes the signal; hardware makes it big and clean.</p>
	</Callout>
	<Check qid="tx-sdr-hybrid-diff" />
</Block>

<Block id="station" title="Transverters, big amplifiers and the HF station" gist="A transverter moves a whole transceiver to another band, a linear amplifier adds power, and the HF station adds an SWR bridge, a low-pass filter, a tuner and a dummy load." ref="§12.11–12.13">
	<h3>Transverters</h3>
	<p>
		A <b>transverter</b> is a transmit-and-receive frequency converter: a mixer with its own oscillator that moves a whole transceiver to another
		band, in both directions. A 28 ↔ 144 MHz transverter turns an <Abbr t="HF" /> radio on the 10 m band into a 2 m station, and the radio keeps all its
		features and modes.
	</p>
	<Callout kind="analogy">
		<p>A travel adapter plug: the same hairdryer, a new country’s socket.</p>
	</Callout>
	<p class="small">
		The dial maths: this transverter adds 116 MHz. Set the <Abbr t="HF" /> radio to 28.300 MHz and you transmit on 28.300 + 116 = <b>144.300 MHz</b>.
	</p>
	<h3>External linear amplifiers</h3>
	<p>
		Picture a 5 W radio that you carried up a hill for the view: that is <Abbr t="QRP" />, low-power operating (the Q-code from
		<a href="/learn/qcodes#operating-codes">Running a contact</a>). At home the same radio can
		drive a mains-powered <b>linear amplifier</b>. In decibels the sum is easy: 5 W is about 7 <Abbr t="dBW" />, and an amplifier with 13 <Abbr t="dB" /> of gain makes
		that 20 dBW = 100 W. For <Abbr t="SSB" /> or data the amplifier must be a good, properly linear one, and you must <b>never overdrive it</b>, however
		good it is: it turns non-linear, splatters and interferes with other stations.
	</p>
	<Callout kind="warn">
		<p>
			Linear amplifiers contain <b>lethal voltages</b> (valve amplifiers run at thousands of volts). Never run one with its covers or screens
			off: that risks electric shock and exposes you to strong <Abbr t="RF" /> fields. The Safety module covers this.
		</p>
	</Callout>
	<h3>The <Abbr t="HF" /> station</h3>
	<p>Between the transceiver and the antenna, a well-equipped <Abbr t="HF" /> station has a few more boxes:</p>
	<ul>
		<li>
			<b><Abbr t="SWR" /> bridge</b> (<Abbr t="SWR" /> meter): shows how well the antenna system matches the 50 Ω the transmitter expects. 1:1 is a perfect
			match. Your licence expects you to be able to measure <Abbr t="SWR" /> (<a href="/learn/licence#technical">A well-engineered station</a>), and
			<a href="/learn/feedlines#swr">Transmission Lines &amp; SWR</a> explains where the name comes from.
		</li>
		<li>
			<b>Low-pass filter</b>: passes everything below about <b>30 MHz</b> and blocks the harmonics above. It goes <b>after</b> any amplifier,
			because amplifiers make harmonics too.
		</li>
		<li>
			<b>Antenna tuner</b> (<Abbr t="ATU" />): a matching box that brings the <Abbr t="SWR" /> the transmitter sees towards 1:1. At the station end it matches the feeder and
			antenna to the transmitter; better still, fitted at the antenna, it matches the antenna to the feeder.
		</li>
		<li>
			<b>Dummy load</b>: a big 50 Ω resistor that turns your power into heat instead of radio waves, so you can tune up and test without putting
			a signal on the air. Check both of its ratings, the watts <i>and</i> the minutes: run it harder or longer than they allow and it
			overheats. Oil-filled ones can leak, and any of them can burn.
		</li>
		<li>
			<b>Switch</b>: chooses the antenna or the dummy load. A linear amplifier also has a bypass, so the radio can go straight through; modern
			amplifiers switch to bypass by themselves when turned off.
		</li>
	</ul>
	<p>
		<b>Required</b>: the <Abbr t="SWR" /> bridge and the low-pass filter. <b>Recommended</b>: the dummy load and its switch. <b>Optional</b>: the linear
		amplifier.
	</p>
	<Widget id="station-builder" title="Wire up the HF station" challenge="Build the station, then tune up without radiating.">
		<TxBuilder set="station" />
	</Widget>
	<Callout kind="ireland">
		<p>
			On most Irish <Abbr t="HF" /> bands, and on 2 m, the limit is <b>400 W <Abbr t="PEP" /> (26 dBW)</b>, measured at the output of your amplifier if you use one.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>
			Line-up: transceiver → linear amplifier → <Abbr t="SWR" /> bridge → low-pass filter → switch → antenna tuner → antenna, with the dummy load on the
			switch.
		</p>
	</Callout>
	<Callout kind="tip">
		<p>
			Set up the transmitter and amplifier into the dummy load first, then switch to the antenna. The dummy load sits before the tuner, so it
			can’t adjust the tuner: that is done afterwards on the antenna, at low power and briefly.
		</p>
	</Callout>
	<Drill title="Why is the low-pass filter on the 50 Ω side?">
		<p>
			A low-pass filter is designed for 50 Ω in and out. Between the transmitter (or amplifier) and the tuner, everything is meant to be 50 Ω (and
			is, once the tuner is set), so the filter works as designed there. On the antenna side of the tuner, the impedance can be almost anything.
		</p>
	</Drill>
	<Check qid="tx-station-order" />
	<Check qid="tx-transverter-dial" label="Another check" />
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
	.example {
		padding: 0.75rem 0.9rem;
		margin: 0.75rem 0;
	}
	.example p {
		margin: 0 0 0.3rem;
	}
	.jobs {
		display: flex;
		align-items: stretch;
		gap: 0.3rem;
		margin: 0.75rem 0 0.2rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.6rem;
	}
	.job {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		background: var(--surface);
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		padding: 0.45rem 0.5rem;
		line-height: 1.25;
	}
	.job b {
		font-size: 0.9rem;
	}
	.job .small {
		color: var(--ink-2);
	}
	.job.ant {
		flex: 0 0 auto;
		justify-content: center;
		background: var(--surface-3);
	}
	.n {
		font: 800 0.75rem var(--font-mono);
		color: var(--accent-ink);
	}
	.arr {
		align-self: center;
		color: var(--ink-2);
		font-weight: 700;
	}
	.scale,
	.figkey {
		margin-top: -0.4rem;
	}
	.stages li {
		margin-bottom: 0.35rem;
	}
	.feel td,
	.feel th {
		vertical-align: top;
	}
	.effbars {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.75rem;
		margin: 0.75rem 0;
	}
	.effbars > p {
		margin: 0 0 0.4rem;
	}
	.erows {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		gap: 0.45rem 0.6rem;
		align-items: center;
	}
	.erow {
		display: contents;
	}
	.enote {
		white-space: nowrap;
	}
	.etrack {
		display: flex;
		height: 18px;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: 4px;
		overflow: hidden;
	}
	.erf {
		background: var(--series);
	}
	.eheat {
		background: repeating-linear-gradient(45deg, var(--series-2) 0 5px, color-mix(in srgb, var(--series-2) 55%, transparent) 5px 9px);
	}
	.elegend {
		margin: 0.4rem 0 0;
		display: flex;
		align-items: center;
		gap: 0.35rem;
		flex-wrap: wrap;
	}
	.sw {
		display: inline-block;
		width: 14px;
		height: 10px;
		border-radius: 2px;
	}
	.sw.rf {
		background: var(--series);
	}
	.sw.heat {
		background: repeating-linear-gradient(45deg, var(--series-2) 0 3px, color-mix(in srgb, var(--series-2) 55%, transparent) 3px 6px);
	}
	.li {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		margin-right: 0.5rem;
		white-space: nowrap;
	}
	.av {
		display: none;
	}
	.datafig {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.7rem;
		margin: 0.75rem 0;
	}
	.dbox {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		background: var(--surface);
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		padding: 0.45rem 0.6rem;
		line-height: 1.25;
	}
	.dbox .small {
		color: var(--ink-2);
	}
	.dbox.ant {
		background: var(--surface-3);
	}
	.dlinks {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: 0.1rem;
		font-weight: 600;
	}
	.dlinks .muted {
		font-weight: 500;
	}
	@media (max-width: 640px) {
		.jobs,
		.datafig {
			flex-direction: column;
			align-items: stretch;
		}
		.arr {
			transform: rotate(90deg);
		}
		.erows {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.2rem;
		}
		.enote {
			margin-bottom: 0.4rem;
		}
		.dlinks {
			padding: 0.2rem 0;
		}
		.ah {
			display: none;
		}
		.av {
			display: inline;
		}
	}
</style>
