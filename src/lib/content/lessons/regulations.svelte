<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import RegionSorter from '#lib/widgets/regulations/RegionSorter.svelte';
	import OnAirJudge from '#lib/widgets/regulations/OnAirJudge.svelte';
	import RightOfWay from '#lib/widgets/regulations/RightOfWay.svelte';
	import DesignatorBuilder from '#lib/widgets/regulations/DesignatorBuilder.svelte';
	import TripPlanner from '#lib/widgets/regulations/TripPlanner.svelte';
	import CallSignAbroad from '#lib/widgets/regulations/CallSignAbroad.svelte';
	import { EURO_PREFIXES, UK_ENTITIES } from '#lib/content/data/regulations';
	import { sidebandSvg, waysSvg } from '#lib/waves/regulations-emissions';

	// each figure in two layouts: the wide one, and a one-column one for phones (CSS shows one of them)
	const ways = waysSvg();
	const waysNarrow = waysSvg(true);
	const sidebands = sidebandSvg();
	const sidebandsNarrow = sidebandSvg(true);

	// the European prefixes grouped by their first character, so look-alike families sit together
	const families = Object.entries(
		EURO_PREFIXES.reduce<Record<string, { prefix: string; country: string }[]>>((acc, p) => {
			const k = /\d/.test(p.prefix[0]) ? '5–9' : p.prefix[0];
			(acc[k] ??= []).push(p.prefix === 'EI' ? { prefix: 'EI, EJ', country: p.country } : p);
			return acc;
		}, {})
	).sort(([a], [b]) => (a === '5–9' ? -1 : b === '5–9' ? 1 : a.localeCompare(b)));
</script>

<Block id="who-rules" title="Who runs the airwaves?" gist="Radio ignores borders, so the ITU writes world rules that every country applies through its own regulator. The IARU speaks up for radio amateurs." ref="§20.1–20.2">
	<p>
		Your radio signal doesn’t stop at the border. Imagine if every country picked its own frequencies for ships and planes: a ferry crossing the
		Irish Sea would lose its radio halfway across, and a plane would need a new radio for every country it flew over. Radio only works if the
		whole world agrees on the basics.
	</p>
	<Callout kind="analogy">
		<p>
			Think of the radio spectrum as one giant road network shared by ships, aircraft, broadcasters, phones, satellites and radio amateurs. The
			world agrees one Highway Code. Each country runs its own licensing office and traffic police. And amateurs have a club, like a cyclists’
			association, that argues for keeping the bike lanes.
		</p>
	</Callout>
	<p>
		The Highway Code writer is the <b>International Telecommunication Union</b> (<Abbr t="ITU" />), the <Abbr t="UN" /> agency for information
		and communication technologies. Its <b>Radio Regulations</b> are a worldwide treaty: legal and technical rules for <i>every</i> user of radio,
		whether a government, an airline, a mobile phone company or you. They fill four volumes, and anyone can download them free.
	</p>
	<p>Two chains connect you to the <Abbr t="ITU" />. Rules and recommendations flow down one; the amateurs’ voice flows up the other:</p>
	<div class="ladders">
		<div class="ladder">
			<p class="lh">Who makes the rules</p>
			<div class="rung"><b><Abbr t="ITU" /></b><span>worldwide rules, part of the <Abbr t="UN" /></span></div>
			<p class="arrow" aria-hidden="true">↓ world rules</p>
			<div class="rung"><b><Abbr t="CEPT" /></b><span>European agreements (more in a later block)</span></div>
			<p class="arrow" aria-hidden="true">↓ recommends</p>
			<div class="rung"><b>National regulator</b><span><Abbr t="ComReg" /> in Ireland: issues your licence</span></div>
			<p class="arrow" aria-hidden="true">↓ your licence</p>
			<div class="rung you"><b>You</b><span>the licensed amateur</span></div>
		</div>
		<div class="ladder">
			<p class="lh">Who speaks for amateurs</p>
			<div class="rung"><b><Abbr t="ITU" /> conferences</b><span>where the rules are changed</span></div>
			<p class="arrow" aria-hidden="true">↑ voice</p>
			<div class="rung"><b><Abbr t="IARU" /></b><span>all the national societies together</span></div>
			<p class="arrow" aria-hidden="true">↑ voice</p>
			<div class="rung"><b>National society</b><span><Abbr t="IRTS" /> in Ireland</span></div>
			<p class="arrow" aria-hidden="true">↑ voice</p>
			<div class="rung you"><b>You</b><span>a member of your society</span></div>
		</div>
	</div>
	<p>
		The <b>International Amateur Radio Union</b> (<Abbr t="IARU" />) is the worldwide federation of national amateur radio societies. It takes
		part in the <Abbr t="ITU" />’s decision-making to defend the amateur bands, which are valuable and always wanted by businesses with deep pockets. But the
		<Abbr t="IARU" /> is <b>not</b> a regulator: it makes no laws and issues no licences. It is the amateurs’ voice. (It also publishes band plans, a
		voluntary guide to who uses which part of each band: the <a href="/learn/bandplans">Band Plans</a> module covers them.)
	</p>
	<Callout kind="ireland">
		<p>
			Ireland’s regulator is <Abbr t="ComReg" />, which sets the exam and issues amateur licences and the <Abbr t="HAREC" /> certificate (the <Abbr t="IRTS" /> runs the exam sittings for it). Ireland’s national society, the
			<Abbr t="IRTS" />, is the Irish member of <Abbr t="IARU" /> Region 1. It speaks up for Irish amateurs abroad through the <Abbr t="IARU" />, and at home with <Abbr t="ComReg" />
			and others, to defend what amateurs may do and to win more.
		</p>
	</Callout>
	<Drill title="What’s inside the Radio Regulations?">
		<p>
			Volume 1 holds the <b>Articles</b>, the rules themselves. Volume 2 has the <b>Appendices</b> (detailed tables), Volume 3 the resolutions
			and recommendations adopted by conferences, and Volume 4 other <Abbr t="ITU" /> recommendations that the rules refer to. A few you’ll meet in this
			module:
		</p>
		<ul>
			<li>Article 5: the table of who may use which frequencies.</li>
			<li>Article 19: how stations identify themselves, including call signs.</li>
			<li>Article 25: the amateurs’ own article.</li>
			<li>Appendix 1: the codes that describe signals (emission designators).</li>
		</ul>
	</Drill>
	<Drill title="Older than radio" level="rabbit">
		<p>
			The <Abbr t="ITU" /> began in 1865 as the International Telegraph Union, decades before anyone sent a radio signal: it was set up so that telegrams could
			cross borders. Today a <b>World Radiocommunication Conference</b> (<Abbr t="WRC" />) meets every few years to update the Radio Regulations.
			That is where amateur bands are won or lost, and why the <Abbr t="IARU" /> sends a team.
		</p>
	</Drill>
	<Callout kind="exam">
		<p><Abbr t="ITU" /> = the worldwide rule-maker (a <Abbr t="UN" /> agency). <Abbr t="IARU" /> = the amateurs’ voice, not a law-maker. Mixing those two up is the classic trap.</p>
	</Callout>
	<Check qid="rg-itu-what" />
</Block>

<Block id="regions" title="Three ITU Regions" gist="The ITU splits the world into three Regions. Region 1: Europe, Africa, the Middle East west of the Persian Gulf and the former Soviet Union. Region 2: the Americas. Region 3: the rest of Asia and Oceania." ref="§20.2">
	<p>
		Frequencies are shared out a little differently in different parts of the world, so the <Abbr t="ITU" /> divides the world into three <b>Regions</b>. The
		rules are mostly the same everywhere, with some local differences. For example, the amateur band near 7 MHz (7 million cycles a second;
		<a href="/learn/electricity#units">units and prefixes</a> has the M) runs from 7.0 to 7.3 MHz in Region 2, but only to 7.2 MHz in Regions 1
		and 3.
	</p>
	<Callout kind="analogy">
		<p>Like a restaurant chain with three menus for three parts of the world: nearly all the same dishes, with a few local specials.</p>
	</Callout>
	<ul>
		<li>
			<b>Region 1:</b> Europe, Africa, the Middle East west of the Persian Gulf (including Iraq), the <b>whole former Soviet Union</b> (right
			across Siberia to the Pacific) and <b>Mongolia</b>.
		</li>
		<li><b>Region 2:</b> the Americas, north and south, including <b>Greenland</b> and some eastern Pacific islands.</li>
		<li>
			<b>Region 3:</b> the rest of Asia, from <b>Iran</b> eastwards (but not the former Soviet Union), and most of Oceania, including Australia and
			New Zealand.
		</li>
	</ul>
	<p>
		Notice the traps: the Regions don’t follow the continents. Kazakhstan and Siberia are in Asia but in Region 1. Greenland belongs to Denmark but
		sits in Region 2. Iran is in the Middle East but in Region 3. The <Abbr t="IARU" /> borrowed the idea for its own work, so you’ll also hear of <Abbr t="IARU" />
		Regions 1, 2 and 3.
	</p>
	<Widget id="region-sorter" title="Sort the world into Regions" challenge="Finish a deck of 12 places with at most 2 misses, without peeking.">
		<RegionSorter />
	</Widget>
	<Callout kind="memory">
		<p>1 = home: Europe, Africa and the old Soviet Union. 2 = across the Atlantic. 3 = the far side of Asia and down under. Traps: Siberia 1, Greenland 2, Iran 3.</p>
	</Callout>
	<Drill title="Why is Siberia in Region 1?">
		<p>
			On land, the Region lines follow national borders rather than continents. The whole of the former Soviet Union, and Mongolia, is kept
			together in Region 1, so Region 1 stretches all the way to the Pacific Ocean, just across the water from Alaska in Region 2.
		</p>
	</Drill>
	<Callout kind="ireland"><p>Ireland is in Region 1 of the <Abbr t="ITU" /> and Region 1 of the <Abbr t="IARU" />.</p></Callout>
	<Callout kind="exam"><p>Expect “Which Region is … in?”, often with a trap country: Kazakhstan, Mongolia, Iraq, Iran or Greenland.</p></Callout>
	<Check qid="rg-region-trap" />
</Block>

<Block id="amateur-service" title="What the amateur service is for" gist="Self-training, talking to each other and technical experiments, done by licensed people out of personal interest and never for money." ref="§20.3">
	<p>
		The <Abbr t="ITU" /> sorts radio users into <b>services</b> by what they do: broadcasting (radio and <Abbr t="TV" /> for the public), maritime (ships), aeronautical
		(aircraft), mobile, fixed (permanent links between two points) and many more. Ours is the <b>amateur service</b>. The Radio Regulations give it
		three purposes:
	</p>
	<div class="purposes">
		<div class="card flat"><p class="eyebrow">Self-training</p><p>Learning by doing: building a kit, practising on a beginners’ <b>net</b> (a regular on-air meeting of a group), trying a new skill on air.</p></div>
		<div class="card flat"><p class="eyebrow">Intercommunication</p><p>Amateurs talking to each other: a chat with someone in Australia, or a friend across town.</p></div>
		<div class="card flat"><p class="eyebrow">Technical investigations</p><p>Experiments: comparing two home-made antennas, or testing how a new mode copes with weak signals.</p></div>
	</div>
	<p>
		It is carried out by <b>amateurs</b>: people who are duly authorised (licensed), interested in radio technique, with a <b>purely personal aim</b>
		and <b>without pecuniary interest</b>. Pecuniary means “to do with money”: you can’t make money from amateur radio communications. No paid
		messages, no adverts, no selling on air. Spending money on your hobby is fine, of course.
	</p>
	<Callout kind="analogy">
		<p>
			A community garden: you grow things to learn, share tips with the other gardeners and try out new ideas, but you can’t set up a market stall
			and sell the vegetables.
		</p>
	</Callout>
	<p class="small">
		Fun fact: “amateur” comes from the Latin <i>amator</i>, a lover. An amateur does it for love, not pay. The amateur service has a twin, the
		<b>amateur-satellite service</b>: the same purposes, using satellites that amateurs build and run.
	</p>
	<Drill title="Satellites built by amateurs" level="rabbit">
		<p>
			Amateurs have been building their own satellites since the early 1960s, and there are dozens in orbit today. Many are small enough to hold in
			one hand, and anyone with a licence and a modest station can make contacts through them.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>The three purposes and “no pecuniary interest” are favourites. Watch for the NOT version: “Which is NOT a purpose…?” The answer involves money or the public.</p>
	</Callout>
	<Check qid="rg-pecuniary" />
</Block>

<Block id="permitted" title="What you may say, and to whom" gist="Talk to other licensed amateurs, in any country that hasn't objected, about the hobby and personal matters, in the open: no codes that hide your meaning." ref="§20.4">
	<p>Article 25 of the Radio Regulations is the amateurs’ own article. Here are its three core rules about contacts, in plain words:</p>
	<ul>
		<li><b>Other countries:</b> contacts with amateurs abroad are fine, unless one of the two countries’ administrations has objected.</li>
		<li><b>Topics:</b> keep to amateur radio and remarks of a personal character.</li>
		<li>
			<b>No secrets:</b> you must not encode messages to hide their meaning. The one exception is the command signals between ground stations and
			amateur satellites.
		</li>
	</ul>
	<p>
		One more rule, general rather than from that list: your amateur station talks to other licensed amateur stations, at home or abroad, and
		to nobody else. No walkie-talkies, no taxi radios.
	</p>
	<p>
		Wait: isn’t Morse a code? It is, and so are digital modes such as <Abbr t="FT8" />, where a computer sends and decodes short messages. But these
		are <b>public</b> codes: anyone can learn Morse, and the <Abbr t="FT8" /> software is free. That is fine. What is banned is encoding to keep your meaning
		secret.
	</p>
	<Callout kind="analogy">
		<p>
			On the amateur bands you send postcards, not locked diaries. A postcard written in French is fine, because anyone can learn French. A postcard
			in a secret code only your friend can read is not.
		</p>
	</Callout>
	<p>
		<b>Emergencies</b> are different. In an emergency or a disaster, the limits on who you may talk to and what you may say can be eased, so that
		amateurs can pass messages for others when phones and power are down.
	</p>
	<Widget id="on-air-judge" title="Allowed on air?" challenge="Judge a round of 10 cards with at least 8 fully right (verdict and rule).">
		<OnAirJudge />
	</Widget>
	<Drill title="Why may satellite commands be secret?">
		<p>
			An amateur satellite can be steered, switched and reprogrammed from the ground. If its commands were public, anyone could take control of it,
			or switch it off for good. So the commands that control it are the one thing amateurs may encode.
		</p>
	</Drill>
	<Callout kind="ireland">
		<p>
			<Abbr t="ComReg" /> encourages amateurs to help with communications in emergencies and natural disasters. The <b>Amateur Radio Emergency Network</b>
			(<Abbr t="AREN" />), run by the <Abbr t="IRTS" /> with <Abbr t="ComReg" />, is a voluntary network that can pass messages for designated
			services such as the ambulance and fire services, An Garda Síochána, the Irish Coast Guard, Civil Defence and Mountain Rescue. The
			<a href="/learn/emergency">Distress & Emergency</a> module covers this properly.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>“Which is NOT allowed?” The answer is usually encryption (codes that hide your meaning), money, or broadcasting to the public. Public modes such as Morse and <Abbr t="FT8" /> are fine.</p>
	</Callout>
	<Check qid="rg-encode" />
</Block>

<Block id="allocations" title="Primary and secondary: who has right of way" gist="Each band is shared out to services as primary or secondary. Primary users have priority. Secondary users must not interfere with them and must accept interference from them." ref="§20.5">
	<p>
		A <b>band</b> is a stretch of frequencies, for example from 10.100 to 10.150 MHz. Amateurs also name bands by length in metres (that one is
		the “30 m band”); <a href="/learn/ac-signals#wavelength"><AbbrText text="AC & Sine Waves: Wavelength" interactive={false} /></a> explains why.
	</p>
	<p>
		The <Abbr t="ITU" /> <b>allocates</b> each band to one or more services, and gives each service a <b>status</b>:
	</p>
	<ul>
		<li>
			<b>Primary:</b> priority. A primary service can claim protection from <b>harmful interference</b> caused by secondary users. (Harmful
			interference is interference that puts a safety service at risk, or that seriously spoils or keeps interrupting another service.)
		</li>
		<li>
			<b>Secondary:</b> must not cause harmful interference to primary users, and cannot claim protection from them. You are still allowed on the
			band: you just give way.
		</li>
		<li><b>Primary shared:</b> amateurs and another service are both primary, on an equal footing.</li>
	</ul>
	<p>
		Most of the bands in the exam syllabus are primary for amateurs. In the licence this course follows, four are secondary: <b>5, 10, 50 and 70 MHz</b> (other countries’ lists
		differ a little). On 10.100–10.150 MHz, for example, the primary service is the fixed service (point-to-point links), and amateurs are
		secondary.
	</p>
	<Callout kind="analogy">
		<p>
			The school sports hall is booked by the basketball club: they are primary. You may shoot hoops in a corner: you are secondary. If your ball
			rolls into their game, you stop. If their game spills into your corner, you can’t complain. “Primary shared” means two clubs booked the hall
			as equals.
		</p>
	</Callout>
	<Widget id="right-of-way" title="Who gives way?" challenge="Spot the four secondary bands, then solve all four right-of-way scenarios.">
		<RightOfWay />
	</Widget>
	<Callout kind="memory"><p>5, 10, 50, 70: the secondary four.</p></Callout>
	<Callout kind="ireland">
		<p>
			<Abbr t="ComReg" /> licenses amateurs to operate within these <Abbr t="ITU" /> allocations, in Ireland and, on some frequencies, in Irish territorial waters. The Irish
			licence is the one with 5, 10, 50 and 70 MHz secondary and all the other exam bands primary.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>
			Secondary does not mean “shared equally” (that is primary shared). It is about who gives way, not about power: power limits come from your
			licence (some secondary bands do have lower ones). Secondary means: don’t interfere, and accept interference.
		</p>
	</Callout>
	<Check qid="rg-secondary-duty" />
</Block>

<Block id="emissions" title="Emission designators: a signal's ID code" gist="Three characters describe a signal: how the carrier is changed, what kind of message changes it, and what information it carries. J3E is SSB voice." ref="§20.6">
	<p>
		Before the code makes sense, a quick look at what a radio signal is. A transmitter makes an electric wave that swings up and down millions of
		times a second, at the frequency you tune to. On its own, this steady wave, the <b>carrier</b>, says nothing, like a torch beam shining
		steadily. To send a message you change the carrier in step with it. There are four basic ways:
	</p>
	<div class="fig wide-only">{@html ways}</div>
	<div class="fig narrow-only">{@html waysNarrow}</div>
	<ul>
		<li>
			Switch it on and off: Morse code, known as <Abbr t="CW" />. Like flashing the torch. (On and off is the most extreme change of strength, so
			the code below files it under amplitude.)
		</li>
		<li>Vary its strength, its <b>amplitude</b>: amplitude modulation, <Abbr t="AM" />. Like dimming the torch up and down.</li>
		<li>Vary its <b>frequency</b>: frequency modulation, <Abbr t="FM" />. Like changing the torch’s colour.</li>
		<li>
			Shift its timing, its <b>phase</b>: phase modulation. For data the wave jumps, like two people turning a skipping rope who suddenly skip
			half a turn: same speed, but the rope is now where it would have been half a beat later. For a voice it is nudged smoothly early and late
			instead.
		</li>
	</ul>
	<p>
		When you change a carrier’s strength with your voice, the signal spreads a little either side of the carrier frequency, into two
		<b>sidebands</b>. Each sideband is a complete copy of your voice, and the carrier itself carries no information. So <Abbr t="AM" /> sends your voice
		twice plus a carrier. <b>Single sideband</b> (<Abbr t="SSB" />) sends just one sideband and removes (suppresses) the carrier: narrower and
		far more efficient. That is why <Abbr t="SSB" /> is the everyday voice mode on the long-distance bands.
	</p>
	<div class="fig wide-only">{@html sidebands}</div>
	<div class="fig narrow-only">{@html sidebandsNarrow}</div>
	<Callout kind="analogy"><p><Abbr t="AM" /> posts two identical copies of your letter plus a heavy empty box. <Abbr t="SSB" /> posts one copy.</p></Callout>
	<p>
		The message itself can be <b>analogue</b>, like your voice, which varies smoothly, or <b>digital</b>, made of 1s and 0s. Digital data can key
		the carrier directly, or it can first be turned into audio tones, a <b>subcarrier</b>, which are then fed into the radio’s microphone input.
		That is how most computer modes work: the computer whistles its data into an ordinary radio.
	</p>
	<p>
		Digital messages come in two kinds. Some are <b>text</b> that a machine receives and shows to a person, such as a typed line of chat. Long
		ago it clattered out of a <b>teleprinter</b>, an electric typewriter worked by the signal, and <Abbr t="RTTY" /> (radioteletype) still sends
		text that way; today a computer screen does the job. Others are <b>data</b> for a machine: computer files, <b>telemetry</b> (measurements
		sent from far away, like a weather station reporting in) and <b>packet radio</b> (computers swapping data in short, addressed bursts, a bit
		like a slow internet).
	</p>
	<p>The <Abbr t="ITU" />’s code, the <b>emission designator</b>, captures all this in (at least) three characters:</p>
	<div class="codes">
		<table>
			<thead><tr><th colspan="2">1st: type of modulation</th></tr></thead>
			<tbody>
				<tr><td class="mono">A</td><td>Amplitude modulation, double sideband</td></tr>
				<tr><td class="mono">J</td><td>Single sideband, suppressed carrier</td></tr>
				<tr><td class="mono">F</td><td>Frequency modulation</td></tr>
				<tr><td class="mono">G</td><td>Phase modulation</td></tr>
			</tbody>
		</table>
		<table>
			<thead><tr><th colspan="2">2nd: nature of the modulating signal</th></tr></thead>
			<tbody>
				<tr><td class="mono">1</td><td>Digital, no subcarrier</td></tr>
				<tr><td class="mono">2</td><td>Digital, using a subcarrier</td></tr>
				<tr><td class="mono">3</td><td>Analogue</td></tr>
			</tbody>
		</table>
		<table>
			<thead><tr><th colspan="2">3rd: type of information</th></tr></thead>
			<tbody>
				<tr><td class="mono">A</td><td>Telegraphy read by ear (Morse)</td></tr>
				<tr><td class="mono">B</td><td>Telegraphy for a machine to read (<Abbr t="RTTY" />, <Abbr t="FT8" />, <Abbr t="PSK31" />)</td></tr>
				<tr><td class="mono">D</td><td>Data: files, telemetry, packet radio</td></tr>
				<tr><td class="mono">E</td><td>Telephony: voice</td></tr>
			</tbody>
		</table>
	</div>
	<table class="common">
		<thead><tr><th>Designator</th><th>What it is</th></tr></thead>
		<tbody>
			<tr><td class="mono">A1A</td><td><Abbr t="CW" />: Morse by switching the carrier on and off</td></tr>
			<tr><td class="mono">J3E</td><td><Abbr t="SSB" /> voice</td></tr>
			<tr><td class="mono">A3E</td><td><Abbr t="AM" /> voice, carrier and both sidebands</td></tr>
			<tr><td class="mono">F3E</td><td><Abbr t="FM" /> voice</td></tr>
			<tr><td class="mono">F1B, F2B, J2B</td><td>Text modes for machines: <Abbr t="RTTY" /> (radioteletype), <Abbr t="AMTOR" />, <Abbr t="FT8" /></td></tr>
			<tr><td class="mono">F1D, F2D, J2D</td><td>Packet radio, computer files, telemetry</td></tr>
			<tr><td class="mono">G1B, J2B</td><td><Abbr t="PSK31" />, a keyboard-to-keyboard text mode</td></tr>
		</tbody>
	</table>
	<p>Two facts the exam likes:</p>
	<ul>
		<li>A designator describes the <b>signal</b>, not the transmitter. One radio can send A1A, J3E and F3E.</li>
		<li>
			Licences use designators to say which signals are allowed on which frequencies, and they remove ambiguity: “<Abbr t="AM" />” on its own could mean A3E or
			J3E, but the designator can’t be misread.
		</li>
	</ul>
	<Widget id="designator-builder" title="Build the code" challenge="Build all five signals, then pass a blind round with the labels hidden.">
		<DesignatorBuilder />
	</Widget>
	<Callout kind="memory">
		<p>
			Read it left to right: HOW the carrier changes · WHAT changes it · WHAT it carries. In A1A the two As mean different things: the first is
			Amplitude, the last is Aural (by ear).
		</p>
	</Callout>
	<Drill title="B or D?">
		<p>
			B is telegraphy received and decoded by a machine, such as a line of chat in <Abbr t="RTTY" /> or <Abbr t="FT8" /> (the text may then be
			shown to a person). D is everything else: files, telemetry and remote control. Long ago the difference was obvious: B printed straight onto a
			teleprinter, D needed a computer. Now computers handle both, so the line is fuzzy; text decoded for someone to read is B.
		</p>
	</Drill>
	<Drill title="The full code" level="rabbit">
		<p>
			Designators can start with the signal’s bandwidth: <span class="mono">2K70J3E</span> is <Abbr t="SSB" /> voice 2.7 kHz wide, and
			<span class="mono">16K0F3E</span> is <Abbr t="FM" /> voice 16 kHz wide (as used on 70 cm; on 2 m it is <span class="mono">11K0F3E</span>). The <Abbr t="ITU" />’s full list also has many more letters, such as
			<span class="mono">N0N</span> for a plain, unmodulated carrier. None of that is on the exam.
		</p>
	</Drill>
	<Callout kind="ireland">
		<p><Abbr t="ComReg" />’s licence guidelines use these codes to say which types of signal are allowed on some frequencies that are unique to Ireland.</p>
	</Callout>
	<Callout kind="exam">
		<p>
			Decode J3E, F3E, A3E and A1A on sight. For computer modes, spot the subcarrier: audio tones into the radio means a 2. The
			<a href="/learn/modulation">Modulation</a> module explains each mode properly.
		</p>
	</Callout>
	<Check qid="rg-j3e" />
	<Check qid="rg-subcarrier" label="Boss question" />
</Block>

<Block id="identification" title="Say who you are" gist="Every amateur station must send its call sign at short intervals while transmitting, so that anyone listening can tell who is on the air." ref="§20.7">
	<p>
		A <b>call sign</b> is your station’s unique on-air name, issued with your licence. It starts with a prefix that shows the country (EI for
		Ireland), then a digit, then your own letters: for example EI6XYZ. Add <b>/M</b> when you operate from a vehicle (mobile), or <b>/MM</b> from a
		boat (maritime mobile). The <a href="/learn/phonetics-callsigns">Call Signs</a> module covers the full rules.
	</p>
	<p>
		Your call sign works like a car’s number plate: anyone listening can tell who is on the air, interference can be traced to its source, and
		nobody can hide. Transmitting without identifying makes you anonymous, which the rules forbid.
	</p>
	<p>
		The <Abbr t="ITU" /> rule is short: amateur stations must send their call sign <b>at short intervals</b> during their transmissions. National
		rules and <Abbr t="IARU" /> operating guidance add the details. The usual good habit: give your call sign when you start transmitting and when
		you finish, and repeat it often while you are on the air.
	</p>
	<Callout kind="analogy">
		<p>
			Like signing a letter: you put your name at the top and the bottom. If the letter runs to many pages, you also initial every page, so no page
			can go astray without your name on it.
		</p>
	</Callout>
	<p>Take your radio abroad, or onto a ship in international waters, and you are under other rules: what is fine at home may not be fine there.</p>
	<Callout kind="ireland">
		<p>
			Ireland adds a rule for /M and /MM stations: besides your call sign, send your location at the start and end of each contact, or every
			30 minutes, whichever is more frequent. There is more, including why Ireland has no /P (portable) suffix, in
			<a href="/learn/licence#land-mobile">On the road: /M</a>.
		</p>
	</Callout>
	<Check qid="rg-id-itu" />
	<Check qid="rg-id-silent" label="Spot the problem" />
</Block>

<Block id="cept" title="CEPT: one exam, many countries" gist="Two CEPT recommendations make amateur radio portable: T/R 61-01 lets you operate on short visits with your home licence, and T/R 61-02 (HAREC) lets your exam pass count when you live abroad." ref="§21.1">
	<p>
		<Abbr t="CEPT" />, the European Conference of Postal and Telecommunications Administrations, is a club of European regulators. They agree
		common arrangements, from post to phones to radio, so that the rules line up across borders, and they keep in close touch with the
		<Abbr t="ITU" /> and the <Abbr t="IARU" />. <Abbr t="CEPT" />’s <Abbr t="ECC" /> (Electronic Communications Committee) wrote two recommendations that make
		amateur radio portable:
	</p>
	<div class="purposes two">
		<div class="card flat">
			<p class="eyebrow"><Abbr t="T/R 61-01" />: the <Abbr t="CEPT" /> licence</p>
			<p>Operate during <b>short visits</b> to other participating countries, without getting an individual temporary licence there.</p>
		</div>
		<div class="card flat">
			<p class="eyebrow"><Abbr t="T/R 61-02" />: the <Abbr t="HAREC" /></p>
			<p>
				Pass an exam to the <Abbr t="HAREC" /> standard in one country, and use the certificate to get a licence in another participating country where you
				have a <b>permanent address</b>. (This course trains you for exactly that exam.)
			</p>
		</div>
	</div>
	<p>
		These are <b>recommendations</b>, not laws. <Abbr t="CEPT" /> only recommends; each country decides whether to adopt one, both or neither. Some countries
		outside Europe have adopted T/R 61-01 too, including Australia, Canada, Israel, New Zealand, Peru, South Africa and the USA. The USA adopted
		only T/R 61-01: you may visit and operate, but your <Abbr t="HAREC" /> won’t get you a US licence.
	</p>
	<Callout kind="analogy">
		<p>
			T/R 61-01 is a holiday pass, like driving a hire car abroad on your home driving licence. T/R 61-02 is like having your exam results
			recognised when you move to a school in another country.
		</p>
	</Callout>
	<Callout kind="memory"><p>-01 = the visit (a short trip). -02 = the certificate (to stay).</p></Callout>
	<Drill title="Who has adopted what?">
		<p>
			Most <Abbr t="CEPT" /> countries have adopted both recommendations. A few have adopted only one, or neither, and a handful of countries outside Europe
			have adopted T/R 61-01. Because each country decides for itself, and the lists change, always check the current situation with the country’s
			regulator before relying on either.
		</p>
	</Drill>
	<Callout kind="ireland">
		<p>
			<Abbr t="ComReg" />’s exam meets the <Abbr t="HAREC" /> standard, and when you pass, <Abbr t="ComReg" /> issues your <Abbr t="HAREC" /> certificate. Ireland issues two classes of amateur
			licence, Class 1 and Class 2 (the <a href="/learn/licence">Licence</a> module explains them). Both are <Abbr t="CEPT" /> licences and count as equivalent
			under T/R 61-01.
		</p>
	</Callout>
	<Callout kind="exam"><p>61-01 ↔ visiting. 61-02 ↔ <Abbr t="HAREC" />, the exam certificate. And remember the USA: 61-01 yes, 61-02 no.</p></Callout>
	<Check qid="rg-6101-what" />
	<Check qid="rg-usa-6102" />
</Block>

<Block id="visiting" title="Operating abroad on a CEPT licence" gist="On a short visit you follow the host country's rules on bands, modes and power, stay within your own licence too, and can't claim protection from interference." ref="§21.2">
	<p>A <Abbr t="CEPT" /> licence lets you operate abroad without a visitor’s licence. Think of it as four questions, each with a fixed answer:</p>
	<div class="purposes four">
		<div class="card flat">
			<p class="eyebrow">Who, and for how long?</p>
			<p>Visitors only, never residents, and only for a <b>short, temporary stay</b>. The host decides how short: usually up to 3 months.</p>
		</div>
		<div class="card flat">
			<p class="eyebrow">What may I use?</p>
			<p>The <b>frequencies, modes and power</b> the host gives its own equivalent licence. Nothing it doesn’t give.</p>
		</div>
		<div class="card flat">
			<p class="eyebrow">Where may I set up?</p>
			<p>
				Wherever local <b>restrictions</b> allow: bans from national, local or public authorities bind you too, say near an airport or on a town’s
				seafront.
			</p>
		</div>
		<div class="card flat">
			<p class="eyebrow">What if someone spoils my signal?</p>
			<p>You live with it: a visitor <b>can’t ask for protection</b> from harmful interference.</p>
		</div>
	</div>
	<p>
		The limits of your own licence still apply as well. In practice: if the host doesn’t allow a band, you don’t use it there, even though your
		home licence includes it. If the host’s power limit is lower than yours, the host’s limit applies (power is measured in watts:
		<a href="/learn/electricity#power">power</a>); if it is higher, your own limit still holds. In most countries a <Abbr t="CEPT" /> licence counts as the
		host’s highest licence class, within those conditions.
	</p>
	<Callout kind="analogy">
		<p>
			Staying at a friend’s house: their house rules apply (shoes off at the door), and your own parents’ rules still apply too. Where they differ,
			you keep to the stricter one.
		</p>
	</Callout>
	<Widget id="trip-planner" title="Plan your radio holiday" challenge="Clear all 8 trips (a wrong one comes back until you get it right).">
		<TripPlanner />
	</Widget>
	<Drill title="Do your homework">
		<p>
			Before you pack the radio, check the host country’s regulator for its <Abbr t="CEPT" /> arrangements: bands, modes, power limits, how long a visit may last,
			and the call-sign prefix to use. The <Abbr t="IARU" /> Region 1 “operating abroad” pages are a good starting point, and national societies keep lists
			too.
		</p>
	</Drill>
	<Callout kind="ireland">
		<p>A few countries may still give holders of an Irish Class 1 licence extra privileges beyond <Abbr t="T/R 61-01" />. Research the country you plan to visit to find out.</p>
	</Callout>
	<Callout kind="exam">
		<p>Usually up to 3 months; the host’s rules on bands and power; no protection from interference. A <Abbr t="CEPT" /> licence is not a residence permit: moving there means a local licence, using <Abbr t="HAREC" />.</p>
	</Callout>
	<Check qid="rg-visit-rules" />
</Block>

<Block id="prefixes" title="Your call sign abroad" gist="Put the host country's prefix and a slash in front of your own call: DL/EI6XYZ in Germany. Some islands and regions have prefixes of their own." ref="§21.3–21.4">
	<p>
		Abroad under <Abbr t="T/R 61-01" />, you sign with the <b>host country’s prefix</b>, a <b>slash</b> (/), then your own call sign. Visiting Germany, EI6XYZ
		becomes <b class="mono">DL/EI6XYZ</b>; a Dutch amateur visiting Ireland signs <b class="mono">EI/PA3XYZ</b>. The prefix to use is listed in
		T/R 61-01. On voice, Irish licence guidelines say “slash”; the <Abbr t="IARU" /> recommends “stroke”; both are understood.
		In the USA and Canada you’ll hear “portable”.
	</p>
	<Callout kind="analogy"><p>The prefix is a guest badge pinned on the front: “DL/” says “guest in Germany”.</p></Callout>
	<p>
		<b>Islands</b> often have their own prefix. Mainland Portugal is CT7/ but Madeira is CT9/. Mainland France is F/ but Corsica is TK/. Visitors to
		Ireland use EI/ on the mainland and EJ/ on the offshore islands, such as Tory Island or Cape Clear.
	</p>
	<p>
		<b>Regional indicators:</b> some countries want you to show the region too. Use them where a country asks, even if T/R 61-01 doesn’t show
		them. Each part of the UK, and each of the nearby Crown Dependencies (the Isle of Man, Jersey and Guernsey), has its own prefix, and
		<Abbr t="CEPT" /> visitors use the <b>M</b> forms, not the G or 2 forms that UK licensees also use:
	</p>
	<table class="uk">
		<thead><tr><th>Where</th><th>Visitor prefix</th><th>Also seen (UK licensees)</th></tr></thead>
		<tbody>
			{#each UK_ENTITIES as e (e.m)}
				<tr><td>{e.name.replace(/^the /, '')}</td><td class="mono"><b>{e.m}/</b></td><td class="mono muted">{e.g}, {e.two}</td></tr>
			{/each}
		</tbody>
	</table>
	<p>
		The USA (prefixes A, K, N and W) and Canada (VE) both want a regional indicator. In the USA it goes <b>in front</b>, as usual: W6/EI6XYZ in
		California. Canada is the odd one out: it goes <b>after</b> your call, so EI6XYZ/VE7 in British Columbia.
	</p>
	<p>These are the European prefixes to learn, grouped so that look-alikes sit together:</p>
	<div class="prefixes">
		{#each families as [k, list] (k)}
			<div class="fam">
				<p class="fk mono">{k}</p>
				<ul>
					{#each list as p (p.prefix)}<li><b class="mono">{p.prefix}</b> {p.country}</li>{/each}
				</ul>
			</div>
		{/each}
	</div>
	<p class="small muted">
		Memory hooks (not history): DL, think Deutschland; EA, España; OE, Österreich; SP, Polska; SM, Sverige; PA, Pays-Bas (French for the
		Netherlands); HB9, Helvetia (on Swiss coins); LX, LuXembourg; ES, EStonia. OK and OM are twins: Czechia and Slovakia were one country until
		1993. And Denmark is OZ, not anything with a D.
	</p>
	<Widget id="call-sign-abroad" title="Your call sign abroad" challenge="Build all 8 call signs, then score at least 12 of 15 in the prefix sprint.">
		<CallSignAbroad />
	</Widget>
	<Drill title="USA and Canada, and changing rules" level="rabbit">
		<p>
			T/R 61-01 lists the regional indicator for every US state and Canadian province. Confusingly, Canadians visiting the USA
			keep the Canadian habit of putting the indicator after the call. And rules change: in 2024 the UK regulator, <Abbr t="Ofcom" />, was reviewing how
			regional indicators are used, so always check the current rules before you travel.
		</p>
	</Drill>
	<Callout kind="ireland">
		<p>
			An Irish licensee on an offshore island simply changes EI to EJ: EI6XYZ becomes <b class="mono">EJ6XYZ</b>. Never put EI/ or EJ/ with a slash
			in front of an Irish call sign: those are for licensees from other countries visiting Ireland. Crossing into Northern Ireland, an Irish
			amateur signs MI/ in front, for example MI/EI6XYZ.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>The host prefix goes in front of your call (only Canada’s indicator goes after). Watch for island prefixes, and for M (not G) in the UK.</p>
	</Callout>
	<Check qid="rg-visitor-format" />
	<Check qid="rg-island-irish" />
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
	/* a figure drawn twice: the wide layout, and a one-column one that only phones see */
	.narrow-only {
		display: none;
	}
	.ladders {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
		margin: 0.75rem 0;
	}
	.ladder {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.6rem 0.75rem;
		text-align: center;
	}
	.lh {
		margin: 0 0 0.5rem;
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.rung {
		display: grid;
		gap: 0.1rem;
		background: var(--surface);
		border: 1.5px solid var(--line-strong);
		border-radius: var(--radius-sm);
		padding: 0.4rem 0.5rem;
	}
	.rung span {
		font-size: 0.82rem;
		color: var(--ink-2);
	}
	.rung.you {
		border-color: var(--accent);
	}
	.arrow {
		margin: 0.15rem 0;
		font-size: 0.8rem;
		font-weight: 700;
		color: var(--accent-ink);
	}
	.purposes {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.6rem;
		margin: 0.75rem 0;
	}
	.purposes.two,
	.purposes.four {
		grid-template-columns: 1fr 1fr;
	}
	.purposes .card {
		padding: 0.7rem 0.85rem;
	}
	.purposes p {
		margin: 0 0 0.3rem;
	}
	.codes {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.6rem;
		margin: 0.75rem 0;
		align-items: start;
	}
	.codes table,
	.common,
	.uk {
		font-size: 0.88rem;
		width: 100%;
	}
	.codes th,
	.common th,
	.uk th {
		text-align: left;
	}
	.codes td.mono,
	.common td.mono {
		font-weight: 800;
		font-size: 1rem;
		white-space: nowrap;
	}
	.common,
	.uk {
		margin: 0.75rem 0;
	}
	.prefixes {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: 0.5rem;
		margin: 0.75rem 0;
	}
	.fam {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.45rem 0.65rem;
	}
	.fk {
		margin: 0 0 0.2rem;
		font-weight: 800;
		color: var(--accent-ink);
	}
	.fam ul {
		list-style: none;
		padding: 0;
		margin: 0;
		font-size: 0.86rem;
	}
	@media (max-width: 560px) {
		.wide-only {
			display: none;
		}
		.narrow-only {
			display: flex;
		}
	}
	@media (max-width: 640px) {
		.purposes,
		.purposes.two,
		.purposes.four,
		.codes {
			grid-template-columns: 1fr;
		}
		.ladders {
			gap: 0.5rem;
		}
	}
</style>
