import { defineBank, choicesFrom } from './define';
import { CORE_QCODES, ABBREVIATIONS } from '#lib/content/data/qcodes';

const coreAbbr = ABBREVIATIONS.filter((a) => a.core);
/** the codes already taught when the first “meaning” check appears (station and distress codes come later) */
const signalAndOperating = CORE_QCODES.filter((q) => q.group === 'signal' || q.group === 'operating');
const notDistress = CORE_QCODES.filter((q) => q.group !== 'distress');
/** finish a sentence, unless it already ends in “…”, “?”, “!” or “.” */
const stop = (s: string) => (/[….?!]["”]?$/.test(s) ? s : `${s}.`);

export default defineBank('qcodes', 'B2', [
	// ── generators: a fresh variant every time ──────────────────────────
	{
		id: 'qc-meaning',
		type: 'gen',
		difficulty: 1,
		block: 'operating-codes',
		generate: (r) => {
			const q = r.pick(signalAndOperating);
			const { choices, correct } = choicesFrom(r, q.answer, signalAndOperating.map((c) => c.answer));
			return {
				type: 'mc',
				prompt: `You receive <b>${q.code}</b> (no question mark). What does it mean?`,
				choices,
				correct,
				explain: `${q.code} as a statement: “${q.answer}”. As a question (${q.code}?) it asks: “${q.question}”${q.tip ? ` Tip: ${q.tip}` : ''}`
			};
		}
	},
	{
		id: 'qc-which-code',
		type: 'gen',
		difficulty: 1,
		block: 'operating-codes',
		generate: (r) => {
			const q = r.pick(notDistress);
			const { choices, correct } = choicesFrom(r, q.code, notDistress.map((c) => c.code));
			return {
				type: 'mc',
				prompt: `Which Q-code would you send to say: <i>“${q.answer}”</i>?`,
				choices,
				correct,
				explain: `${stop(`${q.code}: ${q.answer}`)}${q.tip ? ' ' + q.tip : ''}`
			};
		}
	},
	{
		id: 'qc-ask-form',
		type: 'gen',
		difficulty: 1,
		block: 'ask-or-tell',
		generate: (r) => {
			// the prompt gives the statement meaning: this check comes before the code tables, and tests only ask vs tell
			const q = r.pick(notDistress);
			return {
				type: 'mc',
				prompt: `On its own, <b>${q.code}</b> is the statement <i>“${q.answer}”</i>. Using Morse (CW), how do you ask: <i>“${q.question}”</i>`,
				choices: [`${q.code}?`, q.code, `? ${q.code}`, `${q.code} ${q.code}`],
				correct: 0,
				explain: `Add a question mark <b>after</b> the code to turn it into a question: <b>${q.code}?</b> Without it, ${q.code} is a statement. Sending the code twice does not make it a question.`
			};
		}
	},
	{
		id: 'qc-match',
		type: 'gen',
		difficulty: 2,
		block: 'operating-codes',
		generate: (r) => {
			const picks = r.sample(notDistress, 4);
			return {
				type: 'match',
				prompt: 'Match each Q-code with its meaning as a statement.',
				pairs: picks.map((c) => [c.code, c.answer] as [string, string]),
				explain: stop(picks.map((c) => `${c.code} = ${c.answer}`).join('; '))
			};
		}
	},
	{
		id: 'qc-abbr',
		type: 'gen',
		difficulty: 1,
		block: 'abbreviations',
		generate: (r) => {
			const a = r.pick(coreAbbr);
			const { choices, correct } = choicesFrom(r, a.meaning, coreAbbr.map((x) => x.meaning));
			return {
				type: 'mc',
				prompt: `What does the operating abbreviation <b>${a.abbr}</b> mean?`,
				choices,
				correct,
				explain: stop(`${a.abbr}: ${a.meaning}`)
			};
		}
	},

	// ── fixed questions ─────────────────────────────────────────────────
	{
		id: 'qc-qrl-before-cq',
		type: 'mc',
		difficulty: 1,
		block: 'operating-codes',
		prompt: 'You found a quiet spot on 40 m and want to call CQ on CW. What should you send first?',
		choices: ['QRL?', 'QRZ?', 'QRV?', 'QSY?'],
		correct: 0,
		explain:
			'QRL? asks “Is this frequency in use?”. A frequency can sound empty when you only hear one side of a contact. Ask first, then listen.'
	},
	{
		id: 'qc-qrs-action',
		type: 'mc',
		difficulty: 1,
		block: 'operating-codes',
		prompt: 'In a CW contact the other operator sends <b>QRS</b>. What should you do?',
		choices: ['Send more slowly', 'Send faster', 'Reduce your power', 'Stop transmitting'],
		correct: 0,
		explain: 'QRS = “send more slowly”. Its partner QRQ = “send faster”. QRS 15 would ask for 15 words per minute.'
	},
	{
		id: 'qc-qrm-vs-qrn',
		type: 'mc',
		difficulty: 2,
		block: 'signal-codes',
		prompt: 'Crashes of static from a distant thunderstorm are spoiling reception. Which Q-code describes this?',
		choices: ['QRN', 'QRM', 'QSB', 'QRK'],
		correct: 0,
		explain:
			'QRN is natural noise (static, lightning). QRM is interference from other stations or man-made sources. QSB is fading.'
	},
	{
		id: 'qc-qrm-source',
		type: 'mc',
		difficulty: 2,
		block: 'signal-codes',
		prompt: 'A nearby station starts transmitting just 1 kHz from your contact and you can barely copy. You report:',
		choices: ['QRM', 'QRN', 'QSB', 'QRT'],
		correct: 0,
		explain: 'Interference from other transmitters or man-made sources is QRM (“M” for man-made).'
	},
	{
		id: 'qc-qsb',
		type: 'mc',
		difficulty: 1,
		block: 'signal-codes',
		prompt: 'The station you are listening to keeps getting louder and quieter every few seconds. What is that called?',
		choices: ['QSB', 'QRO', 'QRN', 'QRG'],
		correct: 0,
		explain:
			'QSB = fading. On HF it is often caused by multipath: the same signal arriving by different ionospheric paths, adding and cancelling.'
	},
	{
		id: 'qc-qsy',
		type: 'mc',
		difficulty: 1,
		block: 'operating-codes',
		prompt: 'Your contact sends <b>QSY 7.155</b>. What are they suggesting?',
		choices: [
			'Change frequency to 7.155 MHz',
			'Their location is 7.155 km away',
			'Reduce power to 7.155 W',
			'Wait 7 minutes and call on 155'
		],
		correct: 0,
		explain: 'QSY = change frequency. Here: move to 7.155 MHz.'
	},
	{
		id: 'qc-qsx',
		type: 'mc',
		difficulty: 2,
		block: 'operating-codes',
		prompt: 'A rare DX station transmitting on 14.195 MHz says “QSX 14.205”. To work them you should:',
		choices: [
			'Transmit on 14.205 MHz and listen on 14.195 MHz',
			'Transmit and listen on 14.205 MHz',
			'Transmit on 14.195 MHz and listen on 14.205 MHz',
			'Wait 14 minutes before calling'
		],
		correct: 0,
		explain:
			'QSX 14.205 from the DX means “I am listening on 14.205 MHz”. They work “split”: they transmit on one frequency and listen on another, so the crowd of callers (the “pile-up”) does not cover them.'
	},
	{
		id: 'qc-qrx',
		type: 'mc',
		difficulty: 1,
		block: 'operating-codes',
		prompt: 'Mid-contact, your partner sends “QRX 5”. What does that mean?',
		choices: ['Please wait, I will be back in about 5 minutes', 'Your readability is 5', 'Move up 5 kHz', 'I am 5 km away'],
		correct: 0,
		explain: 'QRX = wait / I will call you again. A short number after it usually means minutes.'
	},
	{
		id: 'qc-qrz',
		type: 'mc',
		difficulty: 1,
		block: 'operating-codes',
		prompt: 'Several stations answered your CQ at once and you could not make out any call sign. You send:',
		choices: ['QRZ?', 'QRL?', 'QSL?', 'QTH?'],
		correct: 0,
		explain: 'QRZ? = “Who is calling me?”. On CW a lone “?” is often used for the same purpose.'
	},
	{
		id: 'qc-qrt',
		type: 'mc',
		difficulty: 1,
		block: 'operating-codes',
		prompt: 'An operator says they are “going QRT”. This means they are:',
		choices: ['Closing down the station', 'Increasing power', 'Moving to another band', 'Waiting for a call back'],
		correct: 0,
		explain: 'QRT = stop sending. “Going QRT” is the everyday way of saying “switching off”.'
	},
	{
		id: 'qc-qrp-meaning',
		type: 'mc',
		difficulty: 2,
		block: 'operating-codes',
		prompt: 'Besides “decrease power”, what does QRP commonly describe?',
		choices: [
			'Operating with low power, typically 5 W or less',
			'Operating from a portable location',
			'Operating on a frequency that is in use',
			'Operating with a directional antenna'
		],
		correct: 0,
		explain: 'QRP operators enjoy making contacts with very little power, typically 5 W (CW) or less.'
	},
	{
		id: 'qc-qth',
		type: 'mc',
		difficulty: 1,
		block: 'station-codes',
		prompt: '“QTH Galway” means:',
		choices: ['My location is Galway', 'My name is Galway', 'I am calling Galway', 'Galway is fading'],
		correct: 0,
		explain: 'QTH = “my location is …”. It is also used as an everyday word for “location” or “home”.'
	},
	{
		id: 'qc-qsl-card',
		type: 'mc',
		difficulty: 1,
		block: 'station-codes',
		prompt: 'What is a QSL card?',
		choices: [
			'A written confirmation of a radio contact',
			'A licence document issued by the regulator',
			'A card listing Q-codes',
			'A band plan summary'
		],
		correct: 0,
		explain: 'QSL = “I acknowledge receipt”. A QSL card (or its electronic equivalent) confirms that a contact took place.'
	},
	{
		id: 'qc-why-q',
		type: 'mc',
		difficulty: 1,
		block: 'what-are-q',
		prompt: 'Why are Q-codes so useful on the amateur bands?',
		choices: [
			'They mean the same thing in every language, and replace whole sentences with three letters',
			'They are encrypted, so other stations cannot read the contact',
			'They are required on voice modes by international law',
			'They let you transmit without giving your call sign'
		],
		correct: 0,
		explain: 'Q-codes are an internationally agreed shorthand. Operators with no common language can still exchange the essentials quickly. Codes are not encryption, and your call sign is always required.'
	},
	{
		id: 'qc-starts-with',
		type: 'mc',
		difficulty: 1,
		block: 'what-are-q',
		prompt: 'Which of the following is written in the standard Q-code format?',
		choices: ['QRZ', 'RQZ', 'QZ', 'QRZQ'],
		correct: 0,
		explain: 'Every Q-code has exactly three letters, and the first is always Q.'
	},
	{
		id: 'qc-qso',
		type: 'mc',
		difficulty: 1,
		block: 'station-codes',
		prompt: '“Thanks for the nice QSO” refers to:',
		choices: ['The radio contact just made', 'The signal report', 'The QSL card', 'The weather'],
		correct: 0,
		explain: 'QSO is also used for the contact itself: a two-way communication between stations.'
	},
	{
		id: 'qc-phone-question',
		type: 'mc',
		difficulty: 2,
		block: 'ask-or-tell',
		prompt: 'On a voice (phone) contact, how do you make a Q-code into a question?',
		choices: [
			'Say it with a questioning tone of voice',
			'Say “question mark” before the code',
			'Repeat the code three times',
			'Q-codes cannot be used on phone'
		],
		correct: 0,
		explain:
			'On CW you add “?”. On phone you simply ask it as a question: “QSL?”. Q-codes on phone are common but plain language is often clearer.'
	},
	{
		id: 'qc-qrk',
		type: 'mc',
		difficulty: 2,
		block: 'signal-codes',
		prompt: 'QRK? asks about the:',
		choices: ['Readability of my signals', 'Strength of my signals', 'Exact frequency', 'Location of your station'],
		correct: 0,
		explain:
			'QRK? = “What is the readability of my signals?”. Readability is also the R in an RST report (R1–R5).'
	},
	{
		id: 'qc-qro-tf',
		type: 'mc',
		difficulty: 1,
		block: 'operating-codes',
		keepOrder: true,
		prompt: 'True or false: <b>QRO</b> means “decrease your power”.',
		choices: ['True', 'False'],
		correct: 1,
		explain: 'False. QRO = increase power; QRP = decrease power.'
	},
	{
		id: 'qc-qru',
		type: 'mc',
		difficulty: 2,
		block: 'operating-codes',
		prompt: 'At the end of a contact the other operator sends “QRU”. They mean:',
		choices: ['I have nothing more for you', 'I am ready', 'I am busy', 'Please repeat'],
		correct: 0,
		explain: 'QRU = “I have nothing for you”. It often politely signals the contact can end.'
	},
	{
		id: 'qc-qrv',
		type: 'mc',
		difficulty: 1,
		block: 'operating-codes',
		prompt: '“I will be QRV on 2 m tonight” means the operator will be:',
		choices: ['Ready and available on the 2 m band', 'Off the air on 2 m', 'Using low power on 2 m', 'Listening only on 2 m'],
		correct: 0,
		explain: 'QRV = I am ready. In everyday use, “QRV on a band” means active and available there.'
	},
	{
		id: 'qc-quf',
		type: 'mc',
		difficulty: 2,
		section: 'B3',
		block: 'distress-code',
		prompt: 'QUF relates to:',
		choices: ['Distress signals', 'Contest exchanges', 'Satellite operation', 'Power reduction'],
		correct: 0,
		explain:
			'QUF? = “Have you received the distress signal sent by …?”. Distress traffic always has priority: stop, listen, and pass the message to the emergency services.'
	},
	{
		id: 'qc-de',
		type: 'mc',
		difficulty: 1,
		block: 'abbreviations',
		prompt: 'In “EI2ABC <b>DE</b> G4XYZ K”, which station is transmitting?',
		choices: ['G4XYZ', 'EI2ABC', 'Both', 'Neither: it is a CQ call'],
		correct: 0,
		explain:
			'DE means “from”. The format is “called station DE calling station”. G4XYZ is calling EI2ABC, and K invites EI2ABC to reply.'
	},
	{
		id: 'qc-k',
		type: 'mc',
		difficulty: 1,
		block: 'abbreviations',
		prompt: 'What does <b>K</b> at the end of a CW transmission mean?',
		choices: ['Over: go ahead and transmit', 'Kilohertz', 'Okay, contact finished', 'Keep listening, more follows'],
		correct: 0,
		explain: 'K is an invitation to transmit, like saying “over” on phone.'
	},
	{
		id: 'qc-sked',
		type: 'mc',
		difficulty: 2,
		block: 'abbreviations',
		prompt: 'Two operators set up a SKED. What is that?',
		choices: [
			'A contact planned and agreed in advance',
			'A sudden band opening',
			'A signal report',
			'A list of call signs'
		],
		correct: 0,
		explain: 'SKED = scheduled contact: an agreed time and frequency to meet.'
	},
	{
		id: 'qc-cq-order',
		type: 'order',
		section: 'B7',
		difficulty: 2,
		block: 'in-the-wild',
		prompt: 'Put this beginning of a CW contact into the right order.',
		items: [
			'QRL?',
			'(silence: nobody answers)',
			'QRL? once more, to be sure',
			'CQ CQ CQ DE EI9QRV EI9QRV EI9QRV K',
			'EI9QRV DE DL1ABC KN',
			'DL1ABC DE EI9QRV GM UR RST 579 579 QTH DUBLIN …'
		],
		explain:
			'Check the frequency is free: QRL?, listen, and ask once more before you call. Then call CQ: CQ three times, DE, your call three times, K (anyone may answer). The answering station sends your call DE theirs and KN (only you may reply). You reply with a greeting, signal report and QTH.'
	},
	{
		id: 'qc-decode-line',
		type: 'mc',
		difficulty: 3,
		block: 'in-the-wild',
		prompt:
			'Decode: <code>EI9QRV DE F5XYZ R TNX RPRT QSB HR QTH LYON PSE QSL? K</code>. What is F5XYZ asking at the end?',
		choices: [
			'Please confirm you received this',
			'Please send your location',
			'Please change frequency',
			'Please increase power'
		],
		correct: 0,
		explain:
			'“R” = received; “TNX RPRT” = thanks for the report; “QSB HR” = fading here; “QTH LYON” = I am in Lyon; “PSE QSL?” = please confirm receipt; “K” = over.'
	}
]);
