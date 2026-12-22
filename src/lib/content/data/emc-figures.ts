/** Static SVG figures for the EMC lesson (strings for {@html}; colours follow the theme tokens). All drawings are original. */

const INK = 'var(--ink, #1b2232)';
const INK2 = 'var(--ink-2, #475166)';
const MUTED = 'var(--muted, #6f778a)';
const LINE = 'var(--line-strong, #cbc2ad)';
const SURF = 'var(--surface, #fff)';
const SURF3 = 'var(--surface-3, #ece5d6)';
const BAD = 'var(--bad, #c03a28)';
const OK = 'var(--ok, #1d8155)';
const S1 = 'var(--series, #257de0)';
const S2 = 'var(--series-2, #f47230)';
const SANS = 'font-family="var(--font-sans, sans-serif)"';

type T = { anchor?: string; size?: number; weight?: number; fill?: string };
const text = (x: number, y: number, s: string, o: T = {}) =>
	`<text x="${x}" y="${y}" text-anchor="${o.anchor ?? 'start'}" font-size="${o.size ?? 12}" font-weight="${o.weight ?? 600}" fill="${o.fill ?? INK2}" ${SANS}>${s}</text>`;
const box = (x: number, y: number, w: number, h: number, lines: string[], o: { stroke?: string; fill?: string; ink?: string; size?: number } = {}) => {
	const size = o.size ?? 12;
	const y0 = y + h / 2 - ((lines.length - 1) * (size + 2)) / 2 + size / 3;
	return (
		`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${o.fill ?? SURF}" stroke="${o.stroke ?? LINE}" stroke-width="${o.stroke ? 2 : 1.5}"/>` +
		lines.map((l, i) => text(x + w / 2, y0 + i * (size + 2), l, { anchor: 'middle', size, fill: o.ink ?? INK })).join('')
	);
};
const arrowDefs = (id: string, ...cols: [string, string][]) =>
	`<defs>${cols
		.map(
			([k, c]) =>
				`<marker id="${id}-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`
		)
		.join('')}</defs>`;
/** A wavy line from (x1,y1) to (x2,y2): a radio wave on its way. */
function wave(x1: number, y1: number, x2: number, y2: number, amp = 4, period = 14): string {
	const dx = x2 - x1;
	const dy = y2 - y1;
	const len = Math.hypot(dx, dy);
	const ux = dx / len;
	const uy = dy / len;
	const n = Math.round(len / 2);
	let d = '';
	for (let i = 0; i <= n; i++) {
		const s = (i / n) * len;
		const fade = Math.min(1, s / 10, (len - s) / 14);
		const o = amp * fade * Math.sin((2 * Math.PI * s) / period);
		d += `${i ? 'L' : 'M'}${(x1 + ux * s - uy * o).toFixed(1)} ${(y1 + uy * s + ux * o).toFixed(1)}`;
	}
	return d;
}
const badge = (x: number, y: number, n: number, c: string) =>
	`<circle cx="${x}" cy="${y}" r="9" fill="${c}"/>${text(x, y + 4, String(n), { anchor: 'middle', size: 11, weight: 800, fill: SURF })}`;

/** F1: your station as the source of interference (left) and as its victim (right). */
export function twoWaySvg(): string {
	const sx = 230;
	const sy = 92;
	const victims = ['next door’s alarm', 'garden light', 'hi-fi speakers'];
	const sources = ['LED lamp', 'solar inverter', 'cheap phone charger'];
	const ys = [44, 104, 164];
	return `<svg viewBox="0 0 560 214" width="100%" style="max-width:600px;display:block" role="img" aria-label="Your station in the middle. Orange dashed arrows go out from it to next door's alarm, a garden light and hi-fi speakers: your signal upsets them. Blue arrows come in to it from an LED lamp, a solar inverter and a cheap phone charger: their noise upsets you.">
${arrowDefs('emc-tw', ['o', S2], ['b', S1])}
${text(85, 22, 'your signal upsets them', { anchor: 'middle', fill: S2, weight: 700 })}
${text(475, 22, 'their noise upsets you', { anchor: 'middle', fill: S1, weight: 700 })}
${victims.map((v, i) => box(10, ys[i], 150, 32, [v])).join('')}
${sources.map((v, i) => box(400, ys[i], 150, 32, [v])).join('')}
${ys.map((y, i) => `<line x1="${sx}" y1="${sy + 12 + i * 18}" x2="164" y2="${y + 16}" stroke="${S2}" stroke-width="2.2" stroke-dasharray="6 4" marker-end="url(#emc-tw-o)"/>`).join('')}
${ys.map((y, i) => `<line x1="396" y1="${y + 16}" x2="${sx + 104}" y2="${sy + 12 + i * 18}" stroke="${S1}" stroke-width="2.2" marker-end="url(#emc-tw-b)"/>`).join('')}
<line x1="${sx + 50}" y1="${sy}" x2="${sx + 50}" y2="${sy - 50}" stroke="${INK2}" stroke-width="2.5"/>
<line x1="${sx + 26}" y1="${sy - 50}" x2="${sx + 74}" y2="${sy - 50}" stroke="${INK2}" stroke-width="2.5"/>
${box(sx, sy, 100, 60, ['your', 'station'], { stroke: INK2, size: 13 })}
</svg>`;
}

/** F2: four ways your signal gets into a neighbour's equipment. */
export function routesSvg(): string {
	const g = 250;
	const legend = [
		['Antenna input: the TV’s rooftop aerial', 'radiated'],
		['Leads: speaker wires act as antennas', 'radiated'],
		['Conducted: from your rig along the mains', 'conducted'],
		['Direct: into the circuit board', 'radiated']
	];
	return `<svg viewBox="0 0 560 330" width="100%" style="max-width:600px;display:block" role="img" aria-label="Your house, with the rig inside and its antenna outside, next to a neighbour's house. Four numbered paths: 1, a radio wave into the TV's rooftop aerial (antenna input). 2, a wave picked up by long speaker leads. 3, RF from your rig conducted along the shared mains wiring into their house. 4, a wave reaching an alarm's circuit board directly.">
${arrowDefs('emc-rt', ['b', S1], ['o', S2])}
<line x1="0" y1="${g}" x2="560" y2="${g}" stroke="${LINE}" stroke-width="2"/>
<line x1="50" y1="${g}" x2="50" y2="84" stroke="${INK2}" stroke-width="3"/>
<line x1="14" y1="84" x2="86" y2="84" stroke="${INK}" stroke-width="2.5"/>
<circle cx="50" cy="84" r="3.5" fill="${INK}"/>
${text(50, 70, 'your antenna', { anchor: 'middle', fill: INK })}
<path d="M210 ${g} V130 L365 80 L530 130 V${g}" fill="${SURF}" stroke="${INK2}" stroke-width="2"/>
<line x1="450" y1="106" x2="450" y2="62" stroke="${INK2}" stroke-width="2"/>
<line x1="430" y1="62" x2="472" y2="62" stroke="${INK2}" stroke-width="2"/>
${[434, 448, 462].map((x) => `<line x1="${x}" y1="54" x2="${x}" y2="70" stroke="${INK2}" stroke-width="2"/>`).join('')}
<line x1="450" y1="108" x2="450" y2="180" stroke="${INK2}" stroke-width="1.5" stroke-dasharray="3 2"/>
${box(420, 180, 60, 40, ['TV'])}
<rect x="300" y="140" width="48" height="32" rx="3" fill="${SURF3}" stroke="${INK2}" stroke-width="1.5"/>
<path d="M306 150h14v8h10M306 164h22M336 148v18" fill="none" stroke="${OK}" stroke-width="1.6"/>
${text(324, 186, 'alarm', { anchor: 'middle', size: 11 })}
${box(228, 202, 46, 28, ['hi-fi'], { size: 11 })}
<path d="M274 210 C300 196, 312 232, 338 214" fill="none" stroke="${INK2}" stroke-width="1.6"/>
<rect x="338" y="198" width="18" height="34" rx="2" fill="${SURF}" stroke="${INK2}" stroke-width="1.5"/>
<circle cx="347" cy="218" r="5" fill="none" stroke="${INK2}" stroke-width="1.3"/>
<rect x="498" y="232" width="14" height="14" rx="2" fill="${SURF}" stroke="${INK2}" stroke-width="1.5"/>
<path d="M64 ${g} V178 L114 152 L164 178 V${g}" fill="${SURF}" stroke="${INK2}" stroke-width="2"/>
${text(114, 194, 'your house', { anchor: 'middle', size: 11, fill: MUTED })}
<line x1="98" y1="218" x2="50" y2="218" stroke="${INK}" stroke-width="2.5"/>
${box(98, 206, 34, 22, ['rig'], { size: 11 })}
<path d="M115 228 V${g - 6}" fill="none" stroke="${INK2}" stroke-width="1.6"/>
<line x1="115" y1="${g - 6}" x2="498" y2="${g - 6}" stroke="${INK2}" stroke-width="1.6"/>
${text(170, g + 14, 'shared mains wiring', { size: 11, fill: MUTED })}
<path d="${wave(92, 80, 424, 62)}" fill="none" stroke="${S1}" stroke-width="2" marker-end="url(#emc-rt-b)"/>
<path d="${wave(92, 112, 296, 208)}" fill="none" stroke="${S1}" stroke-width="2" marker-end="url(#emc-rt-b)"/>
<path d="${wave(92, 96, 294, 150)}" fill="none" stroke="${S1}" stroke-width="2" marker-end="url(#emc-rt-b)"/>
<line x1="118" y1="${g - 6}" x2="420" y2="${g - 6}" stroke="${S2}" stroke-width="3" stroke-dasharray="7 4" marker-end="url(#emc-rt-o)"/>
${badge(412, 46, 1, S1)}${badge(292, 224, 2, S1)}${badge(186, g - 20, 3, S2)}${badge(290, 134, 4, S1)}
${legend
	.map(([t, kind], i) => {
		const x = i % 2 ? 290 : 10;
		const y = 284 + Math.floor(i / 2) * 26;
		return badge(x + 9, y - 4, i + 1, kind === 'conducted' ? S2 : S1) + text(x + 24, y, t, { size: 11.5, fill: INK });
	})
	.join('')}
</svg>`;
}

/** F3: breakthrough vs spurious emission, as two small spectra 0–120 MHz. */
export function causeSvg(): string {
	const panel = (px: number, title: string, spur: boolean, cap: [string, string]) => {
		const x0 = px + 18;
		const x1 = px + 258;
		const X = (f: number) => x0 + (f / 120) * (x1 - x0);
		const base = 170;
		return `
<rect x="${px}" y="0" width="272" height="236" rx="8" fill="${SURF}" stroke="${LINE}"/>
${text(px + 136, 22, title, { anchor: 'middle', size: 14, weight: 800, fill: spur ? BAD : INK })}
<rect x="${X(87.5)}" y="44" width="${X(108) - X(87.5)}" height="${base - 44}" fill="${SURF3}"/>
${text(X(97.75), 58, 'FM radio', { anchor: 'middle', size: 10.5, fill: MUTED })}
<line x1="${X(106)}" y1="66" x2="${X(106)}" y2="${base}" stroke="${MUTED}" stroke-width="1.5" stroke-dasharray="3 3"/>
<line x1="${x0}" y1="${base}" x2="${x1}" y2="${base}" stroke="${INK2}" stroke-width="1.5"/>
${[0, 40, 80, 120].map((f) => text(X(f), base + 14, String(f), { anchor: 'middle', size: 10, fill: MUTED })).join('')}
${text(x1, base + 28, 'MHz', { anchor: 'end', size: 10, fill: MUTED })}
<line x1="${X(21.2)}" y1="${base}" x2="${X(21.2)}" y2="52" stroke="${S1}" stroke-width="4"/>
${text(X(21.2) + 6, 60, 'you, 21.2 MHz', { size: 11, fill: S1 })}
${spur ? `<line x1="${X(106)}" y1="${base}" x2="${X(106)}" y2="128" stroke="${S2}" stroke-width="3" stroke-dasharray="4 3"/>${text(X(106) - 4, 122, '5 × 21.2 = 106.0', { anchor: 'end', size: 11, fill: S2, weight: 700 })}` : `${text(X(106) - 4, 150, 'nothing here', { anchor: 'end', size: 11, fill: MUTED })}`}
${text(px + 136, 214, cap[0], { anchor: 'middle', size: 11.5, fill: INK })}
${text(px + 136, 229, cap[1], { anchor: 'middle', size: 11.5, fill: INK })}`;
	};
	return `<svg viewBox="0 0 560 238" width="100%" style="max-width:600px;display:block" role="img" aria-label="Two spectra from 0 to 120 megahertz with your signal at 21.2 megahertz and an FM radio listening at 106 megahertz. Breakthrough: nothing from you at 106; the radio reacts to your 21.2 megahertz signal. Spurious emission: a small orange spike at 106.0, which is 5 times 21.2; a real signal on the radio's own frequency.">
${panel(0, 'Breakthrough', false, ['Nothing from you at 106 MHz:', 'the radio can’t cope with 21.2 MHz'])}
${panel(288, 'Spurious emission', true, ['A real signal from you', 'right on the radio’s frequency'])}
</svg>`;
}

/** F5: where the EMC parts go in an HF and a VHF station. */
export function stationSvg(): string {
	const y1 = 70;
	const h = 46;
	const w = 86;
	const gap = 20;
	const xs = [8, 8 + (w + gap), 8 + 2 * (w + gap), 8 + 3 * (w + gap), 8 + 4 * (w + gap), 8 + 5 * (w + gap)];
	const hf: [string[], boolean][] = [
		[['transceiver'], false],
		[['SWR meter'], false],
		[['low-pass', 'filter 30 MHz'], true],
		[['antenna', 'tuner'], false],
		[['choke + earth', 'at house entry'], true],
		[['balun'], true]
	];
	const emc = { stroke: S2, fill: 'color-mix(in srgb, var(--series-2, #f47230) 14%, transparent)' };
	const arrows = (y: number, n: number, xx: number[]) =>
		Array.from({ length: n }, (_, i) => `<line x1="${xx[i] + w}" y1="${y + h / 2}" x2="${xx[i + 1] - 3}" y2="${y + h / 2}" stroke="${INK2}" stroke-width="2" marker-end="url(#emc-st-k)"/>`).join('');
	const bx = xs[5] + w / 2;
	const y2 = 176;
	const vx = [8, 8 + (w + gap) * 1.3];
	return `<svg viewBox="0 0 650 236" width="100%" style="max-width:660px;display:block" role="img" aria-label="An HF station line-up: transceiver, SWR meter, low-pass filter with a 30 megahertz cut-off, antenna tuner, a choke and earth where the coax enters the house, then a balun at the dipole. A VHF line-up: 2 metre transceiver, band-pass filter for 144 to 146 megahertz, antenna. The EMC parts are outlined in orange.">
${arrowDefs('emc-st', ['k', INK2])}
${text(8, 18, 'HF station', { weight: 800, fill: INK, size: 13 })}
${hf.map(([l, e], i) => box(xs[i], y1, w, h, l, e ? { ...emc, size: 11.5 } : { size: 11.5 })).join('')}
${arrows(y1, 5, xs)}
<line x1="${bx}" y1="${y1}" x2="${bx}" y2="34" stroke="${INK2}" stroke-width="1.5"/>
<line x1="${bx - 56}" y1="34" x2="${bx + 40}" y2="34" stroke="${INK}" stroke-width="2.5"/>
${text(bx - 8, 26, 'dipole', { anchor: 'middle', size: 11.5 })}
${text(xs[4] + w / 2, y1 + h + 16, 'coax', { anchor: 'middle', size: 10.5, fill: MUTED })}
${text(8, y2 - 26, 'VHF station', { weight: 800, fill: INK, size: 13 })}
${box(vx[0], y2 - 18, w + 20, h, ['2 m transceiver'], { size: 11.5 })}
${box(vx[1], y2 - 18, w + 34, h, ['band-pass filter', '144–146 MHz'], { ...emc, size: 11.5 })}
<line x1="${vx[0] + w + 20}" y1="${y2 + 5}" x2="${vx[1] - 3}" y2="${y2 + 5}" stroke="${INK2}" stroke-width="2" marker-end="url(#emc-st-k)"/>
<line x1="${vx[1] + w + 34}" y1="${y2 + 5}" x2="${vx[1] + w + 70}" y2="${y2 + 5}" stroke="${INK2}" stroke-width="2"/>
<line x1="${vx[1] + w + 70}" y1="${y2 + 5}" x2="${vx[1] + w + 70}" y2="${y2 - 40}" stroke="${INK}" stroke-width="2.5"/>
${text(vx[1] + w + 78, y2 - 30, 'antenna', { size: 11.5 })}
<rect x="430" y="${y2 - 14}" width="18" height="14" rx="3" fill="${emc.fill}" stroke="${S2}" stroke-width="2"/>
${text(456, y2 - 3, 'added to cut interference', { size: 11.5, fill: INK })}
${text(456, y2 + 14, '(the parts this chapter is about)', { size: 10.5, fill: MUTED })}
</svg>`;
}
