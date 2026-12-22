<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import StaticDecoder from '#lib/widgets/phonetics-callsigns/StaticDecoder.svelte';
	import AlphabetBoard from '#lib/widgets/phonetics-callsigns/AlphabetBoard.svelte';
	import CallSpeller from '#lib/widgets/phonetics-callsigns/CallSpeller.svelte';
	import CallSignSplitter from '#lib/widgets/phonetics-callsigns/CallSignSplitter.svelte';
	import PrefixMap from '#lib/widgets/phonetics-callsigns/PrefixMap.svelte';
	import WhichCallSign from '#lib/widgets/phonetics-callsigns/WhichCallSign.svelte';
	import IdCheck from '#lib/widgets/phonetics-callsigns/IdCheck.svelte';
	import { LETTERS, DIGITS, stressHtml, spellWords, sayWords } from '#lib/content/data/phonetic';

	const halves = [LETTERS.slice(0, 13), LETTERS.slice(13)];
	const said = (call: string) => sayWords(call)
		.map((w) => `<span class="nw">${stressHtml(w)}</span>`)
		.join(' ');

	// ── anatomy figure: three call signs cut into prefix · digit · suffix, one small SVG each (they stack on phones) ──
	const PARTS = [
		{ id: 'prefix', color: 'var(--series)', dash: '' },
		{ id: 'digit', color: 'var(--series-2)', dash: '6 4' },
		{ id: 'suffix', color: 'var(--series-3)', dash: '2 3' }
	];
	function anatomySvg(e: { call: string; p: number; note: string }): string {
		const W = 210;
		const cw = 30;
		const x = (W - e.call.length * cw) / 2;
		let out = '';
		[...e.call].forEach((ch, i) => {
			const cx = x + i * cw;
			out += `<rect x="${cx + 2}" y="14" width="${cw - 4}" height="40" rx="5" fill="var(--surface)" stroke="var(--line-strong)"/>`;
			out += `<text x="${cx + cw / 2}" y="44" text-anchor="middle" font-family="var(--font-mono)" font-size="24" font-weight="800" fill="var(--ink)">${ch}</text>`;
		});
		const cuts = [
			[0, e.p],
			[e.p, e.p + 1],
			[e.p + 1, e.call.length]
		];
		const said: string[] = [];
		cuts.forEach(([a, b], k) => {
			const x0 = x + a * cw + 3;
			const x1 = x + b * cw - 3;
			const part = PARTS[k];
			said.push(`${part.id} ${e.call.slice(a, b)}`);
			out += `<path d="M${x0} 62 v8 H${x1} v-8" fill="none" stroke="${part.color}" stroke-width="2.5" ${part.dash ? `stroke-dasharray="${part.dash}"` : ''}/>`;
			// the digit label sits one line lower, so labels never collide under one-character sections
			out += `<text x="${(x0 + x1) / 2}" y="${k === 1 ? 101 : 87}" text-anchor="middle" font-size="11" font-weight="700" fill="${part.color}" letter-spacing="0.5">${part.id.toUpperCase()}</text>`;
		});
		out += `<text x="${W / 2}" y="126" text-anchor="middle" font-size="12" fill="var(--ink-2)">${e.note}</text>`;
		return `<svg viewBox="0 0 ${W} 136" width="100%" role="img" aria-label="${e.call} cut into ${said.join(', ')}. ${e.note}.">${out}</svg>`;
	}
	const anatomy = [
		{ call: 'DL2RVA', p: 2, note: 'Germany: two letters' },
		{ call: '9A3RL', p: 2, note: 'Croatia: a digit and a letter' },
		{ call: 'F5Q', p: 1, note: 'France: just one letter' }
	].map(anatomySvg);

</script>

<Block id="why-spell" title="Why spell with words?" gist="Over a crackly radio, B, D, P and T all sound alike. Giving each letter its own word gets call signs through noise and language barriers." ref="§23">
	<p>
		Ring a takeaway on a bad phone line and spell your name: “B, E, V”. There’s a fair chance your order comes back labelled DEV or PEV. On the radio
		it’s worse: signals fade, static crackles, and the other operator may speak a different language from you.
	</p>
	<p>
		The trouble is that most letter names are one short sound, and lots of them rhyme. Say them out loud: <b>bee, see, dee, ee, gee, pee, tee, vee</b>,
		and the number <b>three</b> too. They differ only in the first sound, a tiny click or hiss, and that is exactly what noise wipes out first.
	</p>
	<Callout kind="analogy">
		<p>
			Letter names are like eight kids in the same school jumper, seen from across a foggy playground: only a small detail tells them apart. Code
			words are 26 people with completely different faces, heights and voices. Catch a glimpse of one and you know who it is.
		</p>
	</Callout>
	<p>
		So every letter gets its own <b>code word</b>, most of them two or three syllables long, all sounding different: Bravo, Delta, Papa, Tango,
		Victor. Even if a crackle eats half a word, only one word on the list fits what is left. Try it below: the same call sign arrives twice, once as
		plain letter names and once as code words, both hit by bursts of static.
	</p>
	<Widget id="static-decoder" title="Through the static" challenge="Complete all three missions.">
		<StaticDecoder />
	</Widget>
	<Callout kind="tip" title="Try it yourself">
		<p>Put a hand over your mouth and say “B, D, P, T, V”. Then say “Bravo, Delta, Papa, Tango, Victor”. Which would a friend in the next room get right?</p>
	</Callout>
	<p>
		Radio amateurs use the spelling alphabet mostly on <b>phone</b>, which is radio-speak for voice: talking into a microphone. In Morse code (<Abbr
			t="CW"
		/>) every letter is its own pattern of dots and dashes, and operators use a shorthand of their own, the Q-codes, which have a module of their
		own later on. The spelling alphabet earns its keep when:
	</p>
	<ul>
		<li><b>signals are weak or distorted</b>, from far away or buried in static;</li>
		<li><b>the two operators share no first language</b>: a Brazilian and a Japanese operator both know “Kilo”;</li>
		<li><b>it’s an emergency</b>, and a name, a place or a call sign has to arrive right first time;</li>
		<li><b>it’s a contest</b>: an on-air competition to make as many contacts as possible in a set time (often a weekend), where call signs fly past at speed.</li>
	</ul>
	<p>
		It’s also the rule. You met the <Abbr t="ITU" /> in <a href="/learn/regulations#who-rules"><AbbrText text="ITU & CEPT Regulations" interactive={false} /></a>: its Radio
		Regulations say every transmission must be identified with a call sign, and that the spelling alphabet must be used whenever call signs, words
		or abbreviations need spelling out. The table itself sits in Appendix 14 of the Radio Regulations.
	</p>
	<p>
		Its official name is a mouthful: the <b>International Radiotelephony Spelling Alphabet</b>. Most people call it the <Abbr t="NATO" /> or
		<Abbr t="ICAO" /> phonetic alphabet, because armed forces and air traffic control use exactly the same list. Pilots, ships’ crews, soldiers and
		radio amateurs all say “Alfa, Bravo, Charlie”.
	</p>
	<Drill title="Why not just say the letters slowly?">
		<p>
			Slow doesn’t help when the static hits at the wrong moment: “bee” said slowly is still “…ee” if the B is lost. What saves you is <b>length</b>
			and <b>variety</b>. A word has several sounds, so losing one still leaves enough to recognise it. And no two words share the same pattern of
			sounds and stress: even Echo and X-ray, which start alike, end quite differently.
		</p>
	</Drill>
	<Drill title="The alphabets before this one" level="rabbit">
		<p>
			Before today’s list, services used their own. In the 1940s English-speaking forces spelled with “Able, Baker, Charlie, Dog…”. Those words were
			fine for English speakers but awkward for many others, so in the 1950s a new list was chosen after tests with speakers of several languages.
			A few old words made it into the new list (Charlie, Mike, Victor, X-ray); most did not, which is why you may still hear “Baker” or “Queen” from
			someone who learned the old list.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>
			The phonetic alphabet is worth <b>one exam question</b> (section B1). It’s usually “which is the correct way to spell this call sign?”, where
			the wrong answers each hide a word that is not on the list.
		</p>
	</Callout>
	<Check qid="pc-why-purpose" />
	<Check qid="pc-itu-when" label="The rule" />
</Block>

<Block id="alphabet" title="Alfa to Zulu" gist="The 26 code words, how to say them, and the impostors that sound fine but are not on the list." ref="§23.1">
	<p>
		Here is the whole list. Say each word out loud and lean on the part in <b>CAPITALS</b>: that is the stressed syllable, the bit you say a little
		louder and longer, as in “TAB-le” (not “tab-LE”).
	</p>
	<div class="alpha">
		{#each halves as half, h (h)}
			<table class="abc">
				<thead><tr><th>Letter</th><th>Code word</th><th>Say it</th></tr></thead>
				<tbody>
					{#each half as l (l.ch)}
						<tr>
							<td class="mono ch">{l.ch}</td>
							<td class="word">{l.word}</td>
							<td class="mono say">{@html stressHtml(l.say)}{#if l.alt}<span class="alt">or {@html stressHtml(l.alt)}</span>{/if}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/each}
	</div>
	<p>
		Two words have two accepted sounds: <b>Charlie</b> can start with “ch” as in <i>chips</i> or “sh” as in <i>ship</i>, and <b>Uniform</b> can
		start with “you” or “oo”. Both are fine.
	</p>
	<Callout kind="memory">
		<p>Learn them in families, not as a list of 26:</p>
		<ul>
			<li><b>Names:</b> Charlie, Juliett, Mike, Oscar, Romeo, Victor</li>
			<li><b>Places:</b> India, Lima, Quebec</li>
			<li><b>Dances:</b> Foxtrot, Tango · <b>Sport:</b> Golf · <b>Greek letters:</b> Alfa, Delta</li>
			<li><b>Everything else:</b> Bravo, Echo, Hotel, Kilo, November, Papa, Sierra, Uniform, Whiskey, X-ray, Yankee, Zulu</li>
		</ul>
		<p>
			Then string them into a silly story: Romeo and Juliett check into a Hotel in Lima, dance the Tango and the Foxtrot till midnight, and bump into
			Oscar, Victor and Mike, who have just flown in from India and Quebec.
		</p>
	</Callout>
	<Drill title="Why “Alfa” and “Juliett”, not “Alpha” and “Juliet”?">
		<p>
			The odd spellings are on purpose. The usual explanation: in some languages “ph” is not read as an F sound, and a French speaker might leave
			the single “t” at the end of “Juliet” silent. Spelled Alfa and Juliett, the words come out right whoever reads them. You will often see Alpha
			and Juliet written, and they are said the same, but the official spellings are Alfa and Juliett.
		</p>
	</Drill>
	<p>You will hear plenty of words that are <b>not</b> on the list:</p>
	<ul>
		<li>
			<b>Old wartime words</b> from the 1940s list: Able, Baker, Easy, Fox, George, Item, Jig, King, Love, Nan, Peter, Queen, Sugar, Uncle, William,
			Zebra.
		</li>
		<li><b>Home-made “fun” words</b> and place names: Kilowatt, Nancy, London, Ocean, Zanzibar…</li>
	</ul>
	<p>
		They may sound perfectly clear to you, but the other operator’s ears are tuned to the standard 26, so an unexpected word is easy to mishear or
		simply not recognise. Worst of all is mixing: “Papa Alfa Three…” is clear; “Peter Amsterdam Three…”, or half one way and half the other, makes
		the listener work twice as hard.
	</p>
	<Callout kind="warn" title="R is Romeo">
		<p>
			You will hear “Roger” all the time on the air. It means “received, understood”, and you will meet it again later in the course. But when you
			<i>spell</i>, R is always <b>Romeo</b>.
		</p>
	</Callout>
	<Widget id="alphabet-board" title="Light up the alphabet" challenge="Light up all 26 letters by picking or typing each code word.">
		<AlphabetBoard />
	</Widget>
	<Callout kind="tip">
		<p>
			Practise on number plates and street signs as you walk: spell each one in your head. In big international contests you may hear operators
			using their own country’s spelling words; don’t copy them. On the air, the international list is the one everybody shares.
		</p>
	</Callout>
	<Callout kind="exam">
		<p>
			Wrong answers are built from impostors: Queen, Zebra, Henry, Nancy, Kilowatt. If a word isn’t one of the 26, that option is wrong, however
			sensible it sounds.
		</p>
	</Callout>
	<Check qid="pc-spell-call" />
	<Check qid="pc-letter-word" label="Quick one" />
</Block>

<Block id="numbers" title="Saying the numbers" gist="Digits get radio-proof sounds too: TREE, FOW-er, FIFE, NIN-er. And a written Ø keeps zero apart from the letter O." ref="§23.1">
	<p>
		Digits get the same treatment. You <b>write</b> them as ordinary words, but you <b>say</b> several of them in a slightly odd way that survives
		noise and accents better.
	</p>
	<table class="digits">
		<thead><tr><th>Digit</th><th>Written</th><th>Say it</th></tr></thead>
		<tbody>
			{#each DIGITS as d (d.ch)}
				<tr><td class="mono ch">{d.ch}</td><td>{d.word}</td><td class="mono say">{@html stressHtml(d.say)}</td></tr>
			{/each}
		</tbody>
	</table>
	<p>Why the odd ones? The idea behind each is simple:</p>
	<ul>
		<li><b>NIN-er</b>: “nine” and “five” share the same long “eye” sound in the middle. The extra syllable keeps nine apart.</li>
		<li><b>FIFE</b>: a crisp F at the end instead of the soft V, so five can’t blur into nine either.</li>
		<li><b>TREE</b>: drops the “th” that many speakers find hard to say.</li>
		<li><b>FOW-er</b> and <b>AIT</b>: simply written the way they sound, so everyone says them the same way.</li>
	</ul>
	<Callout kind="analogy">
		<p>Like the little bar many people draw through a handwritten 7 so it can’t be read as a 1: NIN-er and FIFE do the same job for your ears.</p>
	</Callout>
	<p>So a call sign is <b>written</b> with the code words and <b>said</b> with the radio sounds:</p>
	<div class="examples">
		<div class="card flat">
			<p class="eyebrow mono">SP3XV</p>
			<p><span class="muted">Written:</span> {spellWords('SP3XV').join(' ')}</p>
			<p class="mono"><span class="muted">Said:</span> {@html said('SP3XV')}</p>
		</div>
		<div class="card flat">
			<p class="eyebrow mono">9H1ZE</p>
			<p><span class="muted">Written:</span> {spellWords('9H1ZE').join(' ')}</p>
			<p class="mono"><span class="muted">Said:</span> {@html said('9H1ZE')}</p>
		</div>
	</div>
	<p>
		One more trick, this time for your eyes. When people <i>write</i> call signs, in logs or on screens, zero is often drawn with a stroke through it,
		<b class="mono">Ø</b>, so nobody reads it as the letter O. From here on this lesson writes zero that way too: <span class="mono">MØKVA</span> is Mike
		Zero Kilo Victor Alfa.
	</p>
	<Callout kind="memory">
		<p>TREE and FIFE: one sound swapped. FOW-er and NIN-er: stretched to two syllables. AIT: plain eight, written the way it sounds.</p>
	</Callout>
	<p>
		Watch out for one more set of look-alikes. The <Abbr t="ITU" /> also has a <b>figure code</b>, with long number words such as <b>Unaone</b> (1) and
		<b>Pantafive</b> (5). Radio amateurs never use them, so on the air they are impostors too.
	</p>
	<Drill title="The ITU’s other number words">
		<p>
			The full figure code: Nadazero, Unaone, Bissotwo, Terrathree, Kartefour, Pantafive, Soxisix, Setteseven, Oktoeight, Novenine. Its letters are
			the same as ours (Alfa, Bravo…); only the number words differ, and radio amateurs say digits the way the table above shows.
		</p>
	</Drill>
	<Widget id="call-speller" title="Spell it on air" challenge="Spell 3 call signs correctly. The word palette hides impostors.">
		<CallSpeller />
	</Widget>
	<Callout kind="exam">
		<p>Figure-code words like Unaone or Pantafive turn up as wrong answers. They are never the right one.</p>
	</Callout>
	<Check qid="pc-say-digit" />
</Block>

<Block id="structure" title="Anatomy of a call sign" gist="Prefix, one digit, suffix. Three simple rules tell you whether a call sign is correctly formed." ref="§24.2">
	<p>
		Your call sign is your station’s name on the air, written into your licence (you met it in
		<a href="/learn/regulations#identification"><AbbrText text="ITU & CEPT" interactive={false} /></a> and <a href="/learn/licence#getting-licensed">Your Licence</a>). Every normal call
		sign is built the same way, a bit like a phone number with a country code, then an area code, then your own number:
	</p>
	<div class="fig anat">
		{#each anatomy as svg, k (k)}<div>{@html svg}</div>{/each}
	</div>
	<ol class="rules">
		<li>
			<b>Prefix</b> (it shows the country): <b>1 or 2 characters, at least one of them a letter</b>. Letter-letter (SP), letter-digit (S5),
			digit-letter (9H) or a single letter (F) are all fine.
		</li>
		<li><b>Digit</b>: <b>exactly one digit</b>.</li>
		<li><b>Suffix</b> (it makes the call sign yours): <b>up to 4 characters, and the last one must be a letter</b>. The others may include a digit.</li>
	</ol>
	<p>Now spot what is wrong with each of these:</p>
	<table class="broken">
		<tbody>
			<tr><td class="mono">OZ5KJ7</td><td>Ends in a digit: the last character must be a letter.</td></tr>
			<tr><td class="mono">DLAKQ</td><td>No digit after the prefix.</td></tr>
			<tr><td class="mono">47ABC</td><td>The prefix (4) has no letter in it.</td></tr>
			<tr><td class="mono">SM3KVXYZ</td><td>The suffix KVXYZ has 5 characters: one too many.</td></tr>
		</tbody>
	</table>
	<Callout kind="tip" title="Check one in three seconds">
		<p>
			1. Does it end in a letter? 2. Find the single digit in place 2 or 3. 3. Look in front of it (1 or 2 characters, with a letter) and behind it
			(1 to 4 characters).
		</p>
	</Callout>
	<Widget id="call-sign-splitter" title="Call sign anatomy" challenge="Split 3 valid call signs and catch 3 broken ones.">
		<CallSignSplitter />
	</Widget>
	<p>
		There are exceptions. Special event stations, for a festival or an anniversary, may be given call signs that break these rules (more in
		<a href="/learn/phonetics-callsigns#issuing">Your call sign is yours</a>). In the exam, judge a call sign by the normal rules.
	</p>
	<Drill title="Prefixes with a digit in them">
		<p>
			Some prefixes contain a digit: S5 (Slovenia), 9H (Malta), 9A (Croatia), 5B (Cyprus), and the UK’s 2E. The call sign’s own digit comes right
			after: S5 + 3 + ABC. Prefix tables list Switzerland as HB9 and Portugal as CT7: those are the forms a visitor puts in front of their own call
			(HB9/EI7GT). In a Swiss call sign such as HB9QK, the rules still read HB as the prefix and 9 as the digit.
		</p>
	</Drill>
	<Drill title="Who hands out the prefixes?" level="rabbit">
		<p>
			The <Abbr t="ITU" /> gives every country one or more blocks of prefixes: everything from EIA to EJZ belongs to Ireland, for example. Inside its blocks, each
			country’s regulator issues the individual call signs. That is how a call sign can be unique in the whole world.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>
			Call signs are worth <b>three exam questions</b> (section B4). Expect “Which of these call signs is correctly formed?” Check the end first (a
			final digit rules it out), then find the single digit.
		</p>
	</Callout>
	<Check qid="pc-valid-pick" />
	<Check qid="pc-invalid-why" label="Why is it wrong?" />
</Block>

<Block id="prefixes" title="Where is that station?" gist="The prefix tells you the country. Read the European, UK, US and Canadian prefixes you learned for operating abroad, and the UK region letter." ref="§21.4">
	<p>
		Hear “SP” at the start of a call sign and you know it’s Poland before the operator has said another word. The prefix works like the flag on a
		ship: it tells you which country the station sails under. Some countries also use it to show a region or a licence class.
	</p>
	<p>
		You met the European prefixes, grouped into look-alike families with memory hooks, in
		<a href="/learn/regulations#prefixes">Your call sign abroad</a>, as the thing you put in front of your call sign abroad. Here you learn to
		<i>read</i> them: hear one, and name the country. Look back at that table whenever you need it.
	</p>
	<p>
		The UK shares one call sign system with the Isle of Man, Jersey and Guernsey (islands with their own governments, under the British Crown), and
		the call sign shows where a station is. Look at the <b>second letter</b>: no extra letter (or the E of 2E) for England, I for Northern Ireland, M
		for Scotland, W for Wales, D for the Isle of Man, J for Jersey and U for Guernsey. So GM3ABC is in Scotland and MWØXYZ in Wales. Each comes in
		three forms, starting with M, 2 or G (the table is in <a href="/learn/regulations#prefixes">Your call sign abroad</a>).
	</p>
	<p>
		Across the Atlantic: <b>USA</b> call signs start with <b class="mono">A, K, N or W</b>, and <b>Canada</b>’s with <b class="mono">VE</b>. Both add
		a digit for the region of the country.
	</p>
	<Widget id="prefix-map" title="Where in the world?" challenge="Find the home country of 15 stations.">
		<PrefixMap />
	</Widget>
	<Callout kind="ireland">
		<p>Ireland’s prefixes are <b>EI</b> (Echo India) and <b>EJ</b> (Echo Juliett): EI everywhere, EJ on the offshore islands.</p>
	</Callout>
	<Callout kind="exam">
		<p>Only the prefixes in the tables in Your call sign abroad need learning for the exam. Typical question: which country is a station in, from its call sign?</p>
	</Callout>
	<Check qid="pc-prefix-country" />
</Block>

<Block id="issuing" title="Your call sign is yours" gist="Your regulator issues your call sign with your licence. It is unique to you, follows the ITU pattern, and in Ireland stays yours for life." ref="§24.1, §24.3">
	<p>
		You can’t pick a call sign off a shelf. When you get your licence, your country’s regulator (the “administration” you met in
		<a href="/learn/regulations#who-rules"><AbbrText text="ITU & CEPT" interactive={false} /></a>) gives you one from the prefixes the <Abbr t="ITU" /> handed to your country. It follows the pattern
		from <a href="/learn/phonetics-callsigns#structure">the anatomy of a call sign</a>, it is written into your licence, and no other station in the
		world has the same one.
	</p>
	<p>Different jobs get different call signs:</p>
	<ul>
		<li><b>Clubs</b> get a call sign of their own for the club station.</li>
		<li>
			<b>Repeaters</b> (unattended relay stations, usually on a hilltop, that pass on signals from small radios over a wide area) and <b>beacons</b>
			(automatic stations that transmit non-stop, so others can check how far signals are reaching) get their own too.
		</li>
		<li>
			<b>Special event stations</b> (for an anniversary, a festival, a big match) can get a temporary call sign that may break the normal rules, like
			<span class="mono">EI25KITE</span> for an imaginary 25th kite festival.
		</li>
	</ul>
	<Callout kind="ireland" title="The life of an Irish call sign">
		<ol class="life">
			<li>
				<b>Day one.</b> <Abbr t="ComReg" /> issues it as part of your Amateur Station Licence (see
				<a href="/learn/licence#getting-licensed">Your Licence</a>). A normal one is EI, one digit, then 1 to 4 letters: EI7Q, EI2KD, EI4XRM, EI8WQBT.
			</li>
			<li>
				<b>Every 5 years.</b> You confirm to <Abbr t="ComReg" /> that your licence details are still correct (see
				<a href="/learn/licence#licence-life">A licence for life</a>). Your call sign stays exactly the same.
			</li>
			<li>
				<b>Stepping up.</b> Moving from a <Abbr t="CEPT" /> Class 2 to a Class 1 licence (Class 1 also needs Morse skills) can bring a new, shorter call
				sign. That is the only time an Irish call sign may change; both classes have the same rights in Ireland.
			</li>
			<li><b>For good.</b> Apart from that, it is yours for the rest of your life.</li>
			<li>
				<b>If the licence ends.</b> A licence that ends, whether you cancel it or <Abbr t="ComReg" /> revokes it, takes its call sign with it: the call sign is
				retired and never issued again (see <a href="/learn/licence#licence-life">A licence for life</a>).
			</li>
		</ol>
	</Callout>
	<Callout kind="analogy">
		<p>
			In Ireland a call sign is like a famous player’s shirt number that the club retires: once it has been retired, nobody wears it again, so logs
			and records can never mix up two people. Not every country works this way; some hand old call signs out again after a few years.
		</p>
	</Callout>
	<p>Irish call signs come in a few kinds. Most licensees only ever have the first one:</p>
	<div class="family" role="list" aria-label="Kinds of Irish call sign">
		<div class="kind" role="listitem"><p class="eyebrow">Normal</p><p class="mono big">EI4XRM</p><p class="small">EI, a digit, then 1 to 4 letters</p></div>
		<div class="kind" role="listitem"><p class="eyebrow">Class 1</p><p class="big">Shorter</p><p class="small">for licensees who also showed Morse skills</p></div>
		<div class="kind" role="listitem"><p class="eyebrow">Offshore island</p><p class="mono big">EJ4XRM</p><p class="small">EJ instead of EI, no application</p></div>
		<div class="kind" role="listitem"><p class="eyebrow">Special event</p><p class="mono big">EI25KITE</p><p class="small">may break the normal rules</p></div>
		<div class="kind" role="listitem"><p class="eyebrow">Non-<Abbr t="CEPT" /> visitor</p><p class="mono big">EI4VKT</p><p class="small">a V right after the digit</p></div>
	</div>
	<p class="small muted">
		The V marks a licensed visitor from a country outside <Abbr t="CEPT" />, here for a short stay under an agreement between that country and Ireland. Clubs,
		repeaters, beacons and other automatic stations get Irish call signs of their own too. <Abbr t="ComReg" />’s rules for club and special event stations are in
		<a href="/learn/licence#sharing">Your Licence</a>.
	</p>
	<Check qid="pc-who-issues" />
	<Check qid="pc-lifetime" label="Irish rules" />
</Block>

<Block id="on-the-move" title="Call signs on the move" gist="In a car add /M, on water /MM, on an Irish island swap EI for EJ, and abroad put the host country's prefix in front." ref="§24.4, §21.3">
	<Callout kind="analogy">
		<p>
			Your call sign is your name. A bit added <b>after</b> a slash says <i>how</i> you are travelling. Abroad, a prefix <b>in front</b> says
			<i>whose house</i> you are a guest in.
		</p>
	</Callout>
	<p>Say your call sign is <span class="mono">EI7GT</span>. Most countries use a short <b>suffix</b> after a slash to show that you are on the move:</p>
	<ul>
		<li><b class="mono">EI7GT/M</b>, said “slash mobile”: operating from a land vehicle, such as a car, a van or a camper.</li>
		<li><b class="mono">EI7GT/MM</b>, said “slash maritime mobile”: operating from a boat.</li>
		<li>Many countries also have <b class="mono">/P</b> for “portable”: a station set up away from home, in a field or on a hill. Not Ireland, though.</li>
	</ul>
	<Callout kind="ireland">
		<p>Irish rules allow only these two suffixes, and say exactly when each one applies:</p>
		<ul>
			<li><b>/M</b> only when the radio is <b>installed in a land vehicle</b>.</li>
			<li><b>/MM</b> on <b>any water</b> (sea, river, canal or lake), with the OK of the skipper or the boat’s owner.</li>
			<li>
				<b>Plain EI7GT</b> everywhere else: walking with a handheld, or set up in a tent, a field or a friend’s house. None of those is a vehicle or a
				boat.
			</li>
		</ul>
		<p>
			No /P (portable), and no /<Abbr t="QRP" /> (QRP is radio shorthand for low power). You met the /P rule in
			<a href="/learn/licence#land-mobile">On the road: /M</a>. You may say in plain words that you are portable or on low power; you just can’t
			add it to your call sign. Irish licence guidelines say “slash”; the <Abbr t="IARU" /> recommends “stroke”; both are understood.
		</p>
	</Callout>
	<p>
		<b>Irish offshore islands</b> (Tory, Arranmore, Clare Island, Cape Clear and many more) have their own prefix. An Irish licensee just changes EI
		to EJ: <span class="mono">EI7GT</span> becomes <span class="mono">EJ7GT</span>. No application, no slash.
	</p>
	<p>
		<b>Abroad</b>, under the <Abbr t="CEPT" /> arrangement you met in <a href="/learn/regulations#cept"><AbbrText text="ITU & CEPT" interactive={false} /></a>, you put the host
		country’s prefix and a slash <b>in front</b> of your own call sign:
	</p>
	<ul>
		<li><span class="mono">9A/EI7GT</span> on holiday in Croatia (a prefix that starts with a digit works just the same);</li>
		<li>
			<span class="mono">MI/EI7GT</span> visiting Belfast: Northern Ireland is in the UK, so you are abroad, and the UK wants visitors to use the M
			form (MI/, not GI/);
		</li>
		<li>
			and the other way round: a Polish friend, <span class="mono">SP2KVM</span>, signs <span class="mono">EI/SP2KVM</span> in Westport and
			<span class="mono">EJ/SP2KVM</span> on Clare Island.
		</li>
	</ul>
	<Callout kind="warn">
		<p>
			Never put <b>EI/</b> or <b>EJ/</b> with a slash in front of an Irish call sign. Those forms are only for visitors from other countries.
		</p>
	</Callout>
	<Widget id="which-call-sign" title="Which call sign now?" challenge="Get the call sign right in all 9 situations.">
		<WhichCallSign />
	</Widget>
	<Drill title="The USA and Canada" level="rabbit">
		<p>
			Some big countries add a region. The USA wants its call area in front: <span class="mono">W6/EI7GT</span> in California. Canada is the odd
			one out and puts its region after your call: <span class="mono">EI7GT/VE7</span> in British Columbia. Some islands abroad have prefixes of
			their own too; <a href="/learn/regulations#prefixes"><AbbrText text="ITU & CEPT" interactive={false} /></a> has examples.
		</p>
	</Drill>
	<p class="small muted">
		Power limits and the other conditions for mobile and maritime operating are in <a href="/learn/licence#land-mobile">Your Licence</a>.
	</p>
	<Callout kind="exam">
		<p>
			The offshore-island prefix is an exam favourite. Irish licensee on an island: <b>EJ7GT</b>. Visitor on an island: <b>EJ/SP2KVM</b>. In Europe
			and the USA a visiting prefix goes in front, never at the end; Canada is the one exception (<b>EI7GT/VE7</b>).
		</p>
	</Callout>
	<Check qid="pc-which-call" />
	<Check qid="pc-visitor-cept" label="Going abroad" />
</Block>

<Block id="identify" title="Say who you are, often" gist="Send your full call sign, exactly as issued, at short intervals. On the move in Ireland, add your location too." ref="§24.4, §20.7">
	<p>
		Imagine a group chat where no names show next to the messages. Chaos. On the air it would be worse: listeners, other operators, and the
		regulator tracking down interference all need to know who is transmitting.
	</p>
	<p>
		So, as you saw in <a href="/learn/regulations#identification"><AbbrText text="ITU & CEPT" interactive={false} /></a>, every amateur station must send its call sign at <b>short
			intervals</b> during its transmissions. A good habit: at the start and end of every transmission, and often in between.
	</p>
	<p>
		And always the <b>full</b> call sign, exactly as issued: <span class="mono">EI7GT</span>. Not “7GT”, not “GT”, and not “it’s Ciara here”. Your first
		name is friendly, but it doesn’t identify a station.
	</p>
	<p>A station on the move could be anywhere, so some countries also want it to say <b>where</b> it is. Ireland is one of them:</p>
	<Callout kind="ireland">
		<p>
			Remember from <a href="/learn/licence#land-mobile">On the road: /M</a>: on the move (/M or /MM) you send your call sign <b>and your
			location</b> at the start and end of each contact, and at least every 30 minutes. Apart from that, Irish rules set no fixed number of minutes:
			“short intervals” it is, and always the exact call sign on your licence.
		</p>
	</Callout>
	<Widget id="id-check" title="Spot the bad ID" challenge="Judge all 11 transmissions correctly.">
		<IdCheck />
	</Widget>
	<Check qid="pc-id-full" />
	<Check qid="pc-id-mobile" label="Recap" />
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
		max-width: 640px;
	}
	.anat {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.5rem;
		align-items: start;
	}
	.anat :global(svg) {
		display: block;
		max-width: 280px;
		margin: 0 auto;
	}
	.alpha {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
		margin: 0.75rem 0;
	}
	.abc td,
	.abc th,
	.digits td,
	.digits th {
		padding: 0.28rem 0.5rem;
	}
	.ch {
		font-weight: 800;
	}
	.word {
		font-weight: 600;
	}
	.say {
		font-size: 0.88rem;
		color: var(--ink-2);
	}
	.say :global(b) {
		color: var(--ink);
	}
	.alt {
		display: block;
		color: var(--muted);
	}
	.abc th {
		white-space: nowrap;
	}
	.examples :global(.nw) {
		white-space: nowrap;
	}
	.digits {
		max-width: 26rem;
		margin: 0.75rem 0;
	}
	.examples {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
		margin: 0.75rem 0;
	}
	.examples .card {
		padding: 0.7rem 0.9rem;
	}
	.examples p {
		margin: 0 0 0.3rem;
	}
	.examples .eyebrow {
		font-size: 0.95rem;
		color: var(--accent-ink);
		letter-spacing: 0.08em;
	}
	.rules li {
		margin-bottom: 0.35rem;
	}
	.broken {
		max-width: 34rem;
		margin: 0.5rem 0 0.9rem;
	}
	.broken td.mono {
		font-weight: 700;
		white-space: nowrap;
		color: var(--bad);
	}
	.family {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 0.5rem;
		margin: 0.9rem 0;
	}
	.kind {
		border: 1px solid var(--line);
		border-top: 3px solid var(--accent);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.6rem;
		background: var(--surface);
	}
	.kind p {
		margin: 0;
	}
	.kind .eyebrow {
		font-size: 0.68rem;
		letter-spacing: 0.08em;
	}
	.kind .big {
		font-size: 1rem;
		font-weight: 800;
		margin: 0.15rem 0;
	}
	.life li {
		margin-bottom: 0.3rem;
	}
	@media (max-width: 900px) {
		.family {
			grid-template-columns: repeat(3, 1fr);
		}
	}
	@media (max-width: 640px) {
		.alpha,
		.examples,
		.anat {
			grid-template-columns: 1fr;
		}
		.family {
			grid-template-columns: 1fr 1fr;
		}
	}
</style>
