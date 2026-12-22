import { describe, it, expect } from 'vitest';
import { CASES, OPENING, TOOLS, TOOL_ORDER, CAUSE_ORDER, type Tool } from './emc-cases';
import { HARMONIC_HITS, SERVICES, serviceAt } from './emc-services';
import { bandAt } from './bands';
import bank from '../../quiz/bank/emc';
import { instantiate } from '../../quiz/instantiate';

describe('EMC detective cases', () => {
	it('are complete and self-consistent', () => {
		const ids = new Set(CASES.map((c) => c.id));
		expect(ids.size).toBe(CASES.length);
		for (const id of OPENING) expect(ids.has(id), id).toBe(true);
		for (const c of CASES) {
			expect(CAUSE_ORDER).toContain(c.cause);
			expect(c.clues).toHaveLength(3);
			expect(c.good.length, c.id).toBeGreaterThan(0);
			expect(Object.keys(c.why).length, `${c.id} needs 3+ clearly wrong fixes`).toBeGreaterThanOrEqual(3);
		}
	});

	it('sort every tool into exactly one of good, wrong or partly, so the widget always has a fitting reply', () => {
		for (const c of CASES)
			for (const t of TOOL_ORDER) {
				const groups = [c.good.includes(t), t in c.why, t in c.partly].filter(Boolean).length;
				expect(groups, `${c.id}: ${t}`).toBe(1);
			}
	});

	it('cover every cause, and the opening four are one of each', () => {
		for (const cause of CAUSE_ORDER) expect(CASES.some((c) => c.cause === cause), cause).toBe(true);
		const opening = OPENING.map((id) => CASES.find((c) => c.id === id)!.cause);
		expect(new Set(opening).size).toBe(4);
	});

	it('never offer a tool that partly helps as a wrong answer in the cure question', () => {
		const q = bank.find((d) => d.id === 'em-cure')!;
		for (let seed = 1; seed <= 400; seed++) {
			const inst = instantiate(q, seed * 7919, 'practice');
			if (inst.type !== 'mc') throw new Error('mc expected');
			const c = CASES.find((x) => inst.prompt.startsWith(x.story))!;
			const partly = (Object.keys(c.partly) as Tool[]).map((t) => TOOLS[t]);
			for (const choice of inst.choices.filter((_, i) => i !== inst.correct)) expect(partly, `${c.id} seed ${seed}`).not.toContain(choice);
			expect(c.good.map((t) => TOOLS[t])).toContain(inst.choices[inst.correct]);
		}
	});
});

describe('harmonics that hit other services', () => {
	it('start in an amateur band and land inside a named service', () => {
		for (const h of HARMONIC_HITS) {
			expect(bandAt(h.f), `${h.f} MHz`).not.toBeNull();
			expect(serviceAt(h.f * h.n), `${h.n} × ${h.f}`).not.toBeNull();
		}
	});

	it('the services never overlap, so each harmonic has one answer', () => {
		for (const h of HARMONIC_HITS) expect(SERVICES.filter((s) => h.f * h.n >= s.lo && h.f * h.n <= s.hi), `${h.n} × ${h.f}`).toHaveLength(1);
	});

	it('n × the frequency printed in the question lands inside the service marked correct', () => {
		const q = bank.find((d) => d.id === 'em-harmonic-service')!;
		for (let seed = 1; seed <= 400; seed++) {
			const inst = instantiate(q, seed * 7919, 'practice');
			if (inst.type !== 'mc') throw new Error('mc expected');
			const m = inst.prompt.match(/transmit on ([\d.]+) MHz and your transmitter’s (\d)/)!;
			expect(m, inst.prompt).not.toBeNull();
			const fh = Number(m[1]) * Number(m[2]);
			const svc = SERVICES.find((s) => inst.choices[inst.correct].toLowerCase() === s.name.toLowerCase())!;
			expect(fh, `seed ${seed}: ${m[2]} × ${m[1]} in ${svc.name}`).toBeGreaterThanOrEqual(svc.lo);
			expect(fh, `seed ${seed}: ${m[2]} × ${m[1]} in ${svc.name}`).toBeLessThanOrEqual(svc.hi);
			// the working in the explanation shows the same numbers
			expect(inst.explain).toContain(`${m[2]} × ${m[1]} = `);
		}
	});
});
