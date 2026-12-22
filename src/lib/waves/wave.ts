/**
 * Small helpers for drawing waves as SVG. Everything returns plain strings so the same drawing can be used
 * in a widget ({@html}) and in a quiz figure. Colours come from CSS variables, with fallbacks.
 */

const INK = 'var(--ink, #1b2232)';
const MUTED = 'var(--muted, #6f778a)';
const LINE = 'var(--line-strong, #cbc2ad)';
export const WAVE_A = 'var(--series, #257de0)';
export const WAVE_B = 'var(--series-2, #f47230)';
export const WAVE_C = 'var(--series-3, #00b894)';

/** Path through f(u) for u in [u0, u1], mapped to pixels by X and Y. */
export function plotPath(f: (u: number) => number, u0: number, u1: number, X: (u: number) => number, Y: (v: number) => number, n = 240): string {
	let d = '';
	for (let i = 0; i <= n; i++) {
		const u = u0 + ((u1 - u0) * i) / n;
		d += `${i ? 'L' : 'M'}${X(u).toFixed(1)} ${Y(f(u)).toFixed(1)}`;
	}
	return d;
}

const rad = (deg: number) => (deg * Math.PI) / 180;
export const sinDeg = (deg: number) => Math.sin(rad(deg));

interface WaveSpec {
	/** phase in degrees: positive = leads */
	phase?: number;
	/** cycles of this wave across the plot */
	cycles?: number;
	amp?: number;
	stroke: string;
	dash?: string;
	label?: string;
	width?: number;
}

/**
 * A time-domain plot of one or more sine waves over `cycles` cycles of the reference wave, with a zero line,
 * degree ticks and optional labels at the right-hand end of each wave.
 */
export function wavesSvg(
	waves: WaveSpec[],
	opts: { width?: number; height?: number; cycles?: number; ticks?: boolean; label?: string; maxWidth?: number } = {}
): string {
	const W = opts.width ?? 520;
	const H = opts.height ?? 180;
	const cycles = opts.cycles ?? 1;
	const left = 36;
	const right = W - 44;
	const mid = H / 2 - (opts.ticks === false ? 0 : 8);
	const amp = (H / 2 - 22) * 1;
	const X = (deg: number) => left + ((right - left) * deg) / (360 * cycles);
	const parts: string[] = [];
	parts.push(`<line x1="${left}" y1="${mid}" x2="${right}" y2="${mid}" stroke="${LINE}" stroke-width="1.5"/>`);
	parts.push(`<line x1="${left}" y1="${mid - amp - 6}" x2="${left}" y2="${mid + amp + 6}" stroke="${LINE}" stroke-width="1.5"/>`);
	if (opts.ticks !== false) {
		for (let d = 0; d <= 360 * cycles; d += 90) {
			parts.push(`<line x1="${X(d)}" y1="${mid - 4}" x2="${X(d)}" y2="${mid + 4}" stroke="${MUTED}"/>`);
			parts.push(`<text x="${X(d)}" y="${H - 4}" text-anchor="middle" font-size="11" fill="${MUTED}" font-family="var(--font-mono, monospace)">${d}°</text>`);
		}
	}
	const labels: { y: number; from: number; text: string }[] = [];
	for (const w of waves) {
		const a = (w.amp ?? 1) * amp;
		const k = w.cycles ?? 1;
		const f = (deg: number) => Math.sin(rad(deg * k + (w.phase ?? 0)));
		parts.push(
			`<path d="${plotPath(f, 0, 360 * cycles, X, (v) => mid - v * a)}" fill="none" stroke="${w.stroke}" stroke-width="${w.width ?? 2.5}" stroke-linecap="round"${w.dash ? ` stroke-dasharray="${w.dash}"` : ''}/>`
		);
		// `from`: where the line comes from just before the end, so a shared end point puts each label on its own side
		if (w.label) labels.push({ y: mid - f(360 * cycles) * a, from: mid - f(360 * cycles - 15) * a, text: w.label });
	}
	// labels sit where their wave ends; waves that end at (nearly) the same height would stack their labels,
	// so spread any such group evenly around its centre, at least GAP px apart
	const GAP = 15;
	labels.sort((p, q) => (Math.abs(p.y - q.y) < 1 ? p.from - q.from : p.y - q.y));
	for (let i = 0; i < labels.length; ) {
		let j = i + 1;
		while (j < labels.length && labels[j].y - labels[j - 1].y < GAP) j++;
		if (j - i > 1) {
			const c = labels.slice(i, j).reduce((s, l) => s + l.y, 0) / (j - i);
			for (let n = i; n < j; n++) labels[n].y = c + (n - i - (j - i - 1) / 2) * GAP;
		}
		i = j;
	}
	for (const l of labels) {
		parts.push(`<text x="${right + 6}" y="${(l.y + 4).toFixed(1)}" font-size="13" font-weight="700" fill="${INK}" font-family="var(--font-sans, sans-serif)">${l.text}</text>`);
	}
	const max = `max-width:${opts.maxWidth ?? W}px;`;
	const aria = opts.label ? ` role="img" aria-label="${opts.label}"` : ' aria-hidden="true"';
	return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="${max}display:block"${aria}>${parts.join('')}</svg>`;
}

/** Peak, peak-to-peak and rms marked on one cycle of a sine wave. */
export function readingsSvg(): string {
	const W = 620;
	const H = 220;
	const left = 40;
	const right = 380;
	const mid = 110;
	const amp = 86;
	const X = (deg: number) => left + ((right - left) * deg) / 360;
	const rms = amp * Math.SQRT1_2;
	const font = 'font-family="var(--font-sans, sans-serif)"';
	const mono = 'font-family="var(--font-mono, monospace)"';
	const arrow = (x: number, y1: number, y2: number, colour: string) =>
		`<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${colour}" stroke-width="2" marker-start="url(#ah)" marker-end="url(#ah)"/>`;
	const label = (x: number, y: number, main: string, sub: string, anchor = 'start') =>
		`<text x="${x}" y="${y - 2}" text-anchor="${anchor}" font-size="13" font-weight="700" fill="${INK}" ${font}>${main}</text>` +
		`<text x="${x}" y="${y + 13}" text-anchor="${anchor}" font-size="11" fill="${MUTED}" ${mono}>${sub}</text>`;
	const xr = right + 30;
	const xp = right + 140;
	return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;display:block" role="img" aria-label="One cycle of a sine wave with the peak, peak-to-peak and rms values marked">
<defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${INK}"/></marker></defs>
<line x1="${left}" y1="${mid}" x2="${xp}" y2="${mid}" stroke="${LINE}" stroke-width="1.5"/>
<line x1="${left}" y1="${mid - rms}" x2="${xr}" y2="${mid - rms}" stroke="${WAVE_B}" stroke-width="2" stroke-dasharray="6 4"/>
<line x1="${X(90)}" y1="${mid - amp}" x2="${xp}" y2="${mid - amp}" stroke="${LINE}" stroke-dasharray="2 4"/>
<line x1="${X(270)}" y1="${mid + amp}" x2="${xp}" y2="${mid + amp}" stroke="${LINE}" stroke-dasharray="2 4"/>
<path d="${plotPath((d) => Math.sin(rad(d)), 0, 360, X, (v) => mid - v * amp)}" fill="none" stroke="${WAVE_A}" stroke-width="3"/>
${arrow(X(90), mid, mid - amp + 2, INK)}
${label(X(90) + 8, mid - amp / 2 + 14, 'peak', 'V pk')}
${arrow(xr, mid, mid - rms, WAVE_B)}
${label(xr + 9, mid - rms / 2, 'rms', '0.707 × peak')}
${arrow(xp, mid - amp, mid + amp, INK)}
${label(xp + 9, mid + 30, 'peak-to-peak', '2 × peak')}
</svg>`;
}
