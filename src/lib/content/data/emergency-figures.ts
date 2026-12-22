/** Static SVG figures for the emergency lesson and bank (strings for {@html}; colours follow the theme tokens). */

const INK = 'var(--ink, #1b2232)';
const INK2 = 'var(--ink-2, #475166)';
const MUTED = 'var(--muted, #6f778a)';
const LINE = 'var(--line-strong, #cbc2ad)';
const SURF = 'var(--surface, #fff)';
const S1 = 'var(--series, #257de0)';
const S2 = 'var(--series-2, #f47230)';
const OK = 'var(--ok, #1d8155)';
const BAD = 'var(--bad, #c03a28)';
const SANS = 'font-family="var(--font-sans, sans-serif)"';

const text = (x: number, y: number, s: string, o: { anchor?: string; size?: number; weight?: number; fill?: string; italic?: boolean } = {}) =>
	`<text x="${x}" y="${y}" text-anchor="${o.anchor ?? 'start'}" font-size="${o.size ?? 13}" font-weight="${o.weight ?? 600}" fill="${o.fill ?? INK2}"${o.italic ? ' font-style="italic"' : ''} ${SANS}>${s}</text>`;

// ── SOS keying ───────────────────────────────────────────────────────

/** dot = 1 unit on, dash = 3 units on. `gaps[i]` is the off time (units) after element i. */
const SOS = [1, 1, 1, 3, 3, 3, 1, 1, 1];

function keyRow(x0: number, y: number, u: number, h: number, gaps: number[], o: { fill: string; stroke?: string; dash?: string }): { svg: string; xs: number[]; end: number } {
	let x = x0;
	const xs: number[] = [];
	let svg = '';
	SOS.forEach((len, i) => {
		xs.push(x);
		svg += `<rect x="${x}" y="${y}" width="${len * u}" height="${h}" rx="2" fill="${o.fill}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="1.5"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
		x += len * u + (gaps[i] ?? 0) * u;
	});
	return { svg, xs, end: x };
}

/** Wide figures hide on phones and narrow ones show instead (see the lesson's .fig style). */
const figClass = (narrow: boolean) => (narrow ? 'fig-narrow' : 'fig-wide');

/**
 * SOS as one unbroken pattern, compared with the same letters sent with ordinary letter gaps.
 * `narrow`: a smaller drawing with larger text, for phones.
 */
export function sosSvg(narrow = false): string {
	const u = narrow ? 10 : 14;
	const x0 = narrow ? 12 : 20;
	const big = narrow ? 15 : 13;
	const small = narrow ? 13 : 11;
	const tight = [1, 1, 1, 1, 1, 1, 1, 1, 0];
	const loose = [1, 1, 3, 1, 1, 3, 1, 1, 0];
	// vertical layout: [title, bars, caption lines…] for each row, then the time axis
	const L = narrow
		? { t1: 22, bars1: 32, cap: [72, 89], t2: [122, 140], bars2: 150, gap: 176, gapText: 198, axis: 214, time: 230, H: 236 }
		: { t1: 26, bars1: 40, cap: [82], t2: [118], bars2: 132, gap: 162, gapText: 182, axis: 200, time: 212, H: 214 };
	const a = keyRow(x0, L.bars1, u, 22, tight, { fill: S1 });
	const b = keyRow(x0, L.bars2, u, 22, loose, { fill: 'none', stroke: MUTED, dash: '4 3' });
	// brackets under the two wide letter gaps
	const gapMark = (from: number, to: number) =>
		`<path d="M${from + 2} ${L.gap} v6 h${to - from - 4} v-6" fill="none" stroke="${INK2}" stroke-width="1.2"/>` +
		text((from + to) / 2, L.gapText, 'letter gap', { anchor: 'middle', size: small, fill: INK2 });
	const g1 = gapMark(b.xs[2] + u, b.xs[3]);
	const g2 = gapMark(b.xs[5] + 3 * u, b.xs[6]);
	const W = b.end + (narrow ? 20 : 30);
	const caption = narrow
		? text(x0, L.cap[0], 'short ×3 · long ×3 · short ×3,', { size: small, fill: INK2 }) + text(x0, L.cap[1], 'all with the same small gap', { size: small, fill: INK2 })
		: text(x0, L.cap[0], 'short ×3 · long ×3 · short ×3, all with the same small gap', { size: small, fill: INK2 });
	const wrongTitle = narrow
		? text(x0, L.t2[0], '✗ Not like this:', { size: big, weight: 700, fill: MUTED }) + text(x0, L.t2[1], 'three separate letters', { size: small, weight: 700, fill: MUTED })
		: text(x0, L.t2[0], '✗ Not like this: three separate letters', { weight: 700, fill: MUTED });
	return `<svg class="${figClass(narrow)}" viewBox="0 0 ${W} ${L.H}" width="100%" style="max-width:${W + 40}px" role="img" aria-label="Two keying patterns. Top: SOS sent the right way, three short, three long and three short pulses with equal small gaps, as one unbroken pattern. Bottom, dashed: the same pulses with wider gaps between the letters S, O and S, which is not how SOS is sent.">
${text(x0, L.t1, '✓ SOS: one unbroken pattern', { size: big, weight: 700, fill: INK })}
${a.svg}
${caption}
${wrongTitle}
${b.svg}
${g1}${g2}
<line x1="${x0}" y1="${L.axis}" x2="${W - 20}" y2="${L.axis}" stroke="${LINE}" stroke-width="1.2"/>
<path d="M${W - 20} ${L.axis} l-7 -4 v8 z" fill="${LINE}"/>
${text(W - 30, L.time, 'time', { anchor: 'end', size: small, fill: MUTED })}
</svg>`;
}

/** A small keying pattern for quiz choices: `letterGap` units between the letters (1 = unbroken). */
export function keyingChoiceSvg(kind: 'sos' | 'spaced' | 'oso' | 'even'): string {
	const u = 9;
	const lens = kind === 'oso' ? [3, 3, 3, 1, 1, 1, 3, 3, 3] : kind === 'even' ? [1, 3, 1, 3, 1, 3, 1, 3, 1] : SOS;
	const gaps = kind === 'spaced' ? [1, 1, 3, 1, 1, 3, 1, 1, 0] : [1, 1, 1, 1, 1, 1, 1, 1, 0];
	let x = 6;
	let bars = '';
	lens.forEach((len, i) => {
		bars += `<rect x="${x}" y="8" width="${len * u}" height="16" rx="2" fill="${S1}"/>`;
		x += len * u + gaps[i] * u;
	});
	const W = x + 6;
	const label = {
		sos: 'three short, three long, three short pulses, all with the same small gap',
		spaced: 'three short, three long, three short pulses, with wider gaps between the groups',
		oso: 'three long, three short, three long pulses',
		even: 'short and long pulses taking turns'
	}[kind];
	return `<svg viewBox="0 0 ${W} 32" width="${W}" style="max-width:100%;display:block" role="img" aria-label="Keying pattern: ${label}">${bars}</svg>`;
}

// ── normal day vs communication emergency ────────────────────────────

const house = (x: number, y: number, label: string) =>
	`<path d="M${x - 22} ${y} l22 -18 l22 18 v22 h-44 z" fill="${SURF}" stroke="${INK2}" stroke-width="1.6"/>` +
	`<rect x="${x - 6}" y="${y + 8}" width="12" height="14" fill="${LINE}"/>` +
	text(x, y + 40, label, { anchor: 'middle', size: 12, fill: INK });
const hq = (x: number, y: number, label: string) =>
	`<rect x="${x - 20}" y="${y - 20}" width="40" height="42" fill="${SURF}" stroke="${INK2}" stroke-width="1.6"/>` +
	[0, 1, 2].map((r) => `<rect x="${x - 13}" y="${y - 14 + r * 12}" width="8" height="6" fill="${LINE}"/><rect x="${x + 5}" y="${y - 14 + r * 12}" width="8" height="6" fill="${LINE}"/>`).join('') +
	text(x, y + 40, label, { anchor: 'middle', size: 12, fill: INK });
const mast = (x: number, y: number, broken: boolean) => {
	const c = broken ? MUTED : INK2;
	const d = broken ? ' stroke-dasharray="4 3"' : '';
	return (
		`<path d="M${x - 12} ${y + 22} L${x} ${y - 26} L${x + 12} ${y + 22} M${x - 8} ${y + 6} H${x + 8} M${x - 4} ${y - 10} H${x + 4}" fill="none" stroke="${c}" stroke-width="1.8"${d}/>` +
		(broken ? `<path d="M${x - 14} ${y - 22} l28 40 M${x + 14} ${y - 22} l-28 40" stroke="${BAD}" stroke-width="3"/>` : `<path d="M${x - 10} ${y - 30} q10 -8 20 0 M${x - 16} ${y - 36} q16 -12 32 0" fill="none" stroke="${c}" stroke-width="1.5"/>`)
	);
};
const station = (x: number, y: number) =>
	`<rect x="${x - 16}" y="${y - 6}" width="32" height="20" rx="3" fill="${SURF}" stroke="${S1}" stroke-width="1.8"/>` +
	`<circle cx="${x - 7}" cy="${y + 4}" r="3.5" fill="none" stroke="${S1}" stroke-width="1.4"/>` +
	`<line x1="${x + 2}" y1="${y + 1}" x2="${x + 11}" y2="${y + 1}" stroke="${S1}" stroke-width="1.4"/><line x1="${x + 2}" y1="${y + 7}" x2="${x + 11}" y2="${y + 7}" stroke="${S1}" stroke-width="1.4"/>` +
	`<line x1="${x + 10}" y1="${y - 6}" x2="${x + 10}" y2="${y - 26}" stroke="${S1}" stroke-width="1.8"/>`;

/**
 * Normal day (phone network) vs a communication emergency (network down, amateur radio link instead).
 * `narrow`: a tighter drawing, so the labels stay readable on phones.
 */
export function linksSvg(narrow = false): string {
	const W = narrow ? 340 : 460;
	const xa = 50;
	const xb = W - 50;
	const y1 = 70;
	const y2 = 250;
	// the radio wave fills the gap between the two stations in whole 16-unit ripples
	const from = xa + 84;
	const to = xb - 84;
	const ripples = Math.floor((to - from) / 16);
	return `<svg class="${figClass(narrow)}" viewBox="0 0 ${W} 312" width="100%" style="max-width:${W + 40}px" role="img" aria-label="Two rows. Normal day: a shelter and a headquarters talk through the phone network mast. Communication emergency: the mast is down and crossed out, so two amateur radio stations carry the messages instead, one at the shelter and one at the headquarters.">
${text(10, 20, 'Normal day', { weight: 800, fill: INK, size: 14 })}
${house(xa, y1, 'Shelter')}
${hq(xb, y1, 'HQ')}
${mast(W / 2, y1 - 2, false)}
<line x1="${xa + 28}" y1="${y1 + 8}" x2="${W / 2 - 18}" y2="${y1 + 8}" stroke="${INK2}" stroke-width="2"/>
<line x1="${W / 2 + 18}" y1="${y1 + 8}" x2="${xb - 26}" y2="${y1 + 8}" stroke="${INK2}" stroke-width="2"/>
${text(W / 2, y1 + 44, '✓ phone network', { anchor: 'middle', fill: OK, weight: 700 })}
<line x1="10" y1="128" x2="${W - 10}" y2="128" stroke="${LINE}" stroke-dasharray="3 4"/>
${text(10, 152, 'Communication emergency', { weight: 800, fill: INK, size: 14 })}
${house(xa, y2, 'Shelter')}
${hq(xb, y2, 'HQ')}
${mast(W / 2, y2 - 66, true)}
${text(W / 2 + 22, y2 - 62, '✗ network down', { fill: BAD, weight: 700, size: 12 })}
${station(xa + 62, y2 + 6)}
${station(xb - 62, y2 + 6)}
<line x1="${xa + 24}" y1="${y2 + 12}" x2="${xa + 44}" y2="${y2 + 12}" stroke="${S1}" stroke-width="2"/>
<line x1="${xb - 44}" y1="${y2 + 12}" x2="${xb - 24}" y2="${y2 + 12}" stroke="${S1}" stroke-width="2"/>
<path d="M${from + (to - from - ripples * 16) / 2} ${y2 - 4} q8 -10 16 0${' t16 0'.repeat(ripples - 1)}" fill="none" stroke="${S1}" stroke-width="2" stroke-dasharray="6 3"/>
${text(W / 2, y2 + 46, '✓ amateur radio link', { anchor: 'middle', fill: S1, weight: 700 })}
</svg>`;
}

// ── a net ────────────────────────────────────────────────────────────

/**
 * A star-shaped net: net control in the middle, five stations round it, one of them cleared to transmit.
 * `narrow`: a squarer drawing with larger text, for phones.
 */
export function netSvg(narrow = false): string {
	const W = narrow ? 360 : 460;
	const H = narrow ? 312 : 300;
	const cx = W / 2;
	const cy = narrow ? 180 : 150;
	const ry = narrow ? 125 : 118;
	const rx = narrow ? 116 : 118 * 1.45;
	const size = narrow ? 14 : 13;
	const charW = narrow ? 8.2 : 7.6;
	const names = ['Shelter', 'Hospital', 'Council HQ', 'Mobile unit', 'Relay station'];
	const active = 1;
	const parts: string[] = [];
	names.forEach((n, i) => {
		const a = ((-90 + i * 72) * Math.PI) / 180;
		const x = cx + rx * Math.cos(a);
		const y = cy + ry * Math.sin(a);
		const on = i === active;
		parts.push(
			`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${on ? S1 : MUTED}" stroke-width="${on ? 2.5 : 1.5}"${on ? '' : ' stroke-dasharray="5 4"'}/>`
		);
		const w = n.length * charW + 18;
		parts.push(`<rect x="${x - w / 2}" y="${y - 15}" width="${w}" height="30" rx="15" fill="${SURF}" stroke="${on ? S1 : LINE}" stroke-width="${on ? 2.2 : 1.5}"/>`);
		parts.push(text(x, y + 5, n, { anchor: 'middle', size, fill: on ? INK : INK2, weight: on ? 700 : 600 }));
		if (on) parts.push(text(x, y + (narrow ? 34 : 30), 'transmitting now', { anchor: 'middle', size: narrow ? 13 : 11, fill: S1, weight: 700 }));
	});
	return `<svg class="${figClass(narrow)}" viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W + 40}px" role="img" aria-label="A net drawn as a star. Net control is in the middle, joined to five stations: shelter, hospital, council headquarters, mobile unit and relay station. Net control has cleared the hospital to transmit; the other four are standing by, drawn dashed.">
${parts.join('\n')}
<circle cx="${cx}" cy="${cy}" r="${narrow ? 46 : 44}" fill="${SURF}" stroke="${S2}" stroke-width="2.5"/>
${text(cx, cy - 4, 'Net control', { anchor: 'middle', fill: INK, weight: 800, size: narrow ? 15 : 13 })}
${text(cx, cy + 14, '(NCS)', { anchor: 'middle', fill: INK2, size: narrow ? 13 : 12 })}
</svg>`;
}
