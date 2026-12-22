/** Q-codes in their modern amateur meaning (ITU origin). Wording is our own. */
export interface QCode {
	code: string;
	/** meaning when sent with "?" */
	question: string;
	/** meaning as a statement / answer */
	answer: string;
	group: 'signal' | 'operating' | 'station' | 'distress';
	/** exam-core codes; others are "nice to know" */
	core: boolean;
	tip?: string;
}

export const QCODES: QCode[] = [
	{ code: 'QRG', question: 'What is my exact frequency?', answer: 'Your exact frequency is …', group: 'operating', core: true, tip: 'G for "gauge" the frequency. Also slang for "frequency".' },
	{ code: 'QRK', question: 'How readable are my signals?', answer: 'The readability of your signals is … (1–5)', group: 'signal', core: true, tip: 'K for "know what I said?"' },
	{ code: 'QRL', question: 'Are you busy? / Is this frequency in use?', answer: 'I am busy / this frequency is in use. Please do not interfere', group: 'operating', core: true, tip: 'Send QRL? before you call CQ on a frequency.' },
	{ code: 'QRM', question: 'Are you suffering interference?', answer: 'I am suffering interference (from other stations / man-made)', group: 'signal', core: true, tip: 'M for Man-made.' },
	{ code: 'QRN', question: 'Are you troubled by static?', answer: 'I am troubled by static (natural noise)', group: 'signal', core: true, tip: 'N for Natural: lightning crashes.' },
	{ code: 'QRO', question: 'Shall I increase transmitter power?', answer: 'Increase transmitter power', group: 'operating', core: true, tip: 'O like "Oomph". Also slang for high power.' },
	{ code: 'QRP', question: 'Shall I decrease transmitter power?', answer: 'Decrease transmitter power', group: 'operating', core: true, tip: 'P for "Petite". QRP operating = low power, usually ≤ 5 W.' },
	{ code: 'QRQ', question: 'Shall I send faster?', answer: 'Send faster', group: 'operating', core: false, tip: 'Q for Quick.' },
	{ code: 'QRS', question: 'Shall I send more slowly?', answer: 'Send more slowly', group: 'operating', core: true, tip: 'S for Slow. "QRS 12" asks for 12 words per minute.' },
	{ code: 'QRT', question: 'Shall I stop sending?', answer: 'Stop sending / I am closing down', group: 'operating', core: true, tip: 'T for Terminate. "Going QRT" = switching off.' },
	{ code: 'QRU', question: 'Have you anything for me?', answer: 'I have nothing for you', group: 'operating', core: true },
	{ code: 'QRV', question: 'Are you ready?', answer: 'I am ready', group: 'operating', core: true, tip: 'V for Very ready. "QRV on 2 m" = active and available there.' },
	{ code: 'QRX', question: 'When will you call me again?', answer: 'Wait / I will call you again at …', group: 'operating', core: true, tip: '"QRX 5" = stand by for five minutes.' },
	{ code: 'QRZ', question: 'Who is calling me?', answer: 'You are being called by …', group: 'operating', core: true, tip: 'Z for "who-Zat?". Use it when you missed a call sign. In Morse a lone "?" often does the same job.' },
	{ code: 'QSB', question: 'Are my signals fading?', answer: 'Your signals are fading', group: 'signal', core: true, tip: 'B for "Bobbing" up and down.' },
	{ code: 'QSL', question: 'Can you acknowledge receipt?', answer: 'I acknowledge receipt', group: 'station', core: true, tip: 'A QSL card is the written confirmation of a contact.' },
	{ code: 'QSO', question: 'Can you communicate with … directly?', answer: 'I can communicate with … directly', group: 'station', core: true, tip: 'Also simply "a contact": "thanks for the QSO".' },
	{ code: 'QSX', question: 'Will you listen on … ?', answer: 'I am listening on … / listen on …', group: 'operating', core: true, tip: 'Used by DX stations working "split": they send on one frequency and listen on another.' },
	{ code: 'QSY', question: 'Shall I change to another frequency?', answer: 'Change to (transmit on) another frequency …', group: 'operating', core: true, tip: '"QSY up 5" = move 5 kHz higher.' },
	{ code: 'QTH', question: 'What is your location?', answer: 'My location is …', group: 'station', core: true, tip: 'Also a plain word for "location", often meaning home: "my QTH".' },
	{ code: 'QUF', question: 'Have you received the distress signal sent by … ?', answer: 'I have received the distress signal sent by …', group: 'distress', core: true, tip: 'Distress traffic: stop, listen, pass it to the emergency services.' }
];

export const CORE_QCODES = QCODES.filter((q) => q.core);

export interface Abbreviation {
	abbr: string;
	meaning: string;
	core: boolean;
}

export const ABBREVIATIONS: Abbreviation[] = [
	{ abbr: 'CQ', meaning: 'General call to any station', core: true },
	{ abbr: 'DE', meaning: 'From (this is): separates the called and the calling call sign', core: true },
	{ abbr: 'K', meaning: 'Over: invitation to transmit', core: true },
	{ abbr: 'BK', meaning: 'Break: used to interrupt a transmission in progress', core: true },
	{ abbr: 'R', meaning: 'Received (all copied; spoken “Roger”), also a general "yes"', core: true },
	{ abbr: 'PSE', meaning: 'Please', core: true },
	{ abbr: 'UR', meaning: 'Your', core: true },
	{ abbr: 'RST', meaning: 'Readability, Strength, Tone report', core: true },
	{ abbr: 'DX', meaning: 'Long distance (usually another continent)', core: true },
	{ abbr: 'OP', meaning: 'Operator', core: true },
	{ abbr: 'MSG', meaning: 'Message', core: true },
	{ abbr: 'SKED', meaning: 'Scheduled contact, agreed in advance', core: true },
	{ abbr: 'TX', meaning: 'Transmitter', core: true },
	{ abbr: 'RX', meaning: 'Receiver', core: true },
	{ abbr: 'CW', meaning: 'Continuous wave: Morse telegraphy', core: true },
	{ abbr: '73', meaning: 'Best regards', core: false },
	{ abbr: 'TNX / TU', meaning: 'Thanks / thank you', core: false },
	{ abbr: 'KN', meaning: 'Over, and only the station I am working may reply', core: false },
	{ abbr: 'SK', meaning: 'End of contact', core: false },
	{ abbr: 'GM', meaning: 'Good morning', core: false },
	{ abbr: 'HR', meaning: 'Here', core: false },
	{ abbr: 'RPRT', meaning: 'Report', core: false },
	{ abbr: 'WX', meaning: 'Weather', core: false },
	{ abbr: 'FB', meaning: 'Fine business: excellent', core: false }
];
