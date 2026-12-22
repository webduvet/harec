import { describe, it, expect } from 'vitest';
import katex from 'katex';
import { spell, splitAbbr, lookupAbbr, annotateAbbrHtml, GLOSSARY, DUPLICATE_TERMS } from './glossary';
import { annotateTex, DUPLICATE_SYMBOLS } from './symbols';

const lessons = import.meta.glob('/src/lib/content/lessons/*.svelte', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('abbreviations', () => {
	it('highlights the letters that spell an abbreviation', () => {
		const hl = (a: string, f: string) => spell(a, f)!.filter((p) => p.hl).map((p) => p.text).join('');
		expect(hl('EMF', 'Electromotive force')).toBe('Emf');
		expect(hl('MUF', 'Maximum usable frequency')).toBe('Muf');
		expect(hl('kWh', 'Kilowatt-hour')).toBe('Kwh');
		expect(spell('XYZ', 'Electromotive force')).toBeNull();
	});

	it('finds abbreviations and Q-codes as whole words only', () => {
		const runs = splitAbbr('Sources of EMF on HF, not in HFX; my QTH');
		expect(runs.filter((r) => r.abbr).map((r) => r.abbr)).toEqual(['EMF', 'HF', 'QTH']);
		expect(runs.map((r) => r.text).join('')).toBe('Sources of EMF on HF, not in HFX; my QTH');
		expect(splitAbbr('two LEDs').find((r) => r.abbr)).toEqual({ text: 'LEDs', abbr: 'LED' });
		expect(splitAbbr('EI5ØHF').some((r) => r.abbr)).toBe(false);
	});

	it('adds tooltips to quiz HTML without touching tags or figures', () => {
		const out = annotateAbbrHtml('<b>HF</b> <svg aria-label="HF"><text>HF</text></svg> <abbr title="x">MUF</abbr>');
		expect(out.match(/<abbr title="High frequency/g)).toHaveLength(1);
		expect(out).toContain('<svg aria-label="HF"><text>HF</text></svg> <abbr title="x">MUF</abbr>');
	});

	it('every <Abbr t="…"> used in a lesson is defined', () => {
		for (const [path, src] of Object.entries(lessons)) {
			for (const m of src.matchAll(/<Abbr\s+t="([^"]+)"/g)) expect(lookupAbbr(m[1]), `${path}: ${m[1]}`).not.toBeNull();
		}
		expect(Object.keys(GLOSSARY).length).toBeGreaterThan(20);
	});

	it('defines each abbreviation and formula symbol only once (core + src/lib/content/terms/*)', () => {
		expect(DUPLICATE_TERMS).toEqual([]);
		expect(DUPLICATE_SYMBOLS).toEqual([]);
	});
});

describe('formula symbols', () => {
	it('wraps known symbols, including subscripts, Greek letters and \\text names', () => {
		const a = annotateTex('V_{\\text{terminal}} = E - I\\,r');
		expect(a.symbols.map((s) => s.sym)).toEqual(['V terminal', 'E', 'I', 'r']);
		expect(a.tex).toContain('\\htmlData{sym=0}{V_{\\text{terminal}}}');

		const muf = annotateTex('\\text{MUF} = \\frac{f_\\text{critical}}{\\cos\\theta_i}');
		expect(muf.symbols.map((s) => s.name)).toHaveLength(3);
		expect(muf.tex).toContain('\\cos\\htmlData');

		const rho = annotateTex('R = \\rho\\,\\frac{\\ell}{A}');
		expect(rho.symbols.map((s) => s.sym)).toEqual(['R', 'ρ (rho)', 'ℓ', 'A']);
	});

	it('repeats an index for a repeated symbol and leaves commands and unknown letters alone', () => {
		const a = annotateTex('V = I \\times R \\qquad I = \\frac{V}{R} \\qquad x^2');
		expect(a.symbols).toHaveLength(3);
		expect(a.tex.match(/sym=0/g)).toHaveLength(2);
		expect(a.tex).toContain('\\times');
		expect(a.tex).toContain('x^2');
	});

	it('lets a formula override a meaning', () => {
		const a = annotateTex('E = P \\times t', { E: { sym: 'E', name: 'Energy' } });
		expect(a.symbols[0].name).toBe('Energy');
	});

	it('every formula in the lessons renders without KaTeX errors', () => {
		for (const [path, src] of Object.entries(lessons)) {
			for (const m of src.matchAll(/<Formula[^>]*\stex=\{'((?:[^'\\]|\\.)*)'\}/g)) {
				const tex = m[1].replace(/\\\\/g, '\\');
				const { tex: annotated } = annotateTex(tex);
				const html = katex.renderToString(annotated, { throwOnError: true, strict: false, trust: (c) => c.command === '\\htmlData' });
				// formulas with their own symbols={…} may use letters that have no global meaning
				const tag = src.slice(m.index, src.indexOf('/>', m.index));
				if (!/\ssymbols=\{/.test(tag)) expect(html, `${path}: ${tex}`).toContain('data-sym');
			}
		}
	});
});
