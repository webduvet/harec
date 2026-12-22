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
	return `${value.toExponential(2)} ${unit}`;
}

/** Format a value already expressed in the question's unit. */
export function withUnit(value: number, unit: string, digits = 3): string {
	return unit ? `${num(value, digits)} ${unit}` : num(value, digits);
}

/** Parse a typed answer: accepts "4,7", " 4.7 ", "4.7e-3", "−6" (Unicode minus, as pasted from a lesson). */
export function parseNumber(text: string): number | null {
	const cleaned = text.trim().replace(/\s+/g, '').replace(',', '.').replace(/[\u2212\u2013]/g, '-');
	if (!cleaned) return null;
	const v = Number(cleaned);
	return Number.isFinite(v) ? v : null;
}
