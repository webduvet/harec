<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import OhmsLawLab from '#lib/widgets/OhmsLawLab.svelte';
	import PrefixLadder from '#lib/widgets/PrefixLadder.svelte';
	import BatteryBuilder from '#lib/widgets/BatteryBuilder.svelte';
	import FieldDayPlanner from '#lib/widgets/FieldDayPlanner.svelte';

	const ENERGY = { W: { sym: 'W', name: 'Energy (some books write E)', unit: 'watt-hours (Wh), kilowatt-hours (kWh) or joules (J)' } };
</script>

<Block id="atoms" title="What electricity actually is" gist="Electricity is electric charge on the move. In metal wires the charge carriers are electrons." ref="§3.1">
	<p>
		Everything around you is made of atoms. Each has a heavy core of <b>protons</b> (positive charge) surrounded by much lighter
		<b>electrons</b> (negative charge). Opposite charges attract and like charges repel. Almost every electrical effect comes from that one rule.
	</p>
	<p>
		In a metal such as copper, the outermost electrons are only loosely held. They can hop from atom to atom. Give them a push and
		they drift along the wire together. That drift of charge is an <span class="key">electric current</span>.
		Particles that carry charge, such as electrons and protons, are called <b>charge carriers</b>. In a metal it is the electrons that move.
	</p>
	<Callout kind="analogy">
		<p>
			Picture a garden hose that is already full of water. Turn the tap and water comes out of the far end <i>instantly</i>, even though
			each drop moves slowly. Electrons in a wire behave the same way. Each one crawls along at well under a millimetre per second,
			but the push travels down the wire almost at the speed of light.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>
			Electrons flow from the <b>negative</b> terminal round to the <b>positive</b>. Diagrams use <b>conventional current</b>, drawn
			from <b>+ to −</b>. That convention was fixed before anyone knew about electrons. Both are “right”: just know which one a question means.
		</p>
	</Callout>
	<Drill title="Why “electron”?" level="rabbit">
		<p>
			<i>Ēlektron</i> is Greek for amber. Rub a piece of amber with wool and it picks up a static charge and attracts bits of paper and hair.
			The Greeks noticed this over 2 500 years ago, long before anyone knew what was going on.
		</p>
	</Drill>
	<Check qid="el-conventional-current" />
</Block>

<Block id="units" title="Units and metric prefixes" gist="Every quantity has a unit (V, A, Ω, W, Hz…). Prefixes such as k, M, m and µ scale it in steps of 1000." ref="§3.2">
	<p>
		Radio uses the same few units again and again: mostly <Abbr t="SI" /> units, plus two handy battery and electricity-bill units,
		<Abbr t="kWh" /> and <Abbr t="Ah" />. Don’t worry if some are new: each gets explained later, here or in a later module. For now, just get to
		know the names, the letters used for them in formulas, and the unit symbols:
	</p>
	<table class="units">
		<thead><tr><th>Quantity</th><th>Symbol</th><th>Unit</th><th>In one line</th></tr></thead>
		<tbody>
			<tr><td>Charge</td><td><i>Q</i></td><td>ampere-hour <span class="nw">(<Abbr t="Ah" />)</span>; <Abbr t="SI" />: coulomb (C)</td><td>an amount of electricity</td></tr>
			<tr><td>Current</td><td><i>I</i></td><td>ampere (A)</td><td>how much charge flows per second</td></tr>
			<tr><td>Voltage / <Abbr t="emf" /></td><td><i>V</i>, <i>E</i></td><td>volt (V)</td><td>the push behind the current</td></tr>
			<tr><td>Resistance</td><td><i>R</i></td><td>ohm (Ω)</td><td>how hard it is for current to flow</td></tr>
			<tr><td>Energy</td><td><i>W</i>, <i>E</i></td><td>kilowatt-hour <span class="nw">(<Abbr t="kWh" />)</span>; <Abbr t="SI" />: joule (J)</td><td>what it takes to make something happen</td></tr>
			<tr><td>Power</td><td><i>P</i></td><td>watt (W)</td><td>how fast energy is used</td></tr>
			<tr><td>Frequency</td><td><i>f</i></td><td>hertz (Hz)</td><td>how many times per second something repeats</td></tr>
			<tr><td>Time</td><td><i>t</i></td><td>second (s)</td><td>how long something takes</td></tr>
			<tr><td>Length</td><td><i>l</i></td><td>metre (m)</td><td>how long a wire or antenna is</td></tr>
			<tr><td>Wavelength</td><td><i>λ</i> (lambda)</td><td>metre (m)</td><td>the length of one wave</td></tr>
			<tr><td>Capacitance</td><td><i>C</i></td><td>farad (F)</td><td>how much charge a capacitor stores per volt</td></tr>
			<tr><td>Inductance</td><td><i>L</i></td><td>henry (H)</td><td>how strongly a coil resists a change of current</td></tr>
			<tr><td>Reactance</td><td><i>X</i>, <i>X<sub>C</sub></i>, <i>X<sub>L</sub></i></td><td>ohm (Ω)</td><td>how capacitors and coils oppose <Abbr t="AC" /></td></tr>
			<tr><td>Impedance</td><td><i>Z</i></td><td>ohm (Ω)</td><td>resistance and reactance combined</td></tr>
		</tbody>
	</table>
	<p>
		Real values range from picofarads to gigahertz, so we use <span class="key">prefixes</span>. Each is a power of ten, and the common ones
		are 1000 apart: <b>p</b> pico (10⁻¹²) · <b>n</b> nano (10⁻⁹) · <b>µ</b> micro (10⁻⁶) · <b>m</b> milli (10⁻³) · <b>k</b> kilo (10³) ·
		<b>M</b> mega (10⁶) · <b>G</b> giga (10⁹). Two smaller steps turn up too: <b>d</b> deci (10⁻¹, a tenth) and <b>c</b> centi (10⁻²,
		a hundredth), as in the 70 cm band.
	</p>
	<Callout kind="warn">
		<p>
			Case matters: <b>m</b> (milli, one thousandth) and <b>M</b> (mega, one million) differ by a factor of a billion! Kilo is a small
			<b>k</b> (kHz, not KHz), hertz has a capital <b>H</b> (Hz), and the second is a small <b>s</b> (a capital S is a different unit, the siemens).
		</p>
	</Callout>
	<Widget id="prefix-ladder" title="The prefix ladder" challenge="Get 5 conversions right in a row in the drill.">
		<PrefixLadder />
	</Widget>
	<Check qid="el-prefix" />
</Block>

<Block id="current" title="Current, conductors and insulators" gist="Current is the rate of flow of charge, measured in amperes. Conductors let it flow, insulators block it." ref="§3.3">
	<p>
		One <b>ampere</b> is one coulomb of charge passing a point every second. That is about 6 × 10¹⁸ electrons. A handheld radio on receive
		draws around 0.1 A. A 100 W transceiver on transmit draws about 20 A.
	</p>
	<ul>
		<li>
			<b>Conductors</b> let current through easily: most metals (silver, copper, aluminium, gold, iron), and also carbon and salty or acidic water.
			Metals have plenty of free electrons, so we make wires and antennas from them.
		</li>
		<li>
			<b>Insulators</b> (glass, ceramic, rubber, mica, <Abbr t="PVC" />, <Abbr t="PTFE" />, oil, dry wood, air, pure distilled water) hold their
			electrons tightly. We use them for cable jackets and antenna insulators.
		</li>
		<li>
			<b>Semiconductors</b> (silicon, germanium) sit in between. Adding tiny amounts of impurities controls how they conduct. That is what makes
			diodes and transistors possible. A diode, for instance, joins two differently treated pieces (n-type and p-type) and lets current through much
			more easily one way than the other. Electronics built this way is called <b>solid-state</b>; before it came valves (vacuum tubes).
		</li>
	</ul>
	<p>
		<Abbr t="DC" /> (direct current) always flows the same way, as from a battery, although its strength may change. <Abbr t="AC" /> (alternating
		current) keeps reversing, as from the mains or any radio-frequency signal. Irish (and European) mains goes forwards and back 50 times a
		second: 50 Hz. <Abbr t="AC" /> gets its own module later.
	</p>
	<Check qid="el-conductor" />
</Block>

<Block id="emf" title="Sources of emf: cells and batteries" gist="A source pushes charge round the circuit. In series the voltages add; in parallel the capacities add." ref="§3.4">
	<p>
		Something has to push the electrons. That push is the <span class="key">electromotive force</span> (<Abbr t="emf" />), measured in volts. It is written in small letters on purpose:
		in capitals, <Abbr t="EMF" /> means electromagnetic fields, which you’ll meet in <a href="/learn/radio-waves#fields">Radio Waves</a>.
		Sources include chemical cells, generators, solar panels and thermocouples.
	</p>
	<p>
		A <b>cell</b> is one unit. A <b>battery</b> is several cells joined together. A cell’s <b>capacity</b> says how much charge it can deliver,
		in ampere-hours (<Abbr t="Ah" />): a 3 Ah cell can supply 3 A for about an hour, or 1 A for about three hours.
	</p>
	<ul>
		<li><b>Series</b> (+ of one to − of the next): the voltages <b>add</b>. The capacity stays that of one cell.</li>
		<li><b>Parallel</b> (all + together, all − together): the voltage stays the same and the capacities (and the current available) <b>add</b>.</li>
	</ul>
	<Widget id="battery-builder" title="Battery builder" challenge="Build a pack between 11 and 13 V with at least 6 Ah, enough for a 12 V radio for an afternoon.">
		<BatteryBuilder />
	</Widget>
	<Callout kind="warn">
		<p>
			Only put <b>identical</b> cells in parallel, at the same state of charge. Otherwise large currents flow between them. With lithium
			cells that can start a fire.
		</p>
	</Callout>
	<Check qid="el-cells-series" />
</Block>

<Block id="voltage" title="Voltage, and why it sags under load" gist="Voltage is the electrical pressure difference between two points. Every real source loses a little of it inside itself." ref="§3.5–3.6">
	<p>
		<b>Voltage</b> (potential difference) is always measured <i>between two points</i>. It tells you how much energy each bit of charge gains or loses
		between them: <b>1 volt = 1 joule for every coulomb</b>. That is why a voltmeter has two leads: you connect it across the two points. A good
		voltmeter has a <b>very high resistance</b>, so it takes almost no current and does not disturb what it is measuring.
	</p>
	<p>
		<b><Abbr t="emf" /> vs. voltage:</b> the <Abbr t="emf" /> is what the source produces internally. You can measure it at the terminals only when no current is
		flowing. Real sources have a small <span class="key">internal resistance</span> <i>r</i>. When current flows, part of the <Abbr t="emf" /> is used up pushing
		current through <i>r</i>, and the voltage left at the terminals is:
	</p>
	<Formula block tex={'V_{\\text{terminal}} = E - I\\,r'} />
	<p class="small muted">Tip: hover over (or tap) any letter in a formula to see what it stands for and its unit.</p>
	<p>
		That is why a car battery’s voltage dips when the starter motor cranks. It is also why your transceiver may complain of low voltage on
		transmit even though the meter read 12.8 V a moment earlier.
	</p>
	<p>
		Join the two terminals with just a wire and you have a <span class="key">short circuit</span>. Now almost nothing limits the current except
		<i>r</i>, so it shoots up to the <b>short-circuit current</b>, <i>E</i> / <i>r</i>. A 12.6 V car battery with 0.01 Ω inside could push
		1260 A: enough to melt a spanner and burn you badly. That is why the leads from a battery need a fuse.
	</p>
	<Drill title="Worked example: a tired battery">
		<p>
			A battery has an <Abbr t="emf" /> of 12.6 V and an internal resistance of 0.05 Ω. Your rig draws 20 A on transmit. Lost inside the battery:
			20 × 0.05 = 1 V, so the radio sees only 11.6 V. If it shuts down below 11.7 V, it will reset every time you press the <Abbr t="PTT" />.
			Short, thick supply leads help, because their resistance adds to the problem in exactly the same way.
		</p>
	</Drill>
	<Check qid="el-internal-r" />
</Block>

<Block id="circuits" title="Series and parallel circuits" gist="Series: one path, the same current everywhere. Parallel: the same voltage across every branch." ref="§3.7">
	<p>
		A <b>circuit</b> is a closed loop: source → conductor → <b>load</b> (whatever uses the electricity, such as a lamp or a radio) → back to the
		source. Break a single loop anywhere and the current stops everywhere. Where the loop splits into several paths, each path is a <b>branch</b>
		and the points where they split and join are <b>junctions</b>.
	</p>
	<div class="two">
		<div>
			<h4>Series</h4>
			<ul>
				<li>One path only.</li>
				<li><b>Current is the same</b> through every component.</li>
				<li>The voltages across the components <b>add up</b> to the supply voltage.</li>
				<li>One component fails open → everything stops (old Christmas lights!).</li>
			</ul>
		</div>
		<div>
			<h4>Parallel</h4>
			<ul>
				<li>Several paths between the same two points.</li>
				<li><b>Voltage is the same</b> across every branch.</li>
				<li>The branch currents <b>add up</b> to the total current.</li>
				<li>One branch fails → the others carry on (house wiring).</li>
			</ul>
		</div>
	</div>
	<Callout kind="memory">
		<p>“<b>S</b>eries shares <b>S</b>ame current; <b>P</b>arallel shares <b>P</b>otential (voltage).”</p>
	</Callout>
	<p class="small muted">The two “add up” rules have a grown-up name: Kirchhoff’s voltage law and Kirchhoff’s current law.</p>
	<Check qid="el-series-current" />
</Block>

<Block id="resistance" title="Resistance" gist="Resistance opposes current. It depends on the material, the length, the thickness and the temperature." ref="§3.8">
	<p>
		<b>Resistance</b>, measured in ohms (Ω), is how strongly something opposes the flow of current. Electrons bumping into atoms lose energy
		as heat. For a wire:
	</p>
	<ul>
		<li><b>Longer</b> wire → <b>more</b> resistance (proportional to length).</li>
		<li><b>Thicker</b> wire → <b>less</b> resistance (inversely proportional to cross-sectional area).</li>
		<li><b>Material</b> matters: silver &lt; copper &lt; aluminium &lt; steel.</li>
		<li><b>Temperature</b>: metals’ resistance <b>rises</b> as they heat up.</li>
	</ul>
	<Formula block tex={'R = \\rho\\,\\frac{\\ell}{A}'} />
	<p>
		In words: resistance = resistivity × length ÷ cross-sectional area. <b>Resistivity</b> (the Greek letter ρ, “rho”) is a number that says how
		strongly the material itself resists.
	</p>
	<p>
		Resistance is often a nuisance (it wastes energy in feed cables and supply leads). Sometimes we add it on purpose with a <b>resistor</b>, to
		limit current or set a voltage. Resistor networks get their own module.
	</p>
	<Drill title="Why does copper resist more when hot?" level="rabbit">
		<p>
			Heat makes the copper atoms vibrate harder. The drifting electrons scatter off them more often, so it takes more push to keep the
			same current flowing. Some materials, carbon and semiconductors among them, do the opposite. And some materials, cooled to
			extremely low temperatures, become superconductors with no resistance at all.
		</p>
	</Drill>
	<Check qid="el-wire-length" />
</Block>

<Block id="ohms-law" title="Ohm’s law" gist="V = I × R. Know any two of voltage, current and resistance, and you can work out the third." ref="§3.9">
	<p>
		Georg Ohm found that, for a resistor at constant temperature, current is <b>proportional</b> to voltage. Double the voltage and the
		current doubles. Keep the voltage and double the resistance, and the current halves: it is <b>inversely proportional</b> to resistance.
		The resistance is what links the other two:
	</p>
	<Formula block tex={'V = I \\times R \\qquad I = \\frac{V}{R} \\qquad R = \\frac{V}{I}'} />
	<Callout kind="memory">
		<p>
			Draw a triangle with <b>V</b> on top and <b>I × R</b> underneath. Cover the one you want: the other two show you the formula. Cover I and
			you see V over R.
		</p>
	</Callout>
	<Widget id="ohm-lab" title="Ohm’s law lab" challenge="Make exactly 25 mA flow (±1 mA) using two different resistors.">
		<OhmsLawLab />
	</Widget>
	<Callout kind="exam">
		<p>
			Most mistakes are unit slips. Convert to base units first (mA → A, kΩ → Ω), calculate, then convert back.
			<i>12 V across 4.7 kΩ</i> = 12 / 4700 = 0.00255 A = <b>2.55 mA</b>.
		</p>
	</Callout>
	<Check qid="el-ohm-current" />
	<Check qid="el-ohm-voltage" label="One more" />
</Block>

<Block id="power" title="Energy and power: joules and watts" gist="Energy (joules) is what makes things happen. Power (watts) is how fast it is used: 1 W = 1 J per second. In a circuit, P = V × I." ref="§3.10.1–3.10.2">
	<h4>Energy: the joule</h4>
	<p>
		<b>Energy</b> is what it takes to make something happen: heat your tea, light a lamp, lift a bag, send a radio signal. It is measured in
		<span class="key">joules</span> (J). Energy is never used up, only changed from one form into another: chemical energy in a battery becomes
		electrical energy, and then light, heat or radio waves.
	</p>
	<p>To get a feel for the size of a joule:</p>
	<ul class="feel">
		<li><span class="amt">≈ 1 J</span> lifting an apple from the floor onto a table</li>
		<li><span class="amt">≈ 300 J</span> one good jump</li>
		<li><span class="amt">≈ 50 000 J</span> a fully charged phone battery</li>
		<li><span class="amt">≈ 1 000 000 J</span> the food energy in one chocolate bar</li>
	</ul>

	<h4>Power: the watt</h4>
	<p>
		<b>Power</b> is <i>how fast</i> energy is used or delivered. It is measured in <span class="key">watts</span> (W), and
		<b>1 watt means 1 joule every second</b>.
	</p>
	<Callout kind="analogy">
		<p>
			Walk up the stairs, or sprint up them. You end at the same height, so you used the same <b>energy</b> (joules). But sprinting does it in
			less time: more <b>power</b> (watts). That is why you are out of breath at the top.
		</p>
	</Callout>
	<table class="watts">
		<thead><tr><th>Power around you</th><th>about</th></tr></thead>
		<tbody>
			<tr><td>Handheld radio, transmitting</td><td class="mono">5 W</td></tr>
			<tr><td>Phone charger</td><td class="mono">20 W</td></tr>
			<tr><td>Laptop</td><td class="mono">50 W</td></tr>
			<tr><td>You, sitting still (a class of 30 heats the room like a 3 kW heater!)</td><td class="mono">100 W</td></tr>
			<tr><td>A 100 W transceiver on transmit, taken from its power supply</td><td class="mono">250 W</td></tr>
			<tr><td>Electric kettle</td><td class="mono">2 000 W = 2 kW</td></tr>
		</tbody>
	</table>

	<h4>Electrical power: P = V × I</h4>
	<p>Here is the neat part. You already know two facts:</p>
	<ul>
		<li><b>Voltage</b> is joules per coulomb: how much energy each bit of charge carries.</li>
		<li><b>Current</b> is coulombs per second: how much charge goes past each second.</li>
	</ul>
	<p>Multiply them: joules per coulomb × coulombs per second = <b>joules per second</b>, which is watts.</p>
	<Formula block tex={'P = V \\times I'} label="power = voltage × current" />
	<p>
		A 12 V car bulb drawing 5 A uses 12 × 5 = <b>60 W</b>: every second, 60 joules of electrical energy turn into light and heat. Put Ohm’s law
		into that formula and you get two more versions. Pick whichever matches what you know:
	</p>
	<Formula block tex={'P = I^2 R \\qquad\\qquad P = \\frac{V^2}{R}'} />
	<p>
		A resistor turns all the power it receives into <b>heat</b>. Notice the <b>squares</b>: double the current and it makes <b>four times</b> as
		much heat.
		Every resistor has a <span class="key">power rating</span>, the most heat it can get rid of without cooking. A typical small resistor is rated
		0.25 W. Go past that and… try it.
	</p>
	<Widget id="smoke-test" title="Smoke test" challenge="Push 50 mA (±2 mA) through a 0.25 W resistor without letting the smoke out.">
		<OhmsLawLab power />
	</Widget>
	<Drill title="Input power vs. output power">
		<p>
			A transceiver drawing 20 A from 13.8 V takes 276 W from the supply, but delivers only about 100 W of <Abbr t="RF" />. The rest becomes heat in the
			transistors, which is why rigs have heatsinks and fans. The ratio of output to input power is the <b>efficiency</b>. You will meet it again in
			the transmitters module.
		</p>
	</Drill>
	<Check qid="el-power-i2r" />
</Block>

<Block id="energy" title="Energy over time, and battery capacity" gist="Energy = power × time. Watt-hours and kilowatt-hours are energy; ampere-hours tell you how long a battery can supply a current." ref="§3.10.3">
	<p>If power is how fast energy flows, then the total energy is power multiplied by how long it flows:</p>
	<Formula block tex={'W = P \\times t'} symbols={ENERGY} label="energy = power × time" />
	<p>
		The letter for energy is <i>W</i> (you may also see <i>E</i>). Don’t mix it up with W, the watt: <i>W</i> = <i>P</i> × <i>t</i> says
		“energy equals power times time”.
	</p>
	<p>
		A joule is small, so for batteries and electricity bills we use bigger units of energy:
	</p>
	<ul>
		<li>
			<b>watt-hour</b> (<Abbr t="Wh" />): 1 W for 1 hour = 3 600 J
		</li>
		<li>
			<b>kilowatt-hour</b> (<Abbr t="kWh" />): 1 kW for 1 hour = 3 600 000 J. A 2 kW kettle boiling for 3 minutes (0.05 h) uses 0.1 kWh.
		</li>
	</ul>
	<p>
		Batteries are usually rated in <b>ampere-hours</b> (<Abbr t="Ah" />): current × time. A 10 Ah battery can ideally supply 1 A for 10 h, or 2 A for
		5 h. Multiply the <Abbr t="Ah" /> by the voltage and you get the stored energy in watt-hours: a 12 V, 7 <Abbr t="Ah" /> battery holds
		84 <Abbr t="Wh" />, which is 0.084 <Abbr t="kWh" />.
	</p>
	<p>
		A radio does not draw the same current all the time, so work out the <b>average</b>. If it takes 1 A while listening and 20 A while
		transmitting, and you transmit 10 % of the time, the average is 1 × 0.9 + 20 × 0.1 = <b>2.9 A</b>. A 29 <Abbr t="Ah" /> battery would
		ideally last 29 / 2.9 = 10 hours.
	</p>
	<Callout kind="analogy">
		<p>
			A phone battery (about 4 000 <Abbr t="mAh" /> at 3.85 V) stores roughly 15 Wh, or 54 000 J. If you could turn all of it into lifting, it would
			carry a 60 kg person about <b>90 metres</b> up: higher than most church spires.
		</p>
	</Callout>
	<Widget id="field-day" title="Portable operation planner" challenge="Plan a 6-hour park activation, transmitting at least 10 % of the time, on a battery of 18 Ah or less.">
		<FieldDayPlanner />
	</Widget>
	<Callout kind="tip">
		<p>
			You never get the whole label capacity. Lead-acid batteries should not be discharged much below half, and every chemistry delivers less at
			high current or in the cold. Plan with a margin.
		</p>
	</Callout>
	<Check qid="el-battery-duty" />
</Block>

<style>
	.two {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}
	h4 {
		margin: 1.1rem 0 0.35rem;
	}
	.nw {
		white-space: nowrap;
	}
	.feel {
		list-style: none;
		padding: 0;
		display: grid;
		gap: 0.3rem;
	}
	.feel .amt {
		display: inline-block;
		min-width: 8.5rem;
		font-family: var(--font-mono);
		font-weight: 700;
		color: var(--accent-ink);
	}
	.watts td.mono {
		white-space: nowrap;
		text-align: right;
	}
	@media (max-width: 640px) {
		.two {
			grid-template-columns: 1fr;
		}
		/* four columns do not fit a phone: the description moves under its row */
		.units,
		.units thead,
		.units tbody {
			display: block;
		}
		.units tr {
			display: grid;
			grid-template-columns: 1.2fr 0.9fr 1.5fr;
			border-bottom: 1px solid var(--line);
		}
		.units th,
		.units td {
			border-bottom: 0;
			padding: 0.3rem 0.25rem;
			font-size: 0.85rem;
		}
		.units th:last-child {
			display: none;
		}
		.units td:last-child {
			grid-column: 1 / -1;
			padding-top: 0;
			color: var(--muted);
		}
	}
</style>
