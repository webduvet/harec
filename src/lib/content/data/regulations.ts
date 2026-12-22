/**
 * Facts for the ITU & CEPT Regulations module, shared by its widgets and its question bank.
 * Exam facts follow the HAREC syllabus as taught in Ireland; Irish-only details are marked as such.
 */
import { PLACES as PLACES_CS, PLACE_BY_ID } from './callsigns';

// ── ITU Regions ────────────────────────────────────────────────────────────

export type Region = 1 | 2 | 3;

export interface Place {
	name: string;
	region: Region;
	lon: number;
	lat: number;
	/** where the name sits next to its dot on the map */
	label?: 'r' | 'l' | 'a' | 'b';
	/** a place people often get wrong */
	trap?: boolean;
	/** why it is in that Region, said after the student answers */
	why: string;
}

const AMERICAS = 'All of the Americas, north and south, are Region 2.';
const AFRICA = 'All of Africa is Region 1.';
const EUROPE = 'Europe is Region 1.';
const EAST_ASIA = 'Asia from Iran eastwards, apart from the former Soviet Union and Mongolia, is Region 3.';

export const PLACES: Place[] = [
	// the first deck, in its fixed order
	{ name: 'Ireland', region: 1, lon: -8, lat: 53.3, label: 'l', why: EUROPE },
	{ name: 'Brazil', region: 2, lon: -52, lat: -10, why: AMERICAS },
	{ name: 'Kazakhstan', region: 1, lon: 69, lat: 49, label: 'a', trap: true, why: 'It is in Asia, but it was part of the Soviet Union, and the whole former Soviet Union is Region 1.' },
	{ name: 'Japan', region: 3, lon: 138.5, lat: 36.5, why: EAST_ASIA },
	{ name: 'Greenland', region: 2, lon: -41, lat: 72, label: 'l', trap: true, why: 'Greenland belongs to Denmark, but it is grouped with the Americas: Region 2.' },
	{ name: 'Egypt', region: 1, lon: 28, lat: 25, label: 'l', why: AFRICA },
	{ name: 'Iran', region: 3, lon: 56, lat: 32.5, label: 'b', trap: true, why: 'Region 3 starts at Iran: it is the westernmost country in Region 3.' },
	{ name: 'Canada', region: 2, lon: -110, lat: 58, why: AMERICAS },
	{ name: 'Mongolia', region: 1, lon: 103, lat: 48, trap: true, why: 'It is grouped with the former Soviet Union, even though it lies deep in Asia.' },
	{ name: 'Australia', region: 3, lon: 134, lat: -25, why: 'Most of Oceania, including Australia, is Region 3.' },
	{ name: 'Iraq', region: 1, lon: 43, lat: 33.2, label: 'a', trap: true, why: 'The Middle East west of the Persian Gulf, Iraq included, is Region 1.' },
	{ name: 'New Zealand', region: 3, lon: 172.5, lat: -41.5, label: 'l', why: 'Most of Oceania, including New Zealand, is Region 3.' },
	// the pool for new decks
	{ name: 'Siberia (Russia)', region: 1, lon: 100, lat: 62, trap: true, why: 'Siberia is part of Russia, so it is Region 1 all the way to the Pacific.' },
	{ name: 'Uzbekistan', region: 1, lon: 63, lat: 40.5, trap: true, why: 'A former Soviet republic, so Region 1.' },
	{ name: 'Saudi Arabia', region: 1, lon: 45, lat: 22.5, label: 'b', why: 'It lies west of the Persian Gulf, so Region 1.' },
	{ name: 'Turkey', region: 1, lon: 33.5, lat: 39, label: 'l', why: 'It goes with Europe and with the Middle East west of the Gulf.' },
	{ name: 'Nigeria', region: 1, lon: 8, lat: 9.5, label: 'l', why: AFRICA },
	{ name: 'South Africa', region: 1, lon: 24, lat: -29, why: AFRICA },
	{ name: 'Morocco', region: 1, lon: -6.5, lat: 32, label: 'l', why: AFRICA },
	{ name: 'Iceland', region: 1, lon: -18.5, lat: 65, label: 'l', why: EUROPE },
	{ name: 'Ukraine', region: 1, lon: 31.5, lat: 49, why: 'Europe, and a former Soviet republic too: Region 1 either way.' },
	{ name: 'USA', region: 2, lon: -99, lat: 39, why: AMERICAS },
	{ name: 'Mexico', region: 2, lon: -102, lat: 23.5, label: 'l', why: AMERICAS },
	{ name: 'Cuba', region: 2, lon: -79, lat: 21.8, why: AMERICAS },
	{ name: 'Argentina', region: 2, lon: -64, lat: -38, why: AMERICAS },
	{ name: 'Chile', region: 2, lon: -71, lat: -28, label: 'l', why: AMERICAS },
	{ name: 'China', region: 3, lon: 104, lat: 35, why: EAST_ASIA },
	{ name: 'India', region: 3, lon: 79, lat: 22, label: 'b', why: EAST_ASIA },
	{ name: 'Pakistan', region: 3, lon: 69.5, lat: 29.5, why: EAST_ASIA },
	{ name: 'Indonesia', region: 3, lon: 113.5, lat: -1, label: 'b', why: EAST_ASIA },
	{ name: 'Thailand', region: 3, lon: 101, lat: 15.5, label: 'b', why: EAST_ASIA },
	{ name: 'Philippines', region: 3, lon: 122, lat: 12.5, why: EAST_ASIA }
];

export const FIRST_DECK = PLACES.slice(0, 12).map((p) => p.name);
export const placeByName = (name: string) => PLACES.find((p) => p.name === name)!;

// ── what you may say on air (Article 25) ───────────────────────────────────

export type RuleId = 'abroad' | 'topics' | 'codes' | 'amateurs' | 'money' | 'emergency';

export const ON_AIR_RULES: { id: RuleId; short: string; text: string }[] = [
	{ id: 'abroad', short: 'Other countries', text: 'Contacts with other countries are fine, unless either country has objected.' },
	{ id: 'topics', short: 'Hobby and personal', text: 'Talk about amateur radio and personal matters only.' },
	{ id: 'codes', short: 'No secret codes', text: 'No codes that hide your meaning. Public modes (Morse, FT8…) are fine; satellite commands are the exception.' },
	{ id: 'amateurs', short: 'Amateurs only', text: 'Contact only other licensed amateur stations.' },
	{ id: 'money', short: 'No money', text: 'Personal interest only: no business, no payment.' },
	{ id: 'emergency', short: 'Emergencies', text: 'In emergencies and disasters, the “amateurs only” and “hobby only” limits can be eased.' }
];

export interface OnAirCard {
	title: string;
	text: string;
	ok: boolean;
	/** the rule that decides it */
	rule: RuleId;
	/** other rules that also apply (accepted as the deciding rule too) */
	also?: RuleId[];
	/** one-sentence reason shown after answering */
	why: string;
}

/** The first round, in order (fixed so the page renders the same on the server and in the browser). */
export const ON_AIR_FIRST: OnAirCard[] = [
	{ title: 'Antenna chat', text: 'You tell another amateur about the new antenna you built for your garden.', ok: true, rule: 'topics', why: 'Talking about your station is exactly what the amateur service is for.' },
	{ title: 'Weekend plans', text: 'You mention the weather and your weekend plans to the amateur you’re talking to.', ok: true, rule: 'topics', why: 'Remarks of a personal character are allowed.' },
	{ title: 'Cousin’s shop', text: 'You read out the sale prices in your cousin’s bike shop so listeners will drop in.', ok: false, rule: 'money', also: ['topics'], why: 'That is advertising for a business: the amateur service is never for money.' },
	{ title: 'Private code', text: 'You and a friend invent a code so that nobody else listening can follow your chat.', ok: false, rule: 'codes', why: 'Codes that hide your meaning are not allowed.' },
	{ title: 'Text by FT8', text: 'You send a short text message using FT8, a free digital mode.', ok: true, rule: 'codes', why: 'FT8 is a code, but a public one: anyone with the free software can read it.' },
	{ title: 'Walkie-talkie', text: 'You chat with a friend who is using a licence-free walkie-talkie.', ok: false, rule: 'amateurs', why: 'A walkie-talkie user isn’t a licensed amateur station, and amateurs may contact only other amateur stations.' },
	{ title: 'Objecting country', text: 'You call an amateur in a country whose radio administration has officially objected to contacts with amateurs abroad.', ok: false, rule: 'abroad', why: 'International contacts are fine unless one of the countries has objected, and this one has.' },
	{ title: 'Satellite control', text: 'A university team’s ground station sends encrypted commands to the amateur satellite it runs.', ok: true, rule: 'codes', why: 'Commands to an amateur satellite are the one exception: they may be secret, so nobody else can take control.' },
	{ title: 'Flood relief', text: 'During a flood, an emergency net passes messages for the ambulance service.', ok: true, rule: 'emergency', why: 'In emergencies the limits on who you talk to and what you pass can be eased.' },
	{ title: 'Paid net', text: 'You charge other amateurs a small fee to join your weekly net, your on-air group meeting.', ok: false, rule: 'money', why: 'No payment of any kind: the amateur service has no pecuniary interest.' }
];

/** More cards for later rounds. */
export const ON_AIR_POOL: OnAirCard[] = [
	{ title: 'Antenna test', text: 'You test a home-made antenna and ask other amateurs for signal reports.', ok: true, rule: 'topics', why: 'Technical experiments are one of the purposes of the amateur service.' },
	{ title: 'New radio', text: 'You explain to an amateur across town how your new radio works.', ok: true, rule: 'topics', why: 'Talking about equipment and technique is what the service is for.' },
	{ title: 'Morse', text: 'You hold a whole contact in Morse code.', ok: true, rule: 'codes', why: 'Morse is a public code: anyone can learn it.' },
	{ title: 'Voice scrambler', text: 'You fit a scrambler so that scanner listeners can’t understand your voice.', ok: false, rule: 'codes', why: 'Scrambling hides your meaning, which is not allowed.' },
	{ title: 'Taxi radio', text: 'You answer a taxi driver calling his base on his business radio.', ok: false, rule: 'amateurs', why: 'A taxi radio is not an amateur station.' },
	{ title: 'Radio show', text: 'You play music and read the news for the general public to listen to.', ok: false, rule: 'amateurs', also: ['topics'], why: 'Broadcasting to the public is not amateur radio: you may only contact other amateur stations.' },
	{ title: 'Concert tickets', text: 'You sell concert tickets to anyone who calls you.', ok: false, rule: 'money', also: ['topics'], why: 'Selling is business, and the service is never for money.' },
	{ title: 'Fire crew', text: 'During a storm that has cut the phones, you relay a fire crew’s message through an emergency net.', ok: true, rule: 'emergency', why: 'In a disaster the limits on whose messages you pass can be eased.' },
	{ title: 'Far-off friend', text: 'You call an amateur in a country that has raised no objection to such contacts.', ok: true, rule: 'abroad', why: 'Contacts with other countries are fine unless a country has objected.' },
	{ title: 'Secret meeting place', text: 'You use a made-up code word so that only your club knows where the meeting is.', ok: false, rule: 'codes', why: 'A code word that hides your meaning is not allowed, even a harmless one.' }
];

// ── primary and secondary ──────────────────────────────────────────────────

export interface BandStatus {
	mhz: string;
	name: string;
	secondary: boolean;
}

/** Amateur bands in the exam syllabus and their status in the Irish licence. */
export const BAND_STATUS: BandStatus[] = [
	{ mhz: '1.8', name: '160 m', secondary: false },
	{ mhz: '3.5', name: '80 m', secondary: false },
	{ mhz: '5', name: '60 m', secondary: true },
	{ mhz: '7', name: '40 m', secondary: false },
	{ mhz: '10', name: '30 m', secondary: true },
	{ mhz: '14', name: '20 m', secondary: false },
	{ mhz: '18', name: '17 m', secondary: false },
	{ mhz: '21', name: '15 m', secondary: false },
	{ mhz: '24', name: '12 m', secondary: false },
	{ mhz: '28', name: '10 m', secondary: false },
	{ mhz: '50', name: '6 m', secondary: true },
	{ mhz: '70', name: '4 m', secondary: true },
	{ mhz: '144', name: '2 m', secondary: false },
	{ mhz: '430', name: '70 cm', secondary: false }
];

// ── emission designators ───────────────────────────────────────────────────

export interface SlotOption {
	s: string;
	short: string;
	long: string;
}

export const DESIGNATOR_SLOTS: { title: string; options: SlotOption[] }[] = [
	{
		title: 'How the carrier is changed',
		options: [
			{ s: 'A', short: 'Amplitude, both sidebands', long: 'amplitude modulation, double sideband (carrier sent)' },
			{ s: 'J', short: 'Single sideband, no carrier', long: 'amplitude modulation, single sideband, suppressed carrier' },
			{ s: 'F', short: 'Frequency', long: 'frequency modulation' },
			{ s: 'G', short: 'Phase', long: 'phase modulation' }
		]
	},
	{
		title: 'What changes it',
		options: [
			{ s: '1', short: 'Digital, no subcarrier', long: 'digital information that keys the carrier directly, no subcarrier' },
			{ s: '2', short: 'Digital, via a subcarrier', long: 'digital information turned into audio tones (a subcarrier) first' },
			{ s: '3', short: 'Analogue', long: 'analogue information, such as a voice' }
		]
	},
	{
		title: 'What it carries',
		options: [
			{ s: 'A', short: 'Telegraphy by ear', long: 'telegraphy for reading by ear, such as Morse' },
			{ s: 'B', short: 'Telegraphy by machine', long: 'telegraphy for a machine to read: text modes such as RTTY, FT8, PSK31' },
			{ s: 'D', short: 'Data', long: 'data: computer files, telemetry, packet radio' },
			{ s: 'E', short: 'Telephony', long: 'telephony: speech' }
		]
	}
];

/** The common amateur designators (the exam list). */
export const COMMON_DESIGNATORS: { code: string; name: string }[] = [
	{ code: 'A1A', name: 'CW: Morse by switching the carrier on and off' },
	{ code: 'J3E', name: 'SSB voice' },
	{ code: 'A3E', name: 'AM voice' },
	{ code: 'F3E', name: 'FM voice' },
	{ code: 'F1B', name: 'RTTY, AMTOR or FT8-style text' },
	{ code: 'F2B', name: 'RTTY, AMTOR or FT8-style text' },
	{ code: 'J2B', name: 'RTTY, FT8 or PSK31 text from a computer' },
	{ code: 'G1B', name: 'PSK31 text' },
	{ code: 'F1D', name: 'Packet radio, files, telemetry' },
	{ code: 'F2D', name: 'Packet radio, files, telemetry' },
	{ code: 'J2D', name: 'Packet radio, files, telemetry' }
];

/** "J3E" → its three slot options, or null if any character is not one of the exam letters. */
export function parseDesignator(code: string): SlotOption[] | null {
	const c = code.trim().toUpperCase();
	if (c.length !== 3) return null;
	const parts = DESIGNATOR_SLOTS.map((slot, i) => slot.options.find((o) => o.s === c[i]));
	return parts.every(Boolean) ? (parts as SlotOption[]) : null;
}

export const knownAs = (code: string) => COMMON_DESIGNATORS.find((d) => d.code === code.toUpperCase())?.name ?? null;

/** Descriptions that pin down all three characters, for build missions and questions. */
export const DESIGNATOR_TASKS: { text: string; code: string }[] = [
	{ text: 'Morse code, made by switching the carrier on and off, read by ear', code: 'A1A' },
	{ text: 'Everyday single-sideband voice, carrier removed', code: 'J3E' },
	{ text: 'Voice by frequency modulation, as on a handheld radio', code: 'F3E' },
	{ text: 'RTTY text from a computer, as audio tones fed into a single-sideband radio', code: 'J2B' },
	{ text: 'Computer files, sent by shifting an FM transmitter’s frequency directly between two values', code: 'F1D' },
	{ text: 'Voice by amplitude modulation, with the carrier and both sidebands sent', code: 'A3E' },
	{ text: 'PSK31 text, made by flipping the carrier’s phase directly', code: 'G1B' },
	{ text: 'Packet data, as audio tones fed into a single-sideband radio', code: 'J2D' },
	{ text: 'RTTY text, made by shifting the carrier’s frequency directly between two values', code: 'F1B' },
	{ text: 'RTTY text, as audio tones fed into an FM radio', code: 'F2B' },
	{ text: 'Packet radio, as audio tones fed into an FM handheld', code: 'F2D' }
];

// ── CEPT prefixes ──────────────────────────────────────────────────────────

export interface Prefix {
	prefix: string;
	country: string;
	/** the name takes "the" inside a sentence: "the Netherlands", "the USA" */
	the?: boolean;
}

/** The country's name as it reads inside a sentence. */
export const inSentence = (p: Prefix) => (p.the ? `the ${p.country}` : p.country);

/** National prefixes of selected European countries (the ones to learn for the exam). */
/**
 * The European prefixes to learn, built from the call-sign module's PLACES (one list, so the two can't drift apart):
 * Ireland plus every European country there, by the form a visitor puts in front (HB9, CT7), sorted by prefix.
 */
export const EURO_PREFIXES: Prefix[] = PLACES_CS.filter((p) => p.id === 'IE' || (p.group !== 'Ireland & UK' && p.group !== 'North America'))
	.map((p): Prefix => (p.id === 'PA' ? { prefix: p.visit, country: p.name, the: true } : { prefix: p.visit, country: p.name }))
	.sort((x, y) => x.prefix.localeCompare(y.prefix));

/** Countries used as holiday destinations in visitor call-sign questions (Ireland is home; Russia and Ukraine left out). */
export const VISIT_PREFIXES = EURO_PREFIXES.filter((p) => !['EI', 'UA', 'UT'].includes(p.prefix));

/** UK entities: the M prefix is the one a CEPT visitor uses; the 2 and G forms are for UK licensees. */
export const UK_ENTITIES: { m: string; two: string; g: string; name: string }[] = ['GE', 'GI', 'GM', 'GW', 'GD', 'GJ', 'GU'].map((id) => {
	const p = PLACE_BY_ID.get(id)!;
	return { m: p.visit, two: p.forms[1].pre, g: p.forms[2].pre, name: id === 'GD' ? `the ${p.name}` : p.name };
});

/** Letter families that look alike: good distractors for each other. */
export const PREFIX_FAMILIES: string[][] = [
	['OE', 'OH', 'OK', 'OM', 'ON', 'OZ'],
	['LA', 'LX', 'LY', 'LZ'],
	['S5', 'SM', 'SP', 'SV'],
	['YL', 'YO', 'UA', 'UT'],
	['HA', 'HB9', 'I', 'F'],
	['9A', '9H', '5B', 'CT7'],
	['EA', 'EI', 'ES', 'DL', 'PA', 'TF']
];

/** The other prefixes in the same look-alike family (never the prefix itself). */
export function familyOf(prefix: string): string[] {
	return (PREFIX_FAMILIES.find((f) => f.includes(prefix)) ?? []).filter((p) => p !== prefix);
}

/** The USA (four single letters) and Canada. Both also want a regional indicator (see NA_AREAS). */
export const NA_PREFIXES: Prefix[] = [
	{ prefix: 'A', country: 'USA', the: true },
	{ prefix: 'K', country: 'USA', the: true },
	{ prefix: 'N', country: 'USA', the: true },
	{ prefix: 'W', country: 'USA', the: true },
	{ prefix: 'VE', country: 'Canada' }
];

/**
 * Tempting wrong prefixes for the North American ones: letter look-alikes (OK for K), other one-letter prefixes (F, I)
 * and "initial" traps (N for Norway, W for Wales). Each belongs to a different country, and none is a US prefix.
 */
export const NA_LOOKALIKES: Record<string, string[]> = {
	A: ['EA', 'LA', 'HA', 'F', 'I', 'VE'],
	K: ['OK', 'F', 'I', 'VE'],
	N: ['ON', 'LA', 'I', 'VE'],
	W: ['MW', 'F', 'I', 'VE'],
	VE: ['W', 'SV', 'ES', 'EA']
};

/** Who uses a prefix, across the European, North American and UK lists. */
export function countryOf(prefix: string): string | null {
	const uk = UK_ENTITIES.find((e) => e.m === prefix);
	if (uk) return uk.name.replace(/^the /, '');
	return [...EURO_PREFIXES, ...NA_PREFIXES].find((p) => p.prefix === prefix)?.country ?? null;
}

/** Look-alike wrong answers for a prefix: its European family, or the North American look-alikes. */
export const lookAlikes = (prefix: string) => NA_LOOKALIKES[prefix] ?? familyOf(prefix);

/** US call areas and Canadian provinces, with the regional indicator a visitor adds. */
export const NA_AREAS: { place: string; country: 'USA' | 'Canada'; code: string }[] = [
	{ place: 'California', country: 'USA', code: 'W6' },
	{ place: 'New York', country: 'USA', code: 'W2' },
	{ place: 'Texas', country: 'USA', code: 'W5' },
	{ place: 'British Columbia', country: 'Canada', code: 'VE7' },
	{ place: 'Quebec', country: 'Canada', code: 'VE2' },
	{ place: 'Alberta', country: 'Canada', code: 'VE6' }
];

/** A visitor's call sign in a T/R 61-01 country: host prefix, a slash, then the home call. */
export const visitorCall = (hostPrefix: string, homeCall: string) => `${hostPrefix}/${homeCall}`;

/** Say a call sign letter by letter, with "slash" for the / (the Irish licence guidelines' word; the IARU recommends "stroke"). */
export function spoken(call: string): string {
	return call
		.split('')
		.map((ch) => (ch === '/' ? 'slash' : ch))
		.join(' ');
}
