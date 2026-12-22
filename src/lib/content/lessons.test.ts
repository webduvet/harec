import { describe, it, expect } from 'vitest';
import { LESSONS } from '#lib/server/lessons';
import { BANK, BANK_BY_ID } from '#lib/quiz/bank';
import { MODULES } from '#lib/content/modules';

const raw = import.meta.glob('/src/lib/content/lessons/*.svelte', { query: '?raw', import: 'default', eager: true }) as Record<
	string,
	string
>;

describe('lessons', () => {
	it('exist exactly for the modules marked ready', () => {
		const ready = MODULES.filter((m) => m.ready).map((m) => m.slug).sort();
		expect([...LESSONS.keys()].sort()).toEqual(ready);
	});

	it('have unique block and widget ids, each with a title and gist', () => {
		for (const [slug, l] of LESSONS) {
			const ids = [...l.blocks.map((b) => b.id), ...l.widgets.map((w) => w.id)];
			expect(new Set(ids).size, slug).toBe(ids.length);
			for (const b of l.blocks) {
				expect(b.title.length, `${slug}/${b.id}`).toBeGreaterThan(3);
				expect(b.gist.length, `${slug}/${b.id}`).toBeGreaterThan(20);
			}
			for (const w of l.widgets) expect(w.block, `${slug}/${w.id}`).not.toBe('');
		}
	});

	it('cover every block the question bank links to, and every block has questions', () => {
		for (const [slug, l] of LESSONS) {
			const blocks = new Set(l.blocks.map((b) => b.id));
			const used = new Set<string>();
			for (const q of BANK.filter((q) => q.module === slug)) {
				if (q.block) {
					expect(blocks.has(q.block), `${q.id} → ${slug}#${q.block}`).toBe(true);
					used.add(q.block);
				}
			}
			for (const b of blocks) expect(used.has(b), `block ${slug}#${b} has no questions`).toBe(true);
		}
	});

	it('only embed Check questions that exist and belong to the lesson', () => {
		for (const [path, src] of Object.entries(raw)) {
			const slug = path.split('/').pop()!.replace('.svelte', '');
			for (const m of src.matchAll(/<Check\s+qid="([^"]+)"/g)) {
				const def = BANK_BY_ID.get(m[1]);
				expect(def, `${slug}: Check ${m[1]}`).toBeDefined();
				expect(def?.module, m[1]).toBe(slug);
			}
		}
	});

	it('link only to modules and blocks that exist', () => {
		const slugs = new Set(MODULES.map((m) => m.slug));
		for (const [path, src] of Object.entries(raw)) {
			const from = path.split('/').pop()!.replace('.svelte', '');
			for (const m of src.matchAll(/href="\/learn\/([a-z0-9-]+)(?:#([a-z0-9-]+))?"/g)) {
				const [, slug, block] = m;
				expect(slugs.has(slug), `${from}: link to unknown module ${slug}`).toBe(true);
				const target = LESSONS.get(slug);
				if (block && target) expect(target.blocks.some((b) => b.id === block), `${from}: link to missing block ${slug}#${block}`).toBe(true);
			}
		}
	});
});
