<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import CoilLab from '#lib/widgets/resonance/CoilLab.svelte';
	import MysteryBox from '#lib/widgets/resonance/MysteryBox.svelte';
	import TuningDial from '#lib/widgets/resonance/TuningDial.svelte';
	import FilterBench from '#lib/widgets/resonance/FilterBench.svelte';
	import QSharpener from '#lib/widgets/resonance/QSharpener.svelte';
	import OscillatorLab from '#lib/widgets/resonance/OscillatorLab.svelte';
	import { wavesSvg, WAVE_A, WAVE_B } from '#lib/waves/wave';
	import {
		bandpassAnatomySvg,
		capFactorsSvg,
		impedanceSketchSvg,
		ladderSvg,
		lcPairSvg,
		partSymbolSvg,
		reactanceChartsSvg,
		responseSketchSvg,
		type SymbolKind
	} from '#lib/circuits/resonance-draw';

	const sym = (k: SymbolKind, name: string) => ({ name, svg: partSymbolSvg(k, 120, 56) });
	const COIL_SYMS = [sym('coil', 'Fixed coil'), sym('coil-core', 'Coil with a ferrite core'), sym('coil-var', 'Variable coil')];
	const CAP_SYMS = [sym('cap', 'Fixed capacitor'), sym('cap-var', 'Variable capacitor'), sym('cap-pol', 'Polarised (electrolytic)')];
	const crystalSym = partSymbolSvg('crystal', 120, 56);
	const capFactors = capFactorsSvg();
	const reactanceCharts = reactanceChartsSvg();
	const waveOpts = { cycles: 1, width: 400, height: 160, maxWidth: 380 };
	const coilWaves = wavesSvg(
		[
			{ stroke: WAVE_A, label: 'V' },
			{ stroke: WAVE_B, dash: '8 5', label: 'I', amp: 0.75, phase: -90 }
		],
		{ ...waveOpts, label: 'Coil: the current I (dashed) peaks a quarter of a cycle after the voltage V (solid)' }
	);
	const capWaves = wavesSvg(
		[
			{ stroke: WAVE_A, label: 'V' },
			{ stroke: WAVE_B, dash: '8 5', label: 'I', amp: 0.75, phase: 90 }
		],
		{ ...waveOpts, label: 'Capacitor: the current I (dashed) peaks a quarter of a cycle before the voltage V (solid)' }
	);
	const seriesLC = lcPairSvg('series');
	const parallelLC = lcPairSvg('parallel');
	const seriesZ = impedanceSketchSvg('series');
	const parallelZ = impedanceSketchSvg('parallel');
	const SHAPES = (['low-pass', 'high-pass', 'band-pass', 'band-stop'] as const).map((k) => ({ k, svg: responseSketchSvg(k, { maxWidth: 180 }) }));
	const LAYOUTS = [
		{ name: 'RC low-pass', note: 'resistor in line, capacitor across', svg: ladderSvg({ S1: 'res', P1: 'cap' }, { tags: true, compact: true, captions: false, maxWidth: 380, bigLabels: true }) },
		{ name: 'RC high-pass', note: 'capacitor in line, resistor across', svg: ladderSvg({ S1: 'cap', P1: 'res' }, { tags: true, compact: true, captions: false, maxWidth: 380, bigLabels: true }) },
		{ name: 'Pi (Π) low-pass', note: 'across, in line, across', svg: ladderSvg({ P0: 'cap', S1: 'coil', P1: 'cap' }, { tags: true, compact: true, captions: false, maxWidth: 380, bigLabels: true }) },
		{ name: 'T high-pass', note: 'in line, across, in line', svg: ladderSvg({ S1: 'cap', P1: 'coil', S2: 'cap' }, { tags: true, captions: false, maxWidth: 420, bigLabels: true }) }
	];
	const anatomy = bandpassAnatomySvg();

	const RMS = {
		V: { sym: 'V', name: 'rms voltage across the coil or capacitor', unit: 'volts (V)' },
		I: { sym: 'I', name: 'rms current through it', unit: 'amperes (A)' }
	};
	const QB = {
		Q: { sym: 'Q', name: 'Q factor: how sharp the resonance is', unit: 'a plain number, no unit' },
		B: { sym: 'B', name: 'Bandwidth, between the half-power points', unit: 'the same unit as f res (Hz, kHz or MHz)' }
	};
	const QXR = {
		Q: QB.Q,
		X: { sym: 'X', name: 'Size of the part’s reactance (ignore any minus sign)', unit: 'ohms (Ω)' },
		R: { sym: 'R', name: 'Loss resistance of the coil or capacitor', unit: 'ohms (Ω)' }
	};
	const QPARTS = {
		Q: { sym: 'Q', name: 'Q factor of the whole tuned circuit', unit: 'a plain number' },
		Q_L: { sym: 'Q L', name: 'Q factor of the coil on its own', unit: 'a plain number' },
		Q_C: { sym: 'Q C', name: 'Q factor of the capacitor on its own', unit: 'a plain number' }
	};
	const COMPLEX = { j: { sym: 'j', name: 'A marker meaning “this part is reactance”, not a number you multiply by', unit: 'no unit' } };
</script>

<Block id="inductor" title="Coils and inductance" gist="A coil stores energy in a magnetic field and fights every change in its current. How hard it fights is its inductance, in henrys." ref="§8.1–8.1.1">
	<p>
		Two humble parts, the coil and the capacitor, let a receiver pick one station out of thousands and keep a transmitter’s signal clean. Put them
		together and they <i>resonate</i>, which is what this whole module builds up to. First, the coil.
	</p>
	<p>
		Any current makes a <a href="/learn/radio-waves#fields">magnetic field</a> around its wire: hold a compass under a wire carrying a current and
		the needle swings. Wind that wire into a coil and the fields of all the loops add up and crowd together inside it. That is an <b>inductor</b>,
		usually just called a <b>coil</b>. It stores energy in its magnetic field.
	</p>
	<p>
		Here is the trick that makes coils useful. When the current changes, the field changes, and a changing magnetic field makes a voltage in the coil
		itself. That voltage always pushes <b>against the change</b>, as if the coil wanted the current to stay exactly as it is. It is called the
		<b>back <Abbr t="emf" /></b> (<Abbr t="emf" />, electromotive force, is the “push” you met in <a href="/learn/electricity#emf">Electricity</a>).
	</p>
	<ul>
		<li>
			<b>Switching on <Abbr t="DC" />:</b> the back <Abbr t="emf" /> holds the current back, so it climbs gradually instead of jumping. Once it is steady nothing is
			changing, and the coil is just a piece of wire.
		</li>
		<li>
			<b>Switching off:</b> the field collapses and the back <Abbr t="emf" /> now tries to keep the current going. It can be big enough to make a spark jump across
			the switch.
		</li>
		<li><b><Abbr t="AC" />:</b> the current never stops changing, so the coil pushes back all the time. That steady opposition is <i>reactance</i>, coming up soon.</li>
	</ul>
	<p>
		So a coil lets steady <Abbr t="DC" /> through but holds back <Abbr t="AC" />. A coil used for exactly that job is called a <b>choke</b>. An
		<b><Abbr t="RF" /> choke</b>, for example, lets a circuit’s <Abbr t="DC" /> supply through while stopping radio signals from escaping along the supply wire.
	</p>
	<Callout kind="analogy">
		<p>
			A coil behaves like a heavily loaded supermarket trolley. It is hard to get moving and hard to stop, but once it rolls steadily it needs no
			effort at all. The current in a coil is the trolley’s speed.
		</p>
	</Callout>
	<p>
		How strongly a coil fights is its <b>inductance</b>, symbol <i>L</i>, measured in <b>henrys</b> (H). A henry is a lot: radio coils are measured in
		<b>microhenries</b> (µH, millionths of a henry) and audio chokes in <b>millihenries</b> (mH). Like resistors, coils have a tolerance, and
		<b>variable</b> coils, with a slider or a core you screw in and out, allow fine adjustment.
	</p>
	<div class="syms">
		{#each COIL_SYMS as s (s.name)}
			<figure>{@html s.svg}<figcaption>{s.name}</figcaption></figure>
		{/each}
	</div>
	<p>What decides the inductance? How the coil is built:</p>
	<ul>
		<li><b>More turns:</b> the biggest effect. Squeeze twice the turns into the same space and you get roughly four times the inductance.</li>
		<li><b>A bigger diameter</b> raises it.</li>
		<li><b>Turns packed closer together</b> raise it; spreading them out lowers it.</li>
		<li>
			<b>The core:</b> a <b>ferrite</b> rod or ring inside raises it a lot. A <b>brass</b> slug <i>lowers</i> it, at radio frequencies at least.
		</li>
	</ul>
	<Widget id="coil-lab" title="Wind a coil" challenge="Complete all four missions.">
		<CoilLab />
	</Widget>
	<Callout kind="memory">
		<p>More turns, wider, tighter, ferrite inside: all raise <i>L</i>. Brass lowers it.</p>
	</Callout>
	<Drill title="Why does brass lower the inductance?">
		<p>
			The coil’s changing field drives little swirling currents round the brass. Those currents make a field of their own, which pushes against the
			coil’s field and partly cancels it. Less field, less inductance. Turning a brass slug into or out of a coil is a handy way to fine-tune it.
		</p>
	</Drill>
	<Drill title="Faraday and Henry" level="rabbit">
		<p>
			Michael Faraday in England and Joseph Henry in the United States each discovered, in the early 1830s, that a changing magnetic field makes a
			voltage. The unit of inductance is named after Henry. The same effect is what lets an antenna turn a passing radio wave into a tiny current.
		</p>
	</Drill>
	<Callout kind="ireland">
		<p>
			Section A4 of the Irish exam has <b>three questions</b> in all, shared mainly between <a href="/learn/resistors">Resistors in Circuits</a>, this
			module (coils, capacitors, resonance, filters and oscillators) and Diodes, Transistors &amp; Power Supplies. A question from the
			Decibels chapter can land there too.
		</p>
	</Callout>
	<Check qid="rc-inductance-increase" />
	<Check qid="rc-inductor-dc" />
</Block>

<Block id="capacitor" title="Capacitors and dielectrics" gist="Two plates and an insulator store energy in an electric field. A capacitor lets a quick burst of DC in, then blocks it." ref="§8.2–8.2.2">
	<p>
		A <b>capacitor</b> is two metal plates facing each other, very close but not touching, with an insulator between them. That insulator is called the
		<b>dielectric</b> (insulators were in <a href="/learn/electricity#current">Electricity</a>).
	</p>
	<p>
		Connect a battery. Electrons crowd onto one plate and leave the other, so a current flows, but only <b>briefly</b>: it stops as soon as the
		capacitor’s voltage matches the battery’s. The energy now sits in the <b>electric field</b> between the plates. (A coil stores energy in a
		<i>magnetic</i> field; a capacitor in an <i>electric</i> one.) After that first burst a capacitor <b>blocks <Abbr t="DC" /></b>, apart from a tiny
		<b>leakage current</b> that creeps through the dielectric.
	</p>
	<Callout kind="analogy">
		<p>
			Picture a stretchy rubber sheet across a water pipe. Push steadily and the sheet bulges, then the flow stops: <Abbr t="DC" /> is blocked. Push back and
			forth, and the water sloshes to and fro through the pipe without ever crossing the sheet: <Abbr t="AC" /> “gets through”.
		</p>
	</Callout>
	<p>
		How much a capacitor holds is its <b>capacitance</b>, symbol <i>C</i>, measured in <b>farads</b> (F). A farad is enormous, so radio uses
		<b>microfarads</b> (µF), <b>nanofarads</b> (nF) and <b>picofarads</b> (pF); revise the prefixes in
		<a href="/learn/electricity#units">Electricity</a> if they are hazy. Three things raise the capacitance:
	</p>
	<div class="fig">{@html capFactors}</div>
	<ul>
		<li><b>Bigger plates</b> (more area facing each other).</li>
		<li><b>Plates closer together.</b></li>
		<li>
			<b>A better dielectric:</b> each insulating material has a <b>dielectric constant</b> saying how much it boosts the capacitance compared with
			air. Mica or ceramic between the plates gives more capacitance than air.
		</li>
	</ul>
	<p>
		A <b>variable capacitor</b> has two sets of metal vanes that swing in and out between each other, changing how much area overlaps. It is the
		classic tuning knob of a radio. Every capacitor has a <b>tolerance</b> (±5 %, say) and a <b>maximum working voltage</b>: above it, a spark
		punches through the dielectric and the capacitor is ruined.
	</p>
	<div class="syms">
		{#each CAP_SYMS as s (s.name)}
			<figure>{@html s.svg}<figcaption>{s.name}</figcaption></figure>
		{/each}
	</div>
	<p>Different dielectrics suit different jobs:</p>
	<div class="scroll">
		<table class="dielectrics">
			<thead><tr><th>Dielectric</th><th>Good for</th><th>Watch out</th></tr></thead>
			<tbody>
				<tr>
					<td>Air</td>
					<td>
						Variable tuning capacitors. In an <Abbr t="ATU" /> (a box of adjustable coils and capacitors between a radio and its antenna) the vanes are
						widely spaced so high voltages can’t jump the gap.
					</td>
					<td>Small values only</td>
				</tr>
				<tr><td>Paper</td><td>Rolled foil-and-paper capacitors for high voltages</td><td>Bulky</td></tr>
				<tr>
					<td>Plastic film</td>
					<td><Abbr t="PTFE" /> and polystyrene waste very little energy at <Abbr t="HF" /></td>
					<td>Some other plastics get lossy at <Abbr t="RF" /></td>
				</tr>
				<tr><td>Mica, silvered mica</td><td>Stable, low-loss <Abbr t="RF" /> tuned circuits</td><td>Small values only</td></tr>
				<tr>
					<td>Ceramic</td>
					<td>Stable types work well at <Abbr t="RF" /></td>
					<td>High-capacitance (“hi-k”) ceramic drifts and is lossy: not suitable for <Abbr t="RF" /> work such as tuned circuits</td>
				</tr>
				<tr>
					<td>Metal oxide (electrolytic)</td>
					<td>
						Very large values in a small can: smoothing power supplies. A thin oxide layer is the dielectric, and a conducting paste or liquid (the
						<b>electrolyte</b>) acts as one plate.
					</td>
					<td>Polarised: + and − must go the right way round. Reversed or over-volted, it is damaged. Can dry out with age.</td>
				</tr>
			</tbody>
		</table>
	</div>
	<Callout kind="warn">
		<p>
			A big capacitor can hold a <b>dangerous charge</b> long after the equipment is unplugged. Many power supplies have <b>bleeder resistors</b> that
			slowly drain it, but never assume a capacitor is empty. <a href="/learn/safety#high-voltage">High voltage and live work</a>, in Safety,
			returns to this.
		</p>
	</Callout>
	<Callout kind="memory">
		<p>Bigger plates, closer together, better dielectric: more <i>C</i>.</p>
	</Callout>
	<Drill title="Why some plastics are bad at radio frequencies">
		<p>
			Every time the voltage reverses, the dielectric is pulled one way and then the other. Some insulators soak up a little energy as heat on each
			cycle. Once or twice a second that is nothing, but at millions of cycles a second it adds up: the capacitor warms up and the circuit loses
			signal.
		</p>
	</Drill>
	<Drill title="Where does the charge go?" level="rabbit">
		<p>
			No electron ever crosses the gap. Charging just moves electrons from one plate, round the outside circuit, onto the other plate. One plate ends
			up with extra electrons and the other with too few; the field between them holds the energy.
		</p>
	</Drill>
	<Check qid="rc-cap-increase" />
	<Check qid="rc-stored-charge" label="Safety check" />
</Block>

<Block id="combining" title="Coils and capacitors in series and parallel" gist="Coils combine just like resistors. Capacitors do the opposite: in parallel they add up, in series the total shrinks." ref="§8.1.2, 8.2.3">
	<p>
		Remember how resistors combine (<a href="/learn/resistors#series">in series</a> and <a href="/learn/resistors#parallel">in parallel</a>)? Coils
		follow exactly the same rules, as long as they are far enough apart that their magnetic fields don’t interact. Two coils in series are like one
		longer coil with more turns, so their inductances add:
	</p>
	<Formula block tex={'L_{\\text{eq}} = L_1 + L_2 + L_3 + \\dots'} label="coils in series" />
	<Formula block tex={'\\frac{1}{L_{\\text{eq}}} = \\frac{1}{L_1} + \\frac{1}{L_2} + \\frac{1}{L_3} + \\dots'} label="coils in parallel" />
	<p>
		So 4.7 µH in series with 10 µH makes 14.7 µH. A 30 µH and a 60 µH coil in parallel give (30 × 60) ÷ (30 + 60) = 1800 ÷ 90 = 20 µH, the same
		“product over sum” you used for two resistors. Series is always more than the largest; parallel is always less than the smallest.
	</p>
	<p>
		<b>Capacitors do the opposite.</b> Think about the plates. Two capacitors side by side in parallel are like one capacitor with bigger plates, so
		their capacitances <b>add</b>. Two in series stack their gaps one after the other, like one capacitor with a wider gap, so the total is
		<b>smaller than the smallest</b>.
	</p>
	<Formula block tex={'C_{\\text{eq}} = C_1 + C_2 + C_3 + \\dots'} label="capacitors in parallel" />
	<Formula block tex={'\\frac{1}{C_{\\text{eq}}} = \\frac{1}{C_1} + \\frac{1}{C_2} + \\frac{1}{C_3} + \\dots'} label="capacitors in series" />
	<Formula block tex={'C_{\\text{eq}} = \\frac{C_1 \\times C_2}{C_1 + C_2}'} label="two capacitors in series" />
	<div class="examples">
		<div class="card example">
			<p><b>In parallel:</b> 100 pF and 220 pF</p>
			<p class="mono">100 + 220 = 320 pF</p>
		</div>
		<div class="card example">
			<p><b>In series:</b> 100 pF and 400 pF</p>
			<p class="mono">(100 × 400) ÷ (100 + 400) = 40 000 ÷ 500 = 80 pF</p>
		</div>
	</div>
	<table class="mini summary">
		<thead><tr><th></th><th>In series</th><th>In parallel</th></tr></thead>
		<tbody>
			<tr><th>Resistors</th><td>add up</td><td>shrink</td></tr>
			<tr><th>Coils</th><td>add up</td><td>shrink</td></tr>
			<tr><th>Capacitors</th><td>shrink</td><td>add up</td></tr>
		</tbody>
	</table>
	<p>
		Bigger networks are simplified from the inside out, exactly as you did with <a href="/learn/resistors#networks">resistor networks</a>.
	</p>
	<Callout kind="warn">
		<p>Same prefix before you add: 1 nF and 470 pF in parallel is 1000 + 470 = 1470 pF, not 471.</p>
	</Callout>
	<Callout kind="exam">
		<p>
			Estimate first. Capacitors in series must come out smaller than the smallest; in parallel, bigger than the biggest. That often rules out two
			options before you calculate anything.
		</p>
	</Callout>
	<Callout kind="memory">
		<p>Capacitors are the contrarians: parallel adds, series shrinks.</p>
	</Callout>
	<Callout kind="ireland">
		<p>
			The exam calculator only adds, subtracts, multiplies and divides (see <a href="/learn/resistors#power-rating">Resistors</a>). To get “one over”
			a value, just divide 1 by it.
		</p>
	</Callout>
	<Drill title="Coils that talk to each other" level="rabbit">
		<p>
			If two coils sit close together, the field of one passes through the other and the simple rules no longer hold. That is why coils on a circuit
			board are often spaced apart or set at right angles. On purpose, this coupling is exactly how a transformer works (more in
			<a href="/learn/components#transformer">Transformers: trading volts for amps</a>).
		</p>
	</Drill>
	<Check qid="rc-c-parallel" />
	<Check qid="rc-combine-estimate" />
</Block>

<Block id="reactance" title="Reactance: opposition that depends on frequency" gist="Coils and capacitors oppose AC with reactance, measured in ohms. A coil’s reactance rises with frequency; a capacitor’s falls." ref="§8.1.3, 8.2.2, 8.2.4">
	<p>
		Put a coil or a capacitor across an <Abbr t="AC" /> supply and measure the <Abbr t="rms" /> voltage and current
		(<a href="/learn/ac-signals#rms"><AbbrText text="rms" interactive={false} /></a> from <Abbr t="AC" /> Signals). Divide the voltage by the current, just like <a href="/learn/electricity#ohms-law">Ohm’s law</a>,
		and you get its <b>reactance</b>, symbol <i>X</i>, in ohms:
	</p>
	<Formula block tex={'X_L = \\frac{V}{I} \\qquad\\qquad X_C = \\frac{V}{I}'} symbols={RMS} />
	<p>
		Reactance opposes current like resistance does, with two big differences: it <b>depends on the frequency</b>, and it doesn’t turn energy into heat
		(the next block shows where the energy goes instead).
	</p>
	<h4>Coils: reactance rises with frequency</h4>
	<p>
		The faster the current reverses, the faster the field changes and the harder the back <Abbr t="emf" /> fights. So a coil’s reactance grows with the
		frequency <i>f</i>, and with its inductance:
	</p>
	<Formula block tex={'X_L = 2\\pi f L'} />
	<p>
		Example: a 2 µH coil at 7 MHz. Convert first: 7 MHz = 7 000 000 Hz and 2 µH = 0.000 002 H. Then 2 × 3.14 × 7 000 000 × 0.000 002 ≈ <b>88 Ω</b>.
	</p>
	<h4>Capacitors: reactance falls with frequency</h4>
	<p>
		At a higher frequency the current turns round before the capacitor has had time to fill up, so it hardly pushes back. A capacitor’s reactance
		<b>falls</b> as the frequency rises, and a bigger capacitor has less reactance:
	</p>
	<Formula block tex={'X_C = \\frac{1}{2\\pi f C}'} />
	<p>
		Example: 100 pF at 7 MHz. 100 pF = 0.000 000 000 1 F. Work out the bottom line first: 2 × 3.14 × 7 000 000 × 0.000 000 000 1 = 0.004 396. Then
		1 ÷ 0.004 396 ≈ <b>227 Ω</b>.
	</p>
	<div class="fig">{@html reactanceCharts}</div>
	<ul>
		<li><b>Double the frequency:</b> a coil’s reactance doubles; a capacitor’s halves. No calculation needed.</li>
		<li>
			<b><Abbr t="DC" /> is 0 Hz:</b> a coil’s reactance is zero (just wire), and a capacitor’s is infinitely large (it blocks). At very high
			frequencies it is the other way round: the coil almost blocks and the capacitor is almost a short circuit.
		</li>
		<li>
			The inductance and capacitance themselves <b>don’t</b> change with frequency. Only the reactance does.
		</li>
	</ul>
	<Callout kind="analogy">
		<p>
			Rocking the loaded trolley slowly back and forth is easy; shaking it quickly is very hard. That is a coil’s reactance rising with frequency.
			The rubber sheet is the opposite: push slowly and it stretches fully and stops you; wiggle it fast and it never gets stretched.
		</p>
	</Callout>
	<Callout kind="warn">
		<p>Convert to plain units before you multiply: hertz, henrys, farads. Most wrong answers are a prefix slip, a thousand times too big or small.</p>
	</Callout>
	<Callout kind="ireland">
		<p>
			Using π ≈ 3.14 is accurate enough for the exam. With the basic calculator, multiply 2 × 3.14 × <i>f</i> × <i>C</i> first, then divide 1 by the
			result.
		</p>
	</Callout>
	<Callout kind="memory">
		<p>Coils choke the highs. Capacitors block <Abbr t="DC" />.</p>
	</Callout>
	<Drill title="Real parts at radio frequencies">
		<p>
			No part is perfect. Every capacitor has a little inductance in its leads, and every coil has a little capacitance between its turns. Above some
			frequency each one starts behaving like the other, which is why parts in <Abbr t="RF" /> circuits have very short leads.
		</p>
	</Drill>
	<Drill title="Why 2π?" level="rabbit">
		<p>
			A sine wave is a point going round a circle (you turned that wheel in <a href="/learn/ac-signals#sine">AC Signals</a>). One full turn is 2π
			in the maths of circles, so 2π<i>f</i> is how fast the wave turns. The faster it turns, the faster the current changes.
		</p>
	</Drill>
	<Check qid="rc-xl-calc" />
	<Check qid="rc-reactance-trend" />
</Block>

<Block id="lead-lag" title="Current ahead, current behind" gist="In a resistor, current and voltage keep in step. In a coil the current lags 90° behind; in a capacitor it leads by 90°." ref="§8.1.3, 8.2.4">
	<p>
		In <a href="/learn/ac-signals#phase">AC Signals</a> you saw two waves out of step: one <b>leads</b> when it peaks first, the other <b>lags</b>. 90°
		is a quarter of a cycle. Now look at the voltage across a part and the current through it:
	</p>
	<ul>
		<li><b>Resistor:</b> current and voltage are perfectly in step.</li>
		<li>
			<b>Coil:</b> the back <Abbr t="emf" /> holds the current back, so it peaks a quarter of a cycle <b>after</b> the voltage. The current
			<b>lags</b> by 90°.
		</li>
		<li>
			<b>Capacitor:</b> charge has to flow in before the voltage on the plates can build up, so the current peaks a quarter of a cycle
			<b>before</b> the voltage. The current <b>leads</b> by 90°.
		</li>
	</ul>
	<div class="pair">
		<figure class="fig col">{@html coilWaves}<figcaption>Coil: current lags</figcaption></figure>
		<figure class="fig col">{@html capWaves}<figcaption>Capacitor: current leads</figcaption></figure>
	</div>
	<p>
		The delay is a quarter of the period <i>T</i>. At 1 kHz one cycle takes 1 ms, so in a coil the current peaks 0.25 ms after the voltage. At 7 MHz
		the same quarter-cycle is only about 36 nanoseconds.
	</p>
	<Callout kind="analogy">
		<p>
			Trolley: your push (the voltage) is strongest first, and the trolley’s speed (the current) only catches up later: current lags. Bucket and
			hose: water flows fastest while the bucket is empty, and the level (the voltage) is highest only once the flow has stopped: current leads.
		</p>
	</Callout>
	<Callout kind="memory">
		<p>
			<b>CIVIL</b>: in a <b>C</b>apacitor, <b>I</b> leads <b>V</b>; <b>V</b> leads <b>I</b> in an inductor (<b>L</b>).
		</p>
	</Callout>
	<p>Coils and capacitors are mirror images of each other:</p>
	<table class="mini summary">
		<thead><tr><th></th><th>Coil (L)</th><th>Capacitor (C)</th></tr></thead>
		<tbody>
			<tr><th>Stores energy in</th><td>a magnetic field</td><td>an electric field</td></tr>
			<tr><th>Steady <Abbr t="DC" /></th><td>passes</td><td>blocks</td></tr>
			<tr><th>Reactance as f rises</th><td>rises</td><td>falls</td></tr>
			<tr><th>Current vs voltage</th><td>lags 90°</td><td>leads 90°</td></tr>
			<tr><th>In series</th><td>add up</td><td>shrink</td></tr>
		</tbody>
	</table>
	<Widget id="mystery-box" title="What’s in the box?" challenge="Identify all four boxes.">
		<MysteryBox />
	</Widget>
	<Callout kind="exam">
		<p>“The current leads the voltage” means capacitive. “The current lags the voltage” means inductive.</p>
	</Callout>
	<Drill title="A perfect coil or capacitor uses no power">
		<p>
			For a quarter of each cycle a coil (or capacitor) takes energy in and stores it in its field. In the next quarter it hands every bit of it back.
			On average nothing is used up, which is why reactance doesn’t make a part hot. Only resistance turns electrical energy into heat.
		</p>
	</Drill>
	<Check qid="rc-current-leads" />
	<Check qid="rc-phase-figure" />
</Block>

<Block id="resonance" title="Resonance and impedance" gist="Inductive and capacitive reactance pull opposite ways. At one frequency they cancel exactly: resonance, where only resistance is left." ref="§8.3">
	<p>
		Put a coil and a capacitor in series. The same current flows through both, but the coil’s voltage leads that current while the capacitor’s
		voltage lags it: the two voltages point opposite ways, so the reactances work <b>against</b> each other. The total reactance is the difference:
	</p>
	<Formula block tex={'X = X_L - X_C'} />
	<p>
		If the answer is positive, the coil wins and the circuit is <b>inductive</b>. If it is negative, the capacitor wins and it is <b>capacitive</b>.
		With the 2 µH coil (88 Ω) and the 100 pF capacitor (227 Ω) at 7 MHz: 88 − 227 = −139 Ω, so <b>139 Ω capacitive</b>. Antenna analysers show
		reactance with a sign in just this way: + for inductive, − for capacitive.
	</p>
	<h4>Resonance</h4>
	<p>
		As the frequency rises, <i>X</i><sub>L</sub> climbs and <i>X</i><sub>C</sub> falls. At exactly one frequency they are equal and cancel: the total
		reactance is zero. The circuit is <b>resonant</b>, and that frequency is its <b>resonant frequency</b>, <i>f</i><sub>res</sub>. In radio,
		“resonant” simply means <b>no reactance left</b>.
	</p>
	<p>
		<i>f</i><sub>res</sub> depends on <b>both</b> the inductance and the capacitance. More <i>L</i> or more <i>C</i> moves it <b>lower</b>; less
		moves it higher. Make either one four times bigger and the resonant frequency halves. Change the capacitor with a knob and you move the
		resonance: that is a radio’s tuning dial.
	</p>
	<Widget id="tuning-dial" title="Tune the dial" challenge="Complete all four missions.">
		<TuningDial />
	</Widget>
	<Callout kind="analogy">
		<p>
			A playground swing has its own natural rhythm. Push in time with it and small pushes build a big swing; push at any other rhythm and you fight
			it. A tuned circuit swaps energy back and forth between the coil’s magnetic field and the capacitor’s electric field, just as the swing trades
			height for speed.
		</p>
	</Callout>
	<Drill title="The resonance formula">
		<p>Combine the two reactance formulas, set them equal, and you get:</p>
		<Formula block tex={'f_{\\text{res}} = \\frac{1}{2\\pi\\sqrt{LC}}'} />
		<p>
			Example: 2 µH and 250 pF. <i>L</i> × <i>C</i> = 0.000 002 × 0.000 000 000 25 = 0.000 000 000 000 000 5. Its square root is about
			0.000 000 022 4. Times 2 × 3.14 gives 0.000 000 140 4, and 1 ÷ that ≈ 7 120 000 Hz, about <b>7.12 MHz</b>. Check: there, both reactances
			are about 89 Ω.
		</p>
		<p>
			Shortcut: with <i>L</i> in µH and <i>C</i> in pF, 1000 ÷ (2π√(<i>L</i> × <i>C</i>)) comes out directly in MHz: 1000 ÷ (6.28 × √500) ≈ 7.12.
		</p>
	</Drill>
	<h4>Tuning out reactance</h4>
	<p>
		The same idea fixes antennas. An antenna that is a bit short, say, shows some capacitive reactance. Add the same amount of <i>inductive</i>
		reactance in series and the two cancel: now it is resonant. If an antenna shows 40 Ω capacitive at 7.1 MHz, a coil with 40 Ω of reactance at
		7.1 MHz (about 0.9 µH) cancels it. An <Abbr t="ATU" /> does exactly this with adjustable coils and capacitors (automatic ones click as relays switch
		parts in and out). Why bother? A well-matched antenna lets the transmitter hand over as much of its power as possible, and less of it is lost
		warming up the cable on the way. A good match also needs the right resistance, and where you can, it is even better to make the antenna itself
		the right length.
	</p>
	<h4>Impedance</h4>
	<p>
		<b>Impedance</b>, symbol <i>Z</i>, is resistance and reactance taken together: the total opposition a circuit offers to <Abbr t="AC" />, in ohms.
	</p>
	<ul>
		<li>
			No reactance at all: the impedance is <b>purely resistive</b>. A circuit at resonance is like this, and so is a good dummy load. So is
			the <b>characteristic impedance</b> (Z₀) of coaxial cable: 50 Ω and purely resistive on every amateur band. What the radio actually sees also
			depends on the antenna at the far end (more in <a href="/learn/feedlines#impedance">Characteristic impedance</a>).
		</li>
		<li>
			Otherwise the impedance is <b>reactive</b>: <b>inductive</b> or <b>capacitive</b>, and it changes with frequency.
		</li>
		<li>Every real circuit has some resistance (wire, losses), so even at resonance the impedance is never exactly zero.</li>
	</ul>
	<Callout kind="exam">
		<p>Sign of the reactance: + means inductive, − means capacitive. Resonant means the reactance is zero and the impedance purely resistive.</p>
	</Callout>
	<Callout kind="ireland">
		<p>
			You don’t need to memorise the resonant-frequency formula for the exam, but you must know that <i>f</i><sub>res</sub> depends on both
			<i>L</i> and <i>C</i>. Writing impedance as one complex number, and working out its size, are outside the exam syllabus: they are in the
			rabbit hole below for the curious.
		</p>
	</Callout>
	<Drill title="Impedance as one number" level="rabbit">
		<p>Engineers write resistance and reactance together, with a <i>j</i> marking the reactance part:</p>
		<Formula block tex={'Z = R + jX \\qquad\\qquad |Z| = \\sqrt{R^2 + X^2}'} symbols={COMPLEX} />
		<p>
			For example 30 Ω of resistance with 40 Ω of inductive reactance is 30 + j40 Ω. Its size, |<i>Z</i>|, is √(900 + 1600) = 50 Ω. But that is
			<i>not</i> the same as a plain 50 Ω resistor: the reactance is still there, and current and voltage are still out of step.
		</p>
	</Drill>
	<Check qid="rc-res-trend" />
	<Check qid="rc-purely-resistive" />
	<Check qid="rc-antenna-reactance" label="Read the analyser" />
</Block>

<Block id="tuned-circuits" title="Acceptors and rejectors" gist="At resonance a series LC has very low impedance (acceptor) and a parallel LC very high (rejector). Where you connect it decides what gets through." ref="§8.4.1">
	<p>
		A coil and a capacitor working together are a <b>tuned circuit</b>, also called a resonant circuit or an <Abbr t="LC" /> circuit. There are two
		ways to wire them:
	</p>
	<div class="pair">
		<figure class="fig col">{@html seriesLC}<figcaption>Series <Abbr t="LC" /></figcaption></figure>
		<figure class="fig col">{@html parallelLC}<figcaption>Parallel <Abbr t="LC" /></figcaption></figure>
	</div>
	<p>
		<b>Series <Abbr t="LC" />:</b> at resonance the two reactances cancel and only a little resistance is left, so its impedance is <b>very low</b>.
		Below resonance the capacitor blocks; above it, the coil blocks. It lets its resonant frequency through, so it is called an <b>acceptor</b>.
	</p>
	<p>
		<b>Parallel <Abbr t="LC" />:</b> now there are two paths. Low frequencies sneak through the coil, high ones through the capacitor. But at
		resonance the energy just sloshes round the loop between the coil and the capacitor (a <b>tank circuit</b>) and almost no current is taken from
		outside. Its impedance is <b>very high</b>: it holds back its resonant frequency, so it is called a <b>rejector</b>.
	</p>
	<div class="pair">
		<figure class="fig col">{@html seriesZ}<figcaption>Series <Abbr t="LC" />: a dip at resonance</figcaption></figure>
		<figure class="fig col">{@html parallelZ}<figcaption>Parallel <Abbr t="LC" />: a peak at resonance</figcaption></figure>
	</div>
	<h4>Where it goes matters</h4>
	<p>
		In a circuit drawing the signal travels from the <b>source</b> along the top line to the <b>load</b> (a receiver, an antenna…), and comes back
		along the bottom line, the <b>return path</b> (often drawn as a chassis or ground symbol instead). A tuned circuit can sit:
	</p>
	<ul>
		<li><b>In series with the load</b>: in the signal path, so everything must pass through it.</li>
		<li>
			<b>Across the load</b> (in parallel): from the signal line to the return line. Here it is an escape route: whatever it lets through takes the
			<b>shortcut home</b> instead of reaching the load. So moving a tuned circuit across the line flips its job.
		</li>
	</ul>
	<p>
		Two words you will need: a circuit that lets one band through is a <b>band-pass</b> filter. One that stops one band and passes everything else is a <b>band-stop</b>
		filter; a very narrow band-stop is called a <b>notch</b>.
	</p>
	<Widget id="lc-bench" title="Where does the tuned circuit go?" challenge="Fill in all four cells of the table with every prediction right (you can clear it and try again).">
		<FilterBench set="tuned" />
	</Widget>
	<Callout kind="memory">
		<p>In the path: series <Abbr t="LC" /> accepts, parallel <Abbr t="LC" /> rejects. Across the path: swap them.</p>
	</Callout>
	<Callout kind="exam">
		<p>Trace the signal from the source to the load with your finger before you answer. Ask: at resonance, is this part a wire, a wall, or a shortcut home?</p>
	</Callout>
	<Drill title="Why a tank circuit draws almost nothing">
		<p>
			Inside a parallel <Abbr t="LC" /> at resonance, a large current swings back and forth between the coil and the capacitor, far bigger than the
			current feeding it from outside. The outside circuit only has to top up the small losses, so it sees a very high impedance.
		</p>
	</Drill>
	<Drill title="Traps in antennas" level="rabbit">
		<p>
			Some multiband antennas have parallel <Abbr t="LC" /> circuits built into their wires. On one band the “trap” blocks the signal, so the antenna
			acts short; on another band it lets the signal through to the rest of the wire. More in <a href="/learn/antennas#multiband">Off resonance,
			and many bands from one wire</a>.
		</p>
	</Drill>
	<Check qid="rc-lc-placement" />
	<Check qid="rc-acceptor-rejector" />
</Block>

<Block id="filters" title="Filters: four basic shapes" gist="Filters pass some frequencies and attenuate the rest: low-pass, high-pass, band-pass and band-stop. Build them from coils and capacitors, or in software." ref="§8.4.2, 8.4.2.2, 8.4.3">
	<p>
		A <b>filter</b> lets the frequencies you want through and <b>attenuates</b> (weakens) the rest. Radios are full of them. They let you hear one
		station instead of twenty, keep a transmitter’s <a href="/learn/ac-signals#harmonics">harmonics</a> off the air, stop a strong signal on another
		band from overloading a receiver, let two radios share one antenna, tame noise, and soften the edges of <Abbr t="CW" /> so it doesn’t click.
	</p>
	<p>
		A graph of how much signal gets through at each frequency is the filter’s <b>frequency response</b>. There are four basic shapes:
	</p>
	<div class="shapes">
		{#each SHAPES as s (s.k)}
			<figure class="fig">{@html s.svg}</figure>
		{/each}
	</div>
	<p>
		Real filters don’t cut off like a wall; their edges slope (more in the next block). To build one, remember the reactance trends. A coil in the
		signal path blocks high frequencies, and so does a capacitor across the path (it is a shortcut home for them): both make a <b>low-pass</b>
		filter. Swap them, a capacitor in the path or a coil across it, and you get a <b>high-pass</b>. A resistor can stand in for the coil: a resistor
		and a capacitor make an <Abbr t="RC" /> filter. Band-pass and band-stop filters come from the tuned circuits of the last block.
	</p>
	<p>
		Several parts are often combined. A <b>Pi</b> (Π) filter goes across, in line, across; a <b>T</b> filter goes in line, across, in line. Chaining
		(cascading) sections makes the edges steeper.
	</p>
	<div class="layouts">
		{#each LAYOUTS as l (l.name)}
			<figure class="fig col">{@html l.svg}<figcaption><b><AbbrText text={l.name} /></b> · {l.note}</figcaption></figure>
		{/each}
	</div>
	<Widget id="filter-bench" title="Build a filter" challenge="Complete all four missions.">
		<FilterBench set="shapes" />
	</Widget>
	<Callout kind="memory">
		<p>Capacitors across the line: low-pass. Capacitors along the line: high-pass.</p>
	</Callout>
	<Callout kind="tip">
		<p>Harmonics from your transmitter are always above the wanted frequency, so the cure is a low-pass filter at its output.</p>
	</Callout>
	<Callout kind="analogy">
		<p>
			A car-park height barrier is a low-pass filter: only low vehicles get in. A fairground “you must be this tall” sign is a high-pass filter.
		</p>
	</Callout>
	<h4>Digital filters</h4>
	<p>
		Once a signal has been turned into numbers (<a href="/learn/dsp-sdr#dsp"><AbbrText text="DSP" interactive={false} /></a>), a filter is just a calculation. There are two
		families:
	</p>
	<ul>
		<li>
			<b><Abbr t="IIR" /></b> filters feed some of their own earlier <i>outputs</i> back in. That feedback lets them imitate any classic
			coil-and-capacitor filter and make very sharp edges with little computing.
		</li>
		<li>
			<b><Abbr t="FIR" /></b> filters use no feedback, only recent inputs. They need more computing but give more freedom, for example filters that
			don’t smear the timing of a signal.
		</li>
	</ul>
	<p>
		Digital filters are only as good as the sampling and the chip, and they can’t do everything. A <Abbr t="DAC" />’s output is tiny, so filtering a
		transmitter’s full power needs real coils and capacitors. And a very strong signal just outside the band must be stopped by an analogue band-pass
		filter <i>before</i> the <Abbr t="ADC" />, or it overloads the converter before any software sees it. So an <a href="/learn/dsp-sdr#sdr"
			><AbbrText text="SDR" interactive={false} /></a
		> uses both: analogue filters for power and protection, digital ones for sharp, adjustable filtering.
	</p>
	<Callout kind="exam">
		<p>Find where the capacitors sit before you decide low-pass or high-pass.</p>
	</Callout>
	<Drill title="Why chain filter sections?">
		<p>
			Each section adds its own slope. Two identical sections one after the other roughly double the steepness of the edges, so the unwanted
			frequencies fall away faster.
		</p>
	</Drill>
	<Drill title="Infinite and finite, the names" level="rabbit">
		<p>
			Feed a single click into an <Abbr t="IIR" /> filter and, because of its feedback, the output in theory rings on for ever, fading like an echo in
			a cave: an infinite response. An <Abbr t="FIR" /> filter’s response stops after a fixed number of samples: a finite one.
		</p>
	</Drill>
	<Check qid="rc-filter-response" />
	<Check qid="rc-filter-circuit" />
	<Check qid="rc-iir-fir" label="Digital filters" />
</Block>

<Block id="q-factor" title="Bandwidth, Q and the quartz crystal" gist="Bandwidth is measured between the half-power points. Q = f ÷ B: the higher the Q, the narrower and sharper. Quartz crystals have huge Q." ref="§8.4.2.1, 8.4.4, 8.5">
	<p>
		The <b>bandwidth</b> of a tuned circuit or filter is the range of frequencies it lets through. Since the edges slope, we need to agree where they
		are: at the <b>half-power points</b>, where the power has fallen to half its peak. Power goes with voltage squared
		(<a href="/learn/electricity#power"><i>P</i> = <i>V</i>² ÷ <i>R</i></a>), so half the power means the voltage has fallen to 0.707 of its
		peak: the same 0.707 as in <a href="/learn/ac-signals#rms"><AbbrText text="rms" interactive={false} /></a>. Engineers call half power “3 <Abbr t="dB" /> down” (<Abbr t="dB" /> is short for
		<b>decibel</b>, a way of comparing two signal strengths; the <i>Decibels</i> module comes later), so this is also the <b>−3 <Abbr t="dB" /> bandwidth</b>,
		symbol <i>B</i>.
	</p>
	<div class="fig">{@html anatomy}</div>
	<p>
		The part a filter passes is its <b>passband</b>; the parts it stops are the <b>stopbands</b>; the slopes in between are the
		<b>transition bands</b>.
	</p>
	<h4>Q: how sharp?</h4>
	<p>
		The <b>Q factor</b> (Q for quality) says how sharp a resonance is. It is the resonant frequency divided by the bandwidth:
	</p>
	<Formula block tex={'Q = \\frac{f_{\\text{res}}}{B} \\qquad\\qquad B = \\frac{f_{\\text{res}}}{Q}'} symbols={QB} />
	<p>
		A circuit resonating at 7.1 MHz with a bandwidth of 71 kHz has Q = 7100 kHz ÷ 71 kHz = 100. Use the same unit for both. Q has no unit. High Q:
		narrow and sharp. Low Q: wide and gentle.
	</p>
	<p>
		Where does Q come from? From <b>losses</b>. A real coil’s wire has resistance, and capacitors lose a little too. The Q of a part is the size of
		its reactance divided by its loss resistance:
	</p>
	<Formula block tex={'Q = \\frac{X}{R}'} symbols={QXR} />
	<p>
		A coil with 300 Ω of reactance and 1.5 Ω of loss resistance has Q = 200. Less loss means higher Q, a narrower bandwidth, and a circuit that stores
		energy better and keeps ringing longer. Is high Q always best? No: narrow enough to shut out the neighbour, but not so narrow that it cuts off the
		edges of the signal you want.
	</p>
	<Callout kind="analogy">
		<p>Tap a good bell and it rings on and on: high Q. Tap a cardboard box and it just goes “thud”: low Q.</p>
	</Callout>
	<h4>The quartz crystal</h4>
	<p>
		A <b>quartz crystal</b> is a thin slice of quartz between two metal electrodes. Quartz is <b>piezo-electric</b>: squeeze it and a voltage appears;
		apply a voltage and it flexes. So it can be kept vibrating mechanically by an electric circuit, at its own very exact frequency, set by its size
		and how it was cut. It passes <Abbr t="AC" /> at that frequency and needs only a tiny current to keep going.
	</p>
	<figure class="fig sym-one">{@html crystalSym}<figcaption>Quartz crystal</figcaption></figure>
	<p>
		Electrically a crystal behaves like a tuned circuit with an enormous Q, in the tens of thousands or more. It can also vibrate on
		<b>overtones</b>: odd multiples (3rd, 5th, 7th…) of its basic frequency, its <b>fundamental</b>, much like the odd
		<a href="/learn/ac-signals#harmonics">harmonics</a> in a <a href="/learn/dsp-sdr#shapes">square wave</a>. Crystals make very sharp
		<b>crystal filters</b> and very stable <b>oscillators</b>.
	</p>
	<Callout kind="analogy">
		<p>
			A quartz watch has a tiny crystal vibrating 32 768 times a second. Halve that 15 times and you get exactly one tick per second.
		</p>
	</Callout>
	<Widget id="q-sharpener" title="Sharpen the tuned circuit" challenge="Complete all four missions.">
		<QSharpener />
	</Widget>
	<Callout kind="exam">
		<p>“Higher Q gives a wider bandwidth” is the classic wrong answer. It is the other way round.</p>
	</Callout>
	<Callout kind="memory">
		<p>Q up, bandwidth down.</p>
	</Callout>
	<Callout kind="tip">
		<p>Same units for <i>f</i> and <i>B</i>: 7.1 MHz = 7100 kHz.</p>
	</Callout>
	<Drill title="Shape factor">
		<p>
			Two filters can have the same bandwidth but very different sides. The <b>shape factor</b> compares the width where the signal is almost
			completely stopped (down to a millionth of the power, −60 <Abbr t="dB" />) with the width where it is only slightly reduced (down to a quarter, −6 <Abbr t="dB" />). The
			closer the ratio is to 1, the steeper the sides; about 2:1 is generally fine.
		</p>
	</Drill>
	<Drill title="The Q of a whole tuned circuit" level="rabbit">
		<p>A series tuned circuit loses energy in both its parts, so the lossier one sets the limit (usually the coil):</p>
		<Formula block tex={'\\frac{1}{Q} = \\frac{1}{Q_L} + \\frac{1}{Q_C}'} symbols={QPARTS} />
	</Drill>
	<Check qid="rc-q-bandwidth" />
	<Check qid="rc-q-bw-calc" />
	<Check qid="rc-crystal-overtone" />
</Block>

<Block id="oscillators" title="Oscillators" gist="An oscillator turns DC into AC at one frequency: an amplifier feeding its own output back through a tuned circuit or crystal." ref="§8.6–8.6.1">
	<p>
		Hold a microphone near its own loudspeaker and the system howls. The amplifier hears its own output, makes it bigger, hears that again… That is
		<b>positive feedback</b>, and tamed, it is how every <b>oscillator</b> works.
	</p>
	<p>An oscillator turns <Abbr t="DC" /> from a power supply into <Abbr t="AC" /> at one frequency. The recipe:</p>
	<ol>
		<li>An <b>amplifier</b>: a block that makes a signal bigger (<a href="/learn/components#amplifiers">What makes a good amplifier</a> shows how).</li>
		<li>Some of its output fed back to its input <b>in step</b>, so it adds to the signal instead of cancelling it.</li>
		<li><b>Enough gain</b> to make up for everything lost on the way round the loop.</li>
		<li>A <b>resonant filter</b> in the loop, an <Abbr t="LC" /> circuit or a crystal, so that only one frequency survives.</li>
	</ol>
	<p>
		A well-made <Abbr t="LC" /> or crystal oscillator gives a clean <b>sine wave</b>; other kinds make different repeating shapes, such as
		<a href="/learn/dsp-sdr#shapes">square waves</a>. Some run at audio frequencies (<Abbr t="AF" />), from tens of hertz up, that you could hear
		through a loudspeaker; others at radio frequencies (<Abbr t="RF" />), right up to gigahertz.
	</p>
	<p>
		An <b><Abbr t="LC" /> oscillator</b> drifts: as it warms up, its coil and capacitor change very slightly, and so does the frequency. A <b>crystal
		oscillator</b> stays almost exactly put. That is why most <Abbr t="RF" /> oscillators, and the clocks in every computer, <Abbr t="SDR" /> and
		<a href="/learn/dsp-sdr#dac"><AbbrText text="DDS" interactive={false} /></a> chip, use crystals. The filter can also pick an overtone: an overtone crystal oscillator runs on its
		crystal’s 3rd or 5th overtone to reach higher frequencies.
	</p>
	<Widget id="oscillator-lab" title="Make it oscillate" challenge="Complete all four missions.">
		<OscillatorLab />
	</Widget>
	<h4>Oscillators in a radio</h4>
	<div class="scroll">
		<table class="oscs">
			<thead><tr><th>Name</th><th>Job</th></tr></thead>
			<tbody>
				<tr>
					<td><b>Carrier (master) oscillator</b></td>
					<td>
						Makes a transmitter’s <a href="/learn/ac-signals#carrier">carrier</a> and runs all the time. A <Abbr t="CW" /> transmitter keys a later
						stage to switch the carrier on and off, never the oscillator itself (see <a href="/learn/transmitters#cw-tx"><AbbrText text="The CW transmitter" interactive={false} /></a>). For
						voice or data the carrier is modulated (<a href="/learn/modulation#riding">Putting information on a carrier</a>).
					</td>
				</tr>
				<tr>
					<td><b><Abbr t="VFO" /></b>, variable frequency oscillator</td>
					<td>Lets you tune across a band. The main tuning knob itself is often called “the <Abbr t="VFO" />”.</td>
				</tr>
				<tr>
					<td><b><Abbr t="LO" /></b>, local oscillator</td>
					<td>Inside a receiver: mixed with the incoming signal to shift it to another frequency where it is easier to filter and amplify.</td>
				</tr>
				<tr>
					<td><b><Abbr t="BFO" /></b>, beat frequency oscillator</td>
					<td>
						A <Abbr t="CW" /> signal is just a carrier switching on and off, which is silent on its own. The <Abbr t="BFO" /> adds a nearby frequency inside the
						receiver (at its <Abbr t="IF" />), and the two beat together into a tone you can hear.
					</td>
				</tr>
				<tr>
					<td><b><Abbr t="CIO" /></b>, carrier insertion oscillator</td>
					<td><Abbr t="SSB" /> is sent without its carrier. The receiver puts a stand-in carrier back so the speech makes sense.</td>
				</tr>
			</tbody>
		</table>
	</div>
	<Callout kind="memory">
		<p>
			<b>B</b>FO <b>b</b>eats <Abbr t="CW" /> into a tone. <b>C</b>IO puts the <b>c</b>arrier back for <Abbr t="SSB" />. <b>V</b>FO <b>v</b>aries.
			<b><Abbr t="LO" /></b> is the <b>l</b>ocal one inside the receiver.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>Expect “which oscillator does this job?” questions. Learn the five names in the table and one job for each.</p>
	</Callout>
	<Drill title="Oscillating by accident">
		<p>
			Any amplifier with a little stray feedback, through wiring that runs too close or a badly grounded case, can start oscillating when nobody
			wanted it to. This <b>parasitic oscillation</b> can radiate signals on frequencies you never meant to transmit on, which is one reason careful
			construction and screening matter.
		</p>
	</Drill>
	<p class="small muted">
		Oscillators are why it is called <Abbr t="CW" />, continuous wave: the story is in <a href="/learn/modulation#cw"><AbbrText text="CW: on, off, and key clicks" interactive={false} /></a>.
	</p>
	<Check qid="rc-osc-recipe" />
	<Check qid="rc-osc-jobs" />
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
	.fig.col {
		flex-direction: column;
		align-items: center;
		gap: 0.3rem;
		margin: 0;
	}
	figcaption {
		font-size: 0.85rem;
		color: var(--ink-2);
		text-align: center;
	}
	.syms {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.6rem;
		margin: 0.75rem 0;
	}
	.syms :global(svg) {
		max-width: 100%;
		height: auto;
	}
	.syms figure,
	.sym-one {
		margin: 0;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.5rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.25rem;
	}
	.sym-one {
		max-width: 12rem;
		margin: 0.75rem auto;
	}
	.pair,
	.layouts {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
		margin: 0.75rem 0;
	}
	.shapes {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.5rem;
		margin: 0.75rem 0;
	}
	.shapes .fig {
		margin: 0;
		padding: 0.4rem;
	}
	.examples {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
		margin: 0.75rem 0;
	}
	.example {
		padding: 0.75rem 0.9rem;
	}
	.example p {
		margin: 0 0 0.3rem;
	}
	.mini {
		font-size: 0.9rem;
		margin: 0.75rem 0;
	}
	.mini td,
	.mini th {
		text-align: center;
		padding: 0.25rem 0.6rem;
	}
	.mini tbody th {
		text-align: left;
	}
	.scroll {
		overflow-x: auto;
	}
	.dielectrics,
	.oscs {
		font-size: 0.9rem;
	}
	.dielectrics td,
	.oscs td {
		vertical-align: top;
	}
	@media (max-width: 640px) {
		.pair,
		.layouts,
		.examples {
			grid-template-columns: 1fr;
		}
		.shapes {
			grid-template-columns: 1fr 1fr;
		}
		.syms {
			gap: 0.4rem;
		}
		.syms figure {
			padding: 0.4rem 0.25rem;
		}
	}
</style>
