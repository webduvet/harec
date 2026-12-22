/**
 * Reads the lesson sources to find their blocks and widgets, so progress, outlines and
 * validation have one source of truth: the <Block …> and <Widget …> tags in the lesson file.
 */
const sources = import.meta.glob('/src/lib/content/lessons/*.svelte', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;

export interface BlockInfo {
	id: string;
	title: string;
	gist: string;
	ref?: string;
}

export interface WidgetInfo {
	id: string;
	title: string;
	block: string;
}

export interface LessonInfo {
	slug: string;
	blocks: BlockInfo[];
	widgets: WidgetInfo[];
}

function attrs(text: string): Record<string, string> {
	const out: Record<string, string> = {};
	for (const m of text.matchAll(/([a-zA-Z]+)="([^"]*)"/g)) out[m[1]] = m[2];
	return out;
}

export function parseLesson(slug: string, source: string): LessonInfo {
	const blocks: BlockInfo[] = [];
	const widgets: WidgetInfo[] = [];
	for (const m of source.matchAll(/<(Block|Widget)\s([^>]*)>/g)) {
		const a = attrs(m[2]);
		if (!a.id) continue;
		if (m[1] === 'Block') blocks.push({ id: a.id, title: a.title ?? a.id, gist: a.gist ?? '', ref: a.ref });
		else widgets.push({ id: a.id, title: a.title ?? a.id, block: blocks.at(-1)?.id ?? '' });
	}
	return { slug, blocks, widgets };
}

export const LESSONS = new Map<string, LessonInfo>(
	Object.entries(sources).map(([path, source]) => {
		const slug = path.split('/').pop()!.replace(/\.svelte$/, '');
		return [slug, parseLesson(slug, source)];
	})
);

export function lessonInfo(slug: string): LessonInfo | undefined {
	return LESSONS.get(slug);
}
