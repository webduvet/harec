const PREFIXES: [number, string][] = [
	[1e12, 'T'],
	[1e9, 'G'],
	[1e6, 'M'],
	[1e3, 'k'],
	[1, ''],
	[1e-3, 'm'],
	[1e-6, 'µ'],
	[1e-9, 'n'],
	[1e-12, 'p']
];

/** Typographic minus for display ("−6 dB", as the lessons write it), not the ASCII hyphen. */
const minus = (s: string) => s.replace(/^-/, '\u2212');

/** Round to a number of significant figures and drop float noise. */
export function sig(value: number, digits = 3): number {
	if (value === 0 || !Number.isFinite(value)) return value;
	// binary floats often sit just below a decimal half (3 × 7.05 = 21.149999…): nudge them so they round
	// like the decimal they stand for (21.15 → 21.2)
	return Number((value * (1 + 1e-12)).toPrecision(digits));
}

/** Plain number with up to `digits` significant figures; thousands grouped with spaces from 10 000 up. */
export function num(value: number, digits = 3): string {
	// never e-notation: learners read 3 300 000 and 0.000758, not 3.30e+6 / 7.58e-4;
	// group from 10 000 up so options like 400 000 and 400 000 000 line up
	const v = sig(value, digits);
	if (Math.abs(v) >= 1e4 || (Math.abs(v) < 1e-3 && v !== 0)) return plain(v, digits);
	return minus(String(v));
}

/** Plain digits for learners, never e-notation: 0.0000005, 2 000 000 (spaces group thousands). */
export function plain(value: number, digits = 6): string {
	return minus(value.toLocaleString('en-GB', { maximumSignificantDigits: digits }).replace(/,/g, ' '));
}

/** Format with an SI prefix: 0.0047 A → "4.7 mA". */
export function si(value: number, unit: string, digits = 3): string {
	if (value === 0) return `0 ${unit}`;
	const abs = Math.abs(value);
	for (const [factor, prefix] of PREFIXES) {
		if (abs >= factor * 0.9995) return `${minus(String(sig(value / factor, digits)))} ${prefix}${unit}`;
	}
	return `${sci(value, digits)} ${unit}`;
}

/** Format a value already expressed in the question's unit. */
export function withUnit(value: number, unit: string, digits = 3): string {
	return unit ? `${num(value, digits)} ${unit}` : num(value, digits);
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** Scientific notation as written in a textbook: 4.7 × 10⁻³ (never "4.7e-3"). */
export function sci(value: number, digits = 3): string {
	if (value === 0 || !Number.isFinite(value)) return String(value);
	let exp = Math.floor(Math.log10(Math.abs(value)));
	let mantissa = sig(value / 10 ** exp, digits);
	if (Math.abs(mantissa) >= 10) {
		mantissa = sig(mantissa / 10, digits);
		exp++;
	}
	const power = String(exp).replace('-', '⁻').replace(/\d/g, (d) => SUPERSCRIPT[Number(d)]);
	return `${minus(String(mantissa))} × 10${power}`;
}

/** A typed answer: either a number, or why it could not be read (empty string: nothing typed yet). */
export type NumberRead = { value: number; problem: '' } | { value: null; problem: string };

const EXAMPLES = 'Use digits, like 12.5. Scientific notation works too: 4.7e-3 or 4.7×10^-3.';
/** digits, optionally grouped in threes by spaces, with an optional decimal part */
const DECIMAL = String.raw`(?:(?:\d{1,3}(?: \d{3})+|\d+)(?:\.(?:\d{3}(?: \d{1,3})+|\d*))?|\.\d+)`;
const PLAIN = new RegExp(String.raw`^([+-]?)(${DECIMAL})(?:[eE]([+-]?\d+))?$`);
const TIMES_TEN = new RegExp(String.raw`^([+-]?)(?:(${DECIMAL}) ?[×xX*·⋅] ?)?10 ?(?:\^|\*\*) ?([+-]?\d+)$`);

/** One spelling for micro and ohm, so "uF", "µF" and "kohm" all match the unit on the screen. */
const unitSpelling = (s: string) => s.replace(/ohms?/gi, 'Ω').replace(/\u2126/g, 'Ω').replace(/[\u03bcu](?=[A-Za-zΩ])/g, 'µ');

/** Remove the question's own unit if the student typed it after the number ("4.7 mA" in a mA box). */
function withoutUnit(text: string, unit: string): string {
	// a bare ratio is often written ×20 or 20×
	if (!unit) return text.replace(/^[×xX] ?(?=[\d.])/, '').replace(/(\d) ?[×xX]$/, '$1');
	if (unit === 'degrees') return text.replace(/ ?(°|deg(rees?)?)$/i, '');
	const typed = unitSpelling(text);
	const want = unitSpelling(unit);
	const tail = typed.slice(-want.length);
	// the first letter keeps its case: mW and MW differ by a factor of a thousand million
	const same = tail === want || (tail[0] === want[0] && tail.toLowerCase() === want.toLowerCase());
	return same ? typed.slice(0, -want.length).trim() : text;
}

/**
 * Read what a student typed. Accepts "4700", "4 700", "4,7", "4.7e-3", "4.7×10^-3", "4.7 x 10⁻³", "10^6",
 * "−6" (Unicode minus, as pasted from a lesson) and the number followed by the expected unit.
 */
export function readNumber(text: string, unit = ''): NumberRead {
	const fail = (problem: string): NumberRead => ({ value: null, problem });
	let s = text
		.trim()
		.replace(/[\u2212\u2013]/g, '-')
		.replace(/\s+/g, ' ');
	if (!s) return fail('');
	s = withoutUnit(s, unit)
		.replace(/(⁻|⁺)?([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, sign: string | undefined, run: string) =>
			`^${sign === '⁻' ? '-' : ''}${[...run].map((c) => SUPERSCRIPT.indexOf(c)).join('')}`
		)
		.replace(/^([+-]) /, '$1');

	if (s.includes(',')) {
		const grouped = /^([+-]?[1-9]\d{0,2})((?:,\d{3})+)(\.\d+)?(?!\d)/.exec(s);
		if (grouped) {
			const [whole, head, groups, decimals] = grouped;
			// "1,000" is a thousand to some and one to others: ask instead of guessing
			if (groups.length === 4 && !decimals && whole === s) {
				const digits = groups.slice(1);
				return fail(`Is that comma a thousands separator? Type ${head}${digits}, or ${head}.${digits} with a decimal point.`);
			}
			s = whole.replaceAll(',', '') + s.slice(whole.length);
		} else {
			s = s.replace(',', '.');
		}
	}

	const plainForm = PLAIN.exec(s);
	const timesTen = plainForm ? null : TIMES_TEN.exec(s);
	let value: number;
	if (plainForm) {
		const [, sign, digits, exp] = plainForm;
		value = Number(`${sign}${digits.replaceAll(' ', '')}e${exp ?? 0}`);
	} else if (timesTen) {
		const [, sign, digits, exp] = timesTen;
		value = Number(`${sign}${(digits ?? '1').replaceAll(' ', '')}e${exp}`);
	} else {
		if (/[×xX*·⋅] ?10 ?[+-]?\d+$/.test(s)) return fail('Write the power of ten with ^, like 4.7×10^-3.');
		if (unit && /\d ?[a-zA-ZµμΩ%°]/.test(s) && !/\d[eExX]/.test(s))
			return fail(`This box takes a number in ${unit}. Type just the number.`);
		return fail(`I can’t read that as a number. ${EXAMPLES}`);
	}
	return Number.isFinite(value) ? { value, problem: '' } : fail('That number is too big.');
}

/** The number a student typed, or null if it cannot be read. */
export function parseNumber(text: string, unit = ''): number | null {
	return readNumber(text, unit).value;
}
