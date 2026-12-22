<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import DistressSorter from '#lib/widgets/emergency/DistressSorter.svelte';
	import RadioStory from '#lib/widgets/emergency/RadioStory.svelte';
	import CoaTuner from '#lib/widgets/emergency/CoaTuner.svelte';
	import AgencyMap from '#lib/widgets/emergency/AgencyMap.svelte';
	import EverydayOrEmergency from '#lib/widgets/emergency/EverydayOrEmergency.svelte';
	import UnpaidEmployee from '#lib/widgets/emergency/UnpaidEmployee.svelte';
	import { LISTENING_WATCH, STORM_SHIFT } from '#lib/content/data/emergency-stories';
	import { sosSvg, linksSvg, netSvg } from '#lib/content/data/emergency-figures';

	const ZONE = { f: { sym: 'f', name: 'A frequency where emergency traffic may be heard', unit: 'MHz' } };
	// wide and phone versions of each figure; the .fig style shows one of them
	const sosFig = sosSvg() + sosSvg(true);
	const linksFig = linksSvg() + linksSvg(true);
	const netFig = netSvg() + netSvg(true);
</script>

<Block id="distress-signals" title="SOS and MAYDAY" gist="SOS by CW and MAYDAY by voice are the international calls for help, kept for grave and imminent danger to life." ref="§27.1">
	<Callout kind="analogy">
		<p>
			A school fire alarm. When it rings, everyone stops whatever they’re doing, and nobody ever sets it off as a joke: a false alarm empties the
			building and might send the fire engines away from a real fire.
		</p>
	</Callout>
	<p>
		A <b>distress signal</b> is radio’s fire alarm. It is an internationally agreed call for help that every operator recognises at once, on any
		band and in any language.
	</p>
	<p>
		You may use it <b>only when there is grave and imminent danger to life</b>. <i>Grave</i> means serious. <i>Imminent</i> means happening now,
		or about to. A boat sinking with people on board counts. A flat battery, a broken antenna or a lost dog do not.
	</p>
	<p>There are two distress signals, one for telegraphy (code) and one for voice:</p>
	<ul>
		<li>
			<b>Radiotelegraphy</b> is telegraphy by radio: a message sent as a code of on-off pulses, such as <Abbr t="CW" /> (a carrier switched on and
			off, as you saw in <a href="/learn/ac-signals#carrier">Carrying information</a>). Its distress signal is <b>SOS</b>, sent as one continuous
			pattern: three short, three long, three short, <b>without the usual gaps between the letters</b>.
		</li>
		<li><b>Radiotelephony</b> is talking by radio: plain voice. Its distress signal is the spoken word <b>MAYDAY</b>.</li>
	</ul>
	<p class="small">
		Exam questions often use these long words, or the short forms <i>telegraphy</i> and <i>telephony</i>. A way to keep them apart: a
		tele<b>phone</b> carries your voice, so radiotele<b>phony</b> is voice; a tele<b>graph</b> sent coded pulses, so radiotele<b>graphy</b> is code.
	</p>
	<div class="fig">{@html sosFig}</div>
	<p class="small muted">
		Think of SOS like a drum fill you would know anywhere: you don’t hear three separate letters, you hear one unmistakable rhythm.
	</p>
	<p>
		Most calls on the air are meant for one station. A distress call isn’t: it is meant for <b>anyone who hears it</b>.
	</p>
	<Callout kind="exam">
		<p>
			Radiotelephony (voice) = <b>MAYDAY</b>. Radiotelegraphy (<Abbr t="CW" />) = <b>SOS</b>. For the exam, saying “SOS” on voice is <b>wrong</b>. Section
			B3 has three questions in the exam.
		</p>
	</Callout>
	<Widget id="distress-sorter" title="Which signal, if any?" challenge="Choose the right call for all 8 situations.">
		<DistressSorter />
	</Widget>
	<Drill title="MAYDAY’s quieter cousins">
		<p>
			Marine radio has two more spoken signals (aircraft use the first one too). <b>PAN-PAN</b> means “urgent”: something serious is wrong, but nobody’s life is in
			immediate danger yet. <b>SÉCURITÉ</b> (say “say-cure-ee-tay”) comes before a safety message, such as a warning about a drifting container.
			Neither of them is a distress signal. And at sea MAYDAY is said three times in a row, so nobody can mistake it for an ordinary word.
		</p>
	</Drill>
	<Drill title="Where the words came from" level="rabbit">
		<p>
			MAYDAY comes from the French <i>m’aider</i>, “help me”, and was chosen for voice in the 1920s. SOS doesn’t stand for anything at all:
			“Save Our Souls” was made up afterwards. The pattern was picked in the early 1900s because it is easy to send and almost impossible to
			mistake. In 1912 the Titanic’s operators sent both SOS and the older call, <Abbr t="CQD" />.
		</p>
	</Drill>
	<Callout kind="warn">
		<p>A false distress call is no prank: it can pull rescuers away from people who really need them. Never send one, not even as a test.</p>
	</Callout>
	<Check qid="eg-mayday-mode" />
</Block>

<Block id="hear-distress" title="If you hear a call for help" gist="Hear MAYDAY, SOS, QUF, “emergency” or “welfare traffic”? Stop, listen, write it all down, and if unsure what else to do, phone 999 or 112." ref="§27.5, 26.1">
	<Callout kind="analogy">
		<p>
			An ambulance comes up behind you with its siren on. You pull over and let it through. You don’t follow it to the hospital to help: you just
			make sure you aren’t in the way.
		</p>
	</Callout>
	<p>
		These measures are for <b>every</b> licensed operator, trained or not. You need to know them before your first contact. Two radio words
		first:
	</p>
	<ul>
		<li>On the air, <b>traffic</b> means messages being passed. “Emergency traffic” is messages about an emergency.</li>
		<li>
			An <b>over</b> is one turn of talking: you finish it by saying “over” and the other station takes its turn. It is the spoken version of
			the K you met in <a href="/learn/qcodes#abbreviations">Operating abbreviations</a>.
		</li>
	</ul>
	<p>Now the trigger words. If you hear any of these on the air, something serious may be going on:</p>
	<ul>
		<li><b>MAYDAY</b> or <b>SOS</b>: the distress signals.</li>
		<li><Abbr t="QUF" />: the Q-code about a distress signal (“Have you received the distress signal sent by …?”). You met it in <a href="/learn/qcodes#distress-code">Q-codes</a>.</li>
		<li>The plain word <b>“emergency”</b>.</li>
		<li>
			<b>“Welfare traffic”</b>: messages about whether people in a disaster area are safe and what they need, such as “three families safe at the
			community hall, they need blankets”.
		</li>
	</ul>
	<p>If you hear one, here is what to do:</p>
	<ul class="measures">
		<li><b>Stop transmitting and listen.</b> Your signal could be covering a weak station that is fighting to be heard.</li>
		<li><b>Write down everything you can hear.</b> Details fade from memory fast, and someone may need them later.</li>
		<li>
			<b>Don’t leave the frequency</b> until you are sure you can’t help, or that someone else is helping. You might be the only one who heard it.
		</li>
		<li><b>Don’t transmit unless you are sure you can help.</b> A well-meant “I hear you!” can cover a station that really can help.</li>
		<li>
			<b>If a net control station gives you instructions, follow them.</b> When stations work together on one frequency they form a <b>net</b>,
			and the <b>net control station</b> (<Abbr t="NCS" />) runs it and decides who transmits. More on nets later in this module.
		</li>
		<li><b>If you’re unsure what else to do, phone 999 or 112</b> and pass on what you heard.</li>
	</ul>
	<Callout kind="memory" title="Memory hook: LISTEN">
		<p>
			<b>L</b>isten (stop transmitting) · <b>I</b>nk it (write it all down) · <b>S</b>tay on the frequency · <b>T</b>ransmit only if you can help
			· <b>E</b>xactly what net control says · <b>N</b>umbers: 999 or 112.
		</p>
	</Callout>
	<p>
		One more thing. You learned that on voice the distress signal is MAYDAY, not SOS. That is how <i>you</i> must send it. But the person you
		hear may be untrained, frightened, maybe a child with a parent’s radio. If they shout “SOS”, or just “help!”, they are still asking for help.
		Use common sense and treat it as a real call.
	</p>
	<Widget id="distress-watch" title="Listening watch" challenge="Handle both calls and tick all seven rules.">
		<RadioStory story={LISTENING_WATCH} />
	</Widget>
	<Drill title="What to write down">
		<p>
			Write it like a witness statement: <b>when</b> you heard it, on <b>which frequency</b>, <b>who</b> is calling, <b>where</b> they are,
			<b>what</b> is wrong, <b>how many</b> people, and what help they need. If you need to read names or places to someone later, the
			<a href="/learn/phonetics-callsigns#why-spell">phonetic alphabet</a> is never more useful than in an emergency.
		</p>
	</Drill>
	<Drill title="Why not answer straight away?">
		<p>
			It feels rude to say nothing. But while you are transmitting, nobody can hear the person in distress giving their position, or a coast
			station with a lifeboat ready answering them. If you can’t actually help, the kindest thing you can do on air is keep quiet, and help by
			phone instead.
		</p>
	</Drill>
	<Callout kind="ireland">
		<p>
			In Ireland, phone <b>999 or 112</b> to pass on what you heard. These measures come from the <Abbr t="IARU" /> Region 1 emergency operating
			procedures, adapted for Ireland by <Abbr t="AREN" />.
		</p>
	</Callout>
	<Callout kind="tip">
		<p>112 works across the whole <Abbr t="EU" />, so it is a good number to remember wherever you travel with a radio.</p>
	</Callout>
	<Check qid="eg-first-action" />
	<Check qid="eg-voice-sos-heard" label="Another check" />
</Block>

<Block id="emergency-frequencies" title="Where emergency traffic gathers" gist="Band plans mark emergency centres of activity, give or take 20 kHz. They aren’t reserved, but listen hard first, and keep clear when an emergency is on." ref="§27.3, 25.3.5">
	<p>
		Remember from <a href="/learn/bandplans#emergency">Emergency centres of activity</a>: Ireland’s trio is <b>3.660, 7.115 and 14.300 MHz</b>, each
		give or take 20 kHz, and the full table of bands is there. Here is how to work out the zone, and what changes when an emergency is actually on.
	</p>
	<Formula block tex={'f = f_{\\text{centre}} \\pm 20\\ \\text{kHz}'} symbols={ZONE} />
	<p class="small muted center">The ± means “plus or minus”: anywhere from 20 kHz below the centre to 20 kHz above it.</p>
	<div class="card flat example">
		<p class="eyebrow">Example</p>
		<p>
			20 kHz is 0.020 MHz (1 MHz = 1000 kHz, see <a href="/learn/electricity#units">Units</a>). So round 7.115 MHz, emergency traffic may be
			anywhere from 7.115 − 0.020 = <b>7.095 MHz</b> to 7.115 + 0.020 = <b>7.135 MHz</b>.
		</p>
	</div>
	<p>On a quiet day the centres are not reserved, but you listen very carefully before you use one. When an emergency is on, things change:</p>
	<ul>
		<li>
			If a <b>well-publicised emergency</b> is going on, a big storm or flood in the news, the whole ±20 kHz zone <b>must not</b> be used for
			anything else.
		</li>
		<li>
			Even <Abbr t="CW" />, which may go almost anywhere in a band, must keep off a centre of activity while it is in emergency use.
		</li>
		<li>
			The stations that belong there are those in an emergency themselves and those <b>authorised</b> to use them: in Ireland, by
			<Abbr t="ComReg" /> and approved volunteer emergency networks such as <Abbr t="AREN" />.
		</li>
		<li><b>If in doubt, keep off them.</b> Listening is how you help, until someone asks for you.</li>
	</ul>
	<Callout kind="analogy">
		<p>
			A festival meeting point: “Lost? Go to the big yellow flag.” On a normal afternoon you can sit there with your friends. The day a child goes
			missing, you move away and keep it clear. And the meeting point is the area round the flag, not one paving stone.
		</p>
	</Callout>
	<Widget id="coa-tuner" title="Find the emergency centres" challenge="Complete all four missions.">
		<CoaTuner />
	</Widget>
	<Drill title="The VHF and UHF entries in the Band plans table">
		<p>Some words you’ll meet next to the <Abbr t="VHF" /> and <Abbr t="UHF" /> centres of activity:</p>
		<ul>
			<li><b>Simplex</b>: both stations on the same frequency, talking directly, with no repeater in between.</li>
			<li>
				<b>Packet radio</b> (<Abbr t="AX.25" />): data sent as small addressed bundles called packets, which other stations can pass along.
			</li>
			<li><Abbr t="APRS" />: positions and short messages sent as packets.</li>
			<li><b>Winlink</b>: email over radio, which works even when the internet is down where you are.</li>
		</ul>
		<p class="small muted">You don’t need to memorise these, but they show how many kinds of emergency traffic amateurs can carry.</p>
	</Drill>
	<Drill title="Why do Ireland’s 80 m and 40 m centres differ?" level="rabbit">
		<p>
			Each <Abbr t="IARU" /> region puts emergency centres into its band plans, and each country may then adjust them to suit its own needs. Ireland adjusted
			two of them; the other three match the Region 1 plan. For the exam, you only need to know which values Ireland uses, not why.
		</p>
	</Drill>
	<Check qid="eg-coa-freq" />
	<Check qid="eg-coa-cw" label="Another check" />
</Block>

<Block id="emcomm" title="When the phones go down" gist="When normal communication systems fail, trained amateur volunteers can fill the gap, and ITU rules then let them carry messages for others." ref="§27.2, 27.4, 27.4.1">
	<p>
		Picture a storm that topples a mobile phone mast and floods the local telephone exchange. The doctors are fine, the ambulances are fine,
		but nobody can talk to anybody. That is a <b>communication emergency</b>: a critical communication system has failed, and the public is at
		risk. Getting messages through in a situation like that is called <b>emergency communications</b>, or <Abbr t="EMCOMM" />.
	</p>
	<div class="fig">{@html linksFig}</div>
	<p>
		Why amateurs? An amateur station doesn’t need the phone network or the internet. Many can run from batteries or a generator, they are spread
		all over the country, and the people running them know radio.
	</p>
	<p>
		Normally, as you saw in <a href="/learn/regulations#permitted">What you may say, and to whom</a>, amateurs talk only to other licensed
		amateurs, about the hobby and personal matters. A message <b>on behalf of a third party</b>, someone who isn’t one of the licensed operators,
		is a different thing. The <Abbr t="ITU" /> rules say:
	</p>
	<ul>
		<li>
			Amateur stations may carry international messages for third parties <b>only in emergencies or disaster relief</b>.
		</li>
		<li>Each country’s administration decides whether that applies to its own amateurs.</li>
		<li>The <Abbr t="ITU" /> encourages countries to let amateurs prepare for, and meet, the communication needs of disaster relief.</li>
	</ul>
	<Callout kind="analogy">
		<p>
			Amateur radio is normally a private chat between licensed hams, not a message service. In a disaster the rule bends, so you can carry other
			people’s messages when nothing else works.
		</p>
	</Callout>
	<p>
		Good intentions aren’t enough. Getting a message through quickly and accurately, under pressure, while other stations wait their turn, is a
		skill you build with practice. So emergency communication is organised through groups the regulator approves, and they train their
		volunteers. <b>Rely on training, not enthusiasm</b>: a trained operator is the one an agency can count on.
	</p>
	<Callout kind="ireland">
		<p>
			<Abbr t="ComReg" /> has followed the <Abbr t="ITU" /> guideline. The <b>Amateur Radio Emergency Network</b> (<Abbr t="AREN" />) is a public service voluntary radio
			emergency network approved by <Abbr t="ComReg" />, and run by the <Abbr t="IRTS" /> in co-operation with <Abbr t="ComReg" />. If you want to help in
			emergencies, join <Abbr t="AREN" /> and train with it.
		</p>
	</Callout>
	<p>
		There is a way to help without that training, too. Look after a <b>repeater</b>, a <b>gateway</b> or a Winlink email station? Offer it to an
		approved group. You never have to pass a single emergency message yourself: the trained operators use the equipment, and your part is
		having it ready when they call and keeping it healthy while they need it.
	</p>
	<Drill title="Gear that helps">
		<ul>
			<li><b>Repeater</b>: a station, often on a hilltop, that re-transmits handheld radios so they reach much further.</li>
			<li><b>Gateway</b>: links a radio channel to the internet or to another radio system.</li>
			<li><Abbr t="APRS" /> and <b>Winlink</b>: positions, short messages and email sent over radio.</li>
			<li><b>JS8Call</b>: typed messages that get through very weak signals, and that other stations can pass along.</li>
			<li><Abbr t="AREDN" />: a fast data network that amateurs build from Wi-Fi-style equipment.</li>
		</ul>
		<p class="small">
			Repeaters and gateways run unattended, so they need their own authorisation: see <a href="/learn/licence#technical">A well-engineered
				station</a>.
		</p>
	</Drill>
	<Drill title="Who AREN can carry messages for">
		<p>
			In Ireland, <Abbr t="AREN" /> operators may carry messages for a list of designated services. It takes in the blue-light services (the Garda, the Fire
			and Ambulance Services and the Irish Coast Guard), the <Abbr t="HSE" />, and volunteer bodies such as Civil Defence, the Irish Red Cross,
			Mountain Rescue and the voluntary ambulance services.
		</p>
	</Drill>
	<Callout kind="warn">
		<p>
			Wanting to help is great; helping without knowing how can make things worse. An untrained voice on a busy emergency net slows everyone
			down. Until you’ve trained, your part is what this module teaches: listen, note, keep clear, pass it on.
		</p>
	</Callout>
	<Callout kind="tip">
		<p>Most countries have an emergency radio group like <Abbr t="AREN" />, often run by or with the national amateur radio society.</p>
	</Callout>
	<Check qid="eg-third-party" />
</Block>

<Block id="served-agencies" title="Who you would be helping" gist="A served agency is any organisation that asks for your help: the blue-light services, the bigger agencies behind them, and volunteer groups." ref="§27.4.2">
	<p>
		A <b>served agency</b> is any organisation that may ask you for emergency communication help. You serve <i>them</i>: they don’t work for you.
	</p>
	<p>Most countries have the same three layers, with different names:</p>
	<ul>
		<li>the <b>blue-light services</b> that turn up first: police, ambulance, fire;</li>
		<li>the <b>bigger bodies behind them</b>, which run the whole response to a major emergency and deal with the aftermath;</li>
		<li><b>volunteer organisations</b> that help out, such as the Red Cross.</li>
	</ul>
	<Callout kind="analogy">
		<p>
			A football club. The players on the pitch are the blue-light services: first into the action. The club around them, the manager, physios,
			kit and travel, is the response agency. The match-day volunteers running first aid and the turnstiles are the voluntary services. Any of
			them might ask you to carry a message.
		</p>
	</Callout>
	<Callout kind="ireland">
		<ul>
			<li>
				<b>Principal emergency services</b> (<Abbr t="PES" />): An Garda Síochána (Ireland’s police), the Ambulance Service and the Fire Service.
				A fourth, the <b>Irish Coast Guard</b>, starts, controls and co-ordinates the response to maritime emergencies in Irish waters, harbours and
				along the coast. The principal emergency services are normally the first to respond to a major emergency.
			</li>
			<li>
				<b>Principal response agencies</b> (<Abbr t="PRA" />): An Garda Síochána, the Health Service Executive (<Abbr t="HSE" />) and the Local
				Authorities. Each of the three everyday blue-light services sits inside a <Abbr t="PRA" /> (the Garda is one itself): the Fire Service, for
				example, is a Local Authority service. A major emergency needs the staff and resources of the whole organisation.
			</li>
			<li>
				<b>Voluntary emergency services</b> (<Abbr t="VES" />): Civil Defence, the Irish Red Cross and others. They may ask for your help too, so
				treat them as served agencies.
			</li>
		</ul>
	</Callout>
	<Widget id="agency-map" title="Who’s who in an Irish emergency" challenge="Place all 12 organisations correctly.">
		<AgencyMap />
	</Widget>
	<Callout kind="memory">
		<p>
			<b>E</b>mergency <b>S</b>ervices arrive first (<Abbr t="PES" />). <b>R</b>esponse <b>A</b>gencies run the whole show (<Abbr t="PRA" />). <b>V</b>olunteers help both
			(<Abbr t="VES" />). The Garda is the one on both lists.
		</p>
	</Callout>
	<Drill title="The full volunteer list">
		<p>
			Besides Civil Defence and the Irish Red Cross, Ireland’s voluntary emergency services include the Order of Malta Ambulance Corps, St John
			Ambulance, Mountain Rescue teams, Cave Rescue teams, search and rescue dog associations, river rescue units, community inshore rescue units,
			the <Abbr t="RNLI" /> lifeboats, sub-aqua units and 4x4 Response. You’ll get to know them if you train with an emergency group.
		</p>
	</Drill>
	<Check qid="eg-served-agency" />
</Block>

<Block id="nets" title="Nets, and why emergencies are different" gist="An emergency net is run by a net control station. Unlike everyday radio it is urgent, portable, multi-agency, and about teamwork rather than scores." ref="§27.4.3, 27.4.5">
	<p>
		<b>Net</b> is short for communications network: a group of stations working together, usually on one frequency. In an emergency it is an
		<b>emergency net</b>. One station is the <b>net control station</b> (<Abbr t="NCS" />): it decides who transmits next, so nobody talks over
		anybody. How to run a net, or join one properly, is part of further emergency training.
	</p>
	<div class="fig">{@html netFig}</div>
	<p class="small muted center">Net control has cleared one station to transmit; the others stand by (dashed) until it’s their turn.</p>
	<Callout kind="analogy">
		<p>
			Everyday radio is a kickabout in the park: anyone joins in, anyone shouts. An emergency net is a cup final with a referee. Net control is
			the referee, and everybody obeys the whistle.
		</p>
	</Callout>
	<p>
		Everyday radio is a hobby: if a contact doesn’t happen tonight, there’s always tomorrow. Emergency work turns that round. Messages have
		deadlines, and people are waiting on them. Here is how the same hobby feels on an emergency shift:
	</p>
	<table class="vs">
		<thead><tr><th></th><th>Everyday radio</th><th>Emergency shift</th></tr></thead>
		<tbody>
			<tr>
				<th scope="row">Your station</th>
				<td data-label="Everyday">Your comfy home set-up, tuned just how you like it</td>
				<td data-label="Emergency"><b>Portable</b>: gear you can carry in, set up and get on the air anywhere, within minutes</td>
			</tr>
			<tr>
				<th scope="row">Who you call</th>
				<td data-label="Everyday">In a <i>contest</i> (an on-air competition), any station will do: each one is points</td>
				<td data-label="Emergency"><b>One particular station, fast</b>, because it needs your message. Teamwork, not competition</td>
			</tr>
			<tr>
				<th scope="row">Who’s in charge</th>
				<td data-label="Everyday">
					At a <i>public service event</i>, such as radio cover for a charity walk or a cycle race, one organiser runs everything
				</td>
				<td data-label="Emergency"><b>Several organisations</b> to work with, often within a few hours</td>
			</tr>
			<tr>
				<th scope="row">Nets</th>
				<td data-label="Everyday">One relaxed club net in an evening</td>
				<td data-label="Emergency"><b>Several nets at the same time</b>, running day and night</td>
			</tr>
		</tbody>
	</table>
	<Callout kind="analogy">
		<p>A contest is collecting stickers: as many as you can, any will do. Emergency traffic is delivering one parcel to one exact address, fast.</p>
	</Callout>
	<Widget id="everyday-or-emergency" title="Everyday or emergency?" challenge="Sort all 10 statements.">
		<EverydayOrEmergency />
	</Widget>
	<Drill title="Why run several nets at once?">
		<p>
			One frequency can only carry one conversation at a time. Separate nets, on separate frequencies, let different agencies’ traffic flow at the
			same time: health messages on one, welfare traffic on another, logistics on a third.
		</p>
	</Drill>
	<Callout kind="tip">
		<p>
			A portable station is only as good as its batteries. You can work out how long yours will last with the energy sums in
			<a href="/learn/electricity#energy">Energy over time</a>.
		</p>
	</Callout>
	<Check qid="eg-contest-vs" />
</Block>

<Block id="your-role" title="Who you are, and who you are not" gist="You are not a first responder, not in charge, and have no authority. Think like an unpaid employee whose job is to get the message through." ref="§27.4.4, 27.4.6">
	<p>Knowing who you are <b>not</b> matters as much as knowing who you are. As a volunteer emergency communicator:</p>
	<ul>
		<li>
			<b>You are not a first responder.</b> By the time a volunteer radio operator is called in, the Garda, fire crews or paramedics are nearly
			always there already. Arriving first would be a fluke.
		</li>
		<li>
			<b>You have no authority.</b> You can’t give orders, and you can’t insist on anything from the agency you’re helping, or from anyone else at
			the scene. Just two choices are yours: whether to volunteer at all, and anything about your own health and safety, such as stopping when
			you’re worn out.
		</li>
		<li>
			<b>You can’t do it all.</b> Say the rest centre runs short of minibus drivers, nurses or water-rescue crews. Filling that gap isn’t your
			job: radio is what you’re there for, and those jobs take training you probably don’t have. (If you do have the right skills and the need is
			urgent, you may help out.)
		</li>
		<li>
			<b>You are not in charge.</b> You’re there because the agency’s own communication system can’t cope on its own for now. The agency decides
			what it needs; your job is to deliver that as well as you can.
		</li>
	</ul>
	<Callout kind="analogy">
		<p>
			A stagehand at a concert: essential to the show, but you don’t grab the microphone or tell the band what to play.
		</p>
	</Callout>
	<p>
		Here’s an attitude that keeps you out of trouble: picture yourself as an <b>unpaid employee</b> of the agency you’re serving. Staff turn up
		when they’re rostered, take direction from their manager and don’t go off and do their own thing. Your task is to make the agency’s
		communication problems go away, not to add new ones.
	</p>
	<p>
		And remember: your job is the <b>message</b>, not the radio. Ask one question: what is the quickest, surest way to get this message there?
		It might be a phone, a runner, or a lift in a council van, and sometimes it will be amateur radio. If the agency wants you to work
		<b>its own radio system</b> instead of yours, that’s fine too: what you bring is your skill as an operator, and that travels with you to any
		radio.
	</p>
	<Callout kind="analogy">
		<p>
			A pizza courier’s job is a hot pizza at the right door, not riding a scooter. If the scooter won’t start and the house is two doors down,
			you walk.
		</p>
	</Callout>
	<Widget id="unpaid-employee" title="On duty" challenge="Handle all 7 situations and light up all 6 badges.">
		<UnpaidEmployee />
	</Widget>
	<Drill title="Lending a hand">
		<p>
			“You can’t do it all” doesn’t mean “never help”. If you are a trained first-aider and someone at the shelter needs first aid while the radio
			is quiet, you may help: you are qualified, and the need is urgent. What you don’t do is wander off from your post without telling anyone, or
			take on a job you aren’t trained for.
		</p>
	</Drill>
	<Callout kind="memory">
		<p>Not first, not the boss, not everything. Just the message.</p>
	</Callout>
	<Callout kind="exam">
		<p>Expect scenario questions: “A served agency asks you to … What should you do?” The usual answer is to help them get the message through, by whatever sensible means work, without taking charge or going beyond your skills and safety.</p>
	</Callout>
	<Check qid="eg-any-means" />
</Block>

<Block id="on-air" title="One stormy night" gist="Put it all together: one stormy night, from the first thing you hear to the last message." ref="§27">
	<p>
		Time to use everything in this module at once. First, a night as a brand-new licence holder with no emergency training. Then, a year later,
		as a trained volunteer.
	</p>
	<Widget id="storm-shift" title="Storm shift" challenge="Finish the night with at least 6 of 8 decisions right first time.">
		<RadioStory story={STORM_SHIFT} />
	</Widget>
	<table class="recap">
		<thead><tr><th>If…</th><th>then…</th></tr></thead>
		<tbody>
			<tr><td>You hear MAYDAY, SOS, <Abbr t="QUF" />, “emergency” or “welfare traffic”</td><td>stop transmitting, listen and write it all down</td></tr>
			<tr><td>You can’t help on the air, and aren’t sure what else to do</td><td>phone 999 or 112 (Ireland) and pass on your notes</td></tr>
			<tr><td>You’re thinking of leaving the frequency</td><td>only once you’re sure you can’t help, or someone else is helping</td></tr>
			<tr><td>A frightened voice says “SOS” or just “help”</td><td>treat it as a real call for help</td></tr>
			<tr><td>Net control gives an instruction</td><td>follow it</td></tr>
			<tr><td>An emergency is in the news</td><td>keep off the emergency centres, ±20 kHz, even with <Abbr t="CW" /></td></tr>
			<tr><td>You’re not sure whether one is going on</td><td>keep off them anyway</td></tr>
			<tr><td>You own a repeater or gateway</td><td>offer it to an approved emergency group</td></tr>
			<tr><td>An agency asks you to use a courier or its own radio</td><td>do it: the message matters, not how it travels</td></tr>
			<tr><td>You want to help in future</td><td>join an approved group (in Ireland, <Abbr t="AREN" />) and train</td></tr>
		</tbody>
	</table>
	<Callout kind="exam">
		<p>
			Section B3 has three questions in the exam. Be ready for any of these: the two distress signals (SOS by radiotelegraphy, MAYDAY by
			radiotelephony), what to do when you hear distress traffic, the emergency centres of activity, and your role as a volunteer.
		</p>
	</Callout>
	<Check qid="eg-scn-welfare" />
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
	.fig :global(svg.fig-narrow) {
		display: none;
	}
	@media (max-width: 640px) {
		.fig :global(svg.fig-wide) {
			display: none;
		}
		.fig :global(svg.fig-narrow) {
			display: block;
		}
	}
	.example {
		padding: 0.75rem 0.9rem;
		margin: 0.75rem 0;
	}
	.example p {
		margin: 0 0 0.3rem;
	}
	.measures li + li {
		margin-top: 0.35em;
	}
	.recap {
		font-size: 0.92rem;
	}
	.vs {
		font-size: 0.9rem;
	}
	.vs th[scope='row'] {
		text-align: left;
		white-space: nowrap;
		vertical-align: top;
	}
	.vs td {
		vertical-align: top;
	}
	@media (max-width: 640px) {
		/* on a phone each row becomes a small card: the topic, then the two sides */
		.vs thead {
			display: none;
		}
		.vs,
		.vs tbody,
		.vs tr,
		.vs th,
		.vs td {
			display: block;
		}
		.vs tr {
			padding: 0.4rem 0;
			border-bottom: 1px solid var(--line);
		}
		.vs th[scope='row'],
		.vs td {
			padding: 0.15rem 0;
			border: 0;
		}
		.vs td::before {
			content: attr(data-label) ': ';
			font-weight: 700;
			color: var(--ink-2);
		}
	}
	.recap td:first-child {
		font-weight: 600;
		width: 45%;
	}
</style>
