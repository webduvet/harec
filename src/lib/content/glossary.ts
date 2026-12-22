import { QCODES, ABBREVIATIONS } from './data/qcodes';

export interface GlossaryEntry {
	/** What the letters stand for. */
	full: string;
	/** One short, plain-language line on what it means. */
	note?: string;
}

/** Core abbreviations. Each module adds its own in src/lib/content/terms/<slug>.ts (merged below). */
const CORE: Record<string, GlossaryEntry> = {
	// electricity
	emf: {
		full: 'Electromotive force',
		note: 'The “push” a source gives to electric charge, in volts. Written in small letters: in capitals, EMF means electromagnetic fields.'
	},
	SI: { full: 'Système international d’unités', note: 'The International System of Units: metres, seconds, amperes, volts…' },
	DC: { full: 'Direct current', note: 'Current that always flows the same way, as from a battery.' },
	AC: { full: 'Alternating current', note: 'Current that keeps reversing direction, as from the mains or any radio signal.' },
	RF: { full: 'Radio frequency', note: 'The frequencies used for radio waves.' },
	PTT: { full: 'Push to talk', note: 'The button that switches a radio to transmit.' },
	PVC: { full: 'Polyvinyl chloride', note: 'A common plastic used for cable insulation.' },
	PTFE: { full: 'Polytetrafluoroethylene', note: 'Better known as Teflon: an excellent insulator used in good-quality coax.' },
	kWh: { full: 'Kilowatt-hour', note: '1 kW used for 1 hour = 3.6 million joules. The unit on your electricity bill.' },
	Wh: { full: 'Watt-hour', note: '1 W used for 1 hour = 3600 joules.' },
	Ah: { full: 'Ampere-hour', note: '1 A flowing for 1 hour. Says how much charge a battery holds.' },
	mAh: { full: 'Milliampere-hour', note: '1/1000 of an ampere-hour. Phone batteries are rated in mAh.' },
	SLA: { full: 'Sealed lead-acid', note: 'A heavy but cheap rechargeable battery.' },
	LiFePO4: { full: 'Lithium iron phosphate', note: 'A safe, long-lived lithium battery chemistry, popular for portable radio.' },
	rms: { full: 'Root mean square', note: 'The DC-equivalent value of an AC voltage or current: the one that makes the same heat. For a sine wave, 0.707 × peak.' },
	CB: { full: 'Citizens Band', note: 'Licence-free radio around 27 MHz (11 m), next to the 10 m amateur band.' },
	IEC: { full: 'International Electrotechnical Commission', note: 'Sets the circuit-symbol standard used in Ireland and most of the world.' },
	ANSI: { full: 'American National Standards Institute', note: 'The US standards body. Its zig-zag resistor symbol is still common in American diagrams.' },
	SMD: { full: 'Surface-mount device', note: 'A tiny component soldered straight onto the surface of a circuit board.' },
	PCB: { full: 'Printed circuit board', note: 'A board with copper tracks instead of wires, which holds and connects the components.' },
	LED: { full: 'Light-emitting diode', note: 'A semiconductor lamp. It always needs a resistor (or similar) to limit its current.' },
	E12: { full: 'E12 series', note: 'The 12 preferred resistor values per decade: 1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2.' },
	// spectrum and modes
	HF: { full: 'High frequency', note: '3–30 MHz: the shortwave bands, where the ionosphere gives worldwide contacts.' },
	VHF: { full: 'Very high frequency', note: '30–300 MHz: includes the 6 m, 4 m and 2 m bands.' },
	UHF: { full: 'Ultra high frequency', note: '300 MHz–3 GHz: includes the 70 cm and 23 cm bands.' },
	MF: { full: 'Medium frequency', note: '300 kHz–3 MHz: includes medium-wave broadcasting and the 160 m band.' },
	CW: { full: 'Continuous wave', note: 'Morse code, sent by switching a carrier on and off.' },
	SSB: { full: 'Single sideband', note: 'The usual voice mode on HF. Efficient and narrow.' },
	AM: { full: 'Amplitude modulation', note: 'The oldest voice mode: the signal’s strength follows the audio.' },
	FM: { full: 'Frequency modulation', note: 'The usual voice mode on VHF/UHF: the frequency follows the audio.' },
	// propagation
	MUF: { full: 'Maximum usable frequency', note: 'The highest frequency the ionosphere will return over a given path.' },
	LUF: { full: 'Lowest usable frequency', note: 'Below this, absorption and noise make the path useless.' },
	SFI: { full: 'Solar flux index', note: 'A daily measure of the Sun’s radio output. Higher means better high bands.' },
	UV: { full: 'Ultraviolet', note: 'Invisible light, beyond violet. It ionises the upper atmosphere.' },
	CME: { full: 'Coronal mass ejection', note: 'A huge cloud of charged particles thrown out by the Sun.' },
	EME: { full: 'Earth–Moon–Earth', note: 'Moonbounce: signals reflected off the Moon.' },
	Es: { full: 'Sporadic E', note: 'Patches of unusually dense ionisation in the E layer, mostly in summer.' },
	foF2: { full: 'Critical frequency of the F2 layer', note: 'The highest frequency that F2 reflects straight back down.' },
	foE: { full: 'Critical frequency of the E layer', note: 'The highest frequency that the E layer reflects straight back down.' },
	DXCC: { full: 'DX Century Club', note: 'An award for confirmed contacts with 100 or more countries.' },
	// organisations
	ITU: { full: 'International Telecommunication Union', note: 'The UN agency that coordinates radio worldwide.' },
	CEPT: {
		full: 'European Conference of Postal and Telecommunications Administrations',
		note: 'Harmonises radio rules, including amateur licences, across Europe.'
	},
	HAREC: { full: 'Harmonised Amateur Radio Examination Certificate', note: 'The CEPT exam certificate recognised across Europe.' }
};

/** A module's own abbreviations and formula symbols: src/lib/content/terms/<slug>.ts exports GLOSSARY and/or SYMBOLS. */
export interface TermsFile {
	GLOSSARY?: Record<string, GlossaryEntry>;
	SYMBOLS?: Record<string, import('./symbols').SymbolInfo>;
}
export const TERM_FILES = import.meta.glob<TermsFile>('./terms/*.ts', { eager: true });

/** Abbreviations defined in more than one place (a test keeps this empty). */
export const DUPLICATE_TERMS: string[] = [];

/** Abbreviations used in lesson text. Q-codes and operating abbreviations come from data/qcodes. */
export const GLOSSARY: Record<string, GlossaryEntry> = { ...CORE };
for (const [path, file] of Object.entries(TERM_FILES)) {
	for (const [k, v] of Object.entries(file.GLOSSARY ?? {})) {
		if (k in GLOSSARY) DUPLICATE_TERMS.push(`${k} (${path})`);
		GLOSSARY[k] = v;
	}
}

export interface LookedUp extends GlossaryEntry {
	/** Spans of `full` to emphasise because they spell the abbreviation. */
	parts?: { text: string; hl: boolean }[];
}

export function lookupAbbr(t: string): LookedUp | null {
	const g = GLOSSARY[t];
	if (g) return { ...g, parts: spell(t, g.full) ?? undefined };
	const q = QCODES.find((c) => c.code === t);
	if (q) return { full: q.answer, note: `Q-code. As a question (${t}?): ${q.question}` };
	const a = ABBREVIATIONS.find((x) => x.abbr === t);
	if (a) return { full: a.meaning };
	return null;
}

/**
 * Highlight the letters of `full` that spell `abbr`: for “EMF” → **E**lectro**m**otive **f**orce.
 * Prefers letters at the start of a word; returns null if the letters cannot all be found in order.
 */
export function spell(abbr: string, full: string): { text: string; hl: boolean }[] | null {
	const letters = abbr.replace(/[^a-zA-Z]/g, '').toLowerCase();
	const lower = full.toLowerCase();
	const marks: number[] = [];
	let pos = 0;
	for (const ch of letters) {
		let found = -1;
		for (let i = pos; i < lower.length; i++) {
			if (lower[i] === ch && (i === 0 || /[\s\-–(]/.test(lower[i - 1]))) {
				found = i;
				break;
			}
		}
		if (found < 0) found = lower.indexOf(ch, pos);
		if (found < 0) return null;
		marks.push(found);
		pos = found + 1;
	}
	const parts: { text: string; hl: boolean }[] = [];
	let last = 0;
	for (const m of marks) {
		if (m > last) parts.push({ text: full.slice(last, m), hl: false });
		parts.push({ text: full[m], hl: true });
		last = m + 1;
	}
	if (last < full.length) parts.push({ text: full.slice(last), hl: false });
	return parts;
}

const AUTO_KEYS = [...Object.keys(GLOSSARY), ...QCODES.map((q) => q.code)].sort((a, b) => b.length - a.length);
const AUTO_RE = new RegExp(
	// an optional plural "s" (LEDs, SDRs); Ø counts as a letter so call-sign suffixes are not mistaken for words
	`(?<![A-Za-z0-9Ø])(${AUTO_KEYS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})s?(?![A-Za-z0-9Ø])`,
	'g'
);

/** Split plain text into runs, marking known abbreviations and Q-codes (case-sensitive, whole words). */
export function splitAbbr(text: string): { text: string; abbr?: string }[] {
	const out: { text: string; abbr?: string }[] = [];
	let last = 0;
	for (const m of text.matchAll(AUTO_RE)) {
		if (m.index > last) out.push({ text: text.slice(last, m.index) });
		out.push({ text: m[0], abbr: m[1] });
		last = m.index + m[0].length;
	}
	if (last < text.length) out.push({ text: text.slice(last) });
	return out;
}

/** Tooltip text for an abbreviation or Q-code. */
export function abbrTitle(t: string): string | undefined {
	const e = lookupAbbr(t);
	return e ? `${e.full}${e.note ? `: ${e.note}` : ''}` : undefined;
}

const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/**
 * Add hover explanations to the abbreviations inside an HTML string (a quiz explanation or choice),
 * leaving tags, SVG figures and existing <abbr> elements alone.
 */
export function annotateAbbrHtml(html: string): string {
	let skip = 0;
	return html
		.split(/(<[^>]*>)/)
		.map((part, i) => {
			if (i % 2) {
				const tag = /^<(\/?)(svg|abbr)\b/i.exec(part);
				if (tag && !part.endsWith('/>')) skip += tag[1] ? -1 : 1;
				return part;
			}
			if (skip) return part;
			return splitAbbr(part)
				.map((r) => (r.abbr ? `<abbr title="${escapeAttr(abbrTitle(r.abbr) ?? '')}">${r.text}</abbr>` : r.text))
				.join('');
		})
		.join('');
}
