<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import FieldPlayground from '#lib/widgets/radio-waves/FieldPlayground.svelte';
	import WaveLauncher from '#lib/widgets/radio-waves/WaveLauncher.svelte';
	import WaveAnatomy from '#lib/widgets/radio-waves/WaveAnatomy.svelte';
	import DistanceWalk from '#lib/widgets/radio-waves/DistanceWalk.svelte';
	import PolarisationLab from '#lib/widgets/radio-waves/PolarisationLab.svelte';
	import SpectrumLadder from '#lib/widgets/radio-waves/SpectrumLadder.svelte';
	import BandSorter from '#lib/widgets/radio-waves/BandSorter.svelte';
	import { emWaveSvg, spreadSvg, ituLadderSvg, polarisationSvg } from '#lib/waves/radio-waves-figs';

	const LIGHT_TIME = {
		t: { sym: 't', name: 'Time the signal takes to get there', unit: 'seconds (s)' },
		d: { sym: 'd', name: 'Distance to travel', unit: 'kilometres (km), with c in km per second' },
		c: { sym: 'c', name: 'Speed of light and radio', unit: 'km per second (about 300 000)' }
	};
	const IN_MHZ = {
		f: { sym: 'f', name: 'Frequency', unit: 'megahertz (MHz)' },
		lambda: { sym: 'λ (lambda)', name: 'Wavelength', unit: 'metres (m)' }
	};
	const FIELD_E = { sym: 'E', name: 'Electric field strength: the push on charges at this spot', unit: 'volts per metre (V/m)' };
	const FIELD_H = { sym: 'H', name: 'Magnetic field strength at this spot', unit: 'amperes per metre (A/m)' };
	const DENSITY_S = { sym: 'S', name: 'Power density: the power landing on each square metre', unit: 'watts per square metre (W/m²)' };
	const DIST = { sym: 'd', name: 'Distance from the antenna', unit: 'metres (m) or kilometres (km)' };
	const FADE = { E: FIELD_E, H: FIELD_H, S: DENSITY_S, d: DIST };
	const FADE_E = {
		E_1: { sym: 'E₁', name: 'Field strength at the first distance', unit: 'V/m' },
		E_2: { sym: 'E₂', name: 'Field strength at the new distance', unit: 'V/m' },
		d_1: { sym: 'd₁', name: 'First distance from the antenna', unit: 'metres or km (same unit as d₂)' },
		d_2: { sym: 'd₂', name: 'New distance from the antenna', unit: 'metres or km (same unit as d₁)' }
	};
	const FADE_S = {
		S_1: { sym: 'S₁', name: 'Power density at the first distance', unit: 'W/m²' },
		S_2: { sym: 'S₂', name: 'Power density at the new distance', unit: 'W/m²' },
		d_1: FADE_E.d_1,
		d_2: FADE_E.d_2
	};
	const PUSH = { E: FIELD_E, H: FIELD_H, S: DENSITY_S };
	const FREE_SPACE = { E: FIELD_E, H: FIELD_H };

	const waveFig = emWaveSvg({ labels: true, maxWidth: 680 });
	const spreadFig = spreadSvg();
	const ladderFig = ituLadderSvg();
	const polFig = polarisationSvg();
</script>

<Block id="em-radiation" title="Radio is light you can't see" gist="Radio waves are electromagnetic radiation, like light, infrared and X-rays. They carry energy at about 300 000 km every second, even across empty space." ref="§7.1">
	<p>
		Your eyes are receivers. They pick up one narrow slice of a huge family of waves and turn it into pictures. A radio is a receiver too, tuned to a different
		slice of the same family. This chapter is about what those waves are, how an antenna makes them, and where radio sits in the family.
	</p>
	<p>
		“Radio” comes from <b>radiation</b>: energy sent out from a source in all directions. The family is called <b>electromagnetic radiation</b>, because every
		member is made of electric and magnetic fields (the next block explains what a field is). Starting from the bottom of the family, you have met most of them
		already:
	</p>
	<ul>
		<li><b>radio waves</b> carry voices, music, television, phone calls and Wi-Fi;</li>
		<li><b>microwaves</b> warm up leftovers, and let a police radar gun catch a speeding car;</li>
		<li><b>infrared</b> is the invisible flash from your <Abbr t="TV" /> remote, and the glow of a heat lamp;</li>
		<li><b>visible light</b> is the slice your eyes see;</li>
		<li><b>ultraviolet</b> makes a white T-shirt glow under a party black light;</li>
		<li><b>X-rays</b> let an airport scanner see inside a closed suitcase.</li>
	</ul>
	<p>
		Every member carries <b>energy</b>, and that energy can do a job a long way from where it started. The remote's flash wakes your <Abbr t="TV" /> from across the room.
		Sunshine heats a car seat through the windscreen. And a radio wave sets the electrons in a distant antenna moving: that is exactly what receiving a radio
		signal means.
	</p>
	<Callout kind="analogy" title="Same family, different slices">
		Picture the whole family as one enormous piano keyboard. Your eyes respond to just a short stretch of keys in the middle. A radio responds to keys far down at
		the bass end. Same instrument, same kind of vibration, only at different rates. Two blocks of this chapter lay the whole keyboard out for you.
	</Callout>

	<h3>How fast?</h3>
	<p>
		In empty space every member of the family travels at the same speed, the <b>speed of light</b>, written <b>c</b>. In air it is a tiny bit slower, so little
		that we use the same number:
	</p>
	<Formula block tex={'c \\approx 300\\,000\\,000\\ \\text{m/s} = 300\\,000\\ \\text{km/s}'} />
	<p>
		That is fast enough to go round the Earth (about 40 000 km) seven and a half times in a single second. When you press the transmit button, your signal
		reaches a friend across town in well under a thousandth of a second.
	</p>

	<h3>No air needed</h3>
	<p>
		Sound needs air (or water, or a wall) to travel through; in space nobody can hear you shout. Radio needs nothing at all. It crosses the empty space between
		the planets, which is how radio amateurs bounce signals off the Moon and how engineers send orders to rovers on Mars.
	</p>
	<p>
		Radio also passes through many things that block light: walls, wood, people. That is why your phone works indoors. <b>Metal</b> is different: its free
		electrons respond strongly to the wave, so a sheet of metal reflects radio. That same property is why antennas are made of metal, and why your phone loses
		its signal inside a closed metal lift. The ground,
		sea water and electrically charged layers high above us bend or bounce some frequencies, so radio can even travel round the curve of the Earth: the
		<a href="/learn/propagation">Propagation</a> module tells that story.
	</p>
	<Drill title="Why the 300 in λ = 300 ÷ f?">
		<p>
			In <a href="/learn/ac-signals#wavelength">Wavelength</a> you used <Formula tex={'\\lambda = \\frac{300}{f}'} symbols={IN_MHZ} /> with f in megahertz.
			The 300 is the speed of light in disguise: c is 300 million metres per second. One megahertz is one million cycles per second. Divide one by the other and
			the “millions” cancel: 300 million ÷ (f million) = 300 ÷ f, in metres.
		</p>
	</Drill>
	<Drill title="Light-time: how long does a signal take?">
		<p>Time = distance ÷ speed. Keep both in kilometres:</p>
		<Formula block tex={'t = \\frac{d}{c}'} symbols={LIGHT_TIME} />
		<p>Example: the Moon is about 384 000 km away. 384 000 ÷ 300 000 = 1.28 s there, so a Moon echo comes back after about 2.6 s.</p>
		<table class="mini">
			<thead><tr><th>Where to</th><th>Distance</th><th>One way</th></tr></thead>
			<tbody>
				<tr><td>A satellite parked high over the equator</td><td>36 000 km</td><td>0.12 s</td></tr>
				<tr><td>The Moon</td><td>384 000 km</td><td>1.28 s</td></tr>
				<tr><td>The Sun</td><td>150 million km</td><td>about 8 min 20 s</td></tr>
				<tr><td>Mars</td><td>55 to 400 million km</td><td>about 3 to 22 min</td></tr>
			</tbody>
		</table>
		<p class="small muted">So a Mars rover can't be driven with a joystick: by the time it hears “stop”, it has been driving for many minutes.</p>
	</Drill>
	<Check qid="rw-vacuum" />
	<Check qid="rw-light-time" label="Light-time" />
</Block>

<Block id="fields" title="Fields: pushes at a distance" gist="A voltage makes an electric field (V/m) and a current makes a magnetic field (A/m). A field that never changes holds things but passes on no energy." ref="§7.3, 7.6–7.7">
	<p>
		A weather map shows the wind with little arrows: at every spot, an arrow with a length (how strong) and a direction (which way). A <b>field</b> is the same idea
		for an invisible push. You can't see it, but put the right thing in it and you feel the force.
	</p>

	<h3>The electric field</h3>
	<p>
		An <b>electric field</b> pushes on electric charges. It is made by a <a href="/learn/electricity#voltage">voltage</a>: more electrons in one place than in
		another (remember <a href="/learn/electricity#atoms">atoms and electrons</a>). Rub a balloon on your jumper and it sticks to the wall; brush dry hair and it
		stands up. Both are electric fields at work.
	</p>
	<p>
		Electric field strength is measured in <b>volts per metre (V/m)</b>: how many volts the voltage changes by for every metre you move in the direction of the push. Put 100 V across two metal
		plates 1 cm apart and the field between them is 100 V ÷ 0.01 m = 10 000 V/m. Out in the open on a calm day, the air near the ground carries about 100 V/m;
		under a thundercloud it can reach thousands.
	</p>

	<h3>The magnetic field</h3>
	<p>
		A <b>magnetic field</b> pushes on magnets, and on moving charges. Permanent magnets make one, and so does <b>every electric current</b>, even steady <Abbr t="DC" /> from a battery
		(see <a href="/learn/electricity#current">Current</a>). Lay a wire across a compass, switch the current on, and the needle swings. Reverse the current and it
		swings the other way.
	</p>
	<p>
		Magnetic field strength is measured in <b>amperes per metre (A/m)</b>. For a feel: a steady 1 A in a long straight wire gives about 1 A/m at 16 cm from the
		wire.
	</p>
	<p>
		An antenna has both: the <b>voltage</b> between its ends makes an electric field, and the <b>current</b> flowing along it makes a magnetic field.
	</p>

	<h3>Steady fields hold; changing fields pay</h3>
	<p>
		A fridge magnet holds a note up for years without getting tired, and without using any energy. A field that never changes can hold things in place, but it
		passes on no energy. Slide the magnet and the paper moves: but <i>you</i> did that work.
	</p>
	<p>
		Things get interesting when a field <b>changes</b>:
	</p>
	<ul>
		<li>
			<b>A changing magnetic field makes an electric field.</b> Move a magnet in or out of a coil of wire and a voltage appears across the coil. That is how a bike
			dynamo and a shake-to-charge torch work. Hold the magnet still and the voltage disappears, however strong the magnet.
		</li>
		<li><b>A changing electric field makes a magnetic field</b>, just as a current does.</li>
	</ul>
	<p>
		Put those two rules together and you have the seed of a radio wave: a changing magnetic field makes a changing electric field, which makes a changing
		magnetic field, which… Each keeps the other going. And the changes don't appear everywhere at once: they spread out at the speed of light.
	</p>
	<Widget id="field-playground" title="Fields you can feel" challenge="Complete all four experiments.">
		<FieldPlayground />
	</Widget>
	<Callout kind="warn" title="Same letters, two meanings">
		You met <Abbr t="emf" /> (small letters), electromotive force, in <a href="/learn/electricity#emf">Electricity</a>. In capitals, <Abbr t="EMF" /> means
		<b>electromagnetic fields</b>: electric and magnetic fields together, such as the fields around your antenna. Some books use capitals for both, so read
		the sentence around them.
	</Callout>

	<h3>Keeping fields out: shielding</h3>
	<p>
		A closed metal box, even one made of thin aluminium foil, keeps an <b>electric</b> field out: the electrons in the metal rearrange themselves and cancel it. A
		steady <b>magnetic</b> field goes straight through copper and aluminium; to steer it away you need iron, steel or special alloys. At radio frequencies a closed
		metal box stops both, which is why radios and computers live in metal cases. The <Abbr t="EMC" /> module (keeping equipment from disturbing each other) builds
		on this.
	</p>
	<Check qid="rw-dc-magnetic" />
	<Check qid="rw-field-sources" label="Cause and effect" />
</Block>

<Block id="launch" title="How an antenna launches a wave" gist="Shake electrons back and forth in a wire and loops of field break free and race away at the speed of light. They keep going even after you stop." ref="§7.3">
	<Callout kind="tip" title="Background for the exam">
		How loops of field break free is not in the exam syllabus, and nobody will ask you to draw field lines. This block shows you what makes an antenna radiate,
		and what happens to a wave once it has left, so that the rest of the chapter makes sense.
	</Callout>
	<p>
		A field that never changes stays tied to whatever makes it. Each electric field line starts on a charge and ends on one; a magnet's lines leave one end of the
		magnet, loop round and go back in at the other. And a steady field fades fast with distance: a fridge magnet that grips the door can't lift a paper clip from
		a few centimetres away.
	</p>
	<p>
		An <b>antenna</b> is a wire or a metal rod that the transmitter feeds with <Abbr t="AC" /> (see <a href="/learn/ac-signals#ac-dc">Back and forth: <AbbrText text="AC" interactive={false} /></a>).
		The <Abbr t="AC" /> drives the electrons in it up and down the wire: they speed up, slow down, stop and reverse, twice in every cycle. That constant changing is what lets the
		fields break free:
	</p>
	<ol>
		<li>
			<b>Near the wire</b> the electric field follows the voltage right now: lines run from the + end of the antenna to the − end.
		</li>
		<li>
			<b>Further out</b> you see what the antenna was doing a moment ago, because every change takes time to travel outward, at the speed of light.
		</li>
		<li>
			<b>When the voltage passes through zero</b>, the lines near the antenna have nowhere to end. They close on themselves into loops and break free, like a smoke
			ring leaving a mouth.
		</li>
		<li>
			<b>The next loop turns the other way</b>, because the voltage has reversed. Neighbouring loops are made half a cycle apart, so they travel half a wavelength
			apart.
		</li>
		<li>
			<b>Far away</b>, the loops are so big that each little piece looks like a straight line. At any one spot the field just swings up, down, up, while the pattern
			races outward. A stadium wave works the same way: each fan only stands up and sits down, yet the wave runs right round the stadium.
		</li>
	</ol>
	<Widget id="wave-launcher" title="Launch a radio wave" challenge="Complete all four missions.">
		<WaveLauncher />
	</Widget>
	<p>
		Switch the <Abbr t="AC" /> off and no new loops are made, but the ones already launched <b>keep going on their own</b>, getting weaker as they spread, until
		something in their way soaks them up. They don't need the antenna any more: each changing field keeps the other alive. Signals that escape the atmosphere
		keep travelling out into space for ever.
	</p>
	<p>
		Receiving is the same story backwards. When the wave passes a distant wire, its electric field pushes the electrons in that wire to and fro, making a tiny <Abbr t="AC" />
		copy at the same frequency. Anything carried on the wave, such as a voice or data, comes along too (see
		<a href="/learn/ac-signals#carrier">Carrier</a>).
	</p>
	<Drill title="Near and far">
		<p>
			Within about half a wavelength of the antenna the field is still tied to it, and up to about one wavelength it is still forming: this is the
			<b>near field</b>. Beyond about one wavelength the loops are free and the simple rules of the next blocks work: this is the <b>far field</b>.
		</p>
		<p>
			Example: an antenna for the 2 m band, where one wavelength is about 2 m. Within about a metre of it the field is still tied to the antenna; from about 2 m
			out it is the far field; and at the end of your street, a few hundred metres and well over a hundred wavelengths away, the field lines are practically
			straight. <a href="/learn/antennas#wire-to-wave">From wire to wave</a>, in Antennas, names the zones properly.
		</p>
	</Drill>
	<Check qid="rw-after-stop" />
	<Check qid="rw-what-radiates" />
</Block>

<Block id="em-wave" title="Inside an electromagnetic wave" gist="Far from the antenna, the electric and magnetic fields are at right angles to each other and to the direction of travel, and they peak together." ref="§7.2–7.4">
	<p>
		Once free, the electric field (written <b>E</b>) and the magnetic field (written <b>H</b>) travel together as one thing: an <b>electromagnetic wave</b>. A
		radio wave is simply an electromagnetic wave that we use to communicate. Three rules describe it, far from the antenna:
	</p>
	<ol>
		<li><b>E and H are at right angles (90°) to each other.</b></li>
		<li>
			<b>Both are at right angles to the direction of travel.</b> The fields wiggle <i>across</i> the path, not along it. (Sound is different: it pushes the air
			back and forth along the direction it travels.)
		</li>
		<li>
			<b>They peak together.</b> When E is at its strongest, so is H; when E is zero, so is H. In the language of
			<a href="/learn/ac-signals#phase">Phase</a>: they are <b>in phase</b>. At right angles in space, in step in time.
		</li>
	</ol>
	<p>
		Look at a corner of a room, where three edges meet. The edge running up is E, for a vertical antenna. Of the two edges along the floor, one is H and the
		other is the direction of travel. Three directions, each at right angles to the other two.
	</p>
	<p>
		Which way does E point? Always <b>parallel to the antenna wire</b> that sent the wave: up and down for a vertical antenna, side to side for a horizontal one.
		H takes the one direction left across the path. The drawing shows a vertical antenna; the widget under it uses a horizontal one, so you have to work it out.
	</p>
	<div class="fig">{@html waveFig}</div>
	<Widget id="wave-anatomy" title="Take a wave apart" challenge="Label the wave, then catch two moments.">
		<WaveAnatomy />
	</Widget>
	<p>
		The wave travels at <b>c</b>, whatever its frequency. Its <b>frequency</b> is how many complete swings the fields make each second, which is exactly the
		frequency of the <Abbr t="AC" /> fed to the antenna. Its <b>wavelength</b> is the distance it travels during one cycle. You already know the link from
		<a href="/learn/ac-signals#wavelength">Wavelength</a>:
	</p>
	<Formula block tex={'\\lambda = \\frac{c}{f}'} />
	<Formula block tex={'\\lambda = \\frac{300}{f}'} symbols={IN_MHZ} label="f in MHz, λ in metres" />
	<p>Example: a wave at 21.2 MHz is 300 ÷ 21.2 ≈ 14 m long.</p>
	<Callout kind="exam">
		E at 90° to H; both at 90° to the direction of travel; E and H in phase; speed c. Polarisation, two blocks on, is named after the direction of <b>E</b>.
	</Callout>
	<Drill title="Close to the antenna they are out of step">
		<p>
			Near the antenna, E follows the voltage and H follows the current. In the antenna the current is strongest just as the voltage passes zero, a quarter of a
			cycle (90°) later or earlier. So right beside the antenna E and H are a quarter cycle out of step. About a wavelength out they have pulled into step, and stay
			that way.
		</p>
	</Drill>
	<Check qid="rw-in-phase" />
	<Check qid="rw-eh-angle" />
</Block>

<Block id="field-strength" title="Weaker with distance" gist="Go twice as far from the antenna and the field strength (V/m and A/m) halves, but the power density (W/m²) drops to a quarter." ref="§7.6–7.7">
	<p>There are two ways to say how strong a wave is where you are standing:</p>
	<ul>
		<li>its <b>push</b>, the <b>field strength</b>: E in volts per metre (V/m), or H in amperes per metre (A/m);</li>
		<li>
			the <b>power</b> landing on each square metre, the <b>power density</b> S, in watts per square metre (W/m²). For a feel: bright midday sunshine delivers about
			1000 W/m², which is how solar panels are rated.
		</li>
	</ul>

	<h3>Spreading out</h3>
	<p>
		A wave's power spreads over a bigger and bigger sphere as it travels. Go twice as far and the same power is spread over a patch twice as wide and twice as tall:
		four times the area. Like a knob of butter: spread it over one slice of toast and it is thick; spread it over four slices and each gets a quarter as much.
	</p>
	<div class="fig">{@html spreadFig}</div>
	<p>
		So power density falls with the <b>square</b> of the distance: twice as far, a quarter; three times as far, a ninth. This is called an <b>inverse-square</b> law.
	</p>
	<p>
		The field strength falls more gently. Power goes with the <i>square</i> of the push, just as P = V² ÷ R in a resistor (see
		<a href="/learn/resistors#power-rating">Power rating</a>). A quarter of the power needs only half the push. So field strength falls in simple proportion to the
		distance: twice as far, half.
	</p>
	<Formula block tex={'E \\propto \\frac{1}{d} \\qquad H \\propto \\frac{1}{d} \\qquad S \\propto \\frac{1}{d^2}'} symbols={FADE} label="∝ means “is proportional to”" />
	<p>To work out a new value, scale the old one:</p>
	<Formula block tex={'E_2 = E_1 \\times \\frac{d_1}{d_2}'} symbols={FADE_E} />
	<Formula block tex={'S_2 = S_1 \\times \\left(\\frac{d_1}{d_2}\\right)^2'} symbols={FADE_S} />
	<div class="examples">
		<div class="card">
			<p><b>Field strength</b></p>
			<p class="small">2 V/m at 100 m. What at 400 m?</p>
			<p class="small">4 times as far, so ¼ of the field: 2 × 100 ÷ 400 = <b>0.5 V/m</b>.</p>
		</div>
		<div class="card">
			<p><b>Power density</b></p>
			<p class="small">8 mW/m² at 10 m. What at 20 m?</p>
			<p class="small">Twice as far, so (½)² = ¼ of the power: 8 ÷ 4 = <b>2 mW/m²</b>.</p>
		</div>
	</div>
	<Widget id="distance-walk" title="Walk away from the antenna" challenge="Complete all four missions.">
		<DistanceWalk />
	</Widget>
	<p>
		These rules hold in the <b>far field</b>, from about one wavelength or more from the antenna. Right next to it the fields behave differently; the Antennas
		module deals with that (<a href="/learn/antennas#wire-to-wave">From wire to wave</a>). And notice how gently a radiated field fades compared with a steady one: that is why radio can reach Mars, while a fridge magnet can't reach the next
		room.
	</p>
	<Callout kind="exam" title="Half or quarter?">
		Field strength (V/m, A/m) goes as 1/d: twice as far = <b>half</b>. Power density (W/m²) goes as 1/d²: twice as far = <b>a quarter</b>. Classic trap: to bring the
		<i>field strength</i> down to a quarter, you have to go <b>four</b> times as far.
	</Callout>
	<Drill title="Push times push">
		<p>The power density is the electric field times the magnetic field:</p>
		<Formula block tex={'S = E \\times H'} symbols={PUSH} />
		<p>
			Check the units: volts per metre × amperes per metre = (volts × amperes) per square metre = watts per square metre. Halve both E and H and S drops to a
			quarter, just as the inverse-square law says.
		</p>
	</Drill>
	<Drill title="The magic 377" level="rabbit">
		<p>
			In a radio wave in free space, E is always about 377 times H (in their units). Physicists call 377 Ω the <i>impedance of free space</i>. So one meter reading
			gives you the other two:
		</p>
		<Formula block tex={'E \\approx 377 \\times H'} symbols={FREE_SPACE} />
		<p class="small">Example: 1 V/m goes with 1 ÷ 377 ≈ 2.7 mA/m, and S = 1 × 0.0027 ≈ 2.7 mW/m².</p>
	</Drill>
	<Check qid="rw-double-both" />
	<Check qid="rw-e-distance" />
</Block>

<Block id="polarisation" title="Polarisation" gist="Polarisation is the direction of the electric field. A horizontal antenna sends horizontally polarised waves, a vertical one vertical." ref="§7.8">
	<p>
		The <b>polarisation</b> of a radio wave is the direction its <b>electric field</b> points, measured against the ground. Not the magnetic field, not the direction
		of travel, not the frequency: the electric field.
	</p>
	<p>
		It is decided by the <b>transmitting antenna</b>. The electric field lines leave parallel to the wire (you saw that in the launch widget). So:
	</p>
	<ul>
		<li>a <b>horizontal</b> wire sends <b>horizontally polarised</b> waves;</li>
		<li>a <b>vertical</b> rod sends <b>vertically polarised</b> waves.</li>
	</ul>
	<div class="fig">{@html polFig}</div>
	<p>
		To receive well, line your antenna up the same way. Think of a letterbox: a flat envelope only goes through if you hold it level with the slot. Turn your
		antenna at right angles to the wave (<b>cross-polarised</b>) and on a direct, line-of-sight path you get almost nothing. Polarised sunglasses use the same trick on
		light: glare from water and roads is mostly horizontally polarised, so lenses that only let vertical light through cut it out.
	</p>
	<p>
		Radio amateurs have habits. Local chat on <Abbr t="VHF" /> and <Abbr t="UHF" /> uses <Abbr t="FM" />, one way of putting a voice on a carrier, and mostly
		vertical antennas: handhelds, car whips and <b>repeaters</b> (relay stations, usually on a hill, that pick up local signals and re-send them much further).
		Long-distance contacts on the same bands, using other ways of sending, such as <Abbr t="SSB" /> voice and <Abbr t="CW" /> (Morse), mostly use horizontal
		antennas. You met these modes in <a href="/learn/regulations#emissions">Emission designators</a>; the Modulation module goes deeper. If one station uses a vertical antenna and the other a horizontal one, a direct contact between them loses a lot of signal, in both directions.
	</p>
	<Widget id="polarisation-lab" title="Line up the antennas" challenge="Solve all four contacts.">
		<PolarisationLab />
	</Widget>
	<h3>Bounces twist it</h3>
	<p>
		Polarisation can change on the way. Reflections off buildings and hills twist it, and so does the <b>ionosphere</b>: thin layers of electrically charged air,
		roughly 100 to 400 km up, that bend <Abbr t="HF" /> signals back down to Earth (see <a href="/learn/propagation#layers">the ionosphere's layers</a>). A wave
		that has come back from the ionosphere arrives with a changing mix of vertical and horizontal, called <b>elliptical</b> polarisation. So for long-distance <Abbr t="HF" />
		contacts, the angle of your antenna matters much less.
	</p>
	<Callout kind="memory">Polarisation = the way the E field points = the way the transmitting antenna points.</Callout>
	<Callout kind="exam">
		Careful with the other field: in a <b>vertically</b> polarised wave the <b>magnetic</b> field is <b>horizontal</b>, because E and H are always at right angles.
	</Callout>
	<Drill title="Round and round: circular polarisation">
		<p>
			Feed two antennas, one horizontal and one vertical, a quarter cycle apart and the electric field <b>rotates</b>, turning once every cycle. This is circular
			polarisation, the neat, regular case of elliptical polarisation. Satellites love it: they tumble and turn in orbit, and a rotating field doesn't care which
			way up the satellite is.
		</p>
	</Drill>
	<Check qid="rw-pol-decides" />
	<Check qid="rw-pol-ionosphere" />
</Block>

<Block id="spectrum" title="The electromagnetic spectrum" gist="Radio, microwaves, infrared, light, ultraviolet, X-rays and gamma rays are one family, sorted by frequency. Radio sits at the low, non-ionising end." ref="§7.5">
	<p>
		A <b>spectrum</b> is a set of things lined up in order, like the keys of a piano from low to high. Shine sunlight through a prism and you get the spectrum of
		visible light, the rainbow: <b>red</b> has the lowest frequency, <b>violet</b> the highest.
	</p>
	<p>
		Light has huge frequencies, so we need a new prefix on top of the ones in <a href="/learn/electricity#units">Units</a>: <b>tera</b> (T), a million million
		(10¹²). One terahertz is 1000 GHz, or 1 000 000 MHz. Red light is about 400 THz and violet about 790 THz. (So all the colours you can see fit into less than one
		“octave”: violet isn't even twice the frequency of red.)
	</p>
	<p>The whole family, in order of rising frequency:</p>
	<p class="order">
		radio waves → microwaves → infrared → visible light → ultraviolet (<Abbr t="UV" />) → X-rays → gamma rays
	</p>
	<p>
		They all travel at the same speed in space, so higher frequency always means shorter wavelength. The <b>radio spectrum</b> runs from 3 kHz up to 3000 GHz
		(3 THz). Above that comes infrared, and visible light is far higher again.
	</p>

	<h3>Ionising or not?</h3>
	<p>
		Radiation is called <b>ionising</b> when it carries enough energy to knock electrons off atoms. That can damage the cells of your body, which is why X-ray staff
		stand behind a screen. Ionising radiation is <b>some ultraviolet</b> (only its highest frequencies, higher than any ultraviolet in the sunlight that reaches the
		ground), <b>all X-rays and gamma rays</b>.
	</p>
	<p>
		Everything from visible light downwards is <b>non-ionising</b>, and that includes <b>every radio wave, at any power</b>. Strong radio waves can still heat
		things up (that is how a microwave oven works), so the Safety module sets sensible distances from antennas. But they can't knock electrons off atoms.
	</p>
	<p>
		The spectrum covers such a range that we write it in powers of ten: 10³ is 1000, 10⁶ is a million, 10⁻⁶ is one millionth (see
		<a href="/learn/electricity#units">Units</a>). Each step of three in the power is a thousand times more.
	</p>
	<Widget id="spectrum-ladder" title="Build the spectrum" challenge="Order the family, mark where it turns ionising, then find the low end of the rainbow.">
		<SpectrumLadder />
	</Widget>
	<Callout kind="exam">
		The exam cares about the radio part of the spectrum, and mostly the amateur bands. From the whole family, know the order and where ionising starts.
	</Callout>
	<Drill title="Packets of energy" level="rabbit">
		<p>
			Physicists can also describe radiation as a stream of tiny packets of energy, called photons. The energy in each packet depends only on the frequency; more
			power just means more packets. A radio packet is far too weak to knock an electron off an atom, so even a 1000 W transmitter sends only lots of weak packets:
			non-ionising. A single X-ray packet is strong enough on its own.
		</p>
	</Drill>
	<Check qid="rw-spectrum-order" />
	<Check qid="rw-radio-non-ionising" />
</Block>

<Block id="bands" title="The ITU bands" gist="LF, MF, HF, VHF and UHF: each band is ten times higher in frequency than the one below. Microwaves run from 1 to 300 GHz." ref="§7.4">
	<p>
		Frequencies in the radio spectrum are called <b>radio frequencies</b>, <Abbr t="RF" /> for short. You will meet the term again and again: an <Abbr t="RF" />
		signal, <Abbr t="RF" /> power, an <Abbr t="RF" /> cable.
	</p>
	<p>
		The radio spectrum is enormous, so the <Abbr t="ITU" /> (the <Abbr t="UN" /> agency that coordinates radio worldwide; see
		<a href="/learn/regulations#who-rules">Who makes the rules</a>) cuts it into named bands. Each band runs from one frequency to <b>ten times</b> that frequency,
		and every edge starts with a <b>3</b>. The exam asks about five of them:
	</p>
	<div class="table-wrap">
		<table>
			<thead><tr><th>Name</th><th>Stands for</th><th>Frequencies</th><th>Waves</th><th>You'll find there</th></tr></thead>
			<tbody>
				<tr><td><Abbr t="LF" /></td><td>Low frequency</td><td class="mono">30–300 kHz</td><td class="mono">1–10 km</td><td>radio-controlled clock signals, long-wave broadcasting</td></tr>
				<tr><td><Abbr t="MF" /></td><td>Medium frequency</td><td class="mono">300 kHz–3 MHz</td><td class="mono">100 m–1 km</td><td>medium-wave broadcasting, the 160 m amateur band</td></tr>
				<tr><td><Abbr t="HF" /></td><td>High frequency</td><td class="mono">3–30 MHz</td><td class="mono">10–100 m</td><td>shortwave broadcasting, the 80 m to 10 m amateur bands, <Abbr t="CB" /></td></tr>
				<tr><td><Abbr t="VHF" /></td><td>Very high frequency</td><td class="mono">30–300 MHz</td><td class="mono">1–10 m</td><td><Abbr t="FM" /> broadcast radio, aircraft radio, the 6 m, 4 m and 2 m bands</td></tr>
				<tr><td><Abbr t="UHF" /></td><td>Ultra high frequency</td><td class="mono">300 MHz–3 GHz</td><td class="mono">10 cm–1 m</td><td>the 70 cm and 23 cm bands, mobile phones, Wi-Fi at 2.4 GHz</td></tr>
			</tbody>
		</table>
	</div>
	<div class="fig wide">{@html ladderFig}</div>
	<h3>Which band is my band in?</h3>
	<p>Amateur bands are named by wavelength, and the number of digits gives the game away:</p>
	<ul>
		<li><b>160 m</b> (hundreds of metres) is in <b><Abbr t="MF" /></b>;</li>
		<li><b>80 m, 60 m, 40 m, 30 m, 20 m, 17 m, 15 m, 12 m, 10 m</b> (tens of metres) are in <b><Abbr t="HF" /></b>;</li>
		<li><b>6 m, 4 m, 2 m</b> (single metres) are in <b><Abbr t="VHF" /></b>;</li>
		<li><b>70 cm, 23 cm</b> (centimetres) are in <b><Abbr t="UHF" /></b>.</li>
	</ul>
	<p>
		Only got a wavelength? Turn it into a frequency first with f = 300 ÷ λ (see <a href="/learn/ac-signals#wavelength">Wavelength</a>), then look it up. A wave 40 m
		long is 300 ÷ 40 = 7.5 MHz: <Abbr t="HF" />.
	</p>
	<Callout kind="warn">
		160 m is <b><Abbr t="MF" /></b>, not <Abbr t="HF" />: 1.8 MHz is below 3 MHz. And 10 m (28 to 29.7 MHz) is still <Abbr t="HF" />, just under the 30 MHz edge.
	</Callout>
	<p>
		<b>Microwaves</b> are the radio waves from <b>1 GHz to 300 GHz</b>. They start inside <Abbr t="UHF" />, so the 23 cm band and Wi-Fi at 2.4 GHz are <Abbr t="UHF" /> <i>and</i> microwaves,
		and carry on above it.
	</p>
	<Widget id="band-sorter" title="Band sorter" challenge="Sort two decks: one with the ranges shown, one from memory.">
		<BandSorter />
	</Widget>
	<Callout kind="memory">
		<b>L</b>azy <b>M</b>onkeys <b>H</b>ate <b>V</b>ery <b>U</b>gly <b>S</b>ocks: <Abbr t="LF" />, <Abbr t="MF" />, <Abbr t="HF" />, <Abbr t="VHF" />, <Abbr t="UHF" /> (then <Abbr t="SHF" />). The edges: 30 k, 300 k, 3 M, 30 M,
		300 M, 3 G.
	</Callout>
	<Callout kind="ireland">
		For the Irish exam, learn the five <Abbr t="ITU" /> names with their ranges, and which <Abbr t="ITU" /> band each of your amateur bands is in: 160 m in <Abbr t="MF" />; 80 m to 10 m in <Abbr t="HF" />; 6 m, 4 m
		and 2 m in <Abbr t="VHF" />; 70 cm in <Abbr t="UHF" />. The exact band edges and power limits come in <a href="/learn/bandplans#band-table">Band plans</a>.
	</Callout>
	<Drill title="Beyond the exam five">
		<p>
			Below <Abbr t="LF" /> sits <Abbr t="VLF" /> (3–30 kHz). Above <Abbr t="UHF" /> come <Abbr t="SHF" /> (3–30 GHz), <Abbr t="EHF" /> (30–300 GHz) and <Abbr t="THF" /> (300–3000 GHz),
			where the radio spectrum ends and infrared begins.
		</p>
		<p>
			The <Abbr t="ITU" /> also names the bands by wavelength: kilometric waves (<Abbr t="LF" />), hectometric (<Abbr t="MF" />), decametric (<Abbr t="HF" />), metric (<Abbr t="VHF" />), decimetric (<Abbr t="UHF" />), centimetric (<Abbr t="SHF" />) and
			millimetric (<Abbr t="EHF" />). “Deca” means ten and “hecto” a hundred, but “deci” means a tenth: decimetric waves are tenths of a metre long (10 cm
			to 1 m).
		</p>
		<Callout kind="ireland">An Irish amateur licence also includes some bands up in <Abbr t="SHF" /> and <Abbr t="EHF" />.</Callout>
	</Drill>
	<Check qid="rw-amateur-itu" />
	<Check qid="rw-lambda-band" label="From wavelength" />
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
	.examples .card {
		padding: 0.75rem 0.9rem;
	}
	.examples p {
		margin: 0 0 0.3rem;
	}
	.order {
		font-weight: 700;
		text-align: center;
		padding: 0.6rem 0.8rem;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
	}
	.table-wrap {
		overflow-x: auto;
		margin: 0.75rem 0;
	}
	.table-wrap td.mono {
		white-space: nowrap;
	}
	.mini {
		font-size: 0.88rem;
	}
	@media (max-width: 640px) {
		.examples {
			grid-template-columns: 1fr;
		}
		/* small lettering in the drawings: let them keep a readable size and scroll sideways */
		.fig {
			overflow-x: auto;
			justify-content: flex-start;
		}
		.fig :global(svg) {
			min-width: 460px;
		}
		.fig.wide :global(svg) {
			min-width: 600px;
		}
		.table-wrap table {
			min-width: 640px;
		}
	}
</style>
