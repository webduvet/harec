<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import ColourCode from '#lib/widgets/ColourCode.svelte';
	import SeriesParallel from '#lib/widgets/SeriesParallel.svelte';
	import NetworkCollapse from '#lib/widgets/NetworkCollapse.svelte';
	import VoltageDivider from '#lib/widgets/VoltageDivider.svelte';
	import CircuitSolver from '#lib/widgets/CircuitSolver.svelte';
	import { R, S, P, drawNetwork, symbolSvg } from '#lib/circuits/network';

	const EACH = { R: { sym: 'R', name: 'Value of each one of the identical resistors', unit: 'ohms (Ω)' } };
	const SYMBOLS = [
		{ svg: symbolSvg('resistor'), name: 'Resistor', note: 'IEC: Ireland, Europe, most of the world' },
		{ svg: symbolSvg('resistor-ansi'), name: 'Resistor', note: 'ANSI: American, older diagrams' },
		{ svg: symbolSvg('pot'), name: 'Potentiometer', note: 'IEC: three terminals, the arrow is the wiper' },
		{ svg: symbolSvg('pot-ansi'), name: 'Potentiometer', note: 'ANSI: the same part, zig-zag style' },
		{ svg: symbolSvg('variable'), name: 'Variable resistor', note: 'adjustable; with two terminals, a rheostat' },
		{ svg: symbolSvg('cell'), name: 'Cell', note: 'longer thin line is +; several cells make a battery' },
		{ svg: symbolSvg('junction'), name: 'Wires joined', note: 'a dot means connected' },
		{ svg: symbolSvg('crossing'), name: 'Wires crossing', note: 'no dot: not connected' }
	];
	const worked = drawNetwork(S(R('R1', 8), P(R('R2', 12), R('R3', 24))), { battery: 24, maxWidth: 440, label: 'Worked example circuit' });
	const seriesFig = drawNetwork(S(R('R1', 1000), R('R2', 470), R('R3', 2200)), { maxWidth: 380, label: 'Three resistors in series' });
	const parallelFig = drawNetwork(P(R('R1', 30), R('R2', 60), R('R3', 60)), { maxWidth: 200, label: 'Three resistors in parallel' });
</script>

<Block id="resistor" title="Meet the resistor" gist="A two-terminal part that resists current on purpose. Three numbers describe it: resistance, tolerance and power rating." ref="§4.1–4.2">
	<p>
		In the electricity module you met resistance as a property of a wire. A <b>resistor</b> is a part made to have a particular resistance on
		purpose. It has two ends, called <span class="key">terminals</span>, and turns some electrical energy into heat as current flows through
		it. Radios are full of them: they limit currents, set voltages, and make up a lot of the circuitry in receivers and transmitters.
	</p>
	<p>
		A resistor obeys <a href="/learn/electricity#ohms-law">Ohm’s law</a>: double the voltage across it and twice the current flows through it.
	</p>
	<p>Every resistor is described by three numbers:</p>
	<ul>
		<li><b>Resistance</b>, in ohms (Ω): for example 4.7 kΩ.</li>
		<li>
			<b>Tolerance</b>, as a percentage: how far the real value may be from the printed one. A 100 Ω ±5 % resistor can really be anything from
			95 Ω to 105 Ω.
		</li>
		<li><b>Power rating</b>, in watts: the most heat it can get rid of without damage (more on this below).</li>
	</ul>
	<Callout kind="analogy">
		<p>
			A resistor is like a narrow section in a water pipe. The narrower it is, the less water gets through for the same pressure. And if you
			force a lot through, things heat up.
		</p>
	</Callout>
	<Drill title="Why 4.7 kΩ and not 5 kΩ?">
		<p>
			Resistors come in standard <b>preferred values</b>. The most common set, the <Abbr t="E12" /> series, has twelve values in each decade:
			<span class="mono">1.0 1.2 1.5 1.8 2.2 2.7 3.3 3.9 4.7 5.6 6.8 8.2</span> (then 10, 12, 15… and so on). Each is about 20 % bigger than the
			last, so with ±10 % tolerance the ranges just about touch. Whatever value you calculate, there is always a standard part close to it.
		</p>
		<p class="small muted">The steps are the 12th root of 10 (≈ 1.21), rounded to two digits (a few, such as 2.7 and 4.7, were nudged a little by history). Twelve of those unrounded steps take you up exactly ×10.</p>
	</Drill>
	<Drill title="Kinds of resistor" level="deeper">
		<ul>
			<li><b>Carbon film / metal film:</b> the common little cylinders with coloured bands. Metal film is more precise and less noisy.</li>
			<li>
				<b>Wire-wound:</b> a coil of resistance wire, for high power. A coil of wire fights fast-changing current, so at radio frequencies
				(<Abbr t="RF" />) it no longer behaves like its marked value: bad news for the dummy load below. You’ll see why in
				<a href="/learn/resonance#inductor">Coils and inductance</a>.
			</li>
			<li>
				<b><Abbr t="SMD" />:</b> tiny chips soldered onto the surface of a <Abbr t="PCB" />. They use a number code: <span class="mono">472</span> = 47
				followed by 2 zeros = 4.7 kΩ.
			</li>
			<li>
				<b>Dummy load:</b> a big 50 Ω resistor, built so that it does <i>not</i> act like a coil (“non-inductive”). It soaks up a transmitter’s
				full power as heat, so you can test without radiating a signal.
			</li>
		</ul>
	</Drill>
	<Drill title="The colour code (not on the exam, but handy at the workbench)" level="rabbit">
		<p>
			Leaded resistors are too small to print numbers on, so they wear coloured bands. The first two bands are digits, the third is the
			multiplier (how many zeros to add), and a gold, silver or brown band at the end gives the tolerance.
		</p>
		<Widget id="colour-code" title="Colour code decoder" challenge="Read 5 resistors in a row correctly.">
			<ColourCode />
		</Widget>
	</Drill>
	<Check qid="rs-tolerance" />
</Block>

<Block id="symbols" title="Reading circuit diagrams" gist="Lines are wires, a dot is a joint. A resistor is a rectangle (IEC) or a zig-zag (ANSI): learn both." ref="§4.1–4.2">
	<p>
		A circuit diagram (a <i>schematic</i>) is a map of the circuit. It shows what is connected to what, not what it looks like or where the
		parts sit. Lines are wires, and each part has its own symbol.
	</p>
	<div class="symbols">
		{#each SYMBOLS as s (s.note)}
			<figure>
				{@html s.svg}
				<figcaption><b>{s.name}</b><span><AbbrText text={s.note} /></span></figcaption>
			</figure>
		{/each}
	</div>
	<p>
		Two drawing styles are in use. The <b>rectangle</b> is the international <Abbr t="IEC" /> symbol, used in Ireland and across Europe. The
		<b>zig-zag</b> is the American <Abbr t="ANSI" /> one, which you will still find in many American manuals and older magazines. They mean exactly
		the same thing.
	</p>
	<Callout kind="exam">
		<p>You need to recognise <b>both</b> resistor symbols, and the potentiometer, in the exam.</p>
	</Callout>
	<p>
		<b>Values on diagrams</b> are often written with the multiplier letter in place of the decimal point: <span class="mono">4k7</span> = 4.7 kΩ,
		<span class="mono">2R2</span> = 2.2 Ω, <span class="mono">1M0</span> = 1 MΩ, <span class="mono">470R</span> = 470 Ω. A smudged or missing decimal
		point can’t turn 4.7 into 47 this way.
	</p>
	<p>
		<b>Potentiometers</b> (“pots”) have a third terminal, the <span class="key">wiper</span>, which slides along the resistance when you turn the
		knob. A volume control is a pot. Used with only two terminals, as an adjustable resistance, a variable resistor is called a <b>rheostat</b>.
	</p>
	<Check qid="rs-symbol-iec" />
	<Check qid="rs-notation" label="Read a value" />
</Block>

<Block id="power-rating" title="Choosing a power rating" gist="Work out the heat with P = I²R or P = V²/R, then pick a resistor rated comfortably above it." ref="§4.2.1">
	<p>
		You saw in the electricity module’s <a href="/learn/electricity#power">smoke test</a> what happens when a resistor makes more heat than it
		can lose. Standard ratings are 0.125 W, 0.25 W, 0.5 W, 1 W, 2 W, 5 W and up. To choose one, work out the power using whichever formula fits
		what you know:
	</p>
	<Formula block tex={'P = I^2 R \\qquad\\qquad P = \\frac{V^2}{R}'} />
	<div class="examples">
		<div class="card flat">
			<p class="eyebrow">Example 1</p>
			<p>
				A 1 kΩ resistor carries 20 mA.<br />
				P = 0.02 × 0.02 × 1000 = <b>0.4 W</b>.<br />
				A 0.25 W part would cook. 0.5 W would survive, running hot. A 1 W part is the comfortable choice.
			</p>
		</div>
		<div class="card flat">
			<p class="eyebrow">Example 2</p>
			<p>
				A 10 kΩ resistor sits across 100 V.<br />
				P = 100 × 100 ÷ 10 000 = <b>1 W</b>.<br />
				Choose a 2 W resistor.
			</p>
		</div>
	</div>
	<Callout kind="tip">
		<p>
			Rule of thumb: pick a rating at least <b>double</b> the power you calculated. A resistor running at its limit gets very hot, drifts in
			value and doesn’t last.
		</p>
	</Callout>
	<Callout kind="ireland">
		<p>
			In the Irish exam you get a basic calculator: add, subtract, multiply and divide only. There is no x² or 1/x key. Square a number by
			multiplying it by itself, and get “one over” a value by working out 1 ÷ value.
		</p>
	</Callout>
	<Check qid="rs-power-rating" />
</Block>

<Block id="series" title="Resistors in series" gist="One after another on a single path: just add them up. The total is always bigger than the largest one." ref="§4.2.2">
	<p>
		Resistors are in <b>series</b> when they are connected end to end, so the current has only one path and must go through each in turn. The
		total, or <span class="key">equivalent resistance</span>, is simply the sum:
	</p>
	<Formula block tex={'R_{\\text{eq}} = R_1 + R_2 + R_3 + \\dots'} />
	<div class="fig">{@html seriesFig}</div>
	<p class="center small">1 kΩ + 470 Ω + 2.2 kΩ = 1000 + 470 + 2200 = <b>3670 Ω = 3.67 kΩ</b></p>
	<Callout kind="warn">
		<p>
			Convert to the same unit before adding! 1 kΩ + 470 Ω is 1470 Ω, not 471 of anything. If all the values share a prefix (all in kΩ, say),
			you can add the numbers directly and keep the prefix.
		</p>
	</Callout>
	<Callout kind="analogy">
		<p>Walking through three crowded doorways one after another is slower than any one of them alone. Series resistances always add up.</p>
	</Callout>
	<p>Remember from the electricity module what else is true in series:</p>
	<ul>
		<li>The <b>same current</b> flows through every resistor.</li>
		<li>
			The supply voltage is <b>shared</b> in proportion to the resistances: the biggest resistor gets the biggest share. The shares always add
			up to the supply (<span class="key">Kirchhoff’s voltage law</span>).
		</li>
		<li>So the <b>largest</b> resistor gets the hottest (P = I²R, with the same I for all).</li>
	</ul>
	<Check qid="rs-series" />
</Block>

<Block id="parallel" title="Resistors in parallel" gist="Side by side between the same two points: the total is always smaller than the smallest one. Use 1/R, or product over sum for two." ref="§4.2.3">
	<p>
		Resistors are in <b>parallel</b> when both ends of each are connected to the same two points. Each one is a separate path for the current,
		so adding resistors in parallel makes the total resistance go <b>down</b>.
	</p>
	<div class="fig">{@html parallelFig}</div>
	<Callout kind="analogy">
		<p>
			A supermarket opens another checkout. Even if the new cashier is slow, more people get out every minute than before. Every extra path, even
			a high-resistance one, lets more current through in total.
		</p>
	</Callout>
	<p>The general formula adds up the “one over” values, and then flips the answer:</p>
	<Formula block tex={'\\frac{1}{R_{\\text{eq}}} = \\frac{1}{R_1} + \\frac{1}{R_2} + \\frac{1}{R_3} + \\dots'} />
	<p class="small">
		For the drawing above: 1/30 + 1/60 + 1/60 = 0.0333 + 0.0167 + 0.0167 = 0.0667. That is 1/R<sub>eq</sub>, not the answer yet!
		Flip it: 1 ÷ 0.0667 = <b>15 Ω</b>.
	</p>
	<p>Two shortcuts save a lot of time:</p>
	<div class="examples">
		<div class="card flat">
			<p class="eyebrow">Two resistors: product over sum</p>
			<Formula tex={'R_{\\text{eq}} = \\frac{R_1 \\times R_2}{R_1 + R_2}'} />
			<p class="small">12 Ω ∥ 24 Ω = 288 ÷ 36 = 8 Ω<br /><span class="muted">(∥ is shorthand for “in parallel with”)</span></p>
		</div>
		<div class="card flat">
			<p class="eyebrow">Identical resistors</p>
			<Formula tex={'R_{\\text{eq}} = \\frac{R}{n}'} symbols={EACH} />
			<p class="small">four 100 Ω in parallel = 25 Ω</p>
		</div>
	</div>
	<p>In parallel, every resistor gets the <b>same voltage</b>, and each takes its own current. The smallest resistor takes the most current and gets the hottest. The branch currents add up to the current from the battery (<span class="key">Kirchhoff’s current law</span>):</p>
	<Formula block tex={'I_{\\text{total}} = I_1 + I_2 + \\dots'} />
	<Widget id="series-parallel" title="Series or parallel?" challenge="Using only 100 Ω resistors, make exactly 25 Ω, and exactly 300 Ω.">
		<SeriesParallel />
	</Widget>
	<Callout kind="exam">
		<p>
			Before calculating, estimate. Series total: <b>bigger than the biggest</b>. Parallel total: <b>smaller than the smallest</b>. That alone
			often knocks out two of the four answers.
		</p>
	</Callout>
	<Check qid="rs-parallel-two" />
	<Check qid="rs-parallel-smaller" label="Quick one" />
</Block>

<Block id="networks" title="Mixed networks" gist="Simplify from the inside out: replace each pure series or parallel group with one resistor, and repeat until one is left." ref="§4.2.4">
	<p>
		Real circuits mix series and parallel. The trick is never to tackle the whole thing at once. Look for a group of resistors that are
		<i>only</i> in series or <i>only</i> in parallel with each other, replace that group with one equivalent resistor, and redraw. Repeat
		until only one resistor is left.
	</p>
	<ol>
		<li>Find an innermost group: a few resistors that are purely in series, or purely in parallel.</li>
		<li>Replace it with a single resistor of the equivalent value.</li>
		<li>Repeat until one resistor is left: the total resistance.</li>
		<li>Use Ohm’s law with the battery voltage to get the total current.</li>
	</ol>
	<Widget id="network-collapse" title="Collapse the network" challenge="Collapse 3 networks down to one resistor, working out every step yourself.">
		<NetworkCollapse />
	</Widget>
	<Check qid="rs-mixed" />
</Block>

<Block id="divider" title="The voltage divider" gist="Two resistors in series split a voltage. The output across the bottom one is Vin × R2 / (R1 + R2). A pot is an adjustable divider." ref="§4.2, note 33">
	<p>
		Put two resistors in series across a supply and take a wire out from the point between them. You have a <b>voltage divider</b>, one of the
		most useful little circuits in electronics. Because the same current flows through both resistors, the voltage splits in proportion to
		their values:
	</p>
	<Formula block tex={'V_{\\text{out}} = V_{\\text{in}} \\times \\frac{R_2}{R_1 + R_2}'} />
	<p>
		Two equal resistors give half the input. Make R2 bigger and it gets a bigger share. A <b>potentiometer</b> is a divider whose split point
		slides along as you turn the knob. That is exactly how a volume control works. Many radios use the same trick for the <Abbr t="RF" /> gain knob (how strongly the receiver
		amplifies) and the squelch knob (which mutes the hiss when nobody is transmitting).
	</p>
	<Widget id="voltage-divider" title="Divide and rule" challenge="Get 5.0 V (±0.1 V) out of 12 V using two fixed resistors.">
		<VoltageDivider />
	</Widget>
	<Drill title="Why not power a radio from a divider?" level="deeper">
		<p>
			Anything connected to the output is in parallel with R2, which lowers the bottom resistance and pulls V<sub>out</sub> down. The more current
			the load draws, the worse this gets. And the divider wastes current all the time. Dividers are great for signals and reference
			voltages. To supply real power, use a regulator.
		</p>
	</Drill>
	<Check qid="rs-divider" />
</Block>

<Block id="worked-example" title="Solving a whole circuit" gist="Total resistance, total current, then each part’s voltage, current and power. Finish with the sanity checks." ref="§4.2.5">
	<p>
		The full exercise is to find the voltage, current and power for every resistor. It brings together everything so far. Here is one done
		step by step:
	</p>
	<div class="fig">{@html worked}</div>
	<table class="steps">
		<tbody>
			<tr><td>1</td><td>Parallel pair</td><td class="mono">R2 ∥ R3 = (12 × 24) ÷ (12 + 24) = 288 ÷ 36 = <b>8 Ω</b></td></tr>
			<tr><td>2</td><td>Total resistance</td><td class="mono">8 Ω (R1) + 8 Ω (pair) = <b>16 Ω</b></td></tr>
			<tr><td>3</td><td>Battery current</td><td class="mono">I = 24 V ÷ 16 Ω = <b>1.5 A</b></td></tr>
			<tr><td>4</td><td>Voltage across R1</td><td class="mono">1.5 A × 8 Ω = <b>12 V</b>, which leaves 24 − 12 = <b>12 V</b> across the pair</td></tr>
			<tr><td>5</td><td>Branch currents</td><td class="mono">I2 = 12 V ÷ 12 Ω = <b>1 A</b> · I3 = 12 V ÷ 24 Ω = <b>0.5 A</b></td></tr>
			<tr><td>6</td><td>Power</td><td class="mono">P1 = 12 × 1.5 = <b>18 W</b> · P2 = 12 × 1 = <b>12 W</b> · P3 = 12 × 0.5 = <b>6 W</b></td></tr>
		</tbody>
	</table>
	<Callout kind="tip">
		<p>
			<b>Sanity checks</b> catch most mistakes. Branch currents add up to the total: 1 + 0.5 = 1.5 A ✓. Voltages add up to the battery:
			12 + 12 = 24 V ✓. Powers add up to what the battery delivers: 18 + 12 + 6 = 36 W = 24 V × 1.5 A ✓.
		</p>
	</Callout>
	<Widget id="circuit-solver" title="Solve it yourself" challenge="Solve a whole circuit on your own, without “Show me”.">
		<CircuitSolver />
	</Widget>
	<Check qid="rs-branch-current" />
</Block>

<style>
	.symbols {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.75rem;
		margin: 0.75rem 0 1rem;
	}
	.symbols figure {
		margin: 0;
		padding: 0.5rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		text-align: center;
	}
	.symbols figcaption {
		display: flex;
		flex-direction: column;
		font-size: 0.82rem;
		line-height: 1.3;
	}
	.symbols figcaption span {
		color: var(--muted);
		font-size: 0.75rem;
	}
	.examples {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
		margin: 0.75rem 0;
	}
	.examples .card {
		padding: 0.75rem 0.9rem;
	}
	.examples p {
		margin: 0 0 0.35rem;
	}
	.fig {
		display: flex;
		justify-content: center;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
		margin: 0.75rem 0;
	}
	.steps td:first-child {
		font-weight: 800;
		color: var(--accent-ink);
		width: 1.5rem;
	}
	.steps td:nth-child(2) {
		white-space: nowrap;
		font-weight: 600;
	}
	@media (max-width: 640px) {
		.examples {
			grid-template-columns: 1fr;
		}
		.symbols {
			grid-template-columns: repeat(2, 1fr);
		}
	}
</style>
