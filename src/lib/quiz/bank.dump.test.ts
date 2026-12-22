import { describe, it, expect } from 'vitest';
import { writeFileSync } from 'node:fs';
import { BANK } from './bank';
import { instantiate } from './instantiate';

/**
 * Review tool, skipped unless asked for: writes every question of a module, as students see it, with the marked answer.
 *   DUMP_MODULE=dsp-sdr DUMP_FILE=/tmp/dsp-sdr.txt DUMP_SEEDS=6 npx vitest run src/lib/quiz/bank.dump
 * Generated questions are shown for DUMP_SEEDS seeds (default 6); fixed ones once. Each in practice and exam mode.
 */
const MODULE = process.env.DUMP_MODULE;
const FILE = process.env.DUMP_FILE;
const SEEDS = Number(process.env.DUMP_SEEDS ?? 6);
const strip = (s: string) => s.replace(/<svg[\s\S]*?<\/svg>/g, '[figure]').replace(/<[^>]+>/g, '');

describe.skipIf(!MODULE || !FILE)('bank dump', () => {
	it(`writes ${MODULE} to ${FILE}`, () => {
		const out: string[] = [];
		const defs = BANK.filter((q) => q.module === MODULE);
		for (const def of defs) {
			const seeds = def.type === 'gen' ? Array.from({ length: SEEDS }, (_, i) => (i + 1) * 7919) : [7919];
			out.push(`\n=== ${def.id}  [${def.type}, ${def.section}, d${def.difficulty}, block ${def.block ?? '-'}]`);
			for (const seed of seeds) {
				const numeric = instantiate(def, seed, 'practice').type === 'numeric';
				for (const mode of ['practice', 'exam'] as const) {
					if (mode === 'exam' && !numeric) continue; // exam mode only differs for numeric questions (shown as MC)
					const q = instantiate(def, seed, mode);
					out.push(`--- seed ${seed} ${mode}${'figure' in q && q.figure ? ' (has figure)' : ''}`);
					out.push(`Q: ${strip(q.prompt)}`);
					if (q.type === 'mc') q.choices.forEach((c, i) => out.push(`  ${i === q.correct ? '✔' : ' '} ${strip(c)}`));
					if (q.type === 'numeric') out.push(`  ✔ ${q.answer} ${q.unit}  (tolerance ${q.tolerance * 100} %)`);
					if (q.type === 'order') out.push(`  ✔ order: ${q.correctOrder.map((i) => q.items[i]).join(' → ')}`);
					if (q.type === 'match') q.left.forEach((l, i) => out.push(`  ✔ ${l} ↔ ${q.right[q.mapping[i]]}`));
					out.push(`  Explain: ${strip(q.explain)}`);
				}
			}
		}
		writeFileSync(FILE!, out.join('\n'));
		expect(defs.length).toBeGreaterThan(0);
	});
});
