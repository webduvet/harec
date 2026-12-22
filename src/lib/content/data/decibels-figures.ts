/**
 * Drawings for the decibels module. `levelLayout` holds the geometry of a level diagram, so the static figure
 * (`levelSvg`, used by the lesson and the question bank) and the LevelDiagram widget (Svelte markup) agree.
 */
import { chainLevels, dbText, levelText, wattsOf, wattsText } from './decibels';

const INK = 'var(--ink, #1b2232)';
const MUTED = 'var(--muted, #6f778a)';
const LINE = 'var(--line, #e0d9c9)';
const LINE_STRONG = 'var(--line-strong, #cbc2ad)';
const GAIN = 'var(--series, #257de0)';
const LOSS = 'var(--series-2, #f47230)';
const SANS = 'var(--font-sans, sans-serif)';

export interface Stage {
	/** what the part is: "Amplifier", "Cable", "Yagi" */
	name: string;
	/** its gain (positive) or loss (negative), in dB */
	change: number;
	/** unit for the change label, "dB" or "dBi" */
	unit?: string;
}

export interface LevelCol {
	x0: number;
	x1: number;
	xc: number;
	y: number;
	level: number;
	watts: number;
	name: string;
	/** second line under the column: the radio's power, or the part's change */
	sub: string;
	kind: 'start' | 'gain' | 'loss' | 'flat';
}

export interface LevelLayout {
	W: number;
	H: number;
	top: number;
	bottom: number;
	left: number;
	right: number;
	grid: { y: number; dbw: number }[];
	cols: LevelCol[];
	risers: { x1: number; y1: number; x2: number; y2: number; kind: 'gain' | 'loss' | 'flat' }[];
	levels: number[];
}

const W = 480;
const H = 300;
const TOP = 48;
const BOTTOM = 230;
const LEFT = 70;
const RIGHT = W - 10;
const GAP = 7;

/** Geometry of a level diagram: a start power in dBW, then one column per stage. */
export function levelLayout(startDbw: number, startName: string, stages: Stage[]): LevelLayout {
	const levels = chainLevels(
		startDbw,
		stages.map((s) => s.change)
	);
	const lo = Math.min(0, Math.floor(Math.min(...levels) / 10) * 10);
	const hi = Math.max(30, Math.ceil(Math.max(...levels) / 10) * 10);
	const y = (l: number) => BOTTOM - ((l - lo) / (hi - lo)) * (BOTTOM - TOP);
	const grid: { y: number; dbw: number }[] = [];
	for (let d = lo; d <= hi; d += 10) grid.push({ y: y(d), dbw: d });
	const n = levels.length;
	const colW = (RIGHT - LEFT) / n;
	const cols: LevelCol[] = levels.map((level, i) => {
		const x0 = LEFT + i * colW + GAP;
		const x1 = LEFT + (i + 1) * colW - GAP;
		const st = stages[i - 1];
		return {
			x0,
			x1,
			xc: (x0 + x1) / 2,
			y: y(level),
			level,
			watts: wattsOf(level),
			name: i === 0 ? startName : st.name,
			sub: i === 0 ? wattsText(wattsOf(level)) : dbText(st.change, st.unit ?? 'dB'),
			kind: i === 0 ? 'start' : st.change > 0 ? 'gain' : st.change < 0 ? 'loss' : 'flat'
		};
	});
	const risers = cols.slice(1).map((c, i) => ({
		x1: cols[i].x1,
		y1: cols[i].y,
		x2: c.x0,
		y2: c.y,
		kind: c.kind as 'gain' | 'loss' | 'flat'
	}));
	return { W, H, top: TOP, bottom: BOTTOM, left: LEFT, right: RIGHT, grid, cols, risers, levels };
}

const colour = (k: string) => (k === 'gain' ? GAIN : k === 'loss' ? LOSS : MUTED);

/**
 * A level diagram as an SVG string: power in dBW up the side, one column per stage.
 * `hideLast` is for questions: the final column becomes a dashed "?" box (no line at its true height, no riser into it),
 * and only the radio's own power is given in watts, so the answer can't be read off the picture.
 */
export function levelSvg(
	startDbw: number,
	startName: string,
	stages: Stage[],
	opts: { label: string; hideLast?: boolean; finalName?: string; maxWidth?: number }
): string {
	const L = levelLayout(startDbw, startName, stages);
	const p: string[] = [];
	const text = (x: number, y: number, s: string, size: number, fill: string, extra = '') =>
		`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" fill="${fill}" font-family="${SANS}" ${extra}>${s}</text>`;
	for (const g of L.grid) {
		p.push(`<line x1="${L.left}" y1="${g.y}" x2="${L.right}" y2="${g.y}" stroke="${LINE}" stroke-width="1"/>`);
		p.push(text(L.left - 6, g.y + 5, levelText(g.dbw), 13, MUTED, 'text-anchor="end"'));
	}
	p.push(`<line x1="${L.left}" y1="${L.top - 8}" x2="${L.left}" y2="${L.bottom}" stroke="${LINE_STRONG}" stroke-width="1.5"/>`);
	const risers = opts.hideLast ? L.risers.slice(0, -1) : L.risers;
	for (const r of risers) {
		const dash = r.kind === 'loss' ? ' stroke-dasharray="6 4"' : '';
		p.push(`<line x1="${r.x1}" y1="${r.y1}" x2="${r.x2}" y2="${r.y2}" stroke="${colour(r.kind)}" stroke-width="3" stroke-linecap="round"${dash}/>`);
	}
	L.cols.forEach((c, i) => {
		const last = i === L.cols.length - 1;
		const hidden = last && opts.hideLast;
		if (hidden) {
			const h = L.bottom - L.top + 8;
			p.push(
				`<rect x="${c.x0}" y="${L.top - 8}" width="${c.x1 - c.x0}" height="${h}" rx="8" fill="none" stroke="${MUTED}" stroke-width="1.5" stroke-dasharray="6 5"/>`
			);
			p.push(text(c.xc, L.top - 8 + h / 2 + 12, '?', 34, INK, 'text-anchor="middle" font-weight="800"'));
		} else {
			p.push(`<line x1="${c.x0}" y1="${c.y}" x2="${c.x1}" y2="${c.y}" stroke="${INK}" stroke-width="${last ? 4 : 2.5}" stroke-linecap="round"/>`);
			p.push(text(c.xc, c.y - 9, levelText(c.level), 16, INK, 'text-anchor="middle" font-weight="700"'));
			if (!opts.hideLast || i === 0) p.push(text(c.xc, c.y + 20, wattsText(c.watts), 14, MUTED, 'text-anchor="middle"'));
		}
		const name = last && opts.finalName ? opts.finalName : c.name;
		p.push(text(c.xc, L.bottom + 38, name, 14, INK, 'text-anchor="middle" font-weight="600"'));
		const subFill = c.kind === 'start' ? MUTED : colour(c.kind);
		p.push(text(c.xc, L.bottom + 58, c.sub, 14, subFill, 'text-anchor="middle" font-weight="700"'));
	});
	const max = `max-width:${opts.maxWidth ?? 520}px;`;
	return `<svg viewBox="0 0 ${L.W} ${L.H}" width="100%" style="${max}display:block" role="img" aria-label="${opts.label}">${p.join('')}</svg>`;
}

/**
 * The same four powers on an ordinary watts scale and on a decibel scale.
 * A narrow viewBox with large type, so the labels stay readable when a phone shrinks it.
 */
export function scaleCompareSvg(): string {
	const Wd = 400;
	const p: string[] = [];
	const text = (x: number, y: number, s: string, size: number, fill: string, extra = '') =>
		`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="${SANS}" ${extra}>${s}</text>`;
	// ordinary scale: 0…1000 W over 340 units
	const x0 = 26;
	const X = (w: number) => x0 + w * 0.34;
	const AX = 88;
	p.push(text(x0 - 8, 22, 'Ordinary scale, in watts', 17, INK, 'font-weight="700"'));
	p.push(`<line x1="${x0}" y1="${AX}" x2="${X(1000)}" y2="${AX}" stroke="${LINE_STRONG}" stroke-width="2"/>`);
	for (const w of [0, 250, 500, 750, 1000]) {
		p.push(`<line x1="${X(w)}" y1="${AX - 5}" x2="${X(w)}" y2="${AX + 5}" stroke="${LINE_STRONG}" stroke-width="1.5"/>`);
		p.push(text(X(w), AX + 22, `${w} W`, 15, MUTED, 'text-anchor="middle"'));
	}
	for (const w of [1, 10, 100, 1000]) p.push(`<circle cx="${X(w)}" cy="${AX}" r="5" fill="${GAIN}"/>`);
	p.push(`<path d="M${x0 - 3} ${AX - 12} V${AX - 18} H${X(100) + 3} V${AX - 12}" fill="none" stroke="${INK}" stroke-width="1.5"/>`);
	p.push(text(x0 - 8, AX - 26, '1 W, 10 W and 100 W are all squashed in here', 15, INK));
	// decibel scale: 0…30 dB over 300 units
	const d0 = 50;
	const D = (db: number) => d0 + db * 10;
	const AY = 216;
	p.push(text(x0 - 8, 150, 'Decibel scale, counted up from 1 W', 17, INK, 'font-weight="700"'));
	p.push(`<line x1="${d0 - 24}" y1="${AY}" x2="${D(30) + 24}" y2="${AY}" stroke="${LINE_STRONG}" stroke-width="2"/>`);
	const pts: [number, string][] = [
		[0, '1 W'],
		[10, '10 W'],
		[20, '100 W'],
		[30, '1000 W']
	];
	pts.forEach(([db, w], i) => {
		p.push(`<circle cx="${D(db)}" cy="${AY}" r="5" fill="${GAIN}"/>`);
		p.push(text(D(db), AY + 24, db ? `+${db} dB` : '0 dB', 16, INK, 'text-anchor="middle" font-weight="700"'));
		p.push(text(D(db), AY + 44, w, 15, MUTED, 'text-anchor="middle"'));
		if (i) {
			const a = D(pts[i - 1][0]) + 8;
			const b = D(db) - 8;
			p.push(`<path d="M${a} ${AY - 8} Q${(a + b) / 2} ${AY - 46} ${b} ${AY - 8}" fill="none" stroke="${GAIN}" stroke-width="2"/>`);
			// arrowhead: two 10-unit wings at ±28° about the curve's end direction
			p.push(`<path d="M${b - 3.4} ${AY - 17.4} L${b} ${AY - 8} L${b - 9.7} ${AY - 10.4}" fill="none" stroke="${GAIN}" stroke-width="2"/>`);
			p.push(text((a + b) / 2, AY - 32, '×10', 16, GAIN, 'text-anchor="middle" font-weight="700"'));
		}
	});
	return `<svg viewBox="0 0 ${Wd} ${AY + 54}" width="100%" style="max-width:${Wd + 40}px;display:block" role="img" aria-label="The powers 1, 10, 100 and 1000 watts on two scales. On an ordinary watts scale the first three are crammed together at the left end. On a decibel scale they sit evenly spaced at 0, 10, 20 and 30 dB, each step a multiplication by ten.">${p.join('')}</svg>`;
}
