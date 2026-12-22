<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import DiodeBench from '#lib/widgets/components/DiodeBench.svelte';
	import TransistorLab from '#lib/widgets/components/TransistorLab.svelte';
	import TransformerBench from '#lib/widgets/components/TransformerBench.svelte';
	import BridgeBuilder from '#lib/widgets/components/BridgeBuilder.svelte';
	import PsuBench from '#lib/widgets/components/PsuBench.svelte';
	import ClassBias from '#lib/widgets/components/ClassBias.svelte';
	import OverdriveLab from '#lib/widgets/components/OverdriveLab.svelte';
	import {
		ampChainSvg,
		bjtSymbolSvg,
		classOutputSvg,
		diodeAnatomySvg,
		diodeSymbolSvg,
		miniWaveSvg,
		rectifierTraceSvg,
		transformerSymbolSvg,
		triodeCutawaySvg,
		triodeSymbolSvg,
		zenerRegSvg,
		type DiodeKind,
		type MiniWave
	} from '#lib/circuits/components-symbols';

	const anatomy = diodeAnatomySvg();
	const FAMILY: { kind: DiodeKind; name: string; job: string; deeper?: boolean }[] = [
		{ kind: 'diode', name: 'Rectifier diode', job: 'Turns AC into DC' },
		{ kind: 'zener', name: 'Zener diode', job: 'Holds a voltage steady (used backwards)' },
		{ kind: 'led', name: 'LED', job: 'Gives out light: arrows point out' },
		{ kind: 'photo', name: 'Photodiode', job: 'Senses light: arrows point in' },
		{ kind: 'varicap', name: 'Varicap', job: 'A voltage-tuned capacitor', deeper: true }
	];
	const familySvgs = FAMILY.map((d) => ({ ...d, svg: diodeSymbolSvg(d.kind, 120, 64) }));
	const zenerReg = zenerRegSvg();
	const npn = bjtSymbolSvg('npn');
	const pnp = bjtSymbolSvg('pnp');
	const currents = bjtSymbolSvg('npn', { currents: true, w: 220, h: 140, label: 'NPN transistor with three currents: I B flows into the base, I C into the collector, and I E out of the emitter.' });
	const triodeCut = triodeCutawaySvg();
	const triodeSym = triodeSymbolSvg();
	const xfmr = transformerSymbolSvg();
	const STAGES: { name: string; out: string; wave: MiniWave }[] = [
		{ name: 'Mains socket', out: '230 V AC', wave: 'mains' },
		{ name: 'Transformer', out: 'lower-voltage AC', wave: 'ac' },
		{ name: 'Rectifier', out: 'bumpy DC', wave: 'bumps' },
		{ name: 'Smoothing', out: 'DC with ripple', wave: 'ripple' },
		{ name: 'Regulator', out: 'steady 13.8 V', wave: 'flat' }
	];
	const stageSvgs = STAGES.map((s) => ({ ...s, svg: miniWaveSvg(s.wave) }));
	const halfTrace = rectifierTraceSvg('half', {
		input: true,
		axes: true,
		w: 460,
		h: 170,
		label: 'Half-wave rectifier: the dashed AC input swings positive and negative; the output is positive bumps with flat gaps where the negative halves were.'
	});
	const fullTrace = rectifierTraceSvg('full', {
		input: true,
		axes: true,
		w: 460,
		h: 170,
		label: 'Bridge rectifier: the dashed AC input swings positive and negative; the output is a positive bump in every half-cycle, with no gaps.'
	});
	const ampChain = ampChainSvg();
	const CLASSES = (['A', 'AB', 'B', 'C'] as const).map((c) => ({ c, svg: classOutputSvg(c, { title: true, w: 280, h: 150 }) }));

	const REG = {
		V_in: { sym: 'V in', name: 'Voltage going into the regulator (from the smoothing capacitor)', unit: 'volts (V)' },
		V_out: { sym: 'V out', name: 'The steady voltage the regulator gives out', unit: 'volts (V)' },
		P: { sym: 'P', name: 'Power the regulator turns into heat', unit: 'watts (W)' },
		I: { sym: 'I', name: 'Current the radio draws', unit: 'amperes (A)' }
	};
	const GAIN = {
		G: { sym: 'G', name: 'Power gain: how many times bigger the output power is', unit: 'a plain number' },
		P_out: { sym: 'P out', name: 'Output power', unit: 'watts (W)' },
		P_in: { sym: 'P in', name: 'Input (drive) power', unit: 'watts (W)' }
	};
	const DRIVE = {
		G: GAIN.G,
		'P_in,max': { sym: 'P in,max', name: 'The most drive power you may feed in', unit: 'watts (W)' },
		'P_out,max': { sym: 'P out,max', name: 'The amplifier’s rated output power', unit: 'watts (W)' }
	};
	const EFF = {
		eta: { sym: 'η (eta)', name: 'Efficiency: the share of the DC power that comes out as signal', unit: 'percent (%)' },
		P_out: { sym: 'P out', name: 'Output signal power', unit: 'watts (W)' },
		P_DC: { sym: 'P DC', name: 'DC power drawn from the supply: volts × amps', unit: 'watts (W)' }
	};
	const IMD = {
		f_IMD: { sym: 'f IMD', name: 'Frequency of a third-order intermodulation product', unit: 'the same unit as f₁ and f₂' },
		f_1: { sym: 'f₁', name: 'Frequency of the first signal', unit: 'Hz, kHz or MHz' },
		f_2: { sym: 'f₂', name: 'Frequency of the second signal', unit: 'Hz, kHz or MHz' }
	};
</script>

<Block id="diode" title="Diodes: one-way streets for current" gist="A diode lets current through one way only, once about 0.6–0.7 V pushes it that way. Backwards it blocks, up to its peak inverse voltage (PIV)." ref="§10.1–10.1.4">
	<p>
		This module is about the parts that make radios <i>do</i> things: diodes, transistors, valves, chips and transformers. With them you will build a
		power supply that turns the wall socket’s <Abbr t="AC" /> into the steady <Abbr t="DC" /> a radio runs on, and an amplifier that makes a signal
		strong enough to cross a continent. First, the simplest one.
	</p>
	<p>
		Remember <b>semiconductors</b> from <a href="/learn/electricity#current">Electricity</a>? Pure silicon conducts badly, but adding a tiny trace of
		another element changes that. One kind of impurity gives spare electrons (<b>n-type</b> silicon); another leaves gaps where electrons are missing,
		called <b>holes</b> (<b>p-type</b>). Put n-type and p-type side by side and the boundary between them, the <b>junction</b>, does something
		remarkable: it lets current through one way only.
	</p>
	<p>
		A <b>diode</b> is one such junction with two leads. The p side is the <b>anode</b> (A), the n side the <b>cathode</b> (K). Its symbol is a triangle
		pointing at a bar. The triangle points the way <b>conventional current</b> may flow, from + to −. (Electrons drift the other way, as you saw in
		<a href="/learn/electricity#atoms">Electricity</a>.) On a real diode, a painted band marks the cathode end.
	</p>
	<div class="fig">{@html anatomy}</div>
	<Callout kind="memory">
		<p>Current flows the way the triangle points. The bar, and the band on the body, is the cathode.</p>
	</Callout>
	<p>Four numbers describe a diode. You will meet each of them on the test bench below.</p>
	<ul>
		<li>
			<b>Forward voltage</b> (also called the <b>bias voltage</b>). Push the right way and, at first, almost nothing happens. Once the push reaches about <b>0.6–0.7 V</b> (for silicon), the
			diode opens up and current flows freely. From then on it always keeps about 0.7 V for itself, however much current flows: its <b>voltage drop</b>.
		</li>
		<li>
			<b>Leakage current.</b> Pushed backwards, a real diode still lets a tiny current creep through: billionths to millionths of an amp. It is
			<i>almost</i> a perfect insulator, but not quite.
		</li>
		<li>
			<b>Peak inverse voltage (<Abbr t="PIV" />).</b> The highest reverse voltage it can block. Go past it and the diode <b>breaks down</b>: current
			rushes backwards and the diode is usually destroyed. A destroyed diode often ends up conducting both ways.
		</li>
		<li><b>Power rating.</b> The most heat it can get rid of. More about that just below.</li>
	</ul>
	<Callout kind="analogy">
		<p>
			A diode is a cat flap that only swings outwards. It needs a firm nudge to open (the forward voltage). A little draught gets through the gaps even
			when it’s shut (leakage). And if a big dog shoves hard enough from the wrong side, it breaks (the <Abbr t="PIV" />), after which it swings both ways for good.
		</p>
	</Callout>
	<Widget id="diode-bench" title="Diode test bench" challenge="Complete all four missions.">
		<DiodeBench />
	</Widget>
	<p>
		A very common job for a diode: <b>reverse-polarity protection</b>. A diode in the supply lead of a radio passes current when the battery is
		connected the right way, and blocks it if someone connects it backwards, saving the radio. The cost is that 0.7 V drop: from 12 V, the radio gets
		about 11.3 V.
	</p>
	<p>
		The drop also sets the diode’s heat. A conducting diode turns its voltage drop times the current into heat (power, from
		<a href="/learn/electricity#power">Electricity</a>):
	</p>
	<Formula block tex={'P = V_{\\text{F}} \\times I'} />
	<p>
		At 3 A that is 0.7 × 3 = 2.1 W, far too much for a tiny diode. Like resistors (<a href="/learn/resistors#power-rating">power rating</a>), diodes
		must be chosen with their power in mind, and big ones are bolted to a heatsink.
	</p>
	<p>
		Choosing the <Abbr t="PIV" /> has a trap. On <Abbr t="AC" />, a diode must block the <b>peak</b> of the reverse voltage, not the <Abbr t="rms" /> value. On 230 V mains the
		peak is about 325 V (<a href="/learn/ac-signals#mains">Mains</a>), so a diode rated at 250 V would not survive. Always pick a <Abbr t="PIV" /> comfortably above
		the peak.
	</p>
	<Drill title="Inside the junction">
		<p>
			Right at the boundary, spare electrons from the n side fall into holes on the p side. That leaves a thin layer with no free charges at all,
			which insulates. A forward push of about 0.6 V squeezes that layer away so current can cross. A reverse push widens it, and the diode blocks.
		</p>
	</Drill>
	<Drill title="Germanium and cat’s whiskers" level="rabbit">
		<p>
			Silicon isn’t the only choice: germanium diodes switch on at only about 0.2–0.3 V, which made them popular for detecting weak radio signals.
			Long before that, early radio detectors were valves (coming up in this module) and “cat’s whiskers”: a fine wire touching a crystal, which
			formed a crude diode junction.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>Silicon forward voltage: 0.6–0.7 V. <Abbr t="PIV" />: the highest reverse voltage. Leakage: the tiny reverse current. A diode must survive the <b>peak</b>.</p>
	</Callout>
	<Callout kind="ireland">
		<p>
			Section A4 of the Irish exam has <b>three questions</b> in all, shared mainly between <a href="/learn/resistors">Resistors in Circuits</a>,
			<a href="/learn/resonance">Inductors, Capacitors &amp; Resonance</a> and this module; a <a href="/learn/decibels">Decibels</a> question
			can land there too. For diodes, the syllabus concentrates on the
			ordinary rectifying diode; the others in the next block you mainly need to recognise.
		</p>
	</Callout>
	<Check qid="cp-diode-drop" />
</Block>

<Block id="diode-family" title="The diode family" gist="Same one-way junction, different jobs: rectifier diodes turn AC into DC, Zeners hold a voltage steady, LEDs give out light, photodiodes sense it." ref="§10.1">
	<p>All of these are the same p–n junction, built and used for different jobs. Learn to recognise their symbols:</p>
	<div class="symbols">
		{#each familySvgs as d (d.kind)}
			<figure>
				{@html d.svg}
				<figcaption><b><AbbrText text={d.name} /></b>{#if d.deeper}<span class="chip tag">deeper</span>{/if}<br /><span class="tiny muted"><AbbrText text={d.job} /></span></figcaption>
			</figure>
		{/each}
	</div>
	<ul>
		<li>
			<b>Rectifier (power) diode:</b> big and tough, made to carry amps. It is the workhorse of every power supply, as you will see in the next blocks.
		</li>
		<li>
			<b>Zener diode:</b> made to be used <b>backwards</b>. It breaks down at an exact voltage it is built for (5.1 V, 9.1 V, 12 V and so on) without
			being damaged, as long as a resistor limits its current. While broken down it holds that voltage nearly constant, which makes it a simple voltage
			steadier.
		</li>
		<li>
			<b>Light-emitting diode (<Abbr t="LED" />):</b> gives out light while forward current flows. Indicators, displays, room lighting, even lasers. An
			<Abbr t="LED" /> needs more push than a silicon diode and always a series resistor to limit its current.
		</li>
		<li>
			<b>Photodiode:</b> lets current through when light falls on it. Remote-control receivers, light sensors and optical-fibre links use them.
		</li>
	</ul>
	<p>Here is a Zener at work, turning a wobbly 9–12 V into a steady 5.1 V:</p>
	<div class="fig">{@html zenerReg}</div>
	<p>
		If the input rises, the Zener simply conducts a bit more, the series resistor drops the extra volts, and the output stays at 5.1 V. Notice the
		difference between the two kinds of breakdown: for an ordinary diode, going past the <Abbr t="PIV" /> is a disaster. For a Zener, breakdown is planned. It is
		the whole point.
	</p>
	<Callout kind="analogy">
		<p>
			A Zener is like the overflow slot in a bath. However hard the tap runs, the water never rises above the slot: the extra just drains away. The
			slot height is the Zener voltage, and the series resistor is the tap that stops the flood.
		</p>
	</Callout>
	<Callout kind="tip">
		<p><Abbr t="LED" /> arrows point <b>out</b>: light leaves. Photodiode arrows point <b>in</b>: light arrives.</p>
	</Callout>
	<Drill title="The varicap: a diode as a tuning knob">
		<p>
			A reverse-biased junction has two conducting sides separated by that thin insulating layer: that is a small <b>capacitor</b> (see
			<a href="/learn/resonance#capacitor">Resonance</a>). More reverse voltage widens the layer and lowers the capacitance. So a voltage can tune a
			circuit with no moving parts. Diodes made for this are called varicaps, and they tune many modern oscillators and filters.
		</p>
	</Drill>
	<Drill title="LED colours" level="rabbit">
		<p>
			The colour of an <Abbr t="LED" /> depends on the material, and so does its forward voltage: roughly 2 V for red and about 3 V for blue or white. Blue <Abbr t="LED" />s
			were the hard one to make; their inventors won a Nobel prize in 2014.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>Recognise the symbols, and remember that the Zener is the one that steadies a voltage, and it works reverse-biased.</p>
	</Callout>
	<Check qid="cp-zener-reverse" />
</Block>

<Block id="transistor" title="Transistors: a small current steers a big one" gist="A BJT has a base, a collector and an emitter. A small base current controls a collector current β times bigger, so it can amplify or switch." ref="§10.2–10.2.3">
	<p>
		The transistor was invented in 1947. The phone in your pocket contains billions of them. It is the part that made modern electronics possible,
		because it lets a small current <b>control</b> a much bigger one.
	</p>
	<p>
		The classic kind is the <b>bipolar junction transistor</b> (<Abbr t="BJT" />): a three-layer sandwich of silicon, either
		<Abbr t="NPN" /> or <Abbr t="PNP" />, so it has two junctions. Its three leads are the <b>base</b> (B), the <b>collector</b> (C) and the
		<b>emitter</b> (E). The arrow on the emitter shows which way conventional current flows there.
	</p>
	<div class="pair">
		<figure>{@html npn}<figcaption class="small"><Abbr t="NPN" />: the arrow points out</figcaption></figure>
		<figure>{@html pnp}<figcaption class="small"><Abbr t="PNP" />: the arrow points in</figcaption></figure>
	</div>
	<Callout kind="memory">
		<p><Abbr t="NPN" />: the arrow is <b>N</b>ot <b>P</b>ointing i<b>N</b>.</p>
	</Callout>
	<p>
		The base and emitter form a diode junction, so they behave like one: until the base–emitter voltage <i>V</i><sub>BE</sub> reaches about
		<b>0.6–0.7 V</b>, no base current flows, and the transistor stays off. Setting a transistor up with the right standing voltage on its base is
		called <b>biasing</b>. You will meet it again when we get to amplifier classes.
	</p>
	<p>
		Once it is on, two currents flow: a small <b>base current</b> <i>I</i><sub>B</sub> and a much bigger <b>collector current</b>
		<i>I</i><sub>C</sub>. In an <Abbr t="NPN" /> both flow in and leave together through the emitter (in a <Abbr t="PNP" /> all three run the other way), so the
		emitter carries their sum (currents meeting at a point add up, as in <a href="/learn/resistors#parallel">parallel circuits</a>):
	</p>
	<div class="fig">{@html currents}</div>
	<Formula block tex={'I_{\\text{E}} = I_{\\text{C}} + I_{\\text{B}}'} />
	<p>How many times bigger the collector current is than the base current is the transistor’s <b>current gain</b>, β (the Greek letter beta). You may also see it called the <b>transistor gain</b> or <b>amplification factor</b>:</p>
	<Formula block tex={'\\beta = \\frac{I_{\\text{C}}}{I_{\\text{B}}} \\qquad I_{\\text{C}} = \\beta \\times I_{\\text{B}}'} />
	<div class="card flat example">
		<p class="eyebrow">Worked example</p>
		<p>A transistor has β = 120, and 0.25 mA flows into its base.</p>
		<p class="mono small">I<sub>C</sub> = 120 × 0.25 mA = 30 mA &nbsp;·&nbsp; I<sub>E</sub> = 30 + 0.25 = 30.25 mA</p>
	</div>
	<p>β is usually somewhere from a few tens to a few hundred, and it varies even between transistors of the same type. Measure one yourself:</p>
	<Widget id="transistor-lab" title="Transistor lab" challenge="Complete all four missions.">
		<TransistorLab />
	</Widget>
	<p>A transistor has two big jobs:</p>
	<ul>
		<li>
			<b>Amplifier:</b> wiggle the base current a little and the collector current wiggles the same way, β times bigger. The extra energy comes from the
			power supply, not from the signal: the signal only <i>controls</i> it.
		</li>
		<li>
			<b>Switch:</b> no base current means fully off; plenty of base current means fully on (<b>saturated</b>), and more base current then changes
			nothing. A small signal from a chip can switch a relay, a lamp or a radio’s <Abbr t="PTT" /> line this way, the way a garage-door remote’s tiny
			press sets a heavy door moving.
		</li>
	</ul>
	<Callout kind="analogy">
		<p>
			Picture a big pipe from the water mains with a gate in it, and a thin side pipe whose trickle pushes the gate open. More trickle, wider gate:
			the big flow is β times the trickle, until the gate is wide open (saturated). The push comes from the water mains, not from the trickle, which only controls it. That is the
			base current steering the collector current.
		</p>
	</Callout>
	<p>
		The other big family is the <b>field-effect transistor</b> (<Abbr t="FET" />). The difference that matters: a <Abbr t="FET" /> is controlled by the
		<b>voltage</b> on its control lead, the <b>gate</b>, and draws almost no current from whatever drives it. A <Abbr t="BJT" /> is controlled by the <b>current</b> into its base.
	</p>
	<Drill title="FET terminals">
		<p>
			A <Abbr t="FET" />’s leads are the <b>gate</b> (like the base), the <b>source</b> (like the emitter) and the <b>drain</b> (like the collector). The
			<Abbr t="MOSFET" /> is the commonest kind: computer chips are built from billions of tiny ones, and big ones drive many modern
			<Abbr t="RF" /> power amplifiers.
		</p>
	</Drill>
	<Drill title="Common emitter, base and collector" level="rabbit">
		<p>
			A transistor has three leads, but an amplifier has an input and an output, each with two connections, so one lead must be shared. That gives
			three ways to wire it, named after the shared lead. <b>Common emitter</b> is the everyday amplifier: it gives voltage and current gain (and turns
			the signal upside down). <b>Common collector</b>, also called an emitter follower, has a voltage gain of about 1 but makes a handy buffer: easy
			to drive, and strong at its output. <b>Common base</b> is used at <Abbr t="VHF" /> and <Abbr t="UHF" />.
		</p>
	</Drill>
	<Drill title="From a thumb-sized lump to billions on a chip" level="rabbit">
		<p>
			The very first transistor was a clumsy lump about the size of your thumb: a chunk of germanium with two gold contacts pressed onto it. Today the
			processor in a flagship phone holds well over ten billion transistors, more than there are people on Earth, each one far too small to see even
			with an ordinary microscope.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>
			Turn-on <i>V</i><sub>BE</sub> ≈ 0.6–0.7 V. <i>I</i><sub>E</sub> = <i>I</i><sub>C</sub> + <i>I</i><sub>B</sub>. β = <i>I</i><sub>C</sub> ÷
			<i>I</i><sub>B</sub>. A <Abbr t="BJT" /> is current-controlled, a <Abbr t="FET" /> voltage-controlled.
		</p>
	</Callout>
	<Callout kind="ireland">
		<p>For the Irish exam you study the <Abbr t="BJT" /> in some detail, but for the <Abbr t="FET" /> you only need to know that its voltage, not a current, controls it.</p>
	</Callout>
	<Check qid="cp-beta" />
	<Check qid="cp-npn-pnp" label="Name that symbol" />
</Block>

<Block id="valves-ics" title="Valves and chips: before and after the transistor" gist="Valves (vacuum tubes) amplify with a hot cathode and a control grid, at lethal voltages. Integrated circuits pack up to billions of transistors into one chip." ref="§10.3–10.4">
	<p>
		Before transistors, radios ran on <b>valves</b> (in America, <i>vacuum tubes</i>): glass or ceramic bottles with the air pumped out. They did every
		job transistors do now: rectify, amplify and switch. They also go by a third name, <b>thermionic devices</b>, because they work by heat.
	</p>
	<p>The valve to know is the <b>triode</b>, which has four parts inside:</p>
	<div class="pair">
		<figure>{@html triodeCut}</figure>
		<figure>{@html triodeSym}</figure>
	</div>
	<ul>
		<li><b>Heater</b> (filament): gets hot, like a light bulb filament.</li>
		<li>
			<b>Cathode:</b> a metal sleeve around the heater. When hot, it gives off electrons into the vacuum. That is called <b>thermionic emission</b>.
		</li>
		<li><b>Anode</b> (or plate): held at a high positive voltage, it attracts the electrons, so a current flows across the empty gap.</li>
		<li>
			<b>Control grid:</b> a wire mesh between the two. Make it a little more negative and it pushes electrons back, cutting the current down or off.
		</li>
	</ul>
	<p>
		So a small changing <b>voltage</b> on the grid controls a large anode current. That is an amplifier, and like a <Abbr t="FET" /> it is controlled by voltage.
	</p>
	<Callout kind="analogy">
		<p>
			Thermionic emission is popcorn in a hot pan: heat gives the kernels enough energy to jump out. The grid is the bouncer at the door: a small
			gesture from him decides how big a crowd gets through.
		</p>
	</Callout>
	<p>
		Valves are still found in some high-power <Abbr t="RF" /> amplifiers. They give a lot of watts fairly cheaply, and they cope better than
		transistors with a <b>badly matched load</b>: an antenna system that isn’t the impedance the amplifier expects (more in
		<a href="/learn/feedlines#impedance"><AbbrText text="Transmission Lines &amp; SWR: Characteristic impedance" interactive={false} /></a>). The downsides: the heater wastes power, they need time to warm up, they wear out like light
		bulbs and must be replaced, and they need <b>thousands of volts</b>.
	</p>
	<Callout kind="warn" title="Valve equipment can kill">
		<p>
			Valve amplifiers run on thousands of volts, with enough current behind them to kill. Their smoothing capacitors can hold that charge for months
			after switch-off. Never reach inside one until the capacitors have been discharged and you have measured that they really are. The
			<a href="/learn/safety#high-voltage">Safety</a> module shows how.
		</p>
	</Callout>
	<p>
		At the other extreme is the <b>integrated circuit</b> (<Abbr t="IC" />): many transistors, diodes, resistors and capacitors made together on one
		small chip of silicon, sealed in plastic or ceramic with metal pins. One <Abbr t="IC" /> can hold anything from a handful of parts to billions.
	</p>
	<p>Inside a modern transceiver you would find both kinds:</p>
	<ul>
		<li>
			<b>Digital <Abbr t="IC" />s</b>, the “chips”, do the thinking with ones and zeros. A microprocessor reads the knobs and drives the display.
			<Abbr t="ADC" />s and <Abbr t="DAC" />s turn signals into numbers and back, <Abbr t="DSP" /> chips and <Abbr t="FPGA" />s do the fast
			sums, and <Abbr t="NCO" />s make oscillator signals out of numbers, all inside a software-defined radio (<a href="/learn/dsp-sdr#sdr">Software-defined radio</a>). The humblest digital <Abbr t="IC" />s
			are logic gates and counters.
		</li>
		<li>
			<b>Analogue (linear) <Abbr t="IC" />s</b> handle smoothly varying voltages: the audio amplifier that drives the loudspeaker, the regulator in the power
			supply, op-amp filters, and in simple sets a whole analogue radio on one chip.
		</li>
	</ul>
	<Callout kind="analogy">
		<p>An <Abbr t="IC" /> is a whole city of transistors on your fingernail.</p>
	</Callout>
	<Drill title="Why “valve”?" level="rabbit">
		<p>
			A valve in a water pipe lets the flow go one way, or sets how much gets through. The simplest radio valve, with just a cathode and an anode,
			does the first job for electrons: it is a diode. The triode’s grid does the second. Americans named them after the glass instead: tubes. Early
			electronic computers used thousands of them, filled whole rooms, and stopped whenever one burnt out.
		</p>
	</Drill>
	<Drill title="The op-amp">
		<p>
			The <b>operational amplifier</b> is a general-purpose amplifier <Abbr t="IC" /> with an enormous gain. On its own that gain is too big to use, but two
			resistors around it set the gain to exactly what you want. Audio filters, microphone amplifiers and countless measuring circuits are built
			around op-amps.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>
			Know the triode’s four parts and what each does, that a small grid voltage controls the big anode current, and that valve equipment can kill
			long after it is switched off. Digital <Abbr t="IC" />s work with ones and zeros; analogue (linear) <Abbr t="IC" />s with smoothly varying voltages.
		</p>
	</Callout>
	<Check qid="cp-triode-parts" />
	<Check qid="cp-valve-safety" label="Stay safe" />
</Block>

<Block id="transformer" title="Transformers: trading volts for amps" gist="Two coils share a magnetic core. Voltage changes by the turns ratio, current by its inverse, impedance by its square. AC only." ref="§10.5">
	<p>
		The heavy lump in an old power supply, or the brick on a laptop charger, contains a <b>transformer</b>. It changes the size of an <Abbr t="AC" /> voltage, up
		or down, with no moving parts.
	</p>
	<p>
		It is two coils sharing an iron core. You met the key idea in <a href="/learn/resonance#inductor">Resonance</a>: a current in a coil makes a
		magnetic field, and a <i>changing</i> field makes a voltage in any coil it passes through. The core carries the field from the first coil, the
		<b>primary</b> (input), to the second, the <b>secondary</b> (output). <Abbr t="AC" /> changes all the time, so energy keeps flowing across. Steady
		<Abbr t="DC" /> makes a steady field, which induces nothing: you get one blip as you switch on, then nothing at all.
	</p>
	<div class="fig">{@html xfmr}</div>
	<p>
		Each coil has a number of <b>turns</b>, <i>N</i>. The voltage follows the turns: every turn gets the same share of volts, so twice the turns
		means twice the voltage.
	</p>
	<Formula block tex={'\\frac{V_{\\text{s}}}{V_{\\text{p}}} = \\frac{N_{\\text{s}}}{N_{\\text{p}}}'} />
	<ul>
		<li>Fewer turns on the secondary: a <b>step-down</b> transformer (230 V mains down to 12 V for a radio).</li>
		<li>More turns on the secondary: a <b>step-up</b> transformer (230 V up to thousands of volts for a valve amplifier).</li>
		<li>Equal turns: a 1 : 1 <b>isolation transformer</b>. Same voltage, but with a safety trick, coming up.</li>
	</ul>
	<div class="card flat example">
		<p class="eyebrow">Worked example</p>
		<p>A transformer has 460 turns on its primary and 24 on its secondary. 230 V <Abbr t="AC" /> goes in.</p>
		<p class="mono small">V<sub>s</sub> = 230 × 24 ÷ 460 = 12 V &nbsp;(a step-down of 19.2 : 1)</p>
	</div>
	<p>
		A transformer can’t create energy. Ideally, power in = power out, so if the voltage goes down, the current must go <b>up</b> by the same factor, and
		the other way round:
	</p>
	<Formula block tex={'\\frac{I_{\\text{s}}}{I_{\\text{p}}} = \\frac{N_{\\text{p}}}{N_{\\text{s}}}'} />
	<p>
		The 12 V transformer above, lighting a 1 A lamp, draws only 1 ÷ 19.2 ≈ 52 mA from the mains. A real transformer isn’t quite perfect: about 5 % of
		the power is lost, mostly as heat in the core and windings.
	</p>
	<p>
		Transformers also change <b>impedance</b>: the <Abbr t="AC" /> version of resistance, how many volts it takes to push each amp. Here comes the twist. If the turns
		ratio is <i>n</i>, the voltage changes <i>n</i> times and the current changes <i>n</i> times the <i>other</i> way, so volts per amp changes
		<i>n</i> × <i>n</i> = <i>n</i>² times:
	</p>
	<Formula block tex={'\\frac{Z_{\\text{s}}}{Z_{\\text{p}}} = \\left(\\frac{N_{\\text{s}}}{N_{\\text{p}}}\\right)^2'} />
	<p>
		With turns of 1 : 4, a 50 Ω radio sees an 800 Ω antenna as 50 Ω (800 ÷ 4² = 50). That is how transformers <b>match</b> a radio to an antenna
		whose impedance is different from its own (more in <a href="/learn/feedlines#baluns"><AbbrText text="Transmission Lines &amp; SWR: Baluns and chokes" interactive={false} /></a>).
	</p>
	<Widget id="transformer-bench" title="Wind a transformer" challenge="Complete all four missions.">
		<TransformerBench />
	</Widget>
	<Callout kind="analogy">
		<p>
			A transformer works like bicycle gears. In a low gear you pedal fast with little force; in a high gear, slowly with a lot of force. The energy you
			put in is the same. The turns ratio is the gear ratio, trading volts for amps.
		</p>
	</Callout>
	<Callout kind="memory">
		<p>Voltage follows the turns. Current does the opposite. Impedance follows the turns <b>squared</b>.</p>
	</Callout>
	<p>
		And the isolation transformer’s trick: no wire joins its two windings. On the bench, the circuit on the secondary side is no longer tied to the
		mains earth, so touching one side of it while also touching something earthed doesn’t drive a current through you.
	</p>
	<Callout kind="warn">
		<p>
			An isolation transformer prevents some accidents, not all. Touch <b>both</b> secondary wires and you still get the full voltage across you.
		</p>
	</Callout>
	<Drill title="Iron, ferrite or air?">
		<p>
			At 50 Hz a transformer needs a heavy iron core. At radio frequencies iron wastes too much power, so <Abbr t="RF" /> transformers, such as the baluns that join
			coax to an antenna, are wound on <b>ferrite</b>, or on nothing at all.
		</p>
	</Drill>
	<Drill title="Matching a valve amplifier">
		<p>
			Valves work at high voltage and low current, so the load they want is a few thousand ohms. To feed a 50 Ω antenna from a valve that wants
			3200 Ω, the impedance must change 3200 ÷ 50 = 64 times, so the turns ratio is √64 = 8 : 1. In practice a tuned circuit of coils and capacitors
			usually does this job.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>Transformers don’t work on <Abbr t="DC" />. The impedance ratio is the turns ratio <b>squared</b>, not the turns ratio itself.</p>
	</Callout>
	<Check qid="cp-xfmr-vs" />
	<Check qid="cp-xfmr-z" label="Impedance" />
</Block>

<Block id="rectifier" title="From AC to DC: rectifiers" gist="A power supply turns 230 V AC into low-voltage DC in stages. One diode gives half-wave DC; a bridge of four diodes uses both halves of every cycle." ref="§10.6, 10.6.3">
	<p>
		A 100 W transceiver wants about <b>13.5–13.8 V <Abbr t="DC" /></b> at up to about <b>20 A</b>. The wall socket offers 230 V <Abbr t="AC" />. A <b>power supply unit</b> (<Abbr t="PSU" />) bridges the gap in stages, and you now know almost every part it needs:
	</p>
	<div class="stages" role="list">
		{#each stageSvgs as s, i (s.name)}
			<div class="stage" role="listitem">
				<span class="small"><b>{s.name}</b></span>
				{@html s.svg}
				<span class="tiny muted"><AbbrText text={s.out} /></span>
			</div>
			{#if i < stageSvgs.length - 1}<span class="arrow" aria-hidden="true">→</span>{/if}
		{/each}
	</div>
	<p>
		The transformer you already know. Next comes the <b>rectifier</b>, which makes the current flow one way only. The simplest is a single diode:
		<b>half-wave rectification</b>. It passes the halves of the <Abbr t="AC" /> that push the right way and blocks the others. What comes out is <Abbr t="DC" /> (it never
		reverses), but it arrives in bumps, with gaps where the other halves were: 50 bumps a second from 50 Hz mains.
	</p>
	<div class="fig">{@html halfTrace}</div>
	<p>
		Half of every cycle is thrown away. A <b>bridge rectifier</b> fixes that with four diodes in a diamond. In each half-cycle, <b>two</b> of them
		conduct and steer the current into the + end of the load; in the next half, the other two take over, and the current through the load still goes
		the same way. Both halves are used, there are no gaps, and the bumps come twice as often: 100 a second.
	</p>
	<div class="fig">{@html fullTrace}</div>
	<p>
		The price is a second diode drop: the current always passes through two diodes, so a bridge loses about 2 × 0.7 = 1.4 V. Try to build one: each
		diode can be flipped, and only one arrangement out of sixteen puts + at the top.
	</p>
	<Widget id="bridge-builder" title="Build a bridge rectifier" challenge="Complete all three missions.">
		<BridgeBuilder />
	</Widget>
	<Callout kind="analogy">
		<p>
			A single-action bicycle pump only pushes air on the push stroke; the pull stroke is wasted. That is half-wave. A double-action pump pushes air on
			both strokes: that is the bridge.
		</p>
	</Callout>
	<Callout kind="tip">
		<p>Count the diode drops: 0.7 V for one diode, 1.4 V for a bridge.</p>
	</Callout>
	<Drill title="Full-wave with only two diodes">
		<p>
			A transformer with a <b>centre tap</b> (a connection halfway along its secondary) can also use both halves of the cycle, with only two diodes
			and only one diode drop. The catch: it needs twice as much secondary winding, and each half of it works only half the time.
		</p>
	</Drill>
	<Drill title="Bridges in a box">
		<p>
			You rarely wire four separate diodes. Bridge rectifiers come as one block with four leads, marked ~ ~ for the <Abbr t="AC" /> in and + and − for the <Abbr t="DC" /> out.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>Half-wave: 1 diode, output in one half of the cycle only. Bridge: 4 diodes, 2 conducting at a time, output in both halves.</p>
	</Callout>
	<Check qid="cp-bridge-diodes" />
</Block>

<Block id="smoothing-regulation" title="Smoothing, regulating, and switch-mode supplies" gist="A reservoir capacitor fills on every peak and feeds the load in between. A regulator holds the output steady. Switch-mode supplies are small and light but can be electrically noisy." ref="§10.6.1–10.6.4">
	<p>
		Bumpy <Abbr t="DC" /> would make a radio hum and misbehave. The cure is a <b>capacitor</b> (<a href="/learn/resonance#capacitor">Resonance</a>): a store of
		charge, like a small tank. A big one, thousands of microfarads (µF), goes across the rectifier’s output as a <b>smoothing</b> or
		<b>reservoir capacitor</b>.
	</p>
	<p>
		It charges up to the top of every bump. Then, as the bump falls away, the capacitor feeds the radio by itself, and its voltage sags a little until
		the next bump tops it up again. The small wobble left over is the <b>ripple</b>.
	</p>
	<ul>
		<li>A <b>bigger capacitor</b> sags less, so less ripple.</li>
		<li>A <b>bigger current</b> drains it faster, so more ripple: transmitting is the hard case.</li>
		<li>A <b>bridge</b> tops it up twice as often (100 times a second instead of 50), so it has less time to sag.</li>
	</ul>
	<Callout kind="analogy">
		<p>
			The smoothing capacitor is a water tank in the attic, filled by a pump that only works in spurts. The taps downstairs still get a steady flow.
		</p>
	</Callout>
	<p>
		With a light load, the capacitor charges almost all the way to the <b>peak</b> of the <Abbr t="AC" /> (peak = 1.414 × <Abbr t="rms" />, from
		<a href="/learn/ac-signals#rms"><AbbrText text="rms" interactive={false} /></a>), minus the diode drops:
	</p>
	<Formula block tex={'V_{\\text{DC}} \\approx 1.414 \\times V_{\\text{rms}} - 1.4'} label="bridge rectifier, big capacitor, light load" />
	<p>
		An 18 V <Abbr t="rms" /> winding peaks at 1.414 × 18 ≈ 25.5 V, so through a bridge it gives about 24 V of <Abbr t="DC" />. Even when smooth, that <Abbr t="DC" /> still moves around:
		the mains voltage wanders, and the voltage sags whenever the radio starts drawing 20 A to transmit (the same sag as in
		<a href="/learn/electricity#voltage">Electricity</a>). So the last stage is a <b>regulator</b>, or <b>stabiliser</b>, which holds the output at
		exactly what the radio wants, usually 13.5–13.8 V, whatever happens. It can be built from a Zener and a transistor, or bought as a regulator <Abbr t="IC" />.
	</p>
	<p>
		A regulator needs <b>headroom</b>: its input must stay a couple of volts above its output even at the bottom of the ripple, or the dips get
		through. That is why the supply is built to give 24 V of <Abbr t="DC" /> for a 13.8 V output, and not just 15 V. The price: a simple (<b>linear</b>) regulator gets rid of
		the extra volts by turning them into heat:
	</p>
	<Formula block tex={'P = (V_{\\text{in}} - V_{\\text{out}}) \\times I'} symbols={REG} />
	<p>
		While you transmit, the capacitor’s voltage sags to about 23 V on average, so the regulator drops about 23 − 13.8 ≈ 9 V. At 20 A that is
		9 × 20 = 180 W of heat. Build the supply and see:
	</p>
	<Widget id="psu-bench" title="Build a 13.8 V supply" challenge="Complete all four missions.">
		<PsuBench />
	</Widget>
	<Callout kind="analogy">
		<p>
			A linear regulator is a driver holding exactly 50 km/h downhill by riding the brake. It works on any slope, but it can’t go faster than the car
			would roll by itself (headroom), and the brakes get hot.
		</p>
	</Callout>
	<p>
		Everything so far describes a <b>linear</b> power supply. One big enough for a 100 W transceiver is a box you lift with both hands: its 50 Hz
		transformer needs a big iron core, and those 180 W of regulator heat need a big finned heatsink. The modern alternative is the <b>switch-mode power supply</b> (<Abbr t="SMPS" />). It rectifies the mains first,
		then switches it on and off very fast, tens of thousands to around 200 000 times a second, and only then transforms it. A transformer’s size
		depends on its frequency: at those speeds a thumb-sized one carries as much power as a heavy 50 Hz one.
	</p>
	<table class="compare">
		<thead><tr><th></th><th>Linear supply</th><th>Switch-mode supply</th></tr></thead>
		<tbody>
			<tr><th>Weight and size</th><td>heavy and bulky</td><td>light and small</td></tr>
			<tr><th>Efficiency</th><td>lower: the regulator burns heat</td><td>high</td></tr>
			<tr><th>Radio noise</th><td>quiet</td><td>can be noisy unless well filtered and shielded</td></tr>
			<tr><th>Typical use</th><td>the classic shack supply</td><td>phone chargers, laptops, most modern supplies</td></tr>
		</tbody>
	</table>
	<p>
		The catch is in the third row. Fast switching makes harmonics (<a href="/learn/ac-signals#harmonics">Harmonics</a>) that spread across the radio
		bands, and unless the supply is well filtered and shielded, they radiate as noise. Small units may also need noisy fans.
	</p>
	<Callout kind="tip" title="Noise hunt">
		<p>
			Cheap switch-mode phone chargers and the supplies inside <Abbr t="LED" /> lamps are the most common sources of <Abbr t="RF" /> noise in a home. To find yours, listen on a
			battery-powered radio and unplug things one at a time. Keeping equipment from disturbing each other is called electromagnetic compatibility
			(<Abbr t="EMC" />), and it has its own module: <a href="/learn/emc"><AbbrText text="Interference & EMC" interactive={false} /></a>.
		</p>
	</Callout>
	<Drill title="The diode’s PIV, once more">
		<p>
			A smoothing capacitor makes life harder for a half-wave rectifier’s single diode. The capacitor holds one end of the diode at the positive
			peak, and half a cycle later the winding swings the other end to the negative peak. So the diode must block nearly <b>twice the peak</b>:
			about 2 × 25.5 ≈ 51 V for an 18 V winding. In a bridge, each diode only has to block about one peak.
		</p>
	</Drill>
	<Drill title="Why big capacitors bite">
		<p>
			A reservoir capacitor holds its charge after you switch off. High-voltage supplies have a <b>bleeder resistor</b> across it to drain it slowly,
			but resistors can fail: never trust one. See <a href="/learn/safety#high-voltage">Safety</a>.
		</p>
	</Drill>
	<Drill title="How much does the mains wander?" level="rabbit">
		<p>European mains may legally vary by about 10 % either side of 230 V. A supply has to cope with all of it.</p>
	</Drill>
	<Callout kind="ireland">
		<p>Irish mains is 230 V at 50 Hz.</p>
	</Callout>
	<Callout kind="exam">
		<p>
			A station power supply turns 230 V <Abbr t="AC" /> into about 13.5–13.8 V <Abbr t="DC" />: transformer, rectifier, smoothing, regulator. Switch-mode: small, light and
			efficient, but a source of <Abbr t="RF" /> noise. Linear: heavy, but quiet.
		</p>
	</Callout>
	<Check qid="cp-smoothing-cap" />
	<Check qid="cp-smps-noise" label="Noise hunt" />
</Block>

<Block id="amplifiers" title="What makes a good amplifier" gist="An amplifier makes a signal stronger using power from its supply. Judge it by gain, output power, linearity, frequency range, stability and efficiency." ref="§10.7, 10.7.1, 10.7.5–10.7.6">
	<p>
		An <b>amplifier</b> takes a small signal and gives out a bigger copy. Like the transistor it is built from, it doesn’t create the extra energy: that
		comes from the power supply. The signal only controls it.
	</p>
	<div class="fig">{@html ampChain}</div>
	<p>Six things decide whether an amplifier is any good.</p>
	<ol>
		<li>
			<p><b>Power gain:</b> how many times bigger the output power is. 2 W in and 50 W out is a gain of 50 ÷ 2 = 25.</p>
			<Formula block tex={'G = \\frac{P_{\\text{out}}}{P_{\\text{in}}}'} symbols={GAIN} />
			<p>
				Gains are often given in decibels (<a href="/learn/decibels#three-and-ten">Decibels</a>): ×2 = 3 <Abbr t="dB" />, ×10 = 10 dB, ×100 = 20 dB.
			</p>
		</li>
		<li>
			<p>
				<b>Output power and drive:</b> the most the amplifier can give is its rating. Divide by the gain and you get the most input, or
				<b>drive</b>, you may feed it. A 100 W amplifier with a gain of 20 takes at most 5 W. Feeding more is <b>overdriving</b>; the last block of
				this module shows what goes wrong.
			</p>
			<Formula block tex={'P_{\\text{in,max}} = \\frac{P_{\\text{out,max}}}{G}'} symbols={DRIVE} />
		</li>
		<li><b>Linearity:</b> the gain stays the same for weak and strong signals, so the output is a faithful bigger copy, with no distortion.</li>
		<li>
			<b>Frequency range:</b> the frequencies it works on. An <Abbr t="HF" /> amplifier built for 1.8–30 MHz won’t work on the 2 m band.
		</li>
		<li>
			<b>Stability:</b> it keeps the frequency of what you feed it and never starts oscillating on its own. You’ve heard such an oscillation: the howl
			when a microphone gets too close to its loudspeaker, and the output feeds back into the input. An unstable <Abbr t="RF" /> amplifier can transmit on
			frequencies you never chose.
		</li>
		<li>
			<p>
				<b>Efficiency:</b> how much of the <Abbr t="DC" /> power it draws comes out as signal. The rest becomes heat.
			</p>
			<Formula block tex={'\\eta = \\frac{P_{\\text{out}}}{P_{\\text{DC}}} \\times 100\\,\\%'} symbols={EFF} />
			<p>
				A transmitter drawing 20 A from 13.8 V takes in 276 W. If 100 W of <Abbr t="RF" /> comes out, it is 100 ÷ 276 × 100 % ≈ 36 % efficient,
				and 176 W becomes heat.
			</p>
			<p>
				Strictly, efficiency counts <i>all</i> the power going in: the drive signal as well as the supply. The drive is usually so small next to the
				supply that you can leave it out, as here.
			</p>
		</li>
	</ol>
	<Callout kind="analogy">
		<p>
			Linearity is a megaphone that makes whispers and shouts louder by exactly the same amount. Efficiency is a car engine: most of the fuel becomes
			heat, and only part of it moves the car.
		</p>
	</Callout>
	<p>Radios use two broad kinds:</p>
	<ul>
		<li>
			<b>Audio (<Abbr t="AF" />) amplifiers</b> drive the loudspeaker. Think of an old phone call: thin and tinny, yet every word comes through.
			Speech needs only about 300 Hz to 3 kHz, far less than the 20 Hz–20 kHz a music system must handle, so a radio’s audio amplifier can be
			fairly simple. It should still distort very little, which is why it is class A or AB (next block).
		</li>
		<li>
			<b><Abbr t="RF" /> amplifiers</b> sit in every receiver, lifting the tiny signals from the antenna, and in every transmitter, raising the signal to 5–100 W or
			so. Separate external amplifiers can take that to 1 kW and beyond.
		</li>
	</ul>
	<Drill title="Voltage gain isn’t power gain">
		<p>
			Into the same resistance, 10 times the voltage pushes 10 times the current, so it gives 10 × 10 = 100 times the power (<i>P</i> = <i>V</i>² ÷
			<i>R</i>). That is why a voltage gain of 10 is 20 dB but a power gain of 10 is only 10 dB
			(<a href="/learn/decibels#voltage-ratios">voltage ratios</a>).
		</p>
	</Drill>
	<Drill title="Where the heat goes">
		<p>
			A 100 W transmitter may turn more power into heat than into <Abbr t="RF" />. That heat must go somewhere, which is why transceivers have big finned heatsinks
			and fans that roar on long transmissions, and why the supply must deliver 20 A even though only 100 W goes up the coax.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>A favourite pattern: gain in dB plus rated output gives the maximum drive. 10 dB (×10) and 50 W out means at most 5 W in.</p>
	</Callout>
	<Callout kind="ireland">
		<p>For the Irish exam you only need power amplifiers, not the difference between voltage and current amplifiers.</p>
	</Callout>
	<Check qid="cp-drive-db" />
</Block>

<Block id="classes" title="Amplifier classes A, AB, B and C" gist="Bias decides how much of each cycle the device conducts: all of it (A), most (AB), half (B) or less than half (C). More efficiency costs linearity." ref="§10.7.2–10.7.3, 10.7.5–10.7.6">
	<p>
		Remember that a transistor does nothing until its base reaches about 0.65 V. An amplifier adds a steady <Abbr t="DC" /> voltage under the signal, the
		<b>bias</b>, and that decides how much of each cycle sits above the turn-on point. One cycle is 360° (<a href="/learn/ac-signals#sine">Sine waves</a>),
		so we describe it in degrees. This choice gives four classes:
	</p>
	<div class="classes">
		{#each CLASSES as k (k.c)}<figure>{@html k.svg}</figure>{/each}
	</div>
	<table class="compare">
		<thead><tr><th>Class</th><th>Conducts for</th><th>Efficiency (typical)</th><th>Linearity</th></tr></thead>
		<tbody>
			<tr><th>A</th><td>the whole cycle, 360°</td><td>25–30 %</td><td>best: the output is a faithful copy</td></tr>
			<tr><th>AB</th><td>more than half, less than all</td><td>50–60 %</td><td>good</td></tr>
			<tr><th>B</th><td>exactly half, 180°</td><td>65 %</td><td>acceptable as a push-pull pair</td></tr>
			<tr><th>C</th><td>less than half</td><td>80 %</td><td>poor: short pulses</td></tr>
		</tbody>
	</table>
	<ul>
		<li>
			<b>Class A</b> conducts all the time, even with no signal at all, so it runs hot and wastes most of its power. In return it is the only class
			whose output is an exact copy of the input.
		</li>
		<li>
			<b>Class B</b> on its own gives only half a wave. So it is used as a <b>push-pull pair</b>: two transistors, one for each half. There is a small
			glitch where one hands over to the other, which can be too much for good audio.
		</li>
		<li>
			<b>Class C</b> only gives short pulses. On its own that would be useless, but a <b>tuned circuit</b> at the output
			(<a href="/learn/resonance#tuned-circuits">Resonance</a>) rings like a bell at the signal frequency and fills the wave back in.
		</li>
	</ul>
	<Callout kind="analogy">
		<p>
			Class C with a tuned circuit is pushing someone on a swing: a short shove once per swing, yet the swing moves smoothly all the way. Class B
			push-pull is a two-person saw: each person only pulls, one on each stroke.
		</p>
	</Callout>
	<p>Which class for which job? It depends on whether the signal’s <b>strength</b> carries the message.</p>
	<ul>
		<li>
			If the message is in the strength, the amplifier must be <b>linear</b>. That covers <Abbr t="AM" /> and <Abbr t="SSB" />, the main voice
			mode on <Abbr t="HF" />, which carries your voice in its strength (<a href="/learn/modulation#ssb">Modulation</a>). They need class A, AB, or B as a
			push-pull pair.
		</li>
		<li>
			If the strength stays constant while you transmit, linearity doesn’t matter and class C saves power. <Abbr t="FM" /> never changes strength
			at all: it changes only its frequency (<a href="/learn/regulations#emissions">Emission designators</a>). <Abbr t="CW" /> has only two levels, full carrier or nothing, so there is no
			in-between strength for the amplifier to get wrong. Data modes that send one steady tone at a time, such as <Abbr t="RTTY" />,
			<Abbr t="WSPR" /> and <Abbr t="FT8" />, are the same, though their amplifier must still be kept free of intermodulation (next block).
		</li>
		<li>Audio stages use class A or AB, for low distortion.</li>
		<li>
			Most transceivers’ <Abbr t="RF" /> power amplifiers are class AB, or B as a push-pull pair: linear enough for every mode, at a decent efficiency.
		</li>
	</ul>
	<p>Now set the bias yourself, and pick the right class for two jobs:</p>
	<Widget id="class-bias" title="Bias an amplifier" challenge="Complete all six missions.">
		<ClassBias />
	</Widget>
	<Callout kind="memory">
		<p>A = <b>A</b>ll of it · AB = <b>A</b>lmost all · B = <b>B</b>ang on half · C = <b>C</b>rumbs (less than half).</p>
	</Callout>
	<Drill title="Why class A is so wasteful">
		<p>
			A class A transistor sits half-on all the time, with current flowing and volts across it, even when there is no signal at all. That standing
			current is pure heat. A class C transistor is off for most of each cycle, and when it does conduct it is switched hard on, with very few volts
			across it. Volts with no current, or current with almost no volts, means little heat.
		</p>
	</Drill>
	<Drill title="Classes D, E and beyond" level="rabbit">
		<p>
			Switch the transistors fully on and off very fast, like a switch-mode supply, and efficiency approaches 100 %. These switching classes (D, E, F)
			are not linear by themselves, but clever designs get round that: many modern audio amplifiers are class D. Not in the exam.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>
			Efficiencies: A 25–30 %, AB 50–60 %, B 65 %, C 80 %. Only class A gives an output identical to the input. Common <Abbr t="RF" /> power amplifiers are
			class AB and B. Class C suits <Abbr t="FM" />, <Abbr t="CW" /> and one-tone data modes such as <Abbr t="RTTY" /> and <Abbr t="FT8" />, never <Abbr t="AM" /> or <Abbr t="SSB" />.
		</p>
	</Callout>
	<Check qid="cp-class-figure" />
	<Check qid="cp-class-c-modes" label="Which signals?" />
</Block>

<Block id="distortion" title="Overdrive and distortion" gist="Push an amplifier past its limit and the peaks flatten, spraying harmonics onto other bands and intermodulation products right beside your own signal." ref="§10.7.4">
	<p>
		No amplifier is perfectly linear, but a good one, used within its rating, comes close. <b>Overdrive</b> it, with more drive than it is rated for,
		and things fall apart: it can’t follow the strongest parts of the signal any more, so the peaks get squashed flat.
	</p>
	<p>
		A sine wave with flattened peaks is on its way to becoming a square wave, and square waves are made of harmonics (<a href="/learn/dsp-sdr#shapes"
			>Not every wave is a sine</a
		>). Two kinds of rubbish appear:
	</p>
	<ul>
		<li>
			<b>Harmonic distortion:</b> new signals at 2×, 3×, 4× … your frequency (<a href="/learn/ac-signals#harmonics">Harmonics</a>), landing on
			other bands entirely. Because they are far away, a <b>low-pass filter</b> after the amplifier can remove them.
		</li>
		<li>
			<b>Intermodulation distortion</b> (<Abbr t="IMD" />): when two or more frequencies pass through together (and your voice is made of many), a
			non-linear amplifier mixes them and makes new ones. The worst land <b>right beside</b> your signal, widening it into your neighbours’
			frequencies (“splatter”) and garbling speech and data.
		</li>
	</ul>
	<Formula block tex={'f_{\\text{IMD}} = 2f_1 - f_2 \\quad\\text{and}\\quad 2f_2 - f_1'} symbols={IMD} />
	<div class="card flat example">
		<p class="eyebrow">Worked example</p>
		<p>Two tones at 14.2000 MHz and 14.2010 MHz go through an overdriven amplifier.</p>
		<p class="mono small">2 × 14.2000 − 14.2010 = 14.1990 MHz &nbsp;·&nbsp; 2 × 14.2010 − 14.2000 = 14.2020 MHz</p>
		<p>Both products are just 1 kHz outside the two tones. No filter can remove them without removing your own signal too.</p>
	</div>
	<p>
		In the next widget, levels are in <Abbr t="dB" /> below your signal (<a href="/learn/decibels#ratios">Decibels</a>): −10 dB is a tenth of the power, −20 dB a
		hundredth, −30 dB a thousandth. A clean transmitter keeps its unwanted products far down.
	</p>
	<Widget id="overdrive-lab" title="Don’t overdrive it" challenge="Complete all four missions.">
		<OverdriveLab />
	</Widget>
	<Callout kind="analogy">
		<p>
			Two people singing karaoke through a cheap speaker turned up too loud: you start hearing extra notes that neither of them sang. That is
			intermodulation.
		</p>
	</Callout>
	<p>
		Transmitters help you with <b><Abbr t="ALC" /></b>, automatic level control: feedback from the power amplifier that turns the drive down as the
		output nears its limit. It helps, but it can’t rescue grossly excessive drive, and a poor <Abbr t="ALC" /> can add distortion of its own. Set the microphone
		gain, or the audio level from a computer for data modes, so the <Abbr t="ALC" /> barely moves.
	</p>
	<Callout kind="warn" title="Never overdrive">
		<p>
			Overdriving spreads interference over other people’s frequencies, makes your own signal worse, and shortens the life of the most expensive part
			of the transmitter: the output stage, nicknamed the “finals”.
		</p>
	</Callout>
	<Drill title="The two-tone test">
		<p>
			To check an <Abbr t="SSB" /> transmitter, feed it two clean audio tones and look at its output on a spectrum analyser
			(<a href="/learn/measurements#spectrum">Measurements</a>). You see the two tones, and the intermodulation products either side of them. The
			further down they are, the cleaner the transmitter.
		</p>
	</Drill>
	<Drill title="Why the odd orders hurt" level="rabbit">
		<p>
			Mixing also makes <b>second-order</b> products, f₁ + f₂ and f₂ − f₁. They land far away (around 28 MHz and at 1 kHz in the example), where a
			filter catches them. The <b>third</b>-order (2f₁ − f₂) and <b>fifth</b>-order (3f₁ − 2f₂) products are the ones that land right next door.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>Harmonics: exact multiples, far away, filterable. <Abbr t="IMD" />: mixing products, close by, not filterable. The cure for both is not to overdrive.</p>
	</Callout>
	<Check qid="cp-lpf-imd" />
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
	.symbols {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 0.5rem;
		margin: 0.75rem 0;
	}
	.symbols figure,
	.pair figure,
	.classes figure {
		margin: 0;
		padding: 0.5rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		text-align: center;
	}
	.symbols figcaption {
		font-size: 0.85rem;
		line-height: 1.3;
	}
	.tag {
		margin-left: 0.3rem;
		font-size: 0.65rem;
		padding: 0 0.35rem;
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
		margin: 0.75rem 0;
		align-items: center;
	}
	.pair figure:only-child {
		grid-column: 1 / -1;
	}
	.classes {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.6rem;
		margin: 0.75rem 0;
	}
	.example {
		padding: 0.75rem 0.9rem;
		margin: 0.75rem 0;
	}
	.example p {
		margin: 0 0 0.3rem;
	}
	.stages {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		margin: 0.75rem 0;
	}
	.stage {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.2rem;
		padding: 0.5rem 0.6rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		min-width: 120px;
		text-align: center;
	}
	.arrow {
		color: var(--muted);
		font-weight: 800;
	}
	.compare {
		width: 100%;
		border-collapse: collapse;
		margin: 0.75rem 0;
		font-size: 0.92rem;
	}
	.compare th,
	.compare td {
		text-align: left;
		vertical-align: top;
		padding: 0.35rem 0.5rem;
		border-bottom: 1px solid var(--line);
	}
	@media (max-width: 640px) {
		.symbols {
			grid-template-columns: 1fr 1fr;
		}
		.pair,
		.classes {
			grid-template-columns: 1fr;
		}
		.arrow {
			display: none;
		}
	}
</style>
