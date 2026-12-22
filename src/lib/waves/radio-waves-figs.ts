/**
 * Static SVG figures for the Radio Waves module (lesson and quiz). Plain strings, CSS-variable colours.
 *
 * These strings are rendered with {@html}, which Svelte does not patch on hydration: the server's string and the
 * browser's must match exactly. Any coordinate that comes from Math.log10, Math.sin and the like is rounded (r1),
 * because those functions may differ in the last digit between Node and a browser.
 */
import { EXAM_BANDS } from '#lib/content/data/radio-waves-spectrum';

/** one decimal place, as a string: identical on every JavaScript engine */
const r1 = (v: number) => v.toFixed(1);

const INK = 'var(--ink, #1b2232)';
const INK2 = 'var(--ink-2, #475166)';
const MUTED = 'var(--muted, #6f778a)';
const LINE = 'var(--line-strong, #cbc2ad)';
const S1 = 'var(--series, #257de0)';
const S2 = 'var(--series-2, #f47230)';
const SANS = 'font-family="var(--font-sans, sans-serif)"';
const MONO = 'font-family="var(--font-mono, monospace)"';

const svg = (w: number, h: number, label: string, body: string, maxWidth = w) =>
	`<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${maxWidth}px;display:block" role="img" aria-label="${label}">${body}</svg>`;

const arrowHead = (id: string, colour: string) =>
	`<marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${colour}"/></marker>`;

/* ── 3D-ish drawing of a wave: x along the path, y up, z across the path (drawn slanting down-left) ── */

/** screen offset of one unit "across the path" (towards the viewer) */
export const ACROSS = { dx: -0.5, dy: 0.42 };

export function project(ox: number, oy: number) {
	return (x: number, y: number, z: number) => [ox + x + z * ACROSS.dx, oy - y + z * ACROSS.dy] as const;
}

/** Path of a sine travelling along x, swinging in the up (y) or across (z) direction. */
export function wavePath(ox: number, oy: number, length: number, wavelength: number, amp: number, plane: 'up' | 'across', phaseDeg = 0, n = 160) {
	const P = project(ox, oy);
	const f = (x: number) => amp * Math.sin((2 * Math.PI * x) / wavelength - (phaseDeg * Math.PI) / 180);
	let d = '';
	for (let i = 0; i <= n; i++) {
		const x = (length * i) / n;
		const v = f(x);
		const [X, Y] = plane === 'up' ? P(x, v, 0) : P(x, 0, v);
		d += `${i ? 'L' : 'M'}${X.toFixed(1)} ${Y.toFixed(1)}`;
	}
	let stems = '';
	for (let x = wavelength / 16; x < length; x += wavelength / 16) {
		const v = f(x);
		const [X0, Y0] = P(x, 0, 0);
		const [X1, Y1] = plane === 'up' ? P(x, v, 0) : P(x, 0, v);
		stems += `M${X0.toFixed(1)} ${Y0.toFixed(1)}L${X1.toFixed(1)} ${Y1.toFixed(1)}`;
	}
	return { d, stems };
}

/**
 * A radio wave far from its antenna, drawn in 3D: the electric field in the plane of the antenna wire, the
 * magnetic field at right angles to it. Optional lettered direction arrows for a quiz.
 */
export function emWaveSvg(
	opts: { antenna?: 'vertical' | 'horizontal'; arrows?: { up: string; across: string; along: string }; labels?: boolean; maxWidth?: number } = {}
): string {
	const ant = opts.antenna ?? 'vertical';
	const W = 600;
	const H = 250;
	const ox = 90;
	const oy = 125;
	const L = 360;
	const lam = 180;
	const amp = 62;
	const ePlane = ant === 'vertical' ? 'up' : 'across';
	const hPlane = ant === 'vertical' ? 'across' : 'up';
	const e = wavePath(ox, oy, L, lam, amp, ePlane);
	// E × H must point along the path: with E up, H comes towards the viewer; with E towards the viewer, H goes down
	const h = wavePath(ox, oy, L, lam, hPlane === 'across' ? amp * 1.15 : -amp * 0.9, hPlane);
	const P = project(ox, oy);
	const parts: string[] = [`<defs>${arrowHead('rwa', INK)}${arrowHead('rwt', MUTED)}</defs>`];
	// travel axis
	const [ax1, ay1] = P(L + 10, 0, 0);
	parts.push(`<line x1="${ox}" y1="${oy}" x2="${ax1}" y2="${ay1}" stroke="${MUTED}" stroke-width="1.5" marker-end="url(#rwt)"/>`);
	// the antenna, at the start of the path
	const [a0x, a0y] = ant === 'vertical' ? P(-40, 48, 0) : P(-40, 0, -60);
	const [a1x, a1y] = ant === 'vertical' ? P(-40, -48, 0) : P(-40, 0, 60);
	parts.push(`<line x1="${a0x}" y1="${a0y}" x2="${a1x}" y2="${a1y}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`);
	if (ant === 'vertical') {
		const [lx, ly] = P(-40, -62, 0);
		parts.push(`<text x="${lx}" y="${ly + 12}" text-anchor="middle" font-size="12" fill="${INK2}" ${SANS}>vertical antenna</text>`);
	} else {
		parts.push(`<text x="${a1x - 6}" y="${a1y + 20}" font-size="12" fill="${INK2}" ${SANS}>horizontal antenna</text>`);
	}
	parts.push(`<path d="${h.stems}" stroke="${S2}" stroke-width="1" stroke-opacity="0.55"/><path d="${h.d}" fill="none" stroke="${S2}" stroke-width="2.5" stroke-dasharray="7 4"/>`);
	parts.push(`<path d="${e.stems}" stroke="${S1}" stroke-width="1" stroke-opacity="0.55"/><path d="${e.d}" fill="none" stroke="${S1}" stroke-width="2.5"/>`);
	if (opts.labels) {
		const [ex, ey] = ePlane === 'up' ? P(lam / 4, amp + 8, 0) : P(lam / 4, 0, amp + 14);
		const [hx, hy] = hPlane === 'up' ? P((3 * lam) / 4 + 8, amp * 0.9 + 8, 0) : P((3 * lam) / 4, 0, -amp * 1.15 - 12);
		parts.push(`<text x="${ex}" y="${ey}" text-anchor="middle" font-size="15" font-weight="800" fill="${S1}" ${SANS}>E</text>`);
		parts.push(`<text x="${hx}" y="${hy}" text-anchor="middle" font-size="15" font-weight="800" fill="${S2}" ${SANS}>H</text>`);
		parts.push(`<text x="${ax1 + 8}" y="${ay1 + 4}" font-size="12" fill="${MUTED}" ${SANS}>direction of travel</text>`);
	}
	if (opts.arrows) {
		// direction gizmo at the right
		const G = project(W - 80, oy);
		const tip = (x: number, y: number, z: number, letter: string) => {
			const [x0, y0] = G(0, 0, 0);
			const [x1, y1] = G(x, y, z);
			const [tx, ty] = G(x * 1.32, y * 1.32, z * 1.32);
			return `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${INK}" stroke-width="2.5" marker-end="url(#rwa)"/><text x="${tx}" y="${ty + 6}" text-anchor="middle" font-size="17" font-weight="800" fill="${INK}" ${SANS}>${letter}</text>`;
		};
		parts.push(tip(0, 55, 0, opts.arrows.up), tip(0, 0, 70, opts.arrows.across), tip(55, 0, 0, opts.arrows.along));
	}
	const label = opts.arrows
		? `A radio wave travelling away from a ${ant} antenna, with three arrows at right angles: ${opts.arrows.up} points up, ${opts.arrows.across} points across the path, ${opts.arrows.along} points along the path`
		: `A radio wave travelling away from a ${ant} antenna: the electric field swings ${ePlane === 'up' ? 'up and down' : 'side to side'}, the magnetic field at right angles to it`;
	return svg(W, H, label, parts.join(''), opts.maxWidth ?? W);
}

/* ── inverse square: the same power spread over 1, 4 and 9 tiles ── */

export function spreadSvg(): string {
	const W = 640;
	const H = 268;
	const sx = 46;
	const sy = 112;
	const unit = 38;
	const frames = [
		{ n: 1, x: 165 },
		{ n: 2, x: 315 },
		{ n: 3, x: 490 }
	];
	const parts: string[] = [];
	parts.push(`<circle cx="${sx}" cy="${sy}" r="7" fill="${INK}"/>`);
	parts.push(`<text x="${sx}" y="${sy + 26}" text-anchor="middle" font-size="12" fill="${INK2}" ${SANS}>antenna</text>`);
	for (const f of frames) {
		const half = (f.n * unit) / 2;
		const skew = f.n * unit * 0.55; // draw each square slanting back, as if seen from the side
		const c = (u: number, v: number) => [f.x + u * skew, sy - half + v * 2 * half - u * skew * 0.3] as const;
		// rays from the antenna to the four corners
		for (const [u, v] of [
			[0, 0],
			[0, 1],
			[1, 0],
			[1, 1]
		]) {
			const [x, y] = c(u, v);
			parts.push(`<line x1="${sx}" y1="${sy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${LINE}" stroke-dasharray="3 4"/>`);
		}
		const pts = [c(0, 0), c(1, 0), c(1, 1), c(0, 1)].map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
		const share = 1 / (f.n * f.n);
		parts.push(`<polygon points="${pts}" fill="${S1}" fill-opacity="${(0.75 * share).toFixed(3)}" stroke="${S1}" stroke-width="2"/>`);
		for (let k = 1; k < f.n; k++) {
			const [ax, ay] = c(k / f.n, 0);
			const [bx, by] = c(k / f.n, 1);
			const [px, py] = c(0, k / f.n);
			const [qx, qy] = c(1, k / f.n);
			parts.push(`<line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${S1}" stroke-width="1"/>`);
			parts.push(`<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${qx.toFixed(1)}" y2="${qy.toFixed(1)}" stroke="${S1}" stroke-width="1"/>`);
		}
		const tx = f.x + skew / 2;
		const pct = f.n === 1 ? '100 %' : f.n === 2 ? '25 %' : '11 %';
		const dist = f.n === 1 ? 'distance d' : `${f.n} × d`;
		parts.push(`<text x="${tx}" y="${sy + 3 * unit / 2 + 34}" text-anchor="middle" font-size="13" font-weight="700" fill="${INK}" ${SANS}>${dist}</text>`);
		parts.push(
			`<text x="${tx}" y="${sy + 3 * unit / 2 + 52}" text-anchor="middle" font-size="12" fill="${INK2}" ${SANS}>${f.n * f.n} tile${f.n > 1 ? 's' : ''} · ${pct} on each</text>`
		);
	}
	return svg(
		W,
		H,
		'The same power from an antenna spreads over 1 tile at distance d, 4 tiles at twice the distance and 9 tiles at three times the distance, so each tile gets 100 %, 25 % and 11 %',
		parts.join('')
	);
}

/* ── the five exam bands on a log scale, with the amateur bands and the microwave range ── */

export function ituLadderSvg(): string {
	const W = 640;
	const H = 190;
	const x0 = 20;
	const x1 = 620;
	const lo = Math.log10(30e3);
	const hi = Math.log10(3e9);
	// rounded here, so every coordinate built from it is the same on the server and in the browser
	const X = (f: number) => Number(r1(x0 + ((Math.log10(f) - lo) / (hi - lo)) * (x1 - x0)));
	const top = 58;
	const bh = 50;
	const parts: string[] = [`<defs>${arrowHead('rwm', INK2)}</defs>`];
	const fills = ['var(--surface-3, #e8e2d4)', 'var(--surface, #fff)'];
	EXAM_BANDS.forEach((b, i) => {
		const a = X(b.lo);
		const z = X(b.hi);
		parts.push(`<rect x="${r1(a)}" y="${top}" width="${r1(z - a)}" height="${bh}" fill="${fills[i % 2]}" stroke="${LINE}"/>`);
		parts.push(`<text x="${r1((a + z) / 2)}" y="${top + 22}" text-anchor="middle" font-size="17" font-weight="800" fill="${INK}" ${SANS}>${b.abbr}</text>`);
		parts.push(`<text x="${r1((a + z) / 2)}" y="${top + 40}" text-anchor="middle" font-size="11" fill="${INK2}" ${SANS}>${b.span}</text>`);
	});
	const edges: [number, string][] = [
		[30e3, '30 kHz'],
		[300e3, '300 kHz'],
		[3e6, '3 MHz'],
		[30e6, '30 MHz'],
		[300e6, '300 MHz'],
		[3e9, '3 GHz']
	];
	for (const [f, t] of edges) {
		const x = X(f);
		const anchor = f === 30e3 ? 'start' : f === 3e9 ? 'end' : 'middle';
		parts.push(`<text x="${r1(x)}" y="${top - 8}" text-anchor="${anchor}" font-size="11" fill="${MUTED}" ${MONO}>${t}</text>`);
	}
	// amateur bands as ticks under the ladder, labels on two staggered rows
	const ham: [number, string][] = [
		[1.85e6, '160 m'],
		[3.6e6, '80 m'],
		[7.1e6, '40 m'],
		[14.2e6, '20 m'],
		[21.2e6, '15 m'],
		[28.5e6, '10 m'],
		[50.2e6, '6 m'],
		[70.2e6, '4 m'],
		[145e6, '2 m'],
		[435e6, '70 cm'],
		[1.296e9, '23 cm']
	];
	const by = top + bh;
	ham.forEach(([f, t], i) => {
		const x = X(f);
		const row = i % 2;
		parts.push(`<line x1="${r1(x)}" y1="${by}" x2="${r1(x)}" y2="${by + 10 + row * 16}" stroke="${S1}" stroke-width="2"/>`);
		parts.push(`<text x="${r1(x)}" y="${by + 22 + row * 16}" text-anchor="middle" font-size="11" font-weight="700" fill="${S1}" ${SANS}>${t}</text>`);
	});
	parts.push(`<text x="${x0}" y="${by + 24}" font-size="11" fill="${MUTED}" ${SANS}>amateur bands:</text>`);
	// microwaves: from 1 GHz upwards (beyond the right edge)
	const m = X(1e9);
	parts.push(`<line x1="${r1(m)}" y1="${top - 26}" x2="${x1}" y2="${top - 26}" stroke="${INK2}" stroke-width="2" marker-end="url(#rwm)"/>`);
	parts.push(`<line x1="${r1(m)}" y1="${top - 32}" x2="${r1(m)}" y2="${top - 20}" stroke="${INK2}" stroke-width="2"/>`);
	parts.push(`<text x="${x1}" y="${top - 36}" text-anchor="end" font-size="12" font-weight="700" fill="${INK2}" ${SANS}>microwaves: from 1 GHz up to 300 GHz</text>`);
	parts.push(`<text x="${(x0 + x1) / 2}" y="${H - 8}" text-anchor="middle" font-size="11" fill="${MUTED}" ${SANS}>frequency, stretched so that every band gets the same space →</text>`);
	return svg(
		W,
		H,
		'The five ITU bands on a stretched scale: LF 30 to 300 kHz, MF 300 kHz to 3 MHz, HF 3 to 30 MHz, VHF 30 to 300 MHz, UHF 300 MHz to 3 GHz. The 160 m band is in MF, 80 m to 10 m in HF, 6 m, 4 m and 2 m in VHF, 70 cm and 23 cm in UHF. Microwaves start at 1 GHz.',
		parts.join(''),
		780
	);
}

/* ── polarisation: two antennas and the way their electric field points ── */

export function polarisationSvg(): string {
	const W = 640;
	const H = 200;
	const parts: string[] = [`<defs>${arrowHead('rwp', S1)}</defs>`];
	const ring = (cx: number, vertical: boolean) =>
		`<circle cx="${cx}" cy="100" r="46" fill="none" stroke="${LINE}" stroke-width="1.5"/>` +
		(vertical
			? `<line x1="${cx}" y1="134" x2="${cx}" y2="66" stroke="${S1}" stroke-width="3" marker-start="url(#rwp)" marker-end="url(#rwp)"/>`
			: `<line x1="${cx - 34}" y1="100" x2="${cx + 34}" y2="100" stroke="${S1}" stroke-width="3" marker-start="url(#rwp)" marker-end="url(#rwp)"/>`) +
		`<text x="${cx}" y="168" text-anchor="middle" font-size="12" font-weight="700" fill="${INK}" ${SANS}>${vertical ? 'vertically' : 'horizontally'} polarised</text>` +
		`<text x="${cx}" y="184" text-anchor="middle" font-size="11" fill="${MUTED}" ${SANS}>E field, seen head-on</text>`;
	const arrow = (x: number) => `<text x="${x}" y="107" text-anchor="middle" font-size="22" fill="${MUTED}" ${SANS}>→</text>`;
	parts.push(`<line x1="70" y1="52" x2="70" y2="148" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`);
	parts.push(`<text x="70" y="168" text-anchor="middle" font-size="12" fill="${INK2}" ${SANS}>vertical antenna</text>`);
	parts.push(arrow(135), ring(225, true));
	parts.push(`<line x1="320" y1="30" x2="320" y2="185" stroke="${LINE}" stroke-dasharray="3 4"/>`);
	parts.push(`<line x1="350" y1="100" x2="440" y2="100" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`);
	parts.push(`<text x="395" y="128" text-anchor="middle" font-size="12" fill="${INK2}" ${SANS}>horizontal antenna</text>`);
	parts.push(arrow(470), ring(560, false));
	return svg(W, H, 'A vertical antenna sends a wave whose electric field swings up and down: vertical polarisation. A horizontal antenna sends one whose field swings side to side: horizontal polarisation.', parts.join(''));
}
