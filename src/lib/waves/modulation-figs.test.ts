import { describe, it, expect } from 'vitest';
import { amEnvelopeFigSvg, fmFigSvg, ft8FigSvg, keyingFigSvg, modeSpectrumSvg, pskFigSvg, rttyFigSvg, type ModeKind } from './modulation-figs';

const KINDS: ModeKind[] = ['am', 'usb', 'lsb', 'fm', 'cw', 'rtty', 'ft8', 'psk31'];

describe('modulation figures', () => {
	const figs = {
		keying: keyingFigSvg(),
		am: amEnvelopeFigSvg(),
		fm: fmFigSvg(),
		rtty: rttyFigSvg(),
		ft8: ft8FigSvg(),
		psk: pskFigSvg(),
		keyingNarrow: keyingFigSvg({ narrow: true }),
		amNarrow: amEnvelopeFigSvg({ narrow: true }),
		fmNarrow: fmFigSvg({ narrow: true }),
		rttyNarrow: rttyFigSvg({ narrow: true }),
		ft8Narrow: ft8FigSvg({ narrow: true }),
		pskNarrow: pskFigSvg({ narrow: true }),
		usbSameScale: modeSpectrumSvg('usb', { span: [-5000, 5000, 1000] }),
		...Object.fromEntries(KINDS.map((k) => [`spectrum-${k}`, modeSpectrumSvg(k)]))
	};

	it('are accessible images with a description', () => {
		for (const [name, s] of Object.entries(figs)) {
			expect(s, name).toMatch(/^<svg [^>]*role="img"/);
			const label = /aria-label="([^"]+)"/.exec(s)?.[1] ?? '';
			expect(label.length, name).toBeGreaterThan(40);
		}
	});

	it('give the wide and narrow layouts of the same figure different marker ids', () => {
		const ids = (s: string) => [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
		const wide = ids(figs.am);
		for (const id of ids(figs.amNarrow)) expect(wide).not.toContain(id);
	});

	it('use bigger text in the narrow layouts (readable when a phone shrinks them to about 300 px)', () => {
		const sizes = (s: string) => [...s.matchAll(/font-size="([\d.]+)"/g)].map((m) => Number(m[1]));
		const width = (s: string) => Number(/viewBox="0 0 (\d+)/.exec(s)![1]);
		for (const k of ['keyingNarrow', 'amNarrow', 'fmNarrow', 'rttyNarrow', 'ft8Narrow', 'pskNarrow'] as const) {
			const s = figs[k];
			// rendered size on a 292 px wide figure
			const smallest = (Math.min(...sizes(s)) * 292) / width(s);
			expect(smallest, k).toBeGreaterThanOrEqual(10);
		}
	});

	it('contain no broken numbers', () => {
		for (const [name, s] of Object.entries(figs)) expect(s, name).not.toMatch(/NaN|undefined|Infinity/);
	});

	it('never name the mode in a quiz spectrum’s description', () => {
		for (const k of KINDS) {
			const label = /aria-label="([^"]+)"/.exec(modeSpectrumSvg(k))![1];
			expect(label).not.toMatch(/\b(AM|FM|SSB|USB|LSB|CW|RTTY|FT8|PSK)\b/);
		}
	});

	it('draw USB energy above the dial and LSB energy below it', () => {
		// the spectrum path's highest point (smallest y) sits right of the dial for USB, left for LSB
		const peakX = (s: string) => {
			const pts = [...s.matchAll(/[ML](\d+\.?\d*) (\d+\.?\d*)/g)].map((m) => [Number(m[1]), Number(m[2])]);
			return pts.reduce((a, b) => (b[1] < a[1] ? b : a))[0];
		};
		const dial = 22 + 0.5 * 338;
		expect(peakX(modeSpectrumSvg('usb'))).toBeGreaterThan(dial);
		expect(peakX(modeSpectrumSvg('lsb'))).toBeLessThan(dial);
	});
});
