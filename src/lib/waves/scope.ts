import type { Rng } from '../quiz/rng';
import { plotPath } from './wave';

const PREFIX: [number, string][] = [
	[1e6, 'M'],
	[1e3, 'k'],
	[1, ''],
	[1e-3, 'm'],
	[1e-6, 'µ'],
	[1e-9, 'n']
];

/** Express a value with the prefix that makes it ≥ 1: 0.0005 s → { value: 500, unit: 'µs', factor: 1e-6 }. */
export function scaled(value: number, base: string) {
	for (const [factor, p] of PREFIX) if (Math.abs(value) >= factor * 0.9995) return { value: +(value / factor).toPrecision(6), unit: p + base, factor };
	return { value, unit: base, factor: 1 };
}
export const scaledText = (value: number, base: string) => {
	const s = scaled(value, base);
	return `${+s.value.toPrecision(4)} ${s.unit}`;
};

export interface ScopeSignal {
	/** seconds per horizontal division */
	tDiv: number;
	/** volts per vertical division */
	vDiv: number;
	periodDivs: number;
	peakDivs: number;
	period: number;
	f: number;
	peak: number;
}

const T_DIV = [1e-3, 0.5e-3, 0.2e-3, 0.1e-3, 50e-6, 20e-6, 10e-6, 1e-6, 0.5e-6, 0.1e-6];
const PERIOD_DIVS = [2, 2.5, 4, 5, 8, 10];
const V_DIV = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20];
const PEAK_DIVS = [1, 1.5, 2, 2.5, 3, 3.5];

export function makeSignal(tDiv: number, vDiv: number, periodDivs: number, peakDivs: number): ScopeSignal {
	const period = periodDivs * tDiv;
	return { tDiv, vDiv, periodDivs, peakDivs, period, f: 1 / period, peak: +(peakDivs * vDiv).toPrecision(6) };
}

/** A signal whose period and peak sit on tidy numbers of grid divisions. */
export function scopeSignal(r: Rng): ScopeSignal {
	return makeSignal(r.pick(T_DIV), r.pick(V_DIV), r.pick(PERIOD_DIVS), r.pick(PEAK_DIVS));
}

/** An oscilloscope screen (10 × 8 divisions) showing the signal, with its settings printed underneath. */
export function scopeSvg(s: ScopeSignal, opts: { guides?: boolean; maxWidth?: number } = {}): string {
	const D = 40;
	const x0 = 10;
	const y0 = 10;
	const W = 10 * D;
	const H = 8 * D;
	const mid = y0 + H / 2;
	const parts: string[] = [];
	parts.push(`<rect x="${x0 - 6}" y="${y0 - 6}" width="${W + 12}" height="${H + 12}" rx="10" fill="var(--night, #141a27)"/>`);
	for (let i = 0; i <= 10; i++)
		parts.push(`<line x1="${x0 + i * D}" y1="${y0}" x2="${x0 + i * D}" y2="${y0 + H}" stroke="#ffffff" stroke-opacity="${i === 5 ? 0.35 : 0.14}"/>`);
	for (let j = 0; j <= 8; j++)
		parts.push(`<line x1="${x0}" y1="${y0 + j * D}" x2="${x0 + W}" y2="${y0 + j * D}" stroke="#ffffff" stroke-opacity="${j === 4 ? 0.35 : 0.14}"/>`);
	// fine ticks on the centre lines, 5 per division
	for (let i = 0; i <= 50; i++) parts.push(`<line x1="${x0 + i * (D / 5)}" y1="${mid - 3}" x2="${x0 + i * (D / 5)}" y2="${mid + 3}" stroke="#ffffff" stroke-opacity="0.35"/>`);
	for (let j = 0; j <= 40; j++)
		parts.push(`<line x1="${x0 + W / 2 - 3}" y1="${y0 + j * (D / 5)}" x2="${x0 + W / 2 + 3}" y2="${y0 + j * (D / 5)}" stroke="#ffffff" stroke-opacity="0.35"/>`);
	const X = (div: number) => x0 + div * D;
	const Y = (v: number) => mid - v * s.peakDivs * D;
	const d = plotPath((div) => Math.sin((2 * Math.PI * div) / s.periodDivs), 0, 10, X, Y, 400);
	parts.push(`<path d="${d}" fill="none" stroke="var(--glow, #ffb547)" stroke-opacity="0.25" stroke-width="7"/>`);
	parts.push(`<path d="${d}" fill="none" stroke="var(--glow, #ffb547)" stroke-width="2.2"/>`);
	if (opts.guides) {
		const g = '#7fd3ff';
		const yb = y0 + H - 14;
		parts.push(`<line x1="${X(0)}" y1="${yb}" x2="${X(s.periodDivs)}" y2="${yb}" stroke="${g}" stroke-width="2"/>`);
		parts.push(`<line x1="${X(0)}" y1="${yb - 8}" x2="${X(0)}" y2="${yb + 8}" stroke="${g}" stroke-width="2"/>`);
		parts.push(`<line x1="${X(s.periodDivs)}" y1="${yb - 8}" x2="${X(s.periodDivs)}" y2="${yb + 8}" stroke="${g}" stroke-width="2"/>`);
		parts.push(`<text x="${(X(0) + X(s.periodDivs)) / 2}" y="${yb - 6}" text-anchor="middle" font-size="12" fill="${g}" font-family="var(--font-mono, monospace)">${s.periodDivs} div = 1 cycle</text>`);
		const xp = X(s.periodDivs / 4);
		parts.push(`<line x1="${xp}" y1="${mid}" x2="${xp}" y2="${Y(1)}" stroke="${g}" stroke-width="2" stroke-dasharray="4 3"/>`);
		parts.push(`<text x="${xp + 6}" y="${(mid + Y(1)) / 2 + 4}" font-size="12" fill="${g}" font-family="var(--font-mono, monospace)">${s.peakDivs} div</text>`);
	}
	const lbl = (x: number, text: string) =>
		`<text x="${x}" y="${y0 + H + 30}" font-size="13" fill="var(--ink, #1b2232)" font-family="var(--font-mono, monospace)" font-weight="700">${text}</text>`;
	parts.push(lbl(x0, `TIME/DIV ${scaledText(s.tDiv, 's')}`));
	parts.push(lbl(x0 + W / 2 + 10, `VOLTS/DIV ${scaledText(s.vDiv, 'V')}`));
	const total = H + 46;
	return `<svg viewBox="0 0 ${W + 20} ${total}" width="100%" style="max-width:${opts.maxWidth ?? 440}px;display:block" role="img" aria-label="Oscilloscope: time per division ${scaledText(s.tDiv, 's')}, volts per division ${scaledText(s.vDiv, 'V')}">${parts.join('')}</svg>`;
}
