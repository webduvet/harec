<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import QCodeFlashcards from '#lib/widgets/QCodeFlashcards.svelte';
	import QCodeSpeedMatch from '#lib/widgets/QCodeSpeedMatch.svelte';
	import QsoDecoder from '#lib/widgets/QsoDecoder.svelte';
	import { QCODES, ABBREVIATIONS } from '#lib/content/data/qcodes';

	const byGroup = (g: string) => QCODES.filter((q) => q.group === g);
</script>

{#snippet codeTable(group: string)}
	<table class="codes">
		<thead><tr><th>Code</th><th>As a question (with ?)</th><th>As a statement</th></tr></thead>
		<tbody>
			{#each byGroup(group) as q (q.code)}
				<tr class={{ extra: !q.core }}>
					<td class="mono code">{q.code}</td>
					<td>{q.question}</td>
					<td>{q.answer}{#if q.tip}<div class="tip tiny">{q.tip}</div>{/if}</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/snippet}

<Block id="what-are-q" title="A language of three letters" gist="Q-codes are internationally agreed three-letter codes starting with Q. Each one replaces a whole sentence." ref="§26.1">
	<p>
		Imagine sending Morse by hand to a ship whose operator speaks no English. Every letter costs time, and every misunderstanding costs more.
		The solution, agreed internationally over a century ago, is a set of <b>three-letter codes all starting with Q</b>. Each stands for a
		complete question or statement. They mean the same thing in every language.
	</p>
	<p>
		Today radio amateurs use Q-codes all the time on <Abbr t="CW" /> (Morse) and digital modes. On voice (“phone”) many have become everyday slang:
		“my <Abbr t="QTH" />”, “a nice <Abbr t="QSO" />”, “going <Abbr t="QRT" />”.
	</p>
	<Callout kind="exam">
		<p>
			The exam asks what a code means, and which code to use in a situation. Learn both directions: <b>code → meaning</b> and
			<b>meaning → code</b>.
		</p>
	</Callout>
	<Drill title="Where the Q came from" level="rabbit">
		<p>
			The first dozen Q-codes appeared in British maritime lists around 1909 and went international with the 1912 Radiotelegraph Convention,
			the same year as the Titanic disaster. Some of those originals, like QRK, QRL, QRM and QRN, are still on the air every day. Aviation and
			maritime services use other blocks of Q-codes (aviation QA…–QN…, maritime QO…–QQ…).
		</p>
	</Drill>
</Block>

<Block id="ask-or-tell" title="Asking or telling" gist="The same code is a question when followed by ? (or asked in a questioning tone) and a statement without it." ref="§26.2">
	<p>Every Q-code works two ways:</p>
	<ul>
		<li><b>QRL?</b> “Is this frequency in use?” <span class="muted">(question: the code + question mark)</span></li>
		<li><b>QRL</b> “The frequency is in use.” <span class="muted">(statement or answer)</span></li>
	</ul>
	<p>
		On <Abbr t="CW" /> you send the <span class="mono">?</span> character. On phone you simply say it as a question: “QSL?”, meaning “did you copy that?”. You can also
		add details: <span class="mono">QSY 7025</span> = “change to 7.025 MHz”, <span class="mono">QRX 5</span> = “wait 5 minutes”.
	</p>
	<Callout kind="tip">
		<p>
			On voice, plain language is often clearer than a string of Q-codes. Use them where they genuinely help, for example across a language
			barrier.
		</p>
	</Callout>
	<Check qid="qc-ask-form" />
</Block>

<Block id="signal-codes" title="How is my signal? QRK, QRM, QRN, QSB" gist="Codes for describing reception: readability, interference (man-made vs natural) and fading." ref="§26.1">
	{@render codeTable('signal')}
	<Callout kind="memory">
		<p>
			Q<b>R</b>M = <b>M</b>an-made interference (other stations, electrical gadgets). QR<b>N</b> = <b>N</b>atural noise (static, lightning).
			QS<b>B</b> = signal <b>B</b>obbing up and down (fading).
		</p>
	</Callout>
	<p>
		<Abbr t="QSB" /> links straight to propagation: fading is caused by the ionosphere shifting under the signal’s path (more in
		<a href="/learn/propagation#fading">Fading (QSB)</a>). Readability is also the R in an <Abbr t="RST" /> report, which you will meet in
		<a href="/learn/operating#rst">Signal reports: RST</a>.
	</p>
	<Check qid="qc-qrm-vs-qrn" />
</Block>

<Block id="operating-codes" title="Running a contact: the operating codes" gist="Ready? Busy? Who's calling? Slower, louder, change frequency, stop. The codes that steer a QSO." ref="§26.1">
	{@render codeTable('operating')}
	<p class="small muted">Rows in grey are useful extras rather than core syllabus.</p>
	<Widget id="qcode-flashcards" title="Q-code flashcards" challenge="Mark 12 different cards as “I knew it”.">
		<QCodeFlashcards />
	</Widget>
	<Callout kind="memory">
		<p>
			Pairs help: <b>QRO</b> / <b>QRP</b> = more / less power (O for “Oomph”, P for “Petite”). <b>QRQ</b> / <b>QRS</b> = quicker / slower
			sending. <b>QRV</b> = ready, <b>QRT</b> = terminate.
		</p>
	</Callout>
	<Check qid="qc-meaning" />
</Block>

<Block id="station-codes" title="Where, who and confirmed: QTH, QSO, QSL" gist="Location, contact and confirmation. The three codes you will hear in almost every QSO." ref="§26.1">
	{@render codeTable('station')}
	<p>
		These three have become ordinary words. A <b>QSL card</b> is a postcard, or an electronic record in an online log, confirming a contact. Collecting
		them from rare countries (“<Abbr t="DXCC" /> entities”) is a lifelong hobby for many.
	</p>
	<Check qid="qc-which-code" />
</Block>

<Block id="distress-code" title="QUF: the distress one" gist="QUF concerns distress signals. Distress traffic always has absolute priority." ref="§26.1, ch. 27">
	{@render codeTable('distress')}
	<p>
		If you ever hear distress traffic: <b>stop transmitting, listen, write down everything</b> (time, frequency, call signs, position, nature of the
		emergency), and pass it to the emergency services, unless you are trained and authorised to handle it.
		<a href="/learn/emergency#hear-distress">If you hear a call for help</a> covers this properly.
	</p>
</Block>

<Block id="abbreviations" title="Operating abbreviations" gist="CQ, DE, K, R, PSE, UR, RST… The shorthand that glues Q-codes into sentences." ref="§26.3">
	<table class="codes">
		<thead><tr><th>Abbr.</th><th>Meaning</th></tr></thead>
		<tbody>
			{#each ABBREVIATIONS as a (a.abbr)}
				<tr class={{ extra: !a.core }}><td class="mono code">{a.abbr}</td><td>{a.meaning}</td></tr>
			{/each}
		</tbody>
	</table>
	<Callout kind="exam">
		<p>
			The call format is <span class="mono">THEM DE ME K</span>: the station being called first, then DE (“from”), then the caller, then K (“over”).
			So <span class="mono">EI2ABC DE G4XYZ K</span> is G4XYZ calling EI2ABC.
		</p>
	</Callout>
	<Check qid="qc-de" />
</Block>

<Block id="in-the-wild" title="Q-codes in the wild" gist="Put it all together: decode a real-style CW contact, then race the clock." ref="§26">
	<p>Here is a short, typical <Abbr t="CW" /> contact between Ireland and France. You will find that you can follow most of it already.</p>
	<Widget id="qso-decoder" title="Decode the QSO" challenge="Decode every code in the contact with no more than 3 mistakes.">
		<QsoDecoder />
	</Widget>
	<Widget id="qcode-speed" title="Q-code speed match" challenge="Score 10 or more in one 60-second round.">
		<QCodeSpeedMatch />
	</Widget>
	<Check qid="qc-decode-line" />
</Block>

<style>
	.codes {
		margin: 0.5rem 0 1rem;
	}
	.code {
		font-weight: 800;
		color: var(--accent-ink);
		white-space: nowrap;
	}
	.extra {
		color: var(--muted);
	}
	.tip {
		color: var(--part-b);
		margin-top: 0.15rem;
	}
</style>
