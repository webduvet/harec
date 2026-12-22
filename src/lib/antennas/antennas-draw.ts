/**
 * Drawing helpers for the Antennas module: dB polar plots (elevation and azimuth), and static
 * figures of the antennas themselves. Everything returns plain SVG strings or path data, so the same
 * drawing works in a widget, in the lesson ({@html}) and in a quiz figure. Colours are CSS variables.
 */
import { horizontalDipole, groundPlaneRealGround, yagiOverGround, peakOf, fieldDb } from './antennas-model';

const RAD = Math.PI / 180;
export const INK = 'var(--ink, #1b2232)';
const INK2 = 'var(--ink-2, #475166)';
export const MUTED = 'var(--muted, #6f778a)';
export const LINE = 'var(--line-strong, #cbc2ad)';
const GRID = 'var(--line, #e0d9c9)';
export const S1 = 'var(--series, #257de0)';
const S1_SOFT = 'var(--series-soft, #cfe3fa)';
export const S2 = 'var(--series-2, #f47230)';
const S3 = 'var(--series-3, #00b894)';
const HALO = 'var(--surface-2, #f1ede3)';
const SANS = 'font-family="var(--font-sans, sans-serif)"';
const MONO = 'font-family="var(--font-mono, monospace)"';

const f1 = (v: number) => (Math.round(v * 10) / 10).toString();

interface TextOpts {
	anchor?: 'start' | 'middle' | 'end';
	size?: number;
	weight?: number;
	fill?: string;
	mono?: boolean;
	halo?: boolean;
}

/** A text label with a soft halo so it stays readable on top of lines. */
export function label(x: number, y: number, s: string, o: TextOpts = {}): string {
	const halo = o.halo === false ? '' : ` paint-order="stroke" stroke="${HALO}" stroke-width="3" stroke-linejoin="round"`;
	return `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${o.anchor ?? 'start'}" font-size="${o.size ?? 12}" font-weight="${o.weight ?? 600}" fill="${o.fill ?? INK}" ${o.mono ? MONO : SANS}${halo}>${s}</text>`;
}

const line = (x1: number, y1: number, x2: number, y2: number, stroke = INK, w = 2, extra = '') =>
	`<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"${extra}/>`;

const svgOpen = (w: number, h: number, aria: string, maxWidth = w) =>
	`<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${maxWidth}px;display:block" role="img" aria-label="${aria}">`;

/** An arrow head marker definition with a unique id. */
const arrowDef = (id: string, fill = INK) =>
	`<marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${fill}"/></marker>`;

// ── polar plots ────────────────────────────────────────────────────────

export const DB_RINGS = [0, -3, -10, -20];
export const DB_FLOOR = -30;

/** Radius on a polar plot that is linear in dB: 0 dB at R, −30 dB at the centre. */
export const dbR = (db: number, R: number) => (db <= DB_FLOOR ? 0 : R * (1 + db / -DB_FLOOR));

/** Point on an elevation plot: el 0 = horizon on the right, 90 = straight up, 180 = horizon on the left. */
export const elevPoint = (cx: number, cy: number, r: number, el: number): [number, number] => [cx + r * Math.cos(el * RAD), cy - r * Math.sin(el * RAD)];

/** Point on an azimuth plot: bearing 0 = north (up), 90 = east (right). */
export const azPoint = (cx: number, cy: number, r: number, bearing: number): [number, number] => [cx + r * Math.sin(bearing * RAD), cy - r * Math.cos(bearing * RAD)];

const pathOf = (pts: [number, number][], close = true) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f1(x)} ${f1(y)}`).join('') + (close ? 'Z' : '');

/** Closed lobe for an elevation plot; db(el) for el 0…180. */
export function elevationPath(db: (el: number) => number, cx: number, cy: number, R: number, step = 1): string {
	const pts: [number, number][] = [[cx, cy]];
	for (let el = 0; el <= 180 + 1e-9; el += step) pts.push(elevPoint(cx, cy, dbR(db(el), R), el));
	return pathOf(pts);
}

/** Closed lobe for an azimuth plot; db(bearing) for bearings 0…360. */
export function azimuthPath(db: (bearing: number) => number, cx: number, cy: number, R: number, step = 2): string {
	const pts: [number, number][] = [];
	for (let b = 0; b < 360; b += step) pts.push(azPoint(cx, cy, dbR(db(b), R), b));
	return pathOf(pts);
}

/** Half-ring (for elevation grids) of radius r. */
export const halfRing = (cx: number, cy: number, r: number) => `M${f1(cx - r)} ${f1(cy)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(cx + r)} ${f1(cy)}`;

export interface Curve {
	/** dB relative to the plot's 0 dB, as a function of the angle */
	db: (angle: number) => number;
	label: string;
	/** angle at which to place the label */
	labelAt: number;
	/** distance of the label from the curve, px */
	labelOut?: number;
	second?: boolean;
	anchor?: 'start' | 'middle' | 'end';
}

const curveStyle = (c: Curve, i: number) =>
	c.second || i > 0
		? `fill="none" stroke="${S2}" stroke-width="2" stroke-dasharray="7 4"`
		: `fill="${S1_SOFT}" fill-opacity="0.75" stroke="${S1}" stroke-width="2"`;

/** A static elevation (vertical-plane) plot with dB rings, 15° ticks and the ground. */
export function elevationSvg(
	curves: Curve[],
	opts: { aria: string; width?: number; title?: string; antenna?: 'dot' | 'vertical' | 'none'; legend?: boolean }
): string {
	const W = opts.width ?? 400;
	const R = W / 2 - 46;
	const cx = W / 2;
	// room under the title for the 90° label
	const top = opts.title ? 42 : 14;
	const cy = top + R + 6;
	// a legend goes under the ground line, clear of the angle and dB labels
	const H = cy + 34 + (opts.legend ? curves.length * 20 : 0);
	const parts: string[] = [svgOpen(W, H, opts.aria)];
	if (opts.title) parts.push(label(cx, 18, opts.title, { anchor: 'middle', size: 13, weight: 700 }));
	for (let a = 15; a < 180; a += 15) {
		const [x, y] = elevPoint(cx, cy, R, a);
		parts.push(line(cx, cy, x, y, GRID, 1));
	}
	for (const d of DB_RINGS) parts.push(`<path d="${halfRing(cx, cy, dbR(d, R))}" fill="none" stroke="${d === 0 ? LINE : GRID}" stroke-width="${d === 0 ? 1.5 : 1}"/>`);
	curves.forEach((c, i) => parts.push(`<path d="${elevationPath(c.db, cx, cy, R)}" ${curveStyle(c, i)}/>`));
	// ground
	parts.push(line(cx - R - 14, cy, cx + R + 14, cy, INK2, 2));
	for (let x = cx - R - 10; x <= cx + R + 10; x += 12) parts.push(line(x, cy + 2, x - 7, cy + 9, LINE, 1));
	// angle labels on the right half
	for (let a = 0; a <= 90; a += 15) {
		const [x, y] = elevPoint(cx, cy, R + 13, a);
		parts.push(label(x, y + 4, `${a}°`, { anchor: a === 90 ? 'middle' : 'start', size: 10, mono: true, fill: MUTED }));
	}
	// dB ring labels up the 90° line
	for (const d of DB_RINGS) parts.push(label(cx - 4, cy - dbR(d, R) + 11, d === 0 ? '0 dB' : `${d}`, { anchor: 'end', size: 9.5, mono: true, fill: MUTED }));
	if (opts.antenna !== 'none') {
		if (opts.antenna === 'vertical') parts.push(line(cx, cy, cx, cy - 12, INK, 3));
		else parts.push(`<circle cx="${cx}" cy="${cy - 4}" r="3.5" fill="${INK}"/>`);
	}
	if (opts.legend) {
		curves.forEach((c, i) => {
			const y = cy + 36 + i * 20;
			const x = 12;
			parts.push(
				i
					? `<line x1="${x}" y1="${y - 4}" x2="${x + 30}" y2="${y - 4}" stroke="${S2}" stroke-width="2.5" stroke-dasharray="7 4"/>`
					: `<rect x="${x}" y="${y - 10}" width="30" height="12" rx="2" fill="${S1_SOFT}" stroke="${S1}" stroke-width="2"/>`
			);
			parts.push(label(x + 38, y, c.label, { size: 12, weight: 700, fill: i ? S2 : S1 }));
		});
	} else
		curves.forEach((c, i) => {
			if (!c.label) return;
			const [x, y] = elevPoint(cx, cy, dbR(c.db(c.labelAt), R) + (c.labelOut ?? 10), c.labelAt);
			parts.push(label(x, y, c.label, { anchor: c.anchor ?? 'start', size: 12, weight: 700, fill: i ? S2 : S1 }));
		});
	parts.push('</svg>');
	return parts.join('');
}

/** A static azimuth (horizontal-plane) plot with dB rings and compass letters. */
export function azimuthSvg(curves: Curve[], opts: { aria: string; width?: number; title?: string; wire?: number | null }): string {
	const W = opts.width ?? 300;
	const R = W / 2 - 34;
	const cx = W / 2;
	const top = opts.title ? 30 : 10;
	const cy = top + R + 16;
	const H = cy + R + 26;
	const parts: string[] = [svgOpen(W, H, opts.aria)];
	if (opts.title) parts.push(label(cx, 18, opts.title, { anchor: 'middle', size: 13, weight: 700 }));
	for (const d of DB_RINGS) parts.push(`<circle cx="${cx}" cy="${cy}" r="${f1(dbR(d, R))}" fill="none" stroke="${d === 0 ? LINE : GRID}" stroke-width="${d === 0 ? 1.5 : 1}"/>`);
	for (let b = 0; b < 360; b += 45) {
		const [x, y] = azPoint(cx, cy, R, b);
		parts.push(line(cx, cy, x, y, GRID, 1));
	}
	curves.forEach((c, i) => parts.push(`<path d="${azimuthPath(c.db, cx, cy, R)}" ${curveStyle(c, i)}/>`));
	for (const [b, s] of [
		[0, 'N'],
		[90, 'E'],
		[180, 'S'],
		[270, 'W']
	] as [number, string][]) {
		const [x, y] = azPoint(cx, cy, R + 14, b);
		parts.push(label(x, y + 4, s, { anchor: 'middle', size: 12, weight: 800, fill: INK2 }));
	}
	for (const d of DB_RINGS.slice(1)) parts.push(label(cx + 3, cy - dbR(d, R) + 11, `${d}`, { size: 9.5, mono: true, fill: MUTED }));
	parts.push(label(cx + 3, cy - R + 11, '0 dB', { size: 9.5, mono: true, fill: MUTED }));
	if (opts.wire != null) {
		const [x1, y1] = azPoint(cx, cy, 16, opts.wire);
		const [x2, y2] = azPoint(cx, cy, 16, opts.wire + 180);
		parts.push(line(x1, y1, x2, y2, INK, 3));
	} else parts.push(`<circle cx="${cx}" cy="${cy}" r="3.5" fill="${INK}"/>`);
	curves.forEach((c, i) => {
		if (!c.label) return;
		const [x, y] = azPoint(cx, cy, dbR(c.db(c.labelAt), R) + (c.labelOut ?? 10), c.labelAt);
		parts.push(label(x, y, c.label, { anchor: c.anchor ?? 'start', size: 12, weight: 700, fill: i ? S2 : S1 }));
	});
	parts.push('</svg>');
	return parts.join('');
}

// ── ready-made pattern figures ─────────────────────────────────────────

/** dB of a horizontal dipole's broadside elevation pattern at height h (λ), relative to its own peak. */
export function dipoleElevationDb(h: number): (el: number) => number {
	const peak = peakOf((e) => horizontalDipole(e, 90, h), 0, 90, 0.25).value;
	return (el: number) => fieldDb(horizontalDipole(el <= 90 ? el : 180 - el, 90, h), peak, -40);
}

/** Elevation plot of a horizontal half-wave dipole at one height, for quiz figures. */
export function dipoleElevationSvg(h: number): string {
	return elevationSvg([{ db: dipoleElevationDb(h), label: '', labelAt: 30 }], {
		aria: 'Elevation pattern of a horizontal half-wave dipole, seen looking along the wire, with angles from 0° at the horizon to 90° straight up',
		width: 360,
		title: 'Elevation plot (looking along the wire)'
	});
}

/** Quarter-wave vertical over very good ground: elevation and azimuth side by side. */
export function groundPlanePatternSvgs(): [string, string] {
	const peak = peakOf((e) => groundPlaneRealGround(e), 0.25, 90, 0.25).value;
	const db = (el: number) => fieldDb(groundPlaneRealGround(Math.max(0.01, el <= 90 ? el : 180 - el)), peak, -40);
	const elev = elevationSvg([{ db, label: 'strongest ≈ 20° up', labelAt: 22, labelOut: -70, anchor: 'middle' }], {
		aria: 'Elevation pattern of a quarter-wave vertical over good ground: strongest about 20 degrees above the horizon, almost nothing straight up',
		width: 380,
		title: 'From the side (elevation)',
		antenna: 'vertical'
	});
	const az = azimuthSvg([{ db: () => 0, label: '', labelAt: 0 }], {
		aria: 'Azimuth pattern of a quarter-wave vertical: a perfect circle, equally strong in every compass direction',
		width: 260,
		title: 'From above: equal all round',
		wire: null
	});
	return [elev, az];
}

/** Elevation patterns of a 3-element Yagi at λ/2 and λ over perfect ground (front direction only). */
export function yagiHeightSvg(): string {
	const make = (h: number) => {
		const peak = peakOf((e) => yagiOverGround(e, 0, h), 0, 90, 0.25).value;
		return (el: number) => fieldDb(el <= 90 ? yagiOverGround(el, 0, h) : yagiOverGround(180 - el, 180, h), peak, -40);
	};
	return elevationSvg(
		[
			{ db: make(0.5), label: 'λ/2 high: one lobe, ≈ 27°', labelAt: 0 },
			{ db: make(1), label: 'λ high: lobes ≈ 15° and 45°', labelAt: 0, second: true }
		],
		{
			aria: 'Elevation patterns of a three-element Yagi beaming to the right. At half a wavelength high the main lobe is about 27 degrees up. At one wavelength high there is a low lobe near 15 degrees, a deep gap near 30 degrees and a second lobe near 45 degrees.',
			width: 440,
			title: 'A 3-element Yagi from the side, beam to the right',
			legend: true
		}
	);
}

// ── antenna drawings ───────────────────────────────────────────────────

function insulator(x: number, y: number, vertical = false): string {
	return vertical
		? `<rect x="${x - 3.5}" y="${y - 7}" width="7" height="14" rx="3" fill="${HALO}" stroke="${INK2}" stroke-width="1.5"/>`
		: `<rect x="${x - 7}" y="${y - 3.5}" width="14" height="7" rx="3" fill="${HALO}" stroke="${INK2}" stroke-width="1.5"/>`;
}

function dimension(x1: number, x2: number, y: number, text: string, id: string): string {
	return (
		`<line x1="${x1 + 2}" y1="${y}" x2="${x2 - 2}" y2="${y}" stroke="${MUTED}" stroke-width="1.2" marker-start="url(#${id})" marker-end="url(#${id})"/>` +
		label((x1 + x2) / 2, y - 5, text, { anchor: 'middle', size: 12, weight: 700, fill: INK2 })
	);
}

function box(x: number, y: number, w: number, h: number, text: string): string {
	return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${HALO}" stroke="${INK}" stroke-width="1.6"/>` + label(x + w / 2, y + h / 2 + 4, text, { anchor: 'middle', size: 11, weight: 700, halo: false });
}

const coax = (x: number, y1: number, y2: number) =>
	`<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="${S3}" stroke-width="3"/>`;

const earth = (x: number, y: number) =>
	line(x - 11, y, x + 11, y, INK, 2) + line(x - 7, y + 4, x + 7, y + 4, INK, 2) + line(x - 3, y + 8, x + 3, y + 8, INK, 2);

/** Centre-fed half-wave dipole with a 1:1 choke balun and coax. */
export function centreFedSvg(): string {
	const W = 560;
	const y = 52;
	const parts = [svgOpen(W, 190, 'A centre-fed half-wave dipole: two quarter-wave legs held up by ropes at the ends, a 1:1 choke balun at the centre feed point, and 50 ohm coax running down to the radio'), `<defs>${arrowDef('cfd')}</defs>`];
	parts.push(line(14, y, 40, y, MUTED, 1.2, ' stroke-dasharray="3 3"'), line(520, y, 546, y, MUTED, 1.2, ' stroke-dasharray="3 3"'));
	parts.push(line(14, y - 30, 14, 186, LINE, 3), line(546, y - 30, 546, 186, LINE, 3));
	parts.push(insulator(44, y), insulator(516, y));
	parts.push(line(51, y, 272, y, S2, 3), line(288, y, 509, y, S2, 3));
	parts.push(dimension(51, 272, y - 16, 'λ/4', 'cfd'), dimension(288, 509, y - 16, 'λ/4', 'cfd'));
	parts.push(box(246, y + 10, 68, 26, '1:1 balun'), line(272, y, 272, y + 10, INK, 1.5), line(288, y, 288, y + 10, INK, 1.5));
	parts.push(coax(280, y + 36, 178));
	parts.push(label(322, y + 20, '← the balun stops RF flowing', { size: 11, weight: 500, fill: INK2 }));
	parts.push(label(336, y + 34, 'on the outside of the coax', { size: 11, weight: 500, fill: INK2 }));
	parts.push(label(296, y + 64, 'feed point: about 70 Ω', { size: 12 }));
	parts.push(label(296, 170, '50 Ω coax to the radio', { size: 12 }));
	parts.push(label(90, y + 22, 'insulator and rope', { size: 11, weight: 500, fill: INK2 }));
	parts.push('</svg>');
	return parts.join('');
}

/** End-fed half-wave: wire, 49:1 unun, RF earth and coax. */
export function efhwSvg(): string {
	const W = 560;
	const parts = [svgOpen(W, 200, 'An end-fed half-wave antenna: a half-wave wire sloping up from a 49:1 unun near the house to a far support; the unun has an RF earth below it and coax to the radio'), `<defs>${arrowDef('efa')}</defs>`];
	const gy = 186;
	parts.push(line(0, gy, W, gy, LINE, 1.5));
	parts.push(line(92, gy, 92, 120, LINE, 3), line(540, gy, 540, 26, LINE, 3));
	parts.push(box(60, 104, 64, 26, '49:1 unun'));
	parts.push(line(124, 108, 516, 36, S2, 3), insulator(522, 35), line(529, 34, 540, 32, MUTED, 1.2, ' stroke-dasharray="3 3"'));
	parts.push(label(300, 54, 'λ/2 wire, fed at one end', { anchor: 'middle', size: 12 }));
	parts.push(line(78, 130, 78, gy - 12, INK, 1.8), earth(78, gy - 12));
	parts.push(label(100, gy - 6, 'RF earth', { size: 11 }));
	parts.push(`<path d="M60 117 C40 117 30 130 8 130" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M60 117 C40 117 30 130 8 130" fill="none" stroke="${S3}" stroke-width="3"/>`);
	parts.push(label(8, 98, 'coax to the radio', { size: 11 }));
	parts.push(label(134, 140, 'end of a half-wave: a few thousand ohms', { size: 11, weight: 700, fill: INK2 }));
	parts.push(label(134, 156, 'highest RF voltage here and at the far end', { size: 11, weight: 500, fill: INK2 }));
	parts.push('</svg>');
	return parts.join('');
}

/** Folded dipole with 300 Ω ribbon. */
export function foldedSvg(): string {
	const W = 560;
	const parts = [svgOpen(W, 180, 'A folded dipole: two half-wave conductors side by side, joined at both ends, fed in the middle of one of them with 300 ohm ribbon'), `<defs>${arrowDef('fda')}</defs>`];
	const y1 = 50;
	const y2 = 66;
	parts.push(dimension(60, 500, y1 - 18, 'λ/2', 'fda'));
	parts.push(`<path d="M272 ${y2} L60 ${y2} Q52 ${y2} 52 ${(y1 + y2) / 2} Q52 ${y1} 60 ${y1} L500 ${y1} Q508 ${y1} 508 ${(y1 + y2) / 2} Q508 ${y2} 500 ${y2} L288 ${y2}" fill="none" stroke="${S2}" stroke-width="3" stroke-linejoin="round"/>`);
	parts.push(line(272, y2, 272, 168, INK, 2), line(288, y2, 288, 168, INK, 2));
	for (let y = y2 + 10; y < 168; y += 12) parts.push(line(272, y, 288, y, MUTED, 1.2));
	parts.push(label(300, 118, '300 Ω ribbon (or ladder line)', { size: 12 }));
	parts.push(label(300, 98, 'feed point: about 300 Ω', { size: 12, weight: 700 }));
	parts.push(label(64, 92, 'joined at both ends', { size: 11, weight: 500, fill: INK2 }));
	parts.push('</svg>');
	return parts.join('');
}

function trap(x: number, y: number): string {
	// coil on top, capacitor below, joined at both sides: a parallel LC trap in series with the wire
	const w = 40;
	const l = x - w / 2;
	const r = x + w / 2;
	let coil = `M${l} ${y - 12}`;
	for (let i = 0; i < 5; i++) coil += ` a4 5 0 0 1 8 0`;
	return (
		line(l, y, l, y - 12, INK, 1.6) +
		line(r, y, r, y - 12, INK, 1.6) +
		`<path d="${coil}" fill="none" stroke="${INK}" stroke-width="1.6"/>` +
		line(l, y, l, y + 12, INK, 1.6) +
		line(r, y, r, y + 12, INK, 1.6) +
		line(l, y + 12, x - 3, y + 12, INK, 1.6) +
		line(r, y + 12, x + 3, y + 12, INK, 1.6) +
		line(x - 3, y + 5, x - 3, y + 19, INK, 2.2) +
		line(x + 3, y + 5, x + 3, y + 19, INK, 2.2)
	);
}

/** Two-band trap dipole for 7 and 14 MHz. */
export function trapSvg(): string {
	const W = 600;
	const y = 70;
	const parts = [svgOpen(W, 232, 'A trap dipole for two bands: a centre-fed wire with a trap in each leg. The inner part between the traps is a half-wave on 14 megahertz; the whole wire works on 7 megahertz.'), `<defs>${arrowDef('tpa')}</defs>`];
	parts.push(insulator(26, y), insulator(574, y));
	parts.push(line(33, y, 170, y, S2, 3), line(210, y, 294, y, S1, 3), line(306, y, 390, y, S1, 3), line(430, y, 567, y, S2, 3));
	parts.push(trap(190, y), trap(410, y));
	parts.push(coax(300, y + 2, y + 50));
	parts.push(dimension(210, 390, y - 30, 'inner part: a half-wave on 14 MHz', 'tpa'));
	parts.push(dimension(33, 567, y + 74, 'whole wire: a half-wave on 7 MHz (outer pieces a bit shorter than you’d expect)', 'tpa'));
	parts.push(label(190, y + 40, 'trap', { anchor: 'middle', size: 12, weight: 700 }));
	parts.push(label(410, y + 40, 'trap', { anchor: 'middle', size: 12, weight: 700 }));
	parts.push(label(300, y + 128, 'Each trap: a coil and a capacitor in parallel, tuned to 14 MHz.', { anchor: 'middle', size: 12, weight: 500, fill: INK2 }));
	parts.push(label(300, y + 128 + 18, 'On 14 MHz the traps block; on 7 MHz they let the signal through.', { anchor: 'middle', size: 12, weight: 500, fill: INK2 }));
	parts.push('</svg>');
	return parts.join('');
}

/** Quarter-wave ground plane with four drooping radials and coax. */
export function groundPlaneSvg(): string {
	const W = 520;
	const fx = 200;
	const fy = 150;
	const parts = [svgOpen(W, 250, 'A quarter-wave ground plane antenna: a vertical element on an insulator, four radials sloping down from the feed point, and coax running down the mast. The centre conductor goes to the element, the braid to the radials.'), `<defs>${arrowDef('gpa')}</defs>`];
	parts.push(line(fx, fy + 8, fx, 244, LINE, 5));
	parts.push(line(fx, fy - 6, fx, 22, S2, 4));
	parts.push(`<rect x="${fx - 7}" y="${fy - 8}" width="14" height="16" rx="3" fill="${HALO}" stroke="${INK2}" stroke-width="1.5"/>`);
	// radials: two sideways, two foreshortened (towards and away from you)
	parts.push(line(fx - 7, fy + 4, fx - 150, fy + 56, S1, 3), line(fx + 7, fy + 4, fx + 150, fy + 56, S1, 3));
	parts.push(line(fx - 4, fy + 7, fx - 52, fy + 82, S1, 3), line(fx + 4, fy + 6, fx + 60, fy + 40, S1, 3, ' stroke-opacity="0.6"'));
	parts.push(coax(fx + 14, fy + 12, 236));
	parts.push(`<line x1="${fx - 38}" y1="22" x2="${fx - 38}" y2="${fy - 8}" stroke="${MUTED}" stroke-width="1.2" marker-start="url(#gpa)" marker-end="url(#gpa)"/>`);
	parts.push(label(fx - 44, 90, 'λ/4', { anchor: 'end', size: 13, weight: 700, fill: INK2 }));
	parts.push(label(fx + 14, 40, 'vertical element: coax centre conductor', { size: 12 }));
	parts.push(label(fx + 156, fy + 60, 'radials: coax braid', { size: 12 }));
	parts.push(label(fx + 156, fy + 76, '(about λ/4 each)', { size: 11, weight: 500, fill: INK2 }));
	parts.push(label(fx + 16, fy - 10, 'insulator: radials don’t touch the element', { size: 11, weight: 500, fill: INK2 }));
	parts.push(label(fx + 26, 226, 'coax to the radio', { size: 12 }));
	parts.push('</svg>');
	return parts.join('');
}

export interface YagiDrawOpts {
	/** elements including reflector and driven element (3–6) */
	elements?: number;
	/** where the front (directors) points: 0 = right, 90 = down, 180 = left, 270 = up (screen) */
	rotation?: number;
	labels?: boolean;
	width?: number;
	aria?: string;
}

/** Element positions (along the boom, px) and half-lengths for a Yagi drawing. Front = +x. */
export function yagiElements(n: number, scale = 1): { x: number; half: number; role: 'reflector' | 'driven' | 'director' }[] {
	const out: { x: number; half: number; role: 'reflector' | 'driven' | 'director' }[] = [
		{ x: -46 * scale, half: 78 * scale, role: 'reflector' },
		{ x: 0, half: 72 * scale, role: 'driven' }
	];
	for (let i = 0; i < n - 2; i++) out.push({ x: (36 + i * 40) * scale, half: (66 - i * 4.5) * scale, role: 'director' });
	return out;
}

/** A Yagi seen from above. With labels: names on each element and a "beam" arrow. */
export function yagiSvg(o: YagiDrawOpts = {}): string {
	const n = o.elements ?? 3;
	const rot = o.rotation ?? 0;
	const els = yagiElements(n);
	const first = els[0].x;
	const last = els[els.length - 1].x;
	const mid = (first + last) / 2;
	const labels = o.labels ?? true;
	const W = o.width ?? (labels ? 520 : 300);
	const H = labels ? 230 : 260;
	const cx = W / 2 - (labels ? 30 : 0);
	const cy = H / 2 + (labels ? 4 : 0);
	const aria =
		o.aria ??
		(labels
			? 'A three-element Yagi seen from above: the longest element, the reflector, at the back; the driven element, fed with coax, in the middle; the shortest, the director, at the front. The beam points towards the director.'
			: 'A Yagi antenna seen from above, without labels');
	const parts = [svgOpen(W, H, aria), `<defs>${arrowDef('yga', S1)}</defs>`, `<g transform="translate(${cx} ${cy}) rotate(${rot}) translate(${-mid} 0)">`];
	parts.push(line(first - 14, 0, last + 14, 0, LINE, 5));
	for (const e of els) {
		if (e.role === 'driven') {
			parts.push(line(e.x, -e.half, e.x, -4, S2, 3.5), line(e.x, 4, e.x, e.half, S2, 3.5));
			parts.push(`<circle cx="${e.x}" cy="0" r="3" fill="${INK}"/>`);
		} else parts.push(line(e.x, -e.half, e.x, e.half, INK, 3.5));
	}
	parts.push('</g>');
	if (labels && rot === 0) {
		const X = (x: number) => cx + x - mid;
		parts.push(label(X(els[0].x), cy + els[0].half + 18, 'reflector', { anchor: 'middle', size: 12, weight: 700 }));
		parts.push(label(X(els[0].x), cy + els[0].half + 32, 'longest, at the back', { anchor: 'middle', size: 10.5, weight: 500, fill: INK2 }));
		parts.push(label(X(0), cy - els[1].half - 22, 'driven element', { anchor: 'middle', size: 12, weight: 700 }));
		parts.push(label(X(0), cy - els[1].half - 8, 'fed with coax', { anchor: 'middle', size: 10.5, weight: 500, fill: INK2 }));
		const d = els[2];
		const dLast = els[els.length - 1];
		if (els.length > 3) {
			// a bracket under all the directors
			const by = cy + d.half + 8;
			parts.push(`<path d="M${f1(X(d.x))} ${f1(by - 4)}V${f1(by)}H${f1(X(dLast.x))}V${f1(by - 4)}" fill="none" stroke="${INK2}" stroke-width="1.5"/>`);
			const mx = (X(d.x) + X(dLast.x)) / 2;
			parts.push(label(mx, by + 16, 'directors', { anchor: 'middle', size: 12, weight: 700 }));
			parts.push(label(mx, by + 30, 'shorter, at the front', { anchor: 'middle', size: 10.5, weight: 500, fill: INK2 }));
		} else {
			parts.push(label(X(d.x) + 4, cy + d.half + 18, 'director', { anchor: 'middle', size: 12, weight: 700 }));
			parts.push(label(X(d.x) + 4, cy + d.half + 32, 'shorter, at the front', { anchor: 'middle', size: 10.5, weight: 500, fill: INK2 }));
		}
		parts.push(label(X(first) - 20, cy - 8, 'boom', { anchor: 'end', size: 11, weight: 500, fill: INK2 }));
		const ax = X(last) + 26;
		parts.push(`<line x1="${ax}" y1="${cy}" x2="${ax + 70}" y2="${cy}" stroke="${S1}" stroke-width="3" marker-end="url(#yga)"/>`);
		parts.push(label(ax + 4, cy - 10, 'beam', { size: 13, weight: 800, fill: S1 }));
	}
	parts.push('</svg>');
	return parts.join('');
}

/** Parabolic dish: parallel rays reflected to the feed at the focal point. */
export function dishSvg(): string {
	const W = 540;
	const vx = 150;
	const vy = 120;
	const fpx = 64; // focal length in px
	const X = (y: number) => vx + ((y - vy) * (y - vy)) / (4 * fpx);
	const parts = [svgOpen(W, 240, 'A parabolic dish seen from the side. Parallel waves arriving from a distant station bounce off the curved dish and all meet at the focal point, where a small feed antenna sits.'), `<defs>${arrowDef('dsa', S1)}</defs>`];
	let d = '';
	for (let y = 22; y <= 218; y += 4) d += `${y === 22 ? 'M' : 'L'}${f1(X(y))} ${y}`;
	parts.push(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`);
	const fx = vx + fpx;
	parts.push(line(X(22), 22, fx, vy, LINE, 1.5), line(X(218), 218, fx, vy, LINE, 1.5));
	for (const y of [42, 78, 162, 198]) {
		parts.push(`<line x1="${W - 20}" y1="${y}" x2="${f1(X(y) + 6)}" y2="${y}" stroke="${S1}" stroke-width="1.8" marker-end="url(#dsa)"/>`);
		parts.push(line(X(y), y, fx, vy, S1, 1.5, ' stroke-dasharray="5 4"'));
	}
	parts.push(`<rect x="${fx - 3}" y="${vy - 8}" width="16" height="16" rx="3" fill="${S2}" stroke="${INK}" stroke-width="1.5"/>`);
	parts.push(label(fx + 4, vy + 30, 'feed antenna at the focal point', { size: 12 }));
	parts.push(label(W - 20, 26, 'parallel waves from a distant station', { anchor: 'end', size: 12 }));
	parts.push(label(X(206) + 10, 226, 'dish (curved reflector)', { size: 12 }));
	parts.push('</svg>');
	return parts.join('');
}

/** Horn antenna: a waveguide flared open. */
export function hornSvg(): string {
	const W = 520;
	const parts = [svgOpen(W, 190, 'A horn antenna seen from the side: a narrow waveguide that flares open into a wide mouth, sending a narrow beam forward'), `<defs>${arrowDef('hna', S1)}</defs>`];
	parts.push(`<path d="M30 82 L170 82 L340 22 L340 158 L170 98 L30 98 Z" fill="${HALO}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`);
	parts.push(line(170, 82, 170, 98, INK, 1.2));
	parts.push(`<line x1="360" y1="90" x2="490" y2="90" stroke="${S1}" stroke-width="3" marker-end="url(#hna)"/>`);
	parts.push(label(400, 80, 'beam', { size: 13, weight: 800, fill: S1 }));
	parts.push(label(100, 120, 'waveguide', { anchor: 'middle', size: 12 }));
	parts.push(label(255, 178, 'flared mouth: a big capture area', { anchor: 'middle', size: 12 }));
	parts.push('</svg>');
	return parts.join('');
}

/** Capture area: both antennas seen from where the wave comes from. A Yagi's patch is bigger than its metal; a dish's is about its mouth. */
export function captureSvg(): string {
	const W = 560;
	const parts = [
		svgOpen(
			W,
			220,
			'Capture area, with both antennas seen from the direction the wave arrives from. Left: a Yagi looking straight down its boom, so its elements appear as a short stack of horizontal lines on a mast, inside a dashed ellipse that is much bigger than the metal. Right: a dish seen face on, whose capture area is almost exactly its mouth.'
		)
	];
	const cx = 140;
	const cy = 96;
	// the patch of the passing wave the Yagi collects from: about twice the element length across
	parts.push(`<ellipse cx="${cx}" cy="${cy}" rx="108" ry="74" fill="${S1_SOFT}" fill-opacity="0.6" stroke="${S1}" stroke-width="2" stroke-dasharray="7 4"/>`);
	// mast, then the elements one behind another (seen slightly from above, so the far ones sit a little higher)
	parts.push(line(cx, cy + 4, cx, 194, LINE, 5));
	parts.push(line(cx, cy - 10, cx, cy + 8, INK2, 4));
	parts.push(line(cx - 56, cy - 9, cx + 56, cy - 9, INK, 3)); // reflector, at the back
	parts.push(line(cx - 52, cy, cx - 4, cy, S2, 3.5), line(cx + 4, cy, cx + 52, cy, S2, 3.5)); // driven element
	parts.push(line(cx - 47, cy + 9, cx + 47, cy + 9, INK, 3)); // director, nearest you
	parts.push(label(cx, cy + 32, 'the elements, one behind another', { anchor: 'middle', size: 10.5, weight: 500, fill: INK2 }));
	parts.push(label(cx, 214, 'Yagi: capture area bigger than the metal', { anchor: 'middle', size: 12 }));
	const dx = 420;
	parts.push(`<circle cx="${dx}" cy="${cy}" r="70" fill="${S1_SOFT}" fill-opacity="0.6" stroke="${S1}" stroke-width="2" stroke-dasharray="7 4"/>`);
	parts.push(`<circle cx="${dx}" cy="${cy}" r="66" fill="none" stroke="${INK}" stroke-width="3"/>`);
	parts.push(line(dx, cy + 70, dx, 194, LINE, 5));
	parts.push(`<circle cx="${dx}" cy="${cy}" r="6" fill="${S2}" stroke="${INK}" stroke-width="1.5"/>`);
	parts.push(label(dx, 214, 'dish: capture area ≈ its mouth', { anchor: 'middle', size: 12 }));
	parts.push('</svg>');
	return parts.join('');
}

/** Polarisation: the wave's electric field lines up with the wire. A vertical wire on top, a horizontal one below. */
export function polarisationSvg(): string {
	const W = 560;
	const H = 250;
	const parts = [
		svgOpen(
			W,
			H,
			'Polarisation. Top: a vertical wire sends a wave whose electric field arrows swing up and down, in an upright plane, as it travels away: vertically polarised. Bottom: a horizontal wire sends a wave whose electric field arrows swing from side to side in a flat plane, like a sheet lying on the ground: horizontally polarised.'
		),
		`<defs><marker id="pla" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="${S1}"/></marker>${arrowDef('plt', MUTED)}</defs>`
	];
	const A = 32;
	// a horizontal wire runs into the page: drawn in perspective, up and to the right
	const rows: { cy: number; title: string; dir: [number, number] }[] = [
		{ cy: 82, title: 'Vertical wire → vertically polarised wave', dir: [0, -1] },
		{ cy: 204, title: 'Horizontal wire → horizontally polarised wave', dir: [0.7, -0.42] }
	];
	const wx = 58;
	const x0 = 112;
	const x1 = 440;
	for (const r of rows) {
		const [ux, uy] = r.dir;
		parts.push(label(16, r.cy - 52, r.title, { size: 12.5, weight: 700 }));
		// the plane the electric field swings in: upright for the vertical wire, lying flat for the horizontal one
		const e = A + 8;
		const pts = [
			[x0 - 20 - ux * e, r.cy - uy * e],
			[x1 + 6 - ux * e, r.cy - uy * e],
			[x1 + 6 + ux * e, r.cy + uy * e],
			[x0 - 20 + ux * e, r.cy + uy * e]
		];
		parts.push(`<path d="${pathOf(pts as [number, number][])}" fill="${S1_SOFT}" fill-opacity="0.45" stroke="${S1}" stroke-opacity="0.35" stroke-width="1"/>`);
		// the wire, fed in the middle
		const half = 36;
		parts.push(line(wx - ux * half, r.cy - uy * half, wx - ux * 4, r.cy - uy * 4, S2, 4), line(wx + ux * 4, r.cy + uy * 4, wx + ux * half, r.cy + uy * half, S2, 4));
		parts.push(`<circle cx="${wx}" cy="${r.cy}" r="3" fill="${INK}"/>`);
		// direction of travel
		parts.push(`<line x1="${x0 - 12}" y1="${r.cy}" x2="${W - 26}" y2="${r.cy}" stroke="${MUTED}" stroke-width="1.3" stroke-dasharray="4 4" marker-end="url(#plt)"/>`);
		parts.push(label(W - 26, r.cy + 18, 'travels away', { anchor: 'end', size: 11, weight: 500, fill: MUTED }));
		// electric field arrows along the wave, parallel to the wire, their size swinging like a sine wave
		const wave = (x: number) => A * Math.sin((2 * Math.PI * (x - x0)) / 164);
		let env = '';
		for (let x = x0; x <= x1 + 1e-9; x += 4) env += `${env ? 'L' : 'M'}${f1(x + ux * wave(x))} ${f1(r.cy + uy * wave(x))}`;
		parts.push(`<path d="${env}" fill="none" stroke="${S1}" stroke-width="1.2" stroke-opacity="0.5"/>`);
		for (let x = x0 + 10.25; x <= x1; x += 20.5) {
			const a = wave(x);
			if (Math.abs(a) < 8) continue;
			parts.push(`<line x1="${f1(x)}" y1="${r.cy}" x2="${f1(x + ux * a)}" y2="${f1(r.cy + uy * a)}" stroke="${S1}" stroke-width="2" marker-end="url(#pla)"/>`);
		}
		parts.push(label(x1 + 12, r.cy - 12, 'electric field', { size: 11, weight: 700, fill: S1 }));
	}
	parts.push('</svg>');
	return parts.join('');
}
