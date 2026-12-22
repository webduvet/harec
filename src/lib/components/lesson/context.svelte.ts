import { getContext, setContext } from 'svelte';
import { api, student } from '#lib/state.svelte';

export interface Note {
	id: number;
	block: string | null;
	body: string;
	createdAt: string | Date;
}

/** Shared, reactive state of the lesson page: what has been read, skipped, completed, noted. */
export class LessonState {
	module: string;
	blocks = $state<Record<string, 'done' | 'skipped'>>({});
	widgets = $state<Record<string, 'done'>>({});
	notes = $state<Note[]>([]);
	mode = $state<'study' | 'skim'>('study');
	/** blocks the student explicitly opened/closed (overrides the default) */
	openOverride = $state<Record<string, boolean>>({});

	constructor(
		module: string,
		init: { blocks: Record<string, 'done' | 'skipped'>; widgets: Record<string, 'done'>; notes: Note[] }
	) {
		this.module = module;
		this.blocks = init.blocks;
		this.widgets = init.widgets;
		this.notes = init.notes;
	}

	isOpen(id: string): boolean {
		if (id in this.openOverride) return this.openOverride[id];
		if (this.mode === 'skim') return false;
		return !this.blocks[id];
	}

	toggle(id: string) {
		this.openOverride[id] = !this.isOpen(id);
	}

	async setBlock(id: string, state: 'done' | 'skipped' | 'clear') {
		const prev = this.blocks[id];
		if (state === 'clear') delete this.blocks[id];
		else this.blocks[id] = state;
		delete this.openOverride[id];
		try {
			const r = await api<{ xp: number; totalXp: number }>('/api/progress', {
				module: this.module,
				kind: 'block',
				item: id,
				state
			});
			student.gain(r.xp, r.totalXp);
		} catch (e) {
			if (prev) this.blocks[id] = prev;
			else delete this.blocks[id];
			student.toast((e as Error).message);
		}
	}

	async completeWidget(id: string) {
		if (this.widgets[id]) return;
		this.widgets[id] = 'done';
		try {
			const r = await api<{ xp: number; totalXp: number }>('/api/progress', {
				module: this.module,
				kind: 'widget',
				item: id,
				state: 'done'
			});
			if (r.xp) student.toast('Challenge complete!', 'info');
			student.gain(r.xp, r.totalXp);
		} catch (e) {
			delete this.widgets[id];
			student.toast((e as Error).message);
		}
	}

	async addNote(block: string, body: string) {
		const row = await api<Note>('/api/journal', { module: this.module, block, body });
		this.notes = [row, ...this.notes];
		student.toast('Saved to your logbook');
	}

	async deleteNote(id: number) {
		await api(`/api/journal/${id}`, undefined, 'DELETE');
		this.notes = this.notes.filter((n) => n.id !== id);
	}
}

const KEY = Symbol('lesson');
export const setLesson = (s: LessonState) => setContext(KEY, s);
export const getLesson = () => getContext<LessonState | undefined>(KEY);

export interface WidgetCtx {
	readonly done: boolean;
	complete: () => void;
}
const WKEY = Symbol('widget');
export const setWidget = (w: WidgetCtx) => setContext(WKEY, w);
/** Inside a <Widget>: call complete() when the student meets the challenge. Works outside lessons too (no-op). */
export const useWidget = (): WidgetCtx => getContext<WidgetCtx>(WKEY) ?? { done: false, complete: () => {} };
