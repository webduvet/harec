/**
 * Irish amateur licence rules (ComReg Amateur Station Licence Guidelines 09/45, as summarised in chapter 22 of the
 * IRTS HAREC study guide). One table, read by the `licence` lesson, its widgets and its question bank, so no number is
 * typed twice. Pure logic for the widgets lives here too, so it can be unit-tested.
 */
import type { Rng } from '../../quiz/rng';

/** The time limits and counts the licence conditions set. */
export const IE = {
	/** report a change of address or contact details within this many days */
	changeDays: 28,
	/** confirm your licence details every this many years */
	confirmYears: 5,
	/** apply for a special event call sign at least this many months before */
	specialEventMonths: 1,
	/** mobile and maritime mobile: give your position at least this often (and at the start and end of each contact) */
	positionMinutes: 30,
	/** maritime mobile power limit on every band it may use, in watts */
	mmCapW: 10,
	/** land mobile power limit on most bands, in watts */
	mobileCapW: 50
} as const;

/** The Irish HAREC exam (IRTS guide ch. 2, current as of January 2024). */
export const EXAM_IE = { questions: 60, perPart: 30, passPerPart: 18, passPercent: 60, hours: 2, b10: 3 } as const;

export interface MobileBand {
	id: string;
	/** band name as amateurs say it */
	name: string;
	/** frequency range, MHz, as text */
	mhz: string;
	/** short label for a chip */
	chip: string;
	/** land mobile (/M) power limit, W */
	mobileCapW: number;
	/** may a maritime mobile (/MM) station use it? */
	mm: boolean;
	/** why the /M limit is lower than 50 W, if it is */
	note?: string;
	/** the limit is EIRP (counted after the antenna), not PEP: 60 m */
	eirp?: boolean;
}

/** Bands for the mobile rules. 160 m is split because its upper part has a lower limit for everyone. */
export const MOBILE_BANDS: MobileBand[] = [
	{ id: '160lo', name: '160 m', mhz: '1.810–1.850', chip: '160 m (1.81–1.85)', mobileCapW: 50, mm: false },
	{ id: '160hi', name: '160 m', mhz: '1.850–2.000', chip: '160 m (1.85–2.0)', mobileCapW: 10, mm: false, note: 'already only 10 W at home' },
	{ id: '80', name: '80 m', mhz: '3.5–3.8', chip: '80 m', mobileCapW: 50, mm: true },
	{ id: '60', name: '60 m', mhz: '5.3515–5.3665', chip: '60 m', mobileCapW: 15, mm: false, note: 'already only 15 W EIRP at home', eirp: true },
	{ id: '40', name: '40 m', mhz: '7.0–7.2', chip: '40 m', mobileCapW: 50, mm: true },
	{ id: '30', name: '30 m', mhz: '10.10–10.15', chip: '30 m', mobileCapW: 50, mm: false },
	{ id: '20', name: '20 m', mhz: '14.00–14.35', chip: '20 m', mobileCapW: 50, mm: true },
	{ id: '17', name: '17 m', mhz: '18.068–18.168', chip: '17 m', mobileCapW: 50, mm: true },
	{ id: '15', name: '15 m', mhz: '21.00–21.45', chip: '15 m', mobileCapW: 50, mm: true },
	{ id: '12', name: '12 m', mhz: '24.89–24.99', chip: '12 m', mobileCapW: 50, mm: true },
	{ id: '10', name: '10 m', mhz: '28.0–29.7', chip: '10 m', mobileCapW: 50, mm: true },
	{ id: '6', name: '6 m', mhz: '50–52', chip: '6 m', mobileCapW: 50, mm: false },
	{ id: '4', name: '4 m', mhz: '69.9–70.5', chip: '4 m', mobileCapW: 25, mm: false, note: 'a special mobile limit, just for 4 m' },
	{ id: '2', name: '2 m', mhz: '144–146', chip: '2 m', mobileCapW: 50, mm: true },
	{ id: '70', name: '70 cm', mhz: '430–440', chip: '70 cm', mobileCapW: 50, mm: false }
];
export const bandById = (id: string) => MOBILE_BANDS.find((b) => b.id === id)!;
/** Bands a /MM station may use, by name (160 m appears once). */
export const MM_ALLOWED = MOBILE_BANDS.filter((b) => b.mm).map((b) => b.name);
export const MM_FORBIDDEN = [...new Set(MOBILE_BANDS.filter((b) => !b.mm).map((b) => b.name))];

/** Power steps a rig in the widgets can be set to, W. */
export const POWER_STEPS = [5, 10, 15, 25, 50, 100];

/** Watts → dBW, rounded to a whole number (the licence writes 50 W as 17 dBW). */
export const dbw = (w: number) => Math.round(10 * Math.log10(w));
/** "25 W (≈ 14 dBW)" or "10 W (10 dBW)" when exact; "15 W EIRP (≈ 12 dBW)" for an EIRP limit. Non-breaking spaces keep each value with its unit on a narrow screen. */
export function wattsText(w: number, eirp = false): string {
	const d = 10 * Math.log10(w);
	const nb = '\u00a0';
	const W = eirp ? `${w}${nb}W${nb}EIRP` : `${w}${nb}W`;
	return Math.abs(d - Math.round(d)) < 0.01 ? `${W} (${Math.round(d)}${nb}dBW)` : `${W} (≈${nb}${Math.round(d)}${nb}dBW)`;
}

// ── the mobile rig game ─────────────────────────────────────────────

export type Suffix = '' | '/M' | '/MM' | '/P';
export type Where = 'vehicle' | 'away' | 'water';
export type SceneKind = 'car' | 'hill' | 'house' | 'quay' | 'yacht' | 'harbour-boat' | 'ferry' | 'barge' | 'fishing';

export interface RigScenario {
	id: string;
	mode: 'land' | 'water';
	scene: SceneKind;
	title: string;
	story: string;
	goal: string;
	where: Where;
	/** goal band id, or null when any band the rules allow will do */
	band: string | null;
	/** 'max' = use the most power you are allowed; a number = the equipment's fixed power */
	power: 'max' | number;
	/** fixed band (a handheld that only does one band, say) */
	fixedBand?: boolean;
	/** why the band and power can't be changed, shown next to those controls */
	bandNote?: string;
	powerNote?: string;
	/** no legal way to transmit here: the reason */
	noGo?: string;
	/** who gives permission on board */
	skipper?: string;
}

export const RIG_LAND: RigScenario[] = [
	{
		id: 'car-2m',
		mode: 'land',
		scene: 'car',
		title: 'On the way to school',
		story: 'A parent drives you to school. The family radio is bolted into the car, with an antenna on the roof, and you chat to a friend on 2 m from the passenger seat.',
		goal: 'Call on 2 m with the most power you are allowed.',
		where: 'vehicle',
		band: '2',
		power: 'max'
	},
	{
		id: 'car-4m',
		mode: 'land',
		scene: 'car',
		title: 'Trying 4 m',
		story: 'Same car, same installed radio. Your radio club meets for a chat on the air on the 4 m band (70 MHz) tonight.',
		goal: 'Join the club chat on 4 m with the most power you are allowed.',
		where: 'vehicle',
		band: '4',
		power: 'max'
	},
	{
		id: 'car-160',
		mode: 'land',
		scene: 'car',
		title: '160 m on the move',
		story: 'You fit an add-on that lets the car’s antenna work on the 160 m band, and want to try a call on 1.9 MHz.',
		goal: 'Call on 1.9 MHz with the most power you are allowed.',
		where: 'vehicle',
		band: '160hi',
		power: 'max'
	},
	{
		id: 'hill',
		mode: 'land',
		scene: 'hill',
		title: 'Hill walk',
		story: 'You climb a hill with a 5 W handheld for 2 m. Nothing is installed in any vehicle.',
		goal: 'Call from the summit. The handheld only does 2 m at 5 W.',
		where: 'away',
		band: '2',
		power: 5,
		fixedBand: true,
		bandNote: 'this handheld only does 2 m',
		powerNote: 'this handheld gives 5 W'
	},
	{
		id: 'quay',
		mode: 'land',
		scene: 'quay',
		title: 'Parked on the quay',
		story: 'You park the car on a harbour quay to watch the boats, and fancy a chat on 2 m from the car’s radio.',
		goal: 'Get on the air if the rules let you.',
		where: 'vehicle',
		band: '2',
		power: 'max',
		noGo: 'a land mobile station may not be set up in a harbour, dock or estuary, or near an airport'
	},
	{
		id: 'house',
		mode: 'land',
		scene: 'house',
		title: 'At a friend’s house',
		story: 'You bring your radio to a friend’s house for the weekend and set it up on their table, on 40 m at 50 W.',
		goal: 'Call on 40 m. The rig is set to 50 W.',
		where: 'away',
		band: '40',
		power: 50,
		fixedBand: true,
		bandNote: 'set for this situation',
		powerNote: 'set for this situation'
	}
];

export const RIG_WATER: RigScenario[] = [
	{
		id: 'yacht',
		mode: 'water',
		scene: 'yacht',
		title: 'Your aunt’s yacht',
		story: 'You are sailing on a lake in your aunt’s yacht. She is the skipper, at the helm right next to you.',
		goal: 'Call on 20 m with the most power you are allowed.',
		where: 'water',
		band: '20',
		power: 'max',
		skipper: 'Your aunt (the skipper)'
	},
	{
		id: 'harbour-boat',
		mode: 'water',
		scene: 'harbour-boat',
		title: 'Moored in the harbour',
		story: 'A friend’s motor boat is tied up in the harbour. You bring your 2 m radio aboard. Your friend owns the boat.',
		goal: 'Call on 2 m with the most power you are allowed.',
		where: 'water',
		band: '2',
		power: 'max',
		skipper: 'Your friend (the owner)'
	},
	{
		id: 'ferry',
		mode: 'water',
		scene: 'ferry',
		title: 'On the ferry',
		story: 'You are crossing to France on a ferry with a small radio and a balcony antenna. You would love to try 6 m.',
		goal: 'Get on the air with the most power you are allowed, on 6 m if the rules let you, otherwise on another band.',
		where: 'water',
		band: null,
		power: 'max',
		skipper: 'The captain'
	},
	{
		id: 'barge',
		mode: 'water',
		scene: 'barge',
		title: 'Canal holiday',
		story: 'Your family hires a barge on a canal. The hire company owns it. Your radio is set up for 40 m.',
		goal: 'Call on 40 m with the most power you are allowed.',
		where: 'water',
		band: '40',
		power: 'max',
		skipper: 'The hire company (the owner)'
	},
	{
		id: 'fishing',
		mode: 'water',
		scene: 'fishing',
		title: 'Fishing trip',
		story: 'Out on a lake in a fishing boat. Whatever band you try, the boat’s own marine radio crackles and buzzes as soon as you transmit.',
		goal: 'Get on the air if the rules let you.',
		where: 'water',
		band: '2',
		power: 'max',
		skipper: 'The boat’s owner',
		noGo: 'your radio is interfering with the boat’s own radio: you must stop until the cause is fixed'
	}
];

export interface RigSetup {
	/** null: no suffix chosen yet (each situation starts this way) */
	suffix: Suffix | null;
	band: string;
	power: number;
	/** water: has the skipper or owner said yes? */
	asked: boolean;
}

export interface RuleRow {
	rule: string;
	ok: boolean;
	text: string;
}

/** The suffix the rules call for in a place. */
export const SUFFIX_FOR: Record<Where, Suffix> = { vehicle: '/M', away: '', water: '/MM' };

/** The most power allowed for a scenario on a band, W (null = not allowed there at all). */
export function capFor(where: Where, bandId: string): number | null {
	const b = bandById(bandId);
	if (where === 'water') return b.mm ? IE.mmCapW : null;
	if (where === 'vehicle') return b.mobileCapW;
	return null; // away from a vehicle: the normal licence limits, not taught here
}

/** Judge a "Transmit" press: one row per rule, each with a reason that quotes the limit. */
export function checkSetup(s: RigScenario, set: RigSetup): RuleRow[] {
	const rows: RuleRow[] = [];
	const b = bandById(set.band);
	// place
	if (s.noGo) rows.push({ rule: 'Place', ok: false, text: `Not here: ${s.noGo}.` });
	else if (s.where === 'vehicle') rows.push({ rule: 'Place', ok: true, text: 'A station installed in a car, away from harbours and airports: fine.' });
	else if (s.where === 'water') rows.push({ rule: 'Place', ok: true, text: 'Any water counts as maritime: sea, river, lake or canal.' });
	else rows.push({ rule: 'Place', ok: true, text: 'Operating away from your station address is fine.' });

	// permission (water only)
	if (s.mode === 'water')
		rows.push(
			set.asked
				? { rule: 'Permission', ok: true, text: `${s.skipper ?? 'The skipper'} said yes.` }
				: { rule: 'Permission', ok: false, text: 'You need the OK of the skipper (the master) or the owner first, every time, even in a harbour.' }
		);

	// suffix
	const want = SUFFIX_FOR[s.where];
	const shown = set.suffix || 'no suffix';
	if (set.suffix === null) {
		rows.push({ rule: 'Suffix', ok: false, text: 'Not chosen yet. Decide: no suffix, /M, /MM or /P?' });
	} else if (set.suffix === want) {
		rows.push({
			rule: 'Suffix',
			ok: true,
			text:
				want === '/M'
					? '/M: the station is installed in a land vehicle.'
					: want === '/MM'
						? '/MM: you are operating on water.'
						: 'Plain call sign: no suffix when you are away from home but not in a vehicle or on water.'
		});
	} else {
		const why =
			set.suffix === '/P'
				? 'Irish rules have no /P suffix.'
				: want === '/M'
					? 'A station installed in a land vehicle must add /M.'
					: want === '/MM'
						? 'On any water the suffix is /MM.'
						: '/M is only for a station installed in a land vehicle, and /MM only for water. Walking, a field, another house: plain call sign.';
		rows.push({ rule: 'Suffix', ok: false, text: `You chose ${shown}. ${why}` });
	}

	// band
	if (s.where === 'water' && !b.mm) rows.push({ rule: 'Band', ok: false, text: `${b.name} is not allowed for /MM.` });
	else if (s.band && s.band !== set.band) {
		const goal = bandById(s.band);
		rows.push({
			rule: 'Band',
			ok: false,
			text: goal.name === b.name ? `The goal frequency is in the ${goal.mhz} MHz part of ${goal.name}, not ${b.mhz} MHz.` : `The goal is ${goal.name}, but you chose ${b.name}.`
		});
	} else rows.push({ rule: 'Band', ok: true, text: `${b.name} (${b.mhz} MHz)${s.where === 'water' ? ' is allowed for /MM' : ''}.` });

	// power
	const cap = capFor(s.where, set.band);
	if (s.where === 'away') {
		rows.push({ rule: 'Power', ok: true, text: `${set.power} W. The mobile limits don’t apply here, and this is within your normal limits.` });
	} else if (cap === null) {
		rows.push({ rule: 'Power', ok: false, text: `No power is allowed on ${b.name} for /MM.` });
	} else if (set.power > cap) {
		const what = s.where === 'water' ? 'the /MM limit' : `the /M limit on ${b.name}`;
		const why = s.where !== 'water' && b.note?.startsWith('already') ? ` That part of the band is ${b.note}.` : '';
		rows.push({ rule: 'Power', ok: false, text: `${set.power} W is over ${what}: ${wattsText(cap, s.where !== 'water' && b.eirp)}.${why}` });
	} else if (s.power === 'max' && set.power < cap && !s.noGo) {
		rows.push({ rule: 'Power', ok: false, text: `${set.power} W is legal, but the goal is the most you are allowed: ${cap} W.` });
	} else rows.push({ rule: 'Power', ok: true, text: `${wattsText(set.power)}: within the ${wattsText(cap, s.where !== 'water' && b.eirp)} limit.` });
	return rows;
}

/** Outcome of a press: Transmit (judged by its rows) or Stay off the air (right only when there is no legal way). */
export function judge(s: RigScenario, set: RigSetup, action: 'tx' | 'off'): { pass: boolean; rows: RuleRow[]; text: string } {
	if (action === 'off') {
		return s.noGo
			? { pass: true, rows: [], text: `Right: staying off the air is the only legal choice. ${capital(s.noGo)}.` }
			: { pass: false, rows: [], text: 'There is a legal way to get on the air here. Choose the suffix, band and power, then transmit.' };
	}
	const rows = checkSetup(s, set);
	const pass = rows.every((r) => r.ok);
	return { pass, rows, text: pass ? 'All rules met. You are on the air!' : 'Not legal yet: fix the red rows and try again.' };
}

const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

// ── position reports ────────────────────────────────────────────────

export interface Contact {
	call: string;
	/** minutes since you started */
	start: number;
	end: number;
}

/** Fewest position reports one contact needs: start, end, and no gap over 30 minutes. */
export const minimalReports = (c: Contact) => 1 + Math.ceil((c.end - c.start) / IE.positionMinutes);

export interface ContactVerdict {
	contact: Contact;
	marks: number[];
	hasStart: boolean;
	hasEnd: boolean;
	/** gaps longer than the rule allows, as [from, to] minutes */
	longGaps: [number, number][];
	longest: number;
	ok: boolean;
	minimal: boolean;
}

/** The three fixed rounds of the position-report game (minimal answers: 2, 4 and 7 reports). */
export const REPORT_ROUNDS: { title: string; contacts: Contact[] }[] = [
	{ title: 'A quick chat', contacts: [{ call: 'G4QZX', start: 10, end: 28 }] },
	{ title: 'A long chat', contacts: [{ call: 'EI7QV', start: 5, end: 80 }] },
	{
		title: 'Three contacts in a row',
		contacts: [
			{ call: 'MW0XKA', start: 2, end: 9 },
			{ call: 'EI4HQ', start: 14, end: 62 },
			{ call: 'GM3VZT', start: 68, end: 80 }
		]
	}
];

/**
 * Deal 1–3 contacts that fit inside `span` minutes: each at least 7 minutes long, 5–8 minutes apart, and the last one
 * ending by `span`. Room is kept for every later contact (its longest gap plus its shortest length), so nothing spills over.
 */
export function dealContacts(r: Rng, calls: readonly string[], span = 90): Contact[] {
	const MIN_LEN = 7;
	const MAX_GAP = 8;
	const n = r.int(1, 3);
	const who = r.sample(calls, n);
	const contacts: Contact[] = [];
	let t = r.int(0, 6);
	for (let i = 0; i < n; i++) {
		const room = span - t - (n - i - 1) * (MAX_GAP + MIN_LEN);
		const len = r.int(MIN_LEN, Math.min(room, n === 1 ? 84 : 58));
		contacts.push({ call: who[i], start: t, end: t + len });
		t += len + r.int(5, MAX_GAP);
	}
	return contacts;
}

/** Judge a set of report times (minutes) against the contacts. */
export function checkReports(contacts: Contact[], marks: number[]): { verdicts: ContactVerdict[]; stray: number[]; ok: boolean; minimal: boolean } {
	const verdicts = contacts.map((c) => {
		const mine = [...new Set(marks.filter((m) => m >= c.start && m <= c.end))].sort((a, b) => a - b);
		const hasStart = mine.includes(c.start);
		const hasEnd = mine.includes(c.end);
		const pts = [...new Set([c.start, ...mine, c.end])].sort((a, b) => a - b);
		const longGaps: [number, number][] = [];
		let longest = 0;
		for (let i = 1; i < pts.length; i++) {
			const g = pts[i] - pts[i - 1];
			longest = Math.max(longest, g);
			if (g > IE.positionMinutes) longGaps.push([pts[i - 1], pts[i]]);
		}
		const ok = hasStart && hasEnd && longGaps.length === 0;
		return { contact: c, marks: mine, hasStart, hasEnd, longGaps, longest, ok, minimal: ok && mine.length === minimalReports(c) };
	});
	const stray = marks.filter((m) => !contacts.some((c) => m >= c.start && m <= c.end));
	const ok = verdicts.every((v) => v.ok);
	return { verdicts, stray, ok, minimal: ok && stray.length === 0 && verdicts.every((v) => v.minimal) };
}

// ── dates and clocks ────────────────────────────────────────────────

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A calendar date as plain numbers (month 1–12). */
export interface Ymd {
	y: number;
	m: number;
	d: number;
}

export function addDays(date: Ymd, days: number): Ymd {
	const t = new Date(Date.UTC(date.y, date.m - 1, date.d + days));
	return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}
/** Same day number one calendar month later (clamped to the month's end): the "a month" trap. */
export function addMonth(date: Ymd): Ymd {
	const y = date.m === 12 ? date.y + 1 : date.y;
	const m = date.m === 12 ? 1 : date.m + 1;
	const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
	return { y, m, d: Math.min(date.d, last) };
}
export function minusMonth(date: Ymd): Ymd {
	const y = date.m === 1 ? date.y - 1 : date.y;
	const m = date.m === 1 ? 12 : date.m - 1;
	const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
	return { y, m, d: Math.min(date.d, last) };
}
/** Monday = 0 … Sunday = 6 */
export const weekday = (date: Ymd) => (new Date(Date.UTC(date.y, date.m - 1, date.d)).getUTCDay() + 6) % 7;
export const sameDay = (a: Ymd, b: Ymd) => a.y === b.y && a.m === b.m && a.d === b.d;
export const dateText = (date: Ymd, withYear = true) => `${date.d} ${MONTHS[date.m - 1]}${withYear ? ` ${date.y}` : ''}`;

/** Minutes since midnight → "HH:MM". */
export const hhmm = (mins: number) => {
	const m = ((mins % 1440) + 1440) % 1440;
	return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
/** Read a typed time: "18:05", "1805", "18.05", "18 05", "8:05". Returns minutes since midnight, or null. */
export function parseTime(text: string): number | null {
	const t = text.trim().replace(/\s*(utc|z)$/i, '');
	const m = /^(\d{1,2})\s*[:.h ]?\s*(\d{2})$/.exec(t);
	if (!m) return null;
	const h = Number(m[1]);
	const min = Number(m[2]);
	if (h > 23 || min > 59) return null;
	return h * 60 + min;
}
/** Irish clock time → UTC: the same in winter, one hour less in summer. */
export const irishToUtc = (localMins: number, summer: boolean) => localMins - (summer ? 60 : 0);

// ── the log ─────────────────────────────────────────────────────────

export interface LogField {
	id: string;
	/** short column label, for the log-builder widget */
	label: string;
	/** the same thing as a full phrase, for quiz choices */
	phrase: string;
	/** does the Irish licence require it? */
	required: boolean;
	/** feedback once it is sorted correctly */
	why: string;
}
/** What the licence says a log must hold (Irish rules), mixed with things a practical log often holds but needn't. */
export const LOG_FIELDS: LogField[] = [
	{ id: 'call', label: 'Call sign of each station you worked', phrase: 'The call sign of each station you worked', required: true, why: 'Required: who you talked to.' },
	{ id: 'name', label: 'The other operator’s name', phrase: 'The other operator’s first name', required: false, why: 'Friendly, but not required.' },
	{ id: 'date', label: 'Date', phrase: 'The date of each transmission', required: true, why: 'Required: the date of every transmission.' },
	{ id: 'rst', label: 'Signal reports (RST)', phrase: 'The signal reports (RST) sent and received', required: false, why: 'Most people log them, but the licence doesn’t ask for them.' },
	{ id: 'band', label: 'Band', phrase: 'The band you transmitted on', required: true, why: 'Required: which band you transmitted on.' },
	{ id: 'cq', label: 'Unanswered CQ calls', phrase: 'Every CQ call that got no answer', required: false, why: 'No longer required: older rules asked for them, the current ones don’t.' },
	{
		id: 'time',
		label: 'Time in UTC: first and last transmission, and each change',
		phrase: 'UTC times of your first and last transmissions',
		required: true,
		why: 'Required, and always in UTC.'
	},
	{ id: 'qth', label: 'Their location (QTH)', phrase: 'The other operator’s location (QTH)', required: false, why: 'Handy for awards, not required.' },
	{ id: 'mode', label: 'Mode (SSB, FM, CW…)', phrase: 'The mode you used (SSB, FM, CW…)', required: true, why: 'Required: how your signal carried the information.' },
	{ id: 'pos', label: 'Your own position, at home or in a car', phrase: 'Your own position, at home or in your car', required: false, why: 'Only needed when you operate /MM on water.' },
	{ id: 'power', label: 'Power, in W or dBW', phrase: 'The power you used, in W or dBW', required: true, why: 'Required: the power you used.' },
	{ id: 'qsl', label: 'QSL card sent or received', phrase: 'Whether a QSL card was sent or received', required: false, why: 'Useful bookkeeping, not required.' }
];
