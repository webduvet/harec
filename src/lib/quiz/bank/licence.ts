import { defineBank, choicesFrom } from './define';
import {
	IE,
	EXAM_IE,
	MM_ALLOWED,
	MM_FORBIDDEN,
	addDays,
	addMonth,
	minusMonth,
	dateText,
	hhmm,
		minimalReports,
		LOG_FIELDS,
		type Ymd
	} from '../../content/data/licence-ie';

const CALL = 'EI2XKD';
/** approximate frequency of a band, for choices like "20 m (14 MHz)" */
const MHZ: Record<string, string> = {
	'160 m': '1.8 MHz',
	'80 m': '3.5 MHz',
	'60 m': '5.3 MHz',
	'40 m': '7 MHz',
	'30 m': '10 MHz',
	'20 m': '14 MHz',
	'17 m': '18 MHz',
	'15 m': '21 MHz',
	'12 m': '24.9 MHz',
	'10 m': '28 MHz',
	'6 m': '50 MHz',
	'4 m': '70 MHz',
	'2 m': '145 MHz',
	'70 cm': '435 MHz'
};
const withMhz = (b: string) => `${b} (${MHZ[b]})`;

type Fact = { text: string; why: string };
/** Situations that break the Irish rules for radio amateurs (one clear reason each). */
const BREACHES: Fact[] = [
	{ text: 'A licensee’s son, who has no licence, makes contacts from her station while she is at work.', why: 'without a licence you may operate only under the licensee’s direct supervision' },
	{ text: 'A car station signing /M transmits from a harbour quay.', why: 'land mobile stations may not be set up in a harbour, dock or estuary, or near an airport' },
	{ text: 'A land mobile (/M) station runs 50 W on the 4 m band.', why: 'the land mobile limit on 4 m is 25 W' },
	{ text: 'A maritime mobile (/MM) station calls on the 6 m band.', why: '/MM is not allowed on 6 m (50 MHz)' },
	{ text: 'A maritime mobile (/MM) station runs 25 W on 20 m.', why: 'the /MM limit is 10 W on every band it may use' },
	{ text: 'An operator on a friend’s boat starts transmitting before asking the owner.', why: 'the skipper’s or owner’s approval is needed first, in all cases' },
	{ text: 'A licensee moved house, station and all, six weeks ago and hasn’t told ComReg.', why: 'changes must reach ComReg within 28 days, and a new station address needs a licence amendment' },
	{ text: 'In July, a licensee writes his log times straight from the Irish clock.', why: 'log times must be in UTC, which is one hour behind the Irish clock in summer' },
	{ text: 'A walker on a hill signs her call sign with /P.', why: 'Irish rules have no /P: away from home, outside a vehicle or vessel, the plain call sign is used' },
	{ text: 'A club’s named licensee holds no amateur licence of their own.', why: 'the named licensee must hold their own licence and answer for all the club’s equipment' },
	{ text: 'A club applies for a special event call sign ten days before the event.', why: 'special event call signs must be applied for at least one month before' },
	{ text: 'During a two-hour contact, a /M operator gives his location only at the start.', why: 'the location is due at the start and end of each contact, and at least every 30 minutes' },
	{ text: 'A /MM operator keeps transmitting although it makes the ship’s own radio crackle.', why: 'if you interfere with the vessel’s radio you must stop until the cause is fixed' },
	{ text: 'A new amateur starts transmitting with only her exam certificate, before her licence is issued.', why: 'you may transmit only once ComReg has issued your licence and call sign' }
];
/** Situations that are allowed, including several that sound wrong but aren’t. */
const LEGAL: Fact[] = [
	{ text: 'A licensee’s log has no signal reports (RST) in it.', why: 'signal reports are a useful extra, not required' },
	{ text: 'A licensee doesn’t write unanswered CQ calls in the log.', why: 'unanswered calls no longer need logging' },
	{ text: 'A short-wave listener with no licence makes contacts while the licensee sits beside him.', why: 'that is direct supervision, and the guest needs no licence' },
	{ text: 'A walker on a hill uses her plain call sign, with no suffix.', why: 'away from home, outside a vehicle or vessel, the plain call sign is right' },
	{ text: 'A licensee uses a transmitter he built himself, with no CE mark on it.', why: 'licensed amateurs may build and use their own equipment' },
	{ text: 'A licensee writes her power in the log in dBW instead of watts.', why: 'the log may give power in W or in dBW' },
	{ text: 'A land mobile (/M) station runs 50 W on 2 m.', why: '50 W is the land mobile limit on 2 m' },
	{ text: 'A /MM station on a lake runs 10 W on 2 m, with the boat owner’s OK.', why: 'lakes count, 2 m is allowed for /MM, 10 W is the limit and the owner agreed' },
	{ text: 'A licensee staying at a holiday cottage uses her plain call sign.', why: 'operating away from your station address uses the plain call sign' },
	{ text: 'A Class 2 licensee uses exactly the same bands and powers as a Class 1 licensee.', why: 'both classes have the same rights; only the call sign differs' },
	{ text: 'A licensee updates her email address on eLicensing the day after it changes.', why: 'changes must be reported as soon as they happen, and within 28 days at the latest' },
	{ text: 'A /MM station transmits from a boat moored in a harbour, with the owner’s OK.', why: 'the harbour ban is for land mobile; on water the owner’s approval is what counts' },
	{ text: 'A December log shows the same times as the Irish clock.', why: 'Irish winter time is UTC' },
	{ text: 'A licensee uses his shop-bought rig after modifying its output stage himself.', why: 'equipment modified by a licensed amateur needs no new CE testing; he now answers for it' }
];

export default defineBank('licence', 'B10', [
	// ── getting-licensed ─────────────────────────────────────────────────
	{
		id: 'li-exam-pass-rule',
		type: 'gen',
		difficulty: 2,
		block: 'getting-licensed',
		generate: (r) => {
			const [a, b] = r.pick<[number, number]>([
				[25, 17],
				[30, 16],
				[17, 29],
				[16, 24],
				[18, 18],
				[20, 19],
				[26, 18],
				[18, 25]
			]);
			const need = EXAM_IE.passPerPart;
			const pass = a >= need && b >= need;
			const failed = a < need ? 'A' : 'B';
			const pct = Math.round(((a + b) / EXAM_IE.questions) * 100);
			const prompt = `In the Irish HAREC exam, a candidate scores <b>${a}/30</b> in part A (technical) and <b>${b}/30</b> in part B (rules and operating). What is the result?`;
			const work = `The pass mark is 60 % in <b>each</b> part: ${need} of 30. Part A: ${a} ${a >= need ? '✓' : '✗'}. Part B: ${b} ${b >= need ? '✓' : '✗'}.`;
			if (!pass)
				return {
					type: 'mc',
					prompt,
					choices: [
						'Fail: the whole exam is sat again',
						`Pass: ${a + b} out of 60 is over 60 %`,
						`Fail, but only part ${failed} is sat again`,
						'Pass, but only with a restricted licence'
					],
					correct: 0,
					explain: `${work} The total (${a + b}/60 = ${pct} %) doesn’t matter: each part must be passed on its own. Fail one and you re-sit the whole exam: no partial credit, and no restricted licence.`
				};
			return {
				type: 'mc',
				prompt,
				choices: [
					'Pass: both parts have at least 18 out of 30',
					'Fail: each part needs 21 out of 30 (70 %)',
					'Fail: a Morse test must be passed as well',
					'Fail: the total must be at least 45 out of 60'
				],
				correct: 0,
				explain: `${work} Both parts are passed, so the exam is passed. 18/30 is exactly 60 %. No Morse test is needed for a licence (Morse only gives a Class 1 call sign).`
			};
		}
	},
	{
		id: 'li-order-licensing',
		type: 'order',
		difficulty: 2,
		block: 'getting-licensed',
		prompt: 'Put the steps to becoming an Irish radio amateur in order, first step first.',
		items: [
			'Pass both parts of the HAREC exam',
			'Receive your HAREC certificate from ComReg',
			'Apply for a licence on ComReg’s eLicensing website',
			'Your licence and call sign are issued',
			'Confirm your details to ComReg five years later'
		],
		explain:
			'Exam first, then the certificate that proves you passed. With it you apply on eLicensing; the licence arrives with your call sign, and only then may you transmit. Every 5 years after that you confirm your details.'
	},
	{
		id: 'li-who-issues',
		type: 'match',
		difficulty: 1,
		block: 'getting-licensed',
		prompt: 'Match each organisation or website with its job.',
		pairs: [
			['IRTS', 'Runs the HAREC exam and the Morse test in Ireland'],
			['ComReg', 'Issues the HAREC certificate and the licence'],
			['eLicensing', 'The website where you apply and update your details'],
			['CEPT', 'Sets the HAREC standard shared across Europe']
		],
		explain:
			'The IRTS (the national society) runs the exam sittings on ComReg’s behalf. ComReg, the regulator, issues the certificate and the licence, through its eLicensing website. CEPT, the European conference of regulators, defines the HAREC standard.'
	},
	{
		id: 'li-class-1-2',
		type: 'mc',
		difficulty: 2,
		block: 'getting-licensed',
		prompt: 'What is the difference between an Irish Class 1 and a Class 2 amateur licence?',
		choices: [
			'Class 1 shows Morse skill and gets a shorter call sign; rights are equal',
			'Class 1 holders may use more power and more bands than Class 2 holders',
			'Class 2 holders may use only the 2 m and 70 cm bands, at lower power',
			'Only a Class 1 licence is recognised when you operate in other CEPT countries'
		],
		correct: 0,
		explain:
			'Both classes have the same rights in Ireland, and both are CEPT licences. Class 1 needs evidence of Morse skill (the IRTS runs the test) and comes with a shorter call sign. Some countries have lower licence tiers with fewer bands, but Ireland’s two classes are not like that.'
	},
	{
		id: 'li-foreign-harec',
		type: 'mc',
		difficulty: 2,
		block: 'getting-licensed',
		prompt: 'Lena passed a HAREC exam in Germany and has now moved to Ireland for good. How can she get an Irish licence?',
		choices: [
			'Apply to ComReg with her German HAREC certificate',
			'She must first pass the Irish exam',
			'She needs none: she can keep using her German call sign for as long as she lives here',
			'She must first pass a Morse test'
		],
		correct: 0,
		explain:
			'HAREC is a shared CEPT standard: a certificate from another CEPT country is accepted, so she applies on eLicensing. Her German licence covers only short visits abroad, not living here. Morse is never needed for a licence.'
	},
	{
		id: 'li-non-resident',
		type: 'mc',
		difficulty: 3,
		block: 'getting-licensed',
		prompt: 'Seán lives in Belfast, in Northern Ireland, and passes the HAREC exam in Dublin. Which is true?',
		choices: [
			'He gets a HAREC, which Ofcom accepts for a UK licence',
			'ComReg licenses his station in Belfast',
			'He could not sit the exam: only people living in Ireland may',
			'His new Irish call sign also covers his home station in Belfast'
		],
		correct: 0,
		explain:
			'Anyone may sit the exam, wherever they live, and ComReg issues them a HAREC. But ComReg licenses only stations at Irish addresses, and Northern Ireland is in the UK, so Seán takes his HAREC to Ofcom for a UK licence.'
	},

	// ── rulebook ─────────────────────────────────────────────────────────
	{
		id: 'li-guidelines-binding',
		type: 'mc',
		difficulty: 1,
		block: 'rulebook',
		prompt: 'How binding are ComReg’s Amateur Station Licence Guidelines (document 09/45) on an Irish licensee?',
		choices: [
			'You must comply with them, in their latest revision',
			'They are advice: following them is voluntary',
			'You follow the revision that was in force on the day you were licensed',
			'They apply only to club stations'
		],
		correct: 0,
		explain:
			'The Regulations make the guidelines legally binding, and you must know and follow the most recent revision, so keep an eye on ComReg’s publications. There is no “grandfathering” of an older version.'
	},
	{
		id: 'li-other-laws',
		type: 'mc',
		difficulty: 2,
		block: 'rulebook',
		prompt: 'You want to put up a tall antenna mast in your garden. Does your amateur licence decide whether you may?',
		choices: [
			'No: planning, electrical and safety rules apply to you like anyone else',
			'Yes: an amateur licence overrides planning rules for antennas',
			'Yes: licensed amateurs are exempt from electrical and safety rules',
			'No, but the other rules only matter if a neighbour complains'
		],
		correct: 0,
		explain:
			'The licence and the guidelines cover your radio station. They don’t exempt you from any other law: planning permission, electrical and safety rules still apply, complaint or no complaint.'
	},
	{
		id: 'li-licence-holder',
		type: 'mc',
		difficulty: 1,
		block: 'rulebook',
		prompt: 'An Irish amateur station licence is issued to:',
		choices: [
			'A person (the licensee), for the addresses it lists',
			'A radio, and so to whoever happens to be using it',
			'A house, and so to whoever lives at that address',
			'A family: every member of the household at that address'
		],
		correct: 0,
		explain:
			'The licence belongs to a person. It lists the address (with GPS coordinates) of each station they keep. Other people may use the station only while the licensee directly supervises them.'
	},

	// ── licence-life ─────────────────────────────────────────────────────
	{
		id: 'li-apply-where',
		type: 'mc',
		difficulty: 1,
		block: 'licence-life',
		prompt: 'Where do you apply for a new Irish amateur licence, or for a change to one?',
		choices: ['On ComReg’s eLicensing website', 'At the IRTS exam board', 'At your local Garda station', 'At the ITU headquarters in Geneva'],
		correct: 0,
		explain:
			'All new applications and amendments go through ComReg’s eLicensing website. The IRTS runs the exam sittings but doesn’t issue licences; the ITU sets worldwide rules but licenses no one.'
	},
	{
		id: 'li-duration',
		type: 'mc',
		difficulty: 1,
		block: 'licence-life',
		prompt: 'How long does an Irish amateur station licence (not a temporary one) last?',
		choices: [
			'For life, confirming your details every 5 years',
			'One year, then you renew it and pay the fee again',
			'Five years, after which you must sit the exam again',
			'Ten years, then it must be renewed online'
		],
		correct: 0,
		explain: 'Irish amateur licences are issued for the licensee’s lifetime. Every 5 years you confirm on eLicensing that your details are still correct. There is no re-sit.'
	},
	{
		id: 'li-confirm-year',
		type: 'gen',
		difficulty: 2,
		block: 'licence-life',
		generate: (r) => {
			const y = r.int(2016, 2025);
			const name = r.pick(['Niamh', 'Darragh', 'Aoife', 'Cian', 'Saoirse', 'Oisín']);
			const second = r.chance(0.4);
			const ans = y + (second ? 2 : 1) * IE.confirmYears;
			return {
				type: 'mc',
				prompt: `${name}’s Irish amateur licence was issued in ${y}. In which year is the <b>${second ? 'second' : 'first'}</b> confirmation of the licence details due?`,
				choices: [
					String(ans),
					String(second ? y + 2 : y + 1),
					String(second ? y + IE.confirmYears : y + 2 * IE.confirmYears),
					'Never: a lifetime licence needs no check-ins'
				],
				correct: 0,
				explain: `Every ${IE.confirmYears} years: ${y} + ${IE.confirmYears} = ${y + 5}${second ? `, then ${y + 5} + 5 = ${ans}` : ''}. The licence lasts for life, but the check-ins still happen. There is no yearly renewal.`
			};
		}
	},
	{
		id: 'li-28-days',
		type: 'gen',
		difficulty: 2,
		block: 'licence-life',
		generate: (r) => {
			// February is left out: in 2027 it has exactly 28 days, so "28 days" and "a month" would be the same date
			const m = r.pick([1, 3, 4, 5, 6, 7, 8, 9, 10]);
			const d: Ymd = { y: 2027, m, d: r.int(2, 28) };
			const what = r.pick(['you move house, taking your station with you', 'your phone number changes', 'your email address changes', 'your postal address changes']);
			const last = addDays(d, IE.changeDays);
			return {
				type: 'mc',
				prompt: `On ${dateText(d)} ${what}. What is the <b>last</b> day by which ComReg must know?`,
				choices: [dateText(last), dateText(addMonth(d)), dateText(addDays(d, 7)), 'At the next 5-year confirmation'],
				correct: 0,
				explain: `Tell ComReg as soon as a change happens, and no later than ${IE.changeDays} days after: ${dateText(d, false)} + ${IE.changeDays} days = ${dateText(last)}. Careful: 28 days is four weeks, shorter than a calendar month (${dateText(addMonth(d))} would be too late). It can’t wait for the 5-year confirmation.`
			};
		}
	},
	{
		id: 'li-address-change',
		type: 'mc',
		difficulty: 2,
		block: 'licence-life',
		prompt: 'You move house and take your station with you. What does your Irish licence require?',
		choices: [
			'A licence amendment on eLicensing, within 28 days of the move',
			'A note of the new address in your logbook',
			'Nothing until your next 5-year confirmation of details',
			'A new exam, because the licence was tied to the old address'
		],
		correct: 0,
		explain:
			'The licence lists your station address, so a new address means the licence must be amended, on eLicensing, as soon as possible and at the latest 28 days after the change. Your exam pass stays valid.'
	},
	{
		id: 'li-end-licence',
		type: 'match',
		difficulty: 2,
		block: 'licence-life',
		prompt: 'Match each situation with what happens to an Irish amateur licence.',
		pairs: [
			['You ask ComReg in writing to end it', 'The licence is cancelled'],
			['Serious or repeated breaches of the conditions', 'ComReg may suspend or revoke it'],
			['Fees paid before a cancellation or revocation', 'Not refunded'],
			['Every five years', 'You confirm your details are correct']
		],
		explain:
			'Cancellation is your choice, made in writing. Suspension or revocation is ComReg’s response to serious or repeated non-compliance. Either way, fees are not refunded. While the licence lasts, you confirm your details every 5 years.'
	},

	// ── sharing ──────────────────────────────────────────────────────────
	{
		id: 'li-supervision',
		type: 'mc',
		difficulty: 1,
		block: 'sharing',
		prompt: 'Under Irish rules, may a person with no amateur licence transmit using your station?',
		choices: [
			'Yes, but only while you directly supervise them',
			'No, never: only licensed amateurs may transmit',
			'Only once they have booked a place in the exam',
			'Yes, at any time, if you give them written permission'
		],
		correct: 0,
		explain:
			'Anyone may operate your station while you, the licensee, directly supervise them: you are there and in control. They need no licence. Permission on paper is not supervision.'
	},
	{
		id: 'li-supervision-case',
		type: 'gen',
		difficulty: 3,
		block: 'sharing',
		generate: (r) => {
			const [text, ok] = r.pick<[string, boolean]>([
				['Your cousin, who has no licence, makes contacts from your station while you sit beside her.', true],
				['A short-wave listener uses your station while you are at work. You left him a signed note giving permission.', false],
				['Your daughter, who has no licence, uses your station late at night while you are asleep upstairs.', false],
				['A student preparing for the exam calls CQ from your station, with you right beside him.', true],
				['A neighbour with no licence uses your station while you are out walking the dog.', false],
				['At a club open day, a visitor with no licence talks on the air from your station while you guide her.', true]
			]);
			const choices = [
				'Allowed: you are there, directly supervising',
				'Not allowed: you are not there to supervise',
				'Not allowed: unlicensed people may never transmit',
				'Allowed: your permission is all that counts'
			];
			return {
				type: 'mc',
				prompt: `Under Irish rules, is this allowed? ${text}`,
				choices,
				correct: ok ? 0 : 1,
				keepOrder: true,
				explain: ok
					? 'Allowed. An unlicensed person may operate your station under your direct supervision, and needs no licence. Your being there is what makes it legal, not just your permission.'
					: 'Not allowed. Unlicensed people may operate only under the licensee’s direct supervision. Permission, a note or being somewhere else in the house is not supervision. They don’t need their own licence when you are there.'
			};
		}
	},
	{
		id: 'li-club-rights',
		type: 'mc',
		difficulty: 2,
		block: 'sharing',
		prompt: 'An Irish club licence is issued in the name of one member, the named licensee. Who holds the rights to the club call sign?',
		choices: ['The club itself', 'The named licensee, who keeps it if they leave the club', 'Whichever member uses it most', 'The IRTS'],
		correct: 0,
		explain:
			'The licence is in the named licensee’s name, but its rights, including call signs and any frequencies, vest in the club. If the named licensee steps down, the call sign stays with the club.'
	},
	{
		id: 'li-club-holder',
		type: 'mc',
		difficulty: 1,
		block: 'sharing',
		prompt: 'What must the named licensee of an Irish club licence do?',
		choices: [
			'Hold their own licence and answer for all the club’s radio gear',
			'Be the club chairperson and sign every page of the club logbook',
			'Pay the club’s licence fee, though they need no licence of their own',
			'Be the member who has held a licence the longest'
		],
		correct: 0,
		explain:
			'The named licensee must hold a valid amateur licence in their own name, and agree to be responsible for the operation of all radio equipment used under the club licence. Their role in the club doesn’t matter.'
	},
	{
		id: 'li-special-event',
		type: 'gen',
		difficulty: 2,
		block: 'sharing',
		generate: (r) => {
			const ev: Ymd = { y: 2027, m: r.int(3, 11), d: r.int(5, 28) };
			const club = r.chance(0.6);
			const what = club ? r.pick(['a festival', 'a lighthouse weekend', 'a club anniversary', 'a scout jamboree']) : r.pick(['a village festival', 'a school science week', 'a town’s 800th birthday']);
			const who = club ? 'A radio club wants' : 'Ciara, a licensed amateur, wants';
			const by = minusMonth(ev);
			return {
				type: 'mc',
				prompt: `${who} a special event call sign for ${what} starting on ${dateText(ev)}. By when must the application be made on eLicensing, at the latest?`,
				choices: [dateText(by), dateText(addDays(ev, -7)), dateText(addDays(ev, -1)), 'No need to apply: you choose your own special call sign'],
				correct: 0,
				explain: `Apply at least one month before the event: ${dateText(ev)} − 1 month = ${dateText(by)}. A week or a day is far too late. Clubs and individual licensees can both get one, but always from ComReg, and only for a short time: from a couple of days up to a year.`
			};
		}
	},

	// ── land-mobile ──────────────────────────────────────────────────────
	{
		id: 'li-m-when',
		type: 'gen',
		difficulty: 2,
		block: 'land-mobile',
		generate: (r) => {
			const [text, suf] = r.pick<[string, string]>([
				['Your radio is installed in the family car, and you call while it is moving.', '/M'],
				['Your radio is installed in your car, which is parked in a lay-by.', '/M'],
				['You walk along a beach with a handheld radio.', ''],
				['You set up a radio in a tent in a field.', ''],
				['You operate your own radio from your family’s holiday home.', ''],
				['You climb a hill and call from the summit with a handheld.', '']
			]);
			const choices = [CALL, `${CALL}/M`, `${CALL}/P`, `${CALL}/MM`];
			return {
				type: 'mc',
				prompt: `Your call sign is ${CALL}. Which call sign do Irish rules have you use? ${text}`,
				choices,
				correct: suf ? 1 : 0,
				keepOrder: true,
				explain: suf
					? '/M is for a station installed in a land vehicle, moving or parked. /MM is only for water, and Irish rules have no /P.'
					: '/M is only for a station installed in a land vehicle: not for walking, a field or another house. Irish rules have no /P, so away from home you use your plain call sign.'
			};
		}
	},
	{
		id: 'li-m-power',
		type: 'gen',
		difficulty: 2,
		block: 'land-mobile',
		generate: (r) => {
			const [label, cap] = r.pick<[string, number]>([
				['2 m (145 MHz)', 50],
				['80 m (3.5 MHz)', 50],
				['20 m (14 MHz)', 50],
				['10 m (28 MHz)', 50],
				['160 m, on 1.83 MHz', 50],
				['4 m (70 MHz)', 25],
				['4 m (70 MHz)', 25],
				['160 m, on 1.9 MHz', 10]
			]);
			const why =
				cap === 25
					? '4 m has its own, lower land mobile limit: 25 W (14 dBW).'
					: cap === 10
						? 'The part of 160 m from 1.850 to 2.000 MHz is limited to 10 W (10 dBW) for everyone, home stations too, so a mobile can’t use more.'
						: 'The general land mobile limit is 50 W (17 dBW).';
			return {
				type: 'numeric',
				prompt: `Under Irish licence conditions, what is the most power a land mobile (/M) station may use on ${label}? Answer in W.`,
				answer: cap,
				unit: 'W',
				tolerance: 0,
				distractors: cap === 50 ? [25, 10, 100] : cap === 25 ? [50, 10, 100] : [50, 25, 15],
				explain: `${why} The exceptions to the 50 W rule: 4 m 25 W, the upper part of 160 m 10 W, 60 m 15 W EIRP. On water (/MM) it is 10 W.`
			};
		}
	},
	{
		id: 'li-m-position',
		type: 'gen',
		difficulty: 3,
		block: 'land-mobile',
		generate: (r) => {
			const L = r.pick([20, 25, 45, 50, 75, 80, 100]);
			const ans = minimalReports({ call: '', start: 0, end: L });
			const times = [0];
			for (let t = IE.positionMinutes; t < L; t += IE.positionMinutes) times.push(t);
			times.push(L);
			const wrong = [...new Set([2, Math.ceil(L / 30), 1 + Math.floor(L / 30), ans + 1, ans + 2, ans - 1])].filter((x) => x > 0 && x !== ans);
			return {
				type: 'numeric',
				prompt: `You are operating /M from a moving car. Take the rule as: give your location at the start of a contact, at its end, and never go more than ${IE.positionMinutes} minutes without giving it. One contact lasts ${L} minutes. What is the smallest number of times you give your location during it?`,
				answer: ans,
				unit: '',
				tolerance: 0,
				distractors: wrong.slice(0, 4),
				explain: `Your location is due at the start and the end of each contact, and never more than 30 minutes apart. For ${L} minutes: at ${times.join(', ')} minutes = ${ans} times. Rounding down, or forgetting the start, gives too few.`
			};
		}
	},
	{
		id: 'li-m-forbidden',
		type: 'gen',
		difficulty: 1,
		block: 'land-mobile',
		generate: (r) => {
			const no = r.pick(['On a harbour quay', 'In a dock area', 'Next to an airport', 'Beside a radio-navigation installation', 'In an estuary']);
			return {
				type: 'mc',
				prompt: 'Where may you <b>NOT</b> set up a land mobile (/M) station under Irish rules?',
				...choicesFrom(r, no, ['In a motorway lay-by', 'In a supermarket car park', 'On a forest road', 'In a city-centre car park', 'On a mountain pass', 'On a farm track']),
				explain: `${no}: no land mobile station may be set up in an estuary, dock or harbour, or near an airport or a radio-navigation installation. These places are busy with radio systems that keep ships and aircraft safe. Anywhere else a car may go is fine.`
			};
		}
	},
	{
		id: 'li-no-p',
		type: 'mc',
		difficulty: 1,
		block: 'land-mobile',
		prompt: 'You hear an Irish station signing EI…/P from a hilltop. What do the Irish rules say about the /P suffix?',
		choices: [
			'There is no /P: use the plain call sign',
			'/P is required whenever you operate away from home',
			'/P is optional: you may add it or leave it out',
			'/P is used only above 30 MHz'
		],
		correct: 0,
		explain:
			'Irish rules have no /P suffix at all. You may still hear it on the air, out of old habit or from visitors whose home rules use it. In Ireland: /M in a land vehicle, /MM on water, and your plain call sign anywhere else.'
	},

	// ── maritime-mobile ──────────────────────────────────────────────────
	{
		id: 'li-mm-where',
		type: 'mc',
		difficulty: 1,
		block: 'maritime-mobile',
		prompt: 'You operate a handheld radio from a canoe on a river. Which suffix do Irish rules require?',
		choices: ['/MM', 'None: maritime mobile only means at sea', '/M', '/P'],
		correct: 0,
		explain: 'Any water counts as maritime mobile: the sea, a river, a canal or a lake. So the suffix is /MM, and all the maritime rules apply (owner’s approval, allowed bands, 10 W).'
	},
	{
		id: 'li-mm-bands',
		type: 'gen',
		difficulty: 2,
		block: 'maritime-mobile',
		generate: (r) => {
			const ok = r.pick(MM_ALLOWED);
			return {
				type: 'mc',
				prompt: 'Which of these bands may an Irish maritime mobile (/MM) station use?',
				...choicesFrom(r, withMhz(ok), MM_FORBIDDEN.map(withMhz)),
				explain: `${withMhz(ok)} is allowed. /MM may use 80, 40, 20, 17, 15, 12 and 10 m, plus 2 m. Not allowed: 160 m, 60 m, 30 m, 6 m, 4 m and 70 cm. So not every band from 80 m to 10 m is open, and of 6 m, 4 m, 2 m and 70 cm only 2 m is.`
			};
		}
	},
	{
		id: 'li-mm-power',
		type: 'gen',
		difficulty: 1,
		block: 'maritime-mobile',
		generate: (r) => {
			const b = r.pick(MM_ALLOWED);
			return {
				type: 'numeric',
				prompt: `Under Irish licence conditions, what is the most power a maritime mobile (/MM) station may use on ${withMhz(b)}? Answer in W.`,
				answer: IE.mmCapW,
				unit: 'W',
				tolerance: 0,
				distractors: [50, 25, 100],
				explain: `On water the limit is ${IE.mmCapW} W (10 dBW) on every band /MM may use. 50 W is the land mobile (/M) limit, and 25 W the land mobile limit on 4 m.`
			};
		}
	},
	{
		id: 'li-mm-ship-rules',
		type: 'gen',
		difficulty: 2,
		block: 'maritime-mobile',
		generate: (r) => {
			const right = r.pick([
				'You need the skipper’s or owner’s OK, even in a harbour',
				'If you upset the vessel’s own radio, you stop until it is fixed',
				'You never send messages the vessel’s own radio would handle',
				'You give your position at the start, at the end and every 30 minutes',
				'Your position goes into your log for every contact'
			]);
			return {
				type: 'mc',
				prompt: 'Which of these is a rule for an Irish maritime mobile (/MM) station?',
				...choicesFrom(r, right, [
					'No permission is needed while the boat is moored in a harbour',
					'You may pass the vessel’s routine messages, to save it radio fees',
					'If you upset the vessel’s radio, you carry on at lower power',
					'You give your position once a day, when you first switch on',
					'You may use up to 50 W on any band, as a land mobile may',
					'Your position is never written in the log, only said on the air'
				]),
				explain: `True: ${right.charAt(0).toLowerCase() + right.slice(1)}. On board you are the skipper’s guest: their approval first, every time; the ship’s radio comes first; position at start, end and every 30 minutes, and in the log; 10 W on the allowed bands.`
			};
		}
	},
	{
		id: 'li-mm-law',
		type: 'mc',
		difficulty: 3,
		block: 'maritime-mobile',
		prompt: 'An Irish licensee operates /MM from a yacht registered in Spain, sailing in international waters. Whose rules must she follow?',
		choices: [
			'Her Irish licence, Spain’s rules and her ITU Region’s rules',
			'Only her Irish licence conditions, wherever the yacht sails',
			'None at all: no radio rules apply in international waters',
			'Only the ITU rules, because no country’s law applies out there'
		],
		correct: 0,
		explain:
			'All of them at once: her own Irish licence conditions, the laws of the country where the vessel is registered (the flag country, here Spain), and in international waters the rules of the ITU Region she is sailing in.'
	},

	// ── logbook ──────────────────────────────────────────────────────────
	{
		id: 'li-log-required',
		type: 'gen',
		difficulty: 1,
		block: 'logbook',
		generate: (r) => {
			const right = r.pick(LOG_FIELDS.filter((f) => f.required)).phrase;
			return {
				type: 'mc',
				prompt: 'Which of these must an Irish station log contain?',
				...choicesFrom(
					r,
					right,
					LOG_FIELDS.filter((f) => !f.required).map((f) => f.phrase)
				),
				explain:
					'Required: date, UTC times (first and last transmission each day, and each change of band, mode or power), band, mode, power, and the call sign of each station worked. Names, QTH, RST and QSLs are useful extras, unanswered CQs no longer need logging, and your own position is only logged on water.'
			};
		}
	},
	{
		id: 'li-log-utc',
		type: 'gen',
		difficulty: 2,
		block: 'logbook',
		generate: (r) => {
			const summer = r.chance(0.6);
			// the clock time always fits the part of the day the prompt names
			const part = r.pick(['afternoon', 'evening']);
			const local = (part === 'afternoon' ? r.int(13, 17) : r.int(18, 22)) * 60 + r.pick([0, 5, 10, 15, 20, 30, 40, 45, 50]);
			const month = summer ? r.pick(['June', 'July', 'August']) : r.pick(['November', 'December', 'January']);
			const when = `On a${month === 'August' ? 'n' : ''} ${month} ${part}`;
			const ans = local - (summer ? 60 : 0);
			const pool = summer ? [local + 60, local, local - 120] : [local - 60, local + 60, local - 120];
			return {
				type: 'mc',
				prompt: `${when}, an Irish clock shows ${hhmm(local)} when you make a contact. What time goes in your log?`,
				choices: [hhmm(ans), ...pool.map(hhmm)],
				correct: 0,
				explain: summer
					? `Logs use UTC. In Irish summer time the clock is 1 hour ahead of UTC, so take an hour off: ${hhmm(local)} − 1 h = ${hhmm(ans)} UTC. Adding the hour goes the wrong way.`
					: `Logs use UTC, and Irish winter time is UTC. So the log shows ${hhmm(ans)}, the same as the clock. The hour only comes off in summer.`
			};
		}
	},
	{
		id: 'li-log-position',
		type: 'mc',
		difficulty: 2,
		block: 'logbook',
		prompt: 'When must an Irish licensee write their own geographic position in the log?',
		choices: [
			'Only when operating maritime mobile (/MM)',
			'For every contact, wherever they happen to be',
			'Only when operating land mobile (/M)',
			'Only when operating abroad on a CEPT licence'
		],
		correct: 0,
		explain: 'The position no longer needs logging, except on water: a /MM station gives its position on the air and writes it in the log. A /M station gives its location on the air but doesn’t log it.'
	},
	{
		id: 'li-log-cq',
		type: 'mc',
		difficulty: 2,
		block: 'logbook',
		prompt: 'You call CQ on 20 m again and again, and for twenty minutes nobody answers. Under the current Irish guidelines, must those unanswered calls go in your log?',
		choices: [
			'No: unanswered CQ calls no longer need logging',
			'Yes: each one, with its own time, band and power',
			'Yes, but in a separate CQ book kept beside the log',
			'Only if you used more than 50 W'
		],
		correct: 0,
		explain:
			'Older revisions of the guidelines asked for unanswered general calls (CQ) to be logged. The current revision dropped that. The log records the date, UTC times, band, mode and power, and the stations you actually made contact with. There is no separate CQ book, and power makes no difference.'
	},
	{
		id: 'li-log-purpose',
		type: 'mc',
		difficulty: 2,
		block: 'logbook',
		prompt: 'Why must an Irish station keep an up-to-date log that ComReg can inspect?',
		choices: [
			'It is a record that helps trace interference',
			'It proves your contest scores',
			'It keeps track of the QSL cards you owe other stations',
			'It lets ComReg estimate how much electricity you use'
		],
		correct: 0,
		explain:
			'The log is a record of your transmissions: date, UTC times, band, mode, power and who you worked. If someone reports interference, it shows whether your station was on the air at that time and on which band. Contest scores and QSLs are your own business.'
	},

	// ── technical ────────────────────────────────────────────────────────
	{
		id: 'li-tech-aims',
		type: 'mc',
		difficulty: 1,
		block: 'technical',
		prompt: 'The technical conditions of an Irish amateur licence are there to make sure that:',
		choices: [
			'you cause no harmful interference, and people and property stay safe',
			'your station always gets the best possible signal reports from others',
			'your signal reaches as far as possible on every band you are allowed',
			'the makers’ warranties on all your radio equipment stay valid'
		],
		correct: 0,
		explain: 'Two aims: don’t cause harmful interference to other licensed services, and build and maintain the station so that people and property are safe. How well you get out is your own affair.'
	},
	{
		id: 'li-tech-swr',
		type: 'mc',
		difficulty: 1,
		block: 'technical',
		prompt: 'Which measuring device must every Irish licensee have?',
		choices: [
			'A device that can measure SWR, such as an SWR meter',
			'An oscilloscope, which draws the shape of a signal',
			'A spectrum analyser, which shows all the signals in a band',
			'A dummy load, a resistor that stands in for the antenna'
		],
		correct: 0,
		explain:
			'The licence conditions require a device capable of measuring SWR, which shows how well the antenna takes the transmitter’s power. The other three are handy test gear, and later modules show what they do, but none of them is required.'
	},
	{
		id: 'li-tech-frequency',
		type: 'mc',
		difficulty: 2,
		block: 'technical',
		prompt: 'You build your own transmitter. Which of these would give you the trustworthy check of your frequency that the licence asks for?',
		choices: [
			'A frequency counter, or a synthesised receiver',
			'An SWR meter in the antenna cable',
			'A dummy load (a stand-in for the antenna) on the output',
			'Nothing: only shop-bought equipment has to be accurate'
		],
		correct: 0,
		explain:
			'Every station needs a reliable way to know its frequency. A home-built transmitter has no trustworthy readout of its own, so check it with a frequency counter, which counts the cycles each second, or by tuning in your signal on a synthesised receiver: its frequency is set digitally, so its readout is accurate. An SWR meter only shows how well the antenna takes your power, and a dummy load just soaks power up.'
	},
	{
		id: 'li-tech-icnirp',
		type: 'mc',
		difficulty: 1,
		block: 'technical',
		prompt: 'An Irish station must keep people’s exposure to its radio waves within limits set out by:',
		choices: [
			'ICNIRP, an international scientific commission',
			'The ITU, a United Nations agency',
			'CEPT, the European conference of telecoms regulators',
			'The IARU, the union of national amateur radio societies'
		],
		correct: 0,
		explain:
			'The limits come from the ICNIRP guidelines, and keeping within them is also a legal requirement of the Irish Regulations. The ITU, CEPT and IARU deal with spectrum, licences and band plans, not exposure limits.'
	},
	{
		id: 'li-tech-extra-auth',
		type: 'gen',
		difficulty: 2,
		block: 'technical',
		generate: (r) => {
			const what = r.pick([
				'run a repeater, a hilltop station that passes on other people’s signals automatically',
				'set up a beacon, a station that sends its call sign automatically, day and night',
				'run an internet gateway (a station that links radio users to the internet automatically)',
				'use an extra band for an experiment',
				'use more power than usual for an experiment'
			]);
			return {
				type: 'mc',
				prompt: `An Irish licensee wants to ${what}. What is needed?`,
				choices: [
					'Apply formally to ComReg and get its authorisation',
					'Nothing extra: the normal licence already covers it',
					'Written approval from the IRTS, the national society',
					'Just a note in the station log before you start'
				],
				correct: 0,
				explain:
					'Extra bands or power for experiments, and automatic or remote stations (repeaters, beacons, internet gateways), need a formal application to ComReg and a separate authorisation. The normal licence doesn’t cover them, and the IRTS can’t authorise anything.'
			};
		}
	},
	{
		id: 'li-tech-spurious',
		type: 'mc',
		difficulty: 2,
		block: 'technical',
		prompt: 'ComReg’s guidelines set limits on spurious emissions from your transmitter. What are those limits for?',
		choices: [
			'Protecting other radio users from your unwanted signals',
			'Keeping the signal reports you receive high',
			'Limiting the total power your station draws from the mains',
			'Making sure home-built gear is as good as shop-bought gear'
		],
		correct: 0,
		explain:
			'Spurious emissions are unwanted signals on frequencies other than the one you mean to use. Their limits (which differ by band and by when the transmitter was installed) protect other users of the spectrum. You need to know what they are for, not the numbers.'
	},

	// ── ce-marking ───────────────────────────────────────────────────────
	{
		id: 'li-ce-sold',
		type: 'mc',
		difficulty: 1,
		block: 'ce-marking',
		prompt: 'Which radio transmitting equipment must carry the CE mark, often called the CE type approval mark?',
		choices: [
			'All of it that is sold to the public in the EU',
			'Only equipment with more than 100 W of output power',
			'Only equipment designed and made for radio amateurs',
			'Only equipment made outside the EU'
		],
		correct: 0,
		explain:
			'All radio transmitting equipment marketed or sold to the public in the EU, Ireland included, must carry the CE (type approval) mark, whatever its power, whoever it is made for and wherever it was made.'
	},
	{
		id: 'li-ce-promise',
		type: 'gen',
		difficulty: 2,
		block: 'ce-marking',
		generate: (r) => {
			const right = r.pick([
				'It is safe for people, pets and property',
				'It has adequate electromagnetic compatibility (EMC)',
				'It uses the spectrum efficiently, without harmful interference'
			]);
			return {
				type: 'mc',
				prompt: 'By putting the CE mark on a radio transmitter, what does the maker declare?',
				...choicesFrom(r, right, [
					'It works on every amateur band from 160 m to 70 cm',
					'Anyone may use it, with or without an amateur licence',
					'It is completely immune to interference from other equipment',
					'Its output can never go over your licence’s power limit',
					'Its receiver is the most sensitive one on the market'
				]),
				explain:
					'The maker certifies three things: safety (people, domestic animals, property), adequate EMC, and efficient use of the spectrum without harmful interference. The mark says nothing about bands, licences, perfect immunity or performance.'
			};
		}
	},
	{
		id: 'li-ce-homebrew',
		type: 'mc',
		difficulty: 1,
		block: 'ce-marking',
		prompt: 'May an Irish licensed radio amateur build and use a transmitter that has no CE mark?',
		choices: [
			'Yes, and its safety and clean signal become their responsibility',
			'No: every transmitter must carry the CE mark',
			'Only after a test laboratory has checked it and CE-marked it',
			'Only if its output power stays below 10 W at all times'
		],
		correct: 0,
		explain:
			'Equipment built by licensed amateurs is excluded from the CE rules: a real privilege of the licence. With it comes the responsibility the maker would otherwise carry: safety, EMC and clean signals.'
	},
	{
		id: 'li-ce-exempt',
		type: 'gen',
		difficulty: 3,
		block: 'ce-marking',
		generate: (r) => {
			const ok = r.pick([
				'A transmitter a licensed amateur built from scratch',
				'A kit soldered together by a licensed amateur',
				'A shop-bought rig a licensed amateur has modified'
			]);
			return {
				type: 'mc',
				prompt: 'Under the EU rules, which of these does <b>not</b> need a CE mark?',
				...choicesFrom(r, ok, [
					'A new rig sold to the public by a radio shop',
					'A handheld radio sold online to the general public in the EU',
					'An amplifier sold in a shop to anyone who walks in off the street',
					'A walkie-talkie set from a toy shop'
				]),
				explain: `${ok}: equipment built by licensed amateurs, self-assembly kits and equipment modified by licensed amateurs are excluded. Equipment offered for sale to the general public needs the mark, however it is sold.`
			};
		}
	},
	{
		id: 'li-ce-directives',
		type: 'mc',
		difficulty: 1,
		block: 'ce-marking',
		prompt: 'Which rules must a maker test radio equipment against before putting the CE mark on it?',
		choices: [
			'EU directives on radio equipment and EMC, plus electrical safety',
			'The ITU Radio Regulations and CEPT recommendation T/R 61-01 on licences',
			'The HAREC exam syllabus that every radio amateur has to pass',
			'ComReg’s Amateur Station Licence Guidelines, document 09/45'
		],
		correct: 0,
		explain:
			'The CE mark is an EU system: the maker tests against the Radio Equipment Directive (RED), the EMC Directive and general electrical safety rules. The ITU, CEPT and ComReg rules govern how you operate, not how equipment is approved for sale.'
	},

	// ── inspector ────────────────────────────────────────────────────────
	{
		id: 'li-breach-spot',
		type: 'gen',
		difficulty: 3,
		block: 'inspector',
		generate: (r) => {
			const bad = r.pick(BREACHES);
			const { choices, correct } = choicesFrom(r, bad.text, LEGAL.map((l) => l.text));
			return {
				type: 'mc',
				prompt: 'Which of these breaks the Irish rules for radio amateurs?',
				choices,
				correct,
				explain: `It is this one: ${bad.why}. The others are all allowed, even if some sound surprising.`
			};
		}
	},
	{
		id: 'li-legal-spot',
		type: 'gen',
		difficulty: 3,
		block: 'inspector',
		generate: (r) => {
			const good = r.pick(LEGAL);
			const { choices, correct } = choicesFrom(r, good.text, BREACHES.map((b) => b.text));
			return {
				type: 'mc',
				prompt: 'Only one of these is allowed under the Irish rules for radio amateurs. Which?',
				choices,
				correct,
				explain: `This one is fine: ${good.why}. Each of the others breaks a rule.`
			};
		}
	},
	{
		id: 'li-scenario-mobile',
		type: 'gen',
		difficulty: 3,
		block: 'inspector',
		generate: (r) => {
			const choices = ['10 W', '25 W', '50 W', 'Not allowed at all'];
			const [text, ans, why] = r.pick<[string, number, string]>([
				['From your car (radio installed), on 2 m', 2, 'the general land mobile limit is 50 W'],
				['From your car (radio installed), on 4 m', 1, 'the land mobile limit on 4 m is 25 W'],
				['From your car (radio installed), on 160 m at 1.9 MHz', 0, 'the upper part of 160 m is limited to 10 W for everyone'],
				['From your car (radio installed), on 10 m', 2, 'the general land mobile limit is 50 W'],
				['From a yacht at sea, with the skipper’s OK, on 20 m', 0, 'the /MM limit is 10 W on every allowed band'],
				['From a rowing boat on a lake, with the owner’s OK, on 2 m', 0, 'a lake counts as maritime mobile: 10 W'],
				['From a yacht at sea, with the skipper’s OK, on 6 m', 3, '/MM is not allowed on 6 m'],
				['From your car (radio installed), parked on a harbour quay, on 2 m', 3, 'no land mobile station in a harbour']
			]);
			return {
				type: 'mc',
				prompt: `Under Irish rules, what is the most power you may use? ${text}.`,
				choices,
				correct: ans,
				keepOrder: true,
				explain: `${choices[ans]}: ${why}. The numbers to know: /M 50 W (4 m 25 W, upper 160 m 10 W); /MM 10 W, only on 80, 40, 20, 17, 15, 12, 10 m and 2 m; no /M in harbours or near airports.`
			};
		}
	}
]);
