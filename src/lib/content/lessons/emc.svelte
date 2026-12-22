<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import StationPlanner from '#lib/widgets/emc/StationPlanner.svelte';
	import CommonModeLab from '#lib/widgets/emc/CommonModeLab.svelte';
	import OverdriveLab from '#lib/widgets/emc/OverdriveLab.svelte';
	import CleanKeying from '#lib/widgets/emc/CleanKeying.svelte';
	import SpurSpotter from '#lib/widgets/emc/SpurSpotter.svelte';
	import InterferenceDetective from '#lib/widgets/emc/InterferenceDetective.svelte';
	import { twoWaySvg, routesSvg, causeSvg, stationSvg } from '#lib/content/data/emc-figures';

	const FIELD = {
		E: { sym: 'E', name: 'Field strength: how hard the wave pushes on charges', unit: 'volts per metre (V/m)' },
		P: { sym: 'P', name: 'Power fed to the antenna', unit: 'watts (W)' },
		d: { sym: 'd', name: 'Distance from the antenna (far field only)', unit: 'metres (m)' }
	};
	const ESTIMATE = {
		...FIELD,
		G: { sym: 'G', name: 'Antenna gain in that direction compared with an isotropic antenna, as a plain ratio (a dipole is about 1.64)', unit: 'a plain number' }
	};
	const HARM = {
		f_n: { sym: 'f n', name: 'Frequency of the nth harmonic', unit: 'MHz' },
		n: { sym: 'n', name: 'Which harmonic: 2 for the 2nd, 3 for the 3rd…', unit: 'a whole number' },
		f: { sym: 'f', name: 'The frequency you transmit on', unit: 'MHz' }
	};
	const IMD = {
		f_IMD: { sym: 'f IMD', name: 'Frequency of a third-order intermodulation product', unit: 'MHz' },
		f_1: { sym: 'f₁', name: 'The lower of the two frequencies going into the amplifier', unit: 'MHz' },
		f_2: { sym: 'f₂', name: 'The higher of the two frequencies going into the amplifier', unit: 'MHz' }
	};
	const twoWay = twoWaySvg();
	const routes = routesSvg();
	const cause = causeSvg();
	const station = stationSvg();
</script>

<Block id="what-is-emc" title="When gadgets don’t get along" gist="EMC means electronic equipment working side by side without upsetting each other. Your station can cause interference, and it can suffer from it too." ref="§18, 18.1">
	<p>
		You press the microphone button and, next door, the garden light flicks on. You let go, and it goes off. Your radio is doing exactly what
		it should, and so (mostly) is the light. They just don’t get along.
	</p>
	<p>
		<b>Electromagnetic compatibility</b> (<Abbr t="EMC" />) is about getting along: pieces of electronic equipment working close to each other
		without upsetting each other. When they don’t, you get <b>interference</b>: an unwanted, sometimes harmful effect of a signal that wasn’t
		meant for that equipment. It might work badly, or stop working altogether.
	</p>
	<p><Abbr t="EMC" /> trouble runs both ways, and a radio station sits right in the middle:</p>
	<ul>
		<li>
			<b>You as the source.</b> Your transmissions switch on a security light, set off an alarm, or make a neighbour’s speakers crackle in time
			with your voice.
		</li>
		<li>
			<b>You as the victim.</b> A badly designed <Abbr t="LED" /> lighting system, a solar-panel inverter (the box that turns the panels’
			<Abbr t="DC" /> into mains <Abbr t="AC" />) or a cheap charger fills the bands with noise, so you can hardly hear anything.
		</li>
	</ul>
	<div class="fig">{@html twoWay}</div>
	<Callout kind="analogy">
		<p>
			Two flatmates: one practises the drums, the other is trying to sleep. Getting along takes both. The drummer plays more quietly (the
			source), and the sleeper wears earplugs (immunity). Blaming only one of them rarely fixes it.
		</p>
	</Callout>
	<p>
		A lot of trouble never happens at all if equipment is built to the <Abbr t="EMC" /> rules: in Europe, look for the <Abbr t="CE" /> mark when you buy
		(more on that in <a href="#spurious">Spurious emissions</a>). The rest takes some prevention, or a few simple fixes. This module shows you
		how interference travels, how to tell the kinds of cause apart, and how to cure each one at the right end.
	</p>
	<Callout kind="tip">
		<p>
			On the air, interference from man-made sources is <Abbr t="QRM" /> (see <a href="/learn/qcodes#signal-codes">Q-codes for signals</a>).
			“Lots of <Abbr t="QRM" /> tonight” often means someone’s gadget is spraying noise.
		</p>
	</Callout>
	<Check qid="em-emc-meaning" />
	<Check qid="em-victim-led" label="You as the victim" />
</Block>

<Block id="routes" title="Two ways in: radiated and conducted" gist="Interference travels through the air (radiated) or along wires (conducted). Any cable, or even a track on a circuit board, can act as an accidental antenna." ref="§18.1.1–18.1.2">
	<p>
		Remember from <a href="/learn/radio-waves#launch">Radio waves</a>: a changing field pushes current to and fro in any conductor it passes.
		That is all a receiving antenna is. The trouble is that a wave doesn’t check whether the wire was <i>meant</i> to be an antenna.
	</p>
	<ul>
		<li>
			<b>Radiated</b> emissions travel through the air as radio waves. Real antennas send and receive them, and so do accidental ones: speaker
			and headphone leads, computer cables, mains flexes, even the copper tracks on a circuit board (<Abbr t="PCB" />).
		</li>
		<li>
			<b>Conducted</b> emissions are <Abbr t="RF" /> currents carried along wires: the mains, a power lead, a signal cable. They take the cable
			route instead of the air route, and the circuit at the far end can’t tell the difference.
		</li>
	</ul>
	<p>At the victim’s end there are a few doors in:</p>
	<div class="fig">{@html routes}</div>
	<p>
		The same doors work the other way round: a noisy gadget leaks its noise out through its leads and the mains wiring, and your antenna picks
		it up.
	</p>
	<Callout kind="analogy">
		<p>
			Rain getting into a house: through an open window (radiated) or along a leaky pipe from the gutter (conducted). Two routes, two different
			repairs.
		</p>
	</Callout>
	<Check qid="em-radiated-def" />
	<Check qid="em-entry-path" label="Which way in?" />
</Block>

<Block id="immunity" title="Breakthrough or spurious?" gist="Either your clean signal upsets equipment that isn’t immune enough (breakthrough), or your transmitter sends junk on other frequencies (spurious emissions). The cure depends on which." ref="§18.1.3">
	<p>When your transmitter is behind the trouble, it is one of two very different things.</p>
	<p>
		<b>1. Breakthrough.</b> Your signal is legal and clean, on your own frequency. The victim simply can’t cope with it. A device’s ability to
		ignore strong signals it isn’t meant to use is its <b>immunity</b>. Electronics sold in the <Abbr t="EU" /> must follow the <Abbr t="EMC" /> rules, which
		ask for a reasonable level of immunity to legitimate radio signals. Older equipment, made before those rules, may have very little. When a
		device misbehaves because it can’t cope with a legitimate signal, that is <b>breakthrough</b>.
	</p>
	<p>
		The classic example is an old <b>security light</b>. Its <Abbr t="PIR" /> sensor watches for a warm body crossing its view, so its
		electronics are built to notice a tiny change in infrared, a faint heat glow. Electronics that touchy, made before anyone cared about
		immunity, can be jolted by a strong <Abbr t="HF" /> field instead, and the light clicks on as if someone had walked past. Newer sensors are
		built to shrug it off.
	</p>
	<h3>How breakthrough shows up</h3>
	<ul>
		<li>
			<b>Audio detection.</b> A hi-fi has no radio inside, so how does your voice come out of it? Transistors are not perfectly linear, so strong
			<Abbr t="RF" /> on an audio amplifier’s leads gets <b>detected</b>, just as the diode in a simple <Abbr t="AM" /> radio does it: the ups and downs of your
			signal’s strength come out as sound. <Abbr t="AM" /> comes through as speech you can follow, <Abbr t="SSB" /> as garbled mumbling, and <Abbr t="CW" /> as thumps in time with your
			keying. <Abbr t="FM" /> keeps a steady strength, so it often makes only a click as you start and stop.
		</li>
		<li>
			<b>Blocking.</b> A receiver tuned somewhere else, a neighbour’s <Abbr t="FM" /> radio or <Abbr t="TV" />, gets swamped by your strong signal at its input. Its first
			stage overloads and the station it wants fades or vanishes while you transmit. You met this, also called desensitisation, in
			<a href="/learn/receivers#strong-signals">Strong signals</a>. The same overloaded stage can also mix two strong signals into phantom ones
			(intermodulation), or stamp your modulation onto the station they are listening to (cross-modulation).
		</li>
	</ul>
	<p>Either way your transmitter is innocent, and the cure is at the victim’s end or in a weaker field: more on that in the toolbox below.</p>
	<p>
		<b>2. Spurious emissions.</b> Your transmitter really is sending something where it shouldn’t: a harmonic on the <Abbr t="FM" /> radio band, splatter on
		the next channel. That junk is a genuine radio signal. It can travel a long way and reach hundreds of receivers, so chasing
		it round the town with filters is hopeless: <b>spurious emissions must be cured at the transmitter</b>.
	</p>
	<p>
		The test: <i>would a good receiver tuned to the victim’s frequency hear something from you there?</i> Yes: spurious. No: breakthrough.
	</p>
	<div class="fig">{@html cause}</div>
	<p>
		One more way your clean signal can cause trouble is coming up in <a href="#common-mode">Common mode</a>: instead of arriving through the air,
		it runs back along the outside of your own feeder into the house. It upsets things in the same way, but its cure is on your feeder, so the
		detective at the end of this module treats it as a cause of its own.
	</p>
	<Callout kind="analogy">
		<p>
			A smoke alarm going off. Either your toast really is burning (spurious: real smoke where it shouldn’t be), or the alarm is so twitchy
			that steam from the shower sets it off (breakthrough: nothing is wrong with the shower; the alarm needs to be less touchy).
		</p>
	</Callout>
	<Callout kind="memory">
		<p>Breakthrough: make the victim tougher, or the field weaker. Spurious: fix the transmitter.</p>
	</Callout>
	<Callout kind="exam">
		<p>
			A low-pass filter at your transmitter removes harmonics above its cut-off frequency. It can’t cure breakthrough or blocking: your wanted signal passes straight
			through it, as it must.
		</p>
	</Callout>
	<Check qid="em-breakthrough-def" />
	<Check qid="em-audio-detect" label="How does a hi-fi hear you?" />
	<Check qid="em-two-categories" label="Whose problem?" />
</Block>

<Block id="field-strength" title="Power, distance and the near field" gist="Trouble is likelier where your field is strong. That depends on the antenna type, the power and the distance: keep electronics out of the near field and use only the power you need." ref="§18.1.4, 18.1.5, 15.2">
	<p>
		The stronger your field where the victim sits, the likelier the trouble. Field strength is measured in <b>volts per metre</b> (V/m):
		roughly, the voltage the wave pushes along each metre of wire. A 3 V/m field can push a few volts into a metre-long speaker lead, plenty
		for a sensitive amplifier to notice.
	</p>
	<p>It depends on three dials: the <b>antenna type</b>, the <b>power</b> and the <b>distance</b>.</p>
	<Formula block tex={'E \\propto \\frac{\\sqrt{P}}{d}'} symbols={FIELD} />
	<ul>
		<li>
			<b>Distance</b> (in the far field, from <a href="/learn/radio-waves#field-strength">Radio waves</a>): double the distance, half the field.
		</li>
		<li>
			<b>Power</b>: the field only grows with the square root of the power. Four times the power doubles the field; to halve the field with
			power alone, you need to cut the power to a quarter. So distance is a powerful fix, and you should never use more power than the contact
			needs.
		</li>
	</ul>
	<div class="card flat example">
		<p class="eyebrow">Worked example</p>
		<p>
			On the 20 m band (one wavelength is about 21 m), a neighbour’s hi-fi 25 m from your antenna, beyond about one wavelength and so in the far
			field where the rule works, sees 3 V/m when you run 100 W. Move the antenna so it is 50 m away: 3 ÷ 2 = <b>1.5 V/m</b>.
		</p>
		<p>Keep the antenna where it was and go from 100 W to 25 W instead: a quarter of the power, so the field halves to <b>1.5 V/m</b> again.</p>
	</div>
	<h3>The near field</h3>
	<p>
		Remember the zones from <a href="/learn/antennas#wire-to-wave">From wire to wave</a>: the simple 1/d rule is only exact from about one
		wavelength out. Closest in, in the <b>reactive near field</b> (out to between a quarter and a half of a wavelength from a dipole: 5 to 10 m
		on the 20 m band, much further on 80 m), the fields are strong, tangled and still tied to the antenna. Keep electronics, and people, out of
		it.
	</p>
	<p>
		Anything metal parked in that zone joins in. A gutter, a washing line, the house wiring, a <Abbr t="TV" /> aerial cable or a garden fence picks up
		energy and throws it back out: a second antenna you never asked for, often right beside someone’s electronics.
	</p>
	<h3>The antenna matters most</h3>
	<p>The choice of antenna, and how far its near field is from other people’s electronics, has the biggest effect of all:</p>
	<ul>
		<li>Symmetrical antennas, such as a <b>half-wave dipole</b> up in the garden, cause the least trouble.</li>
		<li>
			An <b>end-fed half-wave</b> (<Abbr t="EFHW" />) is lopsided, and its feed point often sits right by the shack window. It also needs a good
			<Abbr t="RF" /> earth (next topic).
		</li>
		<li>
			A small <b>magnetic loop</b> is tiny, but the zone of strong field around it is not. Because it fits on a balcony or a windowsill, it tends to
			end up right beside the electronics it upsets.
		</li>
		<li>A high-gain beam such as a <b>Yagi</b> concentrates power in one direction: never aim it at electronics.</li>
	</ul>
	<Widget id="station-planner" title="Where does the antenna go?" challenge="Complete all three missions.">
		<StationPlanner />
	</Widget>
	<Drill title="Estimating the field" level="rabbit">
		<p>In the far field, you can estimate the field strength from the power and the antenna’s gain in that direction:</p>
		<Formula block tex={'E \\approx \\frac{\\sqrt{30 \\times P \\times G}}{d}'} symbols={ESTIMATE} />
		<p>
			100 W into a dipole (gain about 1.64), 25 m away: √(30 × 100 × 1.64) ÷ 25 = √4920 ÷ 25 ≈ 70 ÷ 25 ≈ <b>2.8 V/m</b>. The planner above uses
			this rule. You don’t need it for the exam.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>The likelihood of interference depends on the field strength, which depends on the antenna type, the power and the distance.</p>
	</Callout>
	<Check qid="em-field-distance" />
	<Check qid="em-antenna-choice" label="Choosing an antenna" />
</Block>

<Block id="common-mode" title="Currents on the outside: common mode and chokes" gist="The signal currents inside coax are equal and opposite, so they don’t radiate. RF on the outside of the braid (common-mode current) radiates into the house; a balun or choke stops it." ref="§18.1.5, 14.8, 14.11">
	<p>
		Remember from <a href="/learn/feedlines#baluns">Common-mode current, baluns and chokes</a>: the signal currents inside coax are equal and
		opposite, so they don’t radiate, but <b>common-mode current</b> flows the same way on the outside of the braid (or on both ladder-line wires at
		once). Your own antenna puts it there: its field, or a feed point with no balun, pushes <Abbr t="RF" /> onto the outside of the feeder, and from there it
		rides the cable all the way indoors. A lot of <Abbr t="EMC" /> trouble starts right here:
	</p>
	<ul>
		<li>the feeder turns into an extra antenna running through your house;</li>
		<li>your <Abbr t="PC" />, mouse or keyboard play up, and it may be worse on one band than another;</li>
		<li>
			strong common-mode current gives <b><Abbr t="RF" /> burns</b>: a small, sharp burn where the <Abbr t="RF" /> flows into your skin, for example your lip on a metal
			microphone.
		</li>
	</ul>
	<p>And once it is indoors, it spreads to everything wired to the station: power leads, audio and computer cables.</p>
	<p>
		So look after your feeder as you learned in <a href="/learn/feedlines#twin-line">Ladder line and window line</a> and
		<a href="/learn/feedlines#coax">Coax, connectors and waveguide</a>: keep ladder line clear of metal, seal coax against water, and fit a balun
		where coax meets a dipole-type antenna.
	</p>
	<h3>Chokes</h3>
	<p>
		The cure is the choke: one of the three styles from <a href="/learn/feedlines#baluns">Baluns and chokes</a> (coax wound on a ferrite ring,
		ferrite beads, or an ugly balun), rated for your bands and your power, on the feeder before it comes indoors. For <Abbr t="EMC" />, the same trick also
		works on the victim’s side: a few turns of a speaker, mains or computer lead through a ferrite ring keep <Abbr t="RF" /> out of the equipment.
	</p>
	<p>
		An end-fed wire needs a good <b><Abbr t="RF" /> earth</b> (a ground rod or a counterpoise wire) to push against. Without one, the coax braid becomes part of the antenna and
		carries <Abbr t="RF" /> into the shack.
	</p>
	<Widget id="common-mode-lab" title="Keep RF off the outside" challenge="Quiet the shack and stop the feeder radiating in all three setups.">
		<CommonModeLab />
	</Widget>
	<Drill title="Why ferrite works" level="deeper">
		<p>
			Ferrite turns the <i>outside</i> of the cable into a coil that resists <Abbr t="RF" />, and soaks some of it up as a little heat. The signal inside
			doesn’t notice, because its two currents cancel inside the ring. A few turns through one ring work far better than one pass through a
			clip-on (a long row of clip-ons on the cable works too). Choose the ferrite mix for the band: type 31 is a common pick for <Abbr t="HF" />.
		</p>
	</Drill>
	<Callout kind="warn">
		<p>
			If a microphone or key “bites”, you have common-mode current. Fix it; don’t put up with it. The
			<a href="/learn/safety#rf-burns">Safety</a> module covers <Abbr t="RF" /> burns properly.
		</p>
	</Callout>
	<Check qid="em-cm-what" />
	<Check qid="em-choke-design" label="Chokes" />
</Block>

<Block id="cures" title="The fix-it toolbox" gist="Test with less power, then cure the cause: filters at the transmitter or at the victim, ferrite chokes and decoupling on leads, metal shielding and good earthing." ref="§18.1.5, 18.1.5.1">
	<p>
		<b>First, a test.</b> Turn the power down. If the trouble goes away, it is linked to you. Don’t just go back up: find the cause and fix it
		first. Then pick the right tool.
	</p>
	<h3>Filters</h3>
	<p>A filter passes some frequencies and blocks others (see <a href="/learn/resonance#filters">Filters</a>).</p>
	<ul>
		<li>
			An <Abbr t="HF" /> station has a <b>low-pass filter</b> after the transmitter, with its cut-off at <b>30 MHz</b>. Every <Abbr t="HF" /> band passes; harmonics above
			30 MHz, which would land on <Abbr t="FM" /> radio, <Abbr t="TV" /> and aircraft bands, are blocked. A harmonic that falls below 30 MHz (7 MHz from a 3.5 MHz
			signal, say) goes straight through, so the transmitter’s own output filters and sensible drive have to deal with that one.
		</li>
		<li>
			A <Abbr t="VHF" /> or <Abbr t="UHF" /> station uses a <b>band-pass filter</b> for its band instead: it lets only that slice through. (A 30
			MHz low-pass filter would block a 145 MHz signal completely.)
		</li>
		<li>
			A filter at the victim’s input, for example in a <Abbr t="TV" />’s aerial lead, keeps your strong signal out of equipment that isn’t
			immune enough. It is the cure for blocking.
		</li>
	</ul>
	<div class="fig">{@html station}</div>
	<Callout kind="analogy">
		<p>A low-pass filter is a doorway with a 30 MHz-high frame: everything shorter walks through, the taller harmonics bump their heads.</p>
	</Callout>
	<h3>Ferrite and decoupling on the victim’s leads</h3>
	<p>
		The feeder trick works at the victim’s end too. A ferrite ring on a lead that is acting as an accidental antenna makes the equipment
		tougher: speaker wires on a hi-fi, a headphone lead, the mouse and keyboard cables of a <Abbr t="PC" />. Wind several turns through the ring
		if you can.
	</p>
	<p>
		<b>Decoupling</b> does the same job from inside the box: a small capacitor from a lead to the metal case, right where the lead goes in.
		It offers <Abbr t="RF" /> an easy short cut to the case, so the <Abbr t="RF" /> never reaches the circuit, while the audio or <Abbr t="DC" /> on the lead carries on as
		normal. Decoupling and ferrite are often used together.
	</p>
	<h3>Shielding</h3>
	<p>
		Metal is a wall for <Abbr t="RF" />. A closed, earthed metal case stops <Abbr t="RF" /> getting out of a transmitter and stops it getting into sensitive equipment.
		Keep the lids on, and connect each box’s earth terminal to a good earth.
	</p>
	<Callout kind="warn">
		<p>
			Never run a transmitter or amplifier with its covers or shields off. <Abbr t="RF" /> leaks out, and you are exposed to dangerous voltages and fields
			too.
		</p>
	</Callout>
	<h3>Earthing</h3>
	<ul>
		<li>
			Your station’s mains supply must have a sound <b>protective earth</b>: the green-and-yellow mains earth that carries fault current away and
			blows the fuse (more in <a href="/learn/safety#mains"><AbbrText text="Mains: master switch, RCD and earth" interactive={false} /></a>).
		</li>
		<li>
			Bond the coax braid to earth where it comes into the building. That is a safety measure, and it also gives common-mode current somewhere
			to go other than your shack.
		</li>
		<li>
			A good <b><Abbr t="RF" /> earth</b> is a different thing from the mains earth. It has to offer <Abbr t="RF" /> a very easy path, carry big <Abbr t="RF" /> currents without fuss,
			and not turn into an antenna itself. Done well, it heads off many <Abbr t="EMC" /> problems and can help some antennas work better. It is also easy to
			get wrong, so ask experienced people before you build one.
		</li>
	</ul>
	<Callout kind="ireland">
		<p>
			Treat an <Abbr t="RF" /> earth like every other earth in a house: it has to be tied into the protective earth, and checked and certified by a
			qualified electrician. No <Abbr t="RF" /> earth is worth an unsafe electrical installation.
		</p>
	</Callout>
	<Drill title="Why earthing isn’t magic" level="deeper">
		<p>
			Earthing doesn’t cure everything. A long earth wire running down from an upstairs shack can resonate and act as an antenna itself, so a
			good choke on the feeder often does more than a heroic earth.
		</p>
	</Drill>
	<Callout kind="exam">
		<p><Abbr t="HF" />: a low-pass filter with a 30 MHz cut-off. <Abbr t="VHF" /> and <Abbr t="UHF" />: a band-pass filter for the band. Less power first, to test.</p>
	</Callout>
	<Check qid="em-vhf-filter" />
	<Check qid="em-lpf-least" label="What won’t help?" />
</Block>

<Block id="overdrive" title="Overdrive: harmonics and intermodulation" gist="Push an amplifier past its limit and it flattens the peaks of the wave. That creates harmonics on other bands, and intermodulation products right beside your signal." ref="§18.2, 10.7.4">
	<p>
		Distortion in a receiver only spoils things for its own listener. Distortion in a <b>transmitter</b> is broadcast to everyone, and it can
		land far outside the amateur bands. That makes it far more serious: causing <b>excessive spurious emissions</b> breaks your licence
		conditions.
	</p>
	<p>
		You first met this in <a href="/learn/components#distortion">Overdrive and distortion</a>: an <b>overdriven</b> amplifier flattens the peaks,
		and a flattened wave is made of new frequencies that were never in your signal, harmonics and intermodulation. In a transmitter that is an
		<Abbr t="EMC" /> problem, because those new frequencies go out on the air. Here is where they land.
	</p>
	<p><b>Harmonics</b> (from <a href="/learn/ac-signals#harmonics">Harmonics</a>): exact multiples of your frequency.</p>
	<Formula block tex={'f_n = n \\times f'} symbols={HARM} />
	<p>
		3.55 MHz doubles to 7.10 MHz, in the 40 m band: one amateur band can interfere with another. And 21.2 MHz × 5 = 106.0 MHz, right in the <Abbr t="FM" />
		broadcast band. These are the neighbours harmonics most often land on:
	</p>
	<table class="mini">
		<thead><tr><th>Who uses it</th><th>Range</th><th>Hit by, for example</th></tr></thead>
		<tbody>
			<tr><td><Abbr t="FM" /> broadcast radio</td><td>87.5–108 MHz</td><td>5 × 21.2 = 106.0 MHz</td></tr>
			<tr><td>Aircraft: navigation beacons, then pilots’ voice channels</td><td>108–137 MHz</td><td>4 × 28.2 = 112.8 MHz</td></tr>
			<tr><td>Short-range gadgets: car key fobs, wireless doorbells</td><td>433.05–434.79 MHz</td><td>3 × 144.4 = 433.2 MHz</td></tr>
			<tr><td><Abbr t="UHF" /> television</td><td>470–694 MHz</td><td>4 × 145.5 = 582.0 MHz</td></tr>
		</tbody>
	</table>
	<p class="small muted">Approximate European allocations. A 2 m station’s 3rd harmonic lands among the 433 MHz gadgets; <Abbr t="HF" /> and 6 m harmonics can hit <Abbr t="FM" /> radio and aircraft.</p>
	<p>
		<b>Intermodulation</b> (<Abbr t="IMD" />): remember the <b>third-order</b> products from
		<a href="/learn/components#distortion">Overdrive and distortion</a>:
	</p>
	<Formula block tex={'f_{\\text{IMD}} = 2f_1 - f_2 \\quad\\text{and}\\quad 2f_2 - f_1'} symbols={IMD} />
	<p>
		Two parts of your signal at 7.050 and 7.052 MHz give 7.048 and 7.054 MHz: right beside you, inside the band, much too close for any filter
		to separate. On a waterfall they show as extra lines either side of an overdriven signal.
	</p>
	<p>
		The same mixing happens in a neighbour’s overloaded receiver, with the same formula (you met it in
		<a href="/learn/receivers#strong-signals">Strong signals</a>).
	</p>
	<p>
		You don’t need an external amplifier to overdrive something. Too much microphone gain, or too much audio from a computer for data modes,
		overdrives the transmitter’s own amplifiers. Even the <Abbr t="ALC" /> from <a href="/learn/transmitters#linear">Linear amplifiers</a> can
		join in: fed audio that is far too hot, it yanks the level about abruptly, and those sudden jumps clip the signal too.
	</p>
	<Callout kind="analogy">
		<p>
			A cheap phone speaker at full volume. Past a point the cone can’t move any further, the sound turns harsh and buzzy, and that buzz is new
			frequencies that were never in the music.
		</p>
	</Callout>
	<Widget id="overdrive-lab" title="Drive it clean" challenge="Complete all three missions.">
		<OverdriveLab />
	</Widget>
	<Callout kind="exam">
		<p>
			Harmonic: n × f. Third-order <Abbr t="IMD" />: 2f₁ − f₂ and 2f₂ − f₁. A 30 MHz low-pass filter removes harmonics above 30 MHz, but not the products beside your
			signal. Overdrive is the main cause of most distortion: never overdrive any amplifier, inside the radio or outside it.
		</p>
	</Callout>
	<Check qid="em-harmonic-service" />
	<Check qid="em-imd3" label="Find the product" />
</Block>

<Block id="too-wide" title="Splatter and key clicks" gist="A distorted signal grows wider than its fair share and spills onto neighbouring frequencies: splatter on voice, key clicks on CW and data. Sane audio levels and smooth keying keep it narrow." ref="§18.2, 11.8.3">
	<p>Every mode has a fair share of the band. A distorted signal takes far more, and the extra lands on your neighbours:</p>
	<table class="mini">
		<thead><tr><th>Mode</th><th>Fair share</th><th>Distorted</th></tr></thead>
		<tbody>
			<tr><td><Abbr t="SSB" /> voice</td><td>about 2.7 kHz</td><td>over 7 kHz (splatter)</td></tr>
			<tr><td><Abbr t="CW" /></td><td>50–200 Hz</td><td>over 2 kHz (key clicks)</td></tr>
			<tr><td><Abbr t="FSK" /> data</td><td>about 300 Hz</td><td>over 3 kHz (no pulse shaping)</td></tr>
		</tbody>
	</table>
	<p>
		<b>Splatter.</b> To someone tuned a few kHz away, an overdriven <Abbr t="SSB" /> or <Abbr t="AM" /> voice arrives as harsh, choppy noise that rises and
		falls with the speech: clearly a person talking, loud enough to wreck their contact, impossible to follow. An over-deviated <Abbr t="FM" />
		signal pushes into the next channel and leaves the speech there warbled or unreadable. The cause is overdrive: too much mic gain,
		processing or computer audio.
	</p>
	<p>
		<b>Key clicks.</b> <Abbr t="CW" /> switches the carrier on and off. The <b>rise time</b> (and fall time) is how long the carrier takes to go from nothing
		to full strength. Switch it too abruptly and every key-down and key-up throws out a sharp tick that neighbours hear up and down the band, in
		time with your sending. About <b>4–6 ms</b> is a good choice (from <a href="/learn/modulation#cw"><AbbrText text="CW" interactive={false} /></a> and
		<a href="/learn/transmitters#cw-tx"><AbbrText text="The CW transmitter" interactive={false} /></a>). Overdrive and high power make clicks worse.
	</p>
	<p>
		The same goes for every digital mode, such as <Abbr t="FSK" /> and <Abbr t="PSK" />: each switch between states needs rounding off. That is called
		<b>pulse shaping</b>. Without it, or with an overdriven amplifier, a data signal spreads over kilohertz. Older <Abbr t="CW" /> transmitters do the rounding
		with a <b>key-click filter</b>: a low-pass filter on the keying itself, which softens each edge before the radio signal is made.
	</p>
	<Callout kind="analogy">
		<p>
			Slamming a door versus closing it gently. The slam is heard all over the house (a wide signal); the gentle close only in the room
			(narrow). Same door, and it ends up just as shut.
		</p>
	</Callout>
	<Widget id="clean-keying" title="Mind the neighbours" challenge="Complete all four missions.">
		<CleanKeying />
	</Widget>
	<Callout kind="exam">
		<p>
			Key clicks: keying edges too fast. Splatter: overdrive or too much mic gain. Neither is cured by the antenna, and a low-pass filter after the
			transmitter can’t remove them, because they sit right beside your signal.
		</p>
	</Callout>
	<Check qid="em-key-click-cause" />
	<Check qid="em-lpf-splatter" label="Will a filter fix it?" />
</Block>

<Block id="spurious" title="Spurious emissions and the law" gist="Every transmitter sends a little junk besides its wanted signal. Small amounts are allowed; above the regulator’s limits they are excessive, illegal, and must be fixed at the source." ref="§18.2.1, 22.11, 22.12">
	<p>
		Even a top-quality transmitter, used gently and exactly as its maker intended, gives out a little more than the one signal you want. Those
		unwanted extras are <b>spurious emissions</b> (or spurious radiation). Here is where they come from:
	</p>
	<ul>
		<li><b>self-oscillation</b>: an amplifier that starts to “sing” on its own, just beside the frequency it is working on;</li>
		<li>
			<b>parasitic oscillation</b>: a stray feedback path inside makes an amplifier oscillate somewhere unrelated, perhaps tens of MHz away, and
			it stays put when you retune;
		</li>
		<li>mixers, multipliers, modulators and converters: mixing is their job, and they always leave a few unwanted mixing products behind;</li>
		<li>frequency synthesisers: small stray signals, plus <b>phase noise</b>, a soft skirt of noise either side of your signal;</li>
		<li>amplifiers: none is perfectly linear, so a trace of harmonics is always there;</li>
		<li>filters: none removes everything it should, so a little of the unwanted stuff still gets out;</li>
		<li>
			pushing the modulation too far: <b>overmodulation</b> on <Abbr t="AM" /> or <Abbr t="SSB" />, or <b>over-deviation</b> on <Abbr t="FM" /> (loud, high-pitched audio swinging the
			frequency further than the deviation it is set for).
		</li>
	</ul>
	<p>
		Since zero is impossible, the rules set a ceiling instead: a small amount is allowed. Above that ceiling it is an <b>excessive spurious
		emission</b>: illegal, and the fix belongs at the source.
	</p>
	<Widget id="spur-spotter" title="Name that spur" challenge="Identify all six unwanted signals.">
		<SpurSpotter />
	</Widget>
	<Callout kind="ireland">
		<p>
			The limits are in <Abbr t="ComReg" />’s Amateur Station Licence Guidelines (document 09/45). They depend on the band and on when the
			transmitter was installed. You don’t need the numbers for the exam, but you must know what they are for: your licence forbids causing
			harmful interference to other licensed services.
		</p>
	</Callout>
	<h3>The <Abbr t="CE" /> mark, and building your own</h3>
	<p>
		Radio equipment sold to the public in the <Abbr t="EU" /> carries the <b><Abbr t="CE" /> mark</b>: the maker declares it meets the Radio Equipment Directive
		(<Abbr t="RED" />), the <Abbr t="EMC" /> Directive and the safety rules (see <a href="/learn/licence#ce-marking"><AbbrText text="CE marking" interactive={false} /></a>).
	</p>
	<p>
		Licensed amateurs may build, assemble and modify their own equipment and use it without the <Abbr t="CE" /> mark: home-made gear, kits they put together,
		and gear they have changed. That freedom comes with a duty: with no maker to vouch for it, <b>you</b> are responsible for its safety and
		for keeping its emissions within the limits.
	</p>
	<Callout kind="analogy">
		<p>
			A car’s exhaust. Every engine gives off something, and the law sets limits. A car pouring out black smoke fails its test and has to be
			fixed. Handing the neighbours gas masks doesn’t count.
		</p>
	</Callout>
	<Check qid="em-spurious-causes" />
	<Check qid="em-homebrew-harmonic" label="Home-made gear" />
</Block>

<Block id="detective" title="Interference detective" gist="Work a complaint like a detective: is it linked to your transmissions, is it your wanted signal or junk, and which end needs the fix?" ref="§18">
	<p>
		One day a neighbour may knock on your door. Stay calm and friendly: most neighbours just want their <Abbr t="TV" /> back. Check your own house first.
		Does your own <Abbr t="TV" /> or hi-fi do the same thing? Then work through it step by step:
	</p>
	<ol>
		<li>Make sure it only happens when you transmit. Note the band, mode, power and time.</li>
		<li>Try less power. If that helps, the link to you is proven.</li>
		<li>
			Work out what is reaching the victim: your wanted signal through the air (breakthrough) or along the outside of your cables (common mode),
			unwanted emissions from your transmitter (spurious), or nothing from you at all.
		</li>
		<li>Apply the cure at the right end: the victim, your feeder, or your transmitter.</li>
		<li>Go back to normal power and check it’s really fixed.</li>
	</ol>
	<p>
		If <i>you</i> are the victim, of <Abbr t="LED" /> lighting or a solar inverter for example, the same calm approach works. Identify the source politely.
		Nothing on your transmitter can fix somebody else’s noise.
	</p>
	<Widget id="interference-detective" title="Interference detective" challenge="Solve four cases.">
		<InterferenceDetective />
	</Widget>
	<Drill title="The dummy-load test" level="deeper">
		<p>
			Transmit into a <a href="/learn/measurements#dummy-load">dummy load</a> instead of the antenna. If the trouble stops, it was coming from
			the antenna’s signal. If it carries on, <Abbr t="RF" /> is escaping from the rig itself, its cables or the mains.
		</p>
	</Drill>
	<Callout kind="tip">
		<p>Keep notes: date, time, band, mode and power. They make the detective work easy, and they help if the regulator ever investigates.</p>
	</Callout>
	<Check qid="em-diagnose" />
	<Check qid="em-steps-order" label="In what order?" />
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
	@media (max-width: 640px) {
		.fig {
			justify-content: flex-start;
			overflow-x: auto;
		}
		.fig :global(svg) {
			min-width: 460px;
		}
	}
	.example {
		padding: 0.75rem 0.9rem;
		margin: 0.75rem 0;
	}
	.example p {
		margin: 0 0 0.3rem;
	}
	.mini {
		font-size: 0.9rem;
	}
	.mini td,
	.mini th {
		padding: 0.25rem 0.55rem;
		vertical-align: top;
	}
</style>
