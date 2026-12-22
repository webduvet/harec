/**
 * Static figures for the feedlines lesson, as SVG strings (rendered with {@html}).
 * Colours come from the CSS tokens, with fallbacks, so they work in light and dark mode.
 */
import { keptFraction, lineLossDb, CABLES } from './feedlines-line';

const INK = 'var(--ink, #1b2232)';
const INK2 = 'var(--ink-2, #475166)';
const MUTED = 'var(--muted, #6f778a)';
const LINE = 'var(--line-strong, #cbc2ad)';
const SURF = 'var(--surface, #ffffff)';
const SURF3 = 'var(--surface-3, #e8e2d4)';
const BLUE = 'var(--series, #257de0)';
const ORANGE = 'var(--series-2, #f47230)';
const AQUA = 'var(--series-3, #00b894)';
const ACCENT = 'var(--accent, #d9730d)';
const COPPER = '#c97b3a';
const COPPER_D = '#8a4d1c';
const SANS = 'var(--font-sans, sans-serif)';
const MONO = 'var(--font-mono, monospace)';

const svg = (w: number, h: number, label: string, body: string, maxWidth = w) =>
	`<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${maxWidth}px;display:block" role="img" aria-label="${label}">${body}</svg>`;
const text = (x: number, y: number, s: string, o: { size?: number; weight?: number; fill?: string; anchor?: string; font?: string } = {}) =>
	`<text x="${x}" y="${y}" text-anchor="${o.anchor ?? 'middle'}" font-size="${o.size ?? 12}" font-weight="${o.weight ?? 600}" fill="${o.fill ?? INK}" font-family="${o.font ?? SANS}">${s}</text>`;

/** Block 1: the three families of line, in cross-section. */
export function familiesSvg(): string {
	const b: string[] = [];
	// twin line
	b.push(`<rect x="56" y="76" width="88" height="8" rx="3" fill="${INK2}" opacity="0.35"/>`);
	for (const x of [56, 144]) b.push(`<circle cx="${x}" cy="80" r="9" fill="${INK2}" opacity="0.35"/><circle cx="${x}" cy="80" r="6" fill="${COPPER}" stroke="${COPPER_D}"/>`);
	b.push(text(100, 150, 'Twin line', { size: 14, weight: 800 }));
	b.push(text(100, 168, 'two wires, a fixed', { size: 11, fill: MUTED }));
	b.push(text(100, 182, 'distance apart', { size: 11, fill: MUTED }));
	// coax
	b.push(`<circle cx="300" cy="80" r="46" fill="${INK2}"/>`);
	b.push(`<circle cx="300" cy="80" r="39" fill="none" stroke="${COPPER}" stroke-width="5" stroke-dasharray="3 2"/>`);
	b.push(`<circle cx="300" cy="80" r="36" fill="${SURF}"/>`);
	b.push(`<circle cx="300" cy="80" r="8" fill="${COPPER}" stroke="${COPPER_D}"/>`);
	b.push(text(300, 66, 'dielectric', { size: 10, fill: MUTED }));
	b.push(text(300, 150, 'Coax', { size: 14, weight: 800 }));
	b.push(text(300, 168, 'a centre conductor', { size: 11, fill: MUTED }));
	b.push(text(300, 182, 'inside a tubular shield', { size: 11, fill: MUTED }));
	// waveguide
	b.push(`<rect x="446" y="52" width="108" height="56" rx="3" fill="${INK2}"/>`);
	b.push(`<rect x="454" y="60" width="92" height="40" fill="${SURF}"/>`);
	b.push(text(500, 84, 'empty inside', { size: 10, fill: MUTED }));
	b.push(text(500, 150, 'Waveguide', { size: 14, weight: 800 }));
	b.push(text(500, 168, 'a hollow metal pipe,', { size: 11, fill: MUTED }));
	b.push(text(500, 182, 'for microwaves', { size: 11, fill: MUTED }));
	return svg(600, 192, 'Three kinds of feeder in cross-section: twin line, two wires side by side; coax, a centre conductor inside a round shield with a dielectric between; waveguide, a hollow rectangular metal pipe', b.join(''), 560);
}

/** Block 3: where 100 W goes in 40 m of three feeders at 28 MHz. */
export function lossBarsSvg(): string {
	const rows = [
		{ name: 'RG-58 coax', per: CABLES.rg58.loss[28] },
		{ name: 'RG-213 coax', per: CABLES.rg213.loss[28] },
		{ name: 'Window line', per: CABLES.window.loss[28] }
	].map((r) => {
		const db = lineLossDb(r.per, 40);
		const ant = 100 * keptFraction(db);
		return { ...r, db, ant, heat: 100 - ant };
	});
	const X0 = 150;
	const W = 420;
	const X = (w: number) => X0 + (W * w) / 100;
	const b: string[] = [];
	b.push(
		`<defs><pattern id="fl-loss-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="${ORANGE}"/><line x1="0" y1="0" x2="0" y2="6" stroke="${SURF}" stroke-width="1.5" stroke-opacity="0.45"/></pattern></defs>`
	);
	rows.forEach((r, i) => {
		const y = 16 + i * 46;
		b.push(text(X0 - 10, y + 15, r.name, { anchor: 'end', size: 12, weight: 700 }));
		b.push(text(X0 - 10, y + 29, `loses ${r.db.toFixed(1)} dB`, { anchor: 'end', size: 10.5, fill: MUTED, font: MONO }));
		b.push(`<rect x="${X0}" y="${y}" width="${X(r.ant) - X0}" height="30" fill="${BLUE}"/>`);
		b.push(`<rect x="${X(r.ant)}" y="${y}" width="${X(100) - X(r.ant)}" height="30" fill="url(#fl-loss-hatch)"/>`);
		b.push(text(X0 + 8, y + 20, `${Math.round(r.ant)} W reach the antenna`, { anchor: 'start', size: 11.5, weight: 700, fill: '#fff' }));
		if (r.heat > 12) b.push(text(X(100) - 8, y + 20, `${Math.round(r.heat)} W heat`, { anchor: 'end', size: 11.5, weight: 700, fill: '#fff' }));
		else b.push(text(X(100) + 4, y + 20, `${Math.round(r.heat)} W`, { anchor: 'start', size: 11, weight: 700, fill: ORANGE }));
	});
	const axisY = 16 + 3 * 46 - 2;
	b.push(`<line x1="${X0}" y1="${axisY}" x2="${X(100)}" y2="${axisY}" stroke="${LINE}"/>`);
	for (const t of [0, 25, 50, 75, 100]) {
		b.push(`<line x1="${X(t)}" y1="${axisY}" x2="${X(t)}" y2="${axisY + 5}" stroke="${LINE}"/>`);
		b.push(text(X(t), axisY + 18, `${t} W`, { size: 10, fill: MUTED, font: MONO }));
	}
	b.push(`<rect x="${X0}" y="${axisY + 30}" width="14" height="10" fill="${BLUE}"/>`);
	b.push(text(X0 + 20, axisY + 39, 'reaches the antenna', { anchor: 'start', size: 11, fill: INK2 }));
	b.push(`<rect x="${X0 + 170}" y="${axisY + 30}" width="14" height="10" fill="url(#fl-loss-hatch)"/>`);
	b.push(text(X0 + 190, axisY + 39, 'turned into heat in the feeder', { anchor: 'start', size: 11, fill: INK2 }));
	return svg(
		600,
		axisY + 48,
		`100 watts into 40 metres of feeder at 28 megahertz. ${rows.map((r) => `${r.name}: ${Math.round(r.ant)} watts reach the antenna, ${Math.round(r.heat)} watts become heat`).join('. ')}.`,
		b.join(''),
		580
	);
}

/** Block 5: three kinds of twin line, seen from the side. */
export function twinStylesSvg(): string {
	const b: string[] = [];
	const rows = [
		{ y: 14, name: 'Open-wire (ladder) line', z: 'often 600 Ω', kind: 'open' },
		{ y: 74, name: 'Window line', z: '300 Ω or 450 Ω', kind: 'window' },
		{ y: 134, name: 'Twin lead (solid ribbon)', z: '300 Ω, also 75 Ω', kind: 'solid' }
	];
	for (const r of rows) {
		const top = r.y + 18;
		const gap = r.kind === 'open' ? 26 : r.kind === 'window' ? 20 : 12;
		const bot = top + gap;
		if (r.kind !== 'open') b.push(`<rect x="20" y="${top}" width="400" height="${gap}" fill="${INK2}" opacity="0.3"/>`);
		if (r.kind === 'window') for (let x = 34; x < 410; x += 44) b.push(`<rect x="${x}" y="${top + 4}" width="30" height="${gap - 8}" rx="3" fill="var(--surface-2, #f1ede3)"/>`);
		if (r.kind === 'open') for (let x = 50; x < 420; x += 90) b.push(`<rect x="${x}" y="${top - 3}" width="7" height="${gap + 6}" rx="2" fill="${INK2}"/>`);
		b.push(`<line x1="20" y1="${top}" x2="420" y2="${top}" stroke="${COPPER}" stroke-width="3"/>`);
		b.push(`<line x1="20" y1="${bot}" x2="420" y2="${bot}" stroke="${COPPER}" stroke-width="3"/>`);
		b.push(text(20, r.y + 10, r.name, { anchor: 'start', size: 12, weight: 800 }));
		b.push(text(434, top + gap / 2 + 4, r.z, { anchor: 'start', size: 12, weight: 700, fill: ACCENT, font: MONO }));
	}
	return svg(
		600,
		186,
		'Three kinds of twin line from the side: open-wire line with spacers, often 600 ohms; window line, a ribbon with windows cut out, 300 or 450 ohms; twin lead, a solid ribbon, 300 or 75 ohms',
		b.join(''),
		580
	);
}

/** Block 6: coax cut away in steps, from the side. */
export function coaxCutawaySvg(): string {
	const b: string[] = [];
	const cy = 70;
	b.push(`<rect x="20" y="${cy - 28}" width="230" height="56" rx="10" fill="${INK2}"/>`);
	b.push(`<rect x="250" y="${cy - 24}" width="110" height="48" fill="${COPPER}" opacity="0.85"/>`);
	// slanted strands across the braid; stop before the last one would poke into the dielectric
	for (let x = 250; x + 12 <= 360; x += 8) b.push(`<line x1="${x}" y1="${cy - 24}" x2="${x + 12}" y2="${cy + 24}" stroke="${COPPER_D}" stroke-width="1.2" opacity="0.7"/>`);
	b.push(`<rect x="360" y="${cy - 19}" width="100" height="38" fill="${SURF3}" stroke="${LINE}"/>`);
	b.push(`<rect x="460" y="${cy - 5}" width="110" height="10" rx="3" fill="${COPPER}" stroke="${COPPER_D}"/>`);
	const lead = (x: number, y0: number, y1: number, s: string) => {
		b.push(`<line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}" stroke="${MUTED}"/>`);
		b.push(text(x, y1 < y0 ? y1 - 5 : y1 + 13, s, { size: 12, weight: 700 }));
	};
	lead(135, cy - 28, cy - 50, 'jacket (keeps water out)');
	lead(305, cy + 24, cy + 46, 'braid (the shield)');
	lead(410, cy - 19, cy - 50, 'dielectric');
	lead(515, cy + 5, cy + 46, 'centre conductor');
	return svg(
		600,
		140,
		'Coax cut away in steps: the outer jacket, then the woven copper braid, then the dielectric, then the centre conductor',
		b.join(''),
		580
	);
}

/** Block 6: the three conductors of coax at RF. */
export function threeConductorsSvg(): string {
	const b: string[] = [];
	const cx = 110;
	const cy = 106;
	b.push(`<circle cx="${cx}" cy="${cy}" r="92" fill="${INK2}" opacity="0.35"/>`);
	b.push(`<circle cx="${cx}" cy="${cy}" r="82" fill="${COPPER}" opacity="0.55"/>`);
	b.push(`<circle cx="${cx}" cy="${cy}" r="62" fill="${SURF}"/>`);
	b.push(`<circle cx="${cx}" cy="${cy}" r="16" fill="${COPPER}" opacity="0.55"/>`);
	b.push(text(cx, cy + 40, 'dielectric', { size: 10, fill: MUTED }));
	// centred in the copper band, clear of the rings on either side
	b.push(text(cx, cy - 68.5, 'braid', { size: 10, weight: 700, fill: INK }));
	// the three surfaces
	b.push(`<circle cx="${cx}" cy="${cy}" r="16" fill="none" stroke="${BLUE}" stroke-width="4"/>`);
	b.push(`<circle cx="${cx}" cy="${cy}" r="62" fill="none" stroke="${ORANGE}" stroke-width="4" stroke-dasharray="9 5"/>`);
	b.push(`<circle cx="${cx}" cy="${cy}" r="82" fill="none" stroke="${AQUA}" stroke-width="4" stroke-dasharray="12 4 3 4"/>`);
	const badge = (x: number, y: number, n: string, c: string) =>
		b.push(`<circle cx="${x}" cy="${y}" r="10" fill="${c}"/>${text(x, y + 4, n, { size: 12, weight: 800, fill: '#fff' })}`);
	badge(cx, cy, '1', BLUE);
	badge(cx - 44, cy - 44, '2', ORANGE);
	badge(cx + 58, cy - 58, '3', AQUA);
	const row = (y: number, n: string, c: string, dash: string, title: string, sub: string) => {
		b.push(`<line x1="232" y1="${y}" x2="262" y2="${y}" stroke="${c}" stroke-width="4"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`);
		b.push(text(272, y + 4, `${n}  ${title}`, { anchor: 'start', size: 12.5, weight: 800 }));
		b.push(text(272, y + 20, sub, { anchor: 'start', size: 11, fill: MUTED }));
	};
	row(44, '1', BLUE, '', 'Outside of the centre conductor', 'carries the signal current');
	row(104, '2', ORANGE, '9 5', 'Inside surface of the braid', 'carries the equal and opposite return current');
	row(164, '3', AQUA, '12 4 3 4', 'Outside surface of the braid', 'free to carry unwanted common-mode current');
	return svg(
		600,
		212,
		'Coax cross-section at radio frequencies, showing three separate conducting surfaces: 1 the outside of the centre conductor carries the signal; 2 the inside surface of the braid carries the return current; 3 the outside surface of the braid can carry unwanted common-mode current',
		b.join(''),
		600
	);
}

/** Block 9: L, T and pi matching networks. Adjustable parts have an arrow through them. */
export function matchingNetworksSvg(): string {
	const b: string[] = [];
	const wire = (x1: number, y1: number, x2: number, y2: number) => b.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="1.8"/>`);
	const arrow = (x: number, y: number) =>
		b.push(`<path d="M${x - 12} ${y + 14} L${x + 12} ${y - 14} M${x + 6} ${y - 13} L${x + 12} ${y - 14} L${x + 12} ${y - 8}" fill="none" stroke="${ACCENT}" stroke-width="1.6"/>`);
	/** series capacitor centred at x on the top rail */
	const capS = (x: number, y: number) => {
		wire(x - 4, y - 10, x - 4, y + 10);
		wire(x + 4, y - 10, x + 4, y + 10);
		arrow(x, y);
	};
	/** shunt capacitor from the rail down to ground */
	const capP = (x: number, y: number, g: number) => {
		const m = (y + g) / 2;
		wire(x, y, x, m - 4);
		wire(x - 10, m - 4, x + 10, m - 4);
		wire(x - 10, m + 4, x + 10, m + 4);
		wire(x, m + 4, x, g);
		arrow(x, m);
	};
	/** series coil along the rail */
	const coilS = (x: number, y: number) => {
		let d = `M${x - 18} ${y}`;
		for (let i = 0; i < 4; i++) d += ` a4.5 4.5 0 0 1 9 0`;
		b.push(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="1.8"/>`);
		arrow(x, y - 2);
	};
	/** shunt coil down to ground */
	const coilP = (x: number, y: number, g: number) => {
		const top = y + 6;
		wire(x, y, x, top);
		let d = `M${x} ${top}`;
		for (let i = 0; i < 4; i++) d += ` a4.5 4.5 0 0 1 0 9`;
		b.push(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="1.8"/>`);
		wire(x, top + 36, x, g);
		arrow(x + 2, top + 18);
	};
	const ground = (x0: number, x1: number, g: number) => wire(x0, g, x1, g);
	const panel = (ox: number, title: string, draw: (rail: number, g: number) => void) => {
		const rail = 50;
		const g = 112;
		b.push(text(ox + 90, 22, title, { size: 13, weight: 800 }));
		draw(rail, g);
		ground(ox + 10, ox + 170, g);
		b.push(`<circle cx="${ox + 10}" cy="${rail}" r="3" fill="${INK}"/><circle cx="${ox + 170}" cy="${rail}" r="3" fill="${INK}"/>`);
		b.push(`<circle cx="${ox + 10}" cy="${g}" r="3" fill="${INK}"/><circle cx="${ox + 170}" cy="${g}" r="3" fill="${INK}"/>`);
		b.push(text(ox + 10, g + 20, 'transmitter', { size: 10, fill: MUTED, anchor: 'start' }));
		b.push(text(ox + 170, g + 20, 'antenna', { size: 10, fill: MUTED, anchor: 'end' }));
		b.push(text(ox + 10, g + 32, 'side', { size: 10, fill: MUTED, anchor: 'start' }));
		b.push(text(ox + 170, g + 32, 'side', { size: 10, fill: MUTED, anchor: 'end' }));
	};
	// L-match: series coil, then a capacitor to ground on the antenna side
	panel(10, 'L-match', (rail, g) => {
		wire(20, rail, 62, rail);
		coilS(80, rail);
		wire(98, rail, 180, rail);
		capP(130, rail, g);
	});
	// T: series C, shunt L, series C
	panel(210, 'T-network', (rail, g) => {
		wire(220, rail, 256, rail);
		capS(260, rail);
		wire(264, rail, 336, rail);
		coilP(300, rail, g);
		capS(340, rail);
		wire(344, rail, 380, rail);
	});
	// pi: shunt C, series L, shunt C
	panel(410, 'Pi-network', (rail, g) => {
		wire(420, rail, 482, rail);
		capP(445, rail, g);
		coilS(500, rail);
		wire(518, rail, 580, rail);
		capP(555, rail, g);
	});
	return svg(
		600,
		156,
		'Three matching networks. L-match: a coil in series and a capacitor to ground. T-network: two capacitors in series with a coil to ground between them. Pi-network: a coil in series with a capacitor to ground at each end. Every part has an arrow through it, meaning it is adjustable',
		b.join(''),
		600
	);
}
