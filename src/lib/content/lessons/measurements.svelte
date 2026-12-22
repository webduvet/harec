<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import MeterBench from '#lib/widgets/measurements/MeterBench.svelte';
	import MeterLoading from '#lib/widgets/measurements/MeterLoading.svelte';
	import CrossNeedle from '#lib/widgets/measurements/CrossNeedle.svelte';
	import EnvelopeDoctor from '#lib/widgets/measurements/EnvelopeDoctor.svelte';
	import TwoToneBench from '#lib/widgets/measurements/TwoToneBench.svelte';
	import AnalyserSweep from '#lib/widgets/measurements/AnalyserSweep.svelte';
	import FaultFinder from '#lib/widgets/measurements/FaultFinder.svelte';
	import { meterCircuitSvg, multimeterSvg, stationChainSvg, spectrumSketchSvg, beamFieldSvg, scopeReadingSvg } from '#lib/circuits/measurements-figs';
	import { makeSignal } from '#lib/waves/scope';
	import { envelopeSvg, STD } from '#lib/waves/measurements-envelope';
	import { sweepSvg } from '#lib/waves/measurements-meters';

	// wide drawings come in two layouts; CSS shows the narrow one on phones
	const meterFace = multimeterSvg();
	const meterFaceN = multimeterSvg({ narrow: true });
	const placeV = meterCircuitSvg('volt', { caption: 'Voltage: across the part', maxWidth: 240 });
	const placeA = meterCircuitSvg('amp', { caption: 'Current: in the line', maxWidth: 240 });
	const placeO = meterCircuitSvg('ohm', { caption: 'Resistance: power off', maxWidth: 240 });
	const chainSwr = stationChainSvg('swr');
	const chainSwrN = stationChainSvg('swr', { narrow: true });
	const chainDummy = stationChainSvg('dummy');
	const chainDummyN = stationChainSvg('dummy', { narrow: true });
	const scopeFig = scopeReadingSvg(makeSignal(0.2e-3, 2, 5, 3), { maxWidth: 420 });
	const healthy = [
		{ svg: envelopeSvg(STD('cw-good'), { plain: true, maxWidth: 300 }), mode: 'CW', what: 'one dot', note: 'a block with gently sloping ends' },
		{ svg: envelopeSvg(STD('ssb-good'), { plain: true, maxWidth: 300 }), mode: 'SSB', what: 'speech', note: 'bursts that fall back to nothing between syllables' },
		{ svg: envelopeSvg(STD('am-good'), { plain: true, maxWidth: 300 }), mode: 'AM', what: 'speech or a tone', note: 'the outline follows the audio; even at full (100 %) modulation it only just touches zero and never stays there' },
		{ svg: envelopeSvg(STD('two-tone-good'), { plain: true, maxWidth: 300 }), mode: 'SSB', what: 'two-tone test', note: 'a steady row of round humps' }
	];
	const spectrumFig = spectrumSketchSvg();
	const spectrumFigN = spectrumSketchSvg({ narrow: true });
	const beamFig = beamFieldSvg();
	const sweepFig = sweepSvg(3650, { maxWidth: 480 });

	const LOADED = {
		R: { sym: 'R', name: 'The resistance you are measuring across', unit: 'ohms (Ω)' },
		R_eq: { sym: 'R eq', name: 'What the circuit really has there while the meter is connected: R and the meter in parallel', unit: 'ohms (Ω)' }
	};
	const VI_SYMS = {
		P: { sym: 'P', name: 'Power', unit: 'watts (W)' },
		V: { sym: 'V', name: 'Voltage, read on the voltmeter', unit: 'volts (V)' },
		I: { sym: 'I', name: 'Current, read on the ammeter', unit: 'amperes (A)' }
	};
	const PEP_SYMS = {
		P_PEP: { sym: 'P PEP', name: 'Peak envelope power: the average power over one RF cycle at the crest of the envelope', unit: 'watts (W)' },
		V_pk: { sym: 'V pk', name: 'Peak voltage at the highest point of the envelope, read off the scope', unit: 'volts (V)' },
		R: { sym: 'R', name: 'Load resistance: normally the 50 Ω dummy load', unit: 'ohms (Ω)' }
	};
</script>

<Block id="multimeter" title="The multimeter" gist="One meter, many jobs: volts, amps and ohms, AC or DC, on ranges from microvolts to around a thousand volts." ref="§17, 17.1">
	<p>
		When a radio misbehaves, you don’t guess: you <b>measure</b>. A doctor carries a bag with a stethoscope, a thermometer and a blood-pressure
		cuff. A radio amateur’s bag holds a multimeter, an <Abbr t="SWR" /> meter, an oscilloscope and a dummy load. This module unpacks that bag, one
		instrument at a time.
	</p>
	<Callout kind="warn">
		<p>
			Some equipment holds voltages that can kill, even after it is unplugged: big capacitors in power supplies and valve amplifiers stay
			charged (as you saw in <a href="/learn/components#valves-ics">Valves and chips</a>). The drill before you touch anything inside: unplug it,
			discharge the capacitors with a shorting stick (an insulated rod wired to the chassis), and check with a meter you have just
			proved on a live source. More in
			<a href="/learn/safety#high-voltage">High voltage and live work</a> later.
		</p>
	</Callout>
	<p>Three basic meters, each named after its unit (<a href="/learn/electricity#units">units and prefixes</a>):</p>
	<table class="mini left">
		<thead><tr><th>Meter</th><th>Measures</th><th>Unit</th><th>Symbol</th></tr></thead>
		<tbody>
			<tr><td><b>Voltmeter</b></td><td>voltage</td><td>volts (V)</td><td><span class="msym" role="img" aria-label="a circle with V">V</span></td></tr>
			<tr><td><b>Ammeter</b></td><td>current</td><td>amperes (A)</td><td><span class="msym" role="img" aria-label="a circle with A">A</span></td></tr>
			<tr><td><b>Ohmmeter</b></td><td>resistance</td><td>ohms (Ω)</td><td><span class="msym" role="img" aria-label="a circle with Ω">Ω</span></td></tr>
		</tbody>
	</table>
	<p>
		A <b>multimeter</b> (or multi-range meter) is all three in one box, with a dial to choose the job. Many also measure capacitance and
		frequency. Almost all are digital today: a <Abbr t="DMM" /> shows a number instead of moving a needle.
	</p>
	<div class="fig wide-only">{@html meterFace}</div>
	<div class="fig narrow-only">{@html meterFaceN}</div>
	<p><b>Ranges.</b> A multimeter covers a huge spread, from millionths of a volt (µV) up to about 1000 V. There are two kinds of meter:</p>
	<ul>
		<li>
			An <b>autoranging</b> meter picks the range for you.
		</li>
		<li>
			On a <b>manual</b> meter you choose: pick the <i>lowest range that is still above</i> what you expect. That shows the most digits. If
			you have no idea, start on the highest range and work down.
		</li>
	</ul>
	<p>
		If the value is too big for the range, the display shows <b class="mono"><Abbr t="OL" /></b>, for overload. On the ohms range, <Abbr t="OL" /> also
		means “no connection at all”: the resistance is too high to measure.
	</p>
	<p>
		<b><Abbr t="AC" /> or <Abbr t="DC" />.</b> On many meters you must tell the meter which kind you are measuring. <b>V⎓</b> (a straight line over a dashed one) is for
		steady <Abbr t="DC" /> voltages, like a battery. <b>V~</b> (a wiggle) is for <Abbr t="AC" />, like the mains, and the meter shows its
		<Abbr t="rms" /> value (<a href="/learn/ac-signals#rms">peak, peak-to-peak and rms</a>). Point a meter set to V~ at a battery and it reads
		about 0, not because the battery is flat, but because a battery has no <Abbr t="AC" /> to see.
	</p>
	<Callout kind="tip">
		<p>
			The black lead <b>always</b> goes in the <Abbr t="COM" /> socket. The red lead moves to the mA or A socket only when you measure current. Forget to move
			it back, then touch a power supply, and you blow the meter’s fuse: the classic multimeter accident.
		</p>
	</Callout>
	<Drill title="Inside an analogue meter" level="rabbit">
		<p>
			Older meters have a needle on a scale. The needle is fixed to a small coil of wire that can turn between the poles of a magnet. Current
			through the coil makes it a little electromagnet, so it twists, against a fine spring that tries to pull it back. More current, more
			twist, further the needle swings. Every analogue meter range is built around that one moving coil, with resistors added to set the range.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>Two exam questions come from this module. Favourites: where each meter goes, the scope’s axes, and the <Abbr t="SWR" /> meter.</p>
	</Callout>
	<Check qid="ms-meter-ac-dc" />
</Block>

<Block id="connect" title="Across, in line, or switched off" gist="Voltmeters go across a part, ammeters go in the line, and ohmmeters only touch a circuit with the power off." ref="§17.1.1–17.1.3">
	<p>
		Two reminders from <a href="/learn/electricity#voltage">Electricity</a>: voltage is always measured <i>between two points</i>, and in a
		series circuit every part carries the same current, while parts in parallel share the same voltage
		(<a href="/learn/electricity#circuits">circuits</a>). Those two facts decide where each meter goes.
	</p>
	<div class="fig three">
		<div>{@html placeV}</div>
		<div>{@html placeA}</div>
		<div>{@html placeO}</div>
	</div>
	<p>
		<b>Voltage: across.</b> To measure how high a waterfall is, you need a point at the top and a point at the bottom. A voltmeter is the
		same: one probe each side of the part, <b>across</b> it, in parallel. Nothing has to be unplugged.
	</p>
	<p>
		<b>Current: in the line.</b> A traffic counter only counts cars that drive over it, so it has to sit <i>in</i> the lane. An ammeter is
		the same: <b>break the circuit</b> and let the current flow <b>through</b> the meter, in series. On circuit boards there is often a
		removable wire bridge, a <b>link</b>, just for this: lift it and put the meter in the gap.
	</p>
	<p>
		<b>Resistance: power off.</b> An ohmmeter pushes a small current of its own, from its internal battery, through the part. It measures the
		voltage that current makes and works out R = V ÷ I (<a href="/learn/electricity#ohms-law">Ohm’s law</a>). Any other voltage in the
		circuit mixes into that and spoils the reading, and it can damage the meter, so the circuit must be <b>dead</b>. Two more rules:
	</p>
	<ul>
		<li>
			The ohmmeter measures <i>every</i> path between its probes. If other parts are connected around the one you test, you read the
			combination. A 3 kΩ resistor with a 6 kΩ resistor across it reads 2 kΩ (<a href="/learn/resistors#parallel">parallel resistors</a>).
			Lift one end of the part, or take it out, to measure it alone.
		</li>
		<li>
			The ohmmeter’s battery voltage can be enough to damage some delicate semiconductors, such as transistors. Treat them with care.
		</li>
	</ul>
	<Widget id="meter-bench" title="Probe the circuit" challenge="Make all three measurements correctly.">
		<MeterBench />
	</Widget>
	<Callout kind="warn">
		<p>
			An ammeter has almost no resistance inside, so it is nearly a short circuit. Put it across a battery or a supply and a huge current flows:
			the fuse blows, or the meter is damaged. Even in the right place, the high-current ranges (like 10 A) are only for short measurements.
		</p>
	</Callout>
	<Callout kind="memory">
		<p>Volts across. Amps in the line. Ohms only when it’s dead.</p>
	</Callout>
	<Drill title="Clamp meters: current without cutting the wire" level="rabbit">
		<p>
			A clamp meter has jaws that close around one wire. Current in the wire makes a magnetic field around it, and the jaws sense that field, so
			the meter can show the current without breaking the circuit. Clamp just one wire: around a whole cable, the current going out and the
			current coming back cancel and you read zero.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>
			Exam drawings label each meter V or A and ask which one is connected the right way. The right answer has the A in series (in the line)
			and the V across the part. A V in series, or an A across a part or a battery, is a wrong option.
		</p>
	</Callout>
	<Check qid="ms-ammeter-series" />
	<Check qid="ms-in-circuit" label="In-circuit reading" />
</Block>

<Block id="meter-errors" title="When the meter changes the answer" gist="Every meter disturbs what it measures. A good voltmeter has a very high resistance; a good ammeter a very low one." ref="§17.1–17.1.2">
	<p>
		Every time you check a tyre with a pressure gauge, a little puff of air escapes. A good gauge lets out so little that the reading is still
		right. Meters are the same: connecting one always changes the circuit a little. The trick is to make that little.
	</p>
	<ul>
		<li>
			<b>A voltmeter</b> sits in parallel with the part, so a small current flows through the meter instead of the part. The meter’s own
			resistance, R<sub>m</sub>, is in parallel with what you measure. The ideal voltmeter has a <b>very high</b> resistance: a typical
			<Abbr t="DMM" /> has about 10 MΩ inside on its volts ranges; an old analogue meter far less. Trouble starts when the circuit’s own
			resistances are high. It is exactly the loaded <a href="/learn/resistors#divider">voltage divider</a>: the meter is the load that pulls
			the voltage down.
		</li>
		<li>
			<b>An ammeter</b> sits in series, so its resistance adds to the circuit’s and the current drops a little. The ideal ammeter has a
			<b>very low</b> resistance. Trouble starts in circuits whose own resistance is low.
		</li>
	</ul>
	<Widget id="meter-loading" title="Does the meter change the answer?" challenge="Complete all four missions.">
		<MeterLoading />
	</Widget>
	<div class="card flat example">
		<p class="eyebrow">Rule of thumb</p>
		<p>
			For a reading within about 1 %, a voltmeter needs at least 100 times the resistance of what it is connected across, and an ammeter at
			most a hundredth of the resistance in the circuit.
		</p>
	</div>
	<p>Three more traps:</p>
	<ul>
		<li>
			<b>Frequency.</b> Ordinary meters read <Abbr t="AC" /> correctly only over a limited range of frequencies, such as mains and audio. At radio
			frequencies they read wrongly or not at all: use a meter or probe made for <Abbr t="RF" />.
		</li>
		<li>
			<b><Abbr t="RF" /> pickup.</b> Close to a transmitter or its antenna, the meter’s leads pick up <Abbr t="RF" /> like a little antenna, and the readings jump about.
		</li>
		<li>
			<b>Wave shape.</b> Cheaper meters work out the <Abbr t="rms" /> value by assuming the wave is a sine. On a square wave, or anything else that isn’t a
			sine, they can be noticeably wrong. A <b>true-<Abbr t="rms" /></b> meter measures the real heating value whatever the shape.
		</li>
	</ul>
	<Drill title="Work it out: how much does the meter pull the voltage down?" level="deeper">
		<p>The meter and the resistance it is connected across act as two resistors in parallel:</p>
		<Formula block tex={'R_{\\text{eq}} = \\frac{R \\times R_m}{R + R_m}'} symbols={LOADED} />
		<p>
			Example: 10 V across two 100 kΩ resistors in series should put 5 V across the bottom one. Measure it with an analogue meter of 200 kΩ:
			100 kΩ and 200 kΩ in parallel make 66.7 kΩ. The divider is now 100 kΩ over 66.7 kΩ, so the meter shows 10 × 66.7 ÷ 166.7 = <b>4.0 V</b>,
			not 5 V. A 10 MΩ meter would show 4.98 V.
		</p>
	</Drill>
	<Drill title="Ohms per volt" level="rabbit">
		<p>
			Analogue meters were rated in “ohms per volt”, for example 20 kΩ per volt. Multiply by the range to get the meter’s resistance: on the
			10 V range that is 20 k × 10 = 200 kΩ. Switch to a lower range and the meter loads the circuit even more.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>Ideal voltmeter: very high resistance. Ideal ammeter: very low resistance.</p>
	</Callout>
	<Check qid="ms-loading-which" />
</Block>

<Block id="swr-power" title="Power and SWR meters" gist="An SWR meter samples the power going out and the power coming back. Net power = forward − reflected, and the needles cross on the SWR." ref="§17.2">
	<p>
		<b>Power from two readings.</b> Power is voltage times current (<a href="/learn/electricity#power">power</a>), so a voltmeter and an
		ammeter between them give you watts:
	</p>
	<Formula block tex={'P = V \\times I'} symbols={VI_SYMS} />
	<p>
		Example: a rig that draws 18 A from a 13.8 V supply takes in 13.8 × 18 ≈ <b>250 W</b> of <Abbr t="DC" /> power (the supply’s own meters, or a clamp
		meter, show the current). Only part of that comes out as <Abbr t="RF" />; the rest warms the heat sink
		(<a href="/learn/transmitters#efficiency">efficiency</a>). For <Abbr t="RF" /> into a 50 Ω dummy load, use the <Abbr t="rms" /> voltage and P = V² ÷ R: 50 V <Abbr t="rms" />
		across 50 Ω is 50 × 50 ÷ 50 = <b>50 W</b>. In practice nobody does the sum for <Abbr t="RF" />: an <b><Abbr t="RF" /> power meter</b> (a wattmeter) sits in the
		coax and shows watts directly.
	</p>
	<p>
		<b>Average or peak?</b> You met <Abbr t="PEP" /> in <a href="/learn/transmitters#power">PEP and average power</a>: the average power over
		one <Abbr t="RF" /> cycle at the crest of the envelope, the figure that power limits use. An ordinary average-reading meter on <Abbr t="SSB" /> speech
		shows far less than the <Abbr t="PEP" />, because voice peaks are brief and there is nothing in the pauses. On <Abbr t="FM" /> or a steady carrier the
		power never changes, so average and peak agree.
	</p>
	<Callout kind="ireland">
		<p>
			A reminder from Transmitters: Irish power limits are <Abbr t="PEP" />, measured at the output of the transmitter, or of the amplifier if you use one
			(<a href="/learn/bandplans#power-limits">power limits</a>). To measure <Abbr t="SSB" /> <Abbr t="PEP" /> the way the Irish rules expect, feed the transmitter a
			steady 1 kHz tone.
		</p>
	</Callout>
	<p>
		<b>Forward and reflected.</b> From <a href="/learn/feedlines#swr">Standing wave ratio</a> you know that a mismatched antenna sends some power back
		down the coax, measured as <Abbr t="SWR" />. An <b><Abbr t="SWR" /> meter</b> has a small sampler inside that feels the wave heading out to the antenna
		(<b>forward</b>) and, separately, the wave coming back (<b>reflected</b>). It is also called a <b><Abbr t="VSWR" /> meter</b>, an <b><Abbr t="SWR" /> bridge</b> or a <b>reflectometer</b>.
	</p>
	<Callout kind="analogy">
		<p>
			Kick balls at a goal: most go into the net, a few hit the post and roll back to you. The balls you kick are forward power, the ones that
			roll back are reflected, and the ones that stay in the net are the net power.
		</p>
	</Callout>
	<Formula block tex={'P_{\\text{net}} = P_{\\text{fwd}} - P_{\\text{ref}}'} />
	<p>Example: 75 W forward and 3 W reflected means 75 − 3 = <b>72 W</b> actually reaches the antenna.</p>
	<ul>
		<li><b>1:1</b> is perfect: the reflected needle doesn’t move at all, and net power equals forward power.</li>
		<li><b>Around 1.5</b> is fine.</li>
		<li><b>2 and above:</b> many solid-state transceivers start cutting their own power to protect themselves.</li>
		<li><b>∞</b> (infinity): everything is coming back. There is an open or short circuit somewhere in the feed line or antenna.</li>
	</ul>
	<Callout kind="warn">
		<p>If the <Abbr t="SWR" /> suddenly jumps to ∞, stop transmitting at once and find the fault before the transmitter is damaged.</p>
	</Callout>
	<p>
		<b>The cross-needle meter.</b> A popular kind has two needles on one face. The left needle swings right to show forward power; the right
		needle swings left to show reflected power. Where they cross, printed curves give the <Abbr t="SWR" /> directly, with no maths. Look closely at the
		power scales: they are spread out at the low end and crowded together near full scale, because the needle follows the <Abbr t="RF" /> voltage, not the
		power. Count the ticks carefully near the top of each scale.
	</p>
	<Widget id="cross-needle" title="Read the SWR meter" challenge="Read 3 meters on your own, without “Show me”.">
		<CrossNeedle />
	</Widget>
	<p>
		<b>Where it goes.</b> Transceivers show power and <Abbr t="SWR" /> themselves, but a separate meter is handy, especially after an external amplifier, so
		it measures what you really send out. It goes <b>before the final low-pass filter</b>: the meter’s detector diodes (one-way valves for
		current, see <a href="/learn/components#diode">Diodes</a>) can make a tiny amount of harmonics, and the filter removes them
		(<a href="/learn/ac-signals#harmonics">harmonics</a>). It is the same line-up as <a href="/learn/transmitters#station"><AbbrText text="the HF station" interactive={false} /></a>
		in Transmitters:
	</p>
	<div class="fig wide-only">{@html chainSwr}</div>
	<div class="fig narrow-only">{@html chainSwrN}</div>
	<Drill title="Why the shack can flatter your antenna" level="deeper">
		<p>
			Long or lossy coax (<a href="/learn/feedlines#loss">line loss</a>) eats some of the reflected power on its way back. So an <Abbr t="SWR" /> meter in
			the shack shows a better <Abbr t="SWR" /> than there really is at the antenna. A suspiciously perfect <Abbr t="SWR" /> on a long run of thin coax is worth a second
			look.
		</p>
	</Drill>
	<Drill title="SWR from the two powers" level="rabbit">
		<p>The curves on a cross-needle meter come from this formula:</p>
		<Formula block tex={'\\text{SWR} = \\frac{1 + \\sqrt{P_{\\text{ref}} \\div P_{\\text{fwd}}}}{1 - \\sqrt{P_{\\text{ref}} \\div P_{\\text{fwd}}}}'} />
		<p>Example: 90 W forward, 10 W reflected. 10 ÷ 90 = 1/9, and √(1/9) = 1/3. <Abbr t="SWR" /> = (1 + 1/3) ÷ (1 − 1/3) = (4/3) ÷ (2/3) = <b>2</b>.</p>
	</Drill>
	<Callout kind="exam">
		<p>Net power = forward − reflected. The <Abbr t="SWR" /> meter goes before the low-pass filter. <Abbr t="SWR" /> ∞ means stop transmitting.</p>
	</Callout>
	<Check qid="ms-net-power" />
	<Check qid="ms-swr-placement" label="One more" />
</Block>

<Block id="oscilloscope" title="The oscilloscope" gist="An oscilloscope draws voltage up the screen against time across it. That view is called the time domain." ref="§17.3">
	<p>
		You met the scope in <a href="/learn/ac-signals#frequency"><AbbrText text="AC & sine waves" interactive={false} /></a>, with its TIME/<Abbr t="DIV" /> and VOLTS/DIV knobs. Think of a
		hospital heart monitor: time runs across the screen and the size of each beat goes up. A scope is a heart monitor for voltages, which can
		change millions of times faster.
	</p>
	<ul>
		<li><b>Horizontal axis: time</b>, set by TIME/DIV (time per square).</li>
		<li><b>Vertical axis: voltage</b>, the size of the signal, set by VOLTS/DIV.</li>
	</ul>
	<p>
		A picture of a signal over time is called the <b>time domain</b> (<a href="/learn/dsp-sdr#domains">two ways to look at a signal</a>).
		Later in this module the spectrum analyser shows the other view: frequency across the screen.
	</p>
	<p>
		Scopes come as bench instruments, handheld ones and boxes that plug into a computer, and some transceivers have a scope view built in. To
		fit a signal, turn TIME/DIV until you see a few whole cycles, and VOLTS/DIV until the trace fills most of the height: like zooming a camera
		until the subject fills the frame.
	</p>
	<div class="fig">{@html scopeFig}</div>
	<div class="card flat example">
		<p class="eyebrow">Reading it</p>
		<p>
			The peak is 3 squares × 2 V = <b>6 V</b>, so peak-to-peak is 12 V and <Abbr t="rms" /> is 0.707 × 6 = <b>4.24 V</b>. One cycle spans 5 squares ×
			200 µs = 1000 µs = 1 ms, so the frequency is 1 ÷ 0.001 s = <b>1 kHz</b>.
		</p>
	</div>
	<Drill title="Two channels and bandwidth" level="deeper">
		<p>
			Most scopes have two or more inputs, so you can show what goes into a device and what comes out, one above the other. Every scope also has
			a top frequency it can follow, its bandwidth: to see an <Abbr t="HF" /> signal itself, not just its outline, you need a scope rated well
			above that frequency.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>Scope: across = time, up = voltage. Spectrum analyser: across = frequency.</p>
	</Callout>
	<Check qid="ms-scope-axes" />
	<Check qid="ms-scope-read" label="Read the screen" />
</Block>

<Block id="envelope" title="Reading the RF envelope" gist="The outline of an RF signal on a scope shows key clicks, flat-topping, over-processing and overmodulation at a glance." ref="§17.4">
	<p>
		Slow the scope down to milliseconds per square and the <Abbr t="RF" /> cycles pack together, thousands of them in every square, into a solid glowing
		band. Its outline, rising and falling with the modulation, is the <b>envelope</b>. Wave a sparkler fast in the dark and you see the shape
		it traces, not the spark itself: the envelope is that shape.
	</p>
	<p>
		Healthy envelopes look like this, mode by mode (each mode is explained in
		<a href="/learn/modulation#riding">Modulation</a>):
	</p>
	<div class="gallery">
		{#each healthy as h (h.what)}
			<figure>
				{@html h.svg}
				<figcaption><b><Abbr t={h.mode} />: {h.what}</b>: {h.note}</figcaption>
			</figure>
		{/each}
	</div>
	<p>And these are the faults to spot:</p>
	<ul>
		<li>
			<b>Key clicks.</b> A <Abbr t="CW" /> dot whose edges are almost vertical, much faster than the few milliseconds recommended in
			<a href="/learn/modulation#cw">CW keying</a>. Others hear clicks either side of your signal.
		</li>
		<li>
			<b>Over-processing.</b> On <Abbr t="SSB" />, too much speech compression or microphone gain: the envelope never falls back towards zero between
			syllables. It is always “on”.
		</li>
		<li><b>Flat-topping.</b> The tops are sliced flat because a stage is overdriven and has run out of room. The cure is less drive.</li>
		<li>
			<b><Abbr t="AM" /> overmodulation.</b> The troughs are squashed down to zero and stay there for a moment: the carrier is switched off, which splatters
			over nearby frequencies.
		</li>
	</ul>
	<p>
		<b>The two-tone test.</b> Speech makes a jumpy, ever-changing envelope that is hard to judge. So instead, two steady audio tones at once
		(we use 700 Hz and 1900 Hz) go into the microphone input of an <Abbr t="SSB" /> transmitter. The two tones beat together, giving a steady row of round
		humps. If the transmitter is <b>linear</b>, meaning its output is an exact, bigger copy of its input, the humps stay round; if a stage is
		overdriven, their tops go flat. The test is used to check an <Abbr t="SSB" /> transmitter’s linearity, and to set up its automatic level control
		(<Abbr t="ALC" />) and speech compression.
	</p>
	<Callout kind="tip">
		<p>For the exam, know <i>why</i> you would do a two-tone test. You don’t need to interpret every pattern.</p>
	</Callout>
	<p>
		<b>Measuring <Abbr t="PEP" /> with a scope.</b> In <a href="/learn/transmitters#power">Transmitters</a> you worked out <Abbr t="PEP" /> from a voltage. Here is where
		that voltage comes from. Let the transmitter feed a 50 Ω dummy load (a big resistor that soaks up the power: it gets its own section at the
		end of this module), and read the highest crest of the envelope on the scope. Turn that peak into <Abbr t="rms" />, then use P = V² ÷ R:
	</p>
	<Formula block tex={'P_{\\text{PEP}} = \\frac{(0.707 \\times V_{\\text{pk}})^2}{R}'} symbols={PEP_SYMS} />
	<p>Example: the crests reach 200 V → 0.707 × 200 = 141.4 V <Abbr t="rms" /> → 141.4 × 141.4 ÷ 50 ≈ <b>400 W <Abbr t="PEP" /></b>.</p>
	<Callout kind="warn">
		<p>
			400 W into 50 Ω means 200 V at the crests. Connect a scope through a proper attenuator or a sampling tap made for the job, never straight
			onto a high-power line.
		</p>
	</Callout>
	<Widget id="envelope-doctor" title="Envelope doctor" challenge="Diagnose 5 signals correctly, first time.">
		<EnvelopeDoctor />
	</Widget>
	<Drill title="Why sharp edges spread out" level="rabbit">
		<p>
			A sudden step can only be built from many sine waves added together, including lots of high harmonics
			(<a href="/learn/dsp-sdr#shapes">not every wave is a sine</a>). So a <Abbr t="CW" /> signal switched on and off hard is really a whole spray of extra
			frequencies either side of the carrier: the clicks.
		</p>
	</Drill>
	<Drill title="When the humps don’t line up" level="deeper">
		<p>
			In a two-tone test, humps of different heights, or humps that don’t come down cleanly to the base line, also point to trouble: an
			overdriven stage, or a carrier that hasn’t been suppressed properly. A related check, the trapezoid test, shows linearity as a shape with
			straight sides.
		</p>
	</Drill>
	<Check qid="ms-flat-top" />
	<Check qid="ms-pep-from-scope" label="Power from the scope" />
</Block>

<Block id="spectrum" title="Test signals and the spectrum analyser" gist="A signal generator feeds a known test signal in; a spectrum analyser shows every frequency that comes out." ref="§17.5–17.6">
	<p>
		You have built a preamp and hope it gives 20 <Abbr t="dB" /> of gain. How can you tell? You need a known signal going in, and a way to look at what
		comes out. The known signal comes from a <b>signal generator</b>: you dial in the frequency and the level, at audio (<Abbr t="AF" />) or
		radio (<Abbr t="RF" />) frequencies, and it makes a clean, steady wave. Inside is a tunable oscillator, a <Abbr t="VFO" />.
	</p>
	<p>
		Connect it to the <Abbr t="DUT" /> (the device under test, here your preamp) and put a scope or an analyser on the output. Now compare.
		How much bigger is the output? That is the gain. Is it still the same clean wave, or has the preamp bent it out of shape or added new
		frequencies? It is a treadmill test at the doctor’s: a known workload in, then you watch how the heart copes.
	</p>
	<p>
		<b>The spectrum analyser</b> shows <b>frequency across</b> the screen and <b>signal level up</b>, in decibels: every 10 dB down is ten
		times less power (<a href="/learn/decibels#three-and-ten">three for two, ten for ten</a>). That is the <b>frequency domain</b>, like the
		bouncing bass, middle and treble bars on a music player, but finely detailed.
	</p>
	<p>
		You have seen a view like this before: the <a href="/learn/dsp-sdr#sdr">waterfall</a> on an <Abbr t="SDR" />. But a waterfall only shows what your
		receiver picks up from the air. A bench analyser is a measuring instrument. Protect its input with an attenuator, clip it onto any stage
		inside a transmitter that is feeding a dummy load, and read off the level of every frequency it finds, in calibrated decibels.
	</p>
	<div class="fig wide-only">{@html spectrumFig}</div>
	<div class="fig narrow-only">{@html spectrumFigN}</div>
	<p>What a spectrum analyser can show you about a transmitter:</p>
	<ul>
		<li><b>Harmonics</b>: copies of the signal at 2, 3, 4… times its frequency.</li>
		<li><b>Key clicks</b> and <b>splatter</b>: your signal spilling onto nearby frequencies.</li>
		<li><b>Spurious signals</b> and <b>parasitic oscillations</b>: stray signals the transmitter should never make.</li>
		<li>
			<b>Intermodulation products</b> (<Abbr t="IMD" />, see <a href="/learn/components#distortion">Overdrive and distortion</a>): new frequencies
			made when two signals pass through something that isn’t perfectly linear.
		</li>
	</ul>
	<p>
		Use a scope and an analyser together and you see everything: how the signal changes in time, and which frequencies it contains. Some
		boxes do both, plus a signal generator.
	</p>
	<p>
		The two-tone test is the perfect example. An overdriven amplifier makes new frequencies: <b>intermodulation products</b> next to the two
		tones. The nearest ones are called <b>3rd-order</b> products, the next ones out 5th-order. On the analyser, “−35 dB” means 35 dB below a
		tone: about 3000 times weaker. Here the products can show up on the analyser before the scope picture looks wrong.
	</p>
	<Widget id="two-tone" title="Two-tone test bench" challenge="Complete all three missions.">
		<TwoToneBench />
	</Widget>
	<Callout kind="exam">
		<p>Spectrum analyser: horizontal axis = frequency. Scope: horizontal axis = time.</p>
	</Callout>
	<Check qid="ms-sa-shows" />
</Block>

<Block id="counter-field" title="Frequency counter and field-strength meter" gist="A frequency counter keeps you inside the band; a field-strength meter compares RF levels but can’t certify safety." ref="§17.7–17.8">
	<p>
		<b>Know your frequency.</b> You may transmit only on frequencies your licence allows, so you have to know exactly where you are. Modern
		transceivers have an accurate, calibrated display, and equipment sold in the <Abbr t="EU" /> must meet the Radio Equipment Directive
		(<Abbr t="RED" />) and carry the <Abbr t="CE" /> mark, short for Conformité Européenne (<a href="/learn/licence#ce-marking">the CE
		mark</a>). With home-built or older equipment you can’t trust the dial,
		so you measure with a <b>frequency counter</b>. Like a turnstile counting people per second, it counts cycles in a fixed time.
	</p>
	<Callout kind="ireland">
		<p>
			As you saw in <a href="/learn/licence#technical">A well-engineered station</a>, Irish law requires you to transmit only on the frequencies
			allocated to amateurs. If you build your own transmitter or use an older one, check its frequency with a frequency counter.
		</p>
	</Callout>
	<p>
		<b>The field-strength meter</b> shows how strong the <Abbr t="RF" /> field is where it stands, in <i>relative</i> terms: stronger here, weaker there.
		That is perfect for checking which way a beam antenna radiates best (walk around it with the meter) and for finding <Abbr t="RF" /> hot spots. Think
		of the signal bars on a phone: great for “better here than there”, useless as a certificate.
	</p>
	<div class="fig">{@html beamFig}</div>
	<Callout kind="warn">
		<p>
			A simple field-strength meter can’t prove your station meets the <Abbr t="RF" /> exposure limits (<a href="/learn/safety#rf-exposure">RF exposure</a>).
			That needs professionally calibrated equipment, read remotely: your own body near a hand-held meter can upset the reading by as much as
			90 %.
		</p>
	</Callout>
	<p>
		<b>Electric and magnetic.</b> An <Abbr t="RF" /> field has an electric part and a magnetic part (<a href="/learn/radio-waves#fields">fields</a>).
		Simple meters only measure the electric field and work out the magnetic one from it. That works far from the antenna, where the two keep
		a fixed ratio. Close to the antenna, in the <b>near field</b>, they don’t, and better meters measure both separately.
	</p>
	<Drill title="How a counter counts" level="rabbit">
		<p>
			A counter opens a “gate” for an exact time, often 1 second, and counts the cycles that pass. 7 050 123 cycles in 1 s is 7.050123 MHz. A 1 s
			gate gives 1 Hz resolution; a 0.1 s gate is ten times faster but only reads to the nearest 10 Hz.
		</p>
	</Drill>
	<Drill title="Why your body spoils the reading" level="deeper">
		<p>
			You are a big bag of salty water, and that conducts. Standing next to the meter you soak up some of the field, re-radiate some of it and
			bend the rest, so the meter sees a field that isn’t the one that would be there without you. That is why serious measurements are read
			remotely.
		</p>
	</Drill>
	<Check qid="ms-field-compliance" />
</Block>

<Block id="analyser" title="The antenna analyser" gist="A low-power oscillator plus an SWR bridge: sweep an antenna across a band and see its SWR, resistance and reactance." ref="§17.9">
	<p>
		Imagine checking a new antenna without putting a single watt on the air. That is what an <b>antenna analyser</b> is for. Inside it is a
		tiny transmitter of its own, a whisper of a test signal that it can tune across many bands, and the same kind of forward-and-reflected
		sampler as in an <Abbr t="SWR" /> meter. Like an echo sounder on a boat, it sends a quiet “ping” at each frequency and listens to how much comes back.
	</p>
	<p>
		Besides <Abbr t="SWR" />, it shows the antenna’s <b>impedance</b> in two parts: <b>resistance R</b>, and <b>reactance X</b>, the <Abbr t="AC" /> “resistance” of
		coils and capacitors (<a href="/learn/resonance#reactance">reactance</a>). X is positive when the antenna behaves like a coil, negative when it
		behaves like a capacitor, and at the antenna’s <b>resonant frequency</b> the two effects cancel: X ≈ 0. A popular kind of analyser is the
		<Abbr t="VNA" />, either on its own or connected to a computer.
	</p>
	<p>What you can do with one:</p>
	<ul>
		<li>check the <Abbr t="SWR" /> across a whole band before you ever transmit;</li>
		<li>find the resonant frequency: the dip in <Abbr t="SWR" />, where X ≈ 0;</li>
		<li>see how much bandwidth the antenna has;</li>
		<li>estimate the loss in a feed line, and adjust an antenna while you watch.</li>
	</ul>
	<div class="fig">{@html sweepFig}</div>
	<div class="card flat example">
		<p class="eyebrow">Reading a sweep</p>
		<p>
			This 80 m dipole has its lowest <Abbr t="SWR" />, about 1.2, at <b>3650 kHz</b>: that is its resonance. The <Abbr t="SWR" /> stays below 2 from about 3600 to
			3700 kHz, a <b>2:1 bandwidth</b> of about 100 kHz. At the band edges it climbs above 5, off the top of the chart: to use those parts of
		the band you would need an
			<Abbr t="ATU" /> (<a href="/learn/feedlines#atu">the antenna tuning unit</a>), or a retrim.
		</p>
	</div>
	<p>
		<b>Too long or too short?</b> A longer antenna resonates at a lower frequency (<a href="/learn/antennas#half-wave">the half-wave
		antenna</a>). So if the dip is
		too low, the antenna is too long: shorten it a little at a time, sweeping again after each cut. If the dip is too high, lengthen it.
	</p>
	<Widget id="analyser-sweep" title="Sweep the antenna" challenge="Complete all three missions.">
		<AnalyserSweep />
	</Widget>
	<Callout kind="tip">
		<p>Sweep first, transmit later. Cut wire a little at a time: it is much easier to take some off than to put it back.</p>
	</Callout>
	<Drill title="The V in VNA" level="rabbit">
		<p>
			“Vector” means the analyser measures not just <i>how much</i> of its signal comes back, but also <i>when</i>: the echo’s timing (its
			phase) compared with what was sent. That timing is what lets it split the impedance into R and X.
		</p>
	</Drill>
	<Check qid="ms-analyser-read" />
</Block>

<Block id="dummy-load" title="The dummy load" gist="A 50 Ω resistor that swallows your transmitter’s power as heat: test without radiating, and hunt down faults." ref="§17.10">
	<p>
		Many tests need the transmitter to be transmitting, but you don’t want to send a signal over the air while you adjust things. A
		<b>dummy load</b> lets the transmitter work flat out while nothing is radiated, so nobody gets interference. A car on a rolling road at the
		garage does the same: engine at full power, car going nowhere.
	</p>
	<p>
		A dummy load has a known impedance, almost always <b>50 Ω</b>, and it is <b>purely resistive</b>: no reactance, built from special
		resistors that don’t act like coils. So the transmitter sees a perfect match, <Abbr t="SWR" /> 1:1.
	</p>
	<p><b>Ratings are power for a time</b>, as you saw in <a href="/learn/transmitters#station"><AbbrText text="The HF station" interactive={false} /></a>. A dummy load soaks up heat and needs time to get rid of it. Two examples:</p>
	<table class="mini left">
		<tbody>
			<tr><td>pocket-size load</td><td>50 W for about 30 seconds</td></tr>
			<tr><td>oil-filled can</td><td>1 kW for 20 seconds, or 150 W for 4 minutes</td></tr>
		</tbody>
	</table>
	<Callout kind="warn">
		<p>
			Too much power for too long and a dummy load can leak its oil or burn. Repeated tests add up, so let it cool down between them.
		</p>
	</Callout>
	<p>
		<b>Fault-finding by swapping.</b> High <Abbr t="SWR" />, and you don’t know which part is to blame? Use the dummy load to test the station one piece at
		a time:
	</p>
	<ol>
		<li>Disconnect everything and put the dummy load straight on the transceiver. Transmit briefly at low power: the <Abbr t="SWR" /> should be 1:1.</li>
		<li>Reconnect the next part, and move the dummy load to its far end. Check the <Abbr t="SWR" /> again.</li>
		<li>Keep going, one part at a time. When the <Abbr t="SWR" /> jumps up, the part you just added is the suspect.</li>
		<li>Fine with the dummy load at the end of the coax, but high with the antenna connected? Then the antenna itself is the problem.</li>
	</ol>
	<Callout kind="memory">
		<p>Move the dummy load one step further out each time.</p>
	</Callout>
	<p>
		Because it is used so often, many stations keep a dummy load permanently connected through a switch, as in the station drawing from
		earlier:
	</p>
	<div class="fig wide-only">{@html chainDummy}</div>
	<div class="fig narrow-only">{@html chainDummyN}</div>
	<Widget id="fault-finder" title="SWR detective" challenge="Find the faulty part in 3 stations.">
		<FaultFinder />
	</Widget>
	<Drill title="Inside a dummy load" level="rabbit">
		<p>
			Small dummy loads are rows of flat film resistors clamped to a finned heat sink. Bigger ones sink a resistor in a can of oil, which
			carries the heat away to the can’s walls. Either way, the <Abbr t="RF" /> ends up as nothing more than warmth.
		</p>
	</Drill>
	<Check qid="ms-substitution-diagnose" />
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
	.fig.narrow-only {
		display: none;
	}
	.fig.three {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.5rem;
		align-items: start;
	}
	.gallery {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
		margin: 0.75rem 0;
	}
	.gallery figure {
		margin: 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
	}
	.gallery figcaption {
		font-size: 0.85rem;
		margin-top: 0.3rem;
		text-align: center;
	}
	.example {
		padding: 0.75rem 0.9rem;
		margin: 0.75rem 0;
	}
	.example p {
		margin: 0 0 0.3rem;
	}
	.mini {
		font-size: 0.88rem;
		margin: 0.5rem 0 0.75rem;
	}
	.mini td,
	.mini th {
		padding: 0.2rem 0.6rem;
		text-align: left;
	}
	.msym {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.6em;
		height: 1.6em;
		border: 2px solid var(--ink);
		border-radius: 50%;
		font-weight: 700;
	}
	@media (max-width: 640px) {
		.fig.three,
		.gallery {
			grid-template-columns: 1fr;
		}
		.fig.wide-only {
			display: none;
		}
		.mini td,
		.mini th {
			padding: 0.2rem 0.3rem;
		}
		.fig.narrow-only {
			display: flex;
		}
	}
</style>
