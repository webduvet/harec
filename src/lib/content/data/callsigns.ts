/**
 * Call sign anatomy (prefix · digit · suffix), the validity rules, and the national prefixes a HAREC candidate
 * learns: selected European countries, the UK entities, the USA and Canada. Pure data and helpers, shared by the
 * phonetics-callsigns lesson, its widgets and its question bank.
 */
import type { Rng } from '#lib/quiz/rng';
import { clean } from './phonetic';

export { clean };

const isDigit = (c: string | undefined) => !!c && c >= '0' && c <= '9';
const isLetter = (c: string | undefined) => !!c && c >= 'A' && c <= 'Z';

// ── the three rules ─────────────────────────────────────────────────────────

export type RuleId = 'prefix' | 'digit' | 'suffix';
export const RULES: { id: RuleId; name: string; text: string }[] = [
	{ id: 'prefix', name: 'Prefix', text: '1 or 2 characters, at least one of them a letter' },
	{ id: 'digit', name: 'Digit', text: 'exactly one digit' },
	{ id: 'suffix', name: 'Suffix', text: 'up to 4 characters, the last one a letter' }
];

export interface Split {
	prefix: string;
	digit: string;
	suffix: string;
}

export interface RuleCheck {
	id: RuleId;
	ok: boolean;
	why: string;
}

/** Check one way of cutting a call sign into three sections against the three rules. */
export function checkSections(prefix: string, digit: string, suffix: string): RuleCheck[] {
	const p = clean(prefix);
	const d = clean(digit);
	const s = clean(suffix);
	const out: RuleCheck[] = [];
	if (p.length < 1) out.push({ id: 'prefix', ok: false, why: 'There is no prefix.' });
	else if (p.length > 2) out.push({ id: 'prefix', ok: false, why: `“${p}” has ${p.length} characters: a prefix has 1 or 2.` });
	else if (![...p].some(isLetter)) out.push({ id: 'prefix', ok: false, why: `“${p}” has no letter in it.` });
	else out.push({ id: 'prefix', ok: true, why: `“${p}”: ${p.length === 1 ? 'one letter' : 'two characters, with a letter'}.` });

	if (d.length === 0) out.push({ id: 'digit', ok: false, why: 'There is nothing between the prefix and the suffix.' });
	else if (d.length > 1) out.push({ id: 'digit', ok: false, why: `“${d}” is ${d.length} characters: this section is one single digit.` });
	else if (!isDigit(d)) out.push({ id: 'digit', ok: false, why: `“${d}” is a letter, not a digit.` });
	else out.push({ id: 'digit', ok: true, why: `“${d}”: one digit.` });

	if (s.length === 0) out.push({ id: 'suffix', ok: false, why: 'There is no suffix.' });
	else if (s.length > 4) out.push({ id: 'suffix', ok: false, why: `“${s}” has ${s.length} characters: 4 at most.` });
	else if (!isLetter(s[s.length - 1])) out.push({ id: 'suffix', ok: false, why: `“${s}” ends in a digit: the last character must be a letter.` });
	else out.push({ id: 'suffix', ok: true, why: `“${s}”: ${s.length} character${s.length > 1 ? 's' : ''}, ending in a letter.` });
	return out;
}

/** Every way of splitting the call sign that obeys all three rules. */
export function validSplits(call: string): Split[] {
	const c = clean(call);
	if (!/^[A-Z0-9]+$/.test(c)) return [];
	const out: Split[] = [];
	for (const p of [1, 2]) {
		const prefix = c.slice(0, p);
		const digit = c.slice(p, p + 1);
		const suffix = c.slice(p + 1);
		if (checkSections(prefix, digit, suffix).every((r) => r.ok)) out.push({ prefix, digit, suffix });
	}
	return out;
}

/** Is this a correctly formed call sign under the normal rules? */
export function isValid(call: string): boolean {
	return validSplits(call).length > 0;
}

export type BrokenReason = 'prefix' | 'digit' | 'suffix-end' | 'suffix-long';
export const BROKEN_REASONS: { id: BrokenReason; text: string }[] = [
	{ id: 'prefix', text: 'The prefix has no letter in it' },
	{ id: 'digit', text: 'There is no single digit after the prefix' },
	{ id: 'suffix-end', text: 'It ends in a digit' },
	{ id: 'suffix-long', text: 'The suffix has more than 4 characters' }
];
export const REASON_TEXT = Object.fromEntries(BROKEN_REASONS.map((r) => [r.id, r.text])) as Record<BrokenReason, string>;

/**
 * Why a call sign breaks the normal rules, or null if it is valid. Works like a person would: does it end in a
 * letter? Is there a digit in place 2 or 3? Then what is in front of and behind that digit?
 */
export function diagnose(call: string): BrokenReason | null {
	const c = clean(call);
	if (isValid(c)) return null;
	if (isDigit(c[c.length - 1])) return 'suffix-end';
	const cands = [1, 2].filter((p) => isDigit(c[p]));
	if (!cands.length) return 'digit';
	const tries = cands.map((p) => ({ p, bad: checkSections(c.slice(0, p), c[p], c.slice(p + 1)).filter((r) => !r.ok) }));
	const best = tries.reduce((a, b) => (b.bad.length < a.bad.length ? b : a));
	if (best.bad[0].id === 'prefix') return 'prefix';
	if (best.bad[0].id === 'suffix') return c.length - best.p - 1 > 4 ? 'suffix-long' : 'suffix-end';
	return 'digit';
}

// ── random call signs (for questions and "another one" buttons) ─────────────

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
/** letter runs a random suffix must never contain */
const BLOCKED = /ASS|SEX|FU[CK]|KKK|NAZ|CUN|DI[CK]|CO[CK]|PIS|TIT|FAG|NIG|SHT|WTF|XXX|POO|GAY|HIV|ISIS/;
/** Does a made-up call sign spell something rude? (Used to re-roll strings built from several pieces.) */
export function blocked(s: string): boolean {
	return BLOCKED.test(s);
}
export function letters(r: Rng, n: number): string {
	for (;;) {
		let s = '';
		for (let i = 0; i < n; i++) s += r.pick([...LETTERS]);
		if (!BLOCKED.test(s)) return s;
	}
}

// ── national prefixes ───────────────────────────────────────────────────────

export type Group = 'Ireland & UK' | 'Nordic & Baltic' | 'Central & East' | 'West & South' | 'North America';
export const GROUPS: Group[] = ['Ireland & UK', 'Nordic & Baltic', 'West & South', 'Central & East', 'North America'];

export interface Place {
	id: string;
	name: string;
	/** tile label (may contain a soft hyphen) */
	short: string;
	/** the prefixes as shown in the table */
	shown: string;
	/** what a visitor puts in front of their own call (CEPT T/R 61-01) */
	visit: string;
	/** how call signs from here begin: a prefix and the digits that follow it in ordinary calls */
	forms: { pre: string; digits: number[] }[];
	group: Group;
	/** tile map position */
	col: number;
	row: number;
	/** a memory hook (not a claim about where the prefix came from) */
	hook?: string;
}

const D19 = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const UK_DIGITS = [0, 1, 3, 4, 5, 6, 7];
const uk = (id: string, name: string, short: string, mid: string, col: number, row: number, hook: string): Place => {
	const m = mid === 'E' ? '' : mid;
	return {
		id,
		name,
		short,
		shown: mid === 'E' ? 'M · 2E · G' : `M${mid} · 2${mid} · G${mid}`,
		visit: `M${m}`,
		forms: [
			{ pre: `M${m}`, digits: UK_DIGITS },
			{ pre: `2${mid}`, digits: [0, 1] },
			{ pre: `G${m}`, digits: [0, 3, 4, 8] }
		],
		group: 'Ireland & UK',
		col,
		row,
		hook
	};
};
/** The tables list Switzerland and Portugal with a digit (HB9, CT7): that is the form a visitor puts in front. */
const TABLE_FORM: Record<string, string> = { HB: 'HB9', CT: 'CT7' };
const eu = (id: string, name: string, short: string, pre: string, digits: number[], group: Group, col: number, row: number, hook?: string): Place => ({
	id,
	name,
	short,
	shown: TABLE_FORM[pre] ?? pre,
	visit: TABLE_FORM[pre] ?? pre,
	forms: [{ pre, digits }],
	group,
	col,
	row,
	hook
});

export const PLACES: Place[] = [
	// Ireland, the UK and the Crown Dependencies (they share the UK system)
	{
		id: 'IE',
		name: 'Ireland',
		short: 'Ireland',
		shown: 'EI · EJ',
		visit: 'EI',
		forms: [
			{ pre: 'EI', digits: [2, 3, 4, 5, 6, 7, 8, 9] },
			{ pre: 'EJ', digits: [2, 3, 4, 5, 6, 7, 8, 9] }
		],
		group: 'Ireland & UK',
		col: 1,
		row: 3,
		hook: 'EI, as in Éire, the Irish name for Ireland. EJ is for the offshore islands.'
	},
	uk('GI', 'Northern Ireland', 'N. Ireland', 'I', 1, 2, 'The second letter I stands for (Northern) Ireland.'),
	uk('GM', 'Scotland', 'Scotland', 'M', 2, 1, 'The second letter M marks Scotland.'),
	uk('GD', 'Isle of Man', 'Isle of Man', 'D', 2, 2, 'The second letter D: think of Douglas, its capital.'),
	uk('GW', 'Wales', 'Wales', 'W', 2, 3, 'The second letter W stands for Wales.'),
	uk('GE', 'England', 'England', 'E', 3, 3, 'England has no second letter (the 2E form has an E).'),
	uk('GU', 'Guernsey', 'Guernsey', 'U', 2, 4, 'The second letter U: gUernsey.'),
	uk('GJ', 'Jersey', 'Jersey', 'J', 3, 4, 'The second letter J stands for Jersey.'),
	// Nordic & Baltic
	eu('TF', 'Iceland', 'Iceland', 'TF', [1, 2, 3, 8], 'Nordic & Baltic', 0, 0),
	eu('LA', 'Norway', 'Norway', 'LA', D19, 'Nordic & Baltic', 5, 0, 'L-family: LA Norway, LX Luxembourg, LY Lithuania, LZ Bulgaria.'),
	eu('SM', 'Sweden', 'Sweden', 'SM', [1, 2, 3, 4, 5, 6, 7], 'Nordic & Baltic', 6, 0, 'SM: S as in Sverige, Sweden’s own name.'),
	eu('OH', 'Finland', 'Finland', 'OH', D19, 'Nordic & Baltic', 7, 0, 'O-family: OH Finland, OZ Denmark, OE Austria, OK, OM, ON.'),
	eu('OZ', 'Denmark', 'Denmark', 'OZ', D19, 'Nordic & Baltic', 5, 2, 'O-family: OZ Denmark, OH Finland.'),
	eu('ES', 'Estonia', 'Estonia', 'ES', D19, 'Nordic & Baltic', 7, 1, 'ES: the first two letters of EStonia.'),
	eu('YL', 'Latvia', 'Latvia', 'YL', [2], 'Nordic & Baltic', 7, 2),
	eu('LY', 'Lithuania', 'Lithu\u00adania', 'LY', [1, 2, 3, 4, 5], 'Nordic & Baltic', 7, 3, 'L-family: LY Lithuania, LA Norway.'),
	// West & South
	eu('PA', 'Netherlands', 'Nether\u00adlands', 'PA', [0, 1, 2, 3, 5, 7, 9], 'West & South', 4, 3, 'PA: think Pays-Bas, French for the Netherlands.'),
	eu('ON', 'Belgium', 'Belgium', 'ON', [4, 5, 6, 7, 8], 'West & South', 4, 4, 'O-family: ON Belgium.'),
	eu('LX', 'Luxembourg', 'Luxem\u00adbourg', 'LX', D19, 'West & South', 4, 5, 'LX: the L and X of LuXembourg.'),
	eu('F', 'France', 'France', 'F', [1, 2, 3, 4, 5, 6, 8], 'West & South', 3, 5, 'Just F, for France.'),
	eu('CT', 'Portugal', 'Portugal', 'CT', [1, 2, 4, 7], 'West & South', 1, 6),
	eu('EA', 'Spain', 'Spain', 'EA', [1, 2, 3, 4, 5, 7], 'West & South', 2, 6, 'EA: E as in España.'),
	eu('I', 'Italy', 'Italy', 'I', [1, 2, 3, 4, 5, 6, 7, 8], 'West & South', 4, 7, 'Just I, for Italy.'),
	eu('9H', 'Malta', 'Malta', '9H', [1], 'West & South', 4, 8, 'Number first: 9H Malta, 9A Croatia, 5B Cyprus.'),
	eu('S5', 'Slovenia', 'Slovenia', 'S5', D19, 'West & South', 5, 6, 'S5: the S of Slovenia, then a 5. Careful: the 5 is part of the prefix.'),
	eu('9A', 'Croatia', 'Croatia', '9A', D19, 'West & South', 6, 6, 'Number first: 9A Croatia.'),
	eu('SV', 'Greece', 'Greece', 'SV', [1, 2], 'West & South', 7, 7),
	eu('5B', 'Cyprus', 'Cyprus', '5B', [4], 'West & South', 8, 8, 'Number first: 5B Cyprus.'),
	// Central & East
	eu('DL', 'Germany', 'Germany', 'DL', D19, 'Central & East', 5, 3, 'DL: D as in Deutschland.'),
	eu('SP', 'Poland', 'Poland', 'SP', D19, 'Central & East', 6, 3, 'SP: P as in Polska.'),
	eu('OK', 'Czechia', 'Czechia', 'OK', [1, 2], 'Central & East', 5, 4, 'OK and OM are twins: Czechia and Slovakia were one country until 1993.'),
	eu('OM', 'Slovakia', 'Slovakia', 'OM', [1, 2, 3, 4, 5, 6, 7, 8], 'Central & East', 6, 4, 'OM and OK are twins: Slovakia and Czechia were one country until 1993.'),
	eu('HB', 'Switzerland', 'Switzer\u00adland', 'HB', [9], 'Central & East', 4, 6, 'HB9: H for Helvetia, the Latin name on Swiss coins.'),
	eu('OE', 'Austria', 'Austria', 'OE', D19, 'Central & East', 5, 5, 'OE: Ö as in Österreich, Austria’s own name.'),
	eu('HA', 'Hungary', 'Hungary', 'HA', D19, 'Central & East', 6, 5, 'HA: H for Hungary.'),
	eu('UT', 'Ukraine', 'Ukraine', 'UT', D19, 'Central & East', 7, 4, 'U-family: UT Ukraine, UA Russia.'),
	eu('UA', 'Russia', 'Russia', 'UA', [1, 3, 4, 6], 'Central & East', 8, 2, 'U-family: UA Russia, UT Ukraine.'),
	eu('YO', 'Romania', 'Romania', 'YO', [2, 3, 4, 5, 6, 7, 8, 9], 'Central & East', 7, 5),
	eu('LZ', 'Bulgaria', 'Bulgaria', 'LZ', [1, 2, 3, 4, 5], 'Central & East', 7, 6, 'L-family: LZ Bulgaria.'),
	// North America
	{
		id: 'US',
		name: 'USA',
		short: 'USA',
		shown: 'A · K · N · W',
		visit: 'W',
		forms: [
			{ pre: 'W', digits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
			{ pre: 'K', digits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
			{ pre: 'N', digits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
			{ pre: 'KD', digits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
			{ pre: 'WB', digits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
			{ pre: 'AA', digits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
			{ pre: 'AD', digits: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }
		],
		group: 'North America',
		col: 1,
		row: 8,
		hook: 'USA calls start with A, K, N or W.'
	},
	{
		id: 'CA',
		name: 'Canada',
		short: 'Canada',
		shown: 'VE',
		visit: 'VE',
		forms: [{ pre: 'VE', digits: [1, 2, 3, 4, 5, 6, 7, 9] }],
		group: 'North America',
		col: 0,
		row: 8,
		hook: 'VE for Canada.'
	}
];

export const PLACE_BY_ID = new Map(PLACES.map((p) => [p.id, p]));

/** A plausible, correctly formed call sign from this place: prefix + digit + 2–3 letters. */
export function stationFrom(r: Rng, place: Place, opts: { suffix?: [number, number] } = {}): string {
	const f = place.id === 'IE' && r.chance(0.8) ? place.forms[0] : r.pick(place.forms);
	const [lo, hi] = opts.suffix ?? [2, 3];
	return `${f.pre}${r.pick(f.digits)}${letters(r, r.int(lo, hi))}`;
}

/** Prefix families that look alike: used to build tempting wrong answers. */
export const FAMILIES: string[][] = [
	['OE', 'OH', 'OK', 'OM', 'ON', 'OZ'],
	['LA', 'LX', 'LY', 'LZ'],
	['S5', 'SM', 'SP', 'SV'],
	['YL', 'YO', 'UA', 'UT'],
	['EA', 'EI', 'ES'],
	['9A', '9H', '5B'],
	['HA', 'HB'],
	['F', 'I', 'DL', 'PA', 'TF', 'CT']
];

/** The fixed deck of the call sign anatomy widget: valid and broken cards in turn, then a special-event bonus. */
export const SPLITTER_CARDS: { call: string; bonus?: boolean }[] = [
	{ call: 'SP4KZ' },
	{ call: 'EI7AB3' },
	{ call: '9H1QQ' },
	{ call: '48KQ' },
	{ call: 'K7A' },
	{ call: 'OEKTV' },
	{ call: 'EI25KITE', bonus: true }
];

/** A random valid call sign: a real table prefix, a digit, 1–3 letters. */
export function randomValid(r: Rng): string {
	const place = r.pick(PLACES);
	return stationFrom(r, place, { suffix: [1, 3] });
}

/** Letters that can't be misread as a digit (no O for 0, I for 1, Z for 2, S for 5, B for 8). */
const UNLIKE_DIGITS = [...LETTERS].filter((c) => !'OIZSB'.includes(c));
/** A letter to put where a digit belongs, so the gap reads clearly as "no digit here". */
export function notADigit(r: Rng): string {
	return r.pick(UNLIKE_DIGITS);
}

/** Real prefixes made of letters only (a broken call built on one still looks like a real call sign). */
const LETTER_PREFIXES = [...new Set(PLACES.flatMap((p) => p.forms.map((f) => f.pre)).filter((x) => /^[A-Z]+$/.test(x)))];

/** A random call sign that breaks exactly the given rule. */
export function randomBroken(r: Rng, reason: BrokenReason): string {
	for (;;) {
		let c: string;
		const base = stationFrom(r, r.pick(PLACES), { suffix: [2, 3] });
		if (reason === 'suffix-end') c = base + r.int(1, 9);
		else if (reason === 'suffix-long') c = base.replace(/[A-Z]+$/, letters(r, r.int(5, 6)));
		else if (reason === 'prefix') c = `${r.int(1, 9)}${r.int(1, 9)}${letters(r, r.int(2, 3))}`;
		// a real prefix with a letter where the digit belongs: DLAKQ, not a random jumble
		else c = `${r.pick(LETTER_PREFIXES)}${notADigit(r)}${letters(r, r.int(2, 3))}`;
		if (diagnose(c) === reason && !BLOCKED.test(c)) return c;
	}
}
