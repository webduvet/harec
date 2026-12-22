/**
 * Formula symbols, so that hovering a letter in a formula explains it.
 * Keys are normalised TeX atoms: a letter or Greek name, plus `_subscript` if present
 * (`V_{\text{terminal}}` → `V_terminal`, `\theta_i` → `theta_i`, `\text{MUF}` → `MUF`).
 */
export interface SymbolInfo {
	/** How to show the symbol in the tooltip. */
	sym: string;
	name: string;
	/** Unit, or a typical value. */
	unit?: string;
}

const CORE: Record<string, SymbolInfo> = {
	V: { sym: 'V', name: 'Voltage (potential difference)', unit: 'volts (V)' },
	I: { sym: 'I', name: 'Current', unit: 'amperes (A)' },
	R: { sym: 'R', name: 'Resistance', unit: 'ohms (Ω)' },
	P: { sym: 'P', name: 'Power: how fast energy is used', unit: 'watts (W) = joules per second' },
	E: { sym: 'E', name: 'emf: the push the source provides', unit: 'volts (V)' },
	r: { sym: 'r', name: 'Internal resistance of the source', unit: 'ohms (Ω)' },
	t: { sym: 't', name: 'Time', unit: 'seconds (s) or hours (h)' },
	Q: { sym: 'Q', name: 'Electric charge', unit: 'coulombs (C)' },
	V_terminal: { sym: 'V terminal', name: 'Terminal voltage: what the circuit outside actually gets', unit: 'volts (V)' },
	R_eq: { sym: 'R eq', name: 'Equivalent resistance: one resistor that could replace the whole group', unit: 'ohms (Ω)' },
	R_1: { sym: 'R1', name: 'Resistance of the first resistor', unit: 'ohms (Ω)' },
	R_2: { sym: 'R2', name: 'Resistance of the second resistor', unit: 'ohms (Ω)' },
	R_3: { sym: 'R3', name: 'Resistance of the third resistor', unit: 'ohms (Ω)' },
	n: { sym: 'n', name: 'How many identical resistors there are', unit: 'a plain number' },
	V_in: { sym: 'V in', name: 'Input voltage, across the whole divider', unit: 'volts (V)' },
	V_out: { sym: 'V out', name: 'Output voltage, taken across the bottom resistor', unit: 'volts (V)' },
	I_total: { sym: 'I total', name: 'Current from the battery, before the circuit splits', unit: 'amperes (A)' },
	I_1: { sym: 'I1', name: 'Current in the first branch', unit: 'amperes (A)' },
	I_2: { sym: 'I2', name: 'Current in the second branch', unit: 'amperes (A)' },
	T: { sym: 'T', name: 'Period: the time for one complete cycle', unit: 'seconds (s)' },
	V_pk: { sym: 'V pk', name: 'Peak voltage (amplitude): the highest the wave reaches', unit: 'volts (V)' },
	V_pp: { sym: 'V pp', name: 'Peak-to-peak voltage: from the top of the wave to the bottom', unit: 'volts (V)' },
	V_rms: { sym: 'V rms', name: 'rms voltage: the DC voltage that would make the same heat', unit: 'volts (V)' },
	V_avg: { sym: 'V avg', name: 'Average voltage over one half-cycle', unit: 'volts (V)' },
	theta: { sym: 'θ', name: 'Angle: how far through the cycle (theta)', unit: 'degrees (°)' },
	f_n: { sym: 'f n', name: 'Frequency of the nth harmonic', unit: 'hertz (Hz)' },
	rho: { sym: 'ρ (rho)', name: 'Resistivity of the material: how strongly it resists', unit: 'ohm-metres (Ω·m)' },
	ell: { sym: 'ℓ', name: 'Length of the wire', unit: 'metres (m)' },
	A: { sym: 'A', name: 'Cross-sectional area of the wire', unit: 'square metres (m²)' },
	lambda: { sym: 'λ (lambda)', name: 'Wavelength', unit: 'metres (m)' },
	c: { sym: 'c', name: 'Speed of light', unit: 'metres per second (about 300 000 000)' },
	f: { sym: 'f', name: 'Frequency', unit: 'hertz (Hz)' },
	d_km: { sym: 'd', name: 'Distance to the radio horizon', unit: 'kilometres (km)' },
	h_m: { sym: 'h', name: 'Height of the antenna above the ground', unit: 'metres (m)' },
	MUF: { sym: 'MUF', name: 'Maximum usable frequency for the path', unit: 'MHz' },
	f_critical: { sym: 'f critical', name: 'Critical frequency: the highest frequency reflected straight up', unit: 'MHz' },
	theta_i: { sym: 'θi (theta)', name: 'Angle at which the wave meets the layer, measured from the vertical', unit: 'degrees (°)' }
};

/** Formula symbols defined in more than one place (a test keeps this empty). */
export const DUPLICATE_SYMBOLS: string[] = [];

/** Core symbols plus each module's own, from src/lib/content/terms/<slug>.ts (export SYMBOLS). */
export const SYMBOLS: Record<string, SymbolInfo> = { ...CORE };
const termFiles = import.meta.glob<{ SYMBOLS?: Record<string, SymbolInfo> }>('./terms/*.ts', { eager: true });
for (const [path, file] of Object.entries(termFiles)) {
	for (const [k, v] of Object.entries(file.SYMBOLS ?? {})) {
		if (k in SYMBOLS) DUPLICATE_SYMBOLS.push(`${k} (${path})`);
		SYMBOLS[k] = v;
	}
}

const GREEK = new Set([
	'alpha', 'beta', 'gamma', 'delta', 'epsilon', 'eta', 'theta', 'lambda', 'mu', 'pi', 'rho', 'sigma', 'tau', 'phi', 'omega', 'Omega', 'ell'
]);
const TEXT = new Set(['text', 'mathrm', 'textrm', 'mathit']);

/** Read a `{…}` group starting at s[i] === '{'. Returns its inner text and the index after the closing brace. */
function group(s: string, i: number): [string, number] {
	let depth = 0;
	for (let j = i; j < s.length; j++) {
		if (s[j] === '{') depth++;
		else if (s[j] === '}' && --depth === 0) return [s.slice(i + 1, j), j + 1];
	}
	return [s.slice(i + 1), s.length];
}

const plain = (sub: string) => sub.replace(/\\(text|mathrm|textrm|mathit)/g, '').replace(/[{}\s]/g, '');

/**
 * Wrap every known symbol in `\htmlData{sym=N}{…}` so the rendered HTML can show a tooltip.
 * Returns the new TeX and the list of symbols, indexed by N.
 */
export function annotateTex(tex: string, extra: Record<string, SymbolInfo> = {}) {
	const dict = { ...SYMBOLS, ...extra };
	const used: SymbolInfo[] = [];
	const index = new Map<string, number>();
	let out = '';
	let i = 0;
	while (i < tex.length) {
		const start = i;
		let key: string | null = null;
		const ch = tex[i];
		if (ch === '\\') {
			const m = /^\\([a-zA-Z]+)/.exec(tex.slice(i));
			if (!m) {
				out += tex.slice(i, i + 2);
				i += 2;
				continue;
			}
			let j = i + m[0].length;
			if (TEXT.has(m[1]) && tex[j] === '{') {
				const [inner, k] = group(tex, j);
				key = inner.trim();
				j = k;
			} else if (GREEK.has(m[1])) {
				key = m[1];
			} else {
				out += tex.slice(i, j);
				i = j;
				continue;
			}
			i = j;
		} else if (/[A-Za-z]/.test(ch)) {
			key = ch;
			i++;
		} else {
			out += ch;
			i++;
			continue;
		}
		if (tex[i] === '_') {
			let j = i + 1;
			let sub = '';
			if (tex[j] === '{') [sub, j] = group(tex, j);
			else if (tex[j] === '\\') {
				const m = /^\\([a-zA-Z]+)/.exec(tex.slice(j));
				if (m) {
					j += m[0].length;
					if (TEXT.has(m[1]) && tex[j] === '{') [sub, j] = group(tex, j);
					else sub = m[1];
				}
			} else {
				sub = tex[j] ?? '';
				j++;
			}
			key += '_' + plain(sub);
			i = j;
		}
		const raw = tex.slice(start, i);
		const info = dict[key];
		if (info) {
			let n = index.get(key);
			if (n === undefined) {
				n = used.length;
				used.push(info);
				index.set(key, n);
			}
			out += `\\htmlData{sym=${n}}{${raw}}`;
		} else out += raw;
	}
	return { tex: out, symbols: used };
}
