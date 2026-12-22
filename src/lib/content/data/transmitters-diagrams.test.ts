import { describe, it, expect } from 'vitest';
import { TX_DIAGRAMS, TX_KINDS, slotsOf, chainLabels, slotAccepts, diagramHtml, labelOf } from './transmitters-diagrams';

describe('transmitter block diagrams', () => {
	it('give every slot a reason, unique labels and decoys that fit nowhere', () => {
		for (const kind of TX_KINDS) {
			const s = TX_DIAGRAMS[kind];
			const labels = [...s.main, ...s.sides].map((b) => b.label);
			expect(new Set(labels).size, kind).toBe(labels.length);
			for (const slot of slotsOf(kind)) expect(s.reasons[slot.id], `${kind}/${slot.id}`).toBeTruthy();
			for (const d of s.decoys) expect(labels, `${kind} decoy ${d}`).not.toContain(d);
			for (const side of s.sides)
				expect(
					s.main.some((b) => b.id === side.attach),
					`${kind}/${side.id}`
				).toBe(true);
		}
	});

	it('follow the classic signal paths', () => {
		expect(chainLabels('cw')).toEqual(['Master oscillator', 'Buffer/driver', 'Power amplifier']);
		expect(chainLabels('ssb')).toEqual(['Microphone', 'Speech amplifier', 'Balanced modulator', 'Filter', 'Mixer', 'Linear amplifier']);
		expect(chainLabels('fm')).toEqual(['Microphone', 'Speech amplifier', 'Modulator', 'Oscillator', 'Frequency multiplier', 'Power amplifier']);
		expect(chainLabels('sdr-full').slice(1)).toEqual(['Speech amplifier', 'ADC', 'DSP', 'DDS', 'Band-pass filter', 'Linear amplifier']);
		// the only difference between the two SDR designs is the frequency converter
		expect(chainLabels('sdr-hybrid').filter((l) => !chainLabels('sdr-full').includes(l))).toEqual(['Frequency converter']);
		expect(labelOf('ssb', 'vfo')).toBe('VFO');
		expect(TX_DIAGRAMS.ssb.sides.find((x) => x.id === 'vfo')?.attach).toBe('mixer');
		expect(TX_DIAGRAMS.cw.sides.find((x) => x.id === 'key')?.attach).toBe('buffer');
	});

	it('accepts the SWR bridge and the low-pass filter swapped, but only as a pair', () => {
		expect(slotAccepts('station', 'swr', 'SWR bridge')).toBe(true);
		expect(slotAccepts('station', 'swr', 'Low-pass filter', { lpf: 'SWR bridge' })).toBe(true);
		expect(slotAccepts('station', 'lpf', 'SWR bridge', { swr: 'Low-pass filter' })).toBe(true);
		expect(
			slotAccepts('station', 'swr', 'Low-pass filter', {
				lpf: 'Low-pass filter'
			})
		).toBe(false);
		expect(slotAccepts('station', 'atu', 'Low-pass filter')).toBe(false);
		expect(slotAccepts('ssb', 'filter', 'Mixer', { mixer: 'Filter' })).toBe(false);
	});

	it('draws both layouts, with a question mark for a blanked block', () => {
		for (const kind of TX_KINDS) {
			const html = diagramHtml(kind);
			expect(html, kind).not.toMatch(/NaN|undefined/);
			expect(html.match(/<svg/g)).toHaveLength(2);
			expect(html.match(/role="img"/g)).toHaveLength(2);
		}
		const q = diagramHtml('ssb', { blank: 'mixer' });
		expect(q).toContain('>?</text>');
		expect(q).not.toContain('>Mixer<');
		expect(q).toContain('a box marked with a question mark');
	});
});
