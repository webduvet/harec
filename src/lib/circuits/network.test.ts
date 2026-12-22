import { describe, it, expect } from 'vitest';
import { parseOhms, R, S, P, req, collapsible, at, replaceAt, mergedName, explainGroup, drawNetwork, flatten, type Group } from './network';

describe('resistor networks', () => {
	it('computes series, parallel and mixed equivalent resistance', () => {
		expect(req(S(R('R1', 100), R('R2', 220)))).toBe(320);
		expect(req(P(R('R1', 12), R('R2', 24)))).toBeCloseTo(8);
		expect(req(P(R('R1', 30), R('R2', 60), R('R3', 60)))).toBeCloseTo(15);
		expect(req(S(R('R1', 150), P(S(R('R2', 100), R('R3', 200)), R('R4', 600))))).toBeCloseTo(350);
	});

	it('flattens nested groups of the same kind', () => {
		const n = flatten({ kind: 's', parts: [R('R1', 1), { kind: 's', parts: [R('R2', 2), R('R3', 3)] }] });
		expect(n.kind).toBe('s');
		expect((n as Group).parts).toHaveLength(3);
	});

	it('collapses innermost groups step by step down to one resistor', () => {
		let n = S(R('R1', 150), P(S(R('R2', 100), R('R3', 200)), R('R4', 600)));
		const steps: string[] = [];
		for (let i = 0; i < 5 && n.kind !== 'r'; i++) {
			const [path] = collapsible(n);
			const g = at(n, path) as Group;
			steps.push(explainGroup(g));
			n = replaceAt(n, path, { kind: 'r', name: mergedName(g), ohms: req(g), merged: true });
		}
		expect(n.kind).toBe('r');
		expect(req(n)).toBeCloseTo(350);
		expect(steps[0]).toContain('R2 + R3');
		expect(steps).toHaveLength(3);
	});

	it('names merged resistors from their parts', () => {
		expect(mergedName(P(R('R2', 1), R('R3', 1)) as Group)).toBe('R23');
		expect(mergedName(S(R('R1', 1), R('R2', 1), R('R3', 1), R('R4', 1)) as Group)).toBe('R1–4');
		const r23 = { kind: 'r' as const, name: 'R23', ohms: 50, merged: true };
		expect(mergedName(S(R('R1', 1), r23) as Group)).toBe('R1–3');
		expect(mergedName(S(R('R1', 1), r23, R('R4', 1)) as Group)).toBe('R1–4');
		expect(mergedName(P(R('R1', 1), R('R4', 1)) as Group)).toBe('R14');
	});

	it('draws a schematic with every resistor, the battery and clickable targets', () => {
		const n = S(R('R1', 8), P(R('R2', 12), R('R3', 24)));
		const svg = drawNetwork(n, { battery: 24, targets: ['1'] });
		expect(svg.startsWith('<svg')).toBe(true);
		for (const name of ['R1', 'R2', 'R3', '24 V', '12 Ω']) expect(svg).toContain(name);
		expect(svg).toContain('data-path="1"');
		expect(drawNetwork(n, { style: 'ansi' })).toContain('polyline');
	});

	it('parses resistance as people type it', () => {
		expect(parseOhms('470')).toBe(470);
		expect(parseOhms('4.7k')).toBe(4700);
		expect(parseOhms('4k7')).toBe(4700);
		expect(parseOhms('2R2')).toBeCloseTo(2.2);
		expect(parseOhms('1M')).toBe(1e6);
		expect(parseOhms('1,5 kΩ')).toBe(1500);
		expect(parseOhms('333.3 ohm')).toBeCloseTo(333.3);
		expect(parseOhms('12m')).toBeNull();
		expect(parseOhms('abc')).toBeNull();
	});
});
