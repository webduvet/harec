<script lang="ts">
	import Block from '#lib/components/lesson/Block.svelte';
	import Drill from '#lib/components/lesson/Drill.svelte';
	import Callout from '#lib/components/lesson/Callout.svelte';
	import Formula from '#lib/components/lesson/Formula.svelte';
	import Widget from '#lib/components/lesson/Widget.svelte';
	import Check from '#lib/components/lesson/Check.svelte';
	import Abbr from '#lib/components/lesson/Abbr.svelte';
	import AbbrText from '#lib/components/lesson/AbbrText.svelte';
	import MobileRig from '#lib/widgets/licence/MobileRig.svelte';
	import PositionClock from '#lib/widgets/licence/PositionClock.svelte';
	import LogBuilder from '#lib/widgets/licence/LogBuilder.svelte';
	import LicenceTimeline from '#lib/widgets/licence/LicenceTimeline.svelte';
	import StationInspector from '#lib/widgets/licence/StationInspector.svelte';
	import CeSorter from '#lib/widgets/licence/CeSorter.svelte';
	import ShackAudit from '#lib/widgets/licence/ShackAudit.svelte';
	import { IE, EXAM_IE, MOBILE_BANDS, MM_ALLOWED, MM_FORBIDDEN, wattsText } from '#lib/content/data/licence-ie';

	/** band names and roughly where they are, for the primer in the rulebook block */
	const PRIMER: [string, string][] = [
		['160 m', '1.8–2 MHz'],
		['80 m', '3.5 MHz'],
		['60 m', '5.3 MHz'],
		['40 m', '7 MHz'],
		['30 m', '10.1 MHz'],
		['20 m', '14 MHz'],
		['17 m', '18 MHz'],
		['15 m', '21 MHz'],
		['12 m', '24.9 MHz'],
		['10 m', '28 MHz'],
		['6 m', '50 MHz'],
		['4 m', '70 MHz'],
		['2 m', '145 MHz'],
		['70 cm', '435 MHz']
	];
	const LOWER = MOBILE_BANDS.filter((b) => b.mobileCapW < IE.mobileCapW);

	const POSITION = {
		n: { sym: 'n', name: 'Number of position reports needed for one contact', unit: 'a plain number' },
		L: { sym: 'L', name: 'Length of the contact', unit: 'minutes' }
	};

	// nested boxes: who writes which rules (colours are CSS variables, so light and dark both work)
	const INK = 'var(--ink, #1b2232)';
	const MUTED = 'var(--ink-2, #475166)';
	const font = 'font-family="var(--font-sans, sans-serif)"';
	const LAYERS = [
		{ name: 'ITU', what: 'the whole world: shares out the spectrum' },
		{ name: 'CEPT', what: 'Europe: common licences and exams' },
		{ name: 'National law', what: 'your country’s radio law' },
		{ name: 'The regulator’s guidelines', what: 'bands, modes, power, technical rules' },
		{ name: 'Your licence', what: 'you · your station address · your call sign' }
	];
	const FIG_LABEL =
		'Nested boxes: the ITU covers the whole world; inside it CEPT covers Europe; inside that your national law; inside that the regulator’s guidelines; inside those your licence, which names you, your station address and your call sign. Alongside: other laws such as planning, electrical and safety rules still apply too.';
	// Two layouts: wide (other laws to the side) and narrow (other laws below), so the text keeps its real size on a phone.
	const rulebookSvg = (narrow: boolean) => {
		const parts: string[] = [];
		const step = narrow ? 10 : 18;
		const outerW = narrow ? 324 : 380;
		LAYERS.forEach((l, i) => {
			const x = 8 + i * step;
			const y = 8 + i * 38;
			const w = outerW - i * step * 2;
			const h = 244 - i * 46;
			const fill = i === LAYERS.length - 1 ? 'var(--accent-soft, #fcead2)' : `color-mix(in srgb, var(--series, #257de0) ${6 + i * 5}%, var(--surface, #fff))`;
			const stroke = i === LAYERS.length - 1 ? 'var(--accent, #d9730d)' : 'var(--series, #257de0)';
			parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`);
			parts.push(`<text x="${x + 10}" y="${y + 18}" font-size="13" font-weight="700" fill="${INK}" ${font}>${l.name}</text>`);
			parts.push(`<text x="${x + 10}" y="${y + 31}" font-size="11" fill="${MUTED}" ${font}>${l.what}</text>`);
		});
		// the "other laws" box: to the right when wide, underneath when narrow
		const plus = (cx: number, cy: number) =>
			`<circle cx="${cx}" cy="${cy}" r="9" fill="var(--surface, #fff)" stroke="${MUTED}" stroke-width="1.5"/><path d="M${cx - 5} ${cy} H${cx + 5} M${cx} ${cy - 5} V${cy + 5}" stroke="${MUTED}" stroke-width="2"/>`;
		if (narrow) {
			parts.push(plus(170, 264));
			parts.push(`<rect x="8" y="280" width="324" height="64" rx="10" fill="var(--surface-2, #f1ede3)" stroke="var(--line-strong, #cbc2ad)" stroke-width="1.5" stroke-dasharray="6 4"/>`);
			parts.push(`<text x="170" y="302" font-size="13" font-weight="700" fill="${INK}" text-anchor="middle" ${font}>Other laws still apply too</text>`);
			parts.push(`<text x="170" y="324" font-size="12" font-weight="600" fill="${INK}" text-anchor="middle" ${font}>planning · electrical · safety</text>`);
			return `<svg class="narrow" viewBox="0 0 340 352" width="100%" style="max-width:340px" role="img" aria-label="${FIG_LABEL}">${parts.join('')}</svg>`;
		}
		parts.push(`<rect x="412" y="64" width="140" height="128" rx="10" fill="var(--surface-2, #f1ede3)" stroke="var(--line-strong, #cbc2ad)" stroke-width="1.5" stroke-dasharray="6 4"/>`);
		parts.push(`<text x="482" y="88" font-size="13" font-weight="700" fill="${INK}" text-anchor="middle" ${font}>Other laws</text>`);
		parts.push(`<text x="482" y="104" font-size="11" fill="${MUTED}" text-anchor="middle" ${font}>still apply too:</text>`);
		['planning', 'electrical', 'safety'].forEach((t, i) =>
			parts.push(`<text x="482" y="${130 + i * 18}" font-size="12" font-weight="600" fill="${INK}" text-anchor="middle" ${font}>${t}</text>`)
		);
		parts.push(plus(399, 128));
		return `<svg class="wide" viewBox="0 0 560 260" width="100%" style="max-width:560px" role="img" aria-label="${FIG_LABEL}">${parts.join('')}</svg>`;
	};
	const rulebookFig = rulebookSvg(false) + rulebookSvg(true);
</script>

<Block id="getting-licensed" title="From exam to licence" gist="Pass both halves of the HAREC exam, get your certificate, then apply for your licence. Your call sign comes with it." ref="ch. 2, §22.3–22.4">
	<p>
		Passing your driving test doesn’t put a licence card in your pocket that afternoon: there is a form to fill in first. Amateur radio works the
		same way. The exam proves you know your stuff. The <b>licence</b> is what lets you transmit.
	</p>
	<p>
		Across Europe the exam follows one shared standard, the <Abbr t="HAREC" /> (Harmonised Amateur Radio Examination Certificate), agreed through
		<Abbr t="CEPT" />, the club of European radio regulators. You met <Abbr t="CEPT" /> in <a href="/learn/regulations#cept">CEPT: one exam, many countries</a>. The
		exam has two halves:
	</p>
	<ul>
		<li><b>Part A, technical:</b> electricity, radio theory, antennas, safety… the technical modules of this course.</li>
		<li><b>Part B, rules and operating:</b> regulations, call signs, Q-codes, operating practice and your licence conditions.</li>
	</ul>
	<p>You must pass <b>each half on its own</b>. A brilliant score in one can’t make up for a weak score in the other.</p>
	<Callout kind="analogy">
		<p>
			Think of a door with two locks. A perfect key for lock A won’t turn lock B. Score 30 out of 30 in part A and 17 out of 30 in part B, and
			the door stays shut.
		</p>
	</Callout>
	<p>
		Pass, and you get your <Abbr t="HAREC" /> certificate. With it you <b>apply</b> for a licence, and the licence arrives with your own <b>call sign</b>, the
		name your station uses on the air. Only then may you transmit. Because <Abbr t="HAREC" /> is a shared standard, the other countries that have
		adopted it accept your certificate if you ever go to live there, and you can use theirs here. (Short visits abroad work differently: see
		<a href="/learn/regulations#visiting">Operating abroad on a CEPT licence</a>.)
	</p>
	<Callout kind="ireland">
		<ul>
			<li>
				The exam is <Abbr t="ComReg" />’s; the <Abbr t="IRTS" /> (the national society) runs the sittings on <Abbr t="ComReg" />’s behalf: {EXAM_IE.questions} questions, {EXAM_IE.perPart} in each part, {EXAM_IE.hours} hours.
				You need {EXAM_IE.passPercent} %, which is <b>{EXAM_IE.passPerPart} correct in each part</b>. Fail either part and you sit the whole exam again:
				no partial credit.
			</li>
			<li>
				<Abbr t="ComReg" />, the Irish regulator, issues the <Abbr t="HAREC" /> certificate and the licence. You apply on <Abbr t="ComReg" />’s <b>eLicensing</b> website.
			</li>
			<li>
				There are two licence classes with <b>exactly the same rights</b>. <b>Class 1</b> holders have shown Morse skill (the <Abbr t="IRTS" /> runs the test) and
				get a shorter call sign. <b>Class 2</b> holders haven’t. Both are full <Abbr t="CEPT" /> licences: <Abbr t="CEPT" /> itself doesn’t require Morse at all.
			</li>
			<li>
				You don’t have to live in Ireland to hold an Irish licence, but the station must be at an address in Ireland. If you live abroad, your
				application gives the full particulars: how to reach you, the station itself, and your qualifications.
			</li>
		</ul>
	</Callout>
	<Callout kind="exam">
		<p>
			Watch for score questions. 25 in part A plus 17 in part B is 42 out of 60, which is 70 % overall, and still a <b>fail</b>: part B is under 18.
			This module’s own section of the paper, national licence conditions, has {EXAM_IE.b10} questions.
		</p>
	</Callout>
	<Callout kind="tip">
		<p>
			You’ll meet <Abbr t="CW" /> (Morse code) as a mode all through this course. Morse is a lovely skill to learn, but you don’t need it for a licence,
			and this course doesn’t teach it.
		</p>
	</Callout>
	<Drill title="Exam-day practicalities">
		<ul>
			<li>The exam lasts two hours, so time isn’t usually the problem: careful reading is.</li>
			<li>A simple calculator is provided. It adds, subtracts, multiplies and divides, and that’s all: no squares or square roots.</li>
			<li>
				If you have a disability or another need that calls for special arrangements, contact the <Abbr t="IRTS" /> Examination Board well before the day.
			</li>
			<li>The <Abbr t="IRTS" /> publishes a sample paper, which is well worth doing under exam conditions.</li>
		</ul>
	</Drill>
	<Drill title="Living in Northern Ireland?" level="rabbit">
		<p>
			<Abbr t="ComReg" /> doesn’t license stations in Northern Ireland, which is part of the UK. But anyone may sit the exam, wherever they live. Pass it, and
			<Abbr t="ComReg" /> gives you a <Abbr t="HAREC" /> certificate, which <Abbr t="Ofcom" />, the UK regulator, accepts for a UK licence.
		</p>
	</Drill>
	<Check qid="li-exam-pass-rule" />
	<Check qid="li-class-1-2" label="Two classes" />
</Block>

<Block id="rulebook" title="Your licence and the rules behind it" gist="A national law, the regulator’s guidelines and your licence document set your rules. Ordinary laws still apply too." ref="§22.1–22.3">
	<p>
		Radio waves don’t stop at garden walls, or at borders. A careless signal can land in a neighbour’s television, an airport’s radio or another
		country. That’s why radio has rules at every level, like boxes inside boxes:
	</p>
	<div class="fig">{@html rulebookFig}</div>
	<p>
		The outer boxes, the <Abbr t="ITU" /> and <Abbr t="CEPT" />, are in <a href="/learn/regulations#who-rules">Who runs the airwaves?</a>. This module is about the
		inner ones. Every <Abbr t="CEPT" /> country has a <b>radio law</b>, and a <b>regulator</b> that sets out the detailed conditions, in Ireland called <b>guidelines</b>:
		which bands you may use, which modes, how much power, and the technical rules. The law gives those guidelines legal force, so they aren’t friendly advice: you must
		follow them, and always the <b>latest</b> version.
	</p>
	<Callout kind="analogy">
		<p>
			It’s like a game that updates its rules. You play by today’s version, not the one you first downloaded. When the regulator publishes a new
			revision, the old one stops counting.
		</p>
	</Callout>
	<p>Your licence document then says what applies to <b>you</b>:</p>
	<ul>
		<li><b>who</b> holds it: you, a person (the <span class="key">licensee</span>), not a radio or a house;</li>
		<li><b>where</b> your station is: each address, with its <Abbr t="GPS" /> coordinates;</li>
		<li>your <b>call sign</b>, which you must use to identify yourself on the air;</li>
		<li>the <b>bands</b>, <b>modes</b> and <b>powers</b> you may use. It lets you keep a station and operate it.</li>
	</ul>
	<p>
		Two words there need a quick explanation. <b>Bands</b> are the slices of the radio spectrum given to amateurs, and they are named by their
		wavelength in metres. Each sits at a certain frequency, measured in megahertz, millions of cycles per second (see
		<a href="/learn/electricity#units">units and prefixes</a>). The shorter the wavelength, the higher the frequency:
	</p>
	<div class="bands">
		{#each PRIMER as [name, f] (name)}<span class="band"><b>{name}</b><span class="mono">{f}</span></span>{/each}
	</div>
	<p>
		<b>Modes</b> are the ways a signal carries information: voice as <Abbr t="SSB" /> or <Abbr t="FM" />, Morse as <Abbr t="CW" />, or computer data. You met the carrier, <Abbr t="AM" />, <Abbr t="FM" /> and
		<Abbr t="SSB" /> in <a href="/learn/regulations#emissions">Emission designators</a>; the Modulation module goes deeper. For now the names are enough.
	</p>
	<p>
		Finally, a radio licence covers radio and nothing else. Every <b>other</b> law still applies to you like anyone else: planning permission for a
		big mast, electrical rules for your wiring, safety rules for your shack. And when you travel, the host country’s laws apply as well.
	</p>
	<Callout kind="analogy">
		<p>A driving licence lets you drive. It doesn’t let you park on the footpath.</p>
	</Callout>
	<Callout kind="ireland">
		<ul>
			<li>
				The law is the <b>Wireless Telegraphy (Amateur Station Licence) Regulations 2009</b>. It obliges you to have the utmost regard for <Abbr t="ComReg" />’s
				guidelines and to follow good engineering practice.
			</li>
			<li>
				<Abbr t="ComReg" />, the Commission for Communications Regulation, regulates telecoms, radio, broadcasters and the post, and also issues
				amateur licences.
			</li>
			<li>
				Its <b>Amateur Station Licence Guidelines, document 09/45</b>, set out the bands, modes, powers and technical requirements. You are legally
				required to comply with the <b>most recent revision</b>, so watch <Abbr t="ComReg" />’s publications for new ones.
			</li>
			<li>
				The licence permits the <b>keeping and operation</b> of a station with the bands, modes and powers it lists (normally those in Annex 1 of
				09/45). The Regulations and guidelines don’t exempt you from any other law: planning, electrical or safety.
			</li>
		</ul>
	</Callout>
	<Callout kind="tip">
		<p>This course is a study aid, not legal advice. The real rulebook is the regulator’s current documents: read them once you are licensed.</p>
	</Callout>
	<Drill title="Which revision is current?">
		<p>
			When the <Abbr t="IRTS" /> study guide was last updated (early 2024), revision R6 of 09/45, from May 2023, was the current one. There may be a newer one by
			the time you read this, which is exactly why the rule says “the latest revision”.
		</p>
	</Drill>
	<Check qid="li-guidelines-binding" />
</Block>

<Block id="licence-life" title="A licence for life" gist="An Irish licence lasts for life, but you confirm your details every 5 years and report any change within 28 days." ref="§22.4">
	<p>
		Licences need upkeep. The regulator must be able to reach you, and know where every station is, or the whole system stops working: if your
		station ever causes interference, they need to know whose it is and where it lives. Some countries make you renew every few years. Ireland is more
		relaxed, but there are still a few dates to keep.
	</p>
	<Callout kind="ireland">
		<ul>
			<li>Everything, new applications and changes alike, is done on <Abbr t="ComReg" />’s <b>eLicensing</b> website.</li>
			<li>Licences (apart from temporary ones) are issued for the licensee’s <b>lifetime</b>.</li>
			<li>Every <b>{IE.confirmYears} years</b> you confirm online that your licence details are still correct.</li>
			<li>
				Any change to those details, such as your address, phone number or email, must be reported as soon as it happens, and <b>no later than
					{IE.changeDays} days</b> after. A new <b>station address</b> needs a licence <b>amendment</b>, because the licence names the address.
			</li>
			<li>
				You end a licence by asking in writing: that is a <b>cancellation</b>. <Abbr t="ComReg" /> may <b>suspend</b> or <b>revoke</b> a licence for serious or
				repeated breaches of its conditions. Either way, fees are not refunded.
			</li>
		</ul>
	</Callout>
	<Callout kind="analogy">
		<p>
			It’s like a library card you keep for life. Every five years the desk asks: “Still you? Still at this address?” And if you move, you tell
			them, rather than leaving them posting letters to an empty house.
		</p>
	</Callout>
	<Callout kind="warn">
		<p>
			<b>28 days is four weeks</b>, which is shorter than “a month” in every month except a 28-day February. Moving on 3 March? The last day is 31
			March, not 3 April.
		</p>
	</Callout>
	<Widget id="licence-timeline" title="Fifteen years of a licence" challenge="Steer one licence from exam to retirement, with no more than 2 wrong moves.">
		<LicenceTimeline />
	</Widget>
	<Callout kind="memory">
		<p>A change? <b>28 days.</b> A check-in? <b>Every 5 years.</b> The licence itself? <b>For life.</b></p>
	</Callout>
	<Check qid="li-28-days" />
	<Check qid="li-duration" label="How long?" />
</Block>

<Block id="sharing" title="Guests, clubs and special events" gist="Anyone may use your station while you supervise them in person. Club and special event call signs have their own rules." ref="§22.1.1, 22.5–22.6">
	<p>
		Your licence belongs to you, a person. So can anyone else ever use your station? Yes, and it is one of the nicest things about the hobby:
		a friend, a younger brother, a <Abbr t="SWL" /> (a short-wave listener, who listens but has never transmitted) or someone studying for this
		very exam can get on the air at your station. The condition is <b>direct supervision</b>: you are right there, watching, and in control.
		They don’t need a licence of their own.
	</p>
	<Callout kind="analogy">
		<p>
			Think of a learner driver with a fully licensed driver in the passenger seat. The expert is sitting right there, not at home on the phone.
			A note on the fridge saying “you can use the radio” is not supervision.
		</p>
	</Callout>
	<p>
		<b>Clubs</b> often have a station of their own, under a <b>club licence</b>. One member, the <span class="key">named licensee</span>, holds it
		on the club’s behalf. But the call sign and the other rights belong to the <b>club</b>, not to that person.
	</p>
	<Callout kind="analogy">
		<p>
			It’s like a club minibus registered in the treasurer’s name. The treasurer answers for it, but it belongs to the club, and if they step down
			the bus stays with the club.
		</p>
	</Callout>
	<p>
		<b>Special event stations</b> mark festivals, anniversaries and other occasions with an unusual call sign for a short time. Clubs often run
		them, but a single licensee can too. Like a pop-up shop sign, the call sign goes up for the event and comes down after. The rules for how those
		call signs are built are in the Call Signs module.
	</p>
	<Callout kind="ireland">
		<ul>
			<li>Unlicensed people may operate a station only under the licensee’s <b>direct supervision</b>, and need no licence themselves.</li>
			<li>
				A club licence is issued in the name of a nominated <b>named licensee</b>, but all its rights, call signs included, belong to the club. The
				named licensee must hold an amateur licence <b>of their own</b>, and agrees to be responsible for all radio equipment used under the club
				licence.
			</li>
			<li>
				Special event call signs, for clubs and individual licensees alike, are temporary: usually a couple of days, at most a year. Apply on
				eLicensing at least <b>one month</b> before the event.
			</li>
		</ul>
	</Callout>
	<Callout kind="memory">
		<p>Three deadlines: changes within <b>28 days</b> · check-ins every <b>5 years</b> · special events <b>1 month</b> ahead.</p>
	</Callout>
	<Callout kind="tip">
		<p>Rules on guest operators differ from country to country. Abroad, check the local rules before you hand someone the microphone.</p>
	</Callout>
	<Check qid="li-supervision-case" />
</Block>

<Block id="land-mobile" title="On the road: /M" gist="A station installed in a vehicle adds /M, gives its location regularly, stays out of harbours and away from airports, and keeps to the mobile power limits." ref="§22.7">
	<p>
		Radio in the car is great fun: an antenna on the roof, and a chat from the passenger seat on the way to school. A station <b>installed in a land
		vehicle</b>, such as a car, van or tractor, is a <b>mobile</b> station. Most regulators add a few rules for mobile stations, so that listeners know
		you are on the move and the busiest places stay clear. The details differ from country to country, but they are usually about four things:
	</p>
	<ul>
		<li>
			<b>A suffix</b> on your call sign, almost everywhere <b>/M</b>: EI2XKD becomes EI2XKD/M, spoken “slash mobile”. You will also hear “stroke”,
			which is what the world’s amateur societies recommend.
		</li>
		<li><b>Your location,</b> said on the air every so often, a bit like a delivery app showing where the van has got to.</li>
		<li><b>Places to avoid,</b> such as harbours and airports. They are crowded with radio systems that keep ships and aircraft safe.</li>
		<li><b>Power,</b> often less than you may use at home.</li>
	</ul>
	<Callout kind="ireland" title="In Ireland: the land mobile rules">
		<ul>
			<li><b>/M</b> for a station installed in a land vehicle, moving or parked.</li>
			<li>
				Your <b>location</b> at the <b>start</b> and the <b>end</b> of every contact, and in a long one at least every <b>{IE.positionMinutes} minutes</b>,
				whichever comes more often.
			</li>
			<li>
				<b>No</b> land mobile station in an estuary, a dock or a harbour, or near an airport or a radio-navigation installation (the beacons that ships
				and aircraft steer by).
			</li>
			<li><b>Power</b> no higher than this:</li>
		</ul>
		<table class="caps">
			<thead><tr><th>Band</th><th>Most power on /M</th><th>Why</th></tr></thead>
			<tbody>
				<tr><td>Most bands</td><td class="mono"><AbbrText text={wattsText(IE.mobileCapW)} /></td><td>the general mobile limit</td></tr>
				{#each LOWER as b (b.id)}
					<tr><td>{b.name} ({b.mhz} MHz)</td><td class="mono"><AbbrText text={wattsText(b.mobileCapW, b.eirp)} /></td><td><AbbrText text={b.note ?? ''} /></td></tr>
				{/each}
			</tbody>
		</table>
	</Callout>
	<p class="small muted">
		Watts measure how fast energy is used: see <a href="/learn/electricity#power">Energy and power</a>. The 60 m limit is in <Abbr t="EIRP" />, which
		counts your antenna’s gain as well as your transmitter’s power. On most bands a home station may use much
		more than 50 W; the home limits are in <a href="/learn/bandplans#power-limits">Power limits</a>.
	</p>
	<p>
		Just as important is what <b>isn’t</b> mobile: walking with a handheld, a tent in a field, a friend’s house, a holiday cottage. None of these is a
		station installed in a vehicle. Some countries give them a suffix of their own, <b>/P</b> for portable; others want your plain call sign.
	</p>
	<Callout kind="analogy">
		<p>/M is a sticker for the <b>car</b>, not for you. Get out and walk, and the sticker stays behind.</p>
	</Callout>
	<Callout kind="warn">
		<p>
			<b>No /P in Ireland.</b> Irish rules have no /P suffix, though you may still hear it on the air, out of old habit or from visitors whose home
			rules use it. Away from home, and not in a vehicle or on water, you use your <b>plain call sign</b>.
		</p>
	</Callout>
	<Callout kind="tip">
		<p>If you are the driver, the road gets your attention, not the radio. Pull in somewhere safe to make a call, or let a passenger operate.</p>
	</Callout>
	<Drill title="Why does the licence say “17 dBW”?">
		<p>
			Licences often give power twice, in watts and in <Abbr t="dBW" />. dBW is another way of writing a power, counted up from 1 W. A step up
			of <b>10 <Abbr t="dB" /></b> on that scale means <b>ten times</b> the watts, and a step of about <b>3 dB</b> means double.
		</p>
		<table class="mini">
			<thead><tr><th>Watts</th><td>1</td><td>2</td><td>10</td><td>15</td><td>25</td><td>50</td><td>100</td></tr></thead>
			<tbody><tr><th>dBW</th><td>0</td><td>3</td><td>10</td><td>12</td><td>14</td><td>17</td><td>20</td></tr></tbody>
		</table>
		<p class="small muted">The Decibels module explains why this scale is so handy. For now, read 17 dBW as 50 W, and 10 dBW as 10 W.</p>
	</Drill>
	<Widget id="mobile-rig-land" title="Mobile or not?" challenge="Clear all six situations. A wrong try is fine: fix the red rows and go again.">
		<MobileRig mode="land" />
	</Widget>
	<p>
		The Irish location rule trips people up, because of “whichever comes more often”. Read it the safe way and draw it on a timeline, and it becomes
		simple: the start and the end of every contact always get a report, and a long contact gets extra ones so that no gap is longer than
		{IE.positionMinutes} minutes.
	</p>
	<Widget id="position-clock" title="Where are you now?" challenge="Place the fewest position reports that still keep the 30-minute rule, in all three rounds.">
		<PositionClock />
	</Widget>
	<Drill title="The quickest way to count reports" level="rabbit">
		<p>For one contact lasting L minutes, the fewest reports that keep the rule is:</p>
		<Formula block tex={'n = 1 + \\left\\lceil \\frac{L}{30} \\right\\rceil'} symbols={POSITION} />
		<p class="small">
			The brackets ⌈ ⌉ mean “round up”. A 75-minute contact: 75 ÷ 30 = 2.5, rounded up to 3 gaps, plus 1 = 4 reports, at 0, 30, 60 and 75
			minutes. Any contact of 30 minutes or less needs just 2, at the start and the end.
		</p>
	</Drill>
	<Callout kind="exam">
		<p>The 4 m mobile limit, <b>25 W</b>, is a favourite exam question. It’s the one band with a special mobile limit of its own.</p>
	</Callout>
	<Check qid="li-m-power" />
	<Check qid="li-m-position" label="Count the reports" />
</Block>

<Block id="maritime-mobile" title="On the water: /MM" gist="On any water add /MM. Ask the skipper first, never get in the way of the ship’s own radio, use only the allowed bands and keep to 10 W." ref="§22.8">
	<p>
		Radio on a boat is even more fun, and the rules are usually stricter, because a boat has its own radio for safety and you are only a guest on
		board. Regulators commonly ask for:
	</p>
	<ul>
		<li><b>Permission first</b>, from the ship’s <b>master</b> (the skipper) or its <b>owner</b>.</li>
		<li><b>A suffix</b>, usually <b>/MM</b>, spoken “slash maritime mobile”: EI2XKD/MM.</li>
		<li><b>Your position</b>, said on the air, as on land.</li>
		<li><b>The ship’s radio first.</b> Your hobby radio must never get in the way of the boat’s own radio.</li>
		<li><b>Fewer bands and less power</b> than on land.</li>
	</ul>
	<Callout kind="analogy">
		<p>
			The ship’s radio is the boat’s lifeline. Your hobby radio must never block it, just as you would never park across a fire exit.
		</p>
	</Callout>
	<Callout kind="ireland" title="In Ireland: the maritime mobile rules">
		<ul>
			<li>A station on <b>any water</b> is maritime mobile: the sea, but also a river, a canal or a lake.</li>
			<li>The master’s or owner’s approval <b>every time</b>, even tied up in a harbour.</li>
			<li>
				<b>/MM</b>. Your position at the start and end of each contact and at least every {IE.positionMinutes} minutes, as on land, and on water it
				also goes into your <b>log</b>.
			</li>
			<li>
				Never use your station for messages the ship’s own radio would normally handle. If you interfere with the ship’s radio, <b>stop</b> until the
				cause is fixed.
			</li>
			<li>Only these bands, at <AbbrText text={wattsText(IE.mmCapW)} /> on every one of them:</li>
		</ul>
		<div class="mm">
			<div class="card flat">
				<p class="eyebrow ok-t">✓ Allowed on /MM</p>
				<p class="mono">{MM_ALLOWED.join(' · ')}</p>
			</div>
			<div class="card flat">
				<p class="eyebrow bad-t">✗ Not allowed on /MM</p>
				<p class="mono">{MM_FORBIDDEN.join(' · ')}</p>
			</div>
		</div>
	</Callout>
	<Callout kind="memory">
		<p>/MM = every band from <b>80 m to 10 m, except 60 m and 30 m</b>, plus <b>2 m</b>. Never more than <b>10 W</b>.</p>
	</Callout>
	<p>
		Far out at sea you might be outside every country’s waters. You still have rules: your own licence conditions, plus the rules of the
		country where the vessel is registered (its “flag”), plus, in international waters, the rules of the <Abbr t="ITU" /> Region you are in.
	</p>
	<Widget id="mobile-rig-water" title="All aboard" challenge="Clear all five situations on the water. A wrong try is fine: fix the red rows and go again.">
		<MobileRig mode="water" />
	</Widget>
	<Check qid="li-mm-bands" />
</Block>

<Block id="logbook" title="Keeping the log" gist="Your log records when, on which band, in which mode and at what power you transmitted, and who you worked. Times are in UTC." ref="§22.9">
	<p>
		A station log is your radio diary. It is also a legal record: the regulator may ask to see it. Think of an aircraft’s flight recorder. If
		someone reports interference, the log shows whether your station was on the air at that moment, on which band and at what power, and that can
		clear your name as quickly as it can find a fault.
	</p>
	<Callout kind="ireland">
		<p>The log must be kept up to date, at the station, ready for <Abbr t="ComReg" /> to inspect. It must show:</p>
		<ul>
			<li>the <b>date</b>;</li>
			<li>the <b>times, in <Abbr t="UTC" /></b>, of your first and last transmissions each day, and of every change of band, mode or power;</li>
			<li>the <b>band</b>;</li>
			<li>the <b>mode</b>;</li>
			<li>the <b>power</b>, in W or <Abbr t="dBW" />;</li>
			<li>the <b>call sign</b> of each station you made contact with.</li>
		</ul>
		<p>
			Your own position is no longer logged, <b>except on water (/MM)</b>. Unanswered general calls no longer need logging either, though older
			rules asked for them.
		</p>
	</Callout>
	<p>
		<b>Why <Abbr t="UTC" />?</b> It is one world clock. A contact between Galway and Tokyo is logged with the same time at both ends, even though the
		kitchen clocks disagree by hours. Ireland is easy: in winter, Irish time <b>is</b> <Abbr t="UTC" />. In summer, Irish clocks go forward an hour, so <Abbr t="UTC" /> is one
		hour <b>behind</b> them:
	</p>
	<Formula block tex={'t_{\\text{UTC}} = t_{\\text{local}} - 1\\ \\text{hour}'} label="Irish summer time. In winter they are the same." />
	<p class="small">
		So a contact at 19:12 on a July evening goes in the log as 18:12. You may still hear <Abbr t="UTC" /> called <Abbr t="GMT" />, Greenwich Mean Time, the older
		name it replaced.
	</p>
	<p>
		Most people log much more than the minimum: the other operator’s name, their location (<Abbr t="QTH" />), the signal reports you swapped (<Abbr
			t="RST"
		/>) and whether you exchanged <Abbr t="QSL" /> cards, the postcards that confirm a contact. The Q-Codes module explains those codes. They are
		useful, but not required. Neither are your unanswered general calls (<Abbr t="CQ" />, a call to anyone listening).
	</p>
	<Widget id="log-builder" title="Build the log" challenge="Sort the twelve columns, then log a summer evening and a winter evening in UTC.">
		<LogBuilder />
	</Widget>
	<Callout kind="tip">
		<p>Log rules differ between countries, and some ask for less than Ireland does. Most amateurs keep a full log anyway, often on a computer.</p>
	</Callout>
	<Check qid="li-log-utc" />
	<Check qid="li-log-required" label="Required or extra?" />
</Block>

<Block id="technical" title="A well-engineered station" gist="No rule tells you which radio to buy, but your station must be safe, labelled, on the right frequency and able to measure SWR." ref="§22.10–22.11">
	<p>The technical rules in a licence have two aims:</p>
	<ol>
		<li>your station causes <b>no harmful interference</b> to other licensed services;</li>
		<li>it is built and kept so that <b>people and property are safe</b>.</li>
	</ol>
	<p>There are no detailed specifications, just a handful of broad requirements:</p>
	<ul>
		<li><b>Good construction.</b> Mechanical and electrical work done to best practice.</li>
		<li><b>Labels.</b> Every control, meter, indicator and socket clearly labelled, so nobody guesses which socket is live.</li>
		<li>
			<b>An <Abbr t="SWR" /> meter.</b> You must own a device that can measure <Abbr t="SWR" />. It shows how much of your power bounces back from the antenna
			instead of going out; a high reading warns of a bad antenna or cable before it causes trouble.
			<a href="/learn/feedlines#swr">Standing wave ratio</a>, in Transmission Lines &amp; <Abbr t="SWR" />, explains it fully.
		</li>
		<li>
			<b>An accurate frequency.</b> You must have a reliable way to know you are on the right frequency, inside the band. The digital readout of a
			shop-bought rig normally does the job. A home-built transmitter needs a check: a <b>frequency counter</b> (an instrument that counts the
			cycles every second), or a <b>synthesised</b> receiver tuned to your signal. Its frequency is set digitally, so its readout is accurate.
		</li>
		<li>
			<b>Safe radio-wave exposure.</b> The fields near your antenna must stay within the limits of <Abbr t="ICNIRP" />. This is non-ionising
			radiation, radio energy and not X-rays; the Safety module explains it.
		</li>
		<li>
			<b>Few spurious emissions.</b> Unwanted signals on other frequencies must stay below set limits, which vary by band and by when the transmitter
			was installed. You need to understand what they are for, not the numbers.
		</li>
	</ul>
	<Callout kind="analogy">
		<p>
			It’s like a roadworthiness test for a car. Nobody tells you which car to buy, but it must be safe, its dials readable, and its speedometer
			must work: you have to <b>know</b> you are under the speed limit. Your frequency readout is that speedometer, and the <Abbr t="SWR" /> meter is a cheap tyre
			gauge that warns you before damage is done.
		</p>
	</Callout>
	<p class="small muted">
		Other test gear is very useful too, and later modules show you how to use it: an oscilloscope draws the shape of a signal, a spectrum analyser
		shows all the signals in a band, and a dummy load is a resistor that stands in for the antenna while you test. None of it is required.
	</p>
	<Widget id="shack-audit" title="Audit the shack" challenge="Audit all three stations correctly.">
		<ShackAudit />
	</Widget>
	<p>
		Some things are outside a normal licence altogether: extra bands or more power for an experiment, and stations that run by themselves or by
		remote control. Those include a <b>repeater</b> (a hilltop station that passes on other people’s signals, so handhelds reach much further), a
		<b>beacon</b> (a station that sends its call sign over and over, so others can check how far signals are travelling) and an <b>internet
		gateway</b> (a station that links radio users to the internet). They need a formal application and a separate authorisation.
	</p>
	<Callout kind="ireland">
		<p>
			The Wireless Telegraphy Regulations demand good site engineering practice in line with <Abbr t="ComReg" />’s guidelines. The six requirements above are
			the Irish ones; meeting the <Abbr t="ICNIRP" /> limits is also a legal duty of its own under the Regulations. <Abbr t="ComReg" />’s guidelines hold the spurious
			emission limits, but the numbers are not examined. Extra privileges are requested from <Abbr t="ComReg" />.
		</p>
	</Callout>
	<Check qid="li-tech-frequency" />
</Block>

<Block id="ce-marking" title="The CE mark and home-built gear" gist="Transmitters sold to the public in the EU must carry the CE mark. Licensed amateurs may build and use unmarked gear, and then the responsibility is theirs." ref="§22.12">
	<p>
		Look on the back of almost any gadget and you’ll find two letters: <Abbr t="CE" />. On radio equipment sold to the public in the <Abbr t="EU" />,
		that mark, often called the <b><Abbr t="CE" /> type approval mark</b>, is compulsory. It means the maker has tested the product against the <Abbr t="EU" />’s rules (the Radio Equipment Directive, <Abbr t="RED" />, the
		<Abbr t="EMC" /> Directive and general electrical safety) and declares that it:
	</p>
	<ul>
		<li>protects the <b>health and safety</b> of people and domestic animals, and protects <b>property</b>;</li>
		<li>
			has adequate <b><Abbr t="EMC" /></b>, electromagnetic compatibility: it doesn’t spray interference around, and isn’t easily upset by other signals;
		</li>
		<li>uses the radio spectrum <b>efficiently</b>, without harmful interference.</li>
	</ul>
	<p>
		The mark must be on the case itself. The paperwork behind it is usually on the maker’s website. Reputable makers of amateur equipment all do
		this.
	</p>
	<p>
		Now the privilege. As a <b>licensed</b> amateur you may <b>build your own</b> equipment and use gear with no <Abbr t="CE" /> mark. The <Abbr t="EU" /> rules leave out
		equipment built by licensed amateurs, self-assembly kits, and equipment modified by licensed amateurs. A rig sold in a shop or online to the
		public still needs the mark, even one made with amateurs in mind. No other hobby gets to do that with transmitters!
	</p>
	<Callout kind="analogy">
		<p>
			The <Abbr t="CE" /> mark is the maker’s <b>signature on a promise</b>. When you build something yourself there’s no factory to sign, so the signature is
			yours.
		</p>
	</Callout>
	<Callout kind="warn">
		<p>
			Exempt doesn’t mean anything goes. Build, buy or change gear without the mark, and <b>you</b> take on its safety, its <Abbr t="EMC" /> and its spurious
			emissions. If you can’t vouch for an unmarked box yourself, keep it off the air.
		</p>
	</Callout>
	<Widget id="ce-sorter" title="Who vouches for it?" challenge="Sort all seven items, then name the CE mark’s three promises.">
		<CeSorter />
	</Widget>
	<Callout kind="ireland">
		<p>
			Ireland is in the <Abbr t="EU" />, so all radio transmitting equipment marketed or sold to the public here must carry <Abbr t="CE" /> marking. Not every <Abbr t="CEPT" /> country
			is in the <Abbr t="EU" />, so elsewhere in Europe the approval system may be different.
		</p>
	</Callout>
	<Drill title="The directive numbers" level="rabbit">
		<p>
			The Radio Equipment Directive is 2014/53/EU and the <Abbr t="EMC" /> Directive is 2014/30/EU: the year they were adopted and a running number. You won’t
			be asked for the numbers.
		</p>
	</Drill>
	<Check qid="li-ce-homebrew" />
</Block>

<Block id="inspector" title="Case files: put it all together" gist="Turn inspector: spot the one breach in each station’s case file, using every rule from this module." ref="§22">
	<p>
		Time to put on the inspector’s hat. Here are the Irish numbers from this module on one card. The exam loves them, and so does the case file
		below.
	</p>
	<table class="nums">
		<tbody>
			<tr><th>{IE.changeDays} days</th><td>to tell <Abbr t="ComReg" /> about any change to your details</td></tr>
			<tr><th>{IE.confirmYears} years</th><td>between confirmations of your details (the licence itself is for life)</td></tr>
			<tr><th>{IE.specialEventMonths} month</th><td>ahead: the latest time to apply for a special event call sign</td></tr>
			<tr><th>{IE.positionMinutes} minutes</th><td>longest gap between location reports on /M and /MM (plus start and end)</td></tr>
			<tr><th>/M</th><td>50 W; 4 m 25 W; 160 m above 1.850 MHz 10 W; 60 m 15 W <Abbr t="EIRP" />. Not in harbours or near airports.</td></tr>
			<tr><th>/MM</th><td>10 W, only on 80, 40, 20, 17, 15, 12, 10 m and 2 m. Skipper’s OK first. Position in the log.</td></tr>
			<tr><th><Abbr t="UTC" /></th><td>log times: the same as the Irish clock in winter, one hour less in summer</td></tr>
		</tbody>
	</table>
	<Widget id="station-inspector" title="Station inspector" challenge="Close all 8 cases with no more than 2 wrong accusations.">
		<StationInspector />
	</Widget>
	<Check qid="li-breach-spot" />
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
		display: block;
	}
	.fig :global(svg.narrow) {
		display: none;
	}
	@media (max-width: 640px) {
		.fig :global(svg.wide) {
			display: none;
		}
		.fig :global(svg.narrow) {
			display: block;
		}
	}
	.bands {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(6.4rem, 1fr));
		gap: 0.35rem;
		margin: 0.5rem 0 1rem;
	}
	.band {
		display: flex;
		flex-direction: column;
		padding: 0.3rem 0.5rem;
		border: 1px solid var(--line);
		border-radius: var(--radius-sm);
		background: var(--surface-2);
		font-size: 0.85rem;
	}
	.band .mono {
		color: var(--ink-2);
		font-size: 0.78rem;
	}
	.caps {
		font-size: 0.92rem;
	}
	.caps td,
	.caps th {
		text-align: left;
		vertical-align: top;
		padding: 0.3rem 0.6rem 0.3rem 0;
	}
	.caps td.mono {
		white-space: nowrap;
	}
	.mini {
		font-size: 0.88rem;
	}
	.mini td,
	.mini th {
		text-align: center;
		padding: 0.2rem 0.45rem;
	}
	.mm {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
		margin: 0.75rem 0;
	}
	.mm .card {
		padding: 0.7rem 0.9rem;
	}
	.mm p {
		margin: 0 0 0.3rem;
	}
	.ok-t {
		color: var(--ok);
	}
	.bad-t {
		color: var(--bad);
	}
	.nums th {
		text-align: left;
		white-space: nowrap;
		vertical-align: top;
		padding: 0.3rem 0.9rem 0.3rem 0;
		color: var(--accent-ink);
	}
	.nums td {
		padding: 0.3rem 0;
	}
	@media (max-width: 640px) {
		.mm {
			grid-template-columns: 1fr;
		}
	}
</style>
