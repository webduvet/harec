<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import MustOrShould from '#lib/widgets/bandplans/MustOrShould.svelte';
	import PlanReader from '#lib/widgets/bandplans/PlanReader.svelte';
	import BandCop from '#lib/widgets/bandplans/BandCop.svelte';
	import EdgeDial from '#lib/widgets/bandplans/EdgeDial.svelte';
	import InOrOut from '#lib/widgets/bandplans/InOrOut.svelte';
	import PowerLimit from '#lib/widgets/bandplans/PowerLimit.svelte';
	import ClearToTransmit from '#lib/widgets/bandplans/ClearToTransmit.svelte';
	import { IE_BANDS, EMERGENCY_IE, BEACONS, PLAN_80_SIMPLE, DBW, mhz, edges } from '#lib/content/data/bandplans';
	import { signalsToScaleSvg, bandLayoutSvg, plan80StripSvg, sidebandsSvg, zoomSvg } from '#lib/content/data/bandplans-svg';

	const CONVERT = {
		f_MHz: { sym: 'f in MHz', name: 'A frequency written in megahertz', unit: 'MHz' },
		f_kHz: { sym: 'f in kHz', name: 'The same frequency written in kilohertz', unit: 'kHz' }
	};
	const scaleFig = signalsToScaleSvg();
	const layoutFig = bandLayoutSvg();
	const plan80Fig = plan80StripSvg();
	const sbFig = sidebandsSvg();
	const beaconFig = zoomSvg({
		lo: 14.09,
		hi: 14.11,
		step: 0.005,
		shade: { lo: 14.099, hi: 14.101, label: 'beacons only: 14.099–14.101 MHz', kind: 'beacon' },
		aria: 'A 20 kilohertz stretch of the 20 metre band, 14.090 to 14.110 megahertz. The 2 kilohertz from 14.099 to 14.101 megahertz is shaded: beacons only.',
		id: 'bp-beacon-fig'
	});
	const emergFig = zoomSvg({
		lo: 7.08,
		hi: 7.15,
		step: 0.01,
		shade: { lo: 7.095, hi: 7.135, label: 'emergency traffic may be anywhere in here', kind: 'emergency' },
		centre: { f: 7.115, label: 'centre 7.115 MHz' },
		aria: 'Part of the 40 metre band from 7.080 to 7.150 megahertz. The emergency centre of activity is at 7.115 megahertz, and the zone from 7.095 to 7.135 megahertz, 20 kilohertz either side, is shaded.',
		id: 'bp-emerg-fig'
	});
	const powerRows = IE_BANDS.flatMap((b) =>
		b.power.map((r) => ({
			band: b.power.length > 1 ? `${b.name}, ${mhz(r.lo)}–${mhz(r.hi)} MHz` : b.name,
			w: r.w,
			dbw: r.dbw,
			eirp: !!r.eirp,
			odd: r.w !== 400
		}))
	);
</script>

<Block id="who-decides" title="Who decides where you may transmit" gist="The ITU shares out the spectrum, your regulator turns that into law, and band plans add voluntary lanes. When they clash, the law wins." ref="§25.1">
	<p>
		The radio spectrum is one big shared space. Broadcasters, aircraft, ships, mobile phones, weather radar, satellites and radio amateurs all
		use it, and radio waves ignore borders. Someone has to say who goes where, or everybody would drown everybody else out.
	</p>
	<p>
		In <a href="/learn/regulations#who-rules"><AbbrText text="ITU & CEPT Regulations" interactive={false} /></a> you met the <Abbr t="ITU" />, which shares the spectrum out between services
		for the whole world. From there, the rules get more and more detailed, like zooming in on a map:
	</p>
	<div class="layers" role="img" aria-label="Four layers of rules, from the widest to the most detailed: the ITU Radio Regulations for the world, the national frequency plan for your country, your licence conditions for you, and the IARU band plan inside each band. The first three are law; the band plan is a voluntary agreement.">
		<div class="layer law" style:--w="100%"><b><Abbr t="ITU" /> Radio Regulations</b><span>the whole world: which service gets which frequencies</span><em>law</em></div>
		<div class="layer law" style:--w="90%"><b>National frequency plan</b><span>your country: every service, every frequency</span><em>law</em></div>
		<div class="layer law" style:--w="80%"><b>Your licence conditions</b><span>you: your bands, your power, where you may operate from</span><em>law</em></div>
		<div class="layer plan" style:--w="70%"><b>Band plan</b><span>inside each band: lanes for Morse, data and voice</span><em>agreement</em></div>
	</div>
	<ul>
		<li>
			Each country turns the <Abbr t="ITU" />’s world table into its own <b>national frequency plan</b>, which says which services may use which frequencies
			in that country.
		</li>
		<li>
			Your <b>licence conditions</b> then say exactly which frequency ranges you may use as a radio amateur, the maximum power on each, where you
			may operate from (home, a car, a boat), and sometimes which types of signal are allowed. Transmitting outside them is illegal, even if the
			frequency sounds empty. Licence-free radios such as <Abbr t="CB" /> have their own separate rules: your amateur licence doesn’t cover them.
		</li>
		<li>
			On top of that, radio amateurs organise themselves. The <Abbr t="IARU" />, the federation of national amateur radio societies, publishes
			<b>band plans</b>: agreements about which part of each band is used for which kind of signal. They aren’t law, but regulators encourage
			everyone to follow them, and nearly everyone does. Amateurs sorting out fair sharing among themselves is called <b>self-regulation</b>.
		</li>
	</ul>
	<p>One rule ties it together: <b>if your licence conditions and the band plan ever disagree, the licence wins.</b></p>
	<Callout kind="analogy">
		<p>
			Think of a public swimming pool. The council decides the opening hours, who may swim and how many people can be in the water: that’s the
			law. The swimmers’ club puts up lane ropes: a slow lane, a fast lane, a corner for water aerobics. Nobody gets fined for swimming slowly in
			the fast lane, but everyone has a better time when the lanes are followed. And if the lifeguard closes the pool, the lane signs don’t
			matter.
		</p>
	</Callout>
	<Widget id="must-or-should" title="Law or good manners?" challenge="Sort all 8 rules into the right pile.">
		<MustOrShould />
	</Widget>
	<Callout kind="ireland">
		<p>
			The Irish regulator is <Abbr t="ComReg" />. Its <i>Radio Frequency Plan for Ireland</i> lists every allocation in the whole spectrum: you
			don’t study it, but you should know it exists and what it is for. The amateur rules are in <Abbr t="ComReg" />’s <i>Amateur Station Licence
			Guidelines</i> (document 09/45): the bands, the power limits, and for some frequencies that are unique to Ireland, the permitted types of
			signal. Following them is a condition of your licence.
		</p>
		<p>
			For the bands amateurs share around the world, <Abbr t="ComReg" /> leaves the question of which mode goes where to the <Abbr t="IARU" /> Region 1 band plan, and asks
			you to follow it. Should the band plan ever say one thing and <Abbr t="ComReg" /> another, <Abbr t="ComReg" /> wins.
		</p>
	</Callout>
	<Drill title="Why not just make band plans law?">
		<p>
			Because radio keeps changing. New modes appear (<Abbr t="FT8" />, now everywhere, only arrived in 2017) and old ones fade. Amateurs can
			revise their own plan far more easily than a government can change a law. Self-regulation keeps the lanes flexible, while the few things that really
			must be fixed (band edges, power) stay in the licence.
		</p>
	</Drill>
	<Callout kind="exam"><p>“Which takes priority, the licence or the band plan?” The licence, always. Band plans are voluntary.</p></Callout>
	<Check qid="bp-who-wins" />
</Block>

<Block id="band-plans" title="Band plans: lanes inside a band" gist="Band plans divide each band by mode and signal width: Morse at the bottom, data in the middle, wide voice signals higher up." ref="§25.2">
	<p>
		Tune across a busy band on a waterfall, like the one in <a href="/learn/dsp-sdr#sdr">Software-defined radio</a>, and you’ll notice that
		signals come in very different widths. The <b>bandwidth</b> of a signal is how wide a slice of the spectrum it occupies. Here are four
		common ones, drawn to the same scale:
	</p>
	<div class="fig">{@html scaleFig}</div>
	<ul>
		<li><b><Abbr t="CW" /></b> (Morse code): a carrier switched on and off. Only about 0.15 kHz (150 Hz) wide.</li>
		<li><b>Data modes</b>: computer-to-computer signals. Most are narrow, from about 50 Hz to a few hundred hertz.</li>
		<li>
			<b><Abbr t="SSB" /> voice</b> (single sideband): the usual voice mode on the short-wave bands. Your speech fills a block about 2.7 kHz wide,
			on one side of the frequency your radio shows. You met <Abbr t="SSB" /> in <a href="/learn/regulations#emissions">Emission designators</a>; the Modulation module goes deeper.
		</li>
		<li><b><Abbr t="FM" /> voice</b>: about 11 kHz wide on 2 m (16 kHz on 70 cm), so it is used on the higher bands, where there is more room.</li>
	</ul>
	<p>
		Now imagine one <Abbr t="SSB" /> station parked on top of a dozen Morse signals: it wipes them all out, and the Morse operators can do nothing about it.
		That is why every band has a <b>band plan</b>, dividing it into <b>segments</b> by type of signal (mode) and by width. The usual pattern,
		going up a band: <b><Abbr t="CW" /> at the low end</b>, <b>narrow data in the middle</b>, and <b>wide modes such as <Abbr t="SSB" /> higher up</b>.
	</p>
	<div class="fig">{@html layoutFig}</div>
	<Callout kind="analogy">
		<p>
			A car park with bays for motorbikes, cars and coaches. A coach parked across six motorbike bays is technically parked, but nobody else can
			use those bays. <Abbr t="CW" /> is the motorbike, <Abbr t="SSB" /> the car, <Abbr t="FM" /> the coach.
		</p>
	</Callout>
	<p>With each kind of signal in its own lane, far fewer signals trample each other, and every group of users gets its fair go at the band.</p>
	<p>
		No plan is perfect, though. Picture a club that meets on one particular frequency every evening. To them it’s routine, but the plan doesn’t
		mention it, so a newcomer who only reads the plan starts calling <Abbr t="CQ" /> right on top of them. Clashes like that are how plans get better: the
		<Abbr t="IARU" /> watches how the bands are really used and rewrites its plans to match. Each revision is slow, but the plan you learn today will
		probably change while you are on the air.
	</p>
	<h3>Three regions, three plans</h3>
	<p>
		The <Abbr t="ITU" /> splits the world into three regions (see <a href="/learn/regulations#regions">Three ITU Regions</a>), and the <Abbr t="IARU" /> follows the same
		split. Each region adopts its own band plans for the bands the <Abbr t="ITU" />
		gives to amateurs. <b>Region 1</b> is Europe, Africa, the Middle East west of the Persian Gulf and the former Soviet Union; Region 2 the
		Americas; Region 3 the rest of Asia and Oceania.
		The exam uses only the Region 1 plans.
	</p>
	<Callout kind="tip">
		<p>Look at the band plan every time before you transmit, not just once when you get your licence. Plans change, and so do your bands.</p>
	</Callout>
	<Callout kind="ireland">
		<p>
			Both <Abbr t="ComReg" />’s documents and the <Abbr t="IARU" /> plans change from time to time. <Abbr t="ComReg" /> offers e-mail alerts when it publishes something new about the
			radio spectrum, and the <Abbr t="IRTS" /> (the Irish national society) announces band-plan changes in its news.
		</p>
	</Callout>
	<Drill title="Talking to other regions" level="rabbit">
		<p>
			Other regions have different plans, and sometimes wider bands. A station in the Americas may be allowed to talk on a frequency that is
			outside your band. You can still have a contact: you transmit inside <i>your</i> band and listen on <i>theirs</i>. Knowing their plan
			tells you where to listen.
		</p>
	</Drill>
	<Check qid="bp-why-plans" />
	<Check qid="bp-too-wide" label="Another check" />
</Block>

<Block id="reading-plan" title="Reading a real band plan" gist="Every column of a band plan means something: segment edges in kHz, the widest signal allowed, the modes, and centres of activity." ref="§25.2">
	<p>
		Here is how the <Abbr t="IARU" /> Region 1 plan for the 80 m band looks once you know how to read it. Each line is one segment. Let’s take the columns one
		at a time.
	</p>
	<ul>
		<li>
			<b>Band</b>: written <span class="mono">3,5 MHz</span>. That is the whole 80 m band, also called the 3.5 MHz band. Much of Europe writes a
			comma where we write a decimal point, so <span class="mono">3,5</span> means 3.5, not “3 to 5”.
		</li>
		<li>
			<b>Frequency segment (kHz)</b>: <span class="mono">3500–3510</span> means from 3 500 kHz to 3 510 kHz. Band plans count in kilohertz, but
			radios and tables often show megahertz, so you need to switch between them (see <a href="/learn/electricity#units">Units and metric
			prefixes</a>).
		</li>
	</ul>
	<Formula block tex={'f_{\\text{MHz}} = \\frac{f_{\\text{kHz}}}{1000}'} symbols={CONVERT} />
	<div class="examples">
		<div class="card flat"><p class="eyebrow">kHz → MHz</p><p class="mono">3 735 kHz ÷ 1000 = <b>3.735 MHz</b></p></div>
		<div class="card flat"><p class="eyebrow">MHz → kHz</p><p class="mono">3.6 MHz × 1000 = <b>3 600 kHz</b></p></div>
	</div>
	<ul>
		<li>
			<b>Maximum bandwidth (Hz)</b>: the widest a single transmission may be in that segment. On 80 m: 200 Hz (enough for Morse), 500 Hz
			(narrow data) or 2 700 Hz. Notice that 2 700 Hz is 2.7 kHz: just right for <Abbr t="SSB" /> voice.
		</li>
		<li>
			<b>Preferred mode and usage</b>: on the left the modes allowed (“<Abbr t="CW" />”, “narrow band modes”, “all modes”); on the right how that stretch is
			best used. “Priority for intercontinental operation” means: keep it free for long-distance contacts with other continents (<Abbr t="DX" />). “Contest preferred” marks where contests should happen (a <b>contest</b> is an on-air race to make as many contacts as possible in a
			set time). “Automatically controlled data stations” are unattended stations that answer on their own.
		</li>
		<li>
			<b>Centre of activity</b>: a frequency on or near which a particular activity gathers. On 80 m: 3 555 kHz for slow Morse (<Abbr t="QRS" /> means “send more slowly”), 3 560 kHz for low-power Morse (<Abbr t="QRP" /> means low power), 3 630 kHz for digital voice, 3 690 kHz for
			low-power <Abbr t="SSB" />, 3 735 kHz for sending pictures, and 3 760 kHz, the Region 1 emergency centre. (Ireland uses 3 660 kHz as its 80 m
			emergency centre instead: see <a href="/learn/bandplans#emergency">Emergency centres of activity</a>.)
		</li>
	</ul>
	<Callout kind="analogy">
		<p>
			A centre of activity is like the corner of a park where the skateboarders hang out. Nobody owns that corner and other people walk through
			it, but if you want to skate with others, that’s where you go.
		</p>
	</Callout>
	<Widget id="plan-reader" title="Read the 80 m plan" challenge="Complete all four missions.">
		<PlanReader />
	</Widget>
	<Callout kind="memory">
		<p>Q-R-<b>S</b>: send <b>S</b>lowly. Q-R-<b>P</b>: low <b>P</b>ower. Slow Morse at 3 555 kHz, its low-power neighbour at 3 560 kHz.</p>
	</Callout>
	<Callout kind="exam">
		<p>
			You must know what every column means and how to use a band plan, but you don’t have to memorise this detailed table. The 3 570–3 600 kHz
			part is split up by bandwidth (200 Hz, then 500 Hz): understand why, don’t memorise it.
		</p>
	</Callout>
	<Drill title="Digital voice and pictures?">
		<p>
			Digital voice turns your speech into data, sends the data, and the receiver turns it back into speech. Pictures (often called image modes or
			slow-scan television) are sent line by line as sound. Both still fit into 2.7 kHz, which is why they live in the all-modes part.
		</p>
	</Drill>
	<Check qid="bp-comma-decimal" />
	<Check qid="bp-coa-read" label="Another check" />
</Block>

<Block id="eighty-metres" title="The 80 m plan by heart" gist="Learn the simplified 80 m plan. All modes really means all: CW is welcome everywhere, and data anywhere above the CW-only bottom." ref="§25.3.1">
	<p>This simplified version of the 80 m plan is the one band plan you must know by heart:</p>
	<table class="plan80">
		<thead><tr><th>Segment (kHz)</th><th>Preferred mode and usage</th></tr></thead>
		<tbody>
			{#each PLAN_80_SIMPLE as r (r.lo)}
				<tr class={r.zone}>
					<td class="mono nowrap">{r.lo}–{r.hi}</td>
					<td>
						<AbbrText text={r.text} />{#if r.lo === 3600}<span class="sub">Lowest dial setting for <Abbr t="LSB" /> voice on 80 m: 3 603 kHz (why 3 603? see the next block)</span>{/if}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
	<div class="fig">{@html plan80Fig}</div>
	<p>
		The most important thing about it: <b>“all modes” really means all</b>. Voice, data <i>and</i> <Abbr t="CW" />. So:
	</p>
	<ul>
		<li><b><Abbr t="CW" /></b> is fine anywhere you are allowed to transmit, not just at the bottom of the band.</li>
		<li><b>Data</b> is fine from 3 570 kHz all the way up, but never in the <Abbr t="CW" />-only bottom (3 500–3 570 kHz).</li>
		<li><b>Voice</b> belongs from 3 600 kHz up, and the <i>whole</i> voice signal must be above that line, not just the frequency on your dial.</li>
	</ul>
	<p>
		There are only two kinds of place that even <Abbr t="CW" /> must avoid: beacon frequencies, and emergency centres of activity while they are in
		emergency use. You’ll meet both at the end of this module. Other bands follow the same pattern as 80 m.
	</p>
	<Callout kind="warn">
		<p>Don’t assume <Abbr t="CW" /> belongs only at the bottom. A Morse signal at 3 720 kHz, in the all-modes part, is perfectly in order.</p>
	</Callout>
	<Widget id="band-cop" title="80 m band patrol" challenge="Judge every signal correctly in two patrols.">
		<BandCop />
	</Widget>
	<Callout kind="memory">
		<p>
			“Morse to <b>70</b>, data to <b>600</b>, all modes to <b>800</b>”: 3 570, 3 600 and 3 800 kHz. And the two “intercontinental” strips sit at
			the two ends: <Abbr t="CW" /> at the very bottom, voice at the very top.
		</p>
	</Callout>
	<Callout kind="exam"><p>This simplified 80 m plan is the only band plan you must memorise for the exam.</p></Callout>
	<Check qid="bp-80-mode-at" />
	<Check qid="bp-80-cw-anywhere" label="Another check" />
</Block>

<Block id="sidebands" title="LSB, USB and the edge of the band" gist="Voice uses LSB below 10 MHz and USB above, with 60 m the exception and no voice at all on 30 m. Keep the dial 3 kHz from any edge." ref="§25.3, 25.3.1">
	<p>
		With <Abbr t="SSB" />, your voice doesn’t sit <i>on</i> the frequency your radio shows (the <b>dial frequency</b>). It sits beside it, on <b>one side</b>.
		Speech runs from deep sounds of about 300 Hz to hissy ones of about 3 000 Hz, and each sound lands that far from the dial. So your signal
		fills the space from <b>0.3 kHz to 3 kHz</b> away from the dial: a block 2.7 kHz wide, whose far edge is 3 kHz out. You choose which side:
	</p>
	<ul>
		<li><b><Abbr t="LSB" /></b> (lower sideband): your voice sits just <b>below</b> the dial frequency.</li>
		<li><b><Abbr t="USB" /></b> (upper sideband): your voice sits just <b>above</b> it.</li>
	</ul>
	<div class="fig">{@html sbFig}</div>
	<p>
		The receiving station must use the same sideband as you, or it hears only garbled noise. So amateurs follow a simple convention for voice:
	</p>
	<ul>
		<li><b>Below 10 MHz: <Abbr t="LSB" /></b> (160, 80 and 40 m).</li>
		<li><b>Above 10 MHz: <Abbr t="USB" /></b> (20 m and everything higher, including <Abbr t="VHF" /> and <Abbr t="UHF" />).</li>
		<li><b>60 m is the exception</b>: it is below 10 MHz, but uses <b><Abbr t="USB" /></b>.</li>
		<li>
			<b>30 m has no <Abbr t="SSB" /> voice at all</b>. This narrow band (10.100–10.150 MHz) is for <Abbr t="CW" /> and narrow data only. (You may still hear voices there
			now and then: some countries in southern Africa and Australia allow <Abbr t="SSB" /> on part of it.)
		</li>
	</ul>
	<p>
		Which sideband you pick is good practice, not law: <Abbr t="LSB" /> on 20 m wouldn’t be illegal, but almost nobody would understand you. And it is a rule for <b>voice</b>.
		Data modes have their own habits (<Abbr t="RTTY" /> normally uses <Abbr t="LSB" />, while <Abbr t="FT8" /> and most other data modes use <Abbr t="USB" />), and <Abbr t="CW" /> uses
		neither: it is just the carrier switched on and off (see <a href="/learn/ac-signals#carrier">Carrying information</a>).
	</p>
	<Callout kind="memory"><p>Below ten, go Lower; above ten, go Upper. Sixty is the rebel, and thirty stays silent.</p></Callout>
	<h3>Parking at an edge</h3>
	<p>
		Because your voice reaches out to <b>3 kHz from the dial</b>, you have to leave that much room on the sideband side whenever you are near a
		band edge or a segment edge:
	</p>
	<Formula block tex={'f_{\\text{dial}} \\geq f_{\\text{edge}} + 3\\ \\text{kHz}'} label="LSB near a lower edge" />
	<Formula block tex={'f_{\\text{dial}} \\leq f_{\\text{edge}} - 3\\ \\text{kHz}'} label="USB near an upper edge" />
	<div class="examples">
		<div class="card flat">
			<p class="eyebrow">80 m, <Abbr t="LSB" />, voice allowed from 3 600 kHz</p>
			<p class="mono">3 600 + 3 = <b>3 603 kHz</b>: the lowest dial setting</p>
		</div>
		<div class="card flat">
			<p class="eyebrow">20 m, <Abbr t="USB" />, band ends at 14 350 kHz</p>
			<p class="mono">14 350 − 3 = <b>14 347 kHz</b>: the highest dial setting</p>
		</div>
	</div>
	<Callout kind="analogy">
		<p>
			Parking against a wall: the dial frequency is your front bumper and the sideband is which way the car sticks out. Reverse towards a wall and
			the whole car is on the wall side, so you stop a car-length away. That car-length is 3 kHz.
		</p>
	</Callout>
	<Widget id="edge-dial" title="Tune to the edge" challenge="Park your voice as close as you can to the line, without crossing it, in all three missions.">
		<EdgeDial />
	</Widget>
	<Drill title="Why 3 kHz and not 2.7?">
		<p>
			The voice block is 2.7 kHz wide, but it doesn’t start right at the dial: the deepest speech sounds, around 300 Hz, land 0.3 kHz away, and
			the highest, around 3 kHz, land 3 kHz away. Add the 0.3 kHz gap to the 2.7 kHz block and the far edge is 3 kHz from the dial. That is why
			the lowest <Abbr t="LSB" /> dial on 80 m is 3 603 kHz and not 3 602.7: at 3 602.7 the bottom 0.3 kHz of your voice would spill below 3 600 kHz. The
			same idea works at every band edge and every segment edge, and a little extra room never hurts, because real filters aren’t perfectly
			sharp.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>
			Expect “which sideband on band X?”, “no <Abbr t="SSB" /> on which band?” and dial-setting questions. The lowest dial setting for <Abbr t="LSB" /> voice on 80 m is
			3 603 kHz.
		</p>
	</Callout>
	<Check qid="bp-sideband-band" />
	<Check qid="bp-lsb-dial-80" label="Another check" />
</Block>

<Block id="band-table" title="Band edges and status" gist="Know where every band starts and stops, and which four bands in the Irish table amateurs only share as secondary users: 60, 30, 6 and 4 m." ref="§25.3.3">
	<p>
		Every amateur licence comes with a table of bands: where each starts and stops, its status, its power limit and any special rules. Other
		<Abbr t="CEPT" /> countries have similar tables with slightly different numbers; the exam uses Ireland’s. Amateurs actually have many more bands (23 cm and
		far higher), but the exam table runs from 160 m to 70 cm.
	</p>
	<h3>Band names</h3>
	<p>
		A band is named after its rough wavelength (see <a href="/learn/ac-signals#wavelength">Wavelength</a>): 14 MHz has a wavelength of about
		21 m, so it is the “20 m band”. Remember from <a href="/learn/radio-waves#bands">The ITU bands</a>: 160 m is <Abbr t="MF" />, 80–10 m
		<Abbr t="HF" />, 6, 4 and 2 m <Abbr t="VHF" />, and 70 cm <Abbr t="UHF" />. The Irish table below shows the range of every band.
	</p>
	<h3>Edges</h3>
	<p>
		The <b>band edges</b> are the lowest and highest frequencies you may transmit on. Outside them it is illegal, even by 1 kHz, and remember
		from the last block that your whole signal has to fit inside, not just the dial frequency.
	</p>
	<h3>Primary and secondary</h3>
	<p>
		Remember from <a href="/learn/regulations#allocations">Primary and secondary</a>: on a secondary band, amateurs must not cause harmful
		interference to the primary users and must accept interference from them. In the Irish table, which the exam uses, four bands are
		secondary: <b>60, 30, 6 and 4 m</b> (5, 10, 50 and 70 MHz).
	</p>
	<Callout kind="ireland" title="Ireland: band edges and status (ComReg)">
		<p>
			These are <Abbr t="ComReg" />’s figures, and you need this table by heart. Open it, study it, then fold it away again and see how much of it you can do from memory in the challenge
			below.
		</p>
		<details class="peek">
			<summary>Show the Irish band table</summary>
			<table class="bt">
				<thead><tr><th>Band</th><th><Abbr t="ITU" /> range</th><th>Edges (MHz)</th><th>Status</th></tr></thead>
				<tbody>
					{#each IE_BANDS as b (b.name)}
						<tr class={b.status}>
							<td class="nowrap"><b>{b.name}</b></td>
							<td><Abbr t={b.itu} /></td>
							<td class="mono nowrap">{edges(b)}</td>
							<td>{b.status === 'secondary' ? 'secondary' : 'primary'}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</details>
	</Callout>
	<Widget id="in-or-out" title="In the band, or out of bounds?" challenge="Score at least 10 out of 12 in one round: band and status.">
		<InOrOut />
	</Widget>
	<Callout kind="memory">
		<p>
			The hook from <a href="/learn/regulations#allocations">Primary and secondary</a>: 60, 30, 6 and 4 m (5, 10, 50, 70 MHz), the secondary four.
			Note that narrow doesn’t mean secondary: 17 m and 12 m are small bands, but primary.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>
			You need the whole Irish band table: edges, power, status, contests, maritime mobile and emergency centres. This block covers the first
			columns; the next blocks cover the rest. Learn the <Abbr t="ITU" /> range names too.
		</p>
	</Callout>
	<Check qid="bp-secondary-which" />
	<Check qid="bp-edge-pick" label="Another check" />
</Block>

<Block id="contests-mm" title="Contests and maritime mobile" gist="No contests on 60 m or on the WARC bands (30, 17 and 12 m). In Ireland, maritime mobile only on primary bands, minus 160 m and 70 cm." ref="§25.3.3">
	<p>
		A <b>contest</b> is an on-air race: for a day or a weekend, stations try to make as many contacts as they can, and a popular band fills up
		from edge to edge. That is great fun on a wide band, but it would leave no room on a small one.
	</p>
	<p>
		Some bands are very small. Three of them, 30, 17 and 12 m, were added for amateurs by the <Abbr t="WARC" /> (World Administrative Radio
		Conference) in 1979, so they are called the <b><Abbr t="WARC" /> bands</b>. 30 m is only 50 kHz wide, and 60 m is narrower still, at 15 kHz. The <Abbr t="IARU" /> Region 1 plan says <b>no contests</b> on the
		<Abbr t="WARC" /> bands, and none on 60 m either.
	</p>
	<Callout kind="analogy">
		<p>
			A city marathon runs along the wide main roads. Nobody would route it down a narrow lane where people need to get to their front doors.
			Narrow bands are the narrow lanes.
		</p>
	</Callout>
	<h3>Maritime mobile</h3>
	<p>
		Operating from a boat, whether at sea or on a lake or river, is <b>maritime mobile</b>, and you add <span class="mono">/MM</span> to your
		call sign (you met it in <a href="/learn/licence#maritime-mobile">On the water: /MM</a>). Your licence lists the bands where it is allowed,
		and that list is shorter than the one for a station at home.
	</p>
	<Callout kind="ireland" title="Ireland: contests and maritime mobile">
		<table class="cmm">
			<thead><tr><th>Band</th><th>Status</th><th>Contests</th><th>Maritime mobile (/MM)</th></tr></thead>
			<tbody>
				{#each IE_BANDS as b (b.name)}
					<tr>
						<td class="nowrap"><b>{b.name}</b></td>
						<td>{b.status === 'secondary' ? 'secondary' : 'primary'}</td>
						<td class={b.contests ? 'yes' : 'no'}>{b.contests ? '✓ yes' : '✗ no'}</td>
						<td class={b.mm ? 'yes' : 'no'}>{b.mm ? '✓ yes' : '✗ no'}</td>
					</tr>
				{/each}
			</tbody>
		</table>
		<p class="small">
			The contest column follows the <Abbr t="IARU" /> Region 1 plan. The /MM column is the Irish licence rule: no maritime mobile on 1.8, 5, 10, 50, 70 or
			430 MHz.
		</p>
	</Callout>
	<Callout kind="memory">
		<p>
			In Ireland, boats use the primary bands only, minus the two ends of the table (160 m and 70 cm). That rules out all four secondary bands
			too: 60, 30, 6 and 4 m.
		</p>
	</Callout>
	<Callout kind="exam"><p>“Are contests allowed on band X?” and “Is maritime mobile allowed on band X?” are classic one-line questions.</p></Callout>
	<Check qid="bp-contest-which" />
	<Check qid="bp-mm-which" label="Another check" />
</Block>

<Block id="power-limits" title="Power limits" gist="Your licence sets a power limit for each band. In Ireland: 400 W PEP on most bands, with exceptions to learn, and lower limits in a car or on a boat." ref="§25.3.2–25.3.3">
	<p>
		Every band has a maximum power: how many watts (see <a href="/learn/electricity#power">Energy and power</a>) your transmitter may put out.
		Your licence sets these limits, and every country chooses its own numbers. Two terms first.
	</p>
	<p>
		<b><Abbr t="PEP" /></b> (peak envelope power) is the power at the <b>strongest moment</b> of your signal: with voice, your loudest syllable
		(worked out properly in <a href="/learn/transmitters#power">PEP and average power</a>). It is measured at the <b>output of your
		transmitter</b>, or at the output of the amplifier if you use one.
	</p>
	<Callout kind="analogy">
		<p><Abbr t="PEP" /> is your loudest shout, not your average chatting volume. The limit is about the shout.</p>
	</Callout>
	<p>
		<b><Abbr t="dBW" /></b> is a second way to write a power, as decibels above 1 W. You met it in <a href="/learn/licence#land-mobile">On the
		road: /M</a>, and the Decibels module explains why radio people like it. For now, learn these pairs, because licences (the Irish one
		included) often give every limit both ways:
	</p>
	<table class="dbw">
		<tbody>
			<tr><th>dBW</th>{#each DBW as [d] (d)}<td class="mono">{d}</td>{/each}</tr>
			<tr><th>watts</th>{#each DBW as [d, wt] (d)}<td class="mono nowrap">{wt} W</td>{/each}</tr>
		</tbody>
	</table>
	<p>
		A licence usually gives one main limit for a home station, with a few bands set lower. 60 m is often different in a second way: its limit is
		<b><Abbr t="EIRP" /></b> (effective isotropic radiated power), counted <i>after</i> the antenna. It is the power an
		imaginary antenna that sends equally in every direction would need to match your signal in its strongest direction. A beam antenna that
		focuses your signal three times over turns 5 W from the radio into 15 W <Abbr t="EIRP" />.
	</p>
	<Callout kind="analogy">
		<p>
			A torch with a reflector: the bulb is the same, but looking into the beam it seems far brighter. <Abbr t="EIRP" /> counts how bright it looks in the
			beam.
		</p>
	</Callout>
	<Callout kind="ireland" title="Ireland: home-station limits (ComReg)">
		<p>
			At home, most Irish bands allow <b>400 W <Abbr t="PEP" /></b> (26 dBW). The ones to remember are the exceptions, marked ◆ in the table.
		</p>
		<table class="pw">
			<thead><tr><th>Band</th><th>Limit</th><th>dBW</th></tr></thead>
			<tbody>
				{#each powerRows as r (r.band)}
					<tr class={{ odd: r.odd }}>
						<td>{r.band}</td>
						<td class="mono nowrap">{r.w} W <Abbr t={r.eirp ? 'EIRP' : 'PEP'} />{r.odd ? ' ◆' : ''}</td>
						<td class="mono">{r.dbw}</td>
					</tr>
				{/each}
			</tbody>
		</table>
		<p class="small">
			◆ the exceptions to 400 W. On 60 m there are also six <b>spot frequencies</b>, listed by <Abbr t="ComReg" /> and outside the 5.3515–5.3665 MHz range,
			where up to <b>200 W <Abbr t="PEP" /></b> is allowed. Only on those spots: never in the range itself. You don’t need to know the spot frequencies.
		</p>
	</Callout>
	<h3>In a car or on a boat</h3>
	<p>
		You met both in Your Licence: <b>land mobile</b> (<span class="mono">/M</span>) is a station installed in a road vehicle (<a
			href="/learn/licence#land-mobile">On the road: /M</a>), and <b>maritime mobile</b> (<span class="mono">/MM</span>) a boat (<a
			href="/learn/licence#maritime-mobile">On the water: /MM</a>). Licences usually allow less power on the move. In Ireland that is 50 W <Abbr t="PEP" /> on
		/M (25 W on 4 m) and 10 W <Abbr t="PEP" /> on /MM, and a lower home limit still applies; the full tables are in those two blocks.
	</p>
	<Widget id="power-limit" title="What’s my limit?" challenge="Complete all five missions.">
		<PowerLimit />
	</Widget>
	<Callout kind="memory">
		<p>
			The Irish limits in one breath: “400 unless odd: 160-top 10, sixty 15 <Abbr t="EIRP" />, six 100, four 50, seventy-bottom 50. In a car 50 (on four,
			25). On a boat 10.”
		</p>
	</Callout>
	<Drill title="dBW without a calculator">
		<p>
			Every <b>+10 <Abbr t="dB" /></b> multiplies the power by 10, and every <b>+3 dB</b> roughly doubles it. Start from 10 dBW = 10 W and 20 dBW = 100 W.
			Then 17 dBW is 3 dB below 100 W, so about half: 50 W. 14 dBW is 3 dB below that: 25 W. 26 dBW is 6 dB (two doublings) above 100 W: 400 W.
		</p>
	</Drill>
	<Callout kind="warn"><p><Abbr t="PEP" /> is measured at the transmitter (or amplifier) output, not at the antenna. Only the 60 m limit counts the antenna.</p></Callout>
	<Callout kind="exam"><p>The land mobile limit on 4 m (25 W) is an Irish exam favourite.</p></Callout>
	<Check qid="bp-4m-mobile" />
	<Check qid="bp-power-at" label="Another check" />
</Block>

<Block id="beacons" title="Beacons: keep off the lighthouses" gist="Propagation beacons transmit nonstop so you can tell whether a band is open. Their small segments are off-limits to everyone else." ref="§25.3.4">
	<p>
		Radio signals sometimes reach the other side of the world and sometimes hardly leave the country. It changes with the Sun, the season and the
		time of day (the Propagation module explains why). So how do you know whether a band is “open” towards, say, Japan right now?
	</p>
	<p>
		You listen for a <b>beacon</b>: an automatic station that keeps sending its call sign from a known place, day and night. Hear it, and the
		band is open on that path. Beacons only work if nobody else transmits on their frequencies, so each band plan sets aside small
		<b>beacon-exclusive</b> segments. You may not transmit there, not even <Abbr t="CW" />, not even when it sounds quiet (quiet usually just means the band
		is closed, which is exactly what listeners want to find out). Only stations authorised by the regulator to run a beacon, as part of a
		recognised beacon group, may use them.
	</p>
	<div class="fig">{@html beaconFig}</div>
	<table class="beacons">
		<thead><tr><th>Band</th><th>Beacons only (MHz)</th></tr></thead>
		<tbody>
			{#each BEACONS as [lo, hi] (lo)}
				<tr><td>{IE_BANDS.find((b) => lo >= b.lo && hi <= b.hi)?.name}</td><td class="mono">{mhz(lo)}–{mhz(hi)}</td></tr>
			{/each}
		</tbody>
	</table>
	<Callout kind="analogy">
		<p>Beacons are lighthouses. Sailors look for the light to know where they are, and you would never moor your boat right in front of it.</p>
	</Callout>
	<Callout kind="memory">
		<p>
			The <Abbr t="HF" /> beacons sit on round numbers ±1 kHz: 14.100, 18.110, 21.150 and 24.930 MHz. 10 m has a wider zone (28.190–28.225 MHz), and 2 m a
			wide one too (144.400–144.490 MHz).
		</p>
	</Callout>
	<Callout kind="warn"><p>“<Abbr t="CW" /> is allowed everywhere” has exceptions, and beacon segments are the first one.</p></Callout>
	<Callout kind="ireland">
		<p>
			To run a beacon in Ireland you need special authorisation from <Abbr t="ComReg" /> and membership of a recognised beacon group, such as the International
			Beacon Project. Memorise the six segments above. (There are a few more beacon frequencies just above 144.490 MHz that you don’t need.)
		</p>
	</Callout>
	<Drill title="Eighteen beacons, five frequencies" level="rabbit">
		<p>
			The International Beacon Project runs eighteen beacons spread around the world. They take turns: each one sends for about ten seconds on
			14.100 MHz, then moves to 18.110, 21.150, 24.930 and 28.200 MHz while the next beacon takes its place. One full round takes three minutes.
			Listen to one frequency for three minutes and you have checked the band towards eighteen places.
		</p>
	</Drill>
	<Check qid="bp-beacon-cq" />
</Block>

<Block id="emergency" title="Emergency centres of activity" gist="Emergency traffic gathers within ±20 kHz of set frequencies: 3.660, 7.115 and 14.300 MHz in Ireland. Not reserved, but listen first." ref="§25.3.5">
	<p>
		When disaster strikes, radio amateurs can help pass messages. So that helpers can find each other quickly, the band plans of each <Abbr t="IARU" />
		region name <b>emergency centres of activity</b>: frequencies where emergency traffic gathers. Countries may pick their own, and Ireland
		does: its 80 m and 40 m centres differ from the rest of Region 1.
	</p>
	<p>
		They are <b>centres</b>, not exact channels: emergency stations may be anywhere within <b>±20 kHz</b> of the centre frequency.
	</p>
	<div class="fig">{@html emergFig}</div>
	<p>
		They are <b>not reserved</b>, so on a quiet day you may use them for ordinary contacts. But they come with a duty of care. Say you fancy a
		chat on 7.120 MHz, just 5 kHz from the 40 m centre. Before you press the button, ask yourself three questions:
	</p>
	<ol>
		<li><b>Is anyone using it?</b> Listen for a good while first: an emergency net can stay silent for minutes between messages.</li>
		<li>
			<b>Is something big going on?</b> If a storm, a flood or another disaster is in the news, the whole ±20 kHz zone belongs to the emergency.
			Find another spot, with your whole signal outside the zone.
		</li>
		<li>
			<b>Not sure?</b> Then go elsewhere. The stations that belong there are the ones with an emergency of their own, and the ones helping the
			authorities or their volunteer emergency network (in Ireland, <Abbr t="AREN" />, the Amateur Radio Emergency Network). The Distress &amp;
			Emergency module covers what to do in an emergency.
		</li>
	</ol>
	<Callout kind="ireland" title="Ireland: emergency centres of activity">
		<table class="em">
			<thead><tr><th>MHz</th><th>Band</th><th>Notes</th></tr></thead>
			<tbody>
				{#each EMERGENCY_IE as e (e.f)}
					<tr class={{ key: e.key }}>
						<td class="mono nowrap">{mhz(e.f)}{e.key ? ' ★' : ''}</td>
						<td class="nowrap">{e.band}</td>
						<td><AbbrText text={e.use} /></td>
					</tr>
				{/each}
			</tbody>
		</table>
		<p class="small">
			★ memorise these three. The 80 m and 40 m centres are Irish choices: the <Abbr t="IARU" /> Region 1 plan uses different ones (on 80 m it lists
			3 760 kHz, as you saw in the plan earlier), but in Ireland use 3.660 and 7.115 MHz.
		</p>
		<p class="small">
			So in Ireland the bands with an emergency centre are <b>80, 40, 20, 17 and 15 m</b> on <Abbr t="HF" />, plus <b>4 m, 2 m and 70 cm</b>. There are none
			on 160, 60, 30, 12, 10 or 6 m.
		</p>
	</Callout>
	<Callout kind="analogy">
		<p>
			The space in front of a fire station. You may drive past, even stop for a moment, but when the siren goes you never block it. And ±20 kHz is a
			whole neighbourhood, not a single house number.
		</p>
	</Callout>
	<Callout kind="memory">
		<p>
			Ireland’s three: “3.660, 7.115, 14.300” for 80, 40 and 20 m. And the bands: emergency on <Abbr t="HF" /> from 80 to 15 m, skipping 60 and 30 m; up top
			on 4 m, 2 m and 70 cm.
		</p>
	</Callout>
	<p>Time to put the whole module together: beacons, emergencies, contests, boats, power and sidebands.</p>
	<Widget id="clear-to-transmit" title="Clear to transmit?" challenge="Give the right verdict on every situation in a set.">
		<ClearToTransmit />
	</Widget>
	<Callout kind="exam">
		<p>Know which bands have emergency centres and memorise the first three: 3.660, 7.115 and 14.300 MHz. These questions count towards the distress and emergency section of the exam.</p>
	</Callout>
	<Check qid="bp-emerg-80" />
	<Check qid="bp-emerg-use" label="Another check" />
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
	.layers {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.35rem;
		margin: 0.9rem 0;
	}
	.layer {
		width: var(--w);
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: baseline;
		gap: 0.2rem 0.7rem;
		padding: 0.45rem 0.8rem;
		border-radius: 8px;
		background: var(--surface);
		font-size: 0.9rem;
	}
	.layer span {
		color: var(--ink-2);
		font-size: 0.82rem;
	}
	.layer em {
		font-style: normal;
		font-size: 0.68rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.layer.law {
		border: 2px solid var(--accent);
		background: var(--accent-soft);
	}
	.layer.law em {
		color: var(--accent-ink);
	}
	.layer.plan {
		border: 2px dashed var(--info);
		background: var(--info-soft);
	}
	.layer.plan em {
		color: var(--info);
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
	.nowrap {
		white-space: nowrap;
	}
	table td,
	table th {
		vertical-align: top;
	}
	/* the global uppercase would print units as KHZ and MHZ, and 80 m as 80 M */
	table th,
	.examples .eyebrow {
		text-transform: none;
		letter-spacing: 0.02em;
	}
	.plan80 tr td:first-child {
		border-left: 6px solid transparent;
	}
	.plan80 tr.cw td:first-child {
		border-left-color: var(--series-soft);
	}
	.plan80 tr.data td:first-child {
		border-left-color: var(--ok-soft);
	}
	.plan80 tr.all td:first-child {
		border-left-color: var(--accent-soft);
	}
	.sub {
		display: block;
		font-size: 0.82rem;
		color: var(--ink-2);
		font-style: italic;
	}
	.bt,
	.pw,
	.em,
	.cmm,
	.beacons {
		font-size: 0.88rem;
	}
	.bt td,
	.bt th,
	.pw td,
	.pw th,
	.em td,
	.em th,
	.cmm td,
	.cmm th {
		padding: 0.25rem 0.5rem;
	}
	.bt tr.secondary td,
	.pw tr.odd td,
	.em tr.key td {
		font-weight: 600;
	}
	.bt tr.secondary td:last-child {
		color: var(--accent-ink);
	}
	.cmm td.yes {
		color: var(--ok);
	}
	.cmm td.no {
		color: var(--bad);
		font-weight: 600;
	}
	.peek summary {
		cursor: pointer;
		font-weight: 700;
		color: var(--accent-ink);
		margin: 0.2rem 0;
	}
	.peek[open] summary {
		margin-bottom: 0.5rem;
	}
	.dbw {
		width: auto;
		font-size: 0.9rem;
	}
	.dbw td,
	.dbw th {
		text-align: center;
		padding: 0.25rem 0.6rem;
	}
	.beacons {
		width: auto;
		min-width: 16rem;
	}
	@media (max-width: 640px) {
		.examples {
			grid-template-columns: 1fr;
		}
		/* figures keep a readable size on a phone and scroll sideways instead */
		.fig {
			overflow-x: auto;
			justify-content: flex-start;
		}
		.fig :global(svg) {
			min-width: 500px;
		}
		.layer {
			width: 100%;
			grid-template-columns: 1fr auto;
		}
		.layer span {
			grid-column: 1 / -1;
			grid-row: 2;
		}
		.dbw td,
		.dbw th {
			padding: 0.2rem 0.3rem;
		}
		.bt,
		.pw,
		.em,
		.cmm {
			font-size: 0.8rem;
		}
		.bt td,
		.bt th,
		.pw td,
		.pw th,
		.em td,
		.em th,
		.cmm td,
		.cmm th {
			padding: 0.2rem 0.3rem;
		}
	}
</style>
