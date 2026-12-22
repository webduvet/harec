import { describe, it, expect } from 'vitest';
import { BANK } from './bank';
import { instantiate } from './instantiate';
import { MODULE_BY_SLUG } from '#lib/content/modules';

/**
 * Instantiates every question over many seeds in practice and exam mode and checks what a student would see.
 *   STRESS_MODULE=dsp-sdr STRESS_SEEDS=400 npx vitest run src/lib/quiz/bank.stress
 * Defaults: every module, 40 seeds (quick enough for the normal test run).
 */
const ONLY = process.env.STRESS_MODULE;
const SEEDS = Number(process.env.STRESS_SEEDS ?? 40);
const defs = BANK.filter((q) => !ONLY || q.module === ONLY);

const E_NOTATION = /\d(\.\d+)?e[+-]\d/i;
const BROKEN = /\b(NaN|undefined|Infinity|null|\[object Object\])\b/;
/** text a student reads, with figure SVG left out (it may legitimately contain numbers like 1e-3) */
const visible = (s: string) => s.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '');

describe(`question bank stress (${ONLY ?? 'all modules'}, ${SEEDS} seeds)`, () => {
	it('has questions to test', () => {
		expect(defs.length).toBeGreaterThan(0);
	});

	it('every question id is unique and belongs to a known module', () => {
		const ids = defs.map((d) => d.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const d of defs) expect(MODULE_BY_SLUG.has(d.module), d.id).toBe(true);
	});

	for (const def of defs) {
		it(def.id, () => {
			for (let seed = 1; seed <= SEEDS; seed++) {
				for (const mode of ['practice', 'exam'] as const) {
					const inst = instantiate(def, seed * 7919, mode);
					const where = `${def.id} seed ${seed * 7919} ${mode}`;
					const texts = [inst.prompt, inst.explain];
					if (inst.type === 'mc') {
						texts.push(...inst.choices);
						expect(inst.choices.length, `${where}: needs 2+ choices`).toBeGreaterThanOrEqual(2);
						expect(new Set(inst.choices.map((c) => c.trim())).size, `${where}: duplicate choices ${JSON.stringify(inst.choices)}`).toBe(
							inst.choices.length
						);
						expect(inst.correct, where).toBeGreaterThanOrEqual(0);
						expect(inst.correct, where).toBeLessThan(inst.choices.length);
						if (mode === 'exam' && def.type !== 'mc') expect(inst.choices.length, `${where}: exam needs 4 options`).toBe(4);
					}
					if (inst.type === 'numeric') {
						expect(Number.isFinite(inst.answer), where).toBe(true);
					}
					if (inst.type === 'order') {
						texts.push(...inst.items);
						expect(new Set(inst.items).size, where).toBe(inst.items.length);
					}
					if (inst.type === 'match') {
						texts.push(...inst.left, ...inst.right);
						expect(new Set(inst.left).size, where).toBe(inst.left.length);
						expect(new Set(inst.right).size, where).toBe(inst.right.length);
					}
					for (const t of texts) {
						const v = visible(t);
						expect(v, `${where}: e-notation in "${v}"`).not.toMatch(E_NOTATION);
						expect(v, `${where}: broken value in "${v}"`).not.toMatch(BROKEN);
						if (!t.includes('<svg')) expect(v.trim().length, `${where}: empty text`).toBeGreaterThan(0);
					}
				}
			}
		});
	}
});
