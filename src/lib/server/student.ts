import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from './db';
import { journal, progress, xpEvents } from './db/schema';
import { lessonInfo } from './lessons';
import { MODULE_BY_SLUG } from '#lib/content/modules';
import { XP, rankFor } from '#lib/quiz/xp';

// ── XP ──────────────────────────────────────────────────────────────────

export async function totalXp(userId: string): Promise<number> {
	const [row] = await db
		.select({ total: sql<number>`coalesce(sum(${xpEvents.amount}), 0)::int` })
		.from(xpEvents)
		.where(eq(xpEvents.userId, userId));
	return row?.total ?? 0;
}

/** Award XP once per (reason, ref). Returns the amount actually awarded (0 if already given). */
export async function awardXp(userId: string, amount: number, reason: string, ref: string): Promise<number> {
	if (amount <= 0) return 0;
	const before = await totalXp(userId);
	const inserted = await db
		.insert(xpEvents)
		.values({ userId, amount, reason, ref })
		.onConflictDoNothing()
		.returning({ id: xpEvents.id });
	if (!inserted.length) return 0;
	const after = before + amount;
	const r0 = rankFor(before);
	const r1 = rankFor(after);
	if (r1.index > r0.index) {
		await autoJournal(userId, `rank:${r1.index}`, {
			title: `Promoted to ${r1.title}`,
			body: `Reached ${after} XP. ${r1.next ? `Next rank: ${r1.next}.` : 'The highest rank: you could teach this course!'}`
		});
	}
	return amount;
}

// ── Journal ─────────────────────────────────────────────────────────────

export async function autoJournal(
	userId: string,
	key: string,
	entry: { title: string; body?: string; module?: string; block?: string; link?: string }
) {
	await db
		.insert(journal)
		.values({ userId, kind: 'auto', key, title: entry.title, body: entry.body ?? '', module: entry.module, block: entry.block, link: entry.link })
		.onConflictDoNothing();
}

export async function addNote(
	userId: string,
	note: { title: string; body: string; module?: string | null; block?: string | null }
) {
	const [row] = await db
		.insert(journal)
		.values({ userId, kind: 'note', title: note.title, body: note.body, module: note.module ?? null, block: note.block ?? null })
		.returning();
	return row;
}

export async function deleteNote(userId: string, id: number) {
	await db.delete(journal).where(and(eq(journal.id, id), eq(journal.userId, userId), eq(journal.kind, 'note')));
}

export async function listJournal(userId: string, opts: { module?: string; block?: string; limit?: number } = {}) {
	const where = [eq(journal.userId, userId)];
	if (opts.module) where.push(eq(journal.module, opts.module));
	if (opts.block) where.push(eq(journal.block, opts.block));
	return db
		.select()
		.from(journal)
		.where(and(...where))
		.orderBy(desc(journal.createdAt), desc(journal.id))
		.limit(opts.limit ?? 500);
}

// ── Lesson progress ─────────────────────────────────────────────────────

export interface ModuleProgress {
	blocks: Record<string, 'done' | 'skipped'>;
	widgets: Record<string, 'done'>;
}

export async function moduleProgress(userId: string, module: string): Promise<ModuleProgress> {
	const rows = await db
		.select()
		.from(progress)
		.where(and(eq(progress.userId, userId), eq(progress.module, module)));
	const out: ModuleProgress = { blocks: {}, widgets: {} };
	for (const r of rows) {
		if (r.kind === 'block') out.blocks[r.item] = r.state;
		else out.widgets[r.item] = 'done';
	}
	return out;
}

export async function setProgress(
	userId: string,
	module: string,
	kind: 'block' | 'widget',
	item: string,
	state: 'done' | 'skipped' | 'clear'
): Promise<{ xp: number }> {
	const lesson = lessonInfo(module);
	const meta = MODULE_BY_SLUG.get(module);
	if (!lesson || !meta) throw new Error(`Unknown module ${module}`);
	const known = kind === 'block' ? lesson.blocks.some((b) => b.id === item) : lesson.widgets.some((w) => w.id === item);
	if (!known) throw new Error(`Unknown ${kind} ${item} in ${module}`);

	if (state === 'clear') {
		await db
			.delete(progress)
			.where(and(eq(progress.userId, userId), eq(progress.module, module), eq(progress.kind, kind), eq(progress.item, item)));
		return { xp: 0 };
	}

	const firstInModule = !(await db
		.select({ item: progress.item })
		.from(progress)
		.where(and(eq(progress.userId, userId), eq(progress.module, module)))
		.limit(1)).length;

	await db
		.insert(progress)
		.values({ userId, module, kind, item, state })
		.onConflictDoUpdate({
			target: [progress.userId, progress.module, progress.kind, progress.item],
			set: { state, updatedAt: new Date() }
		});

	if (firstInModule) {
		await autoJournal(userId, `start:${module}`, {
			title: `Started “${meta.title}”`,
			module,
			link: `/learn/${module}`
		});
	}

	let xp = 0;
	if (kind === 'widget') {
		const w = lesson.widgets.find((w) => w.id === item)!;
		xp = await awardXp(userId, XP.widget, 'widget', `${module}/${item}`);
		if (xp) {
			await autoJournal(userId, `widget:${module}/${item}`, {
				title: `Challenge complete: ${w.title}`,
				module,
				block: w.block,
				link: `/learn/${module}#${w.block}`
			});
		}
	} else {
		xp = await awardXp(userId, state === 'done' ? XP.blockDone : XP.blockSkipped, `block-${state}`, `${module}/${item}`);
		const p = await moduleProgress(userId, module);
		if (lesson.blocks.every((b) => p.blocks[b.id])) {
			const skipped = lesson.blocks.filter((b) => p.blocks[b.id] === 'skipped').length;
			await autoJournal(userId, `read:${module}`, {
				title: `Worked through “${meta.title}”`,
				body: skipped
					? `${lesson.blocks.length - skipped} topics studied, ${skipped} skipped as already known. Time for the chapter quiz?`
					: `All ${lesson.blocks.length} topics studied. Time for the chapter quiz?`,
				module,
				link: `/learn/${module}/quiz`
			});
		}
	}
	return { xp };
}
