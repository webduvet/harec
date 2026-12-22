/**
 * The international radiotelephony spelling alphabet (the "NATO" / "ICAO" alphabet), the radio way of saying
 * digits, and the look-alike words that are NOT on the list. Used by the phonetics-callsigns lesson, its widgets
 * and its question bank.
 */

export interface Letter {
	ch: string;
	/** the official code word, spelled the official way (Alfa, Juliett) */
	word: string;
	/** how to say it; the CAPITALISED syllable is stressed */
	say: string;
	/** a second accepted way of saying it */
	alt?: string;
	/** the everyday English name of the letter, written as it sounds */
	name: string;
}

export const LETTERS: Letter[] = [
	{ ch: 'A', word: 'Alfa', say: 'AL-fah', name: 'ay' },
	{ ch: 'B', word: 'Bravo', say: 'BRAH-voh', name: 'bee' },
	{ ch: 'C', word: 'Charlie', say: 'CHAR-lee', alt: 'SHAR-lee', name: 'see' },
	{ ch: 'D', word: 'Delta', say: 'DELL-tah', name: 'dee' },
	{ ch: 'E', word: 'Echo', say: 'ECK-oh', name: 'ee' },
	{ ch: 'F', word: 'Foxtrot', say: 'FOKS-trot', name: 'ef' },
	{ ch: 'G', word: 'Golf', say: 'GOLF', name: 'gee' },
	{ ch: 'H', word: 'Hotel', say: 'hoh-TELL', name: 'aitch' },
	{ ch: 'I', word: 'India', say: 'IN-dee-ah', name: 'eye' },
	{ ch: 'J', word: 'Juliett', say: 'JEW-lee-ETT', name: 'jay' },
	{ ch: 'K', word: 'Kilo', say: 'KEY-loh', name: 'kay' },
	{ ch: 'L', word: 'Lima', say: 'LEE-mah', name: 'el' },
	{ ch: 'M', word: 'Mike', say: 'MIKE', name: 'em' },
	{ ch: 'N', word: 'November', say: 'no-VEM-ber', name: 'en' },
	{ ch: 'O', word: 'Oscar', say: 'OSS-cah', name: 'oh' },
	{ ch: 'P', word: 'Papa', say: 'pah-PAH', name: 'pee' },
	{ ch: 'Q', word: 'Quebec', say: 'keh-BECK', name: 'kyoo' },
	{ ch: 'R', word: 'Romeo', say: 'ROW-me-oh', name: 'ar' },
	{ ch: 'S', word: 'Sierra', say: 'see-AIR-rah', name: 'ess' },
	{ ch: 'T', word: 'Tango', say: 'TANG-go', name: 'tee' },
	{ ch: 'U', word: 'Uniform', say: 'YOU-nee-form', alt: 'OO-nee-form', name: 'yoo' },
	{ ch: 'V', word: 'Victor', say: 'VIK-tah', name: 'vee' },
	{ ch: 'W', word: 'Whiskey', say: 'WISS-key', name: 'double-yoo' },
	{ ch: 'X', word: 'X-ray', say: 'ECKS-ray', name: 'ex' },
	{ ch: 'Y', word: 'Yankee', say: 'YANG-key', name: 'wye' },
	{ ch: 'Z', word: 'Zulu', say: 'ZOO-loo', name: 'zed' }
];

export interface Digit {
	ch: string;
	/** the written code word */
	word: string;
	/** how to say it on the air */
	say: string;
	/** the ITU figure-code word, which radio amateurs do NOT use */
	figure: string;
	/** the everyday English word */
	name: string;
}

export const DIGITS: Digit[] = [
	{ ch: '0', word: 'Zero', say: 'ZE-RO', figure: 'Nadazero', name: 'zero' },
	{ ch: '1', word: 'One', say: 'WUN', figure: 'Unaone', name: 'one' },
	{ ch: '2', word: 'Two', say: 'TOO', figure: 'Bissotwo', name: 'two' },
	{ ch: '3', word: 'Three', say: 'TREE', figure: 'Terrathree', name: 'three' },
	{ ch: '4', word: 'Four', say: 'FOW-er', figure: 'Kartefour', name: 'four' },
	{ ch: '5', word: 'Five', say: 'FIFE', figure: 'Pantafive', name: 'five' },
	{ ch: '6', word: 'Six', say: 'SIX', figure: 'Soxisix', name: 'six' },
	{ ch: '7', word: 'Seven', say: 'SEV-en', figure: 'Setteseven', name: 'seven' },
	{ ch: '8', word: 'Eight', say: 'AIT', figure: 'Oktoeight', name: 'eight' },
	{ ch: '9', word: 'Nine', say: 'NIN-er', figure: 'Novenine', name: 'nine' }
];

export const LETTER_BY_CH = new Map(LETTERS.map((l) => [l.ch, l]));
export const DIGIT_BY_CH = new Map(DIGITS.map((d) => [d.ch, d]));

/** Upper-case, slashed zero → 0, drop spaces and dashes. */
export function clean(call: string): string {
	return call
		.toUpperCase()
		.replace(/[Ø∅]/g, '0')
		.replace(/[\s–-]/g, '');
}

/** Show a call sign the way logs and this lesson write it: zero as Ø. */
export function showCall(call: string): string {
	return call.toUpperCase().replace(/0/g, 'Ø');
}

/** The written code words for each character of a call sign; "/" becomes "slash". */
export function spellWords(call: string): string[] {
	return [...clean(call)].map((c) => (c === '/' ? 'slash' : (LETTER_BY_CH.get(c)?.word ?? DIGIT_BY_CH.get(c)?.word ?? c)));
}

/** How each character is said on the air: "keh-BECK", "FIFE"… */
export function sayWords(call: string): string[] {
	return [...clean(call)].map((c) => (c === '/' ? 'slash' : (LETTER_BY_CH.get(c)?.say ?? DIGIT_BY_CH.get(c)?.say ?? c)));
}

/** "keh-BECK" → "keh-<b>BECK</b>": stressed (all-capital) syllables in bold. */
export function stressHtml(say: string): string {
	return say
		.split('-')
		.map((s) => (s.length > 1 && s === s.toUpperCase() ? `<b>${s}</b>` : s))
		.join('-');
}

// ── words that are NOT in the alphabet ──────────────────────────────────────

export type ImpostorKind = 'old' | 'place' | 'name' | 'word';
export interface Impostor {
	word: string;
	kind: ImpostorKind;
}

const o = (word: string): Impostor => ({ word, kind: 'old' });
const p = (word: string): Impostor => ({ word, kind: 'place' });
const n = (word: string): Impostor => ({ word, kind: 'name' });
const w = (word: string): Impostor => ({ word, kind: 'word' });

/**
 * Three or more look-alikes per letter, each starting with the right letter, so the first letter never gives the
 * answer away: old wartime spelling words, place names, first names and home-made "fun" words.
 */
export const IMPOSTORS: Record<string, Impostor[]> = {
	A: [o('Able'), p('Amsterdam'), w('Apple')],
	B: [o('Baker'), p('Boston'), w('Banana')],
	C: [p('Canada'), p('Cairo'), n('Carol')],
	D: [o('Dog'), p('Denmark'), n('David')],
	E: [o('Easy'), p('England'), n('Edward')],
	F: [o('Fox'), p('France'), n('Freddie')],
	G: [o('George'), p('Germany'), w('Gold')],
	H: [o('How'), n('Henry'), p('Honolulu')],
	I: [o('Item'), p('Italy'), w('Ice')],
	J: [o('Jig'), p('Japan'), n('Jack')],
	K: [o('King'), w('Kilowatt'), p('Kenya')],
	L: [o('Love'), p('London'), w('Lemon')],
	M: [p('Mexico'), n('Mary'), w('Moon')],
	N: [o('Nan'), n('Nancy'), p('Norway')],
	O: [o('Oboe'), w('Ocean'), p('Ontario')],
	P: [o('Peter'), p('Paris'), w('Pizza')],
	Q: [o('Queen'), p('Quito'), w('Quiz')],
	R: [o('Roger'), w('Radio'), p('Rome')],
	S: [o('Sugar'), p('Santiago'), n('Sam')],
	T: [o('Tare'), p('Tokyo'), n('Tom')],
	U: [o('Uncle'), p('Uruguay'), w('United')],
	V: [p('Victoria'), n('Violet'), p('Venice')],
	W: [o('William'), p('Washington'), w('Water')],
	X: [w('Xylophone'), n('Xavier'), w('Xenon')],
	Y: [o('Yoke'), p('Yokohama'), w('Yellow')],
	Z: [o('Zebra'), p('Zanzibar'), p('Zurich')]
};

/** Every impostor word, flat. */
export const ALL_IMPOSTORS: Impostor[] = Object.values(IMPOSTORS).flat();

/** Why a word is not the right one, in one friendly sentence. */
export function impostorNote(word: string): string {
	if (word === 'Roger') return '“Roger” means “received”. When you spell, R is always Romeo.';
	const fig = DIGITS.find((d) => d.figure === word);
	if (fig) return `“${word}” is from the ITU figure code, which radio amateurs don’t use. Say ${fig.say}.`;
	const imp = ALL_IMPOSTORS.find((i) => i.word === word);
	switch (imp?.kind) {
		case 'old':
			return `“${word}” is from an old wartime spelling alphabet, retired long ago.`;
		case 'place':
			return `“${word}” is a place name: fun, but not on the list.`;
		case 'name':
			return `“${word}” is a first name, not a code word.`;
		default:
			return `“${word}” is a home-made word, not a code word.`;
	}
}

/** Spellings people often write that still mean the right word (typed answers). */
export const ACCEPTED_SPELLINGS: Record<string, string[]> = {
	A: ['alpha'],
	J: ['juliet'],
	W: ['whisky'],
	X: ['xray', 'x ray']
};

/** A typed word, lower-case, with spaces and punctuation around it removed: " Hotel. " → "hotel". */
export function normWord(typed: string): string {
	return typed
		.trim()
		.toLowerCase()
		.replace(/^[^a-z]+|[^a-z]+$/g, '');
}

/** Is `typed` the code word for letter `ch`? Case-insensitive; accepts common variant spellings. */
export function isCodeWord(ch: string, typed: string): 'exact' | 'variant' | false {
	const t = normWord(typed);
	const l = LETTER_BY_CH.get(ch.toUpperCase());
	if (!l || !t) return false;
	if (t === l.word.toLowerCase()) return 'exact';
	if ((ACCEPTED_SPELLINGS[l.ch] ?? []).includes(t)) return 'variant';
	return false;
}

/** The letter whose code word this is (accepted spellings included), if any: "bravo" → B. */
export function letterOfCodeWord(typed: string): Letter | undefined {
	return LETTERS.find((l) => isCodeWord(l.ch, typed));
}

/** The impostor entry for a typed word, whatever letter it pretends to be: "zebra" → Zebra. */
export function findImpostor(typed: string): Impostor | undefined {
	const t = normWord(typed);
	return ALL_IMPOSTORS.find((i) => i.word.toLowerCase() === t);
}

// ── static on the line: which words still fit a damaged fragment? ───────────

/** A word with a burst of static: `pre` and `post` are heard, a run between them is lost (zero or more characters). */
export interface Fragment {
	pre: string;
	post: string;
}

/** Does `word` fit what was heard? The static stands for any run of characters, possibly none. */
export function fits(f: Fragment, word: string): boolean {
	const x = word.toLowerCase();
	const a = f.pre.toLowerCase();
	const b = f.post.toLowerCase();
	return x.length >= a.length + b.length && x.startsWith(a) && x.endsWith(b);
}

/** One entry of a decoding legend: a character and the word that is spoken for it. */
export interface LegendEntry {
	ch: string;
	word: string;
}

/** Plain letter names and plain number words: what you say without the spelling alphabet. */
export const PLAIN_LEGEND: LegendEntry[] = [
	...LETTERS.map((l) => ({ ch: l.ch, word: l.name })),
	...DIGITS.map((d) => ({ ch: d.ch, word: d.name }))
];

/** The spelling alphabet's written code words, letters then digits. */
export const CODE_LEGEND: LegendEntry[] = [...LETTERS.map((l) => ({ ch: l.ch, word: l.word })), ...DIGITS.map((d) => ({ ch: d.ch, word: d.word }))];

export function matches(f: Fragment, legend: LegendEntry[]): LegendEntry[] {
	return legend.filter((e) => fits(f, e.word));
}

/**
 * What a burst of static leaves of each plain letter name: the one sound that tells it apart from its rhyming
 * neighbours is lost ("bee" → "▒ee", "ef" → "e▒"). `fits` lists every character whose name still fits what is
 * heard, judged by sound, not spelling: "e▒" is ef, el, em, en, ess or ex, but not "eye", which starts with a
 * different sound.
 */
export const PLAIN_FRAGMENT: Record<string, Fragment & { fits: string }> = {
	A: { pre: '', post: 'ay', fits: 'AJK' },
	B: { pre: '', post: 'ee', fits: 'BCDEGPTV3' },
	C: { pre: '', post: 'ee', fits: 'BCDEGPTV3' },
	D: { pre: '', post: 'ee', fits: 'BCDEGPTV3' },
	E: { pre: '', post: 'ee', fits: 'BCDEGPTV3' },
	F: { pre: 'e', post: '', fits: 'FLMNSX' },
	G: { pre: '', post: 'ee', fits: 'BCDEGPTV3' },
	H: { pre: 'ai', post: '', fits: 'AH8' },
	I: { pre: '', post: 'ye', fits: 'IY' },
	J: { pre: '', post: 'ay', fits: 'AJK' },
	K: { pre: '', post: 'ay', fits: 'AJK' },
	L: { pre: 'e', post: '', fits: 'FLMNSX' },
	M: { pre: 'e', post: '', fits: 'FLMNSX' },
	N: { pre: 'e', post: '', fits: 'FLMNSX' },
	O: { pre: '', post: 'oh', fits: 'O0' },
	P: { pre: '', post: 'ee', fits: 'BCDEGPTV3' },
	Q: { pre: '', post: 'yoo', fits: 'QUW' },
	R: { pre: '', post: 'r', fits: 'R4' },
	S: { pre: 'e', post: '', fits: 'FLMNSX' },
	T: { pre: '', post: 'ee', fits: 'BCDEGPTV3' },
	U: { pre: '', post: 'yoo', fits: 'QUW' },
	V: { pre: '', post: 'ee', fits: 'BCDEGPTV3' },
	W: { pre: '', post: 'yoo', fits: 'QUW' },
	X: { pre: 'e', post: '', fits: 'FLMNSX' },
	Y: { pre: '', post: 'ye', fits: 'IY' },
	Z: { pre: 'z', post: '', fits: 'Z0' }
};

/**
 * Hide about `share` of a code word behind one burst of static so that exactly one legend word still fits (in
 * `also` too, when given). Tries the burst at every position, starting with the one given by `start` (0…1), and
 * shrinks it if needed.
 */
export function maskCodeWord(word: string, share: number, start = 0, legend: LegendEntry[] = CODE_LEGEND, also?: LegendEntry[]): Fragment {
	const len = word.length;
	for (let hide = Math.max(1, Math.min(len - 1, Math.round(len * share))); hide >= 1; hide--) {
		const slots = len - hide + 1;
		const first = Math.min(slots - 1, Math.floor(start * slots));
		for (let k = 0; k < slots; k++) {
			const at = (first + k) % slots;
			const f = { pre: word.slice(0, at), post: word.slice(at + hide) };
			if (matches(f, legend).length === 1 && (!also || matches(f, also).length === 1)) return f;
		}
	}
	return { pre: word, post: '' };
}

/** One character as heard in each lane of the static decoder, with the characters that still fit it. */
export interface HeardToken {
	ch: string;
	plain: Fragment;
	plainFits: LegendEntry[];
	code: Fragment;
	codeFits: LegendEntry[];
}

/**
 * The same character heard both ways. Code words lose about `share` of the word. Letter names lose the sound that
 * tells them apart. A digit is the same word in both lanes (seven is Seven), so it gets the same burst in both.
 */
export function hearBoth(ch: string, share: number, start: number): HeardToken {
	const word = CODE_LEGEND.find((e) => e.ch === ch)!.word;
	const letter = PLAIN_FRAGMENT[ch];
	if (letter) {
		const code = maskCodeWord(word, share, start);
		const plainFits = [...letter.fits].map((c) => PLAIN_LEGEND.find((e) => e.ch === c)!);
		return { ch, plain: { pre: letter.pre, post: letter.post }, plainFits, code, codeFits: matches(code, CODE_LEGEND) };
	}
	// a digit: one burst that leaves a single fit in both lanes
	const code = maskCodeWord(word, share, start, CODE_LEGEND, PLAIN_LEGEND);
	const plain = { pre: code.pre.toLowerCase(), post: code.post.toLowerCase() };
	return { ch, plain, plainFits: matches(plain, PLAIN_LEGEND), code, codeFits: matches(code, CODE_LEGEND) };
}

// ── fixed first items for the widgets (server and browser must agree) ───────

export interface DecoderRound {
	call: string;
	/** roughly how much of each code word the static hides */
	share: number;
	/** where the burst starts, 0 (front) … 1 (back) */
	start: number;
	level: string;
}

export const DECODER_ROUNDS: DecoderRound[] = [
	{ call: 'EI7BDV', share: 0.2, start: 0, level: 'light' },
	{ call: 'OK2TPG', share: 0.45, start: 0.5, level: 'heavy' },
	{ call: 'DL5UCX', share: 0.55, start: 0.3, level: 'very heavy' }
];

/** Call signs to spell in the CallSpeller widget, in order. */
export const SPELLER_CALLS = ['OK1QZ', 'EI4NHJ', 'SV2RXD'];
