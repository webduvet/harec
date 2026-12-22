<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import ShockPath from '#lib/widgets/safety/ShockPath.svelte';
	import RcdLab from '#lib/widgets/safety/RcdLab.svelte';
	import PlugBench from '#lib/widgets/safety/PlugBench.svelte';
	import DischargeDrill from '#lib/widgets/safety/DischargeDrill.svelte';
	import NeonProbe from '#lib/widgets/safety/NeonProbe.svelte';
	import ExposurePlanner from '#lib/widgets/safety/ExposurePlanner.svelte';
	import StationInspector from '#lib/widgets/safety/StationInspector.svelte';
	import { mastSvg, zonesSvg } from '#lib/content/data/safety-figures';

	const FAR = {
		E_1: { sym: 'E₁', name: 'Electric field strength at the first distance', unit: 'volts per metre (V/m)' },
		E_2: { sym: 'E₂', name: 'Electric field strength at the second distance', unit: 'volts per metre (V/m)' },
		d_1: { sym: 'd₁', name: 'First distance from the antenna', unit: 'metres (m)' },
		d_2: { sym: 'd₂', name: 'Second distance from the antenna, in the same direction', unit: 'metres (m)' }
	};
	const ESTIMATE = {
		E: { sym: 'E', name: 'Electric field strength (not emf!)', unit: 'volts per metre (V/m)' },
		EIRP: { sym: 'EIRP', name: 'Effective isotropic radiated power in the direction you are looking at', unit: 'watts (W)' },
		d: { sym: 'd', name: 'Distance from the antenna, in its far field', unit: 'metres (m)' }
	};
	const mast = mastSvg();
	const zones = zonesSvg();
</script>

<Block id="body" title="Electricity and your body" gist="It is current, not voltage, that harms you: about 50 mA across the chest can stop a heart. Wet skin and a path across the chest make it far worse." ref="§19, 19.3–19.3.1">
	<p>
		Amateur radio has a long and very good safety record. But look at what a station puts in one room: mains electricity, big batteries, high
		voltages, tall metal masts and strong radio signals. None of it is dangerous if you know the rules, and your licence makes you responsible
		for knowing them (more on that in <a href="#duty">the last topic</a>). Start with the most basic question: what does electricity do to a
		person?
	</p>
	<p>
		Your body is mostly salty water, and salty water conducts. The main barrier is your <b>skin</b>. Dry skin is like a raincoat that keeps most
		of the current out; wet, sweaty or cut skin lets it straight in.
	</p>
	<p>
		Remember <a href="/learn/electricity#ohms-law">Ohm’s law</a>: the current is the voltage divided by the resistance. The voltage is only the
		push. What upsets your nerves and your heart is the <b>current</b> that actually flows through you.
	</p>
	<Formula block tex={'I = \\frac{V}{R}'} />
	<table class="feel">
		<thead><tr><th>Current through the body</th><th>What it does (roughly)</th></tr></thead>
		<tbody>
			<tr><td class="mono">about 1 mA</td><td>A faint tingle, if you notice it at all</td></tr>
			<tr><td class="mono">about 10 mA</td><td>Painful. Your muscles clamp, and you may not be able to let go</td></tr>
			<tr><td class="mono">about 50 mA</td><td>Across the chest, it can throw the heart into <b>fibrillation</b>: it quivers instead of pumping. Often fatal.</td></tr>
		</tbody>
	</table>
	<p class="small">
		A milliamp (mA) is a thousandth of an amp (see <a href="/learn/electricity#units">prefixes</a>). A phone charger pushes about 2 A, which is
		2000 mA, into your phone. A fortieth of that, through your chest, can kill.
	</p>
	<p>
		So why does voltage matter at all? Because it decides how much current can get through your resistance. Mains voltage breaks through even
		dry skin. And when everything is against you (wet hands, a cut, a firm grip on metal) even about <b>30 V</b> can push a deadly current.
	</p>
	<p>
		The <b>path</b> matters too. Current has to go in somewhere and come out somewhere else. A bird sitting on a power line is fine: nothing
		connects it to anything else, so no current flows through it. The worst path for you is <b>hand to hand</b>, straight across your chest
		past your heart. Hand to feet, through a damp floor, is bad as well.
	</p>
	<Callout kind="memory">
		<p>Voltage is the push, current is the punch. Fifty milliamps across the chest is a knockout.</p>
	</Callout>
	<Widget id="shock-path" title="How much current?" challenge="Complete all three missions.">
		<ShockPath />
	</Widget>
	<h4>The one-hand rule</h4>
	<p>
		Near high voltage, keep <b>one hand behind your back</b> (or in a pocket), and stand on something that insulates you, such as a dry rubber
		mat. If you do touch something live, the current then has no way out through your other hand or your feet.
	</p>
	<h4>If someone gets a shock</h4>
	<ol>
		<li><b>Switch off the power</b> before you touch them.</li>
		<li>Make sure they are in a <b>safe place</b>.</li>
		<li><b>Call for help.</b></li>
		<li>Start <Abbr t="CPR" /> if it is needed, and if you are trained to do it.</li>
	</ol>
	<Callout kind="warn">
		<p>Never grab someone who is still touching a live conductor. While the power is on, you become part of the circuit too. Power off first.</p>
	</Callout>
	<Callout kind="exam">
		<p>
			Current kills, not voltage on its own. About <b>50 mA</b> through the chest can be fatal, and even <b>30 V</b> can kill in bad
			conditions. The worst path is hand to hand across the chest: work with one hand behind your back.
		</p>
	</Callout>
	<Drill title="Why doesn’t a car battery shock you, when it can melt a spanner?">
		<p>
			Through dry skin your body might have 40&nbsp;000&nbsp;Ω between the hands. 12&nbsp;V ÷ 40&nbsp;000&nbsp;Ω is 0.3&nbsp;mA: you won’t even feel it. But a steel spanner
			dropped across the terminals has a tiny resistance, so the same 12 V pushes hundreds of amps through it. That is a fire risk, not a shock
			risk: see <a href="#batteries">Batteries, vehicles and fumes</a>.
		</p>
	</Drill>
	<Drill title="AC or DC?" level="deeper">
		<p>
			The thresholds in the table are for mains <Abbr t="AC" />. <Abbr t="DC" /> needs somewhat more current for the same effect, but it is just
			as able to kill. Never treat a <Abbr t="DC" /> supply as harmless because it isn’t the mains.
		</p>
	</Drill>
	<Drill title="What fibrillation is" level="rabbit">
		<p>
			Your heart beats because a tiny electrical signal sweeps across it in a fixed order, so the muscle squeezes together. A shock through the
			chest can scramble that timing: every part twitches on its own, and the heart wobbles like a bag of worms instead of pumping. A
			defibrillator (the box in airports and gyms) gives one big, controlled shock that resets the timing so the normal beat can restart.
		</p>
	</Drill>
	<Check qid="sf-current-kills" />
	<Check qid="sf-shock-order" label="What do you do first?" />
</Block>

<Block id="mains" title="Mains: master switch, RCD and earth" gist="A double-pole master switch, a 30 mA RCD and a properly bonded protective earth stand between a fault and you. Fuses protect cables, not people." ref="§19.4–19.4.3">
	<p>
		It isn’t some exotic high voltage that causes most fatal electrical accidents: it is ordinary 230 V mains (<a href="/learn/ac-signals#mains"
			>about 325 V at its peaks</a
		>). Three wires go to every socket:
	</p>
	<ul>
		<li><b>Live</b> (<span class="wire brown"></span>brown) brings the current to the appliance.</li>
		<li><b>Neutral</b> (<span class="wire blue"></span>blue) takes it back again.</li>
		<li>
			<b>Earth</b> (<span class="wire gy"></span>green with a yellow stripe) normally carries nothing at all. It is the emergency exit for current
			when something goes wrong.
		</li>
	</ul>
	<h4>One switch to kill it all</h4>
	<p>
		Your station should have one <b>master switch</b> that cuts the power to everything. It must be <b>double-pole</b>: it breaks both live and
		neutral, so nothing is left connected. Put it where it can be reached fast (by the door is ideal), label it, and make sure everyone in the
		house knows what it is for. In an emergency, the person who needs it may not be you.
	</p>
	<h4>The <Abbr t="RCD" /></h4>
	<Callout kind="analogy">
		<p>
			Picture a doorman at a club with a clicker in each hand: one counts people going in, the other counts them coming back out the same way.
			If fewer come out than went in, someone has left by another route. The doorman slams the doors.
		</p>
	</Callout>
	<p>
		A <b>residual current device</b> (<Abbr t="RCD" />; older ones are called <Abbr t="ELCB" />s) does exactly that with current. It compares the
		current going out on live with the current coming back on neutral. Normally they are equal. If they differ by its rating, usually
		<b>30 mA</b>, some current is escaping another way, perhaps through a person to earth, and it switches off in a fraction of a second.
	</p>
	<Formula block tex={'I_{\\text{leak}} = I_{\\text{live}} - I_{\\text{neutral}}'} />
	<p>
		<Abbr t="RCD" text="RCDs" /> usually live in the fuse box, and each has a <b>TEST</b> button. Press it at least <b>twice a year</b>: it should trip at once.
	</p>
	<p>
		Why isn’t a fuse enough? A fuse, or the <b>miniature circuit breaker</b> (<Abbr t="MCB" />) that does the same job in a modern fuse box,
		reacts to amps. It is there to stop the cables overheating. The 50 mA that can stop your heart is far too small to trouble a 13 A fuse.
		Only an <Abbr t="RCD" /> notices it.
	</p>
	<Callout kind="warn" title="What an RCD can’t see">
		<p>
			An <Abbr t="RCD" /> only notices current that goes missing. Touch live and neutral at the same time (one hand on each) and the current goes in on live,
			through you, and back on neutral. Nothing goes missing, so the <Abbr t="RCD" /> can’t tell you from a lamp. It is a safety net, never a reason to work on
			live equipment.
		</p>
	</Callout>
	<Widget id="rcd-lab" title="Fuse or RCD?" challenge="Complete all five missions.">
		<RcdLab />
	</Widget>
	<h4>Protective earth</h4>
	<p>
		Every metal case you can touch should be connected to earth through a low-resistance path. Then, if a loose live wire touches the case, a
		huge current rushes down the earth wire and blows the fuse (or trips the breaker) at once, instead of leaving the case live and waiting for
		someone to touch it.
	</p>
	<ul>
		<li>
			Radio gear that runs on 12–14 V <Abbr t="DC" /> gets no earth from its supply, so connect its <b>earth terminal</b> to an earthing point.
		</li>
		<li>
			Give each unit its <b>own strap</b> to one common earthing point. Don’t chain them
			(radio to amplifier to power supply to earth): unplug the middle one and the rest lose their earth.
		</li>
		<li>Use straps or cables thick enough for the biggest current they might ever carry.</li>
		<li>Microphones and Morse keys must be either fully insulated or properly earthed.</li>
		<li>
			Every earth in the station, including any earth rod for an antenna, must be <b>bonded</b> (connected) to the house’s protective earth.
		</li>
	</ul>
	<Callout kind="warn">
		<p>
			Separate earths that aren’t bonded together can sit at different voltages during a fault, sometimes one far away on the network. A person
			touching two of them completes the circuit. Unbonded earths can kill.
		</p>
	</Callout>
	<Callout kind="ireland">
		<p>
			Everything must comply with the Irish electrical rules. The station’s supply, its safety devices and any protective earth should be
			installed or certified by an electrician registered with Safe Electric, who gives you a completion certificate. If your house wiring is
			old, have it inspected before you build a station. Earthing advice written for other countries (the United States especially) can create a lethal
			hazard here: follow the Irish rules.
		</p>
	</Callout>
	<Drill title="Straps or round wire?" level="deeper">
		<p>
			For the mains, any thick enough conductor will do. But an earth that also has to carry <Abbr t="RF" /> works better as a wide, flat copper
			strap: it stays an easy path at radio frequencies, where a thin round wire becomes surprisingly poor. Braided strap is flexible, but it
			must be kept dry or it corrodes.
		</p>
	</Drill>
	<Drill title="RF earth and protective earth" level="deeper">
		<p>
			Some antennas need an <Abbr t="RF" /> earth (a rod or a set of buried wires) to work well. That is a different job from the protective earth, which is
			there to keep you alive, and the protective earth always comes first. An <Abbr t="RF" /> earth must never weaken it: bond the two together and have an
			electrician check it.
		</p>
	</Drill>
	<Drill title="Why foreign earthing advice is dangerous" level="rabbit">
		<p>
			Countries wire their supplies differently. Modern Irish homes use the <Abbr t="TN-C-S" /> system, where neutral and earth share one
			conductor up to the house. On top of that, the network operator, the <Abbr t="ESB" />, gives every second overhead pole its own earth rod
			and bonds everything carefully. Advice written for a different system (many American books assume one) can, if a fault happens elsewhere
			on the network, put dangerous voltages on your taps, sinks and radio.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>
			An <Abbr t="RCD" /> trips when live and neutral differ by its rating, usually 30 mA: test it at least twice a year. Fuses and <Abbr t="MCB" text="MCBs" /> don’t protect people.
			Master switch: double-pole, and known to everyone. Brown live, blue neutral, green/yellow earth.
		</p>
	</Callout>
	<Check qid="sf-fuse-vs-rcd" />
	<Check qid="sf-wire-colours" label="Wire colours" />
</Block>

<Block id="fuses" title="Plugs, cables and fuses" gist="A fuse protects the cable and the equipment, not you. Work out the current with I = P ÷ V, then choose the lowest rating just above it." ref="§19.4.3–19.4.4">
	<p>
		A fuse is a deliberate weak link: a thin wire that melts and breaks the circuit before the cable or the equipment can overheat and catch
		fire. Always switch off and unplug before you change one.
	</p>
	<p>
		To choose one, find the current the device draws. If its label gives watts, turn round the <a href="/learn/electricity#power">power formula</a>
		P = V × I:
	</p>
	<Formula block tex={'I = \\frac{P}{V}'} />
	<p>Then pick the <b>lowest standard rating a little above</b> that current.</p>
	<Callout kind="analogy">
		<p>
			Fuses are like shoes. Too small and they pinch: the fuse blows every time you switch on. Three sizes too big and they fall off: a fault can
			overheat the lead long before the fuse notices. Pick the smallest size that fits comfortably.
		</p>
	</Callout>
	<div class="card flat example">
		<p class="eyebrow">Example</p>
		<p>A 450 W bench power supply on 230 V: I = 450 ÷ 230 = <b>1.96 A</b>. The next rating up is 3&nbsp;A, so fit a <b>3&nbsp;A</b> fuse, not 13&nbsp;A.</p>
	</div>
	<p>
		Why not just fit a big one to be safe? Because a fuse only blows <b>quickly</b> on a big overload. A fault that draws, say, one and a half times
		its rating can take a long time to blow it, and while it waits it protects nothing. So keep the rating close to what the device really needs.
	</p>
	<p>Turn the formula round and you get the most power each fuse allows on 230 V:</p>
	<Formula block tex={'P_{\\text{max}} = V \\times I_{\\text{fuse}}'} />
	<p class="mono small center">3 A × 230 V = 690 W · 5 A × 230 V = 1150 W · 13 A × 230 V = 2990 W</p>
	<p class="small">These are the limits with no margin at all: keep the load a bit below them, or use the next rating up.</p>
	<h4>Where fuses go</h4>
	<ul>
		<li>In a fused mains plug, the fuse sits in the <b>live</b> wire, on the equipment side of the switch.</li>
		<li>
			On <Abbr t="DC" /> leads, put the fuse at the <b>power supply or battery end</b>, so it protects the whole length of the lead, and usually in
			<b>both</b> the positive and the negative. A fused distribution strip with car-style blade fuses is a neat way to feed several radios.
		</li>
		<li>Inside equipment, too: many radios have their own fuse.</li>
	</ul>
	<p>
		And the cable itself: its insulation must be undamaged, and its wires thick enough (enough cross-sectional area) for the biggest current it
		will carry.
	</p>
	<Widget id="plug-bench" title="Wire it, fuse it" challenge="Wire the plug, then fuse all five appliances.">
		<PlugBench />
	</Widget>
	<Callout kind="ireland">
		<p>
			Irish and British three-pin plugs carry their own fuse, usually 3 A, 5 A or 13 A. Most plugs in continental Europe have no fuse: they rely on
			the circuit breakers in the fuse box and the fuses inside the equipment.
		</p>
	</Callout>
	<Drill title="Fast and slow fuses" level="deeper">
		<p>
			How quickly a fuse blows depends on how far the current is above its rating. Some fuses are made to blow very fast, to protect delicate
			electronics. Others (“slow-blow” or “anti-surge”) are made to survive the brief rush of current when something like a big transformer is
			switched on. Always replace a fuse with the same type and rating.
		</p>
	</Drill>
	<Drill title="Why the fuse goes in the live" level="deeper">
		<p>
			If the fuse were in the neutral, a fault would blow it and the device would stop working, but every part inside would still be connected to
			the live supply. Someone opening it up to see what was wrong could get a shock. With the fuse in the live, a blown fuse disconnects the
			live itself.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>Fuse from watts: I = P ÷ V, then the next standard rating up. A 920&nbsp;W amplifier: 920&nbsp;÷&nbsp;230 = 4&nbsp;A, so a 5&nbsp;A fuse.</p>
	</Callout>
	<Check qid="sf-fuse-pick" />
</Block>

<Block id="high-voltage" title="High voltage and live work" gist="Valve amplifiers run on thousands of volts, and their capacitors stay charged after switch-off. Discharge, check the meter, measure, and only then touch." ref="§19.4.5–19.4.6">
	<p>
		Most modern radios run from 13.8 V. Big valve amplifiers are different. A <b>valve</b> (you met them in
		<a href="/learn/components#valves-ics">Valves and chips</a>) needs <b>thousands of volts</b>, from a power supply that can also deliver serious
		current. That combination is lethal.
	</p>
	<p>
		Inside that supply sit big <b>smoothing capacitors</b> (see <a href="/learn/components#smoothing-regulation">Smoothing, regulating, and
		switch-mode supplies</a>), and switching off doesn’t empty them. A high-voltage capacitor can stay charged for months, even years.
	</p>
	<p>Three things stand between you and that charge:</p>
	<ul>
		<li>
			<b>Interlocks.</b> A micro-switch on the cover cuts the high-voltage supply as soon as the cover is lifted. (It cuts the supply: the
			capacitors stay charged.)
		</li>
		<li>
			<b>Bleeder resistors</b>, which you met in <a href="/learn/components#smoothing-regulation">Smoothing</a>, slowly drain the capacitors after
			switch-off. Bleeders are a common point of failure, and they fail silently. Never rely on one.
		</li>
		<li>
			<b>A shorting stick.</b> An insulated rod with a metal hook wired to the chassis. Touch the hook across each capacitor and it is discharged
			for certain, before your hands go anywhere near.
		</li>
	</ul>
	<p>
		Then <b>measure</b>. But a meter with a flat battery, a blown fuse or a broken lead reads 0 V on everything, live or not. So first check it on
		a source you know is live, then measure. It is like pressing a smoke alarm’s test button before trusting its silence.
	</p>
	<Callout kind="warn">
		<p>
			The meter and its leads must be rated for the voltage. An ordinary multimeter is built for no more than about 1000 V, so thousands of volts
			need a probe made for high voltage. No suitable probe, or no experience with this? Leave the amplifier closed and ask someone who has both.
		</p>
	</Callout>
	<Widget id="discharge-drill" title="Before you touch" challenge="Get safely inside the amplifier in all three rounds.">
		<DischargeDrill />
	</Widget>
	<h4>When it has to stay switched on</h4>
	<p>Sometimes an adjustment can only be made with the power on. Then:</p>
	<ul>
		<li>Plug it in through a 30 mA plug-in <Abbr t="RCD" /> if the circuit doesn’t already have one.</li>
		<li>Take off your watch, rings and other jewellery: metal can short a circuit, get red hot, or carry current through you.</li>
		<li>Use <b>one hand</b>, and keep the other away from anything earthed. Never give current a path from one hand across your chest to the other.</li>
	</ul>
	<Callout kind="warn">
		<p>
			Never work inside a valve amplifier or its power supply until it is unplugged, discharged with a shorting stick, and measured with a meter
			you have just proved works.
		</p>
	</Callout>
	<h4>One more safeguard: the <Abbr t="RF" /> choke</h4>
	<p>
		The valve in an amplifier has thousands of volts of <Abbr t="DC" /> on it, and the radio signal is taken off through a
		<b>capacitor</b>, which passes the signal but blocks the <Abbr t="DC" />. If that capacitor ever fails short, the <Abbr t="DC" /> would go straight out to your coax
		and antenna. So good amplifiers also fit an <b><Abbr t="RF" /> choke</b> (a coil, which passes <Abbr t="DC" /> easily but blocks radio frequencies) from the output
		socket to ground. Normally it does nothing; after such a failure it shorts the high voltage to ground and blows a fuse, instead of putting
		it on your antenna.
	</p>
	<Callout kind="exam">
		<p>
			Bleeder resistor: drains the smoothing capacitors (but never trust it). Shorting stick: always, before touching. Interlock: cuts the high
			voltage when the cover is off. Check the meter on a known live source before believing 0 V.
		</p>
	</Callout>
	<Check qid="sf-shorting-stick" />
</Block>

<Block id="batteries" title="Batteries, vehicles and fumes" gist="A 12 V battery won’t shock you, but a short circuit across it can start a fire. In the car, drive first and radio second; at the bench, keep the fumes out of your lungs." ref="§19.5, 19.7">
	<p>
		A car battery or a big lithium pack can’t push a dangerous current through dry skin at 12&nbsp;V. Its danger is the other kind: it can push
		<b>hundreds of amps</b> through a piece of metal. Drop a spanner across the terminals and it glows red hot, welds itself in place and can
		start a fire. A spark can even set off the hydrogen gas that a charging lead-acid battery gives off, and the battery explodes.
	</p>
	<ul>
		<li>Fit <b>fuses in both the positive and negative leads</b>, close to the battery.</li>
		<li>Never short-circuit a battery, even for a moment “to see if it is charged”.</li>
	</ul>
	<h4>In the car</h4>
	<ul>
		<li>Mount everything <b>securely</b>: in a crash, a loose radio becomes a missile.</li>
		<li>Fuse both battery leads, and fit a <b>two-pole master switch</b> you can reach easily.</li>
		<li>Use a <b>hands-free</b> microphone, and make big adjustments, such as changing bands, only when you are parked.</li>
		<li>Obey the law on using radios and phones while driving.</li>
		<li>Switch off the engine <b>and the radio</b> when you refuel.</li>
		<li>Carry a suitable <b>fire extinguisher</b>.</li>
	</ul>
	<h4>At the workbench</h4>
	<ul>
		<li>
			<b>Solder</b> in a well-ventilated room (or with a fume extractor), and keep your face out of the smoke from the flux. Lead-free solder
			avoids handling lead at all.
		</li>
		<li>Wear <b>eye protection</b>: hot solder can spit.</li>
		<li><b>Solvents and cleaners</b>: don’t breathe them in, and keep them off your skin.</li>
		<li>
			Choose parts that meet the <Abbr t="EU" />’s <Abbr t="RoHS" /> rules, which limit lead, mercury, cadmium and other hazardous substances.
			Older equipment was built before these rules, so its parts may still contain them.
		</li>
	</ul>
	<Callout kind="tip" title="Charging lithium packs">
		<p>
			Use the charger made for the pack, don’t leave it charging unattended, and retire any pack that is swollen, damaged or gets hot. A lithium
			fire is very hard to put out.
		</p>
	</Callout>
	<Drill title="Radioactive valves?" level="rabbit">
		<p>
			What counts as safe has changed a lot over the years. Lead, mercury, cadmium and some flame-retardant chemicals were once everywhere in
			electronics, and some early transmitting valves were even made with uranium glass. Handle very old equipment with care.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>A big 12 V battery is a fire and explosion risk, not a shock risk: fuse both leads. Mobile: secure, hands-free, adjust when parked, off when refuelling, extinguisher.</p>
	</Callout>
	<Check qid="sf-battery-short" />
</Block>

<Block id="rf-burns" title="RF burns and hot antennas" gist="Touching a transmitting antenna can burn you. The RF voltage is highest at the ends of a dipole and the top of a vertical: keep them out of reach." ref="§19.3.2, 19.8.3">
	<p>
		<Abbr t="RF" /> current flowing into your skin heats it, fast. The result is an <b><Abbr t="RF" /> burn</b>, the most immediate danger of <Abbr t="RF" />. It can be
		on the surface or surprisingly deep, and it is very painful. Where the <Abbr t="RF" /> voltage is high, a spark (an arc) can even jump across a small
		gap to your finger, so you can be burned before you touch, and again when you do.
	</p>
	<h4>Where is the voltage?</h4>
	<p>
		Remember from <a href="/learn/antennas#half-wave">The half-wave antenna</a>: on a dipole the <b>current</b> is biggest at the centre and the
		<b>voltage</b> is highest at the two ends; on a <a href="/learn/antennas#ground-plane">quarter-wave vertical</a> the voltage peaks at the top.
		An <b>inverted-V</b> is a dipole hung from one mast, with its two halves sloping down.
	</p>
	<p>
		So a dipole’s hot spots are its <b>ends</b>, a quarter-wave vertical’s hot spot is its <b>top</b>, and an inverted-V’s ends are both hot
		<i>and</i> its lowest points.
	</p>
	<Widget id="neon-probe" title="Find the hot spots" challenge="Complete all four missions.">
		<NeonProbe />
	</Widget>
	<ul>
		<li>Keep every part of an antenna at least <b>2.4 m</b> above anywhere people can stand.</li>
		<li>Make sure no person or animal can touch it while you transmit: fence off ground-mounted verticals.</li>
		<li>Never touch an antenna unless you are sure it is not transmitting.</li>
	</ul>
	<p>
		Handheld radios are the exception: their short rubber antennas are designed to be touch-safe. Still, keep them away from your face while
		you transmit; a separate speaker-microphone helps.
	</p>
	<h4><Abbr t="RF" /> where you don’t expect it</h4>
	<p>
		<Abbr t="RF" /> can also turn up on metal that isn’t meant to carry it: the case of a badly earthed radio or amplifier, or the outside of a coax cable’s
		braid (the common-mode current from <a href="/learn/feedlines#baluns">Baluns and chokes</a> and
		<a href="/learn/emc#common-mode">Currents on the outside</a>). From there it reaches microphones and Morse keys, and you get a painful little bite on the lips or fingers every time you transmit.
	</p>
	<Callout kind="tip" title="First aid for an RF burn">
		<p>Cool it under tepid (lukewarm) running water, not ice, and get medical help if it is large or deep, just as for any other burn.</p>
	</Callout>
	<Drill title="The neon-bulb trick" level="deeper">
		<p>
			A small neon bulb glows when a high enough voltage is across it, even an <Abbr t="RF" /> voltage with no wires connected. Held on an insulated stick
			near a transmitting wire, it lights up near the ends and stays dark near the feed point. Never touch the wire, and never hold the bulb in
			your fingers.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>Highest <Abbr t="RF" /> voltage: the ends of a dipole, the top of a quarter-wave vertical. Keep antennas at least 2.4 m above where people stand. <Abbr t="RF" /> burn: tepid running water.</p>
	</Callout>
	<Check qid="sf-hot-spot" />
</Block>

<Block id="masts" title="Masts, guys and lightning" gist="Anchor guy ropes 60–80 % of the mast’s height from its base, keep masts twice their height from power lines, and disconnect feeders before a storm." ref="§19.6">
	<p>
		An antenna up a mast is a sail. On a stormy day the wind pushes on it far harder than its weight pulls down, so the mast, tower and rotator
		must all be strong enough for that <b>wind load</b>, not just the weight. Build them as a good engineer would, and plan for what happens if
		one comes down.
	</p>
	<ul>
		<li>
			Anchor <b>guy ropes</b> 60–80 % of the mast’s height away from its base. Too close and the guys mostly pull the mast down instead of
			holding it upright; much further and you need a field.
		</li>
		<li>
			Keep the mast at least <b>twice its height</b> away from overhead power lines, people and property, so nothing is in reach if it falls.
		</li>
	</ul>
	<div class="fig">{@html mast}</div>
	<Formula block tex={'d_{\\text{guy}} = 0.6 \\times H_{\\text{mast}} \\text{ to } 0.8 \\times H_{\\text{mast}}'} />
	<Formula block tex={'d_{\\text{clear}} \\geq 2 \\times H_{\\text{mast}}'} />
	<p class="small">A 10 m mast: guys anchored 6–8 m out, and at least 20 m from the nearest power line.</p>
	<Callout kind="warn">
		<p>Stay well away from overhead power lines when putting up masts and antennas, and think about where everything would land if it fell.</p>
	</Callout>
	<h4>Lightning</h4>
	<p>
		A <b>direct</b> hit carries more energy than any amateur protection can handle, so don’t plan to survive one. What you can survive is the
		surge from lightning striking nearby, which can still wreck a radio and start a fire.
	</p>
	<ul>
		<li>
			Fit <b>static dischargers</b> (lightning arrestors) in the feeders. On open-wire feeder, use the spark-gap type: like a pressure-relief
			valve, it lets a big surge jump to earth.
		</li>
		<li>Stop the surge <b>before it gets into the house</b>: the protection goes outside, where the feeders come in.</li>
		<li>Storm on the forecast? <b>Disconnect the feeders and earth them</b>, outside if you can.</li>
		<li>When you aren’t on the air, leave the antennas earthed.</li>
		<li>
			A tall tower gets <b>ground rods</b>: one for each leg, bonded together with a heavy conductor. Rods should be at least 1.5–2.4 m long and
			12.5 mm across, of copper, galvanised steel or stainless steel. Ask an electrician whether they must also be bonded to the house’s
			protective earth (see <a href="/learn/safety#mains">Mains</a>): that depends on how far away the tower is and what else is connected.
		</li>
	</ul>
	<Callout kind="exam">
		<p>Guys: 60–80 % of the mast height from the base. Masts: at least twice their height from power lines, people and property. Storm coming: disconnect the feeders and earth them, outside.</p>
	</Callout>
	<Check qid="sf-guy-anchor" />
</Block>

<Block id="rf-exposure" title="RF exposure: heat, not radioactivity" gist="Radio waves can’t break molecules: their proven effect is heating. ICNIRP sets the limits, and what counts is people’s exposure, not your antenna’s emissions." ref="§19.8–19.8.3, 19.8.6">
	<p>
		A transmitting antenna is surrounded by two invisible fields. The <b>electric field</b> comes from the voltage on it and is measured in
		<b>volts per metre</b> (V/m). The <b>magnetic field</b> comes from the current. Together they make up the electromagnetic field, which safety
		rules call <Abbr t="EMF" /> (see <a href="/learn/radio-waves#fields">Fields</a>). The radio wave that travels away is made of exactly these
		fields.
	</p>
	<h4>Non-ionising: it can only heat</h4>
	<p>
		Remember from <a href="/learn/radio-waves#spectrum">the spectrum</a>: radio waves, light and X-rays are the same kind of wave, handing over
		their energy in tiny packets, and the higher the frequency, the bigger each packet. A radio packet is many thousands of times too weak to
		break a molecule, even on the highest microwave bands, and on <Abbr t="HF" /> more like a hundred million times. That is why radio is
		<b>non-ionising</b>.
	</p>
	<p>
		The proven effect of strong <Abbr t="RF" /> on the body is <b>heating</b>, just as a microwave oven warms food. It becomes a risk when the body can’t get
		rid of the heat fast enough.
	</p>
	<ul>
		<li>
			<b>Eyes</b> lose heat slowly and are easily damaged, especially at microwave frequencies. Never look into a live waveguide (the metal
			pipe that carries microwaves) or stand close in front of a live microwave dish.
		</li>
		<li>
			Below about 10 MHz, very strong fields can also make currents flow in <b>nerves</b> (electrostimulation). With normal amateur stations
			that is unlikely unless you touch something.
		</li>
		<li>
			Inside a big amplifier the fields are very strong. Valve amplifiers make large electric fields; transistor amplifiers use huge <Abbr t="RF" /> currents
			and make large magnetic fields. The earthed metal case keeps them in: don’t transmit with covers or shields off, and put every one back.
		</li>
	</ul>
	<h4>Who sets the limits?</h4>
	<p>
		The <b>International Commission on Non-Ionizing Radiation Protection</b> (<Abbr t="ICNIRP" />) publishes guidelines on exposure to these
		fields. Two editions are in use, from 1998 and 2020. Exposure limits across Europe are based on them. The limits depend on the frequency,
		and you don’t need to learn the numbers, but you do need to understand how they work.
	</p>
	<ul>
		<li>
			<b>Emissions are not exposure.</b> Emissions are the fields your antenna produces. Exposure is what actually reaches a person and is
			absorbed by their body. The limits are about exposure.
		</li>
		<li>
			<b>Averaged over time.</b> Most limits are averaged over several minutes (6 or 30, depending on the limit), like an average-speed camera
			that times you between two points. A few 2020 limits are instantaneous peaks that must never be passed even for a moment.
		</li>
		<li><b>A big safety margin</b> is built in, so a brief, accidental overexposure is not a disaster.</li>
		<li>
			<b>Two sets of limits</b>: a lower, stricter one for the general public (which includes pregnant women), and a higher one for people who
			knowingly work with strong <Abbr t="RF" />.
		</li>
	</ul>
	<Callout kind="analogy">
		<p>
			A bonfire can be as big as you like if nobody can get close to it. Fence it off and nobody gets burned. In the same way, a strong field on
			your roof, where nobody can go, exposes nobody.
		</p>
	</Callout>
	<p>
		What does the research say? Reviews of the science have found <b>no evident health effects</b> from exposure below the recommended limits:
		no rise in brain tumours or other head and neck cancers, and an earlier suggested link with Alzheimer’s disease was not confirmed. Some
		medical implants, such as pacemakers, can be affected by strong fields close to an antenna: anyone who has one should ask their doctor.
	</p>
	<p>
		If you run a field day or a public demonstration, you owe the public a duty of care: put the antennas where visitors can’t get close, make
		sure any handheld you lend is safe to use, and be ready to answer questions about <Abbr t="RF" /> safety calmly and knowledgeably.
	</p>
	<Callout kind="ireland">
		<p>
			Irish law requires you to keep your station’s non-ionising radiation within the <Abbr t="ICNIRP" /> limits (<Abbr t="ComReg" />’s licence guidelines name
			<Abbr t="ICNIRP" /> specifically). The law doesn’t say which edition, 1998 or 2020, and the Irish rules don’t say whether amateurs count as the general
			public or as workers.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>
			You don’t need to memorise the <Abbr t="ICNIRP" /> limits. You do need to know that you must follow them, what the risks are (heating, <Abbr t="RF" /> burns, eyes,
			nerves below about 10 MHz), what about your station affects them, and the basic precautions.
		</p>
	</Callout>
	<Drill title="Reference levels and basic restrictions" level="rabbit">
		<p>
			<Abbr t="ICNIRP" /> actually sets two kinds of limit. <b>Basic restrictions</b> limit what happens inside the body, such as how much <Abbr t="RF" /> power each
			kilogram of tissue absorbs. You can’t measure that with a meter, so <Abbr t="ICNIRP" /> also gives <b>reference levels</b>: field strengths you can
			measure outside the body, set so that meeting them means meeting the basic restrictions too. Both are usually just called exposure limits.
		</p>
	</Drill>
	<Drill title="Other guidelines" level="deeper">
		<p>
			Other bodies, such as the World Health Organization and national regulators outside Europe, publish their own guidance, and the numbers
			don’t always agree. Follow the law where you are: in Ireland and across Europe, that means <Abbr t="ICNIRP" />-based limits.
		</p>
	</Drill>
	<Check qid="sf-nir-effect" />
	<Check qid="sf-exposure-vs-emission" label="Think it through" />
</Block>

<Block id="exposure-control" title="Distance, power and the beam" gist="Close to an antenna the fields are fierce and hard to predict. Further out they halve each time the distance doubles. Power, height, distance and beam direction are your levers." ref="§19.8.2, 19.8.4–19.8.5, 19.8.7">
	<h4>Three zones around an antenna</h4>
	<p>
		Remember the three zones from <a href="/learn/antennas#wire-to-wave">From wire to wave</a>. For safety, here is what each one means:
	</p>
	<div class="fig">{@html zones}</div>
	<ul>
		<li>
			<b>Reactive near field</b>, out to between a quarter and a half of a wavelength from a dipole: the fields are strongest and hardest to
			predict, are pushed around by nearby gutters, fences and walls, and the electric and magnetic fields must be measured separately.
		</li>
		<li><b>Radiating near field</b>, out to about one wavelength: still too close for simple far-field sums.</li>
		<li><b>Far field</b>, beyond about one wavelength: an ordinary radio wave, so the simple rules below work.</li>
	</ul>
	<p>
		Amateurs and their neighbours are often in the near field, because our wavelengths are long: for a 40 m band dipole the reactive near field
		reaches roughly 10–20 m, and the far field starts about 40 m away. Simple calculators that assume the far field can badly mislead you close
		in. A rule of thumb: <b>keep people out of the reactive near field</b> while you transmit.
	</p>
	<Callout kind="warn" title="Small isn’t safe">
		<p>
			A small <b>magnetic loop</b> (see <a href="/learn/antennas#dipole-family">the small magnetic loop</a>), a high-gain
			<a href="/learn/antennas#yagi">Yagi</a> or a small dish fed with a lot of power can easily put someone over the limits, even for a
			moment with their head in front of it. The small size gives a false sense of security: a magnetic loop’s near field reaches surprisingly
			far.
		</p>
	</Callout>
	<h4>Far away, the field halves when the distance doubles</h4>
	<p>
		In the far field the wave spreads over a bigger and bigger sphere (<a href="/learn/radio-waves#field-strength">remember the inverse-square law</a>).
		Double the distance and the power per square metre (the <b>power density</b>, in W/m²) falls to a quarter. The field strength in V/m goes
		with the square root of that, so it
		<b>halves</b>:
	</p>
	<Formula block tex={'E_2 = E_1 \\times \\frac{d_1}{d_2}'} symbols={FAR} />
	<p class="small">20 V/m at 5 m becomes 10 V/m at 10 m, and 5 V/m at 20 m.</p>
	<h4>Your levers</h4>
	<ul>
		<li>
			<b>Average power reaching the antenna.</b> Licence limits are written as <Abbr t="PEP" /> (peak envelope power: the power at the
			strongest moment, worked out properly in <a href="/learn/transmitters#power"><AbbrText text="PEP and average power" interactive={false} /></a>). Exposure limits are averaged over minutes, so the <b>average</b> power is what counts. Speech on <Abbr t="SSB" /> averages far
			below its peaks; <Abbr t="FM" /> and data modes run close to full power all the time. Loss in the feeder trims what reaches the antenna.
			Staying within your licence power does <i>not</i> on its own mean you meet the exposure limits.
		</li>
		<li>
			<b>Gain and direction.</b> A torch with a reflector makes a far brighter spot than the bare bulb, with the same battery. A Yagi or a dish
			does the same with <Abbr t="RF" />: an 8-element Yagi concentrates the power about 16 times in its beam, while a dipole spreads it out. Make sure
			nobody can be in front of a beam, especially a low one.
		</li>
		<li><b>Height and distance.</b> Put antennas as high and as far from people as you practically can.</li>
		<li><b>Time.</b> Someone walking past, or driving by, is exposed for far less time than someone who stays put.</li>
	</ul>
	<Widget id="exposure-planner" title="Keep the neighbours safe" challenge="Complete all four missions.">
		<ExposurePlanner />
	</Widget>
	<p>
		National radio societies publish ready-made assessments for common set-ups. One example: a half-wave dipole (including an
		inverted-V) on the 160–40 m bands is likely to comply with up to <b>100 W average</b> if it is at least <b>3.7 m</b> up and nobody can get
		closer to any part of it than <b>1.2 m</b>; at up to <b>400 W average</b>, at least <b>6.4 m</b> up and nobody closer than <b>2.2 m</b>.
		Attic, indoor and small antennas may need much more distance.
	</p>
	<p>
		Handhelds and body-worn radios: above <b>5 W</b>, keep the antenna away from your head and body.
	</p>
	<Callout kind="tip" title="Four levers to check">
		<ul>
			<li><b>Power:</b> no more than the contact needs, and never more than your licence allows.</li>
			<li>
				<b>Place:</b> up high and away from where people walk, sit and sleep. A beam or dish should never point at anyone close by, and a small
				loop deserves more room than its size suggests.
			</li>
			<li>
				<b>People:</b> where could someone stand, climb or reach? Lift wire ends out of reach, fence a vertical that stands on the ground, and
				keep visitors at a field day back from the antennas. Neighbours deserve a straight answer about what you have done.
			</li>
			<li><b>Kit:</b> covers and screens on, every time you transmit.</li>
		</ul>
	</Callout>
	<Callout kind="ireland">
		<p>
			Your Irish licence entitles you to its full power, and there is no reason not to use it, as long as nobody is exposed above the <Abbr t="ICNIRP" />
			limits. Until you have experience, start with a proven set-up, such as a simple dipole high enough above the ground, and keep the power as
			low as is practical.
		</p>
	</Callout>
	<Drill title="Estimating the field in the far field" level="deeper">
		<p>
			If you know the <Abbr t="EIRP" /> (see <a href="/learn/antennas#eirp"><AbbrText text="EIRP and ERP" interactive={false} /></a>), you can estimate the field strength at a distance
			d in the far field. It is the same estimate as in <a href="/learn/emc#field-strength">Power, distance and the near field</a>, with the
			power and gain rolled into one number:
		</p>
		<Formula block tex={'E = \\frac{\\sqrt{30 \\times \\text{EIRP}}}{d}'} symbols={ESTIMATE} />
		<p class="small">Example: 100 W <Abbr t="EIRP" /> at 10 m gives √3000 ÷ 10 ≈ 55 ÷ 10 = 5.5 V/m. Double the distance to 20 m: 2.7 V/m, half as much.</p>
	</Drill>
	<Drill title="Average power by mode" level="deeper">
		<p>
			For a 100 W <Abbr t="PEP" /> transmitter that is on the air for half of the averaging time, typical averages are (the duty cycles come from
			<a href="/learn/transmitters#duty-cycle">Duty cycle</a>):
		</p>
		<table class="mini">
			<thead><tr><th>Mode</th><th>Average power</th></tr></thead>
			<tbody>
				<tr><td><Abbr t="SSB" /> voice, no speech processing</td><td class="mono">10 W</td></tr>
				<tr><td><Abbr t="SSB" /> voice, heavily processed</td><td class="mono">20 W</td></tr>
				<tr><td><Abbr t="CW" /> (Morse)</td><td class="mono">20 W</td></tr>
				<tr><td><Abbr t="FM" /> or <Abbr t="AM" /></td><td class="mono">50 W</td></tr>
				<tr><td><Abbr t="RTTY" /></td><td class="mono">50 W</td></tr>
				<tr><td><Abbr t="FT8" /> (its timing is fixed)</td><td class="mono">42 W</td></tr>
			</tbody>
		</table>
		<p class="small">
			The peak power is 100 W in every case. Same <Abbr t="PEP" />, very different exposure. (Some online calculators assume about 50 % for heavily processed
			speech, which gives 25 W; the duty-cycle table’s 40 % gives 20 W.)
		</p>
	</Drill>
	<Drill title="Measuring or modelling?" level="deeper">
		<p>
			The only sure way to know the fields is to measure them, and that needs calibrated, expensive equipment and real skill, especially in the
			near field, where even the person holding the meter changes the reading. Computer modelling gives good insight, but in Ireland
			<Abbr t="ComReg" /> has said it prefers real measurements and has not accepted modelling alone as proof.
		</p>
	</Drill>
	<Drill title="Radios without a CE mark" level="rabbit">
		<p>
			A <Abbr t="CE" /> mark is the maker’s declaration that a product meets <Abbr t="EU" /> rules. A cheap handheld without one may never have been tested,
			or may have failed: its power and fields could be well above what is safe. As a licensed amateur you may use such equipment, but the
			responsibility for everyone’s safety is then entirely yours.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>
			Far field: double the distance, half the field strength, a quarter of the power density. So a power density 4 times over the limit needs
			only twice the distance. Keep people out of the reactive near field. Exposure depends on average power, not <Abbr t="PEP" />. Handhelds above 5 W: keep
			the antenna away from your head and body.
		</p>
	</Callout>
	<Check qid="sf-double-distance" />
	<Check qid="sf-avg-power" label="Which power counts?" />
</Block>

<Block id="duty" title="Your duties as a licensee" gist="Your licence makes you legally responsible for a safe station: people, property, RF exposure and good engineering. Finish with a full inspection." ref="§19.1–19.2">
	<Callout kind="analogy">
		<p>
			A driving licence doesn’t only mean you can drive. It makes you responsible for your car being roadworthy, and for the people around you.
			An amateur licence works the same way for your station.
		</p>
	</Callout>
	<p>Amateur licences across Europe make the licence holder responsible for safety. In practice you must:</p>
	<ol>
		<li>
			<b>Not endanger people or property.</b> Install, maintain and operate your station so that nobody and nothing is put at risk.
		</li>
		<li>
			<b>Keep <Abbr t="RF" /> exposure within the limits</b>, from each transmitter and antenna and from all of them working together.
		</li>
		<li><b>Follow good engineering practice</b> in everything you build: masts and antennas as well as wiring.</li>
	</ol>
	<p>
		Good practice also means keeping the station tidy and clear: controls, meters, indicators and terminals labelled, the supply voltage marked,
		and controls that change how the station works out of reach of anyone who doesn’t know what they do. Equipment should carry its maker’s
		mark, type and serial number.
	</p>
	<p>
		The law cares most about <b>other people</b>: your family, your neighbours, visitors and the public. Be ready to explain to a neighbour,
		in plain words, what you have done to keep them safe.
	</p>
	<Callout kind="ireland">
		<p>
			In Ireland these duties are law, set out in the Wireless Telegraphy (Amateur Station Licence) Regulations 2009: the three duties above
			are licence conditions, with <Abbr t="ICNIRP" /> named as the exposure limit and <Abbr t="ComReg" />’s guidelines as the yardstick for good site
			engineering. <Abbr t="ComReg" />’s guidelines also cover the tidy-station points: label everything you touch or read, mark the supply, lock away
			settings that matter, and keep the maker’s identification on every box.
		</p>
	</Callout>
	<Widget id="station-inspector" title="Inspect a friend’s station" challenge="Judge all ten items, at least eight of them correctly.">
		<StationInspector />
	</Widget>
	<Check qid="sf-responsible" />
	<Check qid="sf-duties" label="One more duty" />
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
	.feel td,
	.feel th {
		vertical-align: top;
	}
	.feel td:first-child {
		white-space: nowrap;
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
	}
	.mini td,
	.mini th {
		padding: 0.2rem 0.45rem;
	}
	.wire {
		display: inline-block;
		width: 0.9em;
		height: 0.55em;
		border-radius: 2px;
		margin-right: 0.3em;
		border: 1px solid var(--line-strong);
		vertical-align: middle;
	}
	.wire.brown {
		background: #8a5a2e;
	}
	.wire.blue {
		background: #2f6fd6;
	}
	.wire.gy {
		background: repeating-linear-gradient(90deg, #2e9a46 0 3px, #e6c619 3px 6px);
	}
</style>
