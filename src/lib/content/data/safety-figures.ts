/** Static SVG figures for the safety lesson (strings for {@html}; colours follow the theme tokens). */

const INK = 'var(--ink, #1b2232)';
const INK2 = 'var(--ink-2, #475166)';
const MUTED = 'var(--muted, #6f778a)';
const LINE = 'var(--line-strong, #cbc2ad)';
const SURF = 'var(--surface, #fff)';
const BAD = 'var(--bad, #c03a28)';
const BADSOFT = 'var(--bad-soft, #fbe2dc)';
const OK = 'var(--ok, #1d8155)';
const OKSOFT = 'var(--ok-soft, #daf1e5)';
const S1 = 'var(--series, #257de0)';
const S2 = 'var(--series-2, #f47230)';
const SANS = 'font-family="var(--font-sans, sans-serif)"';
const MONO = 'font-family="var(--font-mono, monospace)"';

const text = (x: number, y: number, s: string, o: { anchor?: string; size?: number; weight?: number; fill?: string; mono?: boolean } = {}) =>
	`<text x="${x}" y="${y}" text-anchor="${o.anchor ?? 'start'}" font-size="${o.size ?? 12}" font-weight="${o.weight ?? 600}" fill="${o.fill ?? INK2}" ${o.mono ? MONO : SANS}>${s}</text>`;

/** Side view: a guyed mast of height H, the guy-anchor band, the fall circle and the 2 H clearance. */
export function mastSvg(): string {
	const g = 196; // ground
	const x0 = 150; // mast foot
	const H = 150; // px for the mast height
	const top = g - H;
	const ax = x0 + 0.7 * H;
	const pole = x0 + 2 * H;
	return `<svg viewBox="0 0 520 252" width="100%" style="max-width:560px;display:block" role="img" aria-label="Side view of a mast of height H. Its guy rope is anchored 0.6 to 0.8 times H from the base. If the mast fell it would reach a distance H, so power lines, people and buildings must be at least twice H away.">
<defs><marker id="sf-ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${INK2}"/></marker></defs>
<rect x="${x0 + 0.6 * H}" y="${g - 5}" width="${0.2 * H}" height="10" fill="${OKSOFT}" stroke="${OK}" stroke-width="1"/>
<line x1="10" y1="${g}" x2="510" y2="${g}" stroke="${LINE}" stroke-width="2"/>
<path d="M${x0} ${top} A${H} ${H} 0 0 1 ${x0 + H} ${g}" fill="none" stroke="${S2}" stroke-width="2" stroke-dasharray="7 5"/>
${text(x0 + 0.78 * H, top + 0.22 * H, 'if it falls,', { fill: S2 })}
${text(x0 + 0.78 * H, top + 0.22 * H + 15, 'it reaches H', { fill: S2 })}
<line x1="${x0}" y1="${g}" x2="${x0}" y2="${top}" stroke="${INK}" stroke-width="4"/>
<line x1="${x0 - 14}" y1="${top}" x2="${x0 + 14}" y2="${top}" stroke="${INK}" stroke-width="2"/>
<line x1="${x0}" y1="${top + 6}" x2="${ax}" y2="${g}" stroke="${S1}" stroke-width="2"/>
<line x1="${x0}" y1="${top + 6}" x2="${x0 - 0.7 * H}" y2="${g}" stroke="${S1}" stroke-width="2"/>
${text(x0 + 0.34 * H + 6, g - 0.5 * H, 'guy rope', { fill: S1 })}
<line x1="${x0 - 0.7 * H - 16}" y1="${g}" x2="${x0 - 0.7 * H - 16}" y2="${top}" stroke="${INK2}" stroke-width="1.2" marker-start="url(#sf-ah)" marker-end="url(#sf-ah)"/>
${text(x0 - 0.7 * H - 22, g - H / 2 + 5, 'H', { anchor: 'end', size: 15, weight: 800, fill: INK })}
${text(x0 + 0.7 * H, g + 20, 'anchor: 0.6 H to 0.8 H', { anchor: 'middle', fill: OK })}
<line x1="${pole}" y1="${g}" x2="${pole}" y2="${g - 110}" stroke="${INK2}" stroke-width="5"/>
<line x1="${pole - 18}" y1="${g - 104}" x2="${pole + 18}" y2="${g - 104}" stroke="${INK2}" stroke-width="3"/>
<path d="M${pole - 18} ${g - 100} Q ${pole + 60} ${g - 80} 512 ${g - 96}" fill="none" stroke="${INK2}" stroke-width="1.5"/>
<path d="M${pole + 18} ${g - 100} Q ${pole + 70} ${g - 84} 512 ${g - 88}" fill="none" stroke="${INK2}" stroke-width="1.5"/>
${text(pole, g - 118, 'power line', { anchor: 'middle', fill: INK })}
<line x1="${x0}" y1="${g + 34}" x2="${pole}" y2="${g + 34}" stroke="${BAD}" stroke-width="1.5" marker-start="url(#sf-ah)" marker-end="url(#sf-ah)"/>
${text((x0 + pole) / 2, g + 52, 'at least 2 H to power lines, people and buildings', { anchor: 'middle', fill: BAD, weight: 700 })}
</svg>`;
}

/** Distance from a half-wave dipole, in wavelengths: reactive near field, radiating near field, far field. */
export function zonesSvg(): string {
	const x0 = 40;
	const px = 300; // px per wavelength
	const X = (l: number) => x0 + l * px;
	const y = 40;
	const h = 40;
	return `<svg viewBox="0 0 600 150" width="100%" style="max-width:620px;display:block" role="img" aria-label="Distance from a half-wave dipole. Reactive near field: up to a quarter to a half of a wavelength. Radiating near field: up to about one wavelength. Far field: beyond. For a 40 metre band dipole that is about 10 to 20 metres, then about 40 metres.">
<defs><linearGradient id="sf-fade" x1="0" x2="1"><stop offset="0" stop-color="${BADSOFT}"/><stop offset="1" stop-color="${SURF}"/></linearGradient></defs>
<rect x="${X(0)}" y="${y}" width="${X(0.25) - X(0)}" height="${h}" fill="${BADSOFT}" stroke="${LINE}"/>
<rect x="${X(0.25)}" y="${y}" width="${X(0.5) - X(0.25)}" height="${h}" fill="url(#sf-fade)" stroke="${LINE}"/>
<rect x="${X(0.5)}" y="${y}" width="${X(1) - X(0.5)}" height="${h}" fill="${SURF}" stroke="${LINE}" stroke-dasharray="4 3"/>
<rect x="${X(1)}" y="${y}" width="${590 - X(1)}" height="${h}" fill="${SURF}" stroke="${LINE}"/>
<circle cx="${x0}" cy="${y + h / 2}" r="7" fill="${INK}"/>
${text(x0, y - 8, 'antenna', { anchor: 'middle', fill: INK })}
${text(X(0.22), y + 17, 'reactive', { anchor: 'middle', fill: BAD, weight: 700 })}
${text(X(0.22), y + 31, 'near field', { anchor: 'middle', fill: BAD, weight: 700 })}
${text(X(0.75), y + 17, 'radiating', { anchor: 'middle', fill: S2, weight: 700 })}
${text(X(0.75), y + 31, 'near field', { anchor: 'middle', fill: S2, weight: 700 })}
${text((X(1) + 590) / 2, y + 25, 'far field', { anchor: 'middle', fill: S1, weight: 700 })}
${[0.25, 0.5, 1].map((l) => `<line x1="${X(l)}" y1="${y + h}" x2="${X(l)}" y2="${y + h + 6}" stroke="${MUTED}"/>`).join('')}
${text(X(0.25), y + h + 19, '¼ λ', { anchor: 'middle', fill: MUTED, size: 11.5 })}
${text(X(0.5), y + h + 19, '½ λ', { anchor: 'middle', fill: MUTED, size: 11.5 })}
${text(X(1), y + h + 19, '1 λ', { anchor: 'middle', fill: MUTED, size: 11.5 })}
${text(X(0.25), y + h + 36, '40 m band: ≈ 10 m', { anchor: 'middle', size: 10.5, fill: MUTED })}
${text(X(0.5), y + h + 50, '≈ 20 m', { anchor: 'middle', size: 10.5, fill: MUTED })}
${text(X(1), y + h + 36, '≈ 40 m', { anchor: 'middle', size: 10.5, fill: MUTED })}
${text(X(0.12), y + h + 64, 'strong, lumpy, hard to predict', { anchor: 'start', size: 10.5, fill: BAD })}
${text(590, y + h + 64, 'field halves each time the distance doubles', { anchor: 'end', size: 10.5, fill: S1 })}
</svg>`;
}

