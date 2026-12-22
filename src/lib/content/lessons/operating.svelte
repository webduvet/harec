<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import ReplyCoach from '#lib/widgets/operating/ReplyCoach.svelte';
	import FixTheOver from '#lib/widgets/operating/FixTheOver.svelte';
	import HiddenStation from '#lib/widgets/operating/HiddenStation.svelte';
	import CallBuilder from '#lib/widgets/operating/CallBuilder.svelte';
	import SignalReport from '#lib/widgets/operating/SignalReport.svelte';
	import PileUp from '#lib/widgets/operating/PileUp.svelte';
	import InterferenceDesk from '#lib/widgets/operating/InterferenceDesk.svelte';
	import { HAM_WORDS, R_SCALE, S_SCALE, T_SCALE, AREA_PREFIXES } from '#lib/content/data/operating';

	const OVERS = [
		{ me: true, text: 'call · over' },
		{ me: false, text: 'reply · over' },
		{ me: true, text: 'chat · over' },
		{ me: false, text: 'chat · over' },
		{ me: true, text: '73 · the end' }
	];
	const EXAMPLES: { what: string; rep: string; mode: string; means: string }[] = [
		{ what: 'An ordinary good signal', rep: '57', mode: 'phone', means: 'perfectly readable, moderately strong' },
		{ what: 'A big signal', rep: '59 + 20', mode: 'phone', means: 'perfectly readable, 20 dB over S9' },
		{ what: 'Weak but crystal clear', rep: '53', mode: 'phone', means: 'every word copied, though the meter barely moves' },
		{ what: 'Loud, but buried in noise', rep: '39', mode: 'phone', means: 'hard work to copy, even at S9' },
		{ what: 'A typical Morse report', rep: '579', mode: 'CW', means: 'perfectly readable, moderately strong, perfect tone' },
		{ what: 'A weak Morse signal', rep: '339', mode: 'CW', means: 'readable with considerable difficulty, weak, perfect tone' },
		{ what: 'Something is wrong', rep: '598', mode: 'CW', means: 'perfectly readable, very strong, but the tone isn’t clean: check your transmitter' }
	];
</script>

<Block id="spirit" title="One band, many neighbours" gist="The airwaves are a shared space with no reserved seats. Friendliness, tolerance, politeness and a helpful attitude keep it pleasant for everyone." ref="§28–28.3">
	<p>
		Radio amateurs all over the world share the same handful of bands. You are never really alone on a frequency, even when it sounds
		empty: people you can’t hear may be using it, and dozens more may be quietly listening. That makes good manners on the air more than a nice
		extra. They are what keeps the bands usable.
	</p>
	<Callout kind="analogy" title="A public park, not your back garden">
		<p>
			The bands are like a public park. Nobody owns a bench: whoever is sitting on it is using it, and when they leave, it’s free for the next
			person. Newcomers are welcome, and everyone tidies up after themselves.
		</p>
	</Callout>

	<h3>Four principles</h3>
	<p>The amateur code of conduct boils down to four attitudes. You’ll see each of them again and again in this module.</p>
	<ul>
		<li>
			<b>Friendly spirit</b> (also called social feeling). The person at the other end is a fellow amateur, a friend you haven’t met yet who happens to live far away. Treat
			them like a guest in your home.
		</li>
		<li>
			<b>Tolerance.</b> Others will disagree with your favourite mode, your antenna or your opinions. That’s fine. There’s room on the bands for
			all of it.
		</li>
		<li>
			<b>Politeness.</b> No rude, angry or abusive words. Speaking on the air is like speaking on a stage in a dark hall: you can’t see the
			audience, but it is there.
		</li>
		<li>
			<b>Comprehension.</b> Someone gets something wrong? If you want to help, be constructive: explain kindly, perhaps after the contact, and
			never show them up in front of everyone listening.
		</li>
	</ul>

	<h3>Where clashes come from</h3>
	<p>
		Most clashes on the bands are nobody’s fault. Radio conditions change from hour to hour, so two stations that couldn’t hear each other a
		minute ago suddenly can. Each thinks the other just barged in. (You’ll meet the reasons in the Propagation module.) Assume an honest
		mix-up, not bad intentions.
	</p>
	<Callout kind="analogy" title="The party that went quiet">
		<p>
			At a noisy party you chat happily in your corner. Then the music stops, and you realise another group has been talking right next to you
			all along. Nobody moved in on anybody: the noise just changed. On the air, changing conditions do the same thing.
		</p>
	</Callout>
	<p>
		The other big cause of trouble is simply not knowing the usual way of doing things. Avoiding a conflict is far easier than sorting one out
		afterwards, and the rest of this module is exactly that: the procedures every amateur is expected to know.
	</p>

	<Widget id="reply-coach" title="What would you say?" challenge="Pick the best reply in all 6 situations.">
		<ReplyCoach />
	</Widget>

	<Callout kind="ireland" title="The rulebook for manners">
		<p>
			The Irish syllabus for the code of conduct and for operating points to the <Abbr t="IARU" />’s guide <i
				>Ethics and Operating Procedures for the Radio Amateur</i
			>, 3rd edition, which you can download from the <Abbr t="IRTS" /> website. A modernised edition is on the way; until it appears, the exam
			follows the 3rd.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>
			The code of conduct (chapter 28) brings about 3 questions and operating (chapter 29) about 5. Many are “what should you do?” scenarios.
			The polite, constructive option is usually the right one.
		</p>
	</Callout>
	<Drill title="Where these rules come from" level="deeper">
		<p>
			Nobody passed a law about manners on the air. The <Abbr t="IARU" /> guide is more like a family recipe book: operators tried things out for
			generations, kept what worked and wrote it down for the next lot. Its procedures line up with the <Abbr t="ITU" />’s own advice for
			radio operators, so the habits you learn here work all over the world. Amateurs agreed on it, and amateurs keep it alive.
		</p>
	</Drill>
	<Check qid="op-clash-reply" />
</Block>

<Block id="ham-talk" title="Speaking ham" gist="Hams have their own words: work, QSO, ragchew, 73. Use the ITU phonetics, skip CB slang, and always give your full call sign." ref="§28.5–28.7">
	<p>
		Every hobby has its slang. Skaters land an “ollie”; gamers “rage-quit”. Radio amateurs (<b>hams</b>) have their own words too, and you pick
		them up by listening. Not everything you hear is a good example, though, so copy the operators who sound calm and clear.
	</p>
	<table class="phrase">
		<thead><tr><th>Ham word</th><th>Means</th></tr></thead>
		<tbody>
			{#each HAM_WORDS as h (h.term)}
				<tr><td class="mono term">{#if h.term === '73'}<Abbr t="73" />{:else}<AbbrText text={h.term} />{/if}</td><td>{h.meaning}</td></tr>
			{/each}
		</tbody>
	</table>
	<p class="small muted">
		“I worked Japan last night” means “I made a contact with a station in Japan”. <Abbr t="QSO" /> you know from the
		<a href="/learn/qcodes#station-codes">Q-codes module</a>; <Abbr t="OM" /> and <Abbr t="YL" /> are leftovers from Morse shorthand and are used
		at any age.
	</p>

	<h3>Names, and the trouble with “73s”</h3>
	<p>
		On the air you are your first name (or nickname) plus your call sign: “Conor, EI4QXZ”. Surnames almost never come up, and the same goes for
		emails and <Abbr t="QSL" /> cards between hams.
	</p>
	<p>
		<Abbr t="73" /> already means “best regards”. So “73s” is like saying “best regardses”, and “best 73” says “best” twice. Just say 73.
	</p>
	<Callout kind="memory">
		<p>73 is already plural. Never 73s.</p>
	</Callout>

	<h3>Words to leave out</h3>
	<ul>
		<li>
			<b><Abbr t="CB" /> slang.</b> “Ten-four”, “what’s your twenty” and other <Abbr t="CB" /> codes aren’t amateur radio. Many hams won’t understand them,
			and some mean something different here.
		</li>
		<li>
			<b>Too many Q-codes on phone.</b> Learn them (you did, in the <a href="/learn/qcodes">Q-codes module</a>), but on voice use plain words
			with a few common ones like <Abbr t="QTH" /> or QSL. A sentence made only of Q-codes is a puzzle, not a conversation.
		</li>
		<li>
			<b>Home-made spelling.</b> Spell with the <Abbr t="ITU" /> alphabet from the
			<a href="/learn/phonetics-callsigns#alphabet">phonetics module</a>, and only that. No invented words, and no switching between two
			spelling systems in one sentence: “Echo India Four, Quebec X-ray Zulu” is right, while mixing in a word from an old or home-made list
			halfway through is like changing language in the middle of a word.
		</li>
	</ul>

	<h3>Any language you like</h3>
	<p>
		English is the most common language on the bands, but you may chat in any language the other person speaks: Irish, Polish, Portuguese…
		Two operators who share a language other than English sometimes use their own national spelling words with each other. And with <Abbr t="CW" /> (Morse) plus Q-codes,
		two people with no language in common can still make a complete contact.
	</p>

	<h3>Your call sign is your name on the air</h3>
	<p>
		Imagine writing just “Seán” on your exam paper when fifty Seáns sit the exam. Your call sign only works if it’s complete. Use the full call,
		exactly as it was issued: <span class="mono">EI4QXZ</span>, never just <span class="mono">4QXZ</span> or “QXZ”. And don’t open with “Hi Dave,
		it’s Conor” and leave the call out.
	</p>
	<p>
		From the <a href="/learn/phonetics-callsigns#on-the-move">phonetics and call-signs module</a> you know the two Irish suffixes: <b>/M</b> in a
		land vehicle and <b>/MM</b> on a boat or ship. Nothing else may be added. You can still <i>say</i> that you’re portable or running low
		power, in plain words. Abroad you follow the host country’s rules and prefix (see <a href="/learn/regulations#visiting">visiting</a>).
	</p>
	<Callout kind="ireland" title="Only /M and /MM">
		<p>
			Only /M and /MM, no /P or /<Abbr t="QRP" /> (see <a href="/learn/phonetics-callsigns#on-the-move">Call signs on the move</a>).
		</p>
	</Callout>
	<Drill title="Morse leftovers on phone" level="deeper">
		<p>
			73, OM and YL started life as Morse shorthand, where every letter saved is time saved. There are dozens more such abbreviations, but on
			phone most people won’t understand them. Stick to the well-known ones.
		</p>
	</Drill>
	<Drill title="Contest spelling chaos" level="rabbit">
		<p>
			In big international contests you’ll hear operators mixing national spelling words with the <Abbr t="ITU" /> ones. Learn to recognise them, but don’t
			copy them: the <Abbr t="ITU" /> words are the ones everybody understands.
		</p>
	</Drill>
	<Check qid="op-73" />
	<Check qid="op-which-suffix" />
</Block>

<Block id="topics" title="What to talk about (and what not)" gist="Chat about radio and your own life, but never advertise, broadcast, or bring up religion, politics, insults or rude jokes." ref="§29.2">
	<p>
		A <Abbr t="QSO" /> is like a phone call on speaker in a crowded café. Your partner hears you, and so does everyone who happens to tune past. So what is
		fair game?
	</p>
	<h3>What the rules allow</h3>
	<p>
		The <Abbr t="ITU" /> Radio Regulations (Article 25, which you met in <a href="/learn/regulations#permitted">regulations</a>) say that amateurs in
		different countries may talk about <b>amateur radio itself</b> and make <b>remarks of a personal character</b>: your weekend, the weather,
		your new antenna, your dog. Inside one country the <Abbr t="ITU" /> sets no topic limits, but national rules can. Two hard limits apply everywhere:
	</p>
	<ul>
		<li>
			<b>No business.</b> Amateur radio is never for money (<a href="/learn/regulations#amateur-service">non-pecuniary</a>). Saying what you
			do for a living is fine; advertising your shop or services is not.
		</li>
		<li>
			<b>No broadcasting.</b> Music, news or a “show for anyone out there” needs a broadcasting licence. Amateur transmissions are meant for a
			particular station or group, identified by call sign. The only exceptions are test signals, <Abbr t="CQ" /> calls (a call to any station), and some emergency calls.
		</li>
	</ul>

	<h3>The five to avoid</h3>
	<ol>
		<li><b>Religion.</b></li>
		<li><b>Politics.</b></li>
		<li><b>Business</b>: your job is fine to mention, but no advertising.</li>
		<li><b>Remarks that put down any group of people</b>: nationality, religion, gender, anything.</li>
		<li><b>Rude, toilet-type jokes.</b></li>
	</ol>
	<p>
		These topics start arguments, or hurt people who can’t answer back. The bands belong to everyone, so keep it a place where everyone feels
		welcome.
	</p>
	<Callout kind="analogy" title="The playback test">
		<p>
			Anyone can record what you say on the air, and your call sign is stamped on every word. Before you tell that joke, imagine it played
			back over the loudspeakers at school or at work, with your call sign read out at the end. If that makes you cringe, it doesn’t belong on the air.
		</p>
	</Callout>

	<Widget id="fix-the-over" title="Fix the over" challenge="Clear both rounds with at most 2 wrong picks each.">
		<FixTheOver />
	</Widget>

	<Callout kind="ireland">
		<p>
			Irish rules make amateur radio non-pecuniary: no business on the air. Around Ireland and the UK you’ll hear people chatting about
			hobbies, holidays and plans. Those count as personal remarks, and they are fine.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>Know the five subjects to avoid. “Talking about your job” is fine; “advertising your business” is not.</p>
	</Callout>
	<Drill title="Stricter than what you hear" level="deeper">
		<p>
			The 3rd edition of the <Abbr t="IARU" /> guide says to talk about nothing unrelated to amateur radio. That is stricter than the <Abbr t="ITU" />’s “remarks of a
			personal character”, and the wording is being revised. Some countries also limit topics more tightly than you are used to: they apply
			the <Abbr t="ITU" />’s limit (radio matters plus personal remarks) to every contact, even inside the country. So when you operate abroad, check the
			host country’s rules.
		</p>
	</Drill>
	<Check qid="op-topic-pick" />
</Block>

<Block id="qso" title="Taking turns: how a QSO works" gist="A QSO is a conversation in turns called overs. Say their call first, then yours. Identify often, keep overs short, and pause before you reply." ref="§29.1">
	<p>
		A QSO can start in three ways: you call <Abbr t="CQ" />, you answer someone else’s <Abbr t="CQ" />, or you call a station just as it finishes another contact.
	</p>
	<h3>One at a time</h3>
	<p>
		Most amateur contacts are <b>simplex</b>: both stations use the same frequency, so only one can talk at a time. Each turn is called an
		<b>over</b>, and you hand the turn back by saying so. On phone you end with “over”, as you saw in
		<a href="/learn/emergency#hear-distress">If you hear a call for help</a>. In Morse you end with <Abbr t="K" /> (anyone may reply)
		or <Abbr t="KN" /> (only the station I’m working), as in the <a href="/learn/qcodes#abbreviations">abbreviations</a> you already know.
	</p>
	<div class="fig">
		<div
			class="overs"
			role="img"
			aria-label="Timeline of a contact between EI4QXZ and K2WQV: they take turns, only one transmits at a time, and there is a short pause at every hand-over."
		>
			<span class="who me mono">EI4QXZ <span class="tiny">(you)</span></span>
			<span class="who them mono">K2WQV</span>
			{#each OVERS as o, i (i)}
				<span class={['bar', o.me ? 'me' : 'them']} style="grid-column: {i + 2}; grid-row: {o.me ? 1 : 2}">{o.text}</span>
			{/each}
			<span class="axis tiny">time → · one transmitter at a time · a short pause at every hand-over</span>
		</div>
	</div>

	<h3>Their call first, then yours</h3>
	<p>
		Shouting across a playground, you’d say “Aoife! It’s Conor!”: <i>their</i> name first, to get their attention, then yours. Radio works the
		same way:
	</p>
	<ul>
		<li>Phone: <span class="mono">K2WQV from EI4QXZ</span>, or simply <span class="mono">K2WQV EI4QXZ</span></li>
		<li>Morse: <span class="mono">K2WQV <Abbr t="DE" /> EI4QXZ</span> (<Abbr t="DE" /> means “from”)</li>
	</ul>

	<h3>How often to identify</h3>
	<p>
		The <Abbr t="ITU" /> asks for your call sign at short intervals (<a href="/learn/regulations#identification">regulations</a>), and some countries pin
		that down to at least every 5 minutes. A good habit everywhere: give your call at the start and end of every transmission, and often in
		between.
	</p>
	<p>
		A quick back-and-forth of short overs counts as <b>one</b> transmission, so you don’t need your call in every single over. In a fast
		contest, the best practice is to give your call once in every QSO.
	</p>
	<Callout kind="ireland" title="No fixed interval at home">
		<p>
			Irish rules set no fixed interval for a home station. Mobile stations (/M and /MM) send their call sign and their location at the start and
			end of every contact, and at least every 30 minutes (see <a href="/learn/phonetics-callsigns#identify">Say who you are, often</a>).
		</p>
	</Callout>

	<h3>Pause, and keep it short</h3>
	<p>
		When the other station says “over”, wait a second before you press the button. It’s like holding a door open in case someone is right
		behind you: another station may want to join in, or may urgently need the frequency. And keep your overs short. Your partner can react to
		what you just said instead of trying to remember ten things, and others get a chance to break in.
	</p>

	<h3>Saying goodbye</h3>
	<p>
		To finish, thank them and say <Abbr t="73" />. In Morse, <Abbr t="SK" /> (written <span class="mono">&lt;SK&gt;</span>, two letters run together) marks
		the end of the contact. If you’re switching off and don’t want new callers, add <Abbr t="CL" /> (closing down) or <Abbr t="QRT" />:
		<span class="mono"><Abbr t="TNX / TU" text="TU" /> 73 &lt;SK&gt; CL</span> (TU is “thank you”).
	</p>
	<Callout kind="tip">
		<p>Join a club and listen to experienced operators while you study. It’s the fastest way to learn how a QSO flows.</p>
	</Callout>
	<Callout kind="exam">
		<p>“Their call first, then yours” comes up in many forms. So does what K, <Abbr t="KN" /> and &lt;SK&gt; mean at the end of a Morse over.</p>
	</Callout>
	<Drill title="Why every 5 minutes in some countries?" level="deeper">
		<p>
			Monitoring stations need to work out who is transmitting, quickly. A string of short overs still counts as one transmission, so a
			5-minute rule doesn’t mean giving your call every 30 seconds in a lively chat.
		</p>
	</Drill>
	<Drill title="Simplex, and its cousins" level="rabbit">
		<p>
			Simplex means one transmitter at a time, on one frequency. Repeaters and satellites listen on one frequency and transmit on another, so
			they work differently, but taking turns still applies.
		</p>
	</Drill>
	<Check qid="op-call-order" />
</Block>

<Block id="clear-frequency" title="Is this frequency in use?" gist="Before your first call: check the band plan, listen, ask whether the frequency is in use, ask again, and only then call." ref="§29.3.1">
	<p class="big"><b>Always listen before you transmit.</b></p>
	<p>
		If you make the first call, a <Abbr t="CQ" /> or a call to a friend, picking a frequency that disturbs nobody is <i>your</i> job. Here is the routine:
	</p>
	<ol class="steps">
		<li>
			<b>Check the band plan</b> for the right part of the band for your mode (<a href="/learn/bandplans#band-plans">band plans</a>).
		</li>
		<li>
			<b>Listen carefully.</b> Don’t park right next to another signal. If you hear faint mumbling that sounds like speech, move further away.
		</li>
		<li>
			<b>Ask.</b> On phone: “Is this frequency in use? This is EI4QXZ.” In Morse: <span class="mono"><Abbr t="QRL" />? <Abbr t="DE" /> EI4QXZ</span>.
		</li>
		<li><b>Ask once more</b> if nobody answers, then listen and wait a little.</li>
		<li><b>Still nothing? Now call.</b></li>
	</ol>
	<Callout kind="warn" title="“Is this frequency clear?”">
		<p>
			It sounds natural, but it asks the wrong question. The frequency may well be clear <i>for you</i> and busy for someone else. Ask whether
			it is <b>in use</b>.
		</p>
	</Callout>

	<h3>The station you can’t hear</h3>
	<p>
		Why ask, when you have just listened and heard nothing? Because a contact has two ends, and you may hear only one of them, or neither. A
		hill may hide one station from you, or a far-away station may simply be out of your range. On 2 m, signals travel much like light (<a
			href="/learn/radio-waves#em-radiation">radio is light you can’t see</a
		>), so a hill throws a radio “shadow”. You hear silence, but the station on the hilltop hears you perfectly, and you are about to drown out
		its contact.
	</p>
	<Callout kind="analogy" title="The coat on the seat">
		<p>
			In a dark cinema a seat looks free from where you stand. You can’t see the coat on it from your side. Asking “is this seat taken?” is
			how you find out.
		</p>
	</Callout>

	<h3>When someone asks you</h3>
	<p>
		Mid-contact, you hear “Is this frequency in use?”, or in Morse <span class="mono">QRL?</span> (sometimes just a lone <span class="mono"
			>?</span
		>). Answer briefly: “Yes, the frequency is in use.” In Morse, any of <span class="mono">QRL</span>, <span class="mono">R</span>,
		<span class="mono">Y</span>, <span class="mono">YES</span> or <span class="mono">C</span> says yes. Remember: with the question mark QRL is
		the question; without it, it means “this frequency is busy” (<a href="/learn/qcodes#ask-or-tell">asking or telling</a>).
	</p>

	<Widget id="hidden-station" title="The station you can’t hear" challenge="Complete all four missions.">
		<HiddenStation />
	</Widget>

	<p>
		On <Abbr t="SSB" />, remember that your voice sits beside the dial frequency (below it on <Abbr t="LSB" />, above it on <Abbr t="USB" />). The
		whole signal has to stay inside the band and the right segment (<a href="/learn/bandplans#sidebands">sidebands near band edges</a>).
	</p>
	<h3>Tuning up</h3>
	<p>
		Before you call, your transmitter or its antenna tuner may need adjusting (you met both in <a href="/learn/transmitters#station">the transmitters module</a>). Do it
		into a <b>dummy load</b>, the resistor that soaks up your power as heat instead of sending it out, whenever you can. If you must tune on the
		air, treat it like a call: find a frequency that is not in use, then use low power, keep it to a few seconds and give your call sign. Never
		tune on top of someone’s contact, and never on a <Abbr t="DX" /> station’s frequency (a rare, far-away station that everyone is trying to reach).
	</p>
	<Callout kind="exam">
		<p>Know the order of the steps, and why you ask even after listening: there may be a station you can’t hear.</p>
	</Callout>
	<Drill title="Digital modes too" level="deeper">
		<p>
			On <Abbr t="FT8" /> the software’s waterfall (the <Abbr t="SDR" /> picture of a band you met <a href="/learn/dsp-sdr#sdr">earlier</a>)
			shows every signal in the channel. Pick a clear gap for your signal. <Abbr t="FT8" /> can decode several stations on top of each other, but that’s no excuse to pile on.
		</p>
	</Drill>
	<Drill title="QRL? with or without your call?" level="rabbit">
		<p>
			You will hear operators send a bare <span class="mono">QRL?</span>, or even a lone <span class="mono">?</span>, with no call sign: the
			shorter the question, the less it disturbs a contact they can’t hear. But every transmission should be identified, so the call sign
			follows later:
		</p>
		<ul>
			<li><b>Nobody answers, and you go on to call:</b> your <Abbr t="CQ" /> carries your call sign.</li>
			<li>
				<b>Nobody answers, but you change your mind:</b> send <span class="mono">DE EI4QXZ</span> anyway before you leave.
			</li>
			<li>
				<b>Someone replies that it is busy:</b> you may still sign with a quick <span class="mono"><Abbr t="SRI" /> DE EI4QXZ</span> (“sorry,
				from EI4QXZ”), at the price of a moment’s extra interference.
			</li>
		</ul>
	</Drill>
	<Check qid="op-why-ask" />
</Block>

<Block id="calling" title="Calling CQ, and answering" gist="CQ three times, then DE or from, then your call three times, then K or standing by. Narrow it with DX or a country prefix; use KN for a sked." ref="§29.3.2–29.4">
	<h3>The <Abbr t="CQ" />: anyone may answer</h3>
	<p>
		<Abbr t="CQ" /> means “calling any station”. It’s like knocking on every door in the street. The recommended format:
	</p>
	<ul class="calls">
		<li><span class="tag">Phone</span> <span class="mono">CQ CQ CQ from EI4QXZ EI4QXZ EI4QXZ, standing by</span></li>
		<li><span class="tag">Morse</span> <span class="mono">CQ CQ CQ <Abbr t="DE" /> EI4QXZ EI4QXZ EI4QXZ <Abbr t="K" /></span></li>
	</ul>
	<p>K at the end of a <Abbr t="CQ" /> means “over to you, whoever you are”. “Standing by” does the same job on phone.</p>

	<h3>Only one country, or only far away</h3>
	<p>
		Want only one country? Put its <b>representative prefix</b> after <Abbr t="CQ" />: one prefix that stands for the whole country, even if the country
		uses several. On phone you can just say the country’s name.
	</p>
	<ul class="calls">
		<li><span class="tag">Morse</span> <span class="mono">CQ JA CQ JA CQ JA DE EI4QXZ EI4QXZ EI4QXZ K</span> (Japan only)</li>
		<li><span class="tag">Phone</span> <span class="mono">CQ Japan CQ Japan CQ Japan from EI4QXZ EI4QXZ EI4QXZ, standing by</span></li>
	</ul>
	<p class="small muted cap">Some far-away country prefixes you’ll meet:</p>
	<ul class="prefixes">
		{#each AREA_PREFIXES as a (a.prefix)}<li><b class="mono">{a.prefix}</b><span class="tiny">{a.country}</span></li>{/each}
	</ul>
	<p>
		<b><Abbr t="CQ" /> <Abbr t="DX" /></b> asks for distant stations only. On <Abbr t="HF" /> that means another continent; on <Abbr t="VHF" /> and
		<Abbr t="UHF" />, more than 300 km away. You can add “outside Europe” to make it clear: <span class="mono"
			>CQ DX CQ DX CQ DX outside Europe from EI4QXZ EI4QXZ EI4QXZ, standing by</span
		>. Call <Abbr t="CQ" /> <Abbr t="DX" /> in the parts of the band plan meant for long-distance contacts. If a nearby station answers anyway, be kind: make a quick
		contact (you might be a new country for them), then call <Abbr t="DX" /> again. And the other way round: <b>only answer a <Abbr t="CQ" /> <Abbr t="DX" /> if you really are <Abbr t="DX" /></b>
		for the caller.
	</p>

	<h3>Calling one station: the sked</h3>
	<p>
		A <Abbr t="SKED" /> is an arranged meeting on the air. That’s ringing one friend’s doorbell, not knocking on every door, so never call <Abbr t="CQ" /> for
		a sked. Call the station by name:
	</p>
	<ul class="calls">
		<li>
			<span class="tag">Phone</span>
			<span class="mono">OM3TKX OM3TKX OM3TKX from EI4QXZ EI4QXZ EI4QXZ, calling on sked and listening for you</span>
		</li>
		<li><span class="tag">Morse</span> <span class="mono">OM3TKX OM3TKX OM3TKX DE EI4QXZ EI4QXZ EI4QXZ KN</span></li>
	</ul>
	<p><Abbr t="KN" /> means “only the station I called, please”. K would invite anyone to join in.</p>

	<h3>Answering a <Abbr t="CQ" /></h3>
	<p>You hear DL7XQ calling <Abbr t="CQ" />. Their call is optional in your answer; yours is not. Any of these is fine:</p>
	<ul class="calls">
		<li>
			<span class="tag">Phone</span>
			{#each ['DL7XQ from EI4QXZ, over', 'This is EI4QXZ, over', 'EI4QXZ, over', 'EI4QXZ'] as f (f)}<span class="form mono">{f}</span>{/each}
		</li>
		<li>
			<span class="tag">Morse</span>
			{#each ['DL7XQ DE EI4QXZ KN', 'DE EI4QXZ KN', 'EI4QXZ KN', 'EI4QXZ'] as f (f)}<span class="form mono">{f}</span>{/each}
		</li>
	</ul>
	<p>
		One call is enough. Don’t repeat it ten times: the <Abbr t="CQ" /> station will read back the call it heard, or send <Abbr t="QRZ" />? (“who is calling
		me?”). You know you’ve got through when you hear <i>your</i> call, usually with thanks and a signal report.
	</p>

	<Widget id="call-builder" title="Build the call" challenge="Put all 8 calls on the air.">
		<CallBuilder />
	</Widget>

	<Callout kind="ireland">
		<p>EI is Ireland’s representative prefix, even though stations on the Irish offshore islands use EJ.</p>
	</Callout>
	<Callout kind="exam">
		<p>A <Abbr t="CQ" /> ends with K (or “standing by”). <Abbr t="KN" /> means only the called station may answer. A sked call is never a <Abbr t="CQ" />.</p>
	</Callout>
	<Drill title="What about AR and PSE?" level="deeper">
		<p>
			You’ll often hear <span class="mono">… &lt;AR&gt; K</span>. <Abbr t="AR" /> means “end of message”, and that’s fine as long as K follows:
			<Abbr t="AR" /> on its own doesn’t invite anyone to reply. <Abbr t="PSE" /> K (“please, over”) is polite, but not part of the recommended format.
		</p>
	</Drill>
	<Drill title="K or KN?" level="deeper">
		<p>
			Many operators send K even where <Abbr t="KN" /> would fit, because a third station joining a contact half-way is rare anyway. <Abbr t="KN" /> can be sent as two
			letters or run together as one prosign. You may also hear <Abbr t="BK" /> (break), used to hand over quickly.
		</p>
	</Drill>
	<Drill title="Why this exact format?" level="rabbit">
		<p>
			In 2014 <Abbr t="IARU" /> Region 1 tidied up the Morse <Abbr t="CQ" /> format so it matches the <Abbr t="ITU" />’s recommendation. Older books and older operators use other
			versions, so don’t be surprised by them.
		</p>
	</Drill>
	<Check qid="op-cq-format" />
	<Check qid="op-sked-call" />
</Block>

<Block id="rst" title="Signal reports: RST" gist="R is readability 1–5, S is strength from your S-meter, T is tone 1–9 for Morse and digital only. Phone reports have two digits, CW three." ref="§29.5">
	<p>
		“How am I getting out?” comes up in almost every <Abbr t="QSO" />. The answer is an <Abbr t="RST" /> report: two or three digits, one for each of
		<b>R</b>eadability, <b>S</b>trength and <b>T</b>one.
	</p>
	<div class="rst-card" role="img" aria-label="An example report, RST 579: readability 5, strength 7, tone 9">
		<div><span class="digit">5</span><b>R</b><span class="tiny">readability <span class="nw">1–5</span></span></div>
		<div><span class="digit">7</span><b>S</b><span class="tiny">strength <span class="nw">1–9</span></span></div>
		<div class="t"><span class="digit">9</span><b>T</b><span class="tiny">tone <span class="nw">1–9</span> · Morse and digital only</span></div>
	</div>

	<h3>R: readability (learn this one)</h3>
	<table class="scale">
		<tbody>
			{#each [1, 2, 3, 4, 5] as n (n)}
				<tr><td class="mono">R{n}</td><td>{R_SCALE[n]}</td></tr>
			{/each}
		</tbody>
	</table>
	<p>Readability is only about how easily you can copy the words: not how loud they are.</p>

	<h3>S: strength (read your meter)</h3>
	<p>
		Read it straight off your receiver’s S-meter (from <a href="/learn/decibels#in-the-wild">decibels on the air</a>: S1 to S9, 6 <Abbr t="dB" /> per
		step, then “dB over S9”). If the needle goes past 9, add the extra: “59 plus 20”, also said “20 over 59”. No S-meter? Make an honest estimate.
	</p>
	<Callout kind="analogy" title="Loud is not the same as clear">
		<p>
			Someone shouting across a noisy canteen is loud but hard to understand. A friend whispering in a silent library is quiet but perfectly
			clear. R and S are independent, so 39 and 53 are both perfectly normal reports.
		</p>
	</Callout>

	<h3>T: tone (Morse and digital only)</h3>
	<p>
		T describes how clean the transmitted note sounds. Modern equipment gives T9, a pure tone. Anything below 9 means “your signal has a
		problem, check your transmitter”. Phone has no tone digit, so a phone report has just two digits: 59, never 599.
	</p>

	<table class="examples-t">
		<thead><tr><th>Situation</th><th>Report</th><th>Means</th></tr></thead>
		<tbody>
			{#each EXAMPLES as e (e.rep)}
				<tr><td>{e.what} <span class="tiny muted">({e.mode})</span></td><td class="mono rep">{e.rep}</td><td>{e.means}</td></tr>
			{/each}
		</tbody>
	</table>
	<p>
		Some digital modes, such as <Abbr t="FT8" />, don’t use <Abbr t="RST" /> at all. The software measures the signal’s strength compared with the noise and sends that,
		in dB: a <Abbr t="SNR" /> report. Negative numbers such as −12 mean the signal is below the noise
		(<a href="/learn/decibels#ratios">How many times bigger?</a>), which <Abbr t="FT8" /> can still decode
		(<a href="/learn/modulation#digital-modes"><AbbrText text="RTTY, FT8 and PSK" interactive={false} /></a>). Older keyboard modes such as <Abbr t="RTTY" /> and <Abbr t="PSK31" /> still
		get a normal <Abbr t="RST" /> report, T digit and all.
	</p>
	<p>
		Be honest. A realistic report tells the other operator how their station is really working. The exceptions, in contests and pile-ups, come in
		the next block.
	</p>

	<Widget id="signal-report" title="Give a signal report" challenge="Send the right report in all 6 missions.">
		<SignalReport />
	</Widget>

	<Callout kind="memory">
		<p><b>R</b>ead · <b>S</b>trength · <b>T</b>one. Phone stops at S.</p>
	</Callout>
	<Callout kind="exam">
		<p>
			Learn the R scale by heart. For S and T, understand the idea (the meter reading plus dB over S9; T9 is fine, anything less is a problem).
			You don’t need to memorise the S and T wording.
		</p>
	</Callout>
	<Drill title="The S and T scales (for reference only)" level="deeper">
		<div class="two">
			<table class="scale">
				<tbody>
					{#each [1, 2, 3, 4, 5, 6, 7, 8, 9] as n (n)}<tr><td class="mono">S{n}</td><td>{S_SCALE[n]}</td></tr>{/each}
				</tbody>
			</table>
			<table class="scale">
				<tbody>
					{#each [1, 2, 3, 4, 5, 6, 7, 8, 9] as n (n)}<tr><td class="mono">T{n}</td><td>{T_SCALE[n]}</td></tr>{/each}
				</tbody>
			</table>
		</div>
	</Drill>
	<Drill title="How big is an S-unit?" level="rabbit">
		<p>
			The <Abbr t="IARU" /> standard says S9 is 50 µV at the receiver’s input on <Abbr t="HF" />, and 5 µV on <Abbr t="VHF" /> and <Abbr t="UHF" />, with each S-unit 6 dB. Many real meters
			aren’t calibrated to it, so never argue over one S-unit. (More in the Receivers module.)
		</p>
	</Drill>
	<Drill title="Key clicks and splatter" level="rabbit">
		<p>
			The faults you’re most likely to hear today, key clicks on Morse (<a href="/learn/modulation#cw">CW keying</a>) and splatter from an
			overdriven transmitter (<a href="/learn/transmitters#linear">linear amplifiers</a>), have no standard code. Just describe them in plain
			words.
		</p>
	</Drill>
	<Check qid="op-rst-decode" />
	<Check qid="op-t-not-9" />
</Block>

<Block id="pile-ups" title="DX, pile-ups and contests" gist="When everyone wants the same rare station: listen first, call with your full call once when it is listening, follow its instructions, and keep it to 59 and thanks." ref="§29.5, §29.3.4">
	<p>
		A rare station pops up: an expedition to a remote island, on the air for just a few days. Dozens of stations call it at once. That’s a
		<b>pile-up</b>.
	</p>
	<Callout kind="analogy" title="Fans at the stage door">
		<p>
			Picture fans at a stage door, all wanting one autograph. The star picks out one name at a time. If everyone shouts non-stop, nobody gets
			heard, and the star goes home early.
		</p>
	</Callout>
	<h3>Rules of the pile-up</h3>
	<ol class="steps">
		<li><b>Listen first.</b> Learn the <Abbr t="DX" /> station’s call sign, where it is listening and how it works. If you can’t hear it, you can’t work it.</li>
		<li><b>Call only when it is listening</b>: after “<Abbr t="QRZ" />?” or “thank you”, never while it is transmitting or in the middle of a contact.</li>
		<li>
			<b>Give your full call, once</b> (twice at most), then listen. Never just the last letters: they aren’t a call sign (see
			<a href="/learn/operating#ham-talk">speaking ham</a>).
		</li>
		<li>
			<b>Follow instructions.</b> “Japan only” means only Japanese stations call. A partial call like “EI4Q?” means only stations whose call
			fits answer, with their full call.
		</li>
		<li>
			<b>Work split if asked.</b> “Listening up 5” means the <Abbr t="DX" /> transmits here but listens 5 kHz higher. Keep receiving on its frequency and
			move only your transmitter up: on 14.195 MHz, “up 5” means you transmit on 14.200 MHz (<Abbr t="QSX" />, from
			<a href="/learn/qcodes#operating-codes">the operating codes</a>).
		</li>
		<li><b>Don’t police the frequency.</b> Shouting “UP! UP!” at others is just more interference.</li>
		<li><b>In the log? Done.</b> Don’t call again “just to be sure”. Let others have their turn.</li>
	</ol>
	<p>
		The exchange itself is bare bones: the <Abbr t="DX" /> gives your call and “59”, you reply “59, thanks, <Abbr t="73" />”, and that’s it. Speed matters more than
		detail, which is why the report is usually 59 whatever the real signal.
	</p>

	<Widget id="pile-up" title="Work the DX" challenge="Get into the DX log with no more than 2 slips.">
		<PileUp />
	</Widget>

	<h3>Contests</h3>
	<p>
		In a contest the aim is as many correct, logged contacts as possible in a set time. Most contests use a fixed report of 59 or 599 plus a
		serial number or an area code. That fixed “599” is expected, so it is easy to recognise through noise, even for operators who speak little
		English. A few contests skip the report altogether. Contests may run only in some parts of some bands (<a href="/learn/bandplans#contests-mm"
			>contests in the band plan</a
		>), and the best practice is to identify in every <Abbr t="QSO" />.
	</p>
	<Callout kind="exam">
		<p>Why 59 or 599 even to a weak station in a contest? It’s a fixed, expected part of a fast exchange, easy to recognise.</p>
	</Callout>
	<Callout kind="tip">
		<p>Websites and spotting networks tell you where a rare station is on the air. Even then, tune in and listen before you call.</p>
	</Callout>
	<Drill title="Honest reports, except when…" level="deeper">
		<p>
			In an ordinary contact a realistic report is useful information. In a contest or a pile-up the report is just part of the ritual, and
			everyone knows it. Outside those two, don’t give everyone 59.
		</p>
	</Drill>
	<Check qid="op-pileup-partial" />
</Block>

<Block id="non-interference" title="Sharing the spectrum with other services" gist="Ambulances, aircraft and ships share the radio spectrum. Stay inside your bands, power and modes, keep your gear clean, and give way on secondary bands." ref="§29.6">
	<p>
		The amateur bands are a few lanes in a city full of ambulances, aircraft, ships and mobile-phone networks. You drive only in your own lanes,
		and your car must be roadworthy.
	</p>
	<p>Who else is out there? Emergency and rescue services, police, aviation, ships, the military, navigation beacons, satellite links and many more.</p>
	<h3>The rules of the road</h3>
	<ul>
		<li>Transmit only on frequencies your licence allows, within its power limits, using the modes it permits.</li>
		<li>Never cause harmful interference, above all to navigation and other radio services.</li>
		<li>Keep up to date: bands, power limits and permitted modes do change from time to time.</li>
	</ul>
	<h3>Your gear, your responsibility</h3>
	<p>
		Home-built, a kit, or a bargain online: if it transmits a dirty signal, <b>you</b> are responsible, not the maker and not the shop. Look for
		the <Abbr t="CE" /> mark and declaration of conformity (<a href="/learn/licence#ce-marking">CE marking</a>). If you drive a car with dodgy
		brakes, “the seller said it was fine” won’t help you either.
	</p>
	<h3>Secondary bands: you are a guest</h3>
	<p>
		On bands where amateurs are secondary (<a href="/learn/regulations#allocations">primary and secondary</a>), other services come first. If a
		non-amateur station is already using the frequency, don’t use it. If one starts up near you, stop.
	</p>
	<Callout kind="ireland" title="The Irish rules">
		<p>
			Services you must not disturb include the Ambulance Service, the Fire Service, An Garda Síochána, aviation, maritime and military
			radio, navigational aids, radiocommunications and satellite links. Under the Wireless Telegraphy Act it is illegal to use frequencies
			your licence doesn’t authorise (spelled out in the Amateur Station Licence Regulations 2009, Statutory Instrument 192 of 2009, section 7.1(b)), or to
			cause harmful interference, especially to radio-navigation and radiocommunication services. Your bands, power and modes are in
			<Abbr t="ComReg" />’s <i>Amateur Station Licence Guidelines</i> (document 09/45) and its annexes
			(<a href="/learn/licence#rulebook">the rulebook</a>). You, not the maker or seller, are responsible for your equipment.
		</p>
	</Callout>
	<Check qid="op-secondary-stop" />
</Block>

<Block id="self-discipline" title="Self-discipline, and reporting interference" gist="No one polices manners on the bands: amateurs regulate themselves. Deliberate interference is different: report it to your national society for IARUMS, or a known offender to the regulator." ref="§28.4, §29.6.1">
	<Callout kind="analogy" title="A kick-about in the park">
		<p>
			In a kick-about in the park there’s no referee: the players keep it fair themselves. But if someone smashes a window, you don’t chase
			them down the street. You call the people whose job it is.
		</p>
	</Callout>
	<p>
		The authorities care that you obey the law, not how polite you are. Manners are up to the amateurs. That works through
		<b>self-regulation</b>: amateurs write their own band plans by agreement in the <Abbr t="IARU" />. And it works through <b>self-discipline</b>: almost
		everyone follows those plans, so the spectrum is shared fairly. It has worked for over a century.
	</p>
	<p>There is no amateur police. Only the authorities can act on a breach of the law.</p>

	<h3>Deliberate interference</h3>
	<p>
		Sometimes interference is on purpose: someone jamming a net, music over a busy frequency, a carrier with no call sign, an illegal intruder
		on an amateur band. <b>Never argue with it or jam back on the air.</b> That only adds interference and gives the troublemaker the audience
		they want. Instead, note the time, frequency and what you heard, record it if you can, and report it:
	</p>
	<ul>
		<li>
			<b>Intruders, possibly from abroad, and badly designed devices</b> → your <b>national amateur radio society</b> (its <Abbr
				t="IARUMS"
			/> officer). The society helps you gather the evidence and passes it to the <b><Abbr t="IARU" /> Monitoring System</b> in Region 1, which works with
			regulators under <Abbr t="ITU" /> rules.
		</li>
		<li>
			<b>A known person</b> who keeps causing harmful interference after being told → your national <b>regulator</b>. Your society can advise
			you.
		</li>
	</ul>
	<p>
		Not everything is deliberate, though. If a neighbour’s <Abbr t="TV" /> buzzes when you transmit, that’s an everyday compatibility problem
		(<Abbr t="EMC" />, more in the Interference &amp; <Abbr t="EMC" /> module). Start with your own station.
	</p>

	<Widget id="interference-desk" title="Who should handle it?" challenge="Route all 8 cases to the right desk.">
		<InterferenceDesk />
	</Widget>

	<Callout kind="ireland">
		<p>
			<Abbr t="ComReg" />’s 09/45 recommends the <Abbr t="IARU" /> Region 1 band plans instead of making its own rules about which modes go where: a vote of confidence
			in self-regulation. The national society is the <Abbr t="IRTS" />: report deliberate interference first to its <Abbr t="IARUMS" /> officer or its
			<Abbr t="IARU" /> Liaison Officer. The regulator is <Abbr t="ComReg" />: if a known individual keeps interfering after being told, report them there.
			The <Abbr t="IRTS" /> can advise you.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>Know who to report to, and that you never respond to deliberate interference on the air.</p>
	</Callout>
	<Drill title="What happens to your report?" level="deeper">
		<p>
			<Abbr t="IARUMS" /> puts reports from many countries side by side, accepts recordings as evidence, and asks the regulators concerned to act. Not
			every culprit is a transmitter: it is just as interested in gadgets that leak radio noise far beyond the European limits, like a
			bargain <Abbr t="LED" /> lamp driver, a cheap phone charger or an e-bike charger buzzing across a whole band.
		</p>
	</Drill>
	<Check qid="op-report-abroad" />
</Block>

<style>
	.fig {
		display: flex;
		justify-content: center;
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.75rem;
		margin: 0.75rem 0;
		overflow-x: auto;
	}
	.overs {
		display: grid;
		grid-template-columns: auto repeat(5, minmax(0, 1fr));
		gap: 0.45rem 0.6rem;
		align-items: center;
		width: 100%;
		max-width: 640px;
	}
	.who {
		grid-column: 1;
		font-weight: 700;
		font-size: 0.85rem;
	}
	.who.me {
		grid-row: 1;
		color: var(--series);
	}
	.who.them {
		grid-row: 2;
		color: var(--series-2);
	}
	.who .tiny {
		display: block;
		color: var(--muted);
		font-family: var(--font-sans);
	}
	.bar {
		text-align: center;
		font-size: 0.78rem;
		font-weight: 600;
		line-height: 1.25;
		padding: 0.3rem 0.25rem;
		border-radius: 6px;
		border: 2px solid var(--series);
		background: color-mix(in srgb, var(--series) 18%, transparent);
	}
	.bar.them {
		border: 2px dashed var(--series-2);
		background: color-mix(in srgb, var(--series-2) 18%, transparent);
	}
	.axis {
		grid-column: 2 / -1;
		grid-row: 3;
		border-top: 1.5px solid var(--line-strong);
		padding-top: 0.2rem;
		color: var(--muted);
	}
	.phrase,
	.scale,
	.examples-t {
		font-size: 0.92rem;
		margin: 0.6rem 0;
	}
	.phrase td,
	.scale td,
	.examples-t td,
	.examples-t th {
		vertical-align: top;
	}
	.term {
		white-space: nowrap;
		font-weight: 700;
	}
	.big {
		font-size: 1.15rem;
	}
	.steps li {
		margin-bottom: 0.3rem;
	}
	.calls {
		list-style: none;
		padding: 0;
		display: grid;
		gap: 0.35rem;
	}
	.calls li {
		background: var(--surface-2);
		border-radius: var(--radius-sm);
		padding: 0.35rem 0.6rem;
		overflow-wrap: anywhere;
	}
	.form {
		display: inline-block;
		margin: 0.1rem 0.3rem 0.1rem 0;
		padding: 0 0.4rem;
		border: 1px solid var(--line-strong);
		border-radius: 5px;
		background: var(--surface);
	}
	.tag {
		display: inline-block;
		min-width: 3.6rem;
		font: 700 0.68rem var(--font-sans);
		text-transform: uppercase;
		letter-spacing: 0.07em;
		color: var(--muted);
	}
	.cap {
		margin: 0.5rem 0 0.25rem;
	}
	.prefixes {
		list-style: none;
		padding: 0;
		margin: 0 0 0.75rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
	}
	.prefixes li {
		display: grid;
		justify-items: center;
		padding: 0.25rem 0.6rem;
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
		background: var(--surface);
	}
	.rst-card {
		display: grid;
		grid-template-columns: 1fr 1fr 1fr;
		gap: 0.5rem;
		max-width: 520px;
		margin: 0.75rem 0;
	}
	.rst-card > div {
		display: grid;
		justify-items: center;
		text-align: center;
		padding: 0.5rem;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		border-top: 4px solid var(--series);
	}
	.rst-card > div:nth-child(2) {
		border-top-color: var(--series-2);
	}
	.rst-card > div.t {
		border-top-color: var(--series-3);
	}
	.digit {
		font: 800 2rem var(--font-mono);
		line-height: 1.1;
	}
	.nw {
		white-space: nowrap;
	}
	.rep {
		font-weight: 800;
		white-space: nowrap;
	}
	.two {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
	}
	@media (max-width: 640px) {
		.two {
			grid-template-columns: 1fr;
		}
	}
</style>
