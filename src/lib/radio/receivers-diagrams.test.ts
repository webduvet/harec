import { describe, it, expect } from 'vitest';
import { diagramHtml, diagramSvg, slots, type DiagramKind } from './receivers-diagrams';

const KINDS: DiagramKind[] = ['superhet', 'am', 'double', 'ssb', 'fm', 'direct', 'hybrid'];

describe('receiver block diagrams', () => {
	it('draws every kind in both layouts, with a description and no broken numbers', () => {
		for (const k of KINDS)
			for (const layout of ['row', 'column'] as const) {
				const svg = diagramSvg(k, layout);
				expect(svg, `${k} ${layout}`).toMatch(/^<svg viewBox="0 0 \d+(\.\d+)? \d+(\.\d+)?"/);
				expect(svg).toContain('role="img"');
				expect(svg).not.toMatch(/NaN|undefined|Infinity/);
			}
	});

	it('blanks one box without giving the answer away', () => {
		const svg = diagramSvg('superhet', 'row', { blank: 'ifamp' });
		expect(svg).toContain('rxd-blank');
		expect(svg).toContain('a box marked with a question mark');
		// the IF amplifier's label is gone, the IF filter's is still there
		expect(svg).not.toMatch(/>amplifier<\/text>.*>amplifier<\/text>.*>amplifier<\/text>/);
		expect(svg).toContain('IF filter');
		const sdr = diagramSvg('direct', 'column', { blank: 'adc' });
		expect(sdr).not.toContain('>ADC<');
	});

	it('lists slots and refuses to blank a box the diagram does not have', () => {
		expect(slots('superhet')).toEqual(['rf', 'mixer', 'filter', 'ifamp', 'det', 'af', 'lo']);
		expect(() => diagramHtml('fm', { blank: 'pd' })).toThrow();
		expect(() => diagramHtml('direct', { blank: 'lo' })).toThrow();
	});

	it('leaves out the AGC loop and S-meter on request', () => {
		for (const k of ['ssb', 'fm'] as const) {
			expect(diagramSvg(k, 'row')).toContain('>AGC<');
			const plain = diagramHtml(k, { controls: false });
			expect(plain).not.toContain('>AGC<');
			expect(plain).not.toContain('S-meter');
			expect(plain).not.toMatch(/NaN|undefined/);
		}
	});

	it('wraps both layouts with their own styles', () => {
		const html = diagramHtml('fm');
		expect(html).toContain('rxd-row');
		expect(html).toContain('rxd-column');
		expect(html).toContain('<style>');
		expect(html).toContain('S-meter');
		expect(html).toContain('Limiter');
	});
});
