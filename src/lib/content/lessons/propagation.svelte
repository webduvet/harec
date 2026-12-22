<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import IonosphereExplorer from '#lib/widgets/IonosphereExplorer.svelte';
	import RadioHorizon from '#lib/widgets/RadioHorizon.svelte';
	import PropagationDetective from '#lib/widgets/PropagationDetective.svelte';
</script>

<Block id="waves-travel" title="How radio waves travel" gist="Radio waves move at the speed of light, spread out and weaken with distance, and can be bent, reflected or absorbed on the way." ref="§16.1">
	<p>
		Remember from <a href="/learn/radio-waves#em-wave">Inside an electromagnetic wave</a>: a radio wave is electric and magnetic fields at right
		angles to each other and to the direction of travel, moving at about <b>300 000 km per second</b>, the speed of light. Its frequency and
		wavelength are linked by <Formula tex={'\\lambda = c / f'} /> (see <a href="/learn/ac-signals#wavelength">Wavelength</a>), which is why 14 MHz
		is called the “20 m band”. This module follows the wave on its journey.
	</p>
	<p>Between your antenna and the other station, a wave can be:</p>
	<ul>
		<li>
			<b>spread out</b>: the same power covers a bigger sphere, so the signal gets weaker with distance (the inverse-square law from
			<a href="/learn/radio-waves#field-strength">Weaker with distance</a>);
		</li>
		<li><b>refracted</b>: bent as it passes through layers of different density (the ionosphere, warm and cold air);</li>
		<li><b>reflected</b>: bounced off the ground, buildings, hills, or ionised layers;</li>
		<li><b>diffracted</b>: bent round edges such as hilltops;</li>
		<li><b>absorbed</b>: turned into heat in the ground, in trees, or in the lowest ionospheric layer.</li>
	</ul>
	<Drill title="The inverse-square law in numbers">
		<p>
			Power density falls with the <b>square</b> of distance. Double the distance and you get a quarter of the power: −6 dB, about one S-unit
			(see <a href="/learn/decibels#in-the-wild">Decibels on the air</a>).
			Ten times the distance gives one hundredth (−20 dB). That is why a few extra kilometres rarely matter as much as getting over a hill.
		</p>
	</Drill>
	<Check qid="pr-speed" />
</Block>

<Block id="sun" title="The Sun runs the show" gist="Solar UV and X-rays create the ionosphere. Sunspots follow an 11-year cycle, and solar storms can wipe out HF." ref="§16.2">
	<p>
		The ionosphere exists because the Sun’s ultraviolet and X-ray radiation knocks electrons off gas molecules high in the atmosphere. More solar
		radiation means more free electrons. That means the layers can return higher frequencies to Earth.
	</p>
	<ul>
		<li><b>Sunspot cycle (~11 years):</b> at solar maximum the high <Abbr t="HF" /> bands (15, 12, 10 m) open for worldwide contacts. At minimum they are often dead.</li>
		<li><b>Solar rotation (~27 days):</b> active regions come back into view, so conditions tend to repeat about four weeks later.</li>
		<li><b>Solar flares:</b> a burst of X-rays strengthens the D layer within minutes. This causes a sudden HF blackout on the daylit side of Earth (a “Dellinger fade-out”).</li>
		<li><b>Geomagnetic storms:</b> charged particles reach Earth a few days after a coronal mass ejection. <Abbr t="HF" /> suffers, especially across polar paths, but <Abbr t="VHF" /> aurora may appear.</li>
	</ul>
	<Callout kind="tip">
		<p>Watch the solar flux index (<Abbr t="SFI" />) and the K-index. A high SFI means good high bands. A high K-index (5 or more) means a disturbed, noisy ionosphere.</p>
	</Callout>
	<Check qid="pr-solar-cycle" />
</Block>

<Block id="layers" title="The ionosphere’s layers" gist="D (absorbs, daytime only), E (~110 km), F1 and F2 (the main HF reflector, ~250–400 km). By night F1 and F2 merge into a single F layer." ref="§16.3">
	<div class="layers">
		<div class="layer f2"><b>F2</b> ~250–400 km. The workhorse for long-distance <Abbr t="HF" />. Present day and night, strongest when the Sun is active.</div>
		<div class="layer f1"><b>F1</b> ~150–250 km. Daytime only. Merges with F2 at night into a single <b>F</b> layer.</div>
		<div class="layer e"><b>E</b> ~90–150 km. Returns lower HF by day. Home of <i>sporadic E</i> in summer.</div>
		<div class="layer d"><b>D</b> ~50–90 km. Daytime only. Does <b>not</b> reflect: it <b>absorbs</b> low frequencies.</div>
		<div class="layer ground">Ground · troposphere (weather happens here, up to ~10 km)</div>
	</div>
	<Callout kind="memory">
		<p>“<b>D</b> for <b>D</b>amping.” The D layer damps 160, 80 and 40 m by day and vanishes soon after sunset.</p>
	</Callout>
	<Widget id="ionosphere" title="Ionosphere explorer" challenge="Complete all three propagation missions.">
		<IonosphereExplorer />
	</Widget>
	<Check qid="pr-d-layer" />
	<Check qid="pr-layer-order" label="Order them" />
</Block>

<Block id="line-of-sight" title="Line of sight and the radio horizon" gist="VHF and UHF usually travel in straight lines, slightly past the visual horizon. Antenna height buys distance." ref="§16.4">
	<p>
		Above about 30 MHz the ionosphere normally lets signals straight through, so <Abbr t="VHF" /> and <Abbr t="UHF" /> work by <b>line of sight</b>. The atmosphere bends them
		gently downward, so the radio horizon is about 15 % further than the visual one. For an antenna <i>h</i> metres high:
	</p>
	<Formula block tex={'d_{\\text{km}} \\approx 4.12\\,\\sqrt{h_{\\text{m}}}'} label="Distance to the radio horizon (4/3 Earth radius model)" />
	<p>Two stations can hear each other when their horizons overlap: add both distances. A hilltop repeater is worth more than a lot of power.</p>
	<Widget id="radio-horizon" title="Reach the repeater" challenge="Reach a repeater 60 km away with an antenna no higher than 15 m at your end.">
		<RadioHorizon />
	</Widget>
	<Check qid="pr-horizon" />
</Block>

<Block id="ground-sky" title="Ground wave, sky wave and the skip zone" gist="Ground waves hug the surface for local coverage. Sky waves bounce off the ionosphere for distance. Between the two lies a silent skip zone." ref="§16.5">
	<p>
		<b>Ground wave</b> follows the curve of the Earth. It works best at low frequencies and over sea water. It is how medium-wave broadcasting and
		160 m local nets cover a region. It dies away quickly as frequency rises: tens of km on 20 m.
	</p>
	<p>
		<b>Sky wave</b> goes up, is <b>refracted</b> by the ionosphere back down to Earth (not mirror-reflected: it is a gradual bend), and can bounce off
		the ground to go up again. A single F2 hop covers up to about <b>4000 km</b>, an E hop up to about 2000 km.
	</p>
	<p>
		The <span class="key">skip zone</span> is the ring between where the ground wave fades out and where the first sky wave comes down. Stations there hear
		nothing, even though more distant stations hear you loud and clear.
	</p>
	<p>
		How far one hop goes depends on the <b>take-off angle</b>, the angle above the horizon at which the wave leaves your antenna. A wave that
		leaves at a shallow angle meets the ionosphere far away and comes back down much further off than one sent steeply upwards. That is why DX
		antennas aim for a low angle, as you saw in <a href="/learn/antennas#patterns">Radiation patterns</a>.
	</p>
	<Check qid="pr-skip-zone" />
	<Check qid="pr-hops" label="Count the hops" />
</Block>

<Block id="hf-bands" title="Band personalities" gist="Low bands are night-time and regional; high bands are daytime and need sunspots; 30 m and 20 m are the all-rounders." ref="§16.6–16.7">
	<table>
		<thead><tr><th>Band</th><th>Day</th><th>Night</th><th>Notes</th></tr></thead>
		<tbody>
			<tr><td class="mono">160 m · 80 m</td><td>Local / regional (D absorption)</td><td>Long distance</td><td>Noisy in summer (static)</td></tr>
			<tr><td class="mono">40 m</td><td>Up to ~1000 km</td><td>Worldwide</td><td>Reliable for nets and ragchews in Europe</td></tr>
			<tr><td class="mono">30 m · 20 m</td><td>Worldwide</td><td>Often open, depends on the cycle</td><td>20 m is the classic <Abbr t="DX" /> band</td></tr>
			<tr><td class="mono">17 m · 15 m</td><td>Worldwide when the <Abbr t="SFI" /> is decent</td><td>Usually closed</td><td>Opens and closes with the Sun</td></tr>
			<tr><td class="mono">12 m · 10 m</td><td>Superb at solar max</td><td>Closed</td><td>At minimum: sporadic E in summer only</td></tr>
		</tbody>
	</table>
	<Callout kind="ireland">
		<p>
			From Ireland, 40 m and 80 m are the evening bands for UK and European contacts. 20 m is the gateway to North America on summer afternoons and
			evenings.
		</p>
	</Callout>
	<Check qid="pr-80m-day" />
</Block>

<Block id="vhf-modes" title="VHF and UHF surprises" gist="Sporadic E, tropospheric ducting, aurora, meteor scatter and moonbounce let VHF go far beyond the horizon." ref="§16.8">
	<p>Line of sight is the rule on <Abbr t="VHF" />, but there are thrilling exceptions:</p>
	<ul>
		<li><b>Sporadic E (<Abbr t="Es" />):</b> patchy, intense E-layer clouds, mostly May to August. 6 m and sometimes 2 m open for 1000–2300 km contacts.</li>
		<li><b>Tropospheric ducting:</b> temperature inversions under stable high pressure guide VHF/UHF for hundreds or thousands of km.</li>
		<li><b>Aurora:</b> geomagnetic storms make the auroral zone reflective. Signals sound buzzy. Point your beam north.</li>
		<li><b>Meteor scatter:</b> the ionised trails of meteors give pings lasting from fractions of a second to minutes. Digital modes such as MSK144 make the most of them.</li>
		<li><b><Abbr t="EME" /> (moonbounce):</b> bounce signals off the Moon. The path loss is enormous (~250 dB on 2 m), so it needs big antennas and patience.</li>
		<li><b>Aircraft scatter</b> and <b>satellites</b>: reflections off aircraft, and amateur satellites that relay signals from orbit.</li>
	</ul>
	<Widget id="prop-detective" title="Propagation detective" challenge="Solve at least 5 of the 8 cases.">
		<PropagationDetective />
	</Widget>
	<Check qid="pr-mode-match" />
</Block>

<Block id="fading" title="Fading (QSB)" gist="Signals rise and fall as paths change. Multipath, polarisation shifts and skip changes are the usual culprits." ref="§16.9">
	<p>
		<b>Fading</b> (<Abbr t="QSB" />, the Q-code you met in <a href="/learn/qcodes#signal-codes">How is my signal?</a>) is a variation in signal strength. The most common cause on <Abbr t="HF" /> is <b>multipath</b>: the same signal arrives by two or more
		routes (one hop and two hops, or different layers). As the ionosphere moves, the waves add or cancel. Other causes include slow rotation of the
		<a href="/learn/radio-waves#polarisation">polarisation</a> (Faraday rotation), and the skip distance moving past you as the <Abbr t="MUF" /> changes.
	</p>
	<Drill title="Selective fading" level="deeper">
		<p>
			Multipath cancellation depends on wavelength, so different frequencies within one signal can fade at different moments. On <Abbr t="AM" /> this
			distorts the audio badly because the carrier fades on its own. <Abbr t="SSB" /> copes better. Digital modes use error correction to ride through it.
		</p>
	</Drill>
	<Check qid="pr-fading" />
</Block>

<Block id="muf-luf" title="MUF, LUF and the critical frequency" gist="The critical frequency is the highest frequency reflected straight up. The MUF for a long path is about 3× higher. Below the LUF, absorption wins." ref="§16.10">
	<p>
		Send a signal <b>straight up</b> and raise the frequency. At some point it no longer returns but escapes into space. That is the
		<span class="key">critical frequency</span> (<Abbr t="foF2" /> for the F2 layer), typically 3–12 MHz.
	</p>
	<p>
		A signal hitting the layer at a <b>glancing angle</b> needs less bending, so higher frequencies still come back. The
		<span class="key">maximum usable frequency</span> (<Abbr t="MUF" />) for a path is related to the critical frequency by the secant law:
	</p>
	<Formula block tex={'\\text{MUF} = \\frac{f_\\text{critical}}{\\cos\\theta_i}'} label="θi is the angle of incidence at the layer, measured from the vertical" />
	<p>
		The <b>cos</b> (cosine) is a calculator button that turns an angle into a number from 0 to 1. Straight up, θi = 0° and cos 0° = 1, so the
		MUF is just the critical frequency. On a slanted path, say θi = 70°, cos 70° ≈ 0.34, so the MUF is about 1 ÷ 0.34 ≈ 3 times the critical
		frequency.
	</p>
	<p>For a long, low-angle F2 hop this gives <Abbr t="MUF" /> ≈ <b>3 × foF2</b> (about 5 × <Abbr t="foE" /> for the E layer).</p>
	<p>
		The <span class="key">lowest usable frequency</span> (<Abbr t="LUF" />) is where D-layer absorption and noise make the path useless. The best frequency is just
		<b>below</b> the MUF (about 85 % of it), where absorption is lowest and the signal still comes back.
	</p>
	<Callout kind="exam">
		<p>
			More transmitter power does <b>not</b> raise the <Abbr t="MUF" />. It depends only on the ionosphere and the geometry. Power can help against the <Abbr t="LUF" />,
			because a stronger signal survives more absorption.
		</p>
	</Callout>
	<Check qid="pr-muf-rule" />
	<Check qid="pr-muf-power" label="One more" />
</Block>

<style>
	.layers {
		display: flex;
		flex-direction: column;
		gap: 4px;
		margin: 0.5rem 0 1rem;
	}
	.layer {
		padding: 0.5rem 0.8rem;
		border-radius: 6px;
		font-size: 0.92rem;
	}
	.f2 {
		background: color-mix(in srgb, #c9962b 30%, transparent);
		padding-block: 1rem;
	}
	.f1 {
		background: color-mix(in srgb, #c9962b 16%, transparent);
	}
	.e {
		background: color-mix(in srgb, #2f8f8a 20%, transparent);
	}
	.d {
		background: color-mix(in srgb, #c0504d 18%, transparent);
	}
	.ground {
		background: color-mix(in srgb, #7d9a5a 35%, transparent);
		font-size: 0.82rem;
	}
</style>
