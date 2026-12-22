<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import DbBuilder from '#lib/widgets/decibels/DbBuilder.svelte';
	import GainBench from '#lib/widgets/decibels/GainBench.svelte';
	import SquareLaw from '#lib/widgets/decibels/SquareLaw.svelte';
	import DbwLadder from '#lib/widgets/decibels/DbwLadder.svelte';
	import LevelDiagram from '#lib/widgets/decibels/LevelDiagram.svelte';
	import SMeter from '#lib/widgets/decibels/SMeter.svelte';
	import { DB_TABLE, DBW_TABLE, ratioText, wattsText } from '#lib/content/data/decibels';
	import { levelSvg, scaleCompareSvg } from '#lib/content/data/decibels-figures';

	const scales = scaleCompareSvg();
	const chainFig = levelSvg(
		10,
		'Radio',
		[
			{ name: 'Amplifier', change: 16 },
			{ name: 'Cable', change: -3 }
		],
		{ label: 'Level diagram: a 10 watt radio at 10 dBW, an amplifier adds 16 dB to reach 26 dBW, then the cable loses 3 dB, leaving 23 dBW, which is 200 watts.' }
	);
	const VOLT = {
		V_out: { sym: 'V out', name: 'Voltage at the output', unit: 'volts (V)' },
		V_in: { sym: 'V in', name: 'Voltage at the input, measured across the same resistance', unit: 'volts (V)' }
	};
	const WATTS = { P: { sym: 'P', name: 'Power', unit: 'watts (W)' } };
	const ERP_SYM = {
		ERP: { sym: 'ERP', name: 'Effective radiated power: like EIRP, but with the antenna gain counted from a half-wave dipole (dBd)', unit: 'dBW' },
		dB: { sym: 'dB', name: 'Decibels: here the dipole’s own gain over the isotropic antenna', unit: 'decibels (dB)' }
	};
	const sgn = (d: number) => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '0');
	const DBW_WHY: Record<number, string> = {
		10: '1 W × 10',
		12: 'one to memorise (really 15.8 W)',
		14: '100 W ÷ 4: 20 − 6',
		17: '100 W ÷ 2: 20 − 3',
		20: '1 W × 10 × 10',
		26: '100 W × 4: 20 + 6',
		30: '1 W × 10 × 10 × 10',
		32: 'one to memorise (really 1.58 kW)'
	};
</script>

<Block id="ratios" title="How many times bigger?" gist="A decibel is not an amount of anything. It says how many times bigger or smaller one power is than another." ref="§9, §9.1">
	<p>
		Your radio sends out 100 W. A friend in another country hears you loud and clear. How much of your power actually reaches their radio? About
		<b class="mono">0.000 000 000 05 W</b>. That is roughly two million million times less. Numbers like that are a pain to write, and comparing two
		of them is worse.
	</p>
	<p>
		Radio people dodge the problem by asking a simpler question: <b>how many times bigger, or smaller?</b> That is a <b>ratio</b>, and you get it by
		dividing one power by the other. The watts cancel out, so a ratio has no unit at all.
	</p>
	<ul>
		<li>A 2 kW kettle uses <b>twice</b> the power of a 1 kW kettle: a ratio of ×2.</li>
		<li>An amplifier fed 5 W puts out 50 W: 50 ÷ 5 = <b>×10</b>. Something that makes the power bigger has a <b>gain</b>.</li>
		<li>100 W goes into a long cable and 50 W comes out: 50 ÷ 100 = <b>×½</b>. Something that makes it smaller has a <b>loss</b>.</li>
	</ul>
	<h4>Counting the zeros: the bel</h4>
	<p>
		Telephone engineers about a hundred years ago had the same trouble: a call got weaker and weaker along the line. They counted the change in
		powers of ten. ×10 was one <b>bel</b>, ×100 two bels, ×1000 three bels. The name honours Alexander Graham Bell, the inventor of the telephone.
	</p>
	<p>
		A bel turned out to be a rather big step, so everyone uses tenths of a bel instead. <i>Deci-</i> means a tenth, as in a decimetre (a tenth of a
		metre, 10 cm). One bel is ten <b>decibels</b>, and the symbol is <b><Abbr t="dB" /></b>:
	</p>
	<div class="steps">
		<span class="mono">×10 = 1 bel = <b>10 dB</b></span>
		<span class="mono">×100 = 2 bels = <b>20 dB</b></span>
		<span class="mono">×1000 = 3 bels = <b>30 dB</b></span>
	</div>
	<p>
		If nothing changes, the ratio is ×1, and that is <b>0 dB</b>. Zero decibels does not mean “no signal”: it means “no change”. Below ×1 the decibels
		go negative: ×1/10 is −10 dB and ×1/100 is −20 dB. A loss is a negative number of decibels, but the power itself never drops below zero watts.
	</p>
	<div class="fig">{@html scales}</div>
	<p class="center small muted">On a decibel scale, equal steps are equal <i>ratios</i>: every 10 dB step multiplies the power by ten.</p>
	<p>You will meet decibels all over radio: amplifier gain, cable loss, antenna gain, signal reports, filter widths, and the safety checks on your antenna.</p>
	<Callout kind="analogy">
		<p>
			The sound-level app on a phone also reads in decibels. A quiet bedroom is about 30 dB, a busy street about 70 dB, a rock concert about 110 dB.
			Every 10 dB more is ten times the sound power. Those readings count up from a fixed starting point: the faintest sound a person can hear.
			Remember that trick: later in this module we tie radio decibels to a starting point too.
		</p>
	</Callout>
	<Drill title="How many dB between your radio and your friend’s?">
		<p>
			100 W down to 0.000 000 000 05 W is a ratio of 2 000 000 000 000. That is a 2 followed by 12 zeros. Twelve zeros make 120 dB, and the extra ×2 adds
			about 3 dB more (you will see why in the next block). So your signal arrives about <b>123 dB</b> weaker than it left. Counting zeros beats
			writing them!
		</p>
	</Drill>
	<Callout kind="exam">
		<p>
			A decibel figure on its own is only a comparison. “A 30 dB amplifier” tells you how many times stronger it makes a signal, but nothing in watts
			until you know what goes in.
		</p>
	</Callout>
	<Check qid="db-zero" />
</Block>

<Block id="three-and-ten" title="Three for two, ten for ten" gist="+3 dB doubles the power and +10 dB multiplies it by ten. Adding decibels multiplies the ratios, so two facts give you the whole table." ref="§9.1, Table 9-A">
	<p>Here are the only two facts you need to memorise:</p>
	<div class="steps big">
		<span class="mono"><b>+3 dB</b> ≈ ×2 (double)</span>
		<span class="mono"><b>+10 dB</b> = ×10</span>
	</div>
	<p>Turn them round and you get the losses: <b>−3 <Abbr t="dB" /></b> is half, and <b>−10 dB</b> is a tenth.</p>
	<p>
		Now the magic trick. <b>Adding decibels multiplies the ratios.</b> Two doublings, +3 +3 = 6 dB, make ×2 × 2 = ×4. Three doublings, 9 dB, make ×8.
		Two lots of +10 dB make ×10 × 10 = ×100. Every line of the table below is built this way:
	</p>
	<table class="dbt">
		<thead><tr><th>Decibels</th><th>Built from</th><th>Power ratio</th></tr></thead>
		<tbody>
			{#each DB_TABLE as row (row.db)}
				<tr class={{ zero: row.db === 0 }}>
					<td class="mono"><b>{sgn(row.db)} dB</b></td>
					<td class="mono muted">{row.recipe}</td>
					<td class="mono"><b>{ratioText(row.ratio)}</b></td>
				</tr>
			{/each}
		</tbody>
	</table>
	<p>
		In-between values come from mixing the two. 7 dB is 10 − 3: ×10, then halve, so <b>×5</b>. 13 dB is 10 + 3: <b>×20</b>. 16 dB is 10 + 6: <b>×40</b>.
		17 dB is 20 − 3: <b>×50</b>. 26 dB is 20 + 6: <b>×400</b> (remember that one for later).
	</p>
	<Widget id="db-builder" title="Build it from 3s and 10s" challenge="Complete all five missions.">
		<DbBuilder />
	</Widget>
	<Callout kind="analogy">
		<p>
			Think of the zoom buttons on a map app: each click doubles the scale, so five clicks is ×32. You just count clicks and never multiply.
			Decibels are zoom clicks for power: a “+3 click” doubles it, a “+10 click” multiplies it by ten.
		</p>
	</Callout>
	<Callout kind="warn">
		<p>
			3 dB is not ×3, and 20 dB is not ×20: it is ×10 and then ×10 again, which makes ×100. Never add the ratios either: 13 dB is ×10 × 2 = ×20,
			not 10 + 2 = 12.
		</p>
	</Callout>
	<Callout kind="memory"><p><b>Three for two, ten for ten.</b> 3 dB doubles, 10 dB multiplies by ten. Everything else is built from those.</p></Callout>
	<Callout kind="ireland">
		<p>
			The Irish exam hands you a simple calculator that can only add, subtract, multiply and divide: no logarithms, not even square roots. So
			learn +3 dB and +10 dB really well, and build everything else from them in your head.
		</p>
	</Callout>
	<Drill title="How true is ×2?">
		<p>
			Not quite exact: 3 dB is really ×1.995, 6 dB is ×3.98 and 9 dB is ×7.94. That is so close to 2, 4 and 8 that everyone, including the exam,
			uses the round numbers. The tens are exact: 10 dB is exactly ×10.
		</p>
	</Drill>
	<Drill title="Logarithms: counting zeros properly" level="rabbit">
		<p>
			The logarithm (base 10) of a number answers “ten to the power of what gives this number?” log<sub>10</sub>(1000) = 3, because 10 × 10 × 10 =
			1000. That is “counting the zeros”, the number of bels. It works for numbers in between, too: log<sub>10</sub>(2) ≈ 0.301. Multiply by 10 to turn
			bels into decibels:
		</p>
		<Formula block tex={'\\text{dB} = 10 \\times \\log_{10}(\\text{ratio})'} />
		<p>So ×2 is 10 × 0.301 = 3.01 dB. That is where “3 dB doubles” comes from.</p>
	</Drill>
	<Check qid="db-build-derived" />
</Block>

<Block id="power-gain" title="Gains and losses in watts" gist="Divide the power out by the power in, then turn that ratio into decibels. Gains come out positive, losses negative." ref="§9.2–9.2.1">
	<p>Three kinds of box change the power of a radio signal:</p>
	<ul>
		<li>
			An <b>amplifier</b> makes a signal stronger. It doesn’t create energy from nothing: it takes it from its power supply (see
			<a href="/learn/electricity#power">input and output power</a>).
		</li>
		<li>
			A <b>cable</b> carries the signal to the antenna and, like any wire with <a href="/learn/electricity#resistance">resistance</a>, turns a little
			of it into heat on the way.
		</li>
		<li>
			An <b>attenuator</b> throws away a fixed share on purpose. It is a small network of resistors, a cousin of the
			<a href="/learn/resistors#divider">voltage divider</a>, used to protect a sensitive receiver or meter from too strong a signal.
		</li>
	</ul>
	<p>Whatever the box, the recipe is the same: divide what comes out by what goes in, then turn that ratio into decibels.</p>
	<Formula block tex={'\\text{ratio} = \\frac{P_{\\text{out}}}{P_{\\text{in}}}'} label="then use the table: ×2 = 3 dB, ×10 = 10 dB…" />
	<div class="examples">
		<div class="card flat">
			<p class="eyebrow">A gain</p>
			<p>
				A 4 W handheld drives an amplifier that delivers 100 W.<br />
				100 ÷ 4 = ×25, which is ×100 and then a quarter.<br />
				So 20 <Abbr t="dB" /> − 6 dB = <b>+14 dB</b>.
			</p>
		</div>
		<div class="card flat">
			<p class="eyebrow">A loss</p>
			<p>
				100 W goes into a long cable and 25 W comes out.<br />
				25 ÷ 100 = ×¼, two halvings.<br />
				So −3 − 3 = <b>−6 dB</b>: “a 6 dB loss”.
			</p>
		</div>
	</div>
	<p>
		It works backwards too. Feed 20 W into an amplifier with 10 dB of gain and 20 × 10 = <b>200 W</b> comes out. If an amplifier with 13 dB of gain
		(×20) delivers 400 W, it must be fed 400 ÷ 20 = <b>20 W</b>.
	</p>
	<Widget id="gain-bench" title="Amplifier test bench" challenge="Solve one bench test of each kind on your own (four in all).">
		<GainBench />
	</Widget>
	<Callout kind="tip">
		<p>
			Sanity check: did the power go up? Then the decibels must be positive. Down? Negative. If the sign comes out wrong, you divided upside down.
		</p>
	</Callout>
	<Callout kind="warn">
		<p>
			Data sheets write “loss: 6 dB” without a minus sign. As a gain, that is −6 dB. And −6 dB never means “6 W less” or negative watts: it means a
			quarter is left.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>Questions often run backwards: “this amplifier has 10 dB of gain and gives 100 W: what goes in?” The input is smaller, so divide: 10 W.</p>
	</Callout>
	<Drill title="The formula behind the table" level="rabbit">
		<Formula block tex={'\\text{dB} = 10 \\log_{10} \\frac{P_{\\text{out}}}{P_{\\text{in}}}'} />
		<p>
			For the handheld above: 10 × log<sub>10</sub>(25) = 10 × 1.398 = 13.98 dB, which rounds to the 14 dB we built from the table. You don’t need
			this in the exam.
		</p>
	</Drill>
	<Check qid="db-pout-pin" />
</Block>

<Block id="voltage-ratios" title="Voltage and current: double the decibels" gist="Power goes with voltage squared, so a voltage or current ratio is worth twice as many decibels as the same power ratio." ref="§9.2.2">
	<p>
		Sometimes you measure volts, not watts. Remember from the <a href="/learn/electricity#power">electricity module</a> how power depends on
		voltage:
	</p>
	<Formula block tex={'P = \\frac{V^2}{R} \\qquad\\qquad P = I^2 R'} />
	<p>
		The voltage is <b>squared</b>. Double the voltage across a resistor and you push twice the current through it as well, so the power goes up
		2 × 2 = <b>four times</b>. That is +6 <Abbr t="dB" />, not +3 dB.
	</p>
	<Callout kind="analogy">
		<p>
			A 30 cm pizza has four times as much pizza as a 15 cm one: double the width, four times the area. Voltage is the width of the pizza; power is
			how much pizza you get.
		</p>
	</Callout>
	<p>So for a voltage (or current) ratio, look it up as if it were a power ratio, then <b>double the decibels</b>:</p>
	<ul>
		<li>Voltage ×2 → 3 dB, doubled: <b>6 dB</b> (power ×4).</li>
		<li>Voltage ×10 → 10 dB, doubled: <b>20 dB</b> (power ×100).</li>
		<li>Voltage ×1000 → 30 dB, doubled: <b>60 dB</b> (power ×1 000 000, a million).</li>
		<li>Voltage halved → −3 dB, doubled: <b>−6 dB</b> (power ×¼).</li>
	</ul>
	<p>Current works exactly the same way, because P = I²R has a square too.</p>
	<Widget id="square-law" title="Volts, watts and decibels" challenge="Complete all four missions, in order from the top.">
		<SquareLaw />
	</Widget>
	<p>
		Notice the half-power point in the widget: half the power (−3 dB) needs the voltage at 0.707 of its value, because 0.707 × 0.707 = 0.5. It is
		the same 0.707 that turns a peak voltage into its <Abbr t="rms" /> value (from <a href="/learn/ac-signals#rms">the <AbbrText text="AC" interactive={false} /> signals module</a>), and the
		same half-power point you met when measuring a filter’s bandwidth in <a href="/learn/resonance#q-factor">Bandwidth, Q and the quartz crystal</a>.
	</p>
	<Callout kind="warn">
		<p>
			The doubling rule only works when both voltages are measured across the <b>same resistance</b> (say 50 Ω in and 50 Ω out). If the resistances
			differ, work out both powers in watts first.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>Voltage ×10 is 20 dB, not 10 dB. Before you reach for the table, ask: is this a power ratio, or a voltage (or current) ratio?</p>
	</Callout>
	<Drill title="Why exactly twice?" level="rabbit">
		<Formula block tex={'\\text{dB} = 20 \\log_{10} \\frac{V_{\\text{out}}}{V_{\\text{in}}}'} symbols={VOLT} />
		<p>
			Squaring a number doubles its logarithm: log(V²) = 2 × log(V). So 10 log of the power ratio becomes 20 log of the voltage ratio. For ×10 in
			voltage: 20 × 1 = 20 dB.
		</p>
	</Drill>
	<Check qid="db-voltage-double" />
</Block>

<Block id="dbw" title="dBW: decibels with an anchor" gist="Tie the decibel to 1 W and it becomes a real power: 0 dBW is 1 W, 20 dBW is 100 W. dBm does the same from 1 mW." ref="§9.3">
	<p>
		Suppose a rule said “your power limit is 20 <Abbr t="dB" />”. 20 dB more than <i>what</i>? A decibel on its own can’t be a limit, because it is only a
		comparison. Give it a fixed starting point, though, and it becomes a real power.
	</p>
	<Callout kind="analogy">
		<p>
			“I climbed 300 m” is relative: 300 m above wherever you started. “I’m 300 m above sea level” is absolute, because everyone agrees where sea
			level is. Plain dB is the climb. <b><Abbr t="dBW" /></b> is the height above sea level, and its sea level is <b>1 W</b>.
		</p>
	</Callout>
	<p>
		<b>dBW means decibels above 1 W.</b> Stand on the anchor and you haven’t climbed at all, so 1 W is <b>0 dBW</b>. Climb one ×10 step and you reach
		10 W; two of them, ×100, and you are at 100 W, which is <b>20 dBW</b>. Three steps, ×1000, take you to 1 kW: 30 dBW. You can go below the anchor
		as well: half a watt is −3 dBW, a tenth of a watt is −10 dBW. Those are still real, positive powers, just smaller than 1 W.
	</p>
	<p>
		You have seen dBW before, in the power limits of the <a href="/learn/bandplans#power-limits">Bandplans module</a>: “400 W (26 dBW)”. Now you
		can see where those numbers come from. Eight values turn up again and again, so learn them. Most come from 100 W = 20 dBW:
	</p>
	<table class="dbt">
		<thead><tr><th>dBW</th><th>Power</th><th>Why</th></tr></thead>
		<tbody>
			{#each DBW_TABLE as [d, w] (d)}
				<tr>
					<td class="mono"><b>{d} dBW</b></td>
					<td class="mono"><b>{wattsText(w)}</b></td>
					<td class="small">{DBW_WHY[d]}</td>
				</tr>
			{/each}
		</tbody>
	</table>
	<h4>dBm: decibels above a milliwatt</h4>
	<p>
		The same trick works from any starting point. <b><Abbr t="dBm" /></b> counts decibels above <b>1 mW</b>, a thousandth of a watt. A 1 mW test
		signal is 0 dBm, and a 100 mW one is ×100 bigger: 20 dBm. A whole watt is a thousand milliwatts, ×1000, so it sits 30 dB up the dBm scale.
		That gives a simple rule:
	</p>
	<Formula block tex={'\\text{dBm} = \\text{dBW} + 30'} />
	<p>
		Tiny powers are handier in dBm. Weak-signal modes such as <Abbr t="WSPR" /> (a beacon mode that tests which paths are open, using just a few
		watts or less) give their power in dBm.
	</p>
	<Widget id="dbw-ladder" title="The dBW ladder" challenge="Hang all nine power cards on the right rung.">
		<DbwLadder />
	</Widget>
	<Callout kind="ireland">
		<p>
			Irish licence conditions give every power limit in both watts and dBW. For example: 400 W (26 dBW) on most bands, including 2 m; 100 W
			(20 dBW) on 6 m; 50 W (17 dBW) on 4 m; and 10 W (10 dBW) on 160 m above 1.850 MHz. From a vehicle (/M) the limit is 50 W (17 dBW), or 25 W
			(14 dBW) on 4 m; at sea (/MM) it is 10 W (10 dBW). Your logbook records your power in dBW or W.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>17 dBW is not 17 W: it is 50 W. Learn the eight table values. And dBW and dBm differ by 30 dB, which is ×1000.</p>
	</Callout>
	<Drill title="Why WSPR powers end in 0, 3 or 7">
		<p>
			<Abbr t="WSPR" /> only accepts powers ending in 0, 3 or 7 dBm: 20, 23, 27, 30, 33, 37… Those endings are ×1, ×2 and ×5 (0 dB, +3 dB, and 10 − 3 dB). So
			37 dBm is 30 dBm (1 W) × 5 = <b>5 W</b>, and 23 dBm is 200 mW.
		</p>
	</Drill>
	<Drill title="Any value, exactly" level="rabbit">
		<Formula block tex={'P = 10^{\\,\\text{dBW}/10}'} symbols={WATTS} />
		<p>
			With a scientific calculator: 12 dBW is 10<sup>1.2</sup> = 15.8 W, which the regulations round to 15 W. The other way, dBW = 10 log<sub>10</sub>
			(watts). Not needed in the exam: the table is enough.
		</p>
	</Drill>
	<Check qid="db-dbw-table" />
</Block>

<Block id="chain" title="Adding up a station" gist="Turn the transmitter power into dBW, add every gain, subtract every loss, then turn the answer back into watts." ref="§9.4">
	<p>
		A real station is a chain: radio → amplifier → filter or switch box → cable → antenna. Each part multiplies the power by something. You could
		multiply all those ratios together, but with decibels you just <b>add them up</b>:
	</p>
	<Formula block tex={'P_{\\text{end}} = P_{\\text{start}} + \\text{gains} - \\text{losses}'} label="powers in dBW, gains and losses in dB" />
	<p>For example: a 10 W radio drives an amplifier with 16 <Abbr t="dB" /> of gain, then the signal goes through a cable that loses 3 dB.</p>
	<ol>
		<li>10 W is <b>10 <Abbr t="dBW" /></b>.</li>
		<li>After the amplifier: 10 + 16 = <b>26 dBW</b>, which is 400 W.</li>
		<li>After the cable: 26 − 3 = <b>23 dBW</b> = 20 dBW + 3 dB = 100 W × 2 = <b>200 W</b>.</li>
	</ol>
	<p class="small">Check with ratios: 16 dB is ×40 and −3 dB is ×½, so ×20 in all, and 10 W × 20 = 200 W. Same answer.</p>
	<p>
		A <b>level diagram</b> draws this: the power after each part, in dBW. Gains climb (solid blue), losses drop (dashed orange).
	</p>
	<div class="fig">{@html chainFig}</div>
	<Widget id="level-diagram" title="Level diagram: build a chain" challenge="Complete all four missions.">
		<LevelDiagram />
	</Widget>
	<Callout kind="warn">
		<p>
			Never mix the two worlds: “10 W + 16 dB” is not 26 W. Either turn the watts into dBW first and add decibels, or stay in watts and multiply by
			ratios.
		</p>
	</Callout>
	<Callout kind="tip">
		<p>
			A cable that loses 3 dB turns half your power into heat. Swapping it for a better cable can be worth as much as doubling the transmitter, for
			far less money.
		</p>
	</Callout>
	<Drill title="Cable loss per 100 m">
		<p>
			Cables are rated in <b>dB per 100 m</b>, and the loss grows with frequency, which is why good cable matters so much on <Abbr t="VHF" /> and <Abbr t="UHF" />. The loss
			grows in step with the length: a cable rated at 6 dB per 100 m loses 3 dB in 50 m, and 1.5 dB in 25 m.
			<a href="/learn/feedlines#loss">Line loss</a>, in Transmission Lines &amp; <AbbrText text="SWR" interactive={false} />, goes further.
		</p>
	</Drill>
	<Check qid="db-chain-watts" />
</Block>

<Block id="effective-power" title="Effective power: EIRP and ERP" gist="Count the antenna’s gain as one more stage and you get the EIRP. Count it from a dipole instead (dBd) and you get the ERP." ref="§9.4, §15.20">
	<p>
		Antennas have a gain too, but it is a different kind of gain. An antenna can’t make power. What it can do is choose <i>where</i> the power
		goes.
	</p>
	<Callout kind="analogy">
		<p>
			A bare bulb lights a whole room evenly. Put the same bulb in a torch, with a curved mirror behind it, and the beam is far brighter in one
			direction and darker everywhere else. Same watts, squeezed into a beam.
		</p>
	</Callout>
	<p>
		To measure antenna gain we compare it with an imaginary <b>isotropic</b> antenna, which radiates exactly equally in every direction, like a bare
		bulb floating in space. Gain over the isotropic antenna is written <b><Abbr t="dBi" /></b>. When you add up a chain, treat dBi just like <Abbr t="dB" />.
	</p>
	<p>
		Add the antenna as the last stage of the chain and you get the <b>effective isotropic radiated power</b>, <Abbr t="EIRP" />: the power an
		isotropic antenna would need to give your signal’s strength in your antenna’s best direction. You met <Abbr t="EIRP" /> as the odd one out among the
		<a href="/learn/bandplans#power-limits">power limits</a>; here is how to work it out.
	</p>
	<Formula block tex={'\\text{EIRP} = P_{\\text{TX}} - L_{\\text{cable}} + G_{\\text{ant}}'} label="EIRP and transmitter power in dBW, cable loss in dB, antenna gain in dBi" />
	<div class="card flat example">
		<p class="eyebrow">Example</p>
		<p>
			A 25 W transmitter (14 <Abbr t="dBW" />), a cable that loses 2 dB, and a beam antenna with 8 dBi of gain:<br />
			14 − 2 + 8 = <b>20 dBW = 100 W <Abbr t="EIRP" /></b>. To the stations in front of the beam, your 25 W looks like 100 W.
		</p>
	</div>
	<p>
		The widget below lets you pick one of three antennas. A <b>vertical</b> is a single upright metal rod: it sends out the same amount in every
		compass direction, but squeezes the signal down towards the horizon a little, so it has a small gain. A <b>Yagi</b> is a beam antenna: a row of
		metal rods along a pole that work together like the torch’s mirror and push the signal one way. The more rods, the narrower the beam and the
		bigger the gain.
	</p>
	<Widget id="eirp-diagram" title="Add the antenna" challenge="Complete all three missions.">
		<LevelDiagram eirp />
	</Widget>
	<p class="small">
		<Abbr t="EIRP" /> matters for safety too: how strong the radio waves are in front of your antenna depends on it. The
		<a href="/learn/safety#exposure-control">Safety module</a> shows how power, antenna gain and distance decide whether people are safe.
	</p>
	<h4>A second yardstick: dBd and <Abbr t="ERP" /></h4>
	<p>
		The isotropic antenna only exists on paper, so some makers compare their antennas with a real one instead: the <b>half-wave dipole</b>. It is the
		simplest wire antenna there is: a wire half a <a href="/learn/ac-signals#wavelength">wavelength</a> long, cut in the middle, with the cable
		connected to the two inner ends. Even a dipole squeezes its signal a little: sideways from the wire it is <b>2.15 dB</b> stronger than the
		isotropic antenna.
	</p>
	<p>
		Gain over a dipole is written <b><Abbr t="dBd" /></b>. Because the dipole already has 2.15 dB, the same antenna always has a bigger number in
		dBi: <b>dBi = dBd + 2.15</b>. Add up a chain with the gain in dBd and you get the <span style="white-space: nowrap"><b><Abbr t="ERP" /></b>,</span> the effective radiated power. For the
		same station the <Abbr t="ERP" /> is always 2.15 dB less than the <Abbr t="EIRP" />.
	</p>
	<Formula block tex={'\\text{ERP} = \\text{EIRP} - 2.15 \\text{ dB}'} label="ERP and EIRP in dBW" symbols={ERP_SYM} />
	<Callout kind="warn">
		<p>Before you add an antenna gain, look at its unit. dBi belongs in an <Abbr t="EIRP" /> sum, dBd in an <Abbr t="ERP" /> sum. Mixing them up is a 2.15 dB mistake.</p>
	</Callout>
	<Callout kind="ireland">
		<p>
			In Ireland, a power limit is normally about what comes out of your transmitter (or your amplifier, if you add one): the cable and the
			antenna don’t change the number. 60 m is the exception. On its main range, 5.3515–5.3665 MHz, the limit is <b>15 W <Abbr t="EIRP" /> (12 dBW)</b>, so there
			your cable and antenna count too (see <a href="/learn/bandplans#power-limits">Power limits</a>).
		</p>
	</Callout>
	<Callout kind="exam">
		<p>Gain doesn’t create power, and <Abbr t="EIRP" /> isn’t the transmitter’s output. Subtract the losses, add the antenna gain.</p>
	</Callout>
	<Check qid="db-eirp-calc" />
</Block>

<Block id="in-the-wild" title="Decibels on the air" gist="S-meters, signal reports, noise and filters all speak decibels. One S-unit is 6 dB, so four times the power buys one S-unit." ref="§9, §13.3.11, §29.5">
	<p>
		Most receivers have an <b>S-meter</b>, a signal-strength meter marked from S1 to S9. Each step, one <b>S-unit</b>, is <b>6 <Abbr t="dB" /></b>: four times the
		power. Above S9 the scale changes to decibels over S9: S9 + 10 dB, S9 + 20 dB and so on.
	</p>
	<p>
		That is what on-air signal reports use. In a voice report such as “59” (the R and S of the <Abbr t="RST" /> code), the 5 says how readable you
		are and the 9 is the S-meter reading (you met <Abbr t="RST" /> in <a href="/learn/qcodes#abbreviations">Operating abbreviations</a>; it is covered in full in
		<a href="/learn/operating#rst">Signal reports: RST</a>). “59 plus 20” means 20 dB over S9: a hundred times
		the power of a signal that just reaches S9.
	</p>
	<Widget id="s-meter" title="Is the amplifier worth it?" challenge="Complete all four missions.">
		<SMeter />
	</Widget>
	<h4>Signal and noise</h4>
	<p>
		Every receiver hears some hiss: <b>noise</b>. The <b>signal-to-noise ratio</b> (<Abbr t="SNR" />) says how much stronger the signal is than the
		noise, in dB. 0 dB means they are equally strong: hard work to copy. 10 dB means the signal is ten times stronger, and receivers quote their
		sensitivity for exactly that. Remember the “6 dB per bit” of an <Abbr t="SDR" />’s converter, from the
		<a href="/learn/dsp-sdr#quantisation">Digital Signals &amp; SDR module</a>? Each extra bit halves the rounding step, so the biggest signal the
		converter can take becomes twice as many steps tall. That is a voltage ratio of ×2, and you now know that doubling a voltage is 6 dB.
	</p>
	<h4>How wide is a filter?</h4>
	<p>
		You met this one in <a href="/learn/resonance#q-factor">Bandwidth, Q and the quartz crystal</a>: a filter’s bandwidth is measured between its
		<b>half-power points</b>. Now you can read the other name it goes by. Half the power is −3 dB, so those are the <b>−3 dB points</b>, and the
		width between them is the <b>−3 dB bandwidth</b>.
	</p>
	<Callout kind="tip">
		<p>
			Is a big amplifier worth it? 100 W to 400 W is just one S-unit. A beam antenna or a better cable can buy the same, and the antenna helps you
			hear better too.
		</p>
	</Callout>
	<Callout kind="exam"><p>One S-unit = 6 dB = ×4 power. The −3 dB points of a filter are its half-power points.</p></Callout>
	<Check qid="db-amp-worth" />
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
	.steps {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1.25rem;
		justify-content: center;
		padding: 0.6rem 0.9rem;
		margin: 0.75rem 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.steps.big {
		font-size: 1.15rem;
	}
	.dbt {
		width: auto;
		min-width: min(100%, 26rem);
		margin: 0.75rem auto;
		border-collapse: collapse;
		font-size: 0.92rem;
	}
	.dbt th,
	.dbt td {
		padding: 0.25rem 0.8rem;
		border-bottom: 1px solid var(--line);
		text-align: left;
	}
	.dbt th {
		text-transform: none;
		letter-spacing: normal;
	}
	.dbt tr.zero td {
		background: var(--surface-2);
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
	@media (max-width: 640px) {
		.examples {
			grid-template-columns: 1fr;
		}
		.dbt th,
		.dbt td {
			padding: 0.25rem 0.45rem;
		}
	}
</style>
