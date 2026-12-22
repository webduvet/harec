<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import FieldCancel from '#lib/widgets/feedlines/FieldCancel.svelte';
	import CableDesigner from '#lib/widgets/feedlines/CableDesigner.svelte';
	import CableCutter from '#lib/widgets/feedlines/CableCutter.svelte';
	import StandingWaveLab from '#lib/widgets/feedlines/StandingWaveLab.svelte';
	import FeederLab from '#lib/widgets/feedlines/FeederLab.svelte';
	import TunerGame from '#lib/widgets/feedlines/TunerGame.svelte';
	import ShackDoctor from '#lib/widgets/feedlines/ShackDoctor.svelte';
	import {
		coaxCutawaySvg,
		familiesSvg,
		lossBarsSvg,
		matchingNetworksSvg,
		threeConductorsSvg,
		twinStylesSvg
	} from '#lib/waves/feedlines-figs';

	const families = familiesSvg();
	const lossBars = lossBarsSvg();
	const twinStyles = twinStylesSvg();
	const cutaway = coaxCutawaySvg();
	const threeConductors = threeConductorsSvg();
	const networks = matchingNetworksSvg();

	const LOSS_WORDS = {
		loss: { sym: 'loss', name: 'Total loss of your piece of feeder', unit: 'decibels (dB)' },
		'dB per 100 m': { sym: 'dB per 100 m', name: 'The cable’s loss figure from its data sheet, at the frequency you use', unit: 'decibels per 100 metres (dB/100 m)' },
		length: { sym: 'length', name: 'How long your piece of feeder is', unit: 'metres (m)' }
	};
	const CUT = {
		f: { sym: 'f', name: 'Frequency, in megahertz', unit: 'MHz' },
		fraction: { sym: 'fraction', name: 'How much of a wavelength you want: ½ for a half-wave, ¼ for a quarter-wave', unit: 'a plain number' }
	};
	const VMAX = {
		V_max: { sym: 'V max', name: 'Highest voltage anywhere along the line', unit: 'volts (V)' },
		V_min: { sym: 'V min', name: 'Lowest voltage anywhere along the line', unit: 'volts (V)' }
	};
	const TURNS = {
		'impedance ratio': { sym: 'impedance ratio', name: 'How many times the impedance on one side is bigger than on the other', unit: 'a ratio, such as 4:1' },
		'turns ratio': { sym: 'turns ratio', name: 'How many times more turns of wire one winding has than the other', unit: 'a ratio, such as 2:1' }
	};
</script>

<Block id="feeders" title="The feeder’s job" gist="A feeder carries RF between the radio and the antenna without radiating on the way. Two equal and opposite currents cancel each other’s fields." ref="§14, 14.4">
	<p>
		Your radio sits on a desk indoors. The antenna is up a mast at the end of the garden, maybe 20 m away. Something has to carry the
		transmitter’s power out there, and bring the faint received signals back in. That something is the <b>feeder</b>. You will also hear it
		called a <b>feedline</b>, a <b>feeder line</b> or a <b>transmission line</b>, and most people just say “the cable”. They all mean the same
		thing.
	</p>
	<Callout kind="analogy">
		<p>
			Think of a garden hose feeding a sprinkler. You want every drop to come out of the sprinkler, not to spray out of little holes along the
			hose. The antenna is the sprinkler. A feeder that radiates is a leaky hose.
		</p>
	</Callout>
	<p>
		Why not just use one wire? Because, as you saw in <a href="/learn/radio-waves#launch">Radio waves</a>, an <Abbr t="RF" /> current flowing
		in a wire launches a radio wave: that is exactly what an antenna is. A single wire from the shack to the mast would radiate along its whole
		length. That is bad news in three ways:
	</p>
	<ul>
		<li>power is wasted, sent off in directions that are no use to anyone;</li>
		<li>less is left for the antenna to radiate where you want it;</li>
		<li><Abbr t="RF" /> ends up inside the shack and in nearby electronics, where it causes interference.</li>
	</ul>
	<p>
		The trick is to send the current out along one conductor and bring it back along another, right beside it. At every instant the two
		currents are the same size but flow in <b>opposite</b> directions. Each one makes a field, but the two fields are in antiphase (remember
		<a href="/learn/ac-signals#phase">phase</a>: two equal waves 180° apart add up to nothing). From any distance they cancel, and the feeder
		stays quiet.
	</p>
	<Callout kind="analogy">
		<p>A tug-of-war between two equally strong teams: both pull as hard as they can, and the rope doesn’t move an inch.</p>
	</Callout>
	<p>These two ways for current to flow have names you will meet again and again:</p>
	<ul>
		<li><b>Differential</b> current: equal and opposite in the two conductors. This is the wanted signal.</li>
		<li>
			<b>Common-mode</b> current: flowing the <b>same</b> way in both conductors (or on the outside of the feeder). Nothing cancels it, so it
			radiates. It is the troublemaker of this module.
		</li>
	</ul>
	<Widget id="field-cancel" title="Make the feeder quiet" challenge="Complete all three missions.">
		<FieldCancel />
	</Widget>
	<p>Engineers have found three good ways to build a feeder that keeps its power to itself:</p>
	<div class="fig">{@html families}</div>
	<ul>
		<li><b>Twin line</b>: two wires held a fixed distance apart. Ladder line and window line are kinds of twin line.</li>
		<li>
			<b>Coax</b>: a centre conductor inside a tube-shaped shield. The insulating material that keeps them apart is called the
			<span class="key">dielectric</span>, the same word as for the insulator inside a
			<a href="/learn/resonance#capacitor">capacitor</a>. You will meet it a lot.
		</li>
		<li><b>Waveguide</b>: a hollow metal pipe, used for microwaves.</li>
	</ul>
	<p>
		Every kind of line is described by three numbers, which the next three topics explain: its <b>characteristic impedance</b>, its
		<b>loss</b> and its <b>velocity factor</b>. Then there are practical points: how easy it is to handle and bend, and how long it lasts
		outdoors.
	</p>
	<Callout kind="exam">
		<p>Feeder, feedline, feeder line and transmission line all mean the same thing. Don’t let a change of name throw you.</p>
	</Callout>
	<Callout kind="ireland">
		<p>In the Irish exam, transmission lines and antennas together make up section A6: four questions on the technical paper.</p>
	</Callout>
	<Check qid="fl-why-not-one-wire" />
	<Check qid="fl-cancel-principle" label="One more" />
</Block>

<Block id="impedance" title="Characteristic impedance" gist="Every line has a characteristic impedance Z₀, set by the sizes of its conductors, their spacing and the insulation. Its length makes no difference." ref="§14.1">
	<p>
		Quick reminder from <a href="/learn/resonance#resonance">Resonance</a>: <b>impedance</b> is how strongly something opposes an alternating current,
		measured in ohms. A resistor has resistance; coils and capacitors have reactance; impedance covers both.
	</p>
	<Callout kind="analogy">
		<p>
			Tie one end of a very long rope to a post far away and flick the other end. A ripple runs off along it. How hard the rope tugs back on
			your hand depends on the rope itself (heavy or light, tight or slack), but <b>not</b> on how long it is: the ripple hasn’t reached the
			far end yet, so the rope can’t “know” its length.
		</p>
	</Callout>
	<p>
		A feeder behaves the same way. A signal entering it meets the line’s own ratio of voltage to current, whatever is at the far end and
		however far away that is. That ratio is the line’s <b>characteristic impedance</b>, written <Formula tex={'Z_0'} /> and said “zed
		nought”. It is the impedance an endlessly long piece of that line would have.
	</p>
	<p>
		For an ideal line, Z₀ is <b>purely resistive</b>: no reactance at all. But it is not a resistor that gets hot. The energy isn’t burnt up,
		it is passed along the line to whatever is at the end.
	</p>
	<p><b>What sets Z₀:</b> only how the line is built.</p>
	<ul>
		<li>the thickness of the conductors and how far apart they are;</li>
		<li>for coax, how much bigger the shield is than the centre conductor;</li>
		<li>the dielectric between them (air, plastic, or even rain water).</li>
	</ul>
	<p>
		The rules of thumb: conductors <b>further apart</b> give a <b>higher</b> Z₀. <b>Fatter</b> conductors give a <b>lower</b> Z₀. More
		plastic (or water) between them gives a <b>lower</b> Z₀.
	</p>
	<p><b>What does not set Z₀:</b> the length of the line, the power you put in, or the antenna on the far end.</p>
	<table class="feel">
		<thead><tr><th>Z₀</th><th>Where you meet it</th></tr></thead>
		<tbody>
			<tr>
				<td class="mono">50 Ω</td>
				<td>Almost all amateur coax, such as RG-58 and RG-213. Every amateur transceiver’s antenna socket expects 50 Ω.</td>
			</tr>
			<tr><td class="mono">75 Ω</td><td>Coax for television aerials and satellite dishes.</td></tr>
			<tr><td class="mono">300, 450, 600 Ω</td><td>Twin lines (there is also a 75 Ω twin feeder).</td></tr>
		</tbody>
	</table>
	<Widget id="cable-designer" title="Design a cable" challenge="Complete all four missions.">
		<CableDesigner />
	</Widget>
	<Drill title="Why doesn’t a longer cable have more ohms?">
		<p>
			A longer cable really does have more copper, and that copper has resistance. But that resistance shows up as <b>loss</b> (the next topic):
			some power turned into heat on the way. Z₀ is a different property. It describes how voltage and current share the work in a wave
			travelling along the line, and that is set by the cross-section alone.
		</p>
	</Drill>
	<Drill title="Can I measure Z₀ with a multimeter?">
		<p>
			No. Put an ohmmeter across the two conductors of an unconnected coax and it reads an open circuit: no <Abbr t="DC" /> can flow through the dielectric.
			Short the far end and it reads almost zero. Z₀ is about how a radio-frequency wave travels, and it takes <Abbr t="RF" /> test gear (or the maker’s data
			sheet) to find it.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>Z₀ depends on the conductor sizes, their spacing and the dielectric. It never depends on the length.</p>
	</Callout>
	<Check qid="fl-z0-length" />
</Block>

<Block id="loss" title="Line loss" gist="Real feeders turn some of your power into heat. Loss is quoted in dB per 100 m, and it grows with the length and with the frequency." ref="§14.2">
	<p>
		An ideal feeder would deliver 100 % of the power to the antenna, however long it was. Real feeders warm up a little, and every bit of that
		warmth is power that never reaches the antenna. There are two “heaters” inside every feeder:
	</p>
	<ul>
		<li>
			<b>The conductors’ resistance</b> (also called ohmic loss). The current flowing through the copper makes heat, just as in any resistor
			(see <a href="/learn/electricity#resistance">Resistance</a>). More current means more heat, and thin conductors have more resistance than
			fat ones.
		</li>
		<li>
			<b>The dielectric</b> warms up too, a little like food in a microwave oven. This grows with the voltage and the frequency, and it only
			really matters at <Abbr t="UHF" /> and above.
		</li>
	</ul>
	<p>Both kinds of loss grow with the <b>length</b> of the feeder and with the <b>frequency</b>.</p>
	<Callout kind="analogy">
		<p>
			A feeder is a toll road for your power. Every 100 m of road charges a toll. The longer the trip, the bigger the bill, and the toll is
			higher on the high-frequency road.
		</p>
	</Callout>
	<p>
		Loss compares the power that comes out with the power that went in, so it is given in decibels (see
		<a href="/learn/decibels#three-and-ten">Decibels</a>). Cable makers quote it per 100 m (sometimes per metre) at a stated frequency. To find
		the loss of your piece, scale it to the length:
	</p>
	<Formula block tex={'\\text{loss} = \\text{dB per 100 m} \\times \\frac{\\text{length}}{100}'} symbols={LOSS_WORDS} label="loss in dB, length in metres" />
	<div class="card flat example">
		<p class="eyebrow">Example</p>
		<p>
			25 m of a cable that loses 8 <Abbr t="dB" /> per 100 m: 8 × 25 ÷ 100 = <b>2 dB</b>. A 2 dB loss lets about 63 % through, so 100 W in gives about 63 W
			out.
		</p>
	</div>
	<Callout kind="memory">
		<p>
			3 dB of loss: half gets through. 6 dB: a quarter. 10 dB: a tenth. 20 dB: a hundredth. Losses in a row simply add up in dB.
		</p>
	</Callout>
	<p>Some typical figures, in dB per 100 m:</p>
	<table class="feel">
		<thead><tr><th>Feeder</th><th>at 14 <span class="nocase">MHz</span></th><th>at 28 <span class="nocase">MHz</span></th></tr></thead>
		<tbody>
			<tr><td>RG-58 coax (thin, about 5 mm)</td><td class="mono">4.5</td><td class="mono">7</td></tr>
			<tr><td>RG-213 coax (thicker, about 10 mm)</td><td class="mono">2.4</td><td class="mono">3.5</td></tr>
			<tr><td>Open-wire or window line, dry</td><td class="mono">under 0.5</td><td class="mono">0.3 to 0.5</td></tr>
		</tbody>
	</table>
	<p>Here is what that means for 100 W sent through 40 m of each feeder on 28 MHz:</p>
	<div class="fig">{@html lossBars}</div>
	<p>
		On <Abbr t="VHF" /> and <Abbr t="UHF" /> the same cables lose a lot more, which is why stations on the 2 m and 70 cm bands use good, thick, low-loss coax.
	</p>
	<p>
		Every cable also has a <b>maximum power</b> (or maximum voltage) rating. Push past it and the dielectric can soften, melt or spark over,
		short-circuiting the line and possibly damaging the transmitter or amplifier.
	</p>
	<p class="small muted">
		There are two more ways a feeder can waste power: radiating (you met that in “The feeder’s job”) and standing waves (coming up in
		“Mismatch, reflections and standing waves”).
	</p>
	<Callout kind="exam">
		<p>Loss rises with frequency: the same cable is much worse on 2 m than on 80 m. And it rises in proportion to the length.</p>
	</Callout>
	<Callout kind="tip">
		<p>A long run on <Abbr t="HF" />? Use thick coax such as RG-213, or ladder line. Keep thin RG-58 for short leads.</p>
	</Callout>
	<Drill title="Why does thicker coax lose less?">
		<p>
			A fatter centre conductor and a bigger shield simply have more copper for the current to flow through, so less resistance and less heat.
			(At radio frequencies the current crowds onto the surface of the copper, which makes size matter even more: more on that in the Coax
			topic.) The price is a heavier, stiffer, more expensive cable.
		</p>
	</Drill>
	<Check qid="fl-loss-power" />
	<Check qid="fl-loss-frequency" label="One more" />
</Block>

<Block id="velocity" title="Velocity factor and electrical length" gist="Waves travel more slowly inside a cable. The velocity factor K says how much slower, so a half-wave of cable is shorter than a half-wave in free space." ref="§14.3, 14.3.1">
	<p>
		In free space a radio wave travels at the speed of light, about 300 000 km every second, and its wavelength is λ = 300 ÷ f, with f in
		MHz (see <a href="/learn/ac-signals#wavelength">Wavelength</a>). Inside a feeder it is slower, because it has to travel through the
		dielectric.
	</p>
	<Callout kind="analogy">
		<p>
			Walking along a beach: on the hard promenade you stride along at full speed; in soft sand every step takes longer. The more solid plastic
			there is between the conductors, the softer the sand.
		</p>
	</Callout>
	<p>
		The <b>velocity factor</b>, K, says what fraction of the speed of light the wave keeps inside the line. It is always a number between 0 and
		1:
	</p>
	<Formula block tex={'v_{\\text{line}} = K \\times c'} />
	<table class="feel">
		<thead><tr><th>Feeder</th><th>Velocity factor K</th></tr></thead>
		<tbody>
			<tr><td>Open-wire, ladder and window line (mostly air)</td><td class="mono">about 0.85 to 0.95</td></tr>
			<tr><td>Coax with foam dielectric</td><td class="mono">about 0.8</td></tr>
			<tr><td>Flexible coax with solid polyethylene, such as RG-58 and RG-213</td><td class="mono">about 0.66</td></tr>
		</tbody>
	</table>
	<p class="small muted">Some rigid low-loss coax has very little plastic inside, and its velocity factor is higher still.</p>
	<p>
		Sometimes you need a piece of feeder that is exactly half a wavelength long, or a quarter, <b>electrically</b>: it must hold that fraction
		of the <i>slowed-down</i> wave. A slower wave has shorter waves, so the piece of cable is <b>shorter</b> than the same fraction in free
		space. Multiply by K:
	</p>
	<Formula block tex={'\\ell_{\\text{cable}} = K \\times \\frac{300}{f} \\times \\text{fraction}'} symbols={CUT} label="f in MHz, length in metres" />
	<div class="examples">
		<div class="card flat">
			<p class="eyebrow">Half-wave, 50 <span class="nocase">MHz</span>, solid-polyethylene coax</p>
			<p class="mono">λ = 300 ÷ 50 = 6 m<br />½ λ = 3 m<br />3 × 0.66 = <b>1.98 m</b></p>
		</div>
		<div class="card flat">
			<p class="eyebrow">Quarter-wave, 7.1 <span class="nocase">MHz</span>, ladder line (K = 0.9)</p>
			<p class="mono">λ = 300 ÷ 7.1 = 42.3 m<br />¼ λ = 10.6 m<br />10.6 × 0.9 = <b>9.5 m</b></p>
		</div>
	</div>
	<Callout kind="warn">
		<p>Multiply by K, never divide. The piece of cable always comes out shorter than the free-space length, never longer.</p>
	</Callout>
	<p>
		Why would you want such pieces? Exact lengths of line can change one impedance into another, make simple filters (called <b>stubs</b>), and
		feed several antennas in step.
	</p>
	<Widget id="cable-cutter" title="Cut it to length" challenge="Make three cuts on target, on your own.">
		<CableCutter />
	</Widget>
	<Drill title="Electrons crawl, the wave races" level="rabbit">
		<p>
			With a steady <Abbr t="DC" />, the electrons in an ordinary copper wire carrying about an amp drift along at only around a millimetre a minute: slower than a snail. Yet switch on
			at one end and the effect arrives at the other end almost instantly. How?
		</p>
		<p>
			Picture a tube packed full of marbles. Push one more in at one end and one pops out of the far end straight away, although each marble
			has only moved a tiny bit. What travels fast is the <b>push</b>, the electromagnetic wave guided along the wire, not the electrons
			themselves. Along a bare wire that wave moves at nearly the speed of light. In a feeder it also has to pass through the dielectric, which
			slows it down: that is why K is less than 1.
		</p>
	</Drill>
	<Check qid="fl-vf-cut" />
</Block>

<Block id="twin-line" title="Ladder line and window line" gist="Two wires held a fixed distance apart carry equal and opposite currents. The loss is very low, but the line must be kept clear of metal and the ground." ref="§14.5">
	<p>
		Twin line is the simplest feeder of all: two parallel wires, kept at exactly the same spacing all the way along. It goes by many names. With
		insulating spacers every so often and the wires 5 to 15 cm apart it is <b>open-wire line</b> or <b>ladder line</b>. With the wires moulded
		into a plastic ribbon that has windows cut out of it, it is <b>window line</b>. With a solid ribbon it is <b>twin lead</b> or <b>twin
		feeder</b>. Its old name is <b>balanced line</b>.
	</p>
	<div class="fig">{@html twinStyles}</div>
	<p>
		It works exactly like the feeder in <a href="#feeders">The feeder’s job</a>: equal and opposite currents in the two wires, fields that cancel.
		And it is very good at it:
	</p>
	<ul>
		<li>characteristic impedance usually 600, 450 or 300 Ω (and a 75 Ω version);</li>
		<li>velocity factor about 0.85 to 0.95, because it is mostly air;</li>
		<li>loss only about 0.3 to 0.5 <Abbr t="dB" /> per 100 m at 28 MHz when dry: far less than coax. The air around it keeps it cool, too.</li>
	</ul>
	<p>
		Its Z₀ and velocity factor are set by the wire thickness, the spacing and the insulation (here, the air and the plastic together). Its loss
		depends mostly on how thick the wires are.
	</p>
	<p>
		Why the windows? Less plastic means rain has less effect. Water is a very different dielectric from air or plastic, so a wet ribbon has a
		different Z₀ from a dry one, and nobody wants a feeder that changes with the weather. The plastic that is left keeps the line stiff and
		easy to handle. Look at the wire too: stranded copper-clad steel is tough, while solid copper wire can snap after months of flexing in the
		wind.
	</p>
	<p>The catch: the cancelling only works while the two currents stay equal and opposite. So twin line needs care:</p>
	<ul>
		<li>keep it clear of metal: gutters, masts, fences, window frames;</li>
		<li>keep it off the ground, and away from other feeders and nearby <Abbr t="RF" /> sources;</li>
		<li>no sharp bends;</li>
		<li>lead it away from the antenna at right angles, so it doesn’t sit closer to one half of the antenna than the other.</li>
	</ul>
	<Callout kind="analogy">
		<p>
			Two dancers mirroring each other perfectly. Bump into one of them and they fall out of step. Metal near one wire is that bump: the
			currents stop being equal, and the difference is common-mode current that radiates.
		</p>
	</Callout>
	<p>
		There is an old belief that twin line “balances itself”. It doesn’t. Nearby metal, or an antenna made lopsided by its surroundings, easily
		makes the currents unequal, and then the feeder radiates. The cures (chokes) come in the last topic of this module.
	</p>
	<Callout kind="exam">
		<p>Twin line: lowest loss, but fussy about its surroundings. Coax: more loss, but it doesn’t care what it is near.</p>
	</Callout>
	<Callout kind="tip">
		<p>Stand-off insulators hold ladder line away from walls and masts. Use them wherever the line has to pass close to a building.</p>
	</Callout>
	<Check qid="fl-twin-install" />
</Block>

<Block id="coax" title="Coax, connectors and waveguide" gist="Coax hides its signal inside the shield, so it doesn’t mind metal, ground or bends. At RF the shield has two separate sides." ref="§14.6, 14.6.1, 14.7">
	<p>
		Coax is the feeder you will use most. From the inside out: a <b>centre conductor</b>, the <b>dielectric</b> (solid polyethylene, foam, or
		<Abbr t="PTFE" />, better known as Teflon), a <b>shield</b> usually made of woven copper <b>braid</b>, and a tough plastic <b>jacket</b>. “Coaxial” means the parts
		share one axis: they are circles around the same centre.
	</p>
	<div class="fig">{@html cutaway}</div>
	<p>
		The jacket matters more than it looks. Even a little water creeping into the braid ruins the cable for good. So keep the ends sealed
		outdoors.
	</p>
	<p>
		Why does everyone use coax? Try this with ladder line and it would sulk: clip the cable to a steel mast, squeeze it through a gap in the
		window frame, bundle it with your other cables, leave the spare coiled on the shack floor. Coax just carries on working. With a jacket
		made for it, you can even bury it. And it screws onto your radio with a standard plug.
	</p>
	<p>
		The secret is the <b>skin effect</b>. At radio frequencies, current doesn’t flow through the whole thickness of a conductor. It behaves
		like paint rather than water: it coats the surface and leaves the inside “dry”. So at <Abbr t="HF" /> and above, the inside and the outside
		surfaces of the braid act as <b>two separate conductors</b>, and coax really has three:
	</p>
	<div class="fig">{@html threeConductors}</div>
	<p>
		Inside the cable the two currents are a perfect pair: whatever flows out along the centre conductor flows back along the inside of the
		braid. The braid wraps all the way round, so their fields stay locked inside the cable, and the world outside can’t get in either. That is
		why coax is so tolerant. But the <b>outside</b> of the braid is a separate, single conductor in
		the open air. Any common-mode current that gets onto it turns the coax into a single-wire antenna, radiating your signal and picking up
		noise.
	</p>
	<Callout kind="analogy">
		<p>
			The inside walls of a room and the outside walls of the house are different surfaces. They only meet at the doorways. For coax, the
			doorways are the open ends of the cable, so <b>how you connect the ends matters</b>. That comes up again in the last topic.
		</p>
	</Callout>
	<p class="small muted">
		Old books call coax “unbalanced” and twin line “balanced”. These are old labels, not a ranking. You will meet them again inside the
		word <i>balun</i>, in the last topic.
	</p>
	<p>The two coax cables you meet most often on <Abbr t="HF" /> are both 50 Ω with a velocity factor of about 0.66:</p>
	<table class="feel">
		<thead><tr><th></th><th>RG-58</th><th>RG-213</th></tr></thead>
		<tbody>
			<tr><th>Thickness</th><td>about 5 mm</td><td>about 10 mm</td></tr>
			<tr><th>Handling</th><td>very flexible</td><td>stiffer</td></tr>
			<tr><th>Loss</th><td>higher</td><td>about half as much</td></tr>
			<tr><th>Power</th><td>lower rating</td><td>handles more</td></tr>
			<tr><th>Best for</th><td>indoor leads, short runs</td><td>outdoors, long runs</td></tr>
		</tbody>
	</table>
	<p>
		<b>Connectors.</b> The usual <Abbr t="HF" /> connector belongs to a family still called “<Abbr t="UHF" />” connectors, an old name that stuck even though
		they are used mostly on <Abbr t="HF" />. The plug is the <b>PL-259</b> and the socket is the <b>SO-239</b>. Equipment has sockets; cables have plugs at
		both ends. Plugs are fitted by crimping, soldering or compression, and each version is made for a particular cable diameter. A badly fitted
		plug can spoil a perfectly good cable.
	</p>
	<Callout kind="memory">
		<p>PL-259: PL sounds like <b>pl</b>ug. SO-239: SO sounds like <b>so</b>cket.</p>
	</Callout>
	<p>
		<b>Waveguide.</b> Above about 2 GHz coax runs out of road: big coax starts to resonate inside, and thin coax loses too much. Instead, the
		signal is sent down a <b>waveguide</b>: a hollow metal pipe, rectangular or round, in which the wave travels by bouncing off the inside
		walls. It comes in straight lengths and elbows that bolt together, and it is used from the top end of <Abbr t="UHF" /> upwards. The shorter the
		wavelength, the smaller the pipe: the inside of a guide for the 3 cm band (10 GHz) measures only about 23 × 10 mm. It is a little like
		the speaking tubes on old ships, but for microwaves.
	</p>
	<Callout kind="warn">
		<p>
			Never look into the open end of a waveguide that might be transmitting. All the power is squeezed into that small opening, and microwaves
			heat whatever they hit. Your eyes are the weak spot: the lens has hardly any blood flowing through it to carry the heat away. The Safety
			module covers <Abbr t="RF" /> exposure.
		</p>
	</Callout>
	<Drill title="Choosing coax">
		<ul>
			<li><b>Hard line</b> has a solid metal shield: very low loss, but almost as stiff as a pipe.</li>
			<li>Jackets differ: soft <Abbr t="PVC" /> needs a duct to go underground, while some cables are made for direct burial.</li>
			<li>Foam dielectric gives lower loss, but a tight bend can squash it and spoil the cable.</li>
			<li>Check the power rating and the temperature rating for what you plan to do.</li>
		</ul>
	</Drill>
	<Drill title="Coax and Ireland" level="rabbit">
		<p>
			In 1858 the first transatlantic telegraph cable ran from Valentia Island in County Kerry to Newfoundland: a copper core inside layers of
			insulation, an early ancestor of today’s coax. Getting clear signals through such long cables was a real puzzle, and the English
			mathematician Oliver Heaviside spent years working out the maths of signals on lines. He also patented the coaxial cable, in 1880.
		</p>
	</Drill>
	<Check qid="fl-three-conductors" />
	<Check qid="fl-connector" label="One more" />
</Block>

<Block id="standing-waves" title="Mismatch, reflections and standing waves" gist="If the load’s impedance differs from Z₀, part of the power bounces back. The forward and reflected waves add up to standing waves on the line." ref="§14.9, 14.9.1–14.9.3">
	<p>
		For the best transfer of power, three things should all be the same: the impedance the <b>transmitter</b> is built for (almost always
		50 Ω), the <b>feeder’s</b> Z₀, and the antenna’s <b>feed-point impedance</b>. That last one is the ratio of voltage to current where the
		feeder joins the antenna. It depends on the antenna’s design and the frequency; the Antennas module goes into it.
	</p>
	<p>
		<b>Matched.</b> When the load at the end of the line is purely resistive and equal to Z₀, the line is <b>matched</b>. To the transmitter it
		looks like an endless line. The load takes all the power, nothing comes back, and the voltage (and the current) is the same all the way
		along the line.
	</p>
	<p>
		<b>Mismatched.</b> When the load is anything else, it can’t take all the power, and part of it is <b>reflected</b> back down the line
		towards the transmitter.
	</p>
	<p>
		A mismatch changes what the transmitter sees, too. At its end of the line it no longer finds Z₀, and usually it doesn’t find the load’s impedance
		either, but something different from both. What it is depends on how long the line is, measured in wavelengths: change the length of the
		coax and the impedance at the transmitter end changes with it. Keep that in mind for the antenna tuning unit, later in this module.
	</p>
	<Callout kind="analogy">
		<p>
			Back to the rope. Tie its far end to another rope just like it, endlessly long, and your ripple runs off and never returns: matched. Tie
			it to a wall instead, and the ripple bounces off the wall and comes back to you: mismatched.
		</p>
	</Callout>
	<p>
		The reflected wave has the same frequency as the forward wave, but it is shifted in phase. Wherever the two meet in step they add up;
		wherever they are out of step they partly cancel. The result is a fixed pattern of high and low voltage along the line that does not move:
		a <b>standing wave</b>. Think of a skipping rope swung by two people: some points hardly move, others swing in big loops. The current makes
		a standing wave too, with its peaks where the voltage dips.
	</p>
	<ul>
		<li>Voltage peaks repeat every <b>half wavelength</b> along the line (measured in the line, so remember K).</li>
		<li>A peak and the nearest dip are a <b>quarter wavelength</b> apart.</li>
		<li>The pattern is anchored at the load end, where the reflection starts.</li>
	</ul>
	<Widget id="standing-wave-lab" title="Standing waves on a 50 Ω line" challenge="Complete all four missions.">
		<StandingWaveLab />
	</Widget>
	<p>
		<b>Where does the reflected power go?</b> Back down the feeder to the transmitter end. In the simple picture used in this course, it is sent
		straight back up the line again, adding to what the transmitter is making. Each time it arrives at the antenna, the antenna takes its share
		and reflects the rest. That is why a power meter at the transmitter shows a <b>forward</b> power bigger than the transmitter makes. The
		power that really goes into the feeder, and on to the antenna apart from the feeder’s loss, is the <b>net</b> power:
	</p>
	<Formula block tex={'P_{\\text{net}} = P_{\\text{fwd}} - P_{\\text{ref}}'} />
	<div class="card flat example">
		<p class="eyebrow">Example</p>
		<p>
			A transmitter makes 50 W, and 8 W comes back from the antenna. The meter shows 50 + 8 = <b>58 W forward</b> and 8 W reflected. Net power:
			58 − 8 = <b>50 W</b>, all of it eventually taken by the antenna (apart from feeder loss).
		</p>
	</div>
	<Callout kind="warn" title="Common mistake">
		<p>
			Reflected power is <b>not</b> simply thrown away. Apart from the extra feeder loss on its trips up and down, the antenna ends up radiating
			it.
		</p>
	</Callout>
	<p>So what does a big mismatch really cost?</p>
	<ul>
		<li>
			The current peaks heat the conductors more and the voltage peaks stress the dielectric, so the feeder loses more. If the mismatch is
			severe, the heat can even damage the feeder. Lossy coax suffers much more than low-loss twin line.
		</li>
		<li>
			The transmitter sees a load it wasn’t designed for. It runs less efficiently and gets warmer. Many solid-state (transistor)
			transmitters can’t give full power into a poor match and can be damaged by too much reflected power;
			<a href="/learn/components#valves-ics">valve</a> amplifiers usually cope better.
		</li>
	</ul>
	<p>Small mismatches, though, are harmless. Nobody needs a perfect match.</p>
	<Callout kind="exam">
		<p>Net power = forward − reflected. Voltage peaks on a mismatched line are half a wavelength apart.</p>
	</Callout>
	<Drill title="A piece of line that blocks one frequency" level="rabbit">
		<p>
			Pick “Short” in the lab and look a quarter of a wavelength back from the load: the voltage is at its biggest and the current is zero.
			To anything connected at that point, a shorted quarter-wave of line looks like an open circuit, but only at the frequency where it is a
			quarter-wave long. Hang one across a feeder and at its own frequency it is invisible, while at twice that frequency (where it is a half-wave
			long) it acts as a short circuit and blocks the signal. A quarter-wave with an open end does the opposite: it shorts out its own frequency. These pieces of line are the <b>stubs</b> from the velocity-factor topic: filters made of nothing
			but cable.
		</p>
	</Drill>
	<Check qid="fl-net-power" />
	<Check qid="fl-reflected-lost" label="One more" />
</Block>

<Block id="swr" title="Standing wave ratio" gist="SWR is the highest voltage on the line divided by the lowest. 1:1 is a perfect match; for a resistive load it is the bigger of R and Z₀ divided by the smaller." ref="§14.9.4">
	<p>
		The “max ÷ min” number from the lab has a name: the <b>voltage standing wave ratio</b>, <Abbr t="VSWR" />, almost always shortened to
		<Abbr t="SWR" />. Think of the standing wave as a row of hills: <Abbr t="SWR" /> is the height of the tallest hilltop divided by the height of the lowest
		valley floor, both measured from zero volts.
	</p>
	<Formula block tex={'\\text{SWR} = \\frac{V_{\\text{max}}}{V_{\\text{min}}}'} symbols={VMAX} />
	<p>
		Both voltages are sizes, so they are never negative, and the highest is never smaller than the lowest. So <Abbr t="SWR" /> can never be below 1. It is
		written as a ratio, like <b>1.5:1</b>, or just “an <Abbr t="SWR" /> of 1.5”. A perfect match, with no standing wave at all, is <b>1:1</b>.
	</p>
	<p>
		If the load is purely resistive, you don’t need to measure along the line. Divide the bigger of the load resistance and Z₀ by the smaller:
	</p>
	<Formula block tex={'\\text{SWR} = \\frac{R_{\\text{load}}}{Z_0}'} label="if the load is smaller than Z₀, turn it upside down: Z₀ ÷ R" />
	<div class="examples">
		<div class="card flat">
			<p class="eyebrow">On 50 Ω coax</p>
			<p class="mono">100 Ω load: 100 ÷ 50 = <b>2:1</b><br />25 Ω load: 50 ÷ 25 = <b>2:1</b><br />75 Ω load: 75 ÷ 50 = <b>1.5:1</b></p>
		</div>
		<div class="card flat">
			<p class="eyebrow">Notice</p>
			<p>
				100 Ω and 25 Ω give the same <Abbr t="SWR" />. The <Abbr t="SWR" /> tells you <i>how big</i> the mismatch is, not whether the load is too high or too low. And a
				450 Ω load on 50 Ω coax gives 9:1.
			</p>
		</div>
	</div>
	<p>What the numbers mean in practice:</p>
	<ul>
		<li><b>1:1</b>: perfect.</li>
		<li><b>Up to about 1.5:1</b>: modern equipment is happy and the extra loss is tiny.</li>
		<li><b>2:1</b>: some transistor transmitters and amplifiers start turning their power down to protect themselves; valve equipment usually copes.</li>
		<li><b>Higher</b>: check what your equipment can take, and watch the feeder for heat and voltage.</li>
	</ul>
	<p>
		<Abbr t="SWR" /> is <b>not</b> an efficiency figure. Even with a high <Abbr t="SWR" />, the power is still radiated in the end (that’s the bouncing from the last
		topic). The price is extra loss in the feeder, and how much depends on the feeder’s own loss. Some examples on 28 MHz:
	</p>
	<ul>
		<li>30 m of RG-58: 2.1 <Abbr t="dB" /> with a perfect match, about 2.4 dB at an <Abbr t="SWR" /> of 2, about 2.9 dB at 3.</li>
		<li>30 m of window line: 0.15 dB matched, and still under half a dB at an <Abbr t="SWR" /> of 6.</li>
	</ul>
	<p>
		That is why a wire antenna used on many bands, with a high <Abbr t="SWR" /> on most of them, is often fed with ladder or window line and a tuner (the
		next topic). On such a low-loss feeder the mismatch costs almost nothing.
	</p>
	<p>How much of the forward power does a mismatched load send back? It depends only on the <Abbr t="SWR" />:</p>
	<Formula block tex={'\\frac{P_{\\text{ref}}}{P_{\\text{fwd}}} = \\left(\\frac{\\text{SWR} - 1}{\\text{SWR} + 1}\\right)^2'} />
	<table class="mini">
		<thead><tr><th><Abbr t="SWR" /></th><th>1.5</th><th>2</th><th>3</th><th>6</th></tr></thead>
		<tbody><tr><th>Reflected</th><td>4 %</td><td>11 %</td><td>25 %</td><td>51 %</td></tr></tbody>
	</table>
	<p class="small">
		For an <Abbr t="SWR" /> of 2: (2 − 1) ÷ (2 + 1) = ⅓, and ⅓ squared is 1/9, about 11 % reflected. The antenna takes the other 89 % on the first
		arrival, and most of the 11 % on later trips.
	</p>
	<p>
		One more trap. The reflected wave loses power on its way back down a lossy feeder, so a meter at the transmitter end sees less of it than
		there really is, and shows a <b>better</b> <Abbr t="SWR" /> than the antenna really has. A long, thin coax can make a poor antenna look fine.
	</p>
	<Widget id="feeder-lab" title="Where does the power go?" challenge="Complete all four missions.">
		<FeederLab />
	</Widget>
	<p class="small muted">
		An <b><Abbr t="SWR" /> meter</b> sits between the transmitter and the feeder and shows the forward power, the reflected power and the <Abbr t="SWR" />. The
		Measurements module shows how to read one.
	</p>
	<Callout kind="exam">
		<p><Abbr t="SWR" /> of a purely resistive load = the bigger of R and Z₀ ÷ the smaller. 100 Ω or 25 Ω on 50 Ω coax: both 2:1.</p>
	</Callout>
	<Callout kind="warn">
		<p>A lovely <Abbr t="SWR" /> at the transmitter end of a long run of thin coax can hide a bad antenna. The feeder’s loss is flattering it.</p>
	</Callout>
	<Check qid="fl-swr-resistive" />
	<Check qid="fl-swr-loss-cable" label="One more" />
</Block>

<Block id="atu" title="The antenna tuning unit" gist="An ATU uses adjustable coils and capacitors to make the antenna system look like 50 Ω to the transmitter. It does not fix the antenna itself." ref="§14.10">
	<p>
		A single wire antenna used on several bands has a different feed-point impedance on every band: maybe 200 Ω on one, 30 Ω with a lot of
		reactance on another. The transmitter wants about 50 Ω on all of them. Enter the <b>antenna tuning unit</b>, <Abbr t="ATU" /> (also called an
		antenna matching unit, or just a tuner): the <Abbr t="ATU" /> from <a href="/learn/transmitters#station">The HF station</a>, which brings the <Abbr t="SWR" /> the
		transmitter sees towards 1:1. It takes whatever the antenna, or the antenna plus its feeder, presents and transforms it into
		50 Ω. To do that it must cancel any reactance and also adjust the resistance (see how reactances cancel in
		<a href="/learn/resonance#resonance">Resonance</a>). And remember from the last topics: on a mismatched feeder, what arrives in the shack
		also depends on the length of the coax, so the <Abbr t="ATU" /> is really matching the antenna <i>plus</i> its feeder.
	</p>
	<Callout kind="analogy">
		<p>
			Gears on a bicycle. Your legs (the transmitter) are happiest pedalling at one comfortable speed. The gears (the <Abbr t="ATU" />) let your legs keep
			that speed whatever the hill. But the hill is still there! The <Abbr t="ATU" /> makes the transmitter comfortable; it does not change the antenna, or
			the mismatch on the feeder between the <Abbr t="ATU" /> and the antenna.
		</p>
	</Callout>
	<p>
		Inside an <Abbr t="ATU" /> are <b>adjustable capacitors</b> and an <b>adjustable coil</b> (or a set of coils and capacitors switched in and out by
		relays: that is the clicking you hear from an automatic tuner). On circuit diagrams, a part with an arrow drawn through it is adjustable.
		Three circuits are common:
	</p>
	<div class="fig">{@html networks}</div>
	<ul>
		<li><b>L-match</b>: one coil and one capacitor. Simple, and it covers a lot of loads.</li>
		<li><b>T-network</b>: two capacitors in series with the signal and a coil from the point between them to ground. Very common in amateur tuners.</li>
		<li><b>Pi-network</b>: a coil in series with a capacitor to ground at each end. You also find it at the output of valve amplifiers (the pi tank from
			<a href="/learn/transmitters#efficiency">Efficiency, heat and the 50 Ω output</a>).</li>
	</ul>
	<p><b>Where should it go?</b></p>
	<ul>
		<li>
			<b>In the shack</b>, next to the transmitter: easy to reach. The transmitter is happy, but the feeder up to the antenna still carries the
			mismatch, with its standing waves and their extra loss.
		</li>
		<li>
			<b>At the antenna’s feed point</b>: best. The feeder now sees 50 Ω, so it is matched all the way: no standing waves, least loss. Up
			there you can’t reach the knobs, so it is a remote-controlled or automatic <Abbr t="ATU" />.
		</li>
		<li>With a short feeder, a low-loss twin line or only a modest mismatch, the position matters much less.</li>
	</ul>
	<p>
		<Abbr t="ATU" text="ATUs" /> earn their keep with multiband antennas. A single-band antenna that is already matched rarely needs one. A tuned <Abbr t="ATU" /> also helps on
		receive, because the antenna system is matched in that direction too.
	</p>
	<Widget id="tuner-game" title="Tune the ATU" challenge="Complete all four missions.">
		<TunerGame />
	</Widget>
	<Callout kind="exam">
		<p>An <Abbr t="ATU" /> in the shack does not lower the <Abbr t="SWR" /> on the feeder to the antenna. It only changes what the transmitter sees.</p>
	</Callout>
	<Check qid="fl-atu-fixes" />
	<Check qid="fl-atu-location" label="One more" />
</Block>

<Block id="baluns" title="Common-mode current, baluns and chokes" gist="Unwanted current on the outside of the feeder makes it radiate and brings RF into the shack. A choke balun at the feed point stops it." ref="§14.8, 14.11">
	<p>
		Two ideas from earlier come together here: <b>common-mode</b> current, which flows the same way and doesn’t cancel (from
		<a href="#feeders">The feeder’s job</a>), and the coax’s <b>third conductor</b>, the outside of its braid (from
		<a href="#coax">Coax</a>).
	</p>
	<p>
		The simplest wire antenna is the <b>dipole</b>: a wire cut in the middle, with the feeder joined to the two inner ends. So a dipole has two
		terminals, and the currents at them are equal and opposite: one flows in while the other flows out. Follow them along the wire, though, and
		both halves carry current the same way at any instant, so their fields add up. That is why a dipole radiates while a feeder doesn’t. A
		feed with two equal and opposite terminals like this is called <b>balanced</b>. Twin line fits it naturally. Coax doesn’t: join it straight
		on, and the outside of the braid becomes a third “arm” of the antenna, carrying common-mode current down into the shack.
	</p>
	<p><b>Where common-mode current comes from:</b></p>
	<ul>
		<li>coax connected straight to a two-terminal antenna such as a dipole;</li>
		<li>the feeder picking up the antenna’s own field, which is worse if it doesn’t leave the antenna at right angles;</li>
		<li>other strong fields nearby;</li>
		<li>twin line thrown out of balance by nearby metal or by a lopsided antenna. It can even hop between coax and twin line where they join.</li>
	</ul>
	<p><b>The symptoms:</b></p>
	<ul>
		<li>the feeder radiates, spoiling the antenna’s pattern and wasting power;</li>
		<li><Abbr t="RF" /> in the shack: computers and their cables misbehave, and the metal of a microphone or a Morse key can give you a stinging <b><Abbr t="RF" /> burn</b>;</li>
		<li>more noise on receive: a feeder that radiates when you transmit also picks up household noise when you listen.</li>
	</ul>
	<p><b>The cures</b>, best first:</p>
	<ol>
		<li>
			A <b>choke</b> at the antenna’s feed point: a <b>1:1 current balun</b>. It lets the paired, equal-and-opposite signal currents through
			and blocks the lone common-mode current. The 1:1 means it doesn’t change the impedance, so it suits an antenna that is already a good
			match for the feeder.
		</li>
		<li>Keep things balanced: lead the feeder away at right angles, clear of metal.</li>
		<li>
			Connect the braid to a good <b><Abbr t="RF" /> earth</b>. It helps, but a good <Abbr t="RF" /> earth is much harder to make than the safety earth of the mains
			wiring (it needs a low impedance at radio frequencies), and it is no replacement for a balun. In an upstairs shack, or anywhere a good <Abbr t="RF" />
			earth just isn’t possible, a ferrite choke is the cure to reach for.
		</li>
	</ol>
	<Callout kind="analogy">
		<p>
			A current balun is a bouncer at a club that only lets couples in. The signal currents always arrive as a pair, equal and opposite, so
			they walk straight through. Common-mode current turns up alone, and it is turned away.
		</p>
	</Callout>
	<p>Chokes come in several styles:</p>
	<ul>
		<li>
			The <b>ugly balun</b>: several turns of the feeder coax itself, coiled on a plastic pipe at the feed point. The outside of the braid now
			forms a coil, and a coil opposes <Abbr t="RF" /> (more so as the frequency rises, see <a href="/learn/resonance#reactance">Reactance</a>). The signal
			inside is untouched. It is cheap, but with no core it only works well over a narrow range of frequencies. Below the band it was wound
			for, the coil’s opposition is too small. Above it, the turns lying side by side act like a small capacitor, and the <Abbr t="RF" /> jumps across
			them instead of going round the coil, so it stops choking.
		</li>
		<li>Coax or twin wire wound on a <b>ferrite ring</b> (a toroid): it works over several bands.</li>
		<li>
			<b>Ferrite beads</b> slipped over the coax, sometimes called a <b>Maxwell balun</b>: the more beads, the stronger the choke.
		</li>
	</ul>
	<p class="small muted">Whichever you use, it must be built for the frequencies, the power and the <Abbr t="SWR" /> it will face.</p>
	<p>
		<b>Balun</b> is short for <b>bal</b>anced to <b>un</b>balanced, the old names for twin line and coax. There are two kinds:
	</p>
	<ul>
		<li>A <b>current balun</b> forces the two output <b>currents</b> to be equal and opposite. That is what chokes common-mode current.</li>
		<li>
			A <b>voltage balun</b> only forces equal and opposite <b>voltages</b>. It is built like a transformer (see
			<a href="/learn/components#transformer">Transformers</a>), with windings on a dust-iron or ferrite core, and it usually comes as 1:1 or 4:1. As a
			balun it is second best, because it doesn’t stop common-mode current.
		</li>
	</ul>
	<p>A transformer changes impedance by the square of its turns ratio:</p>
	<Formula block tex={'\\text{impedance ratio} = (\\text{turns ratio})^2'} symbols={TURNS} />
	<p>
		So a winding with twice the turns gives a 4:1 impedance ratio: a <b>4:1 transformer balun</b> turns a 200 Ω feed point into 50 Ω. A balun
		with a fixed ratio like this can sometimes do the <Abbr t="ATU" />’s job. Another option for a two-terminal antenna is an <Abbr t="ATU" /> built for balanced lines.
	</p>
	<p>
		An <b>unun</b> is a transformer with an <b>un</b>balanced connection on <b>both</b> sides. The best known is the <b>49:1 unun</b> for an
		end-fed half-wave wire, which is fed at one end where its impedance is very high: 49 × 50 Ω is about 2450 Ω. It usually still needs an <Abbr t="ATU" />.
	</p>
	<Widget id="shack-doctor" title="Shack doctor" challenge="Complete all three missions.">
		<ShackDoctor />
	</Widget>
	<Callout kind="memory">
		<p>BAL-UN: balanced to unbalanced. UN-UN: unbalanced to unbalanced.</p>
	</Callout>
	<Callout kind="exam">
		<p><Abbr t="RF" /> burns from the microphone, a dipole fed with coax? Fit a 1:1 current (choke) balun at the antenna’s feed point.</p>
	</Callout>
	<Callout kind="warn">
		<p><Abbr t="RF" /> burns are real burns, and they can be deep. Cure the cause rather than living with it. The Safety module has more.</p>
	</Callout>
	<Check qid="fl-cm-cure" />
	<Check qid="fl-current-vs-voltage" label="One more" />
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
	.feel tbody th {
		text-align: left;
		white-space: nowrap;
	}
	/* table headings and eyebrows are set in capitals, which would turn MHz into MHZ */
	.nocase {
		text-transform: none;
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
		/* figures keep a readable size on a phone and scroll sideways instead; a soft shadow at an edge shows there is more to see */
		.fig {
			overflow-x: auto;
			justify-content: flex-start;
			background:
				linear-gradient(to right, var(--surface-2) 40%, transparent) left / 2.5rem 100% no-repeat local,
				linear-gradient(to left, var(--surface-2) 40%, transparent) right / 2.5rem 100% no-repeat local,
				radial-gradient(farthest-side at 0 50%, color-mix(in srgb, var(--ink) 22%, transparent), transparent) left / 0.9rem 100% no-repeat scroll,
				radial-gradient(farthest-side at 100% 50%, color-mix(in srgb, var(--ink) 22%, transparent), transparent) right / 0.9rem 100% no-repeat scroll,
				var(--surface-2);
		}
		.fig :global(svg) {
			min-width: 480px;
		}
	}
</style>
