/**
 * Static figures for the measurements module (lesson and question bank). Plain SVG strings using the site's CSS tokens.
 */
import { resistorShape } from './network';
import { scopeSvg, type ScopeSignal } from '../waves/scope';

const INK = 'var(--ink, #1b2232)';
const INK2 = 'var(--ink-2, #475166)';
const MUTED = 'var(--muted, #6f778a)';
const SURF = 'var(--surface, #fff)';
const SURF2 = 'var(--surface-2, #f1ede3)';
const LINE = 'var(--line-strong, #cbc2ad)';
const ACC = 'var(--accent, #d9730d)';
const ACC_SOFT = 'var(--accent-soft, #fcead2)';
const RED = 'var(--bad, #c03a28)';
const BLUE = 'var(--series, #257de0)';

const wire = (x1: number, y1: number, x2: number, y2: number, extra = '') =>
	`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="2" stroke-linecap="round" ${extra}/>`;
const text = (x: number, y: number, s: string, extra = '') => `<text x="${x}" y="${y}" ${extra}>${s}</text>`;
const svg = (w: number, h: number, label: string, body: string, maxWidth = w) =>
	`<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${maxWidth}px;display:block;margin:0 auto" role="img" aria-label="${label}" font-family="var(--font-sans, sans-serif)">${body}</svg>`;

/** A vertical resistor: leads from (x, y1) to (x, y2). */
export function vResistor(x: number, y1: number, y2: number): string {
	const mid = (y1 + y2) / 2;
	return `<g transform="rotate(90 ${x} ${mid})">${resistorShape(x - (y2 - y1) / 2, mid, y2 - y1, 'iec')}</g>`;
}

/** A cell (battery) symbol, vertical, + plate on top, centred at (x, y). */
export function vCell(x: number, y: number): string {
	return (
		wire(x, y - 22, x, y - 5) +
		wire(x, y + 5, x, y + 22) +
		`<line x1="${x - 16}" y1="${y - 5}" x2="${x + 16}" y2="${y - 5}" stroke="${INK}" stroke-width="2.5"/>` +
		`<line x1="${x - 8}" y1="${y + 5}" x2="${x + 8}" y2="${y + 5}" stroke="${INK}" stroke-width="5"/>` +
		text(x + 14, y - 10, '+', `font-size="14" font-weight="700" fill="${INK}"`)
	);
}

/** A meter symbol: a circle with its letter. */
export function meterSymbol(x: number, y: number, letter: string, r = 15): string {
	return (
		`<circle cx="${x}" cy="${y}" r="${r}" fill="${SURF}" stroke="${INK}" stroke-width="2"/>` +
		text(x, y + 5.5, letter, `text-anchor="middle" font-size="${r + 1}" font-weight="800" fill="${INK}"`)
	);
}

export type MeterPlace = 'volt' | 'amp' | 'ohm' | 'amp-across' | 'amp-battery' | 'volt-series';

/**
 * A battery and a resistor R in a loop, with a meter placed one way or another.
 * 'volt' and 'amp' are the right ways to measure voltage across R and current through R; 'ohm' measures R with the battery
 * disconnected; the others are classic mistakes.
 */
export function meterCircuitSvg(place: MeterPlace, opts: { caption?: string; maxWidth?: number } = {}): string {
	const o: string[] = [];
	const bx = 70; // battery
	const rx = 200; // resistor
	const top = 30;
	const bot = 130;
	const mid = 80;
	const powerOff = place === 'ohm';
	// battery and left side
	o.push(vCell(bx, mid));
	o.push(wire(bx, top, bx, mid - 22), wire(bx, mid + 22, bx, bot));
	// top wire, maybe broken for an in-line meter, or by a gap for "battery disconnected"
	if (place === 'amp' || place === 'volt-series') {
		o.push(wire(bx, top, 120, top), wire(150, top, rx, top), meterSymbol(135, top, place === 'amp' ? 'A' : 'V'));
	} else if (powerOff) {
		o.push(wire(bx, top, 112, top), wire(138, top, rx, top));
		o.push(`<circle cx="112" cy="${top}" r="3" fill="${INK}"/><circle cx="138" cy="${top}" r="3" fill="${INK}"/>`);
		o.push(text(125, top - 9, 'disconnected', `text-anchor="middle" font-size="11" font-weight="600" fill="${RED}"`));
	} else {
		o.push(wire(bx, top, rx, top));
	}
	o.push(wire(bx, bot, rx, bot));
	// the resistor on the right
	o.push(wire(rx, top, rx, mid - 28), vResistor(rx, mid - 28, mid + 28), wire(rx, mid + 28, rx, bot));
	o.push(text(rx - 16, mid + 5, 'R', `text-anchor="end" font-size="15" font-weight="700" fill="${INK}"`));
	// a meter across R
	if (place === 'volt' || place === 'ohm' || place === 'amp-across') {
		const mx = 250;
		o.push(wire(rx, top + 12, mx, top + 12), wire(mx, top + 12, mx, mid - 15), wire(mx, mid + 15, mx, bot - 12), wire(mx, bot - 12, rx, bot - 12));
		o.push(`<circle cx="${rx}" cy="${top + 12}" r="3.5" fill="${INK}"/><circle cx="${rx}" cy="${bot - 12}" r="3.5" fill="${INK}"/>`);
		o.push(meterSymbol(mx, mid, place === 'volt' ? 'V' : place === 'ohm' ? 'Ω' : 'A'));
	}
	// a meter across the battery
	if (place === 'amp-battery') {
		const mx = 22;
		o.push(wire(bx, top + 10, mx, top + 10), wire(mx, top + 10, mx, mid - 15), wire(mx, mid + 15, mx, bot - 10), wire(mx, bot - 10, bx, bot - 10));
		o.push(`<circle cx="${bx}" cy="${top + 10}" r="3.5" fill="${INK}"/><circle cx="${bx}" cy="${bot - 10}" r="3.5" fill="${INK}"/>`);
		o.push(meterSymbol(mx, mid, 'A'));
	}
	const h = opts.caption ? 172 : 150;
	if (opts.caption) o.push(text(140, 165, opts.caption, `text-anchor="middle" font-size="13" font-weight="700" fill="${INK2}"`));
	const what: Record<MeterPlace, string> = {
		volt: 'a voltmeter connected across the resistor, in parallel',
		amp: 'an ammeter connected in series, in the line between the battery and the resistor',
		ohm: 'an ohmmeter connected across the resistor, with the battery disconnected',
		'amp-across': 'an ammeter connected across the resistor, in parallel',
		'amp-battery': 'an ammeter connected straight across the battery',
		'volt-series': 'a voltmeter connected in series, in the line'
	};
	return svg(280, h, `Circuit: a battery and a resistor R, with ${what[place]}.`, o.join(''), opts.maxWidth ?? 280);
}

/** A digital multimeter, labelled. `narrow` (phones): numbered markers on the meter and a legend underneath. */
export function multimeterSvg(opts: { narrow?: boolean } = {}): string {
	const o: string[] = [];
	const narrow = !!opts.narrow;
	// body
	o.push(`<rect x="30" y="10" width="190" height="310" rx="22" fill="${ACC}" />`);
	o.push(`<rect x="40" y="20" width="170" height="290" rx="16" fill="${SURF2}" stroke="${LINE}"/>`);
	// display
	o.push(`<rect x="55" y="34" width="140" height="58" rx="6" fill="#c9d6b8" stroke="${INK}" stroke-width="1.5"/>`);
	o.push(text(170, 76, '13.80', `text-anchor="end" font-size="30" font-weight="700" fill="#1b2232" font-family="var(--font-mono, monospace)"`));
	o.push(text(186, 76, 'V', `text-anchor="end" font-size="13" font-weight="700" fill="#1b2232"`));
	o.push(text(62, 50, 'DC', `font-size="10" font-weight="700" fill="#1b2232"`));
	// dial
	const cx = 125;
	const cy = 180;
	o.push(`<circle cx="${cx}" cy="${cy}" r="34" fill="${INK2}"/><circle cx="${cx}" cy="${cy}" r="26" fill="${SURF}" stroke="${INK}" stroke-width="1.5"/>`);
	const pos: [number, string][] = [
		[-90, 'OFF'],
		[-45, 'V⎓'],
		[0, 'V~'],
		[45, 'Ω'],
		[90, 'Hz'],
		[135, 'mA'],
		[180, 'A'],
		[225, 'CAP']
	];
	for (const [deg, lab] of pos) {
		const a = (deg * Math.PI) / 180;
		const lx = cx + 52 * Math.cos(a);
		const ly = cy + 52 * Math.sin(a) + 5;
		o.push(text(+lx.toFixed(1), +ly.toFixed(1), lab, `text-anchor="middle" font-size="13" font-weight="700" fill="${INK}"`));
	}
	// pointer to V⎓
	const pa = (-45 * Math.PI) / 180;
	o.push(`<line x1="${cx}" y1="${cy}" x2="${(cx + 24 * Math.cos(pa)).toFixed(1)}" y2="${(cy + 24 * Math.sin(pa)).toFixed(1)}" stroke="${RED}" stroke-width="5" stroke-linecap="round"/>`);
	// sockets
	const sock = (x: number, fill: string, lab: string) =>
		`<circle cx="${x}" cy="282" r="11" fill="${fill}" stroke="${INK}" stroke-width="1.5"/><circle cx="${x}" cy="282" r="4" fill="#111"/>` +
		text(x, 262, lab, `text-anchor="middle" font-size="11" font-weight="800" fill="${INK}"`);
	o.push(sock(64, RED, 'A'), sock(105, RED, 'mA'), sock(146, '#222', 'COM'), sock(187, RED, 'VΩ'));
	const label =
		'A digital multimeter reading 13.80 volts DC. Its dial is set to V with a straight line, DC volts. Sockets at the bottom: A and mA for current, COM for the black lead, V-ohm for the red lead.';
	if (narrow) {
		const marker = (x: number, y: number, n: number) =>
			`<circle cx="${x}" cy="${y}" r="10" fill="${INK}"/>` + text(x, y + 4.5, String(n), `text-anchor="middle" font-size="12" font-weight="800" fill="${SURF}"`);
		o.push(marker(228, 63, 1), marker(228, 160, 2), marker(228, 282, 3));
		const legend: [number, string, string][] = [
			[1, 'Display:', 'the reading and its unit'],
			[2, 'Dial:', 'choose what to measure'],
			[3, 'Sockets:', 'black lead in COM, always;'],
			[0, '', 'red in VΩ; mA or A for current']
		];
		legend.forEach(([n, title, note], i) => {
			const y = 352 + i * 21;
			if (n) o.push(marker(14, y - 4.5, n));
			o.push(text(32, y, `${title ? `<tspan font-weight="800" fill="${INK}">${title}</tspan> ` : ''}${note}`, `font-size="13.5" fill="${INK2}"`));
		});
		return svg(260, 420, label, o.join(''), 300);
	}
	// call-outs
	const call = (x1: number, y1: number, y2: number, title: string, note: string) =>
		`<line x1="${x1}" y1="${y1}" x2="250" y2="${y2}" stroke="${MUTED}" stroke-width="1.2"/>` +
		text(256, y2 - 2, title, `font-size="14" font-weight="800" fill="${INK}"`) +
		text(256, y2 + 15, note, `font-size="12" fill="${INK2}"`);
	o.push(call(195, 63, 63, 'Display', 'the number, its unit, DC or AC'));
	o.push(call(178, 160, 160, 'Dial', 'choose what to measure'));
	o.push(call(198, 270, 250, 'Sockets', 'black lead: COM, always'));
	o.push(text(256, 280, 'red: VΩ, or mA or A for current', `font-size="12" fill="${INK2}"`));
	return svg(470, 330, label, o.join(''), 470);
}

/** An HF station with the SWR meter and a switched dummy load. `narrow` (phones): two columns instead of a wide snake. */
export function stationChainSvg(highlight: 'swr' | 'dummy' = 'swr', opts: { narrow?: boolean } = {}): string {
	const o: string[] = [];
	const bw = opts.narrow ? 124 : 112;
	const bh = 46;
	const box = (x: number, y: number, lab: string[], hl = false) =>
		`<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="8" fill="${hl ? ACC_SOFT : SURF}" stroke="${hl ? ACC : LINE}" stroke-width="${hl ? 2.5 : 1.5}"/>` +
		lab
			.map((l, i) => text(x + bw / 2, y + bh / 2 + 5 + (i - (lab.length - 1) / 2) * 16, l, `text-anchor="middle" font-size="14" font-weight="700" fill="${INK}"`))
			.join('');
	const arrow = (x1: number, y1: number, x2: number, y2: number) => {
		const dx = x2 - x1;
		const dy = y2 - y1;
		const len = Math.hypot(dx, dy);
		const ux = dx / len;
		const uy = dy / len;
		const hx = x2 - ux * 9;
		const hy = y2 - uy * 9;
		return (
			`<line x1="${x1}" y1="${y1}" x2="${hx}" y2="${hy}" stroke="${INK2}" stroke-width="2.5"/>` +
			`<polygon points="${x2},${y2} ${hx - uy * 5},${hy + ux * 5} ${hx + uy * 5},${hy - ux * 5}" fill="${INK2}"/>`
		);
	};
	const label =
		'An HF station: transceiver, linear amplifier, SWR meter, low-pass filter, then a switch. One switch position goes through the ATU and coax to the antenna; the other goes to a dummy load.';
	if (opts.narrow) {
		const a = 6;
		const b = 170;
		const ys = [70, 140, 210, 280];
		o.push(box(a, ys[0], ['Transceiver']));
		o.push(box(a, ys[1], ['Linear', 'amplifier']));
		o.push(box(a, ys[2], ['SWR meter'], highlight === 'swr'));
		o.push(box(a, ys[3], ['Low-pass', 'filter']));
		for (let i = 0; i < 3; i++) o.push(arrow(a + bw / 2, ys[i] + bh, a + bw / 2, ys[i + 1]));
		o.push(arrow(a + bw, ys[3] + bh / 2, b, ys[3] + bh / 2));
		o.push(box(b, ys[3], ['Switch']));
		o.push(arrow(b + bw / 2, ys[3], b + bw / 2, ys[2] + bh));
		o.push(box(b, ys[2], ['ATU']));
		o.push(arrow(b + bw / 2, ys[2], b + bw / 2, ys[1] + bh));
		o.push(box(b, ys[1], ['Coax to the', 'antenna']));
		const ax = b + bw / 2;
		o.push(`<line x1="${ax}" y1="${ys[1]}" x2="${ax}" y2="${ys[1] - 34}" stroke="${INK}" stroke-width="2.5"/>`);
		o.push(`<polyline points="${ax - 18},${ys[1] - 52} ${ax},${ys[1] - 34} ${ax + 18},${ys[1] - 52}" fill="none" stroke="${INK}" stroke-width="2.5"/>`);
		o.push(text(ax - 26, ys[1] - 40, 'Antenna', `text-anchor="end" font-size="14" font-weight="700" fill="${INK}"`));
		o.push(arrow(b + bw / 2, ys[3] + bh, b + bw / 2, 364));
		o.push(box(b, 364, ['Dummy load'], highlight === 'dummy'));
		o.push(text(b - 10, 384, 'other switch', `text-anchor="end" font-size="12" fill="${MUTED}"`));
		o.push(text(b - 10, 400, 'position: testing', `text-anchor="end" font-size="12" fill="${MUTED}"`));
		return svg(300, 416, label, o.join(''), 320);
	}
	const xs = [8, 140, 272, 404];
	const y1 = 16;
	const y2 = 120;
	const y3 = 224;
	o.push(box(xs[0], y1, ['Transceiver']));
	o.push(box(xs[1], y1, ['Linear', 'amplifier']));
	o.push(box(xs[2], y1, ['SWR meter'], highlight === 'swr'));
	o.push(box(xs[3], y1, ['Low-pass', 'filter']));
	for (let i = 0; i < 3; i++) o.push(arrow(xs[i] + bw, y1 + bh / 2, xs[i + 1], y1 + bh / 2));
	o.push(arrow(xs[3] + bw / 2, y1 + bh, xs[3] + bw / 2, y2));
	o.push(box(xs[3], y2, ['Switch']));
	o.push(arrow(xs[3], y2 + bh / 2, xs[2] + bw, y2 + bh / 2));
	o.push(box(xs[2], y2, ['ATU']));
	o.push(arrow(xs[2], y2 + bh / 2, xs[1] + bw, y2 + bh / 2));
	o.push(box(xs[1], y2, ['Coax to the', 'antenna']));
	// antenna symbol
	const ax = xs[0] + 64;
	o.push(arrow(xs[1], y2 + bh / 2, ax + 10, y2 + bh / 2));
	o.push(`<line x1="${ax}" y1="${y2 + bh / 2}" x2="${ax}" y2="${y2 - 6}" stroke="${INK}" stroke-width="2.5"/>`);
	o.push(`<polyline points="${ax - 18},${y2 - 24} ${ax},${y2 - 6} ${ax + 18},${y2 - 24}" fill="none" stroke="${INK}" stroke-width="2.5"/>`);
	o.push(`<line x1="${ax}" y1="${y2 + bh / 2}" x2="${ax + 10}" y2="${y2 + bh / 2}" stroke="${INK2}" stroke-width="2.5"/>`);
	o.push(text(ax, y2 + bh + 4, 'Antenna', `text-anchor="middle" font-size="14" font-weight="700" fill="${INK}"`));
	o.push(arrow(xs[3] + bw / 2, y2 + bh, xs[3] + bw / 2, y3));
	o.push(box(xs[3], y3, ['Dummy load'], highlight === 'dummy'));
	o.push(text(xs[3] - 10, y3 + 20, 'other switch', `text-anchor="end" font-size="12" fill="${MUTED}"`));
	o.push(text(xs[3] - 10, y3 + 36, 'position: testing', `text-anchor="end" font-size="12" fill="${MUTED}"`));
	return svg(524, 282, label, o.join(''), 560);
}

/** Four small spectrum-analyser screens: what the frequency domain reveals. */
export function spectrumSketchSvg(opts: { narrow?: boolean } = {}): string {
	const o: string[] = [];
	// panel corners: 2 × 2 grid, or one column on phones
	const at = (i: number) => (opts.narrow ? { x: 4, y: 4 + i * 126 } : { x: 4 + (i % 2) * 262, y: 4 + Math.floor(i / 2) * 126 });
	const pw = 250;
	const ph = 118;
	const panel = (px: number, py: number, title: string, peaks: { f: number; h: number; w?: number; color?: string }[], skirt = false, xlab = 'frequency →') => {
		const g: string[] = [];
		const X = (f: number) => px + 12 + f * (pw - 24);
		const base = py + ph - 26;
		const Y = (h: number) => base - h * (ph - 50);
		g.push(`<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="8" fill="${SURF2}"/>`);
		g.push(text(px + 10, py + 17, title, `font-size="13" font-weight="800" fill="${INK}"`));
		g.push(`<line x1="${px + 10}" y1="${base}" x2="${px + pw - 10}" y2="${base}" stroke="${LINE}" stroke-width="1.5"/>`);
		g.push(text(px + pw - 12, base + 17, xlab, `text-anchor="end" font-size="11" fill="${MUTED}"`));
		// noise floor
		const floor: string[] = [];
		for (let i = 0; i <= 120; i++) {
			const f = i / 120;
			const n = 0.04 + 0.025 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1);
			floor.push(`${X(f).toFixed(1)},${Y(n).toFixed(1)}`);
		}
		g.push(`<polyline points="${floor.join(' ')}" fill="none" stroke="${MUTED}" stroke-width="1"/>`);
		for (const p of peaks) {
			const w = p.w ?? 0.018;
			const c = p.color ?? BLUE;
			if (skirt && p.h > 0.8) {
				g.push(`<path d="M${X(p.f - 0.32).toFixed(1)},${Y(0.06)} Q${X(p.f - 0.06).toFixed(1)},${Y(0.18)} ${X(p.f - w).toFixed(1)},${Y(0.55)} L${X(p.f).toFixed(1)},${Y(p.h)} L${X(p.f + w).toFixed(1)},${Y(0.55)} Q${X(p.f + 0.06).toFixed(1)},${Y(0.18)} ${X(p.f + 0.32).toFixed(1)},${Y(0.06)}" fill="${RED}" fill-opacity="0.18" stroke="${RED}" stroke-width="1.8"/>`);
			}
			g.push(`<path d="M${X(p.f - w).toFixed(1)},${Y(0.05)} L${X(p.f).toFixed(1)},${Y(p.h)} L${X(p.f + w).toFixed(1)},${Y(0.05)}" fill="${c}" fill-opacity="0.25" stroke="${c}" stroke-width="2"/>`);
		}
		return g.join('');
	};
	const [p0, p1, p2, p3] = [0, 1, 2, 3].map(at);
	o.push(panel(p0.x, p0.y, 'A clean carrier', [{ f: 0.3, h: 1 }]));
	o.push(panel(p1.x, p1.y, 'A harmonic at twice the frequency', [{ f: 0.3, h: 1 }, { f: 0.6, h: 0.35, color: RED }]));
	o.push(text(p1.x + 12 + 0.6 * 226, p1.y + 118 - 26 - 0.35 * 68 - 6, '2f', `text-anchor="middle" font-size="12" font-weight="800" fill="${RED}"`));
	o.push(panel(p2.x, p2.y, 'Key clicks: wide skirts', [{ f: 0.5, h: 1 }], true));
	o.push(panel(p3.x, p3.y, 'A spur from a parasitic oscillation', [{ f: 0.3, h: 1 }, { f: 0.77, h: 0.28, color: RED }]));
	o.push(text(p3.x + 12 + 0.77 * 226, p3.y + 118 - 26 - 0.28 * 68 - 6, 'spur', `text-anchor="middle" font-size="12" font-weight="800" fill="${RED}"`));
	return svg(
		opts.narrow ? 258 : 520,
		opts.narrow ? 508 : 252,
		'Four spectrum analyser sketches. A clean carrier is a single spike. A harmonic shows a second, smaller spike at twice the frequency. Key clicks spread wide skirts either side of the spike. A parasitic oscillation shows a stray spike somewhere unexpected.',
		o.join(''),
		opts.narrow ? 300 : 560
	);
}

/** Top view of a beam antenna with relative field-strength readings around it. */
export function beamFieldSvg(): string {
	const o: string[] = [];
	const cx = 190;
	const cy = 158;
	// pattern (cardioid-ish), faint
	const pts: string[] = [];
	for (let d = 0; d <= 360; d += 4) {
		const a = (d * Math.PI) / 180;
		const g = Math.max(0.12, Math.pow((1 + Math.cos(a)) / 2, 2.2));
		const r = 18 + 100 * g;
		pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy - r * Math.sin(a)).toFixed(1)}`);
	}
	o.push(`<polygon points="${pts.join(' ')}" fill="${BLUE}" fill-opacity="0.12" stroke="${BLUE}" stroke-opacity="0.5" stroke-dasharray="5 4"/>`);
	// the beam (pointing right): boom and three elements
	o.push(`<line x1="${cx - 34}" y1="${cy}" x2="${cx + 34}" y2="${cy}" stroke="${INK}" stroke-width="3"/>`);
	for (const [dx, half] of [
		[-30, 30],
		[0, 27],
		[30, 23]
	])
		o.push(`<line x1="${cx + dx}" y1="${cy - half}" x2="${cx + dx}" y2="${cy + half}" stroke="${INK}" stroke-width="3"/>`);
	o.push(text(cx, cy + 88, 'beam (top view)', `text-anchor="middle" font-size="12" fill="${INK2}"`));
	// readings
	const readings: [number, number][] = [
		[0, 100],
		[45, 62],
		[90, 22],
		[135, 9],
		[180, 14],
		[225, 9],
		[270, 22],
		[315, 62]
	];
	for (const [d, v] of readings) {
		const a = (d * Math.PI) / 180;
		const x = cx + 136 * Math.cos(a);
		const y = cy - 128 * Math.sin(a);
		o.push(`<rect x="${(x - 20).toFixed(1)}" y="${(y - 13).toFixed(1)}" width="40" height="24" rx="6" fill="${SURF}" stroke="${v >= 60 ? ACC : LINE}" stroke-width="${v >= 60 ? 2 : 1.2}"/>`);
		o.push(text(+x.toFixed(1), +(y + 5).toFixed(1), String(v), `text-anchor="middle" font-size="14" font-weight="800" fill="${INK}" font-family="var(--font-mono, monospace)"`));
	}
	o.push(text(cx + 136, cy + 34, 'front', `text-anchor="middle" font-size="12" font-weight="700" fill="${ACC}"`));
	o.push(text(cx - 136, cy + 34, 'back', `text-anchor="middle" font-size="12" font-weight="700" fill="${INK2}"`));
	o.push(text(cx, 318, 'relative readings: a comparison, not watts and not a safety figure', `text-anchor="middle" font-size="12" fill="${INK2}"`));
	return svg(
		380,
		326,
		'Top view of a beam antenna pointing right. Field-strength meter readings around it: 100 in front, 62 at the front corners, 22 at the sides, 9 at the back corners and 14 behind.',
		o.join(''),
		420
	);
}

/**
 * The scope screen from the AC module, with reading guides: one cycle measured along the bottom, and the peak height
 * marked by a dashed line. The peak label sits just above the crest, where the trace never goes.
 */
export function scopeReadingSvg(sig: ScopeSignal, opts: { maxWidth?: number } = {}): string {
	const base = scopeSvg(sig, { maxWidth: opts.maxWidth });
	// the same screen geometry as scopeSvg: 40 units a division, screen corner at (10, 10), 10 × 8 divisions
	const D = 40;
	const x0 = 10;
	const y0 = 10;
	const mid = y0 + 4 * D;
	const X = (div: number) => x0 + div * D;
	const Y = (v: number) => mid - v * sig.peakDivs * D;
	const g = '#7fd3ff';
	const mono = 'font-family="var(--font-mono, monospace)"';
	const halo = 'paint-order="stroke" stroke="var(--night, #141a27)" stroke-width="4" stroke-linejoin="round"';
	const yb = y0 + 8 * D - 14;
	const xp = X(sig.periodDivs / 4);
	const guides =
		`<line x1="${X(0)}" y1="${yb}" x2="${X(sig.periodDivs)}" y2="${yb}" stroke="${g}" stroke-width="2"/>` +
		`<line x1="${X(0)}" y1="${yb - 8}" x2="${X(0)}" y2="${yb + 8}" stroke="${g}" stroke-width="2"/>` +
		`<line x1="${X(sig.periodDivs)}" y1="${yb - 8}" x2="${X(sig.periodDivs)}" y2="${yb + 8}" stroke="${g}" stroke-width="2"/>` +
		`<text x="${(X(0) + X(sig.periodDivs)) / 2}" y="${yb - 6}" text-anchor="middle" font-size="12" fill="${g}" ${mono} ${halo}>${sig.periodDivs} div = 1 cycle</text>` +
		`<line x1="${xp}" y1="${mid}" x2="${xp}" y2="${Y(1)}" stroke="${g}" stroke-width="2" stroke-dasharray="4 3"/>` +
		`<text x="${xp}" y="${Y(1) - 10}" text-anchor="middle" font-size="12" fill="${g}" ${mono} ${halo}>${sig.peakDivs} div</text>`;
	return base.replace(/<\/svg>$/, `${guides}</svg>`);
}
