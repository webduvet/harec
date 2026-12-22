<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import FieldZones from '#lib/widgets/antennas/FieldZones.svelte';
	import HalfWaveProbe from '#lib/widgets/antennas/HalfWaveProbe.svelte';
	import PatternLab from '#lib/widgets/antennas/PatternLab.svelte';
	import WireCutter from '#lib/widgets/antennas/WireCutter.svelte';
	import YagiRotator from '#lib/widgets/antennas/YagiRotator.svelte';
	import GainSqueeze from '#lib/widgets/antennas/GainSqueeze.svelte';
	import StationBuilder from '#lib/widgets/antennas/StationBuilder.svelte';
	import {
		captureSvg,
		centreFedSvg,
		dishSvg,
		efhwSvg,
		foldedSvg,
		groundPlanePatternSvgs,
		groundPlaneSvg,
		hornSvg,
		polarisationSvg,
		trapSvg,
		yagiHeightSvg,
		yagiSvg
	} from '#lib/antennas/antennas-draw';
	import { DBW_TABLE } from '#lib/antennas/antennas-model';

	const F_MHZ = { sym: 'f', name: 'Frequency', unit: 'megahertz (MHz)' };
	const HALF = {
		ell_free: { sym: 'ℓ free', name: 'Half a wavelength in free space', unit: 'metres (m)' },
		ell: { sym: 'ℓ', name: 'Length to cut the whole half-wave wire (both legs together)', unit: 'metres (m)' },
		lambda: { sym: 'λ (lambda)', name: 'Wavelength', unit: 'metres (m)' },
		f: F_MHZ
	};
	const QUARTER = { ell: { sym: 'ℓ', name: 'Length of the vertical element', unit: 'metres (m)' }, f: F_MHZ };
	const FB = {
		'F/B': { sym: 'F/B', name: 'Front-to-back ratio: how much stronger the front is than the back', unit: 'decibels (dB)' },
		G_front: { sym: 'G front', name: 'Gain (or signal level) towards the front', unit: 'dBi, or dB on a plot' },
		G_back: { sym: 'G back', name: 'Gain (or signal level) towards the back', unit: 'dBi, or dB on a plot' }
	};
	const GAIN = {
		G: { sym: 'G', name: 'Gain, as a plain ratio', unit: 'no unit' },
		eta: { sym: 'η (eta)', name: 'Efficiency: the share of the power fed in that is radiated', unit: 'a fraction (0.4 means 40 %)' },
		D: { sym: 'D', name: 'Directivity, as a plain ratio', unit: 'no unit' },
		P_rad: { sym: 'P rad', name: 'Power radiated as radio waves', unit: 'watts (W)' },
		P_in: { sym: 'P in', name: 'Power fed into the antenna', unit: 'watts (W)' }
	};
	const CHAIN = {
		P_TX: { sym: 'P TX', name: 'Transmitter output power', unit: 'dBW' },
		G_amp: { sym: 'G amp', name: 'Amplifier gain (0 if there is no amplifier)', unit: 'decibels (dB)' },
		L_cable: { sym: 'L cable', name: 'Feeder loss, plus any other losses before the antenna', unit: 'decibels (dB)' }
	};

	const centreFed = centreFedSvg();
	const efhw = efhwSvg();
	const folded = foldedSvg();
	const trap = trapSvg();
	const groundPlane = groundPlaneSvg();
	const [gpElevation, gpAzimuth] = groundPlanePatternSvgs();
	const yagi = yagiSvg({ elements: 4, labels: true, aria: 'A four-element Yagi seen from above: reflector at the back, then the driven element fed by the coax, then two directors. The beam points towards the directors.' });
	const yagiHeight = yagiHeightSvg();
	const dish = dishSvg();
	const horn = hornSvg();
	const capture = captureSvg();
	const polarisation = polarisationSvg();
	const fmtW = (w: number) => (w >= 1000 ? `${w / 1000} kW` : `${w} W`);
</script>

<Block
	id="wire-to-wave"
	title="From wire to wave: near and far fields"
	gist="RF current sloshing in a wire makes fields. Close in they stay tied to the antenna; from about one wavelength out they break free and travel as a radio wave."
	ref="§15, 15.1–15.2"
>
	<p>
		People call it an antenna, an aerial or a radiator. Whatever the word, no other part of a station does more to decide who hears you. A great
		radio on a poor antenna sounds poor; a simple radio on a good antenna can work the world. An antenna works both ways. When you transmit, it turns the
		<Abbr t="RF" /> current from the feeder into a radio wave. When you receive, a passing wave pushes a tiny <Abbr t="RF" /> current back into it.
	</p>
	<p>
		You met the launch in <a href="/learn/radio-waves#launch">Radio waves</a>: the transmitter shoves the wire’s electrons back and forth
		millions of times a second. They are always speeding up, slowing down and turning round, and charges that change speed or direction shed
		energy as an electromagnetic wave. A steady <Abbr t="DC" /> current would not. Now let’s look at what happens around the wire.
	</p>
	<Callout kind="analogy" title="A paddle in a pond">
		<p>
			Wiggle a paddle in a pond. Right next to it the water just heaves back and forth with the paddle, and most of it falls back each stroke.
			A little further out, ripples have broken loose. They roll away on their own and keep going after you stop. The heaving water is the
			near field; the ripples are the far field.
		</p>
	</Callout>
	<p>There are three regions, one after the other as you walk away from the wire:</p>
	<table class="feel">
		<thead><tr><th>Region</th><th>What goes on there</th></tr></thead>
		<tbody>
			<tr>
				<td><b>Reactive near field</b><br /><span class="small muted">also called the induction field</span></td>
				<td>
					Right around the wire. The energy is mostly <i>parked</i>: it flows out and back into the antenna every cycle. The electric and
					magnetic parts don’t keep in step here: one spot is mostly electric, the next mostly magnetic, and measuring one won’t tell you the
					other. Metal here (gutters, house wiring, another antenna)
					couples to it: it can detune the antenna, bend its pattern and pick up interference. A Yagi beam uses this on purpose, as you’ll see.
				</td>
			</tr>
			<tr>
				<td><b>Radiating near field</b><br /><span class="small muted">also called the intermediate field, or the Fresnel region</span></td>
				<td>The hand-over zone. The parked fields fade fast and the travelling wave takes over.</td>
			</tr>
			<tr>
				<td><b>Far field</b><br /><span class="small muted">also called the Fraunhofer region; it goes on for ever</span></td>
				<td>
					The wave is fully formed: electric and magnetic fields at right angles, in a fixed ratio, moving at the speed of light (<a
						href="/learn/radio-waves#em-wave">as you saw before</a>). The wavefront is a growing sphere that no longer “remembers” the shape of the
					antenna. This is what other stations receive.
				</td>
			</tr>
		</tbody>
	</table>
	<p>
		How far is “near”? It depends on the wavelength λ (<a href="/learn/ac-signals#wavelength">λ = 300 ÷ f</a>, with f in MHz). For a half-wave
		dipole on its own band, a good rule of thumb is: reactive near field out to somewhere between <b>λ/4 and λ/2</b>, radiating near field out to
		about <b>λ</b>, far field beyond. On 7.1 MHz, λ is about 42 m: the reactive near field ends 11 to 21 m out and the far field starts about
		42 m away, so your whole garden is “near”. On 145 MHz, λ is about 2 m and the far field starts across the room.
	</p>
	<p>
		Distance changes the two kinds of field very differently. In the far field, double your distance and the field strength (in volts per
		metre) <b>halves</b>: <a href="/learn/radio-waves#field-strength">the rule you already know</a>. The reactive field drops to <b>a quarter, or
		even less</b>, for each doubling. That is why it only matters close in.
	</p>
	<Widget id="field-zones" title="Where does the wave break free?" challenge="Complete all four missions.">
		<FieldZones />
	</Widget>
	<p>Why should you care where the boundaries are?</p>
	<ul>
		<li><b>Safety.</b> Right next to the wire the fields peak, and their tangled shape makes a field meter hard to trust there.</li>
		<li><b>Interference.</b> A computer or the house wiring inside the near field picks up far more of your signal.</li>
		<li><b>Performance.</b> Metal in the near field upsets the antenna’s tuning and pattern.</li>
	</ul>
	<p class="small muted">
		The rule of thumb is for a half-wave dipole. Other antennas, and the same wire used on a higher band, have different boundaries.
	</p>
	<Callout kind="warn">
		<p>
			As a rule of thumb, put antennas where people can’t wander into the reactive near field while you transmit. The Safety module, later,
			covers exposure limits properly.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>
			Know the three regions in order (reactive near field, radiating near field, far field) and the dipole rule of thumb: reactive to λ/4–λ/2,
			radiating to about λ, far field beyond. Far field: twice the distance, half the field strength. Their other names come up too: induction
			field (reactive near), intermediate field or Fresnel region (radiating near), Fraunhofer region (far).
		</p>
	</Callout>
	<Drill title="Near-field radio in your pocket">
		<p>
			Contactless bank cards, tap-to-pay phones and many other <Abbr t="RFID" /> tags work only close to the reader, often just a few
			centimetres. That is deliberate: they use the near field, which fades so fast that a thief a few metres away hears almost nothing.
		</p>
	</Drill>
	<Check qid="an-near-field-public" />
	<Check qid="an-doubling" />
</Block>

<Block
	id="half-wave"
	title="The half-wave antenna"
	gist="A wire half a wavelength long resonates. Current peaks in the middle and voltage at the ends, so the impedance is low at the centre and very high at the ends."
	ref="§15.3, 15.7"
>
	<p>
		The <b>feed point</b> is where the feed line connects to the antenna. The ratio of <Abbr t="RF" /> voltage to <Abbr t="RF" /> current there is the antenna’s
		<b>feed-point impedance</b>, a lot like R = V ÷ I from <a href="/learn/electricity#ohms-law">Ohm’s law</a>. It is set by the antenna itself
		(its shape, the frequency and where you connect), not by the transmitter or the coax. The happiest case is when it equals the coax’s
		impedance, 50 Ω: then all the power goes in and nothing bounces back (<a href="/learn/feedlines#standing-waves">standing waves</a>).
		The further it is from that, the more you need a matching device, which comes up in the next few sections.
	</p>
	<p>
		The simplest antenna is a wire <b>half a wavelength</b> long. A wire that long <b>resonates</b>: it “rings” at that frequency, the way a
		bottle sings one note when you blow across it. At resonance the feed point is pure resistance, with no reactance (<a
			href="/learn/resonance#reactance">the coil-and-capacitor kind of opposition</a>), and that is easy to match.
	</p>
	<Callout kind="analogy" title="A crowd sloshing along a corridor">
		<p>
			Picture the electrons as a crowd rushing from one end of a corridor to the other and back. In the middle they stream past fastest (big
			current) but are never squashed. At the ends they can’t go any further: they pile up and get squeezed (big voltage), then rush back. Half
			a cycle later the crowd is piled at the other end, so the two ends always have opposite polarity.
		</p>
	</Callout>
	<p>So along a half-wave wire:</p>
	<ul>
		<li><b>Current is highest in the centre</b> and almost zero at the ends.</li>
		<li><b>Voltage is highest at the ends</b> and almost zero in the centre.</li>
	</ul>
	<p>
		Impedance follows. In the middle the voltage is low and the current high, so the impedance is low: about <b>73–74 Ω</b> for a dipole in
		free space. At the ends the voltage is high and the current tiny, so the impedance is <b>thousands of ohms</b>.
	</p>
	<Widget id="half-wave-probe" title="Probe a half-wave wire" challenge="Complete all three missions.">
		<HalfWaveProbe />
	</Widget>
	<Callout kind="memory">
		<p><b>Voltage at the ends, current in the centre.</b></p>
	</Callout>
	<Callout kind="warn">
		<p>
			Never touch the end of a wire antenna while anyone could transmit. The <Abbr t="RF" /> voltage there can be hundreds or thousands of volts and give a
			nasty <Abbr t="RF" /> burn.
		</p>
	</Callout>
	<h3>How long is half a wave?</h3>
	<p>
		From λ = 300 ÷ f, half a wavelength is 150 ÷ f metres, with f in MHz. A real wire resonates when it is a little shorter than that, and two
		things pull it short. First, the end insulators and supports add a little capacitance at each end, so the wire behaves as if it were longer
		than it is: allow about 5 % for this <b>end effect</b> (× 0.95). Second, a wave travels slightly slower along a real wire than through
		space, especially an insulated one. Its velocity factor (0.95 to 0.99, like the one you met in
		<a href="/learn/feedlines#velocity">feed lines</a>) shortens it a touch more. For bare wire the end effect is the big one, so the everyday
		rule is simple: cut it <b>about 5 % shorter</b>.
	</p>
	<Formula block tex={'\\ell_{\\text{free}} = \\frac{\\lambda}{2} = \\frac{150}{f}'} symbols={HALF} label="f in MHz, length in metres" />
	<Formula block tex={'\\ell \\approx 0.95 \\times \\frac{150}{f}'} symbols={HALF} label="f in MHz, length in metres" />
	<div class="examples">
		<div class="card">
			<p><b>7.1 MHz</b></p>
			<p class="mono small">150 ÷ 7.1 = 21.1 m</p>
			<p class="mono small">21.1 × 0.95 ≈ 20 m of wire</p>
		</div>
		<div class="card">
			<p><b>145 MHz</b></p>
			<p class="mono small">150 ÷ 145 = 1.03 m</p>
			<p class="mono small">1.03 × 0.95 ≈ 98 cm</p>
		</div>
	</div>
	<p>
		Then trim it once it’s up. Whatever is near a real antenna, and how its ends are fixed, nudges the resonance, so the last few centimetres
		are always found by measuring.
	</p>
	<Callout kind="tip">
		<p>Cut the wire a little long, then trim. You can always shorten a wire; you can’t un-cut it.</p>
	</Callout>
	<Callout kind="exam">
		<p>A “40 m dipole” is about 20 m long: the band name is the wavelength, and the antenna is half of it.</p>
	</Callout>
	<Drill title="Why not exactly zero at the ends?">
		<p>
			The wire has some resistance, and a little current leaks into the end insulators (they act like tiny capacitors). So the current at the
			ends is small but not zero, and the voltage in the centre is low but not zero.
		</p>
	</Drill>
	<Drill title="Height changes the impedance">
		<p>
			The 73–74 Ω figure is for a dipole far from anything. Real ground reflects part of the wave back at the wire, nudging the impedance up or down with
			height. At ordinary heights expect 40 to 70 Ω, and a wire hung very low (under about a fifth of a wavelength) reads well below the free-space
			figure. A small mismatch to 50 Ω coax is nothing to worry about.
		</p>
	</Drill>
	<Check qid="an-hw-voltage-ends" />
	<Check qid="an-hw-length" />
</Block>

<Block
	id="patterns"
	title="Radiation patterns and polarisation"
	gist="A pattern shows where an antenna sends, and hears, best. A horizontal dipole fires broadside to its wire, about 30° up when it is half a wavelength high."
	ref="§15.5, 15.5.1, 15.6, 15.8.1, 15.8.2"
>
	<p>
		Imagine a tiny star alone in empty space, shining equally in every direction. An antenna like that, a single point whose pattern is a
		perfect sphere, is called <b>isotropic</b>. It can’t be built, but it is the yardstick every real antenna is compared with.
	</p>
	<p>
		Real antennas send more in some directions than others. Their <b>radiation pattern</b> shows how much, always measured in the far field.
		And the pattern works both ways: an antenna <b>hears best in the same directions it transmits best</b>.
	</p>
	<p>A pattern is a 3-D shape, so we draw two flat slices of it (each bulge you see in a slice is called a <b>lobe</b>):</p>
	<ul>
		<li><b>Azimuth plot</b>: the horizontal plane, seen from above like a map. Which compass directions?</li>
		<li><b>Elevation plot</b>: the vertical plane, seen from the side. How high above the horizon (0°) towards straight up (90°)?</li>
	</ul>
	<p>
		The rings are in decibels below the strongest direction (<a href="/learn/decibels#three-and-ten">−3 dB is half the power, −10 dB a
		tenth</a>), so the outer 0 <Abbr t="dB" /> ring is the antenna’s best direction.
	</p>
	<Callout kind="analogy" title="An inner tube on a stick">
		<p>
			A dipole’s pattern is like an inflated inner tube slipped over the wire: fat out to the sides, nothing out through the hole along the wire.
			So a dipole is strongest <b>broadside</b>, at right angles to the wire, and weakest off its ends. A wire running east–west sends best to the
			north and south.
		</p>
	</Callout>
	<p>
		The ground changes the side view. It acts like a mirror, so the height of the antenna matters. A horizontal dipole half a wavelength (λ/2)
		up sends its strongest signal about <b>30° above the horizon</b>, and nothing straight up. At λ/4 most of it goes straight up, which is good
		for nearby stations but poor for long distance. At λ there’s a low lobe near <b>15°</b> and a higher one about 45–50° up, with a gap at 30°. Low angles
		matter because a wave that leaves at a shallow angle comes back to Earth much further away (more on that in Propagation).
	</p>
	<Widget id="pattern-lab" title="Read a radiation pattern" challenge="Complete all four missions.">
		<PatternLab />
	</Widget>
	<h3>Polarisation</h3>
	<p>
		<a href="/learn/radio-waves#polarisation">Polarisation</a> is the direction of the wave’s electric field, and for a wire antenna it follows the
		wire. A horizontal wire sends <b>horizontally polarised</b> waves; a vertical one, vertically polarised waves. It has nothing to do with the
		frequency.
	</p>
	<div class="fig">{@html polarisation}</div>
	<Callout kind="analogy" title="Polarised sunglasses">
		<p>
			Hold two polarised lenses in line and you can see through both. Turn one at right angles and the view goes dark. Two antennas at right
			angles to each other are the same: most of the signal is lost.
		</p>
	</Callout>
	<p>
		On <Abbr t="VHF" /> and <Abbr t="UHF" /> paths that go in a straight line, match the other station: most <Abbr t="FM" /> mobile and handheld
		work is vertical. On <Abbr t="HF" />, signals that bounce off the ionosphere arrive twisted (a changing mix of horizontal and vertical), so
		the antenna’s orientation matters much less.
	</p>
	<p>
		Stand a dipole upright and you have a <b>vertical dipole</b>: the same inner tube, now lying flat. It sends equally in every compass
		direction (<b>omnidirectional</b>) and strongest towards the horizon, which suits long distances. A vertical is equal all round the
		compass, but that does not make it isotropic: it still sends little straight up.
	</p>
	<Callout kind="exam">
		<p>
			Dipole: strongest broadside, weakest off the ends. Azimuth plot = horizontal plane, elevation plot = vertical plane. Polarisation follows the
			element: horizontal element, horizontal polarisation.
		</p>
	</Callout>
	<Drill title="How are these plots made?">
		<p>
			Free antenna-modelling programs, most built on the <Abbr t="NEC" />, calculate patterns, gain and impedance from a description of the wires.
			Amateurs use them to try out an antenna before climbing a ladder.
		</p>
	</Drill>
	<Drill title="Why exactly 30°?" level="rabbit">
		<p>
			The ground’s reflection acts like a second, upside-down antenna below the real one. At λ/2 high, the reflected wave arrives straight up
			exactly out of step with the direct wave and cancels it. At 30° the two paths differ by just enough to arrive in step and add (<a
				href="/learn/ac-signals#phase">phase</a> again).
		</p>
	</Drill>
	<Check qid="an-dipole-broadside" />
	<Check qid="an-polarisation" />
</Block>

<Block
	id="dipole-family"
	title="Feeding a half-wave: centre, end or folded"
	gist="The same half-wave wire can be fed in the middle (about 70 Ω, with a balun), at one end (thousands of ohms, through a transformer) or folded (about 300 Ω)."
	ref="§15.4, 15.8, 15.10, 15.11"
>
	<p>
		Antennas can be made of anything that conducts; copper wire and aluminium tube are favourites. <Abbr t="RF" /> current flows only in a thin skin at the
		surface of a conductor (the <b>skin effect</b> from <a href="/learn/feedlines#coax">Coax, connectors and waveguide</a>), so a hollow tube works as well as a solid rod, and it’s lighter and stiffer.
	</p>
	<h3>Centre-fed dipole</h3>
	<p>
		Two quarter-wave legs, fed in the middle where the impedance is low (30 to 80 Ω, depending on height). Use 50 Ω coax with a
		<b>1:1 choke balun</b> at the feed point, which keeps <Abbr t="RF" /> off the outside of the coax (<a href="/learn/feedlines#baluns">baluns</a>). You
		can also feed it with twin line cut to a length that happens to give a good match on one band.
	</p>
	<div class="fig">{@html centreFed}</div>
	<h3>End-fed half-wave</h3>
	<p>
		Feed the same wire at one end and that end can come right to the house. But the end is the high-voltage point: a few thousand ohms. An
		<b><Abbr t="EFHW" /></b> therefore uses a high-ratio transformer, typically a <b>49:1 unun</b>, to bring that down to suit 50 Ω coax
		(2450 Ω ÷ 49 = 50 Ω). It may also need an <Abbr t="RF" /> earth on the transformer (a ground rod, or a short “counterpoise” wire that stands
		in for the earth), and with a fixed transformer like this an <Abbr t="ATU" /> is usually needed too. Strung horizontally its pattern is much like a dipole’s; bent, it is rounder.
	</p>
	<div class="fig">{@html efhw}</div>
	<Callout kind="analogy" title="A bicycle’s low gear">
		<p>
			A low gear trades lots of fast pedal turns for strong, slow pushes on the wheel. The transformer trades the coax’s low voltage and big
			current for the high voltage and small current that the end of the wire wants.
		</p>
	</Callout>
	<p class="small muted">
		A 9:1 unun is a different job: it suits a “random-length” wire rather than a true half-wave, and needs an <Abbr t="ATU" />.
	</p>
	<Callout kind="warn">
		<p>
			The ends of any half-wave antenna carry the strongest electric field. An end-fed’s feed end near the shack can upset computers and
			cables: an <Abbr t="EMC" /> problem. Keep the transformer and both ends well away from the house, and keep the ends <b>at least 2.4 m out of
			reach</b> of people and animals.
		</p>
	</Callout>
	<h3>Folded dipole</h3>
	<p>
		Add a second half-wave conductor alongside the first and join them at both ends. The pattern is the same as a dipole’s, but the feed-point
		impedance is about <b>300 Ω</b> (four times as much), which suits 300 Ω ribbon or ladder line. That figure isn’t fixed: make one conductor
		thicker than the other, change the gap between them, or add a third conductor, and the impedance moves. Its other gift is a wider <b>bandwidth</b>:
		the range of frequencies the antenna covers with an acceptable match. As you tune away from resonance its <Abbr t="SWR" /> rises more slowly.
		Folded dipoles in tubing are popular on <Abbr t="VHF" /> and <Abbr t="UHF" />. They don’t work well on harmonics.
	</p>
	<div class="fig">{@html folded}</div>
	<Callout kind="exam">
		<p>Centre ≈ 70 Ω (balun and coax). End ≈ thousands of ohms (49:1 transformer). Folded ≈ 300 Ω, with a wider bandwidth.</p>
	</Callout>
	<Drill title="How thin is the skin?">
		<p>
			At 14 MHz most of the current in a copper wire flows in the outer couple of hundredths of a millimetre. The higher the frequency, the
			thinner the skin, which is why silver-plated and thick conductors are used at <Abbr t="VHF" /> and above.
		</p>
	</Drill>
	<Drill title="Narrow on purpose: the small magnetic loop">
		<p>
			A small transmitting loop, a metre or so across, has such a narrow bandwidth that you retune it every time you move a few kilohertz. The
			upside: it ignores a lot of noise just outside that tiny window.
		</p>
	</Drill>
	<Check qid="an-efhw-transformer" />
	<Check qid="an-dipole-balun" />
</Block>

<Block
	id="multiband"
	title="Off resonance, and many bands from one wire"
	gist="Off resonance a wire adds reactance: capacitive if too short, inductive if too long. It still radiates well; an ATU, a clever feeder or traps let one antenna cover many bands."
	ref="§15.9, 15.12"
>
	<p>Use a half-wave wire a little away from its resonant frequency and reactance appears alongside the resistance:</p>
	<ul>
		<li>wire a little <b>too short</b> → resistance plus <b>capacitive</b> reactance;</li>
		<li>wire a little <b>too long</b> → resistance plus <b>inductive</b> reactance.</li>
	</ul>
	<Callout kind="memory">
		<p><b>L for Long</b>: L is also inductance’s letter. Short is the other one, capacitive.</p>
	</Callout>
	<p>
		Resonance is exact at one frequency only, so no antenna is resonant across a whole band. That’s fine: <b>being resonant doesn’t make a wire
		radiate any better</b>. Whatever power reaches a wire that is a bit too long or too short, it sends out just the same. Resonance only makes
		the matching easy. A small mismatch needs nothing at all. A big one can upset a modern transmitter, which wants close to 50 Ω, and wastes
		power in a long, lossy feeder; that’s when you add an <Abbr t="ATU" /> or a transformer.
	</p>
	<Callout kind="tip">
		<p>
			An <Abbr t="ATU" /> at the radio makes the <i>transmitter</i> see 50 Ω. It doesn’t change the antenna, and it doesn’t remove the mismatch on the feeder
			(<a href="/learn/feedlines#atu">more on tuning units</a>).
		</p>
	</Callout>
	<Widget id="wire-cutter" title="Cut it to resonance" challenge="Complete all four missions.">
		<WireCutter />
	</Widget>
	<h3>Harmonics: free extra bands, sometimes</h3>
	<p>
		A half-wave dipole is also close to resonance at <b>3 times</b> (and 5 times) its frequency, with a similar, easy impedance: a 7.05 MHz
		dipole works on 21.15 MHz. At <b>2 times</b> (and 4 times) it is “resonant” again, with no reactance, but its resistance is <b>thousands of
		ohms</b>, which is hard to match: the same dipole on 14.1 MHz is a poor fit for coax. (<a href="/learn/ac-signals#harmonics">Harmonics</a>
		are whole-number multiples of a frequency.)
	</p>
	<h3>One wire, many bands</h3>
	<ul>
		<li>
			<b>Doublet and <Abbr t="ATU" />.</b> A plain dipole that you also use on bands where it isn’t resonant is often called a <b>doublet</b>. Cut one to about half a
			wave on your lowest band (40 m of wire for 3.6 MHz), feed it with <a href="/learn/feedlines#twin-line">ladder line</a> into an <Abbr t="ATU" />, and it
			works on 7, 10 and 14 MHz too. Its pattern changes from band to band.
		</li>
		<li>
			<b><Abbr t="G5RV" />-type.</b> A dipole fed through a length of parallel line that works as an impedance transformer, then coax. On several
			<Abbr t="HF" /> bands its <Abbr t="SWR" /> stays below about 4:1 even without an <Abbr t="ATU" />, though a radio may still turn its power
			down at that level. With an <Abbr t="ATU" /> in the shack it covers most of the <Abbr t="HF" /> bands.
		</li>
		<li>
			<b>Trap dipole.</b> Each leg has a <b>trap</b>: a coil and a capacitor in parallel, tuned to the higher band (<a
				href="/learn/resonance#tuned-circuits">a parallel tuned circuit</a>). On the higher band the traps block the signal, so only the inner
			section, a half-wave for that band, works. On the lower band they let it through and the whole wire works.
		</li>
	</ul>
	<div class="fig">{@html trap}</div>
	<Callout kind="analogy" title="A doorman">
		<p>A trap is a doorman who stops one frequency at the door and waves every other one through.</p>
	</Callout>
	<p>
		One twist: below their tuned frequency, the traps behave like small coils, which make the wire electrically longer. So on the lower band the
		outer pieces can be <b>shorter</b> than you’d expect. More traps give more bands, possibly without an <Abbr t="ATU" />, and the pattern is different on
		each band.
	</p>
	<Callout kind="exam">
		<p>
			Too short → capacitive; too long → inductive. Odd harmonics (3×) are easy to match, even harmonics (2×) have a very high impedance. A trap is a
			parallel coil and capacitor tuned to the higher band.
		</p>
	</Callout>
	<Drill title="Around a whole wavelength it flips">
		<p>
			Near one whole wavelength the rule swaps over: a little short looks inductive and a little long looks capacitive. You’ll see it in the
			widget’s sweep if you set the wire to about a whole wavelength.
		</p>
	</Drill>
	<Drill title="G5RV and friends">
		<p>
			The <Abbr t="G5RV" /> was devised by Louis Varney, whose call sign was <Abbr t="G5RV" />. A popular variant, the ZS6BKW (another call sign), changes the
			lengths for a better match on more bands.
			Both cope well when strung as an inverted V, with the middle high and the ends sloping down.
		</p>
	</Drill>
	<Check qid="an-off-res-reactance" />
	<Check qid="an-harmonic-bands" />
</Block>

<Block
	id="ground-plane"
	title="The quarter-wave vertical"
	gist="Stand a quarter-wave rod over a ground plane and its mirror image supplies the missing half. It radiates all round at a low angle, and coax connects straight on."
	ref="§15.13"
>
	<Callout kind="analogy" title="A stick standing on a mirror">
		<p>
			Stand a stick on a mirror and it looks twice as long: the reflection supplies the rest. A quarter-wave rod over a reflecting surface works
			the same way, like the top half of a vertical dipole whose bottom half is the reflection.
		</p>
	</Callout>
	<p>
		This antenna goes by several names: a <b>quarter-wave ground plane</b>, a quarter-wave vertical, or a <b>monopole</b> (one pole, where a
		dipole has two). The reflecting surface is the <b>ground plane</b>: the earth, a metal sheet such as a car roof, or a set of wires called
		<b>radials</b>. The vertical element is a quarter wavelength, again cut about 5 % short:
	</p>
	<Formula block tex={'\\ell \\approx 0.95 \\times \\frac{75}{f}'} symbols={QUARTER} label="f in MHz, length in metres" />
	<p>
		For 145 MHz: 75 ÷ 145 = 0.52 m, × 0.95 ≈ <b>49 cm</b>. For 28.5 MHz: about <b>2.5 m</b>.
	</p>
	<p>
		Coax connects straight on: <b>centre conductor to the vertical element, braid to the radials</b> (and to earth). The radials are not connected
		to the element. A choke on the coax is sometimes recommended.
	</p>
	<div class="fig">{@html groundPlane}</div>
	<p>
		Seen from above, the pattern is a circle: <b>omnidirectional</b>. Seen from the side, it is strongest at a <b>low angle, about 20°</b> over
		good ground (real ground soaks up the very lowest angles). Low angles reach far, so verticals are popular for long-distance <Abbr t="HF" />.
	</p>
	<div class="pair">
		<div class="fig">{@html gpElevation}</div>
		<div class="fig">{@html gpAzimuth}</div>
	</div>
	<p>
		They have practical pluses too: a small footprint, and a quarter-wave is shorter than the half-wave height a horizontal dipole needs to work
		well. It needn’t be exactly λ/4, either: lay good radials, put an <Abbr t="ATU" /> right at its foot, and one vertical of whatever height suits your
		garden can cover several <Abbr t="HF" /> bands.
	</p>
	<table class="feel">
		<thead><tr><th>Radials</th><th>Where you meet them</th><th>Feed impedance</th></tr></thead>
		<tbody>
			<tr><td>On (or in) the ground</td><td><Abbr t="HF" /> verticals; needs plenty of radials</td><td class="mono">about 35 Ω</td></tr>
			<tr>
				<td>Raised up (a counterpoise)</td>
				<td><span class="nowrap">2 m</span> and <span class="nowrap">70 cm</span>; a few λ/4 radials, drooped <b>downwards</b> about <span class="nowrap">25–30°</span></td>
				<td class="mono">about 50 Ω when drooped</td>
			</tr>
		</tbody>
	</table>
	<p>
		Raised radials have one catch: <Abbr t="RF" /> tends to wander back down the outside of the coax, so the real pattern is harder to predict. A choke on the
		coax just below the radials helps.
	</p>
	<Callout kind="exam">
		<p>
			Quarter-wave vertical: coax centre → element, braid → radials. Omnidirectional, low angle. About 35 Ω with radials on the ground, about 50 Ω
			with drooping raised radials.
		</p>
	</Callout>
	<Drill title="How many radials?">
		<p>
			Picture the radials as a net that catches the antenna’s return current before it soaks away into lossy soil. A sparse net leaks; a dense
			one doesn’t, but each extra strand catches less than the last. So the first dozen or so wires make most of the difference, and a medium-wave
			broadcast mast, chasing every last bit, sits on well over a hundred.
		</p>
		<p>
			At the other end, four is about the least that works, and with so few they can be short, around λ/10. Longer ones only pay off once you
			have plenty, so a big radial field uses full quarter-waves.
		</p>
	</Drill>
	<Drill title="Balanced and unbalanced">
		<p>
			Older books call a dipole or a Yagi a “balanced” antenna and a vertical an “unbalanced” one, after the feeders that suit them. The labels
			are falling out of use, but you may still meet them.
		</p>
	</Drill>
	<Check qid="an-gp-coax" />
	<Check qid="an-gp-length" />
</Block>

<Block
	id="yagi"
	title="The Yagi beam"
	gist="One driven dipole plus parasitic elements: a longer reflector behind, shorter directors in front. The beam points towards the directors, and the back is much quieter."
	ref="§15.14, 15.16"
>
	<p>A Yagi is a row of half-wave elements on a <b>boom</b> (which only holds them up):</p>
	<ul>
		<li>the <b>driven element</b>: a half-wave dipole, the only element connected to the feed line;</li>
		<li>the <b>reflector</b>: about 5 % longer, behind it;</li>
		<li>one or more <b>directors</b>: about 5 % shorter, in front, getting shorter towards the front.</li>
	</ul>
	<p>
		The unfed elements are called <b>parasitic</b>. They sit in the driven element’s reactive near field, pick up its energy and re-radiate it,
		so the waves add up in front and cancel behind.
	</p>
	<div class="fig">{@html yagi}</div>
	<Callout kind="analogy" title="A bicycle lamp">
		<p>The mirror behind the bulb and the lens in front push the light forward. A reflector and directors do the same to radio waves.</p>
	</Callout>
	<p>
		A Yagi is directional, a <b>beam</b>, so it sits on a <b>rotator</b> that turns it on the mast. Two-element versions exist (the driven
		element plus a reflector or a director), but three elements is the common sweet spot.
		Its feed point is low, about <b>20 Ω</b>, so it needs help to suit 50 Ω coax. One way is a folded driven element (which raises the impedance) with
		a balun. Another is a <b>gamma match</b>: an adjustable rod alongside the driven element, giving an almost perfect 50 Ω.
	</p>
	<p>
		The pattern is strong in front, weak behind, and almost deaf to the sides, along the elements. That works on receive too: a beam turned away
		from a noisy station can make it nearly vanish.
	</p>
	<p>
		The <b>front-to-back ratio</b> says how much stronger the front is than the back. In decibels it is just a subtraction. On a plot with the
		front at 0 <Abbr t="dB" />, read the back lobe: at −24 dB, the front-to-back ratio is 24 dB.
	</p>
	<Formula block tex={'\\text{F/B} = G_{\\text{front}} - G_{\\text{back}}'} symbols={FB} label="all in dB" />
	<p>
		On an S-meter (<a href="/learn/receivers#agc-smeter">from Receivers</a>), each S-unit is 6 dB, so a 24 dB front-to-back ratio is
		4 S-units: S9 in front becomes S5 behind.
	</p>
	<Widget id="yagi-rotator" title="Work the beam" challenge="Complete all four missions.">
		<YagiRotator />
	</Widget>
	<p>
		Height works like it does for a dipole. At λ/2 up the main lobe is just under 30°. At λ there’s a low lobe near 15°, great for long distance,
		and one near 45°, with a deep gap near 30° that hurts medium distances. The view from above barely changes. For 7 MHz, λ/2 high means a 20 m
		tower.
	</p>
	<div class="fig">{@html yagiHeight}</div>
	<p>
		Want more gain? Add directors. Each one narrows the beam a little more, but each adds less than the one before while the boom keeps growing.
		That is why very long Yagis live on <Abbr t="VHF" /> and <Abbr t="UHF" />, where the elements are short and light.
	</p>
	<Callout kind="exam">
		<p>
			The beam points towards the shortest elements (the directors). The longest (the reflector) is at the back. Only the driven element is fed.
			Front-to-back ratio = front dB − back dB.
		</p>
	</Callout>
	<Drill title="How do bits of metal steer a wave?" level="rabbit">
		<p>
			The current induced in each parasitic element is shifted in time (<a href="/learn/ac-signals#phase">phase</a>) because of its length and
			spacing. Towards the back, the waves from the elements arrive out of step and cancel; towards the front, they arrive in step and add.
		</p>
	</Drill>
	<Drill title="Front-to-back or front-to-rear?">
		<p>
			Front-to-rear compares the front with the average of the whole rear half, not just the point straight behind. Makers like whichever figure
			looks better, so check which one you’re reading. The nulls off the sides are often deeper than the back.
		</p>
	</Drill>
	<Drill title="Who invented it?">
		<p>
			Look along an old rooftop <Abbr t="TV" /> aerial and you are looking at a Japanese idea from the 1920s. Shintaro Uda worked it out at a university in
			Sendai with his colleague Hidetsugu Yagi. Yagi’s papers in English made his the famous name, which is why careful writers say Yagi–Uda.
			Wartime radar used it long before television put it on millions of roofs.
		</p>
	</Drill>
	<Check qid="an-yagi-direction" />
	<Check qid="an-fb-calc" />
</Block>

<Block
	id="gain"
	title="Directivity, efficiency and gain: dBi and dBd"
	gist="Gain is focusing, not making power. Directivity is how tightly the power is aimed, efficiency how much isn't lost as heat. dBi = dBd + 2.15."
	ref="§15.15"
>
	<Callout kind="analogy" title="Squeezing a balloon">
		<p>
			Squeeze a balloon on one side and it bulges on another, but the air inside stays the same. An antenna can only move power from some
			directions into others. It never makes more.
		</p>
	</Callout>
	<ul>
		<li>
			<b>Directivity</b>: how much stronger the best direction is than a reference antenna <i>radiating</i> the same total power. It ignores
			losses, and it is the same on receive.
		</li>
		<li>
			<b>Efficiency</b>: the share of the power fed in that actually leaves as radio waves; the rest warms the antenna and the ground. Full-size
			dipoles and Yagis manage over 95 %. A small magnetic loop on a low band can turn a third to three-quarters of the power into heat, and
			antennas close to the ground lose some in the soil.
		</li>
		<li>
			<b>Gain</b>: directivity minus losses, which is how you compare when both antennas are <i>fed</i> the same power. Never more than the
			directivity: a big antenna loses very little, a lossy one a lot.
		</li>
	</ul>
	<p>Gain needs a yardstick, and there are two:</p>
	<ul>
		<li><b><Abbr t="dBi" /></b>: compared with the isotropic antenna. The isotropic antenna is 0 <Abbr t="dBi" />.</li>
		<li><b><Abbr t="dBd" /></b>: compared with a half-wave dipole in free space. The dipole itself is <b>2.15 <Abbr t="dBi" /></b>, which is 0 <Abbr t="dBd" />.</li>
	</ul>
	<Formula block tex={'G_{\\text{dBi}} = G_{\\text{dBd}} + 2.15'} />
	<Callout kind="analogy" title="Measuring from the floor or from a step">
		<p>
			Measure a player’s height from the floor, or from the top of a 2.15-unit step: same player, two numbers. The one from the floor (<Abbr t="dBi" />) is
			always bigger.
		</p>
	</Callout>
	<p>
		A 3-element Yagi has about 7 <Abbr t="dBd" />, which is about 9 <Abbr t="dBi" />, in free space. Over the ground, antennas gain a few <Abbr t="dB" /> more, because the ground
		reflection adds to the main lobe: a dipole half a wavelength above perfect (or very good) ground reaches about 8 <Abbr t="dBi" />; over ordinary ground
		a little less.
	</p>
	<Widget id="gain-squeeze" title="Same power, different shapes" challenge="Complete all three missions.">
		<GainSqueeze />
	</Widget>
	<Callout kind="memory">
		<p><b>i is for isotropic</b>, the smaller yardstick, so the <Abbr t="dBi" /> number is always the bigger one.</p>
	</Callout>
	<Callout kind="warn">
		<p>
			Don’t stand in front of a high-gain antenna in use, and never point one at people or animals. Keep clear of small <Abbr t="HF" /> magnetic loops: their
			fields are concentrated in and around them. Mounting antennas high is the simplest protection.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>
			<Abbr t="dBi" /> = <Abbr t="dBd" /> + 2.15. Isotropic is 0 <Abbr t="dBi" />; a half-wave dipole is 2.15 <Abbr t="dBi" />. Gain = directivity less
			losses.
		</p>
	</Callout>
	<Drill title="Gain as a formula">
		<p>
			With plain ratios rather than decibels, gain is efficiency times directivity. Efficiency is written η (eta), just as for a transmitter in
			<a href="/learn/transmitters#efficiency">Efficiency, heat and the 50 Ω output</a>:
		</p>
		<Formula block tex={'G = \\eta \\times D \\qquad\\qquad \\eta = \\frac{P_{\\text{rad}}}{P_{\\text{in}}}'} symbols={GAIN} />
		<p>
			A small loop aims its power almost as well as a dipole: D ≈ 1.5, against the dipole’s 1.64. If it radiates only 40 W of the 100 W fed in,
			η = 0.4, so G = 0.4 × 1.5 = 0.6: less than an isotropic antenna, about −2 <Abbr t="dBi" />.
		</p>
	</Drill>
	<Check qid="an-dbi-dbd" />
	<Check qid="an-gain-no-free-power" />
</Block>

<Block
	id="aperture"
	title="Dishes, horns and capture area"
	gist="A receiving antenna gathers power from a patch of the passing wave: its capture area. Dishes and horns make that patch big, for high gain and narrow beams at UHF and microwaves."
	ref="§15.4, 15.17–15.19"
>
	<Callout kind="analogy" title="Catching rain">
		<p>A wide bucket catches more rain than a cup. A receiving antenna “catches” power from the passing wave over its capture area.</p>
	</Callout>
	<p>
		The <b>capture area</b> (or effective aperture) is the patch of the passing wave an antenna collects power from. Bigger capture area, more
		gain. A dish’s capture area is close to the size of its mouth. A Yagi’s, or a dipole’s, is larger than the metal itself: roughly an ellipse
		around it.
	</p>
	<div class="fig">{@html capture}</div>
	<p class="small muted caption">
		Both antennas seen from where the wave comes from: it travels straight away from you, into the page. The dashed shapes are the capture areas.
	</p>
	<h3>Dishes</h3>
	<p>
		A <b>parabolic dish</b> reflects a parallel wave from a distant station so that it all meets at one spot, the <b>focal point</b>, where a
		small feed antenna sits. On transmit it works backwards: the feed’s signal leaves the dish as a narrow, parallel beam. Dishes are used on <Abbr t="UHF" />
		and microwaves, for satellites and space communication, and the gain climbs fast as the wavelength shrinks. A 1 m dish on 13 cm (2.4 GHz,
		the band many amateurs use to reach the <Abbr t="QO-100" /> satellite) has about 25 <Abbr t="dBi" />, some 300 times an isotropic antenna, in a beam under 10° wide.
		Transmitting feeds may be connected by <a href="/learn/feedlines#coax">waveguide</a>.
	</p>
	<div class="fig">{@html dish}</div>
	<p>
		The reflector can be metal <b>mesh</b>, as long as the holes are much smaller than the wavelength: about λ/12 or less. On 23 cm (1.3 GHz)
		that means holes no wider than about 2 cm. Mesh lets rain, snow and wind through.
	</p>
	<h3>Horns</h3>
	<p>
		A <b>horn</b> is a waveguide flared open like a trumpet. Its wide mouth gives it a big capture area, so it is highly directional with good
		gain. Horns are microwave antennas: at <Abbr t="HF" /> one would be enormous.
	</p>
	<div class="fig">{@html horn}</div>
	<Callout kind="warn">
		<p>
			Never stand in front of an active dish or horn, or point one at people or animals. Small dishes concentrate the power even more. The area
			near the feed, and beside a horn, can also have intense fields. Never look into an active horn or waveguide.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>
			Dish: the feed sits at the focal point. Horn: a flared waveguide. Bigger capture area means more gain. Mesh works if its holes are much
			smaller than λ.
		</p>
	</Callout>
	<Check qid="an-capture-area" />
	<Check qid="an-dish-feed" />
</Block>

<Block
	id="eirp"
	title="EIRP and ERP"
	gist="EIRP and ERP say how strong your signal is in its best direction, compared with an isotropic antenna or a dipole. Add dBW, gains and losses: dBi gives EIRP, dBd gives ERP."
	ref="§15.20"
>
	<p>
		You met <Abbr t="EIRP" /> in <a href="/learn/decibels#effective-power">Decibels</a>: one number for the whole station (transmitter,
		amplifier, feeder, antenna) in its best direction. Now that you know <Abbr t="dBi" /> and <Abbr t="dBd" />, here is the full picture:
	</p>
	<ul>
		<li>
			<b><Abbr t="EIRP" /></b>, effective isotropic radiated power: the power an isotropic antenna would need to match your signal in your best direction.
		</li>
		<li><b><Abbr t="ERP" /></b>, effective radiated power: the power a half-wave dipole in free space would need.</li>
	</ul>
	<p class="small muted">You may also see both names written with “equivalent” in place of “effective”.</p>
	<p>They differ by exactly 2.15 <Abbr t="dB" />. The recipe is <a href="/learn/decibels#chain">the decibel chain</a> you already know:</p>
	<Formula block tex={'\\text{EIRP} = P_{\\text{TX}} + G_{\\text{amp}} - L_{\\text{cable}} + G_{\\text{dBi}}'} symbols={CHAIN} label="powers in dBW" />
	<Formula block tex={'\\text{ERP} = P_{\\text{TX}} + G_{\\text{amp}} - L_{\\text{cable}} + G_{\\text{dBd}}'} symbols={CHAIN} label="powers in dBW" />
	<p class="small muted">
		G<sub>dBi</sub> is the antenna gain G<sub>ant</sub> from Decibels, in <Abbr t="dBi" />; for <Abbr t="ERP" /> use the same gain in <Abbr t="dBd" />. G<sub>amp</sub> is the one new
		term: an amplifier between the radio and the feeder.
	</p>
	<Formula block tex={'\\text{ERP} = \\text{EIRP} - 2.15'} label="in dBW" />
	<p>The exam uses these <Abbr t="dBW" /> values (<a href="/learn/decibels#dbw">from Decibels</a>):</p>
	<table class="mini">
		<tbody>
			<tr><th><Abbr t="dBW" /></th>{#each DBW_TABLE as [d] (d)}<td class="mono">{d}</td>{/each}</tr>
			<tr><th>watts</th>{#each DBW_TABLE as [d, wt] (d)}<td class="mono nowrap">{fmtW(wt)}</td>{/each}</tr>
		</tbody>
	</table>
	<div class="card example">
		<p><b>Worked example</b>: 25 W into 2 dB of feeder loss and a 2 m Yagi of 14 <Abbr t="dBi" />.</p>
		<p class="mono small"><Abbr t="EIRP" /> = 14 <Abbr t="dBW" /> − 2 dB + 14 <Abbr t="dBi" /> = 26 <Abbr t="dBW" /> = 400 W</p>
		<p class="mono small"><Abbr t="ERP" /> = 26 − 2.15 = 23.85 <Abbr t="dBW" /> ≈ 240 W</p>
	</div>
	<p>
		What does that mean? Only about 16 W actually reaches the antenna, and it can’t radiate more than that. But in its best direction, a distant
		station receives as much as if you had fed 400 W into an isotropic antenna. In other directions you are <i>weaker</i> than that isotropic
		antenna.
	</p>
	<Callout kind="analogy" title="A garden-hose nozzle">
		<p>The same litres per minute, squeezed into a jet that reaches the far end of the garden. The nozzle adds no water.</p>
	</Callout>
	<p>
		<Abbr t="ERP" /> compares with a dipole in free space. A real dipole at a sensible height has several dB more than that, so <Abbr t="EIRP" /> is often
		the clearer comparison. <Abbr t="EIRP" /> also lets you work out the field strength in front of the antenna, which the Safety module uses.
	</p>
	<Widget id="station-builder" title="Build a station: EIRP and ERP" challenge="Complete all three missions.">
		<StationBuilder />
	</Widget>
	<Callout kind="ireland" title="Ireland: where EIRP is the limit">
		<p>
			Irish power limits are mostly given as <Abbr t="PEP" /> at the transmitter (or final amplifier) output (<a
				href="/learn/bandplans#power-limits">see Band plans</a>). The exception is the 60 m range, 5.3515–5.3665 MHz: <b>15 W <Abbr t="EIRP" /></b>, which is
			12 <Abbr t="dBW" />. That limit includes your feeder loss and your antenna’s gain.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>
			<Abbr t="EIRP" /> uses <Abbr t="dBi" />; <Abbr t="ERP" /> uses <Abbr t="dBd" />. They differ by 2.15 dB, so <Abbr t="ERP" /> = <Abbr t="EIRP" /> − 2.15.
			Learn the <Abbr t="dBW" /> table.
		</p>
	</Callout>
	<Callout kind="tip">
		<p>A big <Abbr t="EIRP" /> is not more power. The antenna never radiates more than it is fed: it only aims it.</p>
	</Callout>
	<Check qid="an-eirp-calc" />
	<Check qid="an-erp-calc" />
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
	.fig :global(svg) {
		max-width: 100%;
		height: auto;
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
	}
	.pair .fig {
		margin: 0;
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
	}
	.mini {
		font-size: 0.88rem;
		display: block;
		overflow-x: auto;
	}
	.mini td,
	.mini th {
		text-align: center;
		padding: 0.2rem 0.45rem;
	}
	.nowrap {
		white-space: nowrap;
	}
	.caption {
		margin: -0.4rem 0 0.75rem;
		text-align: center;
	}
	@media (max-width: 640px) {
		.examples,
		.pair {
			grid-template-columns: 1fr;
		}
	}
</style>
