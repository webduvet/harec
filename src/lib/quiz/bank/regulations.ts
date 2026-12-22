import { defineBank, choicesFrom } from './define';
import {
	PLACES,
	ON_AIR_FIRST,
	ON_AIR_POOL,
	BAND_STATUS,
	DESIGNATOR_TASKS,
	DESIGNATOR_SLOTS,
	EURO_PREFIXES,
	VISIT_PREFIXES,
	UK_ENTITIES,
	NA_AREAS,
	NA_LOOKALIKES,
	countryOf,
	familyOf,
	inSentence,
	parseDesignator,
	spoken,
	visitorCall,
	type Region
} from '../../content/data/regulations';

const ME = 'EI6XYZ';
const lcFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
/** "J3E" → "J = …; 3 = …; E = …." */
function explainCode(code: string): string {
	return parseDesignator(code)!.map((o) => `${o.s} = ${o.long}`).join('; ') + '.';
}
const bandLabel = (b: { mhz: string; name: string }) => `${b.mhz} MHz (${b.name})`;
/**
 * A call-sign prefix in quiz text. The quiz adds tooltips to known abbreviations, and two prefixes are also operating
 * abbreviations (OM "old man", YL "young lady"), so those are wrapped in a bare <abbr>, which the tagger leaves alone.
 */
const pfx = (s: string) => s.replace(/\b(OM|YL)\b/g, '<abbr>$1</abbr>');

/** Every designator that differs from `code` in exactly one character. */
function nearMisses(code: string): string[] {
	const out: string[] = [];
	DESIGNATOR_SLOTS.forEach((slot, i) => {
		for (const o of slot.options) if (o.s !== code[i]) out.push(code.slice(0, i) + o.s + code.slice(i + 1));
	});
	return out;
}

/** For each trap place: the right answer first, then three tempting wrong reasons. */
const TRAP_CHOICES: Record<string, string[]> = {
	Kazakhstan: [
		'Region 1: the whole former Soviet Union is in Region 1',
		'Region 3: it lies in Asia',
		'Region 3: everything east of the Ural mountains is Region 3',
		'Region 2: it borders on China'
	],
	'Siberia (Russia)': [
		'Region 1: all of Russia is Region 1, even in Asia',
		'Region 3: it lies in Asia',
		'Region 2: it is just across the water from Alaska',
		'Region 3: only the European part of Russia is in Region 1'
	],
	Mongolia: [
		'Region 1: Mongolia is grouped with the former Soviet Union',
		'Region 3: it lies in Asia, between Russia and China',
		'Region 3: it was never part of the Soviet Union, so it can’t be Region 1',
		'Region 2: it is a long way from Europe'
	],
	Uzbekistan: [
		'Region 1: it was part of the Soviet Union',
		'Region 3: it lies in Asia',
		'Region 3: Region 3 starts at the Caspian Sea',
		'Region 2: it is landlocked'
	],
	Iraq: [
		'Region 1: it lies west of the Persian Gulf',
		'Region 3: the whole Middle East, Iraq included, is in Region 3',
		'Region 3: it lies in Asia',
		'Region 2: it borders on Iran'
	],
	Iran: [
		'Region 3: Region 3 starts at Iran',
		'Region 1: the whole Middle East is in Region 1',
		'Region 1: it lies west of India',
		'Region 2: it is east of the Persian Gulf'
	],
	Greenland: [
		'Region 2: it goes with the Americas',
		'Region 1: it belongs to Denmark, a European country',
		'Region 1: it is closer to Europe than to the Pacific',
		'Region 3: it is an island far from any continent'
	]
};

const PURPOSES = ['Self-training: learning radio skills by doing', 'Intercommunication: amateurs talking to each other', 'Technical investigations, such as antenna tests'];
const NOT_PURPOSES = [
	'Earning money by passing messages for customers',
	'Advertising products for local shops on air',
	'Running a telephone service for members of the public',
	'Broadcasting music and news to the listening public'
];

const PURPOSE_EXAMPLES: [string, string[]][] = [
	['Self-training', ['Practising on a beginners’ net to get used to the microphone', 'Learning to solder by building a simple kit']],
	['Intercommunication', ['Chatting with an amateur on another continent', 'A weekly chat on air with a friend across the country']],
	[
		'Technical investigations',
		['Comparing two home-made antennas to see which works better', 'Measuring how well a new digital mode copes with weak signals']
	]
];

/** Short answers for decoding the common designators. */
const DECODED: Record<string, string> = {
	A1A: 'Morse code, sent by switching the carrier on and off',
	J3E: 'Single-sideband voice, carrier suppressed',
	A3E: 'AM voice, with the carrier and both sidebands',
	F3E: 'FM voice',
	F1B: 'Typed text (RTTY), made by shifting the frequency directly',
	J2B: 'Machine-read text such as RTTY, as audio tones into an SSB radio',
	F1D: 'Data such as files or telemetry, made by shifting the frequency directly',
	G1B: 'PSK31 text, made by flipping the phase directly'
};

const ISLANDS = [
	{ place: 'Corsica (an island of France)', short: 'Corsica', island: 'TK', mainland: 'F', country: 'France' },
	{ place: 'Madeira (an island of Portugal)', short: 'Madeira', island: 'CT9', mainland: 'CT7', country: 'Portugal' },
	{ place: 'Tory Island (one of Ireland’s offshore islands)', short: 'Tory Island', island: 'EJ', mainland: 'EI', country: 'Ireland' }
];

export default defineBank('regulations', 'B8', [
	// ── who-rules ────────────────────────────────────────────────────────
	{
		id: 'rg-itu-what',
		type: 'mc',
		difficulty: 1,
		block: 'who-rules',
		prompt: 'What is the ITU?',
		choices: [
			'The United Nations agency for radio and telecommunications worldwide',
			'The worldwide federation of national amateur radio societies',
			'The European body where regulators harmonise radio rules between member countries',
			'The national regulator that sets the exam and issues amateur licences'
		],
		correct: 0,
		explain:
			'The International Telecommunication Union is part of the UN and writes the worldwide Radio Regulations. The union of amateur societies is the IARU, the European body is CEPT, and licences come from your national regulator (ComReg in Ireland).'
	},
	{
		id: 'rg-rr-who',
		type: 'mc',
		difficulty: 1,
		block: 'who-rules',
		prompt: 'Who has to follow the ITU Radio Regulations?',
		choices: [
			'Every user of radio, from governments to amateurs',
			'Only broadcasters and mobile phone companies',
			'Only licensed radio amateurs, through their licence',
			'Only radio users in the countries of Europe'
		],
		correct: 0,
		explain:
			'The Radio Regulations are a worldwide treaty covering every radio user, from air traffic control to your handheld. Amateurs are one group among many, and the ITU covers the whole world, not just Europe.'
	},
	{
		id: 'rg-iaru-role',
		type: 'mc',
		difficulty: 2,
		block: 'who-rules',
		prompt: 'What does the IARU do?',
		choices: [
			'Speaks for radio amateurs, including at ITU meetings',
			'Issues amateur licences to operators in every country',
			'Writes the ITU Radio Regulations and enforces them',
			'Sets the HAREC exam and issues the certificates'
		],
		correct: 0,
		explain:
			'The IARU is the amateurs’ voice: a federation of national societies that argues for amateur frequencies where the rules are made. It makes no laws and issues no licences; licences and HAREC certificates come from national regulators.'
	},
	{
		id: 'rg-who-match',
		type: 'match',
		difficulty: 2,
		block: 'who-rules',
		prompt: 'Match each organisation to its job.',
		pairs: [
			['ITU', 'Writes the worldwide Radio Regulations'],
			['CEPT', 'Harmonises radio rules across Europe'],
			['IARU', 'Speaks for radio amateurs worldwide'],
			['National regulator', 'Issues your licence and enforces the rules at home']
		],
		explain:
			'The ITU writes the world’s rules, CEPT recommends common arrangements for Europe (each country chooses whether to adopt them), and your national regulator (ComReg in Ireland) turns it all into your licence. The IARU makes no rules: it represents amateurs while the rules are being written.'
	},
	{
		id: 'rg-irts',
		type: 'mc',
		difficulty: 1,
		block: 'who-rules',
		tags: ['ireland'],
		prompt: 'Which organisation represents Irish radio amateurs within IARU Region 1?',
		choices: [
			'The IRTS, Ireland’s national amateur radio society',
			'ComReg, the Irish radio regulator, on amateurs’ behalf',
			'CEPT, through its radio committee, the ECC',
			'The ITU, through its World Radiocommunication Conference'
		],
		correct: 0,
		explain:
			'The IARU is made up of national societies and, like the ITU, is split into three Regions. Ireland’s society, the IRTS, is its member in Region 1. ComReg is the regulator, not the amateurs’ voice, and CEPT and the ITU are where the rules are made.'
	},

	// ── regions ──────────────────────────────────────────────────────────
	{
		id: 'rg-region-count',
		type: 'mc',
		difficulty: 1,
		block: 'regions',
		prompt: 'Into how many Regions does the ITU divide the world, and which one is Europe in?',
		choices: ['Three; Europe is in Region 1', 'Three; Europe is in Region 2', 'Four; Europe is in Region 1', 'Two; Europe shares Region 1 with the Americas'],
		correct: 0,
		explain: 'There are three ITU Regions. Region 1 is Europe, Africa, the Middle East west of the Persian Gulf and the former Soviet Union. The Americas are Region 2.'
	},
	{
		id: 'rg-region-pick',
		type: 'gen',
		difficulty: 1,
		block: 'regions',
		generate: (r) => {
			const n = r.pick<Region>([1, 2, 3]);
			const right = r.pick(PLACES.filter((p) => p.region === n));
			// prefer the traps among the wrong answers: they are the ones that look as if they belong
			const others = PLACES.filter((p) => p.region !== n);
			const traps = r.sample(
				others.filter((p) => p.trap),
				r.int(1, 2)
			);
			const rest = r.sample(
				others.filter((p) => !traps.includes(p)),
				3 - traps.length
			);
			const wrong = [...traps, ...rest];
			return {
				type: 'mc',
				prompt: `Which of these is in ITU Region ${n}?`,
				choices: [right.name, ...wrong.map((p) => p.name)],
				correct: 0,
				explain: `${right.name} is in Region ${n}. ${right.why} The others: ${wrong.map((p) => `${p.name} is Region ${p.region}`).join(', ')}.`
			};
		}
	},
	{
		id: 'rg-region-trap',
		type: 'gen',
		difficulty: 2,
		block: 'regions',
		generate: (r) => {
			const name = r.pick(Object.keys(TRAP_CHOICES));
			const place = PLACES.find((p) => p.name === name)!;
			return {
				type: 'mc',
				prompt: `Which ITU Region is ${name} in, and why?`,
				choices: TRAP_CHOICES[name],
				correct: 0,
				explain: `${name} is in Region ${place.region}. ${place.why} The Regions don’t follow continents exactly: the former Soviet Union and Mongolia are Region 1 all the way to the Pacific, Region 3 starts at Iran, and Greenland goes with the Americas.`
			};
		}
	},
	{
		id: 'rg-region-why',
		type: 'mc',
		difficulty: 2,
		block: 'regions',
		prompt: 'Why does it matter which ITU Region a country is in?',
		choices: [
			'Frequency allocations can differ from Region to Region',
			'Each Region uses its own set of emission designators',
			'Contacts between stations in different Regions are banned',
			'Each Region has its own phonetic alphabet for call signs'
		],
		correct: 0,
		explain:
			'The ITU shares out frequencies Region by Region, so a band can be wider in one Region than in another (around 7 MHz, Region 2 has more room than Region 1). Designators and spelling are the same worldwide, and contacts between Regions are perfectly normal.'
	},

	// ── amateur-service ──────────────────────────────────────────────────
	{
		id: 'rg-purpose-not',
		type: 'gen',
		difficulty: 1,
		block: 'amateur-service',
		generate: (r) => {
			const odd = r.pick(NOT_PURPOSES);
			return {
				type: 'mc',
				prompt: 'Which of these is <b>NOT</b> one of the purposes of the amateur service?',
				choices: [odd, ...PURPOSES],
				correct: 0,
				explain: `The amateur service exists for self-training, intercommunication and technical investigations, by people with a personal interest and no money involved. “${odd}” is business or a public service, not amateur radio.`
			};
		}
	},
	{
		id: 'rg-pecuniary',
		type: 'mc',
		difficulty: 1,
		block: 'amateur-service',
		prompt: 'Radio amateurs operate with a personal aim and “without pecuniary interest”. What does that mean?',
		choices: [
			'You must not make money from your amateur radio contacts',
			'You must not spend any money on your radio equipment or station',
			'You must not hold any other kind of radio licence',
			'You may operate only as a member of a radio club'
		],
		correct: 0,
		explain:
			'Pecuniary means “to do with money”. You can spend as much as you like on your hobby, but you must never earn from amateur radio communications: no paid messages, no advertising, no selling.'
	},
	{
		id: 'rg-purpose-match',
		type: 'gen',
		difficulty: 2,
		block: 'amateur-service',
		generate: (r) => ({
			type: 'match',
			prompt: 'Match each activity to the purpose of the amateur service it shows best.',
			pairs: PURPOSE_EXAMPLES.map(([purpose, examples]) => [r.pick(examples), purpose] as [string, string]),
			explain:
				'Self-training is learning a skill; intercommunication is amateurs talking to each other; technical investigations are experiments, such as comparing antennas or testing a mode.'
		})
	},

	// ── permitted ────────────────────────────────────────────────────────
	{
		id: 'rg-encode',
		type: 'mc',
		difficulty: 1,
		block: 'permitted',
		prompt: 'In a contact between amateurs in two countries, which of these is <b>NOT</b> allowed?',
		choices: [
			'Encrypting your messages so others can’t read them',
			'Sending text with a public digital mode such as FT8',
			'Describing your station equipment and antennas in detail',
			'Personal remarks about your day and the weather'
		],
		correct: 0,
		explain:
			'Amateur messages must not be encoded to hide their meaning. FT8 is a code too, but a public one that anyone can decode, so it is fine. Station talk and personal remarks are exactly what amateur contacts are for.'
	},
	{
		id: 'rg-intl-object',
		type: 'mc',
		difficulty: 2,
		block: 'permitted',
		prompt: 'When may you contact an amateur station in another country?',
		choices: [
			'Any time, unless either country has objected to such contacts',
			'Only once both countries’ national radio societies have agreed to it',
			'Only if both stations are in the same ITU Region',
			'Only during an emergency or a disaster'
		],
		correct: 0,
		explain:
			'Contacts across borders are the norm. The only exception is a country whose administration has formally objected. ITU Regions are about frequency allocations, not about who you may talk to.'
	},
	{
		id: 'rg-satellite-exception',
		type: 'mc',
		difficulty: 2,
		block: 'permitted',
		prompt: 'Amateur signals must not be encoded to hide their meaning. What is the one exception?',
		choices: [
			'Commands sent to control an amateur satellite',
			'Private conversations between family members',
			'Contest exchanges, so that rivals can’t copy them',
			'Messages between members of the same radio club'
		],
		correct: 0,
		explain:
			'Commands sent up to an amateur satellite may be secret, so that nobody else can take control of it. Everything else, private or not, must be open to anyone listening.'
	},
	{
		id: 'rg-allowed-pool',
		type: 'gen',
		difficulty: 2,
		block: 'permitted',
		generate: (r) => {
			const all = [...ON_AIR_FIRST, ...ON_AIR_POOL];
			const right = r.pick(all.filter((c) => c.ok && c.rule !== 'emergency'));
			const wrong = r.sample(
				all.filter((c) => !c.ok),
				3
			);
			return {
				type: 'mc',
				prompt: 'Which of these is allowed on the amateur bands?',
				choices: [right.text, ...wrong.map((c) => c.text)],
				correct: 0,
				explain: `Allowed: ${right.why} The others each break a rule: ${wrong.map((c) => lcFirst(c.why.replace(/\.$/, ''))).join('; ')}.`
			};
		}
	},
	{
		id: 'rg-emergency-relax',
		type: 'mc',
		difficulty: 3,
		block: 'permitted',
		prompt: 'In an emergency or a disaster, which limits on amateur radio may be eased?',
		choices: [
			'Who you may talk to, and what the messages may be about',
			'Sending your call sign, and staying inside the amateur bands',
			'The ban on secret codes, and the ban on making money',
			'The ITU Regions, and the band plans'
		],
		correct: 0,
		explain:
			'Normally you may talk only to other amateurs, about the hobby and personal matters. In an emergency those two limits can be eased so that amateurs can pass messages for others, such as the emergency services. Nothing says you may hide your meaning, stop identifying or leave the amateur bands.'
	},

	// ── allocations ──────────────────────────────────────────────────────
	{
		id: 'rg-secondary-duty',
		type: 'mc',
		difficulty: 1,
		block: 'allocations',
		prompt: 'On a band where the amateur service is secondary, amateurs must:',
		choices: [
			'not cause harmful interference to primary users, and accept theirs',
			'share the band with primary users on an equal footing, first come first served',
			'ask the primary users’ permission before every transmission',
			'be given priority over every other service on that band'
		],
		correct: 0,
		explain:
			'Secondary means “give way”: you must not interfere with the primary service, and you can’t complain if it interferes with you. Sharing as equals is “primary shared”, and nobody has to give you permission: the band is in your licence. Secondary status is about who gives way, not about power: power limits come from your licence (some secondary bands do have lower ones).'
	},
	{
		id: 'rg-primary-means',
		type: 'mc',
		difficulty: 1,
		block: 'allocations',
		prompt: 'What does primary status give a radio service on a band?',
		choices: [
			'Priority over secondary users, and protection from them',
			'A duty to give way to every other service on the band',
			'Permission to use any power it likes, with no limits',
			'The whole band to itself: no other service may use it at all'
		],
		correct: 0,
		explain:
			'A primary service has right of way: secondary users must not interfere with it. Other services can still use the band (as secondary users, or as equal partners if the band is primary shared), and power limits still apply.'
	},
	{
		id: 'rg-which-secondary',
		type: 'gen',
		difficulty: 2,
		block: 'allocations',
		tags: ['ireland'],
		generate: (r) => {
			const right = r.pick(BAND_STATUS.filter((b) => b.secondary));
			const wrong = r
				.sample(
					BAND_STATUS.filter((b) => !b.secondary),
					3
				)
				.sort((a, b) => Number(a.mhz) - Number(b.mhz));
			return {
				type: 'mc',
				prompt: 'In the Irish amateur licence, which of these bands is allocated to amateurs on a <b>secondary</b> basis?',
				choices: [bandLabel(right), ...wrong.map(bandLabel)],
				correct: 0,
				explain: `${bandLabel(right)} is one of the four secondary bands: 5, 10, 50 and 70 MHz. The other exam bands, including ${wrong[0].mhz}, ${wrong[1].mhz} and ${wrong[2].mhz} MHz, are primary.`
			};
		}
	},
	{
		id: 'rg-secondary-scenario',
		type: 'mc',
		difficulty: 3,
		block: 'allocations',
		prompt:
			'You are in a contact on 10.120 MHz, where amateurs are secondary and the fixed service is primary. A fixed-service station starts up close to your frequency and spoils your contact. What should you do?',
		choices: [
			'Accept it and move: you can’t claim protection',
			'Report it to your regulator as harmful interference',
			'Turn up your power to stay above it',
			'Carry on: you were on the frequency first'
		],
		correct: 0,
		explain:
			'On a secondary band the primary service always has right of way, whoever was there first. You can’t claim protection, so you move. More power would only risk you interfering with the primary user, which you must never do.'
	},

	// ── emissions ────────────────────────────────────────────────────────
	{
		id: 'rg-j3e',
		type: 'mc',
		difficulty: 1,
		block: 'emissions',
		prompt: 'What does the emission designator <b>J3E</b> describe?',
		choices: [
			'Single-sideband voice, with the carrier suppressed',
			'Frequency-modulated voice',
			'Morse code, sent by switching the carrier on and off',
			'AM voice, with the carrier and both sidebands'
		],
		correct: 0,
		explain:
			'J = single sideband with the carrier suppressed, 3 = one analogue channel, E = telephony (voice). AM with its carrier is A3E, FM voice is F3E, and Morse by on-off keying is A1A.'
	},
	{
		id: 'rg-decode',
		type: 'gen',
		difficulty: 1,
		block: 'emissions',
		generate: (r) => {
			const code = r.pick(Object.keys(DECODED));
			const { choices, correct } = choicesFrom(
				r,
				DECODED[code],
				Object.entries(DECODED)
					.filter(([c]) => c !== code)
					.map(([, d]) => d)
			);
			return {
				type: 'mc',
				prompt: `What kind of signal has the emission designator <b>${code}</b>?`,
				choices,
				correct,
				explain: `Read it one character at a time. ${explainCode(code)}`
			};
		}
	},
	{
		id: 'rg-encode-designator',
		type: 'gen',
		difficulty: 2,
		block: 'emissions',
		generate: (r) => {
			const task = r.pick(DESIGNATOR_TASKS);
			const { choices, correct } = choicesFrom(r, task.code, nearMisses(task.code));
			return {
				type: 'mc',
				prompt: `Which emission designator describes this signal? <i>${task.text}.</i>`,
				choices,
				correct,
				explain: `${task.code}. ${explainCode(task.code)} Each wrong option changes just one character, so check all three.`
			};
		}
	},
	{
		id: 'rg-slot-meaning',
		type: 'gen',
		difficulty: 2,
		block: 'emissions',
		generate: (r) => {
			const k = r.int(0, 2);
			const meanings = [
				'The type of modulation: how the carrier is changed',
				'The modulating signal: digital or analogue, and any subcarrier',
				'The type of information sent: telegraphy, data or voice',
				'The power level of the transmitter: 1 = low, 2 = medium, 3 = high'
			];
			const word = ['first', 'second', 'third'][k];
			return {
				type: 'mc',
				prompt: `In an emission designator such as J3E, what does the <b>${word}</b> character tell you?`,
				choices: [meanings[k], ...meanings.filter((_, i) => i !== k)],
				correct: 0,
				explain: `Left to right: type of modulation (J), nature of the modulating signal (3), type of information (E). A designator never says anything about power: it describes the signal, not the transmitter.`
			};
		}
	},
	{
		id: 'rg-designator-describes',
		type: 'mc',
		difficulty: 2,
		block: 'emissions',
		prompt: 'An ITU emission designator describes:',
		choices: ['the signal being transmitted', 'the make and model of the transmitter', 'the licence class needed to use it', 'the band the signal is on'],
		correct: 0,
		explain:
			'Designators classify signals, not equipment: one radio can send A1A, J3E and F3E. Licences then use designators to say which signals are allowed on which bands.'
	},
	{
		id: 'rg-a1a-two-as',
		type: 'mc',
		difficulty: 3,
		block: 'emissions',
		prompt: 'In the designator <b>A1A</b>, what do the first A and the last A stand for?',
		choices: [
			'First: amplitude modulation. Last: telegraphy read by ear.',
			'Both stand for amplitude modulation, double sideband.',
			'First: telegraphy read by ear. Last: amplitude modulation.',
			'First: an analogue signal. Last: automatic reception by a machine.'
		],
		correct: 0,
		explain:
			'Position matters. The first character is the type of modulation (A = amplitude, double sideband), the last is the type of information (A = aural telegraphy, decoded by ear, like Morse). Analogue would be the digit 3, and machine reception would be B.'
	},
	{
		id: 'rg-subcarrier',
		type: 'gen',
		difficulty: 3,
		block: 'emissions',
		generate: (r) => {
			const fm = r.chance(0.5);
			const data = r.chance(0.5);
			const m = fm ? 'F' : 'J';
			const i = data ? 'D' : 'B';
			const code = `${m}2${i}`;
			const what = data ? 'computer files and telemetry' : 'typed text for the other station’s screen';
			const radio = fm ? 'an FM radio' : 'a single-sideband (SSB) radio';
			// the B/D twin only for files and telemetry, which are clearly data (where text ends and data begins can be fuzzy)
			const fourth = data ? `${m}2B` : `${fm ? 'G' : 'A'}2${i}`;
			const wrong = [`${m}1${i}`, fourth, `${fm ? 'J' : 'F'}2${i}`, `${m}3E`];
			const { choices, correct } = choicesFrom(r, code, wrong);
			return {
				type: 'mc',
				prompt: `A computer program turns ${what} into audio tones, which are fed into the microphone socket of ${radio}. Which emission designator describes this signal?`,
				choices,
				correct,
				explain: `${m} = ${fm ? 'frequency modulation' : 'single sideband, suppressed carrier'}; 2 = digital information carried on audio tones (a subcarrier); ${i} = ${data ? 'data' : 'telegraphy for a machine to read'}. A 1 would mean the bits key the carrier directly, with no tones, and 3E would be a voice.`
			};
		}
	},

	// ── identification ───────────────────────────────────────────────────
	{
		id: 'rg-id-itu',
		type: 'mc',
		difficulty: 1,
		block: 'identification',
		prompt: 'What do the ITU Radio Regulations say amateur stations must do with their call sign?',
		choices: [
			'Send it at short intervals while transmitting',
			'Send it once, when first switching on each day',
			'Send it once an hour, on the hour',
			'Send it only when another station asks for it'
		],
		correct: 0,
		explain:
			'The worldwide rule is “at short intervals” while you transmit, so that anyone listening can always find out who you are. National rules then add details, such as identifying at the start and end.'
	},
	{
		id: 'rg-id-why',
		type: 'mc',
		difficulty: 1,
		block: 'identification',
		prompt: 'What is the main reason amateur stations must identify with their call sign?',
		choices: [
			'So that anyone listening can tell who is transmitting',
			'To warm up the transmitter before you start speaking',
			'To claim the frequency, so that other stations must move',
			'To stop your call sign from expiring through lack of use'
		],
		correct: 0,
		explain:
			'Like a car’s number plate, the call sign tells everyone who is on the air, so problems such as interference can be traced to a station. Nobody owns a frequency, and call signs don’t wear out.'
	},
	{
		id: 'rg-id-silent',
		type: 'mc',
		difficulty: 2,
		block: 'identification',
		prompt: 'Which of these breaks the ITU rule on identification?',
		choices: [
			'A long transmission in which the call sign is never sent',
			'Giving your call sign at the start and the end of each transmission',
			'Spelling out your call sign with words, letter by letter',
			'Saying your call sign more often than you strictly need to'
		],
		correct: 0,
		explain:
			'The rule is a call sign at short intervals during your transmissions, so a long transmission with no call sign leaves listeners unable to tell who you are. Identifying at the start and end, spelling it clearly, or identifying extra often are all fine.'
	},

	// ── cept ─────────────────────────────────────────────────────────────
	{
		id: 'rg-6101-what',
		type: 'mc',
		difficulty: 1,
		block: 'cept',
		section: 'B9',
		prompt: 'What does CEPT Recommendation T/R 61-01 make possible?',
		choices: [
			'Operating on short visits abroad without a local licence',
			'Getting a licence in another country with your exam certificate',
			'Using any amateur frequency in any European country',
			'Taking the amateur exam in any language you choose'
		],
		correct: 0,
		explain:
			'T/R 61-01 is the CEPT licence: a short-visit pass. Getting a licence in a country where you live is T/R 61-02, the HAREC. Abroad, you still use only the frequencies the host country allows.'
	},
	{
		id: 'rg-6102-what',
		type: 'mc',
		difficulty: 1,
		block: 'cept',
		section: 'B9',
		prompt: 'What is CEPT Recommendation T/R 61-02 about?',
		choices: [
			'The HAREC: a harmonised exam standard and certificate',
			'The CEPT licence: operating on short visits abroad',
			'The three ITU Regions and their frequency allocations',
			'Emission designators: the codes that describe signals'
		],
		correct: 0,
		explain:
			'T/R 61-02 defines the Harmonised Amateur Radio Examination Certificate. Passing a HAREC-standard exam lets you apply for a licence in another participating country where you live. Short visits are T/R 61-01.'
	},
	{
		id: 'rg-cept-binding',
		type: 'mc',
		difficulty: 2,
		block: 'cept',
		section: 'B9',
		prompt: 'Must every country apply CEPT’s T/R 61-01 and T/R 61-02?',
		choices: [
			'No: CEPT only recommends; each country decides',
			'Yes: they are binding on every CEPT member country',
			'Yes, but only in the countries of ITU Region 1',
			'Only T/R 61-02, because it is an exam standard'
		],
		correct: 0,
		explain:
			'They are recommendations. Each country’s regulator chooses to adopt both, one or neither, and some countries outside Europe have adopted T/R 61-01. Always check before you travel.'
	},
	{
		id: 'rg-harec-use',
		type: 'mc',
		difficulty: 2,
		block: 'cept',
		section: 'B9',
		prompt: 'An Irish amateur moves to Germany for good and has a permanent address there. How should they get on the air?',
		choices: [
			'Apply for a German licence, using their HAREC certificate',
			'Keep using their Irish licence with the DL/ prefix for as long as they like',
			'Nothing: an Irish licence works anywhere in Europe',
			'They can’t: amateurs can only ever hold a licence from their home country'
		],
		correct: 0,
		explain:
			'The CEPT licence (T/R 61-01) is only for non-residents on short visits. Someone who lives in Germany uses their HAREC certificate (T/R 61-02) to apply for a German licence.'
	},
	{
		id: 'rg-class12',
		type: 'mc',
		difficulty: 1,
		block: 'cept',
		section: 'B9',
		tags: ['ireland'],
		prompt: 'Which Irish amateur licences count as CEPT licences under T/R 61-01?',
		choices: [
			'Both Class 1 and Class 2, and they count as equal',
			'Only Class 1: Class 2 holders need a visitor’s licence',
			'Only Class 2: Class 1 is a national-only licence',
			'Neither: an Irish amateur needs a separate CEPT permit'
		],
		correct: 0,
		explain: 'Both Irish classes are CEPT licences and count as equivalent under T/R 61-01, so either holder can use the short-visit arrangements.'
	},
	{
		id: 'rg-usa-6102',
		type: 'mc',
		difficulty: 3,
		block: 'cept',
		section: 'B9',
		prompt: 'The USA has adopted T/R 61-01 but not T/R 61-02. What does that mean for an Irish amateur?',
		choices: [
			'A short visit is fine, but their HAREC won’t get them a US licence',
			'Their HAREC gets them a US licence, but they can’t operate on a visit',
			'They can’t operate in the USA at all: it isn’t a European country',
			'They may operate in the USA for as long as they like on their CEPT licence'
		],
		correct: 0,
		explain:
			'T/R 61-01 = short visits, so a visit is fine. T/R 61-02 = HAREC, which the USA has not adopted, so the certificate won’t get you a US licence. Being outside Europe doesn’t matter: what counts is what each country has adopted.'
	},

	// ── visiting ─────────────────────────────────────────────────────────
	{
		id: 'rg-visit-duration',
		type: 'mc',
		difficulty: 1,
		block: 'visiting',
		section: 'B9',
		prompt: 'For how long can you operate in another country under T/R 61-01?',
		choices: [
			'Usually up to 3 months: each country sets its own limit',
			'Up to one week, the same in every CEPT country',
			'Usually up to one year, as long as you keep a home address',
			'As long as you like, provided you hold a HAREC'
		],
		correct: 0,
		explain:
			'The CEPT licence is for non-residents on short, temporary visits. Each country sets the length, usually up to three months. Staying longer or moving there means getting a licence from that country.'
	},
	{
		id: 'rg-visit-rules',
		type: 'mc',
		difficulty: 1,
		block: 'visiting',
		section: 'B9',
		prompt: 'Visiting another country with your CEPT licence, whose rules on frequencies, modes and power must you follow?',
		choices: [
			'The host country’s, and your own licence’s limits too',
			'Only your home country’s, since that is where your licence is from',
			'Whichever of the two sets of rules allows more power',
			'Only the ITU Radio Regulations, which apply worldwide'
		],
		correct: 0,
		explain:
			'Abroad you follow the host country’s rules for its equivalent licence, and you still stay within the limits of your own licence. If the host doesn’t allow a band, or sets a lower power, the host’s rule applies.'
	},
	{
		id: 'rg-visit-class',
		type: 'mc',
		difficulty: 2,
		block: 'visiting',
		section: 'B9',
		prompt: 'In most countries that accept the CEPT licence, how does a visitor’s CEPT licence compare with the host’s own licences?',
		choices: [
			'Like the host’s highest licence class, within the visitor conditions',
			'Like the host’s lowest (beginners’) class, whatever your home class',
			'Like whichever host class has the same power limit as your home licence',
			'Above all of them: visitors get extra bands that locals can’t use'
		],
		correct: 0,
		explain:
			'In most countries a CEPT licence counts as the highest class of the host’s own licences, still within the visitor conditions (host bands and power, local restrictions, no protection). Visitors are not treated as beginners, and they never get more than the locals.'
	},
	{
		id: 'rg-visit-power',
		type: 'gen',
		difficulty: 2,
		block: 'visiting',
		section: 'B9',
		generate: (r) => {
			// sometimes the host allows less than home, sometimes more: the stricter limit wins either way
			const [home, host] = r.pick([
				[400, 100],
				[400, 150],
				[400, 250],
				[100, 400],
				[100, 750],
				[400, 750],
				[400, 1000]
			]);
			const band = r.pick(['7 MHz', '14 MHz', '21 MHz', '28 MHz']);
			const answer = Math.min(home, host);
			return {
				type: 'numeric',
				prompt: `Your home licence allows up to ${home} W on ${band}. You visit a CEPT country where the full licence allows ${host} W on that band and the beginners’ licence 10 W; a CEPT visitor counts as a full licensee there. What is the most power you may use? Answer in W.`,
				answer,
				unit: 'W',
				distractors: [Math.max(home, host), 10, home + host],
				explain: `Both limits apply, so the stricter one wins: ${answer} W. ${host < home ? `Your home ${home} W doesn’t override the host’s rule.` : `The host’s ${host} W doesn’t raise your own licence’s limit.`} You count as a full licensee, not a beginner, so 10 W is wrong too, and limits never add up (${home + host} W).`
			};
		}
	},
	{
		id: 'rg-visit-protection',
		type: 'mc',
		difficulty: 2,
		block: 'visiting',
		section: 'B9',
		prompt: 'On a short CEPT visit, a local station keeps causing interference to your signal. What can you do about it officially?',
		choices: [
			'Nothing: a visitor can’t ask for protection',
			'Ask the host country’s regulator to protect your frequency',
			'Ask your home regulator to complain for you',
			'Raise your power above the host’s limit to get through'
		],
		correct: 0,
		explain:
			'One of the conditions of operating as a CEPT visitor is that you can’t request protection from harmful interference. And exceeding the host’s power limit would break the host’s rules.'
	},
	{
		id: 'rg-visit-band-missing',
		type: 'mc',
		difficulty: 3,
		block: 'visiting',
		section: 'B9',
		prompt: 'Your home licence includes the 70 MHz band. You visit a CEPT country that doesn’t allow amateurs on 70 MHz. What may you do there on 70 MHz?',
		choices: [
			'Not transmit on it at all, at any power',
			'Use it as normal, because your own licence allows it',
			'Use it, but at reduced power',
			'Use it, as long as you sign with the visitor prefix'
		],
		correct: 0,
		explain:
			'Abroad you may use only what the host country allows. Your home licence doesn’t add bands the host hasn’t given, whatever power or prefix you use.'
	},

	// ── prefixes ─────────────────────────────────────────────────────────
	{
		id: 'rg-visitor-format',
		type: 'gen',
		difficulty: 1,
		block: 'prefixes',
		section: 'B9',
		generate: (r) => {
			const p = r.pick(VISIT_PREFIXES);
			const right = visitorCall(p.prefix, ME);
			if (r.chance(0.3)) {
				// the spoken form
				const say = (x: string) => `“${spoken(x)}”`;
				return {
					type: 'mc',
					prompt: `Your call sign is ${ME}. On a voice contact in ${inSentence(p)}, under T/R 61-01, how do you say your call sign?`,
					choices: [say(right), say(`${ME}/${p.prefix}`), say(right).replace('slash', 'dash'), say(right).replace('slash', 'over')],
					correct: 0,
					explain: `Host prefix first, then the / said as “slash” (what the Irish licence guidelines say; the IARU recommends “stroke”, and both are understood), then your own call: ${say(right)}. “Over” ends a transmission, and in the USA and Canada you’ll hear “portable” for the /.`
				};
			}
			return {
				type: 'mc',
				prompt: `Your call sign is ${ME}. You visit ${inSentence(p)} under T/R 61-01. How do you sign on air?`,
				choices: [right, `${ME}/${p.prefix}`, `${p.prefix}${ME.slice(2)}`, `${ME}/P`].map(pfx),
				correct: 0,
				explain: `Host prefix, a slash, then your own call: ${pfx(right)}. The prefix goes in front, you never swap your own prefix for the host’s, and /P (portable) doesn’t show the country at all.`
			};
		}
	},
	{
		id: 'rg-prefix-country',
		type: 'gen',
		difficulty: 1,
		block: 'prefixes',
		section: 'B9',
		generate: (r) => {
			const p = r.pick(EURO_PREFIXES);
			// wrong answers from the same look-alike family (every family has at least four members)
			const wrongPrefixes = r.sample(familyOf(p.prefix), 3);
			const others = `The others: ${wrongPrefixes.map((x) => `${pfx(x)} = ${countryOf(x)}`).join(', ')}.`;
			if (r.chance(0.5)) {
				return {
					type: 'mc',
					prompt: `Which country uses the call-sign prefix <b>${pfx(p.prefix)}</b>?`,
					choices: [p.country, ...wrongPrefixes.map((x) => countryOf(x)!)],
					correct: 0,
					explain: `${pfx(p.prefix)} is ${inSentence(p)}. ${others}`
				};
			}
			const name = inSentence(p);
			return {
				type: 'mc',
				prompt: `Which call-sign prefix belongs to <b>${name}</b>?`,
				choices: [p.prefix, ...wrongPrefixes].map(pfx),
				correct: 0,
				explain: `${name.charAt(0).toUpperCase() + name.slice(1)} uses ${pfx(p.prefix)}. ${others}`
			};
		}
	},
	{
		id: 'rg-prefix-americas',
		type: 'gen',
		difficulty: 1,
		block: 'prefixes',
		section: 'B9',
		generate: (r) => {
			const v = r.int(0, 2);
			const explain = 'The USA uses call signs starting with A, K, N or W; Canada uses VE. Visiting either, you also add a regional indicator for the state or province.';
			if (v === 0) {
				return {
					type: 'mc',
					prompt: 'Which country uses call signs that start with A, K, N or W?',
					choices: ['The USA', 'Canada', 'Australia', 'The UK'],
					correct: 0,
					explain: `${explain} Australia is VK, and the UK uses G, M and 2.`
				};
			}
			if (v === 1) {
				return {
					type: 'mc',
					prompt: 'Which country uses the call-sign prefix <b>VE</b>?',
					choices: ['Canada', 'USA', 'Venezuela', 'Vietnam'],
					correct: 0,
					explain: `${explain} Don’t be fooled by the letters: Venezuela and Vietnam use other prefixes.`
				};
			}
			const right = r.pick(['A', 'K', 'N', 'W']);
			const wrong = r.sample(NA_LOOKALIKES[right], 3);
			return {
				type: 'mc',
				prompt: 'Which of these call-sign prefixes belongs to the USA?',
				choices: [right, ...wrong],
				correct: 0,
				explain: `${explain} The others: ${wrong.map((x) => `${x} = ${countryOf(x)}`).join(', ')}.`
			};
		}
	},
	{
		id: 'rg-uk-prefix',
		type: 'gen',
		difficulty: 2,
		block: 'prefixes',
		section: 'B9',
		generate: (r) => {
			const e = r.pick(UK_ENTITIES);
			const other = r.pick(UK_ENTITIES.filter((x) => x !== e));
			return {
				type: 'mc',
				prompt: `You visit ${e.name} with your CEPT licence. Which prefix goes in front of your call sign?`,
				choices: [`${e.m}/`, `${e.g}/`, `${e.two}/`, `${other.m}/`],
				correct: 0,
				explain: `CEPT visitors to the UK and the Crown Dependencies use the M forms: ${e.m}/ for ${e.name}. The ${e.g} and ${e.two} prefixes also mean ${e.name}, but they are for UK licence holders. ${other.m}/ is ${other.name}.`
			};
		}
	},
	{
		id: 'rg-island-prefix',
		type: 'gen',
		difficulty: 2,
		block: 'prefixes',
		section: 'B9',
		generate: (r) => {
			const isl = r.pick(ISLANDS);
			const call = 'PA3XYZ';
			return {
				type: 'mc',
				prompt: `A Dutch amateur, ${call}, visits ${isl.place} and operates there under T/R 61-01. Which call sign should they use?`,
				choices: [`${isl.island}/${call}`, `${isl.mainland}/${call}`, `${call}/${isl.island}`, call],
				correct: 0,
				explain: `Some islands have their own prefix. In mainland ${isl.country} a visitor signs ${isl.mainland}/${call}, but on ${isl.short} it is ${isl.island}/${call}. The prefix goes in front, and a visitor always adds one.`
			};
		}
	},
	{
		id: 'rg-island-irish',
		type: 'mc',
		difficulty: 2,
		block: 'prefixes',
		section: 'B9',
		tags: ['ireland'],
		prompt: `You hold the Irish call sign ${ME} and operate from one of Ireland’s offshore islands. Which call sign do you use?`,
		choices: ['EJ6XYZ', `EJ/${ME}`, `${ME}/EJ`, `${ME}/P`],
		correct: 0,
		explain:
			'An Irish licensee simply swaps EI for EJ: EJ6XYZ. The forms with a slash, EI/ and EJ/, are for licensees from other countries visiting Ireland. Irish rules don’t allow a /P suffix either.'
	},
	{
		id: 'rg-usa-canada',
		type: 'gen',
		difficulty: 3,
		block: 'prefixes',
		section: 'B9',
		generate: (r) => {
			const a = r.pick(NA_AREAS);
			const b = r.pick(NA_AREAS.filter((x) => x.country !== a.country));
			if (a.country === 'Canada') {
				return {
					type: 'mc',
					prompt: `With your CEPT licence you visit ${a.place}, Canada, whose regional indicator is ${a.code}. How do you sign?`,
					choices: [`${ME}/${a.code}`, visitorCall(a.code, ME), visitorCall('VE', ME), `${ME}/${b.code}`],
					correct: 0,
					explain: `Canada is the odd one out: the regional indicator goes after your call, so ${ME}/${a.code}. In the USA it goes in front (${visitorCall(b.code, ME)} in ${b.place}), just as host prefixes do in Europe. ${b.code} would say you were in ${b.place}, USA.`
				};
			}
			return {
				type: 'mc',
				prompt: `With your CEPT licence you visit ${a.place}, USA, whose regional prefix is ${a.code}. How do you sign?`,
				choices: [visitorCall(a.code, ME), `${ME}/${a.code}`, visitorCall('W', ME), `${ME}/${b.code}`],
				correct: 0,
				explain: `In the USA you put the regional prefix in front, as in Europe: ${visitorCall(a.code, ME)}. A plain W/ leaves out the region, which the USA requires. Only Canada puts its regional indicator after the call (${ME}/${b.code} in ${b.place}).`
			};
		}
	}
]);
