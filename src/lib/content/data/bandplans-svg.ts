/**
 * Static SVG figures for the Spectrum & Band Plans module (lesson figures and question figures).
 * Plain strings, no DOM: safe on the server and in the question bank. Colours are CSS tokens.
 */
import { PLAN_80_SIMPLE, SSB_FAR, SSB_NEAR, khz, mhz, type Zone } from './bandplans';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FONT = 'font-family="var(--font-sans)"';
const MONO = 'font-family="var(--font-mono)"';

/** Fill and pattern for the three kinds of segment, so colour is never the only cue. */
export const ZONE_STYLE: Record<Zone, { fill: string; label: string }> = {
	cw: { fill: 'var(--series-soft)', label: 'CW only' },
	data: { fill: 'var(--ok-soft)', label: 'data' },
	all: { fill: 'var(--accent-soft)', label: 'all modes' }
};

/** A hatch pattern, with an id unique to its figure (patterns in hidden SVGs don't render elsewhere). */
const hatch = (id: string, colour = 'var(--ok)') =>
	`<pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="${colour}" stroke-width="1.2" stroke-opacity="0.45"/></pattern>`;

// ── four signals drawn to scale ───────────────────────────────────────

/** A 30 kHz slice of spectrum with a CW signal, data signals, SSB voice and FM voice, each to scale. */
export function signalsToScaleSvg(): string {
	const X0 = 30;
	const PX = 19; // px per kHz: 30 kHz → 570 px
	const X = (k: number) => X0 + k * PX;
	const BASE = 150;
	const parts: string[] = [];
	// CW: one narrow line, about 0.15 kHz
	parts.push(`<rect x="${X(2) - 1.5}" y="${BASE - 95}" width="3" height="95" fill="var(--series)"/>`);
	// data: three narrow signals (about 50 Hz each) within half a kHz
	for (const [k, h] of [
		[5.6, 70],
		[5.85, 82],
		[6.05, 64]
	])
		parts.push(`<rect x="${X(k) - 1}" y="${BASE - h}" width="2" height="${h}" fill="var(--series)"/>`);
	// SSB voice: a block 2.7 kHz wide, strongest at the low voice tones
	parts.push(
		`<path d="M${X(9)} ${BASE} L${X(9)} ${BASE - 70} Q${X(9.6)} ${BASE - 88} ${X(10.3)} ${BASE - 76} L${X(11.7)} ${BASE - 40} L${X(11.7)} ${BASE} Z" fill="var(--series)" fill-opacity="0.75"/>`
	);
	// FM voice: about 11 kHz
	parts.push(
		`<path d="M${X(15.5)} ${BASE} C${X(16.3)} ${BASE - 55} ${X(17.5)} ${BASE - 62} ${X(21)} ${BASE - 62} C${X(24.5)} ${BASE - 62} ${X(25.7)} ${BASE - 55} ${X(26.5)} ${BASE} Z" fill="var(--series)" fill-opacity="0.55"/>`
	);
	const label = (x: number, y: number, a: string, b: string, anchor = 'middle') =>
		`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="12" font-weight="700" fill="var(--ink)" ${FONT}>${a}</text><text x="${x}" y="${y + 14}" text-anchor="${anchor}" font-size="11" fill="var(--ink-2)" ${FONT}>${b}</text>`;
	const ticks = Array.from({ length: 7 }, (_, i) => i * 5)
		.map((k) => `<line x1="${X(k)}" y1="${BASE}" x2="${X(k)}" y2="${BASE + 5}" stroke="var(--line-strong)"/><text x="${X(k)}" y="${BASE + 18}" text-anchor="middle" font-size="10.5" fill="var(--muted)" ${MONO}>${k === 30 ? '30 kHz' : k}</text>`)
		.join('');
	return `<svg viewBox="0 0 640 174" role="img" aria-label="Four signals drawn to the same scale over 30 kilohertz: a CW signal about 0.15 kilohertz wide, three data signals within half a kilohertz, an SSB voice signal 2.7 kilohertz wide and an FM voice signal about 11 kilohertz wide." style="width:100%;max-width:640px">
		<line x1="${X0}" y1="${BASE}" x2="${X(30)}" y2="${BASE}" stroke="var(--line-strong)"/>
		${parts.join('')}
		${label(X(2), 24, 'CW', '≈ 0.15 kHz')}
		${label(X(5.85), 52, 'data', '≈ 0.05–0.5 kHz')}
		${label(X(10.35), 36, 'SSB voice', '2.7 kHz')}
		${label(X(21), 52, 'FM voice', '≈ 11 kHz')}
		${ticks}
	</svg>`;
}

// ── the usual layout of a band ───────────────────────────────────────

/** A whole band from its low end to its high end, in three lanes. Not to scale, and not the slice above. */
export function bandLayoutSvg(): string {
	const X0 = 20;
	const X1 = 620;
	const Y = 26;
	const H = 38;
	const zone = (a: number, b: number, z: Zone, text: string, pat = '') =>
		`<rect x="${a}" y="${Y}" width="${b - a}" height="${H}" fill="${ZONE_STYLE[z].fill}" stroke="var(--line-strong)"/>${pat ? `<rect x="${a}" y="${Y}" width="${b - a}" height="${H}" fill="url(#${pat})"/>` : ''}<text x="${(a + b) / 2}" y="${Y + 24}" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)" ${FONT}>${text}</text>`;
	return `<svg viewBox="0 0 640 98" role="img" aria-label="The usual layout of a whole band, not to scale: CW at the low end, narrow data next, then all modes, including wide voice signals, up to the high end." style="width:100%;max-width:640px">
		<defs>${hatch('bp-lay-h')}</defs>
		<text x="${X0}" y="16" font-size="12" font-weight="700" fill="var(--ink-2)" ${FONT}>A whole band, low end to high end (not to scale)</text>
		${zone(X0, 170, 'cw', 'CW')}
		${zone(170, 270, 'data', 'data', 'bp-lay-h')}
		${zone(270, X1, 'all', 'all modes: wide voice signals too')}
		<text x="${X0}" y="${Y + H + 20}" font-size="11.5" fill="var(--muted)" ${FONT}>← low end of the band</text>
		<text x="${X1}" y="${Y + H + 20}" text-anchor="end" font-size="11.5" fill="var(--muted)" ${FONT}>high end of the band →</text>
	</svg>`;
}

// ── the simplified 80 m plan as a strip ──────────────────────────────

/** The simplified 80 m plan, to scale, with every boundary labelled. */
export function plan80StripSvg(): string {
	const X0 = 24;
	const X1 = 616;
	const X = (k: number) => X0 + ((k - 3500) / 300) * (X1 - X0);
	const Y = 46;
	const H = 44;
	const zones: { lo: number; hi: number; z: Zone; text: string }[] = [
		{ lo: 3500, hi: 3570, z: 'cw', text: 'CW only' },
		{ lo: 3570, hi: 3600, z: 'data', text: 'data' },
		{ lo: 3600, hi: 3800, z: 'all', text: 'all modes: CW, data and voice' }
	];
	const bounds = [...new Set(PLAN_80_SIMPLE.flatMap((r) => [r.lo, r.hi]))];
	const zoneEdges = new Set(zones.flatMap((z) => [z.lo, z.hi]));
	const tick = (k: number, i: number) => {
		const low = i % 2 === 1 && (k === 3510 || k === 3570);
		const y = low ? Y + H + 30 : Y + H + 16;
		// zone boundaries cross the strip; finer boundaries are short ticks so they don't cut through the labels
		const mark = zoneEdges.has(k)
			? `<line x1="${X(k)}" y1="${Y}" x2="${X(k)}" y2="${Y + H + (low ? 19 : 5)}" stroke="var(--ink-2)" stroke-width="${k === 3500 || k === 3800 ? 2 : 1}"/>`
			: `<line x1="${X(k)}" y1="${Y}" x2="${X(k)}" y2="${Y + 9}" stroke="var(--ink-2)"/><line x1="${X(k)}" y1="${Y + H - 9}" x2="${X(k)}" y2="${Y + H + (low ? 19 : 5)}" stroke="var(--ink-2)"/>`;
		return `${mark}<text x="${X(k)}" y="${y}" text-anchor="middle" font-size="11" font-weight="600" fill="var(--ink-2)" ${MONO}>${k}</text>`;
	};
	const bracket = (a: number, b: number, y: number, text: string, anchor: 'start' | 'end' | 'middle' = 'middle') => {
		const tx = anchor === 'start' ? X(a) : anchor === 'end' ? X(b) : (X(a) + X(b)) / 2;
		return `<path d="M${X(a)} ${y + 6} V${y} H${X(b)} V${y + 6}" fill="none" stroke="var(--muted)"/><text x="${tx}" y="${y - 5}" text-anchor="${anchor}" font-size="10.5" fill="var(--ink-2)" ${FONT}>${text}</text>`;
	};
	return `<svg viewBox="0 0 640 150" role="img" aria-label="The simplified 80 metre band plan from 3500 to 3800 kilohertz: CW only from 3500 to 3570, narrow data modes from 3570 to 3600, all modes from 3600 to 3800. Intercontinental priority at 3500 to 3510 for CW and 3775 to 3800 for voice. CW contests preferred 3510 to 3560, SSB contests preferred 3600 to 3650 and 3700 to 3800." style="width:100%;max-width:640px">
		<defs>${hatch('bp-p80-h')}</defs>
		${bracket(3500, 3510, 24, 'DX first', 'start')}
		${bracket(3510, 3560, 36, 'CW contests')}
		${bracket(3600, 3650, 36, 'SSB contests')}
		${bracket(3700, 3800, 36, 'SSB contests')}
		${bracket(3775, 3800, 18, 'DX first', 'end')}
		${zones
			.map(
				(z) =>
					`<rect x="${X(z.lo)}" y="${Y}" width="${X(z.hi) - X(z.lo)}" height="${H}" fill="${ZONE_STYLE[z.z].fill}"/>${z.z === 'data' ? `<rect x="${X(z.lo)}" y="${Y}" width="${X(z.hi) - X(z.lo)}" height="${H}" fill="url(#bp-p80-h)"/>` : ''}<text x="${(X(z.lo) + X(z.hi)) / 2}" y="${Y + 27}" text-anchor="middle" font-size="${z.z === 'data' ? 11.5 : 13}" font-weight="700" fill="var(--ink)" ${FONT}>${z.text}</text>`
			)
			.join('')}
		<rect x="${X0}" y="${Y}" width="${X1 - X0}" height="${H}" fill="none" stroke="var(--line-strong)"/>
		${bounds.map(tick).join('')}
		<text x="${X1}" y="${Y + H + 44}" text-anchor="end" font-size="10.5" fill="var(--muted)" ${MONO}>kHz</text>
	</svg>`;
}

// ── LSB and USB ──────────────────────────────────────────────────────

/** Two dials: the voice block sits 0.3 to 3 kHz below the dial on LSB and 0.3 to 3 kHz above it on USB. */
export function sidebandsSvg(): string {
	const panel = (x0: number, side: 'LSB' | 'USB') => {
		const PX = 26; // px per kHz, 10 kHz window
		const dial = x0 + 140;
		const X = (k: number) => dial + k * PX;
		const s = side === 'LSB' ? -1 : 1;
		const near = X(s * SSB_NEAR);
		const far = X(s * SSB_FAR);
		const [a, b] = side === 'LSB' ? [far, near] : [near, far];
		// strongest at the low voice tones, close to the dial
		const path =
			side === 'LSB'
				? `M${a} 120 L${a} 84 L${X(-0.9)} 68 Q${X(-0.55)} 64 ${b} 68 L${b} 120 Z`
				: `M${a} 120 L${a} 68 Q${X(0.55)} 64 ${X(0.9)} 68 L${b} 84 L${b} 120 Z`;
		const ticks = [-4, -3, -2, -1, 0, 1, 2, 3, 4]
			.map(
				(k) =>
					`<line x1="${X(k)}" y1="120" x2="${X(k)}" y2="${k % 3 === 0 ? 126 : 123}" stroke="var(--line-strong)"/>${k % 3 === 0 ? `<text x="${X(k)}" y="138" text-anchor="middle" font-size="10.5" font-weight="${k ? 700 : 400}" fill="var(--ink-2)" ${MONO}>${k > 0 ? '+' : k < 0 ? '−' : ''}${Math.abs(k)}</text>` : ''}`
			)
			.join('');
		// dimension line: dial to the far edge of the voice is 3 kHz
		const dim = `<path d="M${dial} 50 H${far}" stroke="var(--ink-2)" stroke-width="1.2" fill="none"/><path d="M${far} 45 V55 M${dial} 45 V55" stroke="var(--ink-2)" stroke-width="1.2"/><text x="${(dial + far) / 2}" y="44" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink)" ${FONT}>${SSB_FAR} kHz</text>`;
		return `<g>
			<text x="${dial}" y="18" text-anchor="middle" font-size="13" font-weight="800" fill="var(--ink)" ${FONT}>${side === 'LSB' ? 'Lower sideband (LSB)' : 'Upper sideband (USB)'}</text>
			<line x1="${X(-5)}" y1="120" x2="${X(5)}" y2="120" stroke="var(--line-strong)"/>
			<path d="${path}" fill="var(--series)" fill-opacity="0.8"/>
			${dim}
			<text x="${(a + b) / 2}" y="106" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff" ${FONT}>voice</text>
			<line x1="${dial}" y1="36" x2="${dial}" y2="120" stroke="var(--series-2)" stroke-width="2" stroke-dasharray="5 3"/>
			<path d="M${dial - 6} 30 L${dial + 6} 30 L${dial} 38 Z" fill="var(--series-2)"/>
			<text x="${dial + (side === 'LSB' ? 8 : -8)}" y="54" text-anchor="${side === 'LSB' ? 'start' : 'end'}" font-size="11" font-weight="700" fill="var(--ink)" ${FONT}>dial</text>
			${ticks}
			<text x="${dial}" y="154" text-anchor="middle" font-size="10.5" fill="var(--muted)" ${FONT}>kHz from the dial frequency</text>
			<text x="${dial}" y="172" text-anchor="middle" font-size="11.5" fill="var(--ink-2)" ${FONT}>${side === 'LSB' ? 'voice 0.3 to 3 kHz below the dial' : 'voice 0.3 to 3 kHz above the dial'}</text>
		</g>`;
	};
	return `<svg viewBox="0 0 640 182" role="img" aria-label="Left: lower sideband, the voice occupies from 0.3 to 3 kilohertz below the dial frequency, 2.7 kilohertz wide, with its far edge 3 kilohertz from the dial. Right: upper sideband, the same block from 0.3 to 3 kilohertz above the dial frequency." style="width:100%;max-width:640px">
		${panel(20, 'LSB')}
		${panel(330, 'USB')}
	</svg>`;
}

// ── a zoomed piece of one band ───────────────────────────────────────

export interface ZoomOpts {
	/** MHz */
	lo: number;
	hi: number;
	/** tick spacing, MHz */
	step: number;
	shade: { lo: number; hi: number; label: string; kind: 'beacon' | 'emergency' };
	centre?: { f: number; label: string };
	aria: string;
	id: string;
}

/** A short stretch of a band (MHz) with one shaded segment: a beacon segment or an emergency zone. */
export function zoomSvg(o: ZoomOpts): string {
	const X0 = 30;
	const X1 = 610;
	const X = (f: number) => X0 + ((f - o.lo) / (o.hi - o.lo)) * (X1 - X0);
	const Y = 56;
	const H = 50;
	const n = Math.round((o.hi - o.lo) / o.step);
	const ticks = Array.from({ length: n + 1 }, (_, i) => o.lo + i * o.step)
		.map(
			(f) =>
				`<line x1="${X(f)}" y1="${Y + H}" x2="${X(f)}" y2="${Y + H + 5}" stroke="var(--line-strong)"/><text x="${X(f)}" y="${Y + H + 18}" text-anchor="middle" font-size="10.5" fill="var(--muted)" ${MONO}>${mhz(f)}</text>`
		)
		.join('');
	const s = o.shade;
	const beacon = s.kind === 'beacon';
	const fill = beacon ? 'var(--bad-soft)' : 'var(--info-soft)';
	const stroke = beacon ? 'var(--bad)' : 'var(--info)';
	const centre = o.centre
		? `<line x1="${X(o.centre.f)}" y1="${Y - 6}" x2="${X(o.centre.f)}" y2="${Y + H}" stroke="var(--info)" stroke-width="2.5"/><text x="${X(o.centre.f)}" y="${Y - 10}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink)" ${FONT}>${esc(o.centre.label)}</text>`
		: '';
	// emergency zone: "← 20 kHz →" either side of the centre line, the description under the axis
	const mid = o.centre ? X(o.centre.f) : (X(s.lo) + X(s.hi)) / 2;
	const halves = beacon
		? ''
		: [(X(s.lo) + mid) / 2, (mid + X(s.hi)) / 2]
				.map((x) => `<text x="${x}" y="${Y + H / 2 + 5}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink)" ${FONT}>← ${khz(Math.round((s.hi - s.lo) * 500))} kHz →</text>`)
				.join('') +
			`<text x="${mid}" y="${Y + H + 52}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--info)" ${FONT}>${esc(s.label)}</text>`;
	const edgeLabels = beacon
		? ''
		: `<text x="${X(s.lo)}" y="${Y + H + 34}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--info)" ${MONO}>${mhz(s.lo)}</text><text x="${X(s.hi)}" y="${Y + H + 34}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--info)" ${MONO}>${mhz(s.hi)}</text>`;
	return `<svg viewBox="0 0 640 ${beacon ? 150 : 172}" role="img" aria-label="${esc(o.aria)}" style="width:100%;max-width:640px">
		<defs>${hatch(o.id, stroke)}</defs>
		<rect x="${X0}" y="${Y}" width="${X1 - X0}" height="${H}" fill="var(--surface)" stroke="var(--line-strong)"/>
		<rect x="${X(s.lo)}" y="${Y}" width="${X(s.hi) - X(s.lo)}" height="${H}" fill="${fill}"/>
		<rect x="${X(s.lo)}" y="${Y}" width="${X(s.hi) - X(s.lo)}" height="${H}" fill="url(#${o.id})"/>
		<line x1="${X(s.lo)}" y1="${Y}" x2="${X(s.lo)}" y2="${Y + H}" stroke="${stroke}" stroke-width="1.5" stroke-dasharray="4 3"/>
		<line x1="${X(s.hi)}" y1="${Y}" x2="${X(s.hi)}" y2="${Y + H}" stroke="${stroke}" stroke-width="1.5" stroke-dasharray="4 3"/>
		${beacon ? `<text x="${(X(s.lo) + X(s.hi)) / 2}" y="${Y - 10}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--bad)" ${FONT}>${esc(s.label)}</text>` : halves}
		${centre}
		${ticks}
		${edgeLabels}
		<text x="${X1}" y="${Y + H + 34}" text-anchor="end" font-size="10.5" fill="var(--muted)" ${MONO}>MHz</text>
	</svg>`;
}

// ── a band-plan extract as a table (question figures) ─────────────────

export interface TableRow {
	seg: string;
	bw: string;
	mode: string;
	usage: string;
}

/**
 * An extract of a band plan as an HTML table: real text, so it stays readable on a phone (an SVG would shrink).
 * Styles are inline because the string is rendered with {@html} outside this module's components.
 */
export function planTableHtml(rows: TableRow[], band = '3,5 MHz'): string {
	const cell = 'padding:0.3rem 0.55rem';
	const th = `style="${cell};text-transform:none;letter-spacing:0;font-size:0.82rem;vertical-align:bottom"`;
	const mono = `style="${cell};font-family:var(--font-mono);white-space:nowrap"`;
	const body = rows
		.map(
			(r) =>
				`<tr><td ${mono}>${esc(r.seg)}</td><td ${mono}>${esc(r.bw)}</td><td style="${cell}">${esc(r.mode)}${r.usage ? `<br><span style="color:var(--ink-2);font-size:0.86em">${esc(r.usage)}</span>` : ''}</td></tr>`
		)
		.join('');
	return `<table style="width:auto;max-width:100%;font-size:0.92rem;margin:0"><caption style="caption-side:top;text-align:left;font-size:0.86rem;color:var(--ink-2);padding:0 0 0.35rem">Band plan extract · Band: <b style="font-family:var(--font-mono);color:var(--ink)">${esc(band)}</b></caption><thead><tr><th ${th}>Segment (kHz)</th><th ${th}>Max bandwidth (Hz)</th><th ${th}>Preferred mode and usage</th></tr></thead><tbody>${body}</tbody></table>`;
}
