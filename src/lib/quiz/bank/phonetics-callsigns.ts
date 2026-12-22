import { defineBank, choicesFrom } from './define';
import type { Rng } from '../rng';
import { splitAbbr } from '../../content/glossary';
import { IMPOSTORS, LETTERS, LETTER_BY_CH, DIGIT_BY_CH, impostorNote, sayWords, showCall, spellWords } from '../../content/data/phonetic';
import {
	BROKEN_REASONS,
	FAMILIES,
	PLACES,
	REASON_TEXT,
	blocked,
	diagnose,
	letters,
	notADigit,
	randomBroken,
	randomValid,
	stationFrom,
	validSplits,
	type BrokenReason
} from '../../content/data/callsigns';

const EUROPE = PLACES.filter((p) => p.group !== 'Ireland & UK' && p.group !== 'North America');
const UK = PLACES.filter((p) => p.group === 'Ireland & UK' && p.id !== 'IE');
/** Irish offshore islands used in questions (EJ territory), with a short "where" for prompts. */
const ISLANDS = [
	{ name: 'Tory Island', where: 'off the Donegal coast' },
	{ name: 'Arranmore', where: 'off the Donegal coast' },
	{ name: 'Clare Island', where: 'off the Mayo coast' },
	{ name: 'Cape Clear Island', where: 'off the Cork coast' }
];
const byPre = (pre: string) => PLACES.find((p) => p.forms.some((f) => f.pre === pre))!;
/** "a, b and c" */
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** Call signs and their pieces are not abbreviations ("OM" is Slovakia, not "old man"; a suffix "DX" is not "long
 *  distance"). Where the quiz's automatic tooltips would grab one, empty comments between the characters stop it. */
const noTip = (t: string) => (splitAbbr(t).some((x) => x.abbr) ? [...t].join('<!---->') : t);
/** A call sign (or part of one) as text a student reads: slashed zero, and no abbreviation tooltip. */
const shown = (c: string) => noTip(showCall(c));
const call = (c: string) => `<b class="mono">${shown(c)}</b>`;
/** "the Netherlands", "the Isle of Man", "Spain" */
const theName = (name: string) => (['Netherlands', 'Isle of Man', 'USA'].includes(name) ? `the ${name}` : name);

/** How each broken rule shows up, in a sentence. */
const BROKEN_HOW: Record<BrokenReason, string> = {
	prefix: 'The characters in front of the digit are all digits, but the prefix needs at least one letter.',
	digit: 'There is no digit in place 2 or 3, so the prefix is not followed by its single digit.',
	'suffix-end': 'The last character is a digit. The suffix must end in a letter.',
	'suffix-long': 'After the digit come more than 4 characters. The suffix may have 4 at most.'
};


/** A random Irish call sign: EI, a digit (not 0), 2–3 letters. */
function irish(r: Rng): string {
	return `EI${r.int(2, 9)}${letters(r, r.int(2, 3))}`;
}

/** Swap one character's code word for a look-alike that is not on the list. */
function withImpostor(r: Rng, words: string[], cs: string, at: number): { words: string[]; used: string } {
	const used = r.pick(IMPOSTORS[cs[at]]).word;
	const out = words.slice();
	out[at] = used;
	return { words: out, used };
}

/** Sound traps: what a careless listener writes down for each spoken word. */
const TRAPS: Record<string, { to: string; why: string }> = {
	Q: { to: 'K', why: 'keh-BECK starts with a K sound, but it is Quebec: Q' },
	C: { to: 'S', why: 'SHAR-lee (one way of saying Charlie) starts with an S sound, but it is C' },
	X: { to: 'E', why: 'ECKS-ray starts with an E sound, but it is X-ray: X' },
	E: { to: 'X', why: 'ECK-oh sounds a bit like “ex”, but it is Echo: E' },
	U: { to: 'Y', why: 'YOU-nee-form starts with a Y sound, but it is Uniform: U' },
	'3': { to: 'T', why: 'TREE is the digit 3, not the letter T' },
	'5': { to: 'F', why: 'FIFE is the digit 5, not the letter F' },
	'8': { to: 'A', why: 'AIT is the digit 8, not the letter A' },
	'9': { to: 'N', why: 'NIN-er is the digit 9, not the letter N' }
};

const SITUATIONS: { where: string; kind: 'M' | 'MM' | 'plain' | 'EJ'; why: string }[] = [
	{ where: 'with a radio fitted in your car, driving to work', kind: 'M', why: 'A station installed in a land vehicle adds /M.' },
	{ where: 'on a yacht at sea, with the skipper’s permission', kind: 'MM', why: 'On any water you are maritime mobile: /MM.' },
	{ where: 'on a small boat on a lake, with the owner’s permission', kind: 'MM', why: 'Lakes count as water too: /MM, not /M.' },
	{ where: 'on a canal barge, with the owner’s permission', kind: 'MM', why: 'Canals and rivers are water: /MM.' },
	{ where: 'on a hilltop with a handheld radio, having walked up', kind: 'plain', why: 'Walking is not a vehicle, and /P is not allowed: plain call sign.' },
	{ where: 'in a tent at a campsite, away from your home address', kind: 'plain', why: 'A tent is not a vehicle or a boat, and /P is not allowed: plain call sign.' },
	{ where: 'on Tory Island, an Irish offshore island', kind: 'EJ', why: 'On an Irish offshore island you swap EI for EJ, with no slash.' }
];

function form(base: string, kind: 'M' | 'MM' | 'plain' | 'EJ' | 'P' | 'QRP' | 'EJ/'): string {
	switch (kind) {
		case 'M':
			return `${base}/M`;
		case 'MM':
			return `${base}/MM`;
		case 'plain':
			return base;
		case 'EJ':
			return base.replace(/^EI/, 'EJ');
		case 'EJ/':
			return `EJ/${base}`;
		case 'P':
			return `${base}/P`;
		case 'QRP':
			return `${base}/QRP`;
	}
}

export default defineBank('phonetics-callsigns', 'B4', [
	// ── why spell with words ────────────────────────────────────────────────
	{
		id: 'pc-why-purpose',
		type: 'mc',
		difficulty: 1,
		block: 'why-spell',
		section: 'B1',
		prompt: 'What is the main reason radio amateurs spell with words such as Alfa, Bravo and Charlie?',
		choices: [
			'So that letters and call signs get through correctly despite noise, weak signals or a language barrier',
			'So that people listening in cannot understand the message',
			'To make each transmission shorter',
			'To show which country the station is in'
		],
		correct: 0,
		explain:
			'Plain letters like B, D, P and T sound almost the same on a crackly signal. A whole word gives the listener several sounds to recognise, so it survives noise. It makes a transmission longer, not shorter; hiding the meaning of messages is not allowed for amateurs; and the country comes from the call sign’s prefix.'
	},
	{
		id: 'pc-why-mode',
		type: 'mc',
		difficulty: 1,
		block: 'why-spell',
		section: 'B1',
		prompt: 'On which kind of transmission do radio amateurs mostly use the spelling alphabet?',
		choices: ['Voice (phone)', 'Morse code (CW)', 'Digital text modes typed on a keyboard', 'Only in emergencies'],
		correct: 0,
		explain:
			'The spelling alphabet is for speech, where letters get misheard. In Morse each letter is its own pattern of dots and dashes, and operators use Q-codes as shorthand. Typed modes show the letters exactly. Emergencies are an important use, but the alphabet is used on every voice contact.'
	},
	{
		id: 'pc-why-rhyme',
		type: 'mc',
		difficulty: 2,
		block: 'why-spell',
		section: 'B1',
		prompt: 'Spoken as plain letter names over a noisy voice channel, which group of letters is the easiest to mix up?',
		choices: ['B, D, P, T and V', 'H, O, W, Y and Z', 'A, L, O, R and W', 'F, H, I, Q and R'],
		correct: 0,
		explain:
			'Bee, dee, pee, tee, vee: all five end in the same “ee” sound. Only the short first consonant tells them apart, and that is exactly what noise wipes out. In each of the other groups no two names rhyme (aitch, oh, double-yoo, wye, zed), so they are much harder to mix up.'
	},
	{
		id: 'pc-why-names',
		type: 'mc',
		difficulty: 1,
		block: 'why-spell',
		section: 'B1',
		prompt: 'The international radiotelephony spelling alphabet is also widely known as…',
		choices: ['the NATO or ICAO phonetic alphabet', 'the Morse alphabet', 'the Q-code', 'the IARU contest alphabet'],
		correct: 0,
		explain:
			'It is one list with several names. Military forces (NATO) and air traffic (ICAO) use the very same 26 words as radio amateurs. Morse code and the Q-code are different systems, and there is no separate contest alphabet.'
	},
	{
		id: 'pc-itu-when',
		type: 'mc',
		difficulty: 1,
		block: 'why-spell',
		section: 'B1',
		prompt: 'According to the ITU Radio Regulations, when must the spelling alphabet be used?',
		choices: [
			'Whenever call signs, words or abbreviations need to be spelled out',
			'Only during an emergency',
			'Only when the other station asks for it',
			'Only on the HF bands'
		],
		correct: 0,
		explain:
			'The rule covers every time something has to be spelled out: a call sign, a word or an abbreviation. In practice that is mostly on voice. An emergency or a request are just two of those times, and the band makes no difference.'
	},

	// ── Alfa to Zulu ────────────────────────────────────────────────────────
	{
		id: 'pc-letter-word',
		type: 'gen',
		difficulty: 1,
		block: 'alphabet',
		section: 'B1',
		generate: (r) => {
			const l = r.pick(LETTERS);
			const imps = IMPOSTORS[l.ch].map((i) => i.word);
			return {
				type: 'mc',
				prompt: `What is the spelling-alphabet word for the letter <b>${l.ch}</b>?`,
				choices: [l.word, ...imps.slice(0, 3)],
				correct: 0,
				explain: `${l.ch} is <b>${l.word}</b>, said ${l.say}. ${imps
					.slice(0, 3)
					.map((w) => impostorNote(w))
					.join(' ')}`
			};
		}
	},
	{
		id: 'pc-spell-call',
		type: 'gen',
		difficulty: 1,
		block: 'alphabet',
		section: 'B1',
		generate: (r) => {
			let c = '';
			do c = stationFrom(r, r.pick(PLACES));
			while (c.includes('0'));
			const words = spellWords(c);
			const at = r.sample(
				[...c].map((ch, i) => (/[A-Z]/.test(ch) ? i : -1)).filter((i) => i >= 0),
				3
			);
			const wrong = at.map((i) => withImpostor(r, words, c, i));
			return {
				type: 'mc',
				prompt: `Which is the correct way to spell the call sign ${call(c)}?`,
				choices: [words.join(' '), ...wrong.map((w) => w.words.join(' '))],
				correct: 0,
				explain: `${call(c)} is <b>${words.join(' ')}</b>. The other answers each slip in a word that is not on the list: ${[
					...new Set(wrong.map((w) => impostorNote(w.used)))
				].join(' ')}`
			};
		}
	},
	{
		id: 'pc-decode-spoken',
		type: 'gen',
		difficulty: 3,
		block: 'alphabet',
		section: 'B1',
		generate: (r) => {
			const TRAP_DIGITS = [3, 5, 8, 9];
			const place = r.pick(EUROPE.filter((p) => p.forms[0].digits.some((d) => TRAP_DIGITS.includes(d))));
			const f = place.forms[0];
			const digit = r.pick(f.digits.filter((d) => TRAP_DIGITS.includes(d)));
			const trapLetters = r.sample(['Q', 'C', 'X', 'E', 'U'], 2);
			const suffix = r.shuffle([...trapLetters, ...(r.chance(0.5) ? [letters(r, 1)] : [])]).join('');
			const c = `${f.pre}${digit}${suffix}`;
			const trapAt = [...c].map((ch, i) => (TRAPS[ch] && i >= f.pre.length ? i : -1)).filter((i) => i >= 0);
			const chosen = r.sample(trapAt, 3);
			const wrong = chosen.map((i) => c.slice(0, i) + TRAPS[c[i]].to + c.slice(i + 1));
			// Charlie has two accepted sounds; the S-sounding one is the trap
			const spoken = sayWords(c)
				.map((w) => (w === 'CHAR-lee' ? 'SHAR-lee' : w))
				.join(' ');
			return {
				type: 'mc',
				prompt: `Through some noise you hear: <i>${spoken}</i>. Which call sign was sent?`,
				choices: [c, ...wrong],
				correct: 0,
				explain: `${spoken} spells <b>${c}</b>. Each wrong answer writes down the first sound instead of the word: ${chosen
					.map((i) => TRAPS[c[i]].why)
					.join('; ')}.`
			};
		}
	},
	{
		id: 'pc-match-letters',
		type: 'gen',
		difficulty: 2,
		block: 'alphabet',
		section: 'B1',
		generate: (r) => {
			const picks = r.sample([...'CKQUYEXIGJS'], 5).map((ch) => LETTER_BY_CH.get(ch)!);
			return {
				type: 'match',
				prompt: 'Match each letter with the way its code word is said.',
				pairs: picks.map((l) => [`<b>${l.ch}</b>`, l.say] as [string, string]),
				explain: picks.map((l) => `${l.ch} = ${l.word} (${l.say})`).join(', ') + '. Go by the word, not the first sound: keh-BECK is Q, not K.'
			};
		}
	},
	{
		id: 'pc-roger',
		type: 'mc',
		difficulty: 2,
		block: 'alphabet',
		section: 'B1',
		prompt: 'You are spelling a call sign that contains the letter R. Which word do you use for it?',
		choices: ['Romeo', 'Roger', 'Radio', 'Robert'],
		correct: 0,
		explain:
			'R is Romeo. You will often hear “Roger” on the air, but that is a separate word meaning “received, understood”. When you spell, R is always Romeo. Radio is a home-made word and Robert is a first name: neither is on the list, so a listener is not expecting them.'
	},
	{
		id: 'pc-mixing',
		type: 'mc',
		difficulty: 2,
		block: 'alphabet',
		section: 'B1',
		prompt:
			'On a noisy band you hear a station spell its call sign as “Echo India Seven Kilowatt Zanzibar”. What is the best advice for that operator?',
		choices: [
			'Use only the standard code words: they are what every listener expects',
			'It is fine, as long as each word starts with the right letter',
			'Fun words are fine in the suffix, as long as the prefix is spelled properly',
			'Mixing in words from other alphabets makes a call sign clearer'
		],
		correct: 0,
		explain:
			'Listeners all over the world have learned the same 26 words, so their ears are tuned to them. A home-made word like Kilowatt or Zanzibar can be misheard or simply not recognised, and switching between word sets in one call sign is the most confusing of all.'
	},

	// ── numbers ─────────────────────────────────────────────────────────────
	{
		id: 'pc-say-digit',
		type: 'gen',
		difficulty: 1,
		block: 'numbers',
		section: 'B1',
		generate: (r) => {
			// only digits whose radio form sounds different from the plain word (FOW-er and AIT are just four and eight)
			const PARTNER: Record<string, string> = { '3': '2', '5': '9', '9': '5' };
			const d = DIGIT_BY_CH.get(r.pick(['3', '5', '9']))!;
			const p = DIGIT_BY_CH.get(PARTNER[d.ch])!;
			return {
				type: 'mc',
				prompt: `How is the digit <b>${d.ch}</b> said on the air in the spelling alphabet?`,
				choices: [d.say, d.figure.toUpperCase(), d.name.toUpperCase(), p.say],
				correct: 0,
				explain: `${d.ch} is said <b>${d.say}</b>. ${d.figure} is from the ITU figure code, which radio amateurs don’t use. Plain ${d.name.toUpperCase()} is the everyday word the radio form replaces, and ${p.say} is the digit ${p.ch}.`
			};
		}
	},
	{
		id: 'pc-hear-digit',
		type: 'gen',
		difficulty: 2,
		block: 'numbers',
		section: 'B1',
		generate: (r) => {
			const POOLS: Record<string, { wrong: string[]; why: string }> = {
				'5': { wrong: ['The letter F', 'The digit 9', 'The digit 4'], why: 'It starts with an F sound, but it is a digit. Five and nine share the same long “eye” sound, so five gets a crisp F ending (FIFE) and nine an extra syllable (NIN-er).' },
				'3': { wrong: ['The letter T', 'The digit 2', 'The letter E'], why: 'It drops the “th” of three so that everyone can say it, but it is still a digit.' },
				'8': { wrong: ['The letter A', 'The letter H', 'The digit 6'], why: 'AIT is how eight is said; it is not the letter A.' },
				'9': { wrong: ['The letter N', 'The digit 5', 'The digit 1'], why: 'The extra “er” keeps nine apart from five.' },
				'0': { wrong: ['The letter O', 'The letter Z', 'The digit 2'], why: 'Zero is a digit; the letter O would be Oscar. Written down, zero is often Ø.' },
				'1': { wrong: ['The letter W', 'The digit 9', 'The digit 7'], why: 'WUN is simply “one”, spelled the way it sounds.' },
				'4': { wrong: ['The letter F', 'The digit 5', 'The digit 2'], why: 'FOW-er is four, said in two clear syllables.' }
			};
			const ch = r.pick(Object.keys(POOLS));
			const d = DIGIT_BY_CH.get(ch)!;
			const pool = POOLS[ch];
			return {
				type: 'mc',
				prompt: `In the middle of a call sign you hear <b>“${d.say}”</b>. Which character was sent?`,
				choices: [`The digit ${ch}`, ...pool.wrong],
				correct: 0,
				explain: `${d.say} is the radio way of saying <b>${ch}</b>. ${pool.why}`
			};
		}
	},
	{
		id: 'pc-figure-code',
		type: 'mc',
		difficulty: 1,
		block: 'numbers',
		section: 'B1',
		prompt: 'You read about the words Unaone, Bissotwo and Novenine. What are they?',
		choices: [
			'ITU figure-code words for digits, which radio amateurs do not use',
			'The way radio amateurs say digits on the air',
			'Morse code abbreviations',
			'Codes used to swap scores in radio contests'
		],
		correct: 0,
		explain:
			'They come from the ITU figure code, a separate list of number words. Its letters are the same as ours, but radio amateurs say digits the ICAO way: WUN, TOO, NIN-er. If you see Unaone or Novenine as an answer option, it is a trap.'
	},
	{
		id: 'pc-slashed-zero',
		type: 'mc',
		difficulty: 1,
		block: 'numbers',
		section: 'B1',
		prompt: 'Why is zero often written with a stroke through it (Ø) in logs and call signs?',
		choices: [
			'To tell it apart from the letter O',
			'To mark a special event station',
			'It is a Nordic letter showing the station’s country',
			'To mark a club station'
		],
		correct: 0,
		explain:
			'On a screen or in handwriting, 0 and O look almost identical, and in a call sign both are possible. The stroke makes it clear it is the digit. It only looks like the Danish and Norwegian letter Ø; it says nothing about the country or the type of station.'
	},

	// ── anatomy of a call sign ─────────────────────────────────────────────
	{
		id: 'pc-parts-order',
		type: 'order',
		difficulty: 1,
		block: 'structure',
		prompt: 'Put the three sections of a normal call sign in order, first to last.',
		items: ['Prefix: 1 or 2 characters, at least one a letter', 'One single digit', 'Suffix: up to 4 characters, ending in a letter'],
		explain: 'Prefix (it shows the country), then one digit, then the suffix that makes the call sign yours. In SP4KZ: SP, 4, KZ.'
	},
	{
		id: 'pc-prefix-rule',
		type: 'mc',
		difficulty: 1,
		block: 'structure',
		prompt: 'Under the normal rules, the first section of a call sign (the prefix) is…',
		choices: [
			'one or two characters, at least one of them a letter',
			'always exactly two letters',
			'up to three characters of any kind',
			'two letters followed by a digit'
		],
		correct: 0,
		explain:
			'F (France) is one letter, SP (Poland) two letters, 9H (Malta) a digit and a letter, S5 (Slovenia) a letter and a digit. The digit that comes after the prefix is a section of its own: in HB9QK the prefix is HB, the digit 9.'
	},
	{
		id: 'pc-suffix-max',
		type: 'numeric',
		difficulty: 1,
		block: 'structure',
		prompt: 'Under the normal rules, what is the largest number of characters the last section (the suffix) of a call sign may have? Answer in characters.',
		answer: 4,
		unit: 'characters',
		tolerance: 0,
		distractors: [3, 5, 6],
		explain: 'At most 4 characters, and the last one must be a letter: EI4KQXV is fine, EI4KQXVB is one too many.'
	},
	{
		id: 'pc-split-suffix',
		type: 'gen',
		difficulty: 2,
		block: 'structure',
		generate: (r) => {
			const numberFirst = PLACES.filter((p) => ['9H', '9A', '5B'].includes(p.forms[0].pre) || p.group === 'Ireland & UK');
			let c = '';
			do {
				const place = r.chance(0.5) ? r.pick(numberFirst) : r.pick(EUROPE);
				c = stationFrom(r, place, { suffix: [2, 3] });
				if (place.group === 'Ireland & UK' && place.id !== 'IE') c = `2${place.visit.slice(1) || 'E'}${r.int(0, 1)}${letters(r, 3)}`;
			} while (validSplits(c).length !== 1);
			const s = validSplits(c)[0];
			const { choices, correct } = choicesFrom(r, s.suffix, [s.digit + s.suffix, c.slice(1), s.prefix, s.prefix + s.digit]);
			return {
				type: 'mc',
				prompt: `In the call sign ${call(c)}, which part is the suffix?`,
				choices: choices.map(shown),
				correct,
				explain: `Find the call sign’s own digit first (the one in place 2 or 3): <b>${showCall(s.digit)}</b>. Everything before it is the prefix (${shown(s.prefix)}), everything after it is the suffix: <b>${shown(s.suffix)}</b>.`
			};
		}
	},
	{
		id: 'pc-valid-pick',
		type: 'gen',
		difficulty: 2,
		block: 'structure',
		generate: (r) => {
			const good = randomValid(r);
			const reasons = r.sample(BROKEN_REASONS, 3).map((b) => b.id);
			const bad = reasons.map((why) => randomBroken(r, why));
			// S55D also splits as S·5·5D; the real prefix is the 2-character reading (S5)
			const s = validSplits(good).slice(-1)[0];
			return {
				type: 'mc',
				prompt: 'Which of these call signs is correctly formed under the normal rules?',
				choices: [good, ...bad].map(shown),
				correct: 0,
				explain: `${call(good)}: prefix ${shown(s.prefix)}, digit ${showCall(s.digit)}, suffix ${shown(s.suffix)}. The others: ${bad
					.map((b, i) => `${shown(b)}: ${REASON_TEXT[reasons[i]].toLowerCase()}`)
					.join('; ')}.`
			};
		}
	},
	{
		id: 'pc-invalid-why',
		type: 'gen',
		difficulty: 2,
		block: 'structure',
		generate: (r) => {
			const why: BrokenReason = r.pick(BROKEN_REASONS).id;
			const c = randomBroken(r, why);
			return {
				type: 'mc',
				prompt: `Why is ${call(c)} not a correctly formed call sign?`,
				choices: BROKEN_REASONS.map((b) => b.text),
				correct: BROKEN_REASONS.findIndex((b) => b.id === why),
				explain: `${BROKEN_HOW[why]} Check in this order: does it end in a letter? Is there a digit in place 2 or 3? Then look in front of and behind that digit.`
			};
		}
	},
	{
		id: 'pc-valid-tricky',
		type: 'gen',
		difficulty: 3,
		block: 'structure',
		generate: (r) => {
			const kind = r.int(0, 2);
			let good: string;
			if (kind === 0) good = `${r.pick(['F', 'I', 'K', 'W', 'N', 'G', 'M'])}${r.int(2, 9)}${letters(r, 1)}`;
			else if (kind === 1) {
				const pre = r.pick(['2E', '9H', '9A', '2M', '2W']);
				good = `${pre}${pre === '9H' ? 1 : pre === '9A' ? r.int(1, 9) : r.int(0, 1)}${letters(r, 3)}`;
			}
			// not EI: normal Irish suffixes are letters only, so EI95FY would look like a special event call
			else good = `${r.pick(['DL', 'OZ', 'SP', 'OH'])}${r.int(2, 9)}${r.int(1, 9)}${letters(r, 2)}`;
			// broken ones that still look like call signs: a real prefix, then one rule broken
			const picked = r.sample(BROKEN_REASONS, 3).map((b) => randomBroken(r, b.id));
			const NOTE = [
				'a one-letter prefix and a one-letter suffix are both allowed',
				'a prefix may start with a digit, as long as it has a letter',
				'the suffix may contain a digit, as long as it ends in a letter'
			];
			return {
				type: 'mc',
				prompt: 'Only one of these call signs follows the normal rules. Which one?',
				choices: [good, ...picked].map(shown),
				correct: 0,
				explain: `${call(good)} looks odd but is fine: ${NOTE[kind]}. Rule 3 says the suffix has up to 4 characters and the last one must be a letter. The others: ${picked
					.map((b) => `${shown(b)}: ${REASON_TEXT[diagnose(b)!].toLowerCase()}`)
					.join('; ')}.`
			};
		}
	},
	{
		id: 'pc-decode-validate',
		type: 'gen',
		difficulty: 3,
		block: 'structure',
		generate: (r) => {
			const pick = r.pick(['valid', 'valid', 'prefix', 'digit', 'suffix-end', 'suffix-long'] as const);
			let c = '';
			do c = pick === 'valid' ? randomValid(r) : randomBroken(r, pick);
			while (c.includes('0'));
			const OK = 'It is correctly formed';
			const answer = pick === 'valid' ? OK : REASON_TEXT[pick];
			const { choices, correct } = choicesFrom(
				r,
				answer,
				[OK, ...BROKEN_REASONS.map((b) => b.text)].filter((t) => t !== answer)
			);
			const s = validSplits(c).slice(-1)[0]; // S5 calls: prefix S5, not S
			return {
				type: 'mc',
				prompt: `A station spells its call sign: <i>${spellWords(c).join(' ')}</i>. You write it down and check it against the normal rules. What do you find?`,
				choices,
				correct,
				explain:
					pick === 'valid'
						? `Written down it is ${call(c)}: prefix ${shown(s.prefix)}, digit ${showCall(s.digit)}, suffix ${shown(s.suffix)}. It ends in a letter and the suffix has no more than 4 characters, so it is correctly formed.`
						: `Written down it is ${call(c)}. ${BROKEN_HOW[pick]}`
			};
		}
	},

	// ── prefixes ────────────────────────────────────────────────────────────
	{
		id: 'pc-prefix-tells',
		type: 'mc',
		difficulty: 1,
		block: 'prefixes',
		prompt: 'What does the prefix at the start of a call sign tell you?',
		choices: [
			'Which country the station is licensed in (sometimes also a region or licence class)',
			'Which band the station is using',
			'How much power the station is running',
			'How many years the operator has been licensed'
		],
		correct: 0,
		explain:
			'The prefix is like a country code: SP is Poland, EI Ireland. Some countries also use it to show a region (GM is Scotland) or a licence class. Band, power and experience are not part of a call sign.'
	},
	{
		id: 'pc-prefix-country',
		type: 'gen',
		difficulty: 1,
		block: 'prefixes',
		generate: (r) => {
			const place = r.pick([...EUROPE, PLACES.find((p) => p.id === 'IE')!]);
			const c = stationFrom(r, place);
			const pre = place.forms[0].pre;
			const fam = FAMILIES.find((f) => f.includes(pre)) ?? [];
			const near = r.shuffle(fam.filter((x) => x !== pre).map((x) => byPre(x).name));
			const others = r.shuffle(EUROPE.filter((p) => p !== place && !near.includes(p.name)).map((p) => p.name));
			const choices = [place.name, ...[...near, ...others].slice(0, 3)];
			const correct = 0;
			return {
				type: 'mc',
				prompt: `You hear the station ${call(c)}. Which country is it in?`,
				choices,
				correct,
				// the prefix this call sign really has (CT, not the table's CT7; EI or EJ)
				explain: `The prefix <b>${noTip(place.forms.find((f) => c.startsWith(f.pre))!.pre)}</b> belongs to <b>${theName(place.name)}</b>.${
					// "OK and OM are twins": there OM is a prefix too
					place.hook ? ` ${place.hook.replace(/\bOM\b/g, noTip)}` : ''
				}`
			};
		}
	},
	{
		id: 'pc-uk-entity',
		type: 'gen',
		difficulty: 2,
		block: 'prefixes',
		generate: (r) => {
			const place = r.pick(UK);
			const c = stationFrom(r, place, { suffix: [3, 3] });
			const { choices, correct } = choicesFrom(
				r,
				place.name,
				UK.filter((p) => p !== place).map((p) => p.name)
			);
			return {
				type: 'mc',
				prompt: `The station ${call(c)} has a UK-style call sign. Where is it?`,
				choices,
				correct,
				explain: `UK call signs, and those of the Isle of Man, Jersey and Guernsey, start with M, 2 or G, and the <b>second letter</b> says where: I Northern Ireland, M Scotland, W Wales, D Isle of Man, J Jersey, U Guernsey, and none (or the E of 2E) for England. ${shown(c)} is in <b>${theName(place.name)}</b>.`
			};
		}
	},
	{
		id: 'pc-usa-canada',
		type: 'mc',
		difficulty: 1,
		block: 'prefixes',
		prompt: 'Call signs beginning with A, K, N or W come from…',
		choices: ['the USA', 'Canada', 'Wales', 'Norway'],
		correct: 0,
		explain:
			'A, K, N and W are all US prefixes, followed by a digit for the call area. Canada uses VE, Welsh calls have a W as their second letter (GW, MW, 2W), and Norway is LA.'
	},
	{
		id: 'pc-match-prefixes',
		type: 'gen',
		difficulty: 3,
		block: 'prefixes',
		generate: (r) => {
			const fam = r.pick([FAMILIES[0], FAMILIES[1], FAMILIES[2], FAMILIES[3]]);
			const pres = r.sample(fam, 4);
			const shared = pres.every((p) => p[0] === pres[0][0]);
			return {
				type: 'match',
				prompt: 'These prefixes look alike. Match each one with its country.',
				pairs: pres.map((p) => [`<b class="mono">${noTip(p)}</b>`, byPre(p).name] as [string, string]),
				explain:
					pres.map((p) => `${noTip(p)} = ${byPre(p).name}`).join(', ') +
					(shared ? '. Learn them as a family: the first letter is shared, the second one decides.' : '. They look alike, so learn them as a group.')
			};
		}
	},

	// ── issuing ─────────────────────────────────────────────────────────────
	{
		id: 'pc-who-issues',
		type: 'mc',
		difficulty: 1,
		block: 'issuing',
		prompt: 'Who gives a radio amateur their own call sign?',
		choices: [
			'The national regulator, as part of the licence',
			'The ITU, directly to each amateur',
			'The national radio society',
			'You choose one yourself and register it'
		],
		correct: 0,
		explain:
			'The ITU hands each country blocks of prefixes. Inside its blocks, the national regulator (ComReg in Ireland) issues each licensee a unique call sign, and it is written into the licence. Radio societies help with exams and advice but do not issue call signs.'
	},
	{
		id: 'pc-lifetime',
		type: 'mc',
		difficulty: 1,
		block: 'issuing',
		prompt: 'In Ireland, for how long is a radio amateur’s call sign issued?',
		choices: ['For the licensee’s lifetime', 'For 5 years at a time', 'For 10 years', 'Until the licensee moves house'],
		correct: 0,
		explain:
			'Irish call signs are issued for life. Every 5 years you confirm to ComReg that your licence details are still correct, but that check does not change your call sign, and neither does moving house.'
	},
	{
		id: 'pc-change',
		type: 'mc',
		difficulty: 2,
		block: 'issuing',
		prompt: 'In Ireland, on which occasion may an amateur’s call sign change?',
		choices: [
			'When they move from a CEPT Class 2 to a CEPT Class 1 licence',
			'Every 5 years, when they confirm their licence details',
			'When they move to another county',
			'Any time they ask, for a fee'
		],
		correct: 0,
		explain:
			'The one occasion is the step up from Class 2 to Class 1 (the class for which you also show Morse skills), because Class 1 call signs are shorter. The 5-yearly confirmation and a new address leave the call sign as it is.'
	},
	{
		id: 'pc-revoked',
		type: 'mc',
		difficulty: 2,
		block: 'issuing',
		prompt: 'An Irish amateur asks ComReg to cancel their licence. What happens to their call sign?',
		choices: [
			'It is retired for good and never issued to anyone else',
			'It passes to a family member who holds a licence',
			'It is issued to a new licensee after 5 years',
			'It is kept for one year, then issued again'
		],
		correct: 0,
		explain:
			'Like a famous shirt number a club retires, the call sign of a licence that ends, whether you cancel it or ComReg revokes it, is retired permanently and never handed out again. So logs and records can never mix up two different people.'
	},
	{
		id: 'pc-irish-format',
		type: 'gen',
		difficulty: 1,
		block: 'issuing',
		generate: (r) => {
			const d = r.int(2, 9);
			let s = '';
			let pool: { c: string; why: string }[] = [];
			do {
				s = letters(r, r.int(1, 4));
				pool = [
					{ c: `IE${d}${s}`, why: 'the letters are the wrong way round' },
					{ c: `EI${d}${s}${letters(r, 5 - s.length)}`, why: 'the suffix has 5 letters' },
					{ c: `EI${d}${s}${r.int(1, 9)}`, why: 'it ends in a digit' },
					{ c: `EI${notADigit(r)}${s}`, why: 'there is no digit after EI' }
				];
			} while (pool.some((p) => blocked(p.c)));
			const good = `EI${d}${s}`;
			const wrong = r.sample(pool, 3);
			return {
				type: 'mc',
				prompt: 'Which of these is a normal Irish call sign?',
				choices: [good, ...wrong.map((w) => noTip(w.c))],
				correct: 0,
				explain: `A normal Irish call sign is EI, one digit, then 1 to 4 letters: ${call(good)}. ${wrong.map((w) => `${noTip(w.c)}: ${w.why}`).join('; ')}.`
			};
		}
	},
	{
		id: 'pc-visitor-v',
		type: 'mc',
		difficulty: 2,
		block: 'issuing',
		prompt: 'In Ireland, what does the letter V straight after the digit, as in <b class="mono">EI4VKT</b>, show?',
		choices: [
			'A licensed visitor from a country outside CEPT, under a reciprocal agreement',
			'A licence for the VHF bands only',
			'A special event station',
			'A station installed in a vehicle'
		],
		correct: 0,
		explain:
			'Visitors from countries that have not adopted the CEPT arrangement can get an Irish call sign for a short stay if their country has an agreement with Ireland. Their call signs have a V right after the digit. A vehicle station adds /M instead.'
	},
	{
		id: 'pc-special-format',
		type: 'mc',
		difficulty: 2,
		block: 'issuing',
		prompt: 'You hear the call sign <b class="mono">EI25KITE</b>. It breaks the normal rules. What is the most likely explanation?',
		choices: [
			'It is a special event call sign, which may break the normal rules',
			'It must be a mistake: no such call sign can exist',
			'Any call sign starting with EI is automatically valid',
			'It belongs to a visitor from outside CEPT'
		],
		correct: 0,
		explain:
			'After EI and the digit 2 comes “5KITE”: five characters, one too many. Regulators issue special event call signs for occasions such as a festival or an anniversary, and these may break the normal rules. In the exam, judge validity by the normal rules unless the question says otherwise.'
	},

	// ── on the move ─────────────────────────────────────────────────────────
	{
		id: 'pc-which-call',
		type: 'gen',
		difficulty: 2,
		block: 'on-the-move',
		generate: (r) => {
			const base = irish(r);
			const s = r.pick(SITUATIONS);
			const right = form(base, s.kind);
			const WHY: Record<string, string> = {
				P: '/P is not allowed in Ireland.',
				QRP: '/QRP is not allowed in Ireland.',
				'EJ/': 'EJ/ with a slash is for foreign visitors only.',
				M: '/M is only for a station installed in a land vehicle.',
				MM: '/MM is only for operating on water.',
				plain: 'Here a suffix or prefix change is needed.',
				EJ: 'EJ is only for Irish offshore islands.'
			};
			const kinds = (['P', 'M', 'MM', 'plain', 'EJ', 'EJ/', 'QRP'] as const).filter((k) => k !== s.kind);
			const wrong = r.sample(kinds, 3);
			return {
				type: 'mc',
				prompt: `Your call sign is ${call(base)} and you hold an Irish licence. Which call sign do you use ${s.where}?`,
				choices: [right, ...wrong.map((k) => form(base, k))],
				correct: 0,
				explain: `<b>${right}</b>. ${s.why} ${wrong
					.filter((k) => !(k === 'P' && s.why.includes('/P')))
					.map((k) => WHY[k])
					.filter((t, i, a) => a.indexOf(t) === i && t !== WHY.plain)
					.join(' ')}`
			};
		}
	},
	{
		id: 'pc-no-p',
		type: 'mc',
		difficulty: 2,
		block: 'on-the-move',
		prompt:
			'You hold an Irish licence with the call sign <b class="mono">EI6RM</b>. You set up a station in a field for an afternoon, away from your home address. How do you sign?',
		choices: ['EI6RM', 'EI6RM/P', 'EI6RM/M', 'EJ6RM'],
		correct: 0,
		explain:
			'Plain EI6RM. Irish rules allow only two suffixes: /M in a land vehicle and /MM on water. /P used to exist and you will still hear it, but it is not allowed now. EJ is only for the offshore islands.'
	},
	{
		id: 'pc-qrp',
		type: 'mc',
		difficulty: 2,
		block: 'on-the-move',
		prompt:
			'Under an Irish licence you are running just 5 W from home. QRP is radio shorthand for “low power”. May you sign <b class="mono">EI7GT/QRP</b>?',
		choices: [
			'No. Only /M and /MM may be added, but you can say in words that you are on low power',
			'Yes, it is required whenever you run low power',
			'Yes, as long as you also write it in your log',
			'No, and you may not mention your power on the air at all'
		],
		correct: 0,
		explain:
			'No suffix except /M and /MM is allowed in Ireland, so no /QRP and no /P. Nothing stops you saying “I am running low power” in plain words. Some countries, like the USA, do allow /QRP; others, like Belgium, forbid it.'
	},
	{
		id: 'pc-slash-spoken',
		type: 'mc',
		difficulty: 1,
		block: 'on-the-move',
		prompt: 'According to the Irish licence guidelines, how do you say <b class="mono">/MM</b> after your call sign?',
		choices: ['slash maritime mobile', 'slash marine', 'portable maritime', 'slash Mike Mike'],
		correct: 0,
		explain:
			'“Slash maritime mobile”, just as /M is “slash mobile”. You will also hear “stroke” for the slash, which is what the IARU recommends, but the Irish guidelines say “slash”.'
	},
	{
		id: 'pc-ej-irish',
		type: 'mc',
		difficulty: 2,
		block: 'on-the-move',
		prompt: 'You hear the call sign <b class="mono">EJ3KD</b>. What does the EJ tell you?',
		choices: [
			'An Irish licensee operating from an Irish offshore island',
			'A visitor from another country operating in Ireland',
			'An Irish special event station',
			'An Irish station operating from a boat'
		],
		correct: 0,
		explain:
			'EJ is Ireland’s prefix for its offshore islands. An Irish licensee simply swaps EI for EJ there, so EJ3KD is EI3KD at home. A visitor from abroad keeps their own call sign and puts EJ/ in front of it, and a boat adds /MM at the end.'
	},
	{
		id: 'pc-visitor-cept',
		type: 'gen',
		difficulty: 2,
		block: 'on-the-move',
		generate: (r) => {
			const base = irish(r);
			const host = r.pick([...EUROPE, ...UK]);
			const isUk = host.group === 'Ireland & UK';
			const place = theName(host.name);
			const heard = `${host.visit}/${base}`;
			return {
				type: 'mc',
				prompt: `You hear the call sign ${call(heard)}. What does it tell you?`,
				choices: [
					`An Irish licensee operating during a visit to ${place}`,
					`A licensee from ${place} operating during a visit to Ireland`,
					`An Irish station that is in contact with a station in ${place}`,
					`An Irish licensee who has moved to ${place} for good`
				],
				correct: 0,
				explain: `In front of the slash is where the station is now: ${noTip(host.visit)}/ is ${place}. After it comes the operator’s own call sign, ${showCall(base)}, and its EI shows it was issued in Ireland. A visitor from ${place} to Ireland would put EI/ in front of their own call instead. A call sign never names the station you are talking to, and the prefix in front is for short visits: someone who moves abroad for good gets a licence there.${isUk ? ` Careful: ${noTip(host.visit)}/ <i>in front</i> means ${place}, while /M or /MM <i>at the end</i> would mean mobile or maritime mobile.` : ''}`
			};
		}
	},
	{
		id: 'pc-visitor-ireland',
		type: 'gen',
		difficulty: 3,
		block: 'on-the-move',
		generate: (r) => {
			const from = r.pick(EUROPE.filter((p) => !['HB', 'CT'].includes(p.forms[0].pre)));
			const visitor = stationFrom(r, from);
			const island = r.chance(0.5);
			const isl = r.pick(ISLANDS);
			const where = island ? `on ${isl.name}, an island ${isl.where}` : r.pick(['in Galway city', 'in Cork city', 'in Sligo town', 'in Kilkenny']);
			const right = `${island ? 'EJ' : 'EI'}/${visitor}`;
			const other = `${island ? 'EI' : 'EJ'}/${visitor}`;
			const swap = visitor.replace(/^[A-Z0-9]{1,2}(?=\d)/, 'EI');
			return {
				type: 'mc',
				prompt: `A visitor from ${theName(from.name)} with the call sign ${call(visitor)} operates during a short visit to Ireland, <b>${where}</b>. Which call sign is correct?`,
				choices: [right, other, `${visitor}/EI`, swap].map(shown),
				correct: 0,
				explain: `Visitors put Ireland’s prefix in front: <b>EI/</b> on the mainland and <b>EJ/</b> on an Irish offshore island. So here it is ${shown(right)}. The prefix goes in front, and the visitor keeps their own call sign.`
			};
		}
	},
	{
		id: 'pc-ni',
		type: 'mc',
		difficulty: 3,
		block: 'on-the-move',
		prompt: 'An Irish licensee, <b class="mono">EI7GT</b>, takes a handheld radio on a trip to Belfast. Which call sign is correct?',
		choices: ['MI/EI7GT', 'GI/EI7GT', 'EI7GT/MI', 'EI7GT, unchanged, because it is the same island'],
		correct: 0,
		explain:
			'Belfast is in Northern Ireland, part of the UK, so you are a visitor: host prefix in front. The UK asks visitors to use the M forms (MI for Northern Ireland), not the G forms, even though GI calls are also Northern Irish. Same island does not mean same country.'
	},
	{
		id: 'pc-island-pair',
		type: 'gen',
		difficulty: 3,
		block: 'on-the-move',
		generate: (r) => {
			const isl = r.pick(ISLANDS);
			let local = '';
			do local = `EJ${r.int(2, 9)}${letters(r, 2)}`;
			while (blocked(local));
			const from = r.pick(EUROPE.filter((p) => !['HB', 'CT'].includes(p.forms[0].pre)));
			const visitor = stationFrom(r, from);
			const guest = `EJ/${visitor}`;
			const place = theName(from.name);
			return {
				type: 'mc',
				prompt: `On ${isl.name}, an Irish offshore island, you hear two stations: ${call(local)} and ${call(guest)}. Which is true?`,
				choices: [
					`${shown(local)} holds an Irish licence; the other is a visitor from ${place}`,
					`Both hold Irish licences`,
					`${showCall(local)} is a visitor from abroad; the other holds an Irish licence`,
					`Both are visitors from abroad`
				],
				correct: 0,
				explain: `An Irish licensee on an island just swaps EI for EJ, so ${showCall(local)} signs ${showCall(local.replace(/^EJ/, 'EI'))} at home. A visitor keeps their own call sign and puts EJ/ in front: ${shown(visitor)} is from ${place} (${noTip(from.shown)}). An Irish call sign never gets EJ/ with a slash in front.`
			};
		}
	},
	{
		id: 'pc-match-situations',
		type: 'gen',
		difficulty: 2,
		block: 'on-the-move',
		generate: (r) => {
			const base = irish(r);
			const hostId = r.pick(['OZ', 'DL', 'F', 'EA', 'I', 'PA', 'SM', 'OH', '9A']);
			const host = PLACES.find((p) => p.id === hostId)!;
			const isl = r.pick(ISLANDS);
			return {
				type: 'match',
				prompt: `Your Irish call sign is ${call(base)}. Match each situation with the call sign you use.`,
				pairs: [
					['A radio fitted in your car', `${base}/M`],
					['A boat on a lake', `${base}/MM`],
					['A hilltop, with a handheld', base],
					[`${isl.name}, an Irish offshore island`, base.replace(/^EI/, 'EJ')],
					[`On holiday in ${theName(host.name)}`, `${host.visit}/${base}`]
				],
				explain: `/M for a land vehicle, /MM for any water, plain call sign on foot, EJ instead of EI on an Irish island, and ${host.visit}/ in front when visiting ${theName(host.name)}.`
			};
		}
	},

	// ── identifying ─────────────────────────────────────────────────────────
	{
		id: 'pc-id-itu',
		type: 'mc',
		difficulty: 1,
		block: 'identify',
		prompt: 'What do the ITU Radio Regulations say about an amateur station sending its call sign?',
		choices: [
			'It must be sent at short intervals during transmissions',
			'It only needs to be sent at the start of a contact',
			'It must be sent once an hour',
			'It only needs to be sent when another station asks for it'
		],
		correct: 0,
		explain:
			'Every amateur transmission must be identified, and the call sign has to be repeated at short intervals so that anyone tuning in can tell who is on the air. Good practice: at the start and end of each transmission, and often in between.'
	},
	{
		id: 'pc-id-mobile',
		type: 'mc',
		difficulty: 2,
		block: 'identify',
		prompt: 'Under Irish rules, when must a station operating /M or /MM send its call sign and its location?',
		choices: [
			'At the start and end of each contact, or every 30 minutes, whichever is more frequent',
			'Every 10 minutes, whatever happens',
			'Only at the start of each contact',
			'Once an hour, and the call sign alone is enough'
		],
		correct: 0,
		explain:
			'A moving station must say who it is and where it is: at the start and the end of every contact. If a contact goes on, repeat it so that no more than 30 minutes pass without it.'
	},
	{
		id: 'pc-id-full',
		type: 'gen',
		difficulty: 1,
		block: 'identify',
		generate: (r) => {
			const base = irish(r);
			const name = r.pick(['Ciara', 'Tomás', 'Aoife', 'Liam', 'Niamh']);
			return {
				type: 'mc',
				prompt: `Your call sign is ${call(base)}. Which of these is a correct way to identify yourself on the air?`,
				choices: [`“This is ${base}”`, `“This is ${base.slice(2)}”`, `“This is ${name}, in Sligo”`, `“This is ${noTip(base.slice(3))}”`],
				correct: 0,
				explain: `Always your full call sign, exactly as issued: ${base}. The digit and suffix alone, or your first name, do not identify the station, and in Ireland that is against the rules.`
			};
		}
	}
]);
