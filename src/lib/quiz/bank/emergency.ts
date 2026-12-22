import { defineBank, choicesFrom } from './define';
import { HF_CENTRES, COA_BANDS, NO_COA_BANDS, R1_80M, ZONE_KHZ, zoneOf, mhz, PES, PRA, VES } from '../../content/data/emergency';
import { keyingChoiceSvg } from '../../content/data/emergency-figures';
import { IE_BANDS } from '../../content/data/bandplans';
import type { Rng } from '../rng';

const KEY3 = HF_CENTRES.filter((c) => c.key);
const k = (f: number) => Math.round(f * 1000);
const fmt = (kHz: number) => `${mhz(kHz / 1000)} MHz`;
const bandOrder = (names: string[]) => [...names].sort((a, b) => IE_BANDS.findIndex((x) => x.name === a) - IE_BANDS.findIndex((x) => x.name === b));
/** sort MHz strings by value, keeping the index of the correct one */
function ascending(choices: string[], correct = 0) {
	const key = choices[correct];
	const sorted = [...choices].sort((a, b) => parseFloat(a) - parseFloat(b));
	return { choices: sorted, correct: sorted.indexOf(key), keepOrder: true };
}

type Situation = { text: string; answer: 'mayday' | 'sos' | 'none'; why: string };
const SITUATIONS: Situation[] = [
	{
		text: 'Your kayak has capsized far out on a cold lake. Your friend can’t climb back in, and your phone is soaked. You have a waterproof 2 m handheld.',
		answer: 'mayday',
		why: 'A life is in grave and imminent danger and you are on voice, so the signal is MAYDAY.'
	},
	{
		text: 'Your climbing partner is hanging injured on a rope on a sea cliff, and there is no mobile coverage. You carry a 2 m handheld.',
		answer: 'mayday',
		why: 'A life is in grave and imminent danger and you are on voice, so the signal is MAYDAY.'
	},
	{
		text: 'Smoke is pouring into the cabin of your small boat at sea. There is no phone signal, and the radio’s microphone works.',
		answer: 'mayday',
		why: 'Fire at sea puts lives in grave and imminent danger. On voice, the signal is MAYDAY.'
	},
	{
		text: 'On an expedition far from help, your tent-mate has collapsed and is struggling to breathe. The satellite phone is dead and the HF radio’s microphone is broken, but its Morse key works.',
		answer: 'sos',
		why: 'A life is in danger and you can only send telegraphy, so the signal is SOS, sent as one unbroken pattern.'
	},
	{
		text: 'Your boat is sinking far from land. The microphone cable has snapped, but you can still send CW with the key.',
		answer: 'sos',
		why: 'Lives are in danger and CW is all you have, so you send SOS.'
	},
	{
		text: 'A gale has blown down your 20 m antenna. Nobody is hurt, but you’re annoyed.',
		answer: 'none',
		why: 'Damaged property is not grave and imminent danger to life. No distress signal.'
	},
	{
		text: 'You took a wrong turn on a well-marked forest trail on a sunny afternoon. You are warm, unhurt and your phone works.',
		answer: 'none',
		why: 'Nobody’s life is in danger, and you have a phone anyway. No distress signal.'
	},
	{
		text: 'A neighbour’s new garden lights are wiping out your reception on 40 m.',
		answer: 'none',
		why: 'Interference is a nuisance, not a danger to life. No distress signal.'
	}
];
const SIGNAL_CHOICES = ['Say MAYDAY', 'Send SOS by CW', 'Say “SOS” on voice', 'No distress signal: no life is in danger'];

/** a frequency string (MHz) a fixed number of kHz from a centre */
const off = (centre: number, d: number) => fmt(k(centre) + d);

export default defineBank('emergency', 'B3', [
	// ── SOS and MAYDAY ───────────────────────────────────────────────────
	{
		id: 'eg-sos-mode',
		type: 'gen',
		difficulty: 1,
		block: 'distress-signals',
		generate: (r: Rng) => {
			const voice = r.chance(0.5);
			const others = 'QUF is the Q-code that asks about a distress signal, not the signal itself, and PAN-PAN means “urgent” without grave and imminent danger to life.';
			return voice
				? {
						type: 'mc',
						prompt: 'Which is the <b>radiotelephony</b> distress signal?',
						choices: ['MAYDAY', 'SOS', 'QUF', 'PAN-PAN'],
						correct: 0,
						explain: `Radiotelephony means voice by radio, so the signal is the spoken word MAYDAY. SOS is the radiotelegraphy signal, sent in CW: tele<b>phone</b> = voice, tele<b>graph</b> = code. ${others}`
					}
				: {
						type: 'mc',
						prompt: 'Which is the <b>radiotelegraphy</b> distress signal, sent for example in CW?',
						choices: ['SOS', 'MAYDAY', 'QUF', 'PAN-PAN'],
						correct: 0,
						explain: `Radiotelegraphy means sending a code by radio, such as CW, so the signal is SOS. MAYDAY is the radiotelephony (voice) signal: tele<b>phone</b> = voice, tele<b>graph</b> = code. ${others}`
					};
		}
	},
	{
		id: 'eg-mayday-mode',
		type: 'mc',
		difficulty: 1,
		block: 'distress-signals',
		prompt: 'You are using voice, and someone’s life is in grave and imminent danger. Which distress signal do you send?',
		choices: ['MAYDAY', '“SOS”, spoken aloud', '“HELP”, said three times', 'QUF'],
		correct: 0,
		explain:
			'On voice (radiotelephony) the distress signal is MAYDAY. SOS is the radiotelegraphy (CW) signal: saying “SOS” on voice is wrong for the exam. “Help” is not the international signal, and QUF is a Q-code about distress signals.'
	},
	{
		id: 'eg-distress-when',
		type: 'mc',
		difficulty: 2,
		block: 'distress-signals',
		prompt: 'When may a distress signal be used?',
		choices: [
			'Only when there is grave and imminent danger to life',
			'When your station, car or property is seriously damaged in a storm',
			'When you need priority on a crowded frequency',
			'Whenever an emergency net is on the air'
		],
		correct: 0,
		explain:
			'Distress signals are kept for grave and imminent danger to life: serious, and happening now. Damaged property is not enough, a distress signal is never a way to jump the queue, and an emergency net running does not make your own traffic a distress call.'
	},
	{
		id: 'eg-sos-pattern',
		type: 'mc',
		difficulty: 2,
		block: 'distress-signals',
		prompt: 'How is SOS sent as a distress signal in CW?',
		choices: [
			'As one unbroken pattern: three short, three long, three short',
			'As three separate letters, with the normal gaps between them',
			'As three long, three short, three long, with no gaps',
			'As the spoken words “Sierra Oscar Sierra”'
		],
		correct: 0,
		explain:
			'SOS is sent as one continuous pattern, without the usual spaces between the letters: short-short-short, long-long-long, short-short-short. Three long, three short, three long has the two sizes swapped (that would be O-S-O), and phonetic words belong to voice, where the signal is MAYDAY anyway.'
	},
	{
		id: 'eg-sos-picture',
		type: 'mc',
		difficulty: 1,
		block: 'distress-signals',
		prompt: 'Each bar is the transmitter switched on: short bars are short pulses, long bars long ones. Which pattern is SOS, sent correctly as a distress signal?',
		choices: [keyingChoiceSvg('sos'), keyingChoiceSvg('spaced'), keyingChoiceSvg('oso'), keyingChoiceSvg('even')],
		correct: 0,
		explain:
			'SOS is three short, three long, three short, sent as one unbroken pattern with no extra gaps between the letters. The version with wider gaps is three separate letters; long-short-long has the two sizes swapped (that would be O-S-O); and short and long taking turns is a different rhythm altogether.'
	},
	{
		id: 'eg-signal-scenario',
		type: 'gen',
		difficulty: 2,
		block: 'distress-signals',
		generate: (r: Rng) => {
			const s = r.pick(SITUATIONS);
			const idx = { mayday: 0, sos: 1, none: 3 }[s.answer];
			return {
				type: 'mc',
				prompt: `${s.text} What should you transmit?`,
				choices: SIGNAL_CHOICES,
				correct: idx,
				keepOrder: true,
				explain: `${s.why} Remember: MAYDAY is for voice and SOS for telegraphy (CW), so saying “SOS” on voice is never the right answer. And a distress signal is only for grave and imminent danger to life.`
			};
		}
	},

	// ── if you hear a call for help ─────────────────────────────────────
	{
		id: 'eg-first-action',
		type: 'mc',
		difficulty: 1,
		block: 'hear-distress',
		prompt: 'You are in a contact. Your friend has just said “over” when you hear a faint “MAYDAY” on the frequency. What should you do first?',
		choices: ['Stop transmitting and listen', 'Reply to your friend first, then listen', 'Change frequency so you don’t interfere', 'Ask your friend to wait, then answer the MAYDAY'],
		correct: 0,
		explain:
			'Stop transmitting and listen: keep off the microphone button, even though it’s your turn. Your reply could cover the weak station; changing frequency abandons the call, and you might be the only one who heard it; answering straight away breaks the rule “don’t transmit until you’re sure you can help”.'
	},
	{
		id: 'eg-trigger-word',
		type: 'gen',
		difficulty: 1,
		block: 'hear-distress',
		generate: (r: Rng) => {
			const right = r.pick(['MAYDAY', 'SOS', 'QUF', '“emergency”', '“welfare traffic”']);
			// none of these asks you to stop: QRT (“stop sending”) and QRL (“frequency in use”) are left out on purpose
			const c = choicesFrom(r, right, ['QRZ?', 'QTH?', 'QSL?', 'QSY', '73', 'CQ DX', 'CQ contest']);
			return {
				type: 'mc',
				...c,
				prompt: 'Which of these, heard on the air, means you should stop transmitting and listen?',
				explain: `${right}. The list to know: “emergency”, “welfare traffic”, MAYDAY, SOS and QUF. Hearing any of them means stop transmitting and listen. The other choices are everyday operating shorthand, with no special priority.`
			};
		}
	},
	{
		id: 'eg-stay',
		type: 'mc',
		difficulty: 2,
		block: 'hear-distress',
		prompt: 'You have heard a distress call. When may you leave the frequency?',
		choices: [
			'When you’re sure you can’t help, or that someone else is helping',
			'As soon as the station in distress stops transmitting',
			'Only when the emergency services tell you that you may',
			'After ten minutes have passed with no further calls from the station'
		],
		correct: 0,
		explain:
			'Don’t leave until you are sure you can’t help, or that somebody else is helping. Silence from the station in distress doesn’t mean it’s over, and there is no fixed timer or permission from the emergency services in the rule.'
	},
	{
		id: 'eg-transmit',
		type: 'mc',
		difficulty: 2,
		block: 'hear-distress',
		prompt: 'You hear a distress call. When should you transmit on that frequency?',
		choices: ['Only when you are sure you can help', 'Straight away, so they know they’ve been heard', 'Never, under any circumstances', 'Once the other listening stations agree'],
		correct: 0,
		explain:
			'Don’t transmit before you are sure you can help. A well-meant “I hear you” can cover a station that really can help, or the person in distress giving their position. “Never” goes too far: a station that can help should.'
	},
	{
		id: 'eg-phone',
		type: 'mc',
		difficulty: 1,
		block: 'hear-distress',
		prompt: 'In Ireland, you have written down a distress call you heard. You aren’t trained and don’t know what else to do. What should you do with your notes?',
		choices: [
			'Phone 999 or 112 and pass them on',
			'Read them out on the frequency for anyone listening',
			'Keep them in your log in case someone asks',
			'Email them to ComReg, the regulator'
		],
		correct: 0,
		explain:
			'If you’re unsure what else to do, call 999 or 112 and pass on what you heard: the emergency services can act on it straight away. Reading notes out on air adds traffic, keeping them helps nobody, and ComReg is the regulator, not a rescue service.'
	},
	{
		id: 'eg-measures-order',
		type: 'order',
		difficulty: 2,
		block: 'hear-distress',
		prompt: 'You hear a distress call, and you can’t help on the air. Put these steps in order, first to last.',
		items: ['Stop transmitting and listen', 'Write down everything you can hear', 'Phone 999 or 112 and read your notes to them'],
		explain:
			'First silence (stop transmitting and listen), so you can hear the details; then notes (write it all down), so nothing is lost; then, since you don’t know what else to do with them, phone 999 or 112 and read out your notes: you can’t read out notes you haven’t written yet. All the while, stay on the frequency until you’re sure you can’t help, or someone else is helping.'
	},
	{
		id: 'eg-ncs-instruct',
		type: 'mc',
		difficulty: 1,
		block: 'hear-distress',
		prompt: 'During an emergency, a net control station says: “All other stations, please stand by.” You are not involved. What do you do?',
		choices: [
			'Stay off the air on that frequency, as asked',
			'Carry on: it only applies to the station in distress',
			'Move 1 kHz away and carry on quietly',
			'Ask net control to confirm who they are'
		],
		correct: 0,
		explain:
			'If a net control station gives you instructions, follow them. “All other stations” includes you; 1 kHz away you would still be on top of the net; and questioning net control on air only adds traffic.'
	},
	{
		id: 'eg-voice-sos-heard',
		type: 'mc',
		difficulty: 2,
		block: 'hear-distress',
		prompt: 'On a 2 m channel, a panicked voice shouts: “SOS! SOS! We need help!” What should you do?',
		choices: [
			'Treat it as real: stop, listen and note everything',
			'Ignore it: SOS only counts when it is sent by telegraphy (CW)',
			'Tell them on air to say MAYDAY instead',
			'Report them for misusing a distress signal'
		],
		correct: 0,
		explain:
			'For the exam, the voice distress signal is MAYDAY. But the person you hear may be untrained and terrified. Use common sense: anyone calling SOS, or using other words that show they need help, is asking for help. Treat it as real.'
	},
	{
		id: 'eg-distress-match',
		type: 'match',
		difficulty: 2,
		block: 'hear-distress',
		prompt: 'Match each item with what it is.',
		pairs: [
			['SOS', 'The radiotelegraphy (CW) distress signal'],
			['MAYDAY', 'The radiotelephony (voice) distress signal'],
			['QUF', 'Q-code: have you received the distress signal?'],
			['999 or 112', 'Numbers to phone in Ireland with what you heard']
		],
		explain:
			'SOS is for CW and MAYDAY for voice. QUF asks “Have you received the distress signal sent by …?” (without the question mark: “I have received it”). In Ireland, phone 999 or 112 to pass on what you heard if you don’t know what else to do.'
	},

	// ── emergency centres of activity ───────────────────────────────────
	{
		id: 'eg-coa-freq',
		type: 'gen',
		difficulty: 1,
		block: 'emergency-frequencies',
		generate: (r: Rng) => {
			// 80 m is asked in eg-coa-r1 (and in the band-plans bank), so this one asks 40 m or 20 m
			const c = r.pick(KEY3.filter((x) => x.band !== '80 m'));
			const wrong: Record<string, [number, string][]> = {
				'40 m': [
					[7.095, '7.095 MHz is the bottom edge of the zone (7.115 − 0.020), not the centre.'],
					[7.15, '7.150 MHz is half of 14.300 MHz, but the centres aren’t related that way.'],
					[7.16, '7.160 MHz borrows the digits of the 17 m centre, 18.160 MHz.']
				],
				'20 m': [
					[14.16, '14.160 MHz borrows the digits of the 17 m centre, 18.160 MHz.'],
					[14.23, '14.230 MHz is double the 40 m centre (2 × 7.115), but the centres aren’t related that way.'],
					[14.32, '14.320 MHz is the top edge of the zone (14.300 + 0.020), not the centre.']
				]
			};
			const w = wrong[c.band];
			return {
				type: 'mc',
				prompt: `In Ireland, which frequency is the emergency centre of activity on the <b>${c.band}</b> band?`,
				...ascending([`${mhz(c.f)} MHz`, ...w.map(([f]) => `${mhz(f)} MHz`)]),
				explain: `${mhz(c.f)} MHz. The three to memorise are 3.660 (80 m), 7.115 (40 m) and 14.300 MHz (20 m). ${w.map(([, why]) => why).join(' ')}`
			};
		}
	},
	{
		id: 'eg-coa-sets',
		type: 'gen',
		difficulty: 3,
		block: 'emergency-frequencies',
		generate: (r: Rng) => {
			const list = (names: string[]) => bandOrder(names).join(', ');
			// half the time ask the other way round: only bands *without* a centre
			const without = r.chance(0.5);
			const [good, bad] = without ? [NO_COA_BANDS, COA_BANDS] : [COA_BANDS, NO_COA_BANDS];
			const right = list(r.sample(good, 3));
			const culprits = r.sample(bad, 3);
			const wrong = culprits.map((odd) => {
				let s: string;
				do s = list([...r.sample(good, 2), odd]);
				while (s === right);
				return s;
			});
			const odd = bandOrder(culprits).join(', ');
			return {
				type: 'mc',
				prompt: without
					? 'In Ireland, which list contains <b>only</b> bands with <b>no</b> emergency centre of activity?'
					: 'In Ireland, which list contains <b>only</b> bands that have an emergency centre of activity?',
				choices: [right, ...wrong],
				correct: 0,
				explain: `${right}. Bands with an emergency centre: 80, 40, 20, 17 and 15 m on HF, plus 4 m, 2 m and 70 cm. There are none on 160, 60, 30, 12, 10 or 6 m. ${
					without ? `The other lists each slip in a band that does have one: ${odd}.` : `The other lists each slip in a band that has none: ${odd}.`
				}`
			};
		}
	},
	{
		id: 'eg-coa-doubt',
		type: 'mc',
		difficulty: 2,
		block: 'emergency-frequencies',
		prompt: 'You aren’t sure whether an emergency is going on. What does the guidance say about using an emergency centre of activity for an ordinary contact?',
		choices: [
			'If in doubt, keep off it unless you’re in an emergency or authorised',
			'Use it: centres of activity are not reserved, so doubt doesn’t matter',
			'Use it, but keep your power low so you can’t interfere',
			'Use it, but only for CW, which may go anywhere in a band'
		],
		correct: 0,
		explain:
			'Centres of activity aren’t reserved, but the advice is: if in doubt, avoid them unless you are in an emergency or authorised (in Ireland by ComReg or a group such as AREN). Low power still interferes, and even CW must keep off a centre that is in emergency use.'
	},
	{
		id: 'eg-coa-window',
		type: 'gen',
		difficulty: 2,
		block: 'emergency-frequencies',
		generate: (r: Rng) => {
			// 17 m and 15 m: the 80, 40 and 20 m zone sums are practised in the band-plans bank
			const c = r.pick(HF_CENTRES.filter((x) => !x.key));
			const z = zoneOf(c);
			const fits = (d: number) => k(c.f) + d >= k(c.lo) + 3 && k(c.f) + d <= k(c.hi) - 3;
			const inside = r.pick([-20, -15, -10, -5, 5, 10, 15, 20].filter(fits));
			// the 0.2 MHz unit slip, where it lands inside the band (on 17 m it never does)
			const slip = [-200, 200].find(fits);
			const outside = r.sample([-60, -50, -40, -30, -25, 25, 30, 40, 50, 60].filter(fits), 2);
			// on 17 m the band ends 8 kHz above the centre, so without this every wrong choice would sit below the right one
			const above = slip ? null : off(c.f, r.pick([30, 40]));
			const keyStr = off(c.f, inside);
			const all = [keyStr, ...outside.map((d) => off(c.f, d)), slip ? off(c.f, slip) : above!];
			const rawLo = k(c.f) - ZONE_KHZ;
			const rawHi = k(c.f) + ZONE_KHZ;
			const clipped = k(z.lo) > rawLo || k(z.hi) < rawHi;
			return {
				type: 'mc',
				prompt: `Ireland’s ${c.band} emergency centre of activity is <b>${mhz(c.f)} MHz</b>. Which of these frequencies is inside its emergency zone?`,
				...ascending(all),
				explain:
					`Emergency traffic may be anywhere within ±${ZONE_KHZ} kHz of the centre: ${mhz(c.f)} ± 0.020 MHz = ${mhz(rawLo / 1000)} to ${mhz(rawHi / 1000)} MHz.` +
					(clipped ? ` But the ${c.band} band stops at ${mhz(c.hi)} MHz, so only ${mhz(z.lo)}–${mhz(z.hi)} MHz of the zone is inside the band.` : '') +
					` ${keyStr} is ${Math.abs(inside)} kHz from the centre; the others are 25 kHz or more away${above ? ` (and ${above} is above the top of the band anyway)` : ''}.` +
					(slip ? ` ${off(c.f, slip)} would only count if you took 20 kHz as 0.2 MHz: it is 0.020 MHz.` : ' Careful with units: 20 kHz is 0.020 MHz, not 0.2 MHz.')
			};
		}
	},
	{
		id: 'eg-coa-clear',
		type: 'gen',
		difficulty: 3,
		block: 'emergency-frequencies',
		generate: (r: Rng) => {
			const c = r.pick(KEY3);
			const sign = c.band === '20 m' ? -1 : r.pick([-1, 1]);
			const good = sign * r.pick([25, 30, 35, 40, 45]);
			const near = -sign * r.pick([5, 10, 15]);
			const edge = sign > 0 ? k(c.hi) + 5 : k(c.lo) - 5;
			// 20 m: the band ends 50 kHz above the centre, so the out-of-band choice is just above 14.350
			const outside = c.band === '20 m' ? k(c.hi) + 5 : edge;
			const keyStr = off(c.f, good);
			return {
				type: 'mc',
				prompt: `A big storm is in the news and emergency nets are on the air. You want a CW chat on ${c.band}. Which frequency keeps you clear of Ireland’s ${c.band} emergency zone <i>and</i> inside the band (${mhz(c.lo)}–${mhz(c.hi)} MHz)?`,
				...ascending([keyStr, off(c.f, near), fmt(k(c.f)), fmt(outside)]),
				explain: `During a publicised emergency keep off the whole zone, ${mhz(c.f)} ± 0.020 MHz (${zoneOf(c).lo.toFixed(3)}–${zoneOf(c).hi.toFixed(3)} MHz), even with CW and even if it sounds quiet. ${keyStr} is ${Math.abs(good)} kHz from the centre: clear. ${off(c.f, near)} is only ${Math.abs(near)} kHz away, and ${fmt(outside)} is outside the band, where you may not transmit at all.`
			};
		}
	},
	{
		id: 'eg-coa-cw',
		type: 'mc',
		difficulty: 2,
		block: 'emergency-frequencies',
		prompt:
			'A storm emergency is in the news. A friend says: “CW may be used anywhere in a band, so I’ll have a CW chat on 14.290 MHz.” Is he right?',
		choices: [
			'No: even CW must keep off a centre of activity in emergency use',
			'Yes: CW is allowed anywhere in the band, so it’s fine',
			'Yes, as long as he keeps his power low',
			'Yes, because he is more than 2 kHz from 14.300 MHz'
		],
		correct: 0,
		explain:
			'CW may be used across a band except where nobody should transmit: beacon frequencies, and emergency centres of activity while they are in emergency use. 14.290 MHz is only 10 kHz below 14.300 MHz, well inside the ±20 kHz zone (14.280–14.320 MHz). Low power doesn’t make it right.'
	},
	{
		id: 'eg-coa-r1',
		type: 'mc',
		difficulty: 2,
		block: 'emergency-frequencies',
		prompt: 'The IARU Region 1 band plan for 80 m shows an emergency centre of activity at 3.760 MHz. Which 80 m centre should you use in Ireland?',
		choices: ['3.660 MHz', '3.760 MHz', 'Either: they mean the same', '3.710 MHz, halfway between them'],
		correct: 0,
		explain:
			'Each country may adjust the IARU plan for its own needs. Ireland’s 80 m and 40 m centres (3.660 and 7.115 MHz) differ from the Region 1 plan, so in Ireland use 3.660 MHz.'
	},

	// ── when the phones go down ─────────────────────────────────────────
	{
		id: 'eg-third-party',
		type: 'mc',
		difficulty: 2,
		block: 'emcomm',
		prompt: 'Under ITU rules, when may amateur stations carry international messages on behalf of third parties?',
		choices: [
			'In emergencies or disaster relief, where their administration allows it',
			'At any time, as long as nobody is paid anything for passing the message on',
			'At any time, as long as the message is short and personal',
			'Never: not even during an emergency or a disaster'
		],
		correct: 0,
		explain:
			'A third party is anyone who isn’t one of the licensed operators. The ITU allows international messages on their behalf only in emergencies or disaster relief, and each national administration decides whether that applies to its amateurs. “Never” goes too far; “any time” ignores the rule.'
	},
	{
		id: 'eg-comms-emergency',
		type: 'mc',
		difficulty: 1,
		block: 'emcomm',
		prompt: 'What is a communication emergency?',
		choices: [
			'A critical communication system fails, putting the public at risk',
			'Your own station breaks down in the middle of a contest',
			'A band closes suddenly because propagation is poor',
			'Two amateurs keep interfering with each other’s contacts'
		],
		correct: 0,
		explain:
			'A communication emergency exists when a critical communication system fails and the public is at risk: phones, mobile masts or an agency’s own radio. Your own broken station, a closed band or interference are nuisances, not public emergencies.'
	},
	{
		id: 'eg-emcomm-abbr',
		type: 'mc',
		difficulty: 1,
		block: 'emcomm',
		prompt: 'What does EMCOMM stand for?',
		choices: ['Emergency communications', 'Electromagnetic compatibility', 'Emergency commander', 'Emergency command centre'],
		correct: 0,
		explain:
			'EMCOMM is short for emergency communications, also called emergency telecommunications. Electromagnetic compatibility is EMC, a different topic: equipment working without interfering with each other.'
	},
	{
		id: 'eg-train-first',
		type: 'mc',
		difficulty: 2,
		block: 'emcomm',
		prompt: 'You’d like to help with radio in future emergencies. What is the best way to prepare?',
		choices: [
			'Join an approved emergency group and train with it',
			'Monitor the emergency frequencies and answer every call',
			'Buy a more powerful transmitter and a bigger antenna',
			'Head to the next incident with a handheld radio'
		],
		correct: 0,
		explain:
			'Join an approved emergency communications organisation (in Ireland, AREN) and train with it: agencies need operators they can count on, and that comes from training. Answering calls untrained can get in the way, gear matters less than skills, and you are not a first responder.'
	},
	{
		id: 'eg-offer-gear',
		type: 'mc',
		difficulty: 2,
		block: 'emcomm',
		prompt: 'You run a Winlink gateway (email over radio) but don’t want emergency traffic training. How can you still help?',
		choices: [
			'Offer it to an approved emergency group and keep it running',
			'You can’t: only trained operators may take part at all',
			'Pass emergency messages through it yourself when needed',
			'Switch it off during emergencies to keep the bands clear'
		],
		correct: 0,
		explain:
			'Owners of repeaters, gateways and similar equipment can offer them to an approved organisation without passing any traffic themselves. The trained operators use it; your part is having it ready when they call and keeping it running.'
	},
	{
		id: 'eg-aren',
		type: 'mc',
		difficulty: 1,
		block: 'emcomm',
		prompt: 'In Ireland, what is AREN?',
		choices: [
			'A volunteer radio emergency network approved by ComReg',
			'The government regulator for emergency radio',
			'One of the principal emergency services',
			'The international list of emergency frequencies'
		],
		correct: 0,
		explain:
			'AREN, the Amateur Radio Emergency Network, is a public service voluntary radio emergency network approved by ComReg and run by the IRTS. ComReg itself is the regulator, and the principal emergency services are the Garda, Ambulance and Fire Services and the Irish Coast Guard.'
	},

	// ── who you would be helping ────────────────────────────────────────
	{
		id: 'eg-served-agency',
		type: 'mc',
		difficulty: 1,
		block: 'served-agencies',
		prompt: 'In emergency communications, what is a served agency?',
		choices: [
			'Any organisation that may ask you for emergency communication help',
			'Only the police, fire and ambulance services',
			'The regulator that issued your amateur licence',
			'The radio club that runs the repeater you normally use for local contacts'
		],
		correct: 0,
		explain:
			'A served agency is any organisation that may request emergency communication help from you: blue-light services, the bigger response agencies, and voluntary services such as Civil Defence or the Red Cross. “Only police, fire and ambulance” is too narrow.'
	},
	{
		id: 'eg-pes',
		type: 'gen',
		difficulty: 1,
		block: 'served-agencies',
		generate: (r: Rng) => {
			const right = r.pick(PES);
			const c = choicesFrom(r, right, ['HSE', 'Local Authorities', 'Civil Defence', 'Irish Red Cross', 'RNLI', 'Mountain Rescue']);
			return {
				type: 'mc',
				...c,
				prompt: 'In Ireland, which of these is a principal emergency service (PES)?',
				explain: `${right}. The PES are An Garda Síochána, the Ambulance Service and the Fire Service, plus the Irish Coast Guard for emergencies at sea. The HSE and the Local Authorities are principal response agencies; Civil Defence, the Red Cross, the RNLI and Mountain Rescue are voluntary emergency services.`
			};
		}
	},
	{
		id: 'eg-pra',
		type: 'gen',
		difficulty: 3,
		block: 'served-agencies',
		generate: (r: Rng) => {
			const right = r.pick(PRA);
			const c = choicesFrom(r, right, ['Fire Service', 'Ambulance Service', 'Irish Coast Guard', 'Civil Defence', 'Irish Red Cross']);
			return {
				type: 'mc',
				...c,
				prompt: 'In Ireland, which of these is a principal response agency (PRA)?',
				explain: `${right}. The PRA are An Garda Síochána, the HSE and the Local Authorities. Careful: the Fire Service is run by a Local Authority, but the Fire Service itself is a principal emergency service, not a PRA. Civil Defence and the Red Cross are voluntary services.`
			};
		}
	},
	{
		id: 'eg-ves',
		type: 'gen',
		difficulty: 1,
		block: 'served-agencies',
		generate: (r: Rng) => {
			const right = r.pick(VES.map((v) => (v === 'Order of Malta' ? 'Order of Malta Ambulance Corps' : v)));
			const c = choicesFrom(r, right, ['An Garda Síochána', 'Fire Service', 'HSE', 'Irish Coast Guard', 'Local Authorities', 'Ambulance Service']);
			return {
				type: 'mc',
				...c,
				prompt: 'In Ireland, which of these is a voluntary emergency service (VES)?',
				explain: `${right}. Voluntary emergency services include Civil Defence, the Irish Red Cross, the RNLI, Mountain and Cave Rescue and the Order of Malta. Treat them as served agencies too. The Garda, Fire Service, Ambulance Service and Coast Guard are PES; the HSE and Local Authorities are PRA.`
			};
		}
	},
	{
		id: 'eg-fire-la',
		type: 'mc',
		difficulty: 2,
		block: 'served-agencies',
		prompt: 'In Ireland, the Fire Service is a principal emergency service. Which principal response agency runs it?',
		choices: ['The Local Authorities', 'An Garda Síochána', 'The HSE', 'The Irish Coast Guard'],
		correct: 0,
		explain:
			'The Fire Service is a Local Authority service. In a big emergency the whole organisation behind it, the council, helps to manage the consequences and co-ordinate with the other agencies. The Coast Guard is itself a PES, not a PRA.'
	},
	{
		id: 'eg-coast-guard',
		type: 'mc',
		difficulty: 2,
		block: 'served-agencies',
		prompt: 'In Ireland, which principal emergency service leads the response to maritime emergencies in Irish waters, harbours and along the coast?',
		choices: ['The Irish Coast Guard', 'The RNLI', 'An Garda Síochána', 'Civil Defence'],
		correct: 0,
		explain:
			'The Irish Coast Guard is the fourth principal emergency service: it starts, controls and co-ordinates the response to maritime emergencies. The RNLI’s lifeboat crews are volunteers, a voluntary emergency service, not a PES.'
	},

	// ── nets ────────────────────────────────────────────────────────────
	{
		id: 'eg-net-meaning',
		type: 'mc',
		difficulty: 1,
		block: 'nets',
		prompt: 'In emergency communications, what is a “net”?',
		choices: [
			'A network of stations working together, run by net control',
			'The internet connection that a gateway station uses to pass email',
			'A wire mesh that screens an antenna from interference',
			'The power left over after the losses in your cable'
		],
		correct: 0,
		explain:
			'Net is short for communications network: in an emergency, an emergency radio network. A net control station runs it and decides who transmits. How to run one is part of further training.'
	},
	{
		id: 'eg-everyday-vs',
		type: 'gen',
		difficulty: 2,
		block: 'nets',
		generate: (r: Rng) => {
			const right = r.pick([
				'Several nets running at once, around the clock',
				'Reaching one particular station quickly',
				'A portable station set up anywhere within minutes',
				'Dealing with several organisations in a short time',
				'Messages that must get through, because lives may depend on them'
			]);
			const c = choicesFrom(r, right, [
				'One relaxed net once an evening',
				'Contacting as many stations as possible for points',
				'Your home station, set up just how you like it',
				'One organiser in charge, as at a charity walk',
				'No pressure if a message doesn’t get through today'
			]);
			return {
				type: 'mc',
				...c,
				prompt: 'Which of these describes emergency communication rather than everyday amateur operating?',
				explain: `${right}. Emergencies bring several nets at once, several organisations, portable stations set up fast, and the need to reach specific stations quickly, as a team. Everyday radio is relaxed: one net, one organiser at a public event, your home station, contests for points.`
			};
		}
	},
	{
		id: 'eg-contest-vs',
		type: 'mc',
		difficulty: 2,
		block: 'nets',
		prompt: 'How is emergency operating different from contesting?',
		choices: [
			'You must reach specific stations quickly, working as a team',
			'You must contact as many stations as possible, as fast as you can',
			'Only CW may be used, because it gets through better',
			'The aim is to log as many different agencies as you can'
		],
		correct: 0,
		explain:
			'A contest is about many random contacts for points. Emergency communicators must reach particular stations quickly to pass important messages: teamwork, not competition. Collecting agencies for a tally is still contest thinking, and nothing limits emergency nets to CW.'
	},
	{
		id: 'eg-portable',
		type: 'mc',
		difficulty: 1,
		block: 'nets',
		prompt: 'Why must emergency stations be portable?',
		choices: [
			'They may need to be set up and working anywhere, very quickly',
			'Portable stations are allowed to use more power',
			'Home stations are banned during an emergency',
			'Portable antennas always have more gain than fixed antennas at home'
		],
		correct: 0,
		explain:
			'Unlike a home station, an emergency station may be needed at a shelter, a hospital or a hilltop, set up and working in a very short time. Being portable brings no extra power, and nothing bans home stations.'
	},
	{
		id: 'eg-ncs-role',
		type: 'mc',
		difficulty: 1,
		block: 'nets',
		prompt: 'On an emergency net, which station decides who transmits next?',
		choices: ['The net control station', 'The station with the strongest signal', 'Whichever station called first', 'The station nearest the incident'],
		correct: 0,
		explain:
			'The net control station (NCS) runs the net: it decides who transmits next, so stations don’t talk over each other. Signal strength, calling first or being close by gives no right to the frequency.'
	},

	// ── your role ───────────────────────────────────────────────────────
	{
		id: 'eg-role-true',
		type: 'gen',
		difficulty: 3,
		block: 'your-role',
		generate: (r: Rng) => {
			const right = r.pick([
				'You are not in charge: the agency says what it needs',
				'You have no authority to make demands on any agency',
				'You will rarely be the first to arrive at an incident',
				'You decide whether to take part at all'
			]);
			const c = choicesFrom(r, right, [
				'You may direct traffic and crowds at the scene',
				'You should fill any job the agency is short of',
				'You are one of the first responders at an incident',
				'You decide which of the agency’s messages matter most',
				'You may overrule the agency on how messages are sent'
			]);
			return {
				type: 'mc',
				...c,
				prompt: 'Which statement is true of you as a volunteer emergency communicator?',
				explain: `${right}. You are not a first responder, you have no authority, you can’t do it all, and you are not in charge. Just two choices are yours: whether to take part, and anything about your own health and safety. Everything else, the agency decides.`
			};
		}
	},
	{
		id: 'eg-any-means',
		type: 'mc',
		difficulty: 1,
		block: 'your-role',
		prompt:
			'A served agency needs a supply list at its headquarters. Your radio link keeps failing, and a courier is about to leave for headquarters. What do you do?',
		choices: [
			'Send the list with the courier',
			'Keep trying by radio: that’s your job',
			'Tell the agency delivery isn’t your job',
			'Turn up the power and keep calling'
		],
		correct: 0,
		explain:
			'Your job is the message, not the radio. Pick the quickest, surest way to get it there, and today that is the courier. More power doesn’t fix a failing link, and refusing makes you part of the problem.'
	},
	{
		id: 'eg-their-radio',
		type: 'mc',
		difficulty: 1,
		block: 'your-role',
		prompt: 'The agency you serve asks you to send its messages on its own radio system instead of your amateur station. What should you do?',
		choices: ['Use their system, as asked', 'Refuse: you only operate amateur radio', 'Insist on amateur radio: it’s more reliable', 'Send every message on both systems'],
		correct: 0,
		explain:
			'If the agency asks you to use its own radio system, use it: your skill as an operator works on any radio. Refusing or insisting puts your hobby before their needs, and sending everything twice doubles the traffic and causes confusion.'
	},
	{
		id: 'eg-employee',
		type: 'mc',
		difficulty: 2,
		block: 'your-role',
		prompt: 'Which attitude keeps a volunteer emergency communicator out of trouble?',
		choices: [
			'Act like an unpaid employee of the agency you serve',
			'Act as the agency’s communications manager',
			'Act as an independent observer who briefs the media',
			'Act as a first responder who happens to have radio skills'
		],
		correct: 0,
		explain:
			'Picture yourself as an unpaid employee of the agency: you take direction from it and work on its communication problems, without starting to run things or adding new problems. You are not in charge, and not a first responder.'
	},
	{
		id: 'eg-own-safety',
		type: 'mc',
		difficulty: 2,
		block: 'your-role',
		prompt: 'As a volunteer emergency communicator, which decisions are always yours to make?',
		choices: [
			'Whether to take part, and anything about your own health and safety',
			'Which of the agency’s messages are urgent and important enough to send first',
			'Where the agency should set up its rest centres and shelters',
			'Who else may work at the site, and what jobs they should do'
		],
		correct: 0,
		explain:
			'You have no authority over the agency or anyone else. Just two choices are always yours: whether to volunteer at all, and anything about your own health and safety, such as stopping to rest when you’re exhausted.'
	},
	{
		id: 'eg-short-staffed',
		type: 'mc',
		difficulty: 2,
		block: 'your-role',
		prompt: 'The rest centre you’re helping runs short of nurses. You have no medical training. What should you do?',
		choices: [
			'Stay at your communications post: that gap isn’t yours to fill',
			'Help with the patients anyway: any help is good help',
			'Leave your post to recruit nurses from your radio club',
			'Refuse to carry on until enough nurses have arrived'
		],
		correct: 0,
		explain:
			'You can’t do it all. A gap that needs training you don’t have, such as nursing, isn’t yours to fill: the agency needs you on the radio. (If you do have the right skills and the need is urgent, you may help out.) Leaving your post or refusing to work makes things worse.'
	},

	// ── one stormy night ────────────────────────────────────────────────
	{
		id: 'eg-scn-welfare',
		type: 'mc',
		difficulty: 3,
		block: 'on-air',
		prompt: 'Nothing is in the news. Before calling CQ on 7.112 MHz you listen, and hear: “…welfare traffic for the shelter…”. What should you do?',
		choices: [
			'Stop and listen: don’t call CQ on top of emergency traffic',
			'Call CQ: nobody said MAYDAY, so it doesn’t matter',
			'Move up 2 kHz and call CQ there instead',
			'Ask the other stations to move: you listened first'
		],
		correct: 0,
		explain:
			'“Welfare traffic” is on the list of words that mean stop transmitting and listen, MAYDAY or not. 2 kHz away is still on top of them, and emergency traffic always comes first. Notice too that 7.112 MHz is inside the 7.095–7.135 MHz zone round 7.115 MHz: even with nothing in the news, that is a place to listen very carefully before calling, or to avoid if in doubt.'
	},
	{
		id: 'eg-scn-sos-hill',
		type: 'mc',
		difficulty: 3,
		block: 'on-air',
		prompt:
			'In Ireland, you have no emergency training. On 2 m you hear a frightened voice: “SOS, my friend is hurt up on the mountain!” Nobody answers. What is the best thing to do?',
		choices: [
			'Note every detail, stay on the frequency and phone 999 or 112',
			'Ignore it: on voice, a real distress call says MAYDAY',
			'Drive into the mountains yourself to search for them',
			'Call CQ on the 2 m emergency channel to find a doctor'
		],
		correct: 0,
		explain:
			'Any cry for help counts, even “SOS” on voice. Write everything down, don’t leave while you might help, and since you can’t help directly, pass it on by phoning 999 or 112. You are not a first responder, and calling CQ adds traffic that could cover the caller.'
	},
	{
		id: 'eg-scn-ncs-coa',
		type: 'mc',
		difficulty: 3,
		block: 'on-air',
		prompt: 'A flood is in the news. On 3.660 MHz, net control asks: “Any station with traffic for Limerick?” You have none. What should you do?',
		choices: [
			'Stay silent and keep the frequency clear',
			'Check in to say that you have no traffic',
			'Call CQ on 3.670 MHz to find a station that has',
			'Offer to take over as net control for a while'
		],
		correct: 0,
		explain:
			'Net control wants one particular station: replies from everyone else only block the net. 3.670 MHz is inside the 3.640–3.680 MHz emergency zone, which must stay clear during a publicised emergency. Running a net takes training.'
	},
	{
		id: 'eg-scn-impede',
		type: 'mc',
		difficulty: 3,
		block: 'on-air',
		prompt: 'Which of these well-meant actions could get in the way of an emergency operation?',
		choices: [
			'Calling the emergency net to offer help, with no training',
			'Listening and writing down everything you hear',
			'Phoning 999 or 112 with the details of a call you heard',
			'Offering your repeater to an approved emergency group'
		],
		correct: 0,
		explain:
			'Wanting to help isn’t enough: calling an emergency net without training or useful information adds traffic and slows everyone down. Listening, taking notes, phoning 999 or 112 and offering equipment all help without getting in the way.'
	}
]);
