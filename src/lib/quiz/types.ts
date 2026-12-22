import type { Rng } from './rng';

export const SECTIONS = [
	'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8',
	'B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8', 'B9', 'B10'
] as const;
export type Section = (typeof SECTIONS)[number];
export type Difficulty = 1 | 2 | 3;

/** What a question looks like once instantiated (generators return one of these). */
export type QContent =
	| {
			type: 'mc';
			prompt: string;
			choices: string[];
			/** index into choices */
			correct: number;
			explain: string;
			/** keep choice order (e.g. "All of the above", ordered scales) */
			keepOrder?: boolean;
			figure?: string;
	  }
	| {
			type: 'numeric';
			prompt: string;
			answer: number;
			/** unit the student types the answer in, e.g. "mA" */
			unit: string;
			/** relative tolerance, default 0.02 */
			tolerance?: number;
			/** plausible wrong answers (same unit) used when the question is shown as multiple choice */
			distractors: number[];
			explain: string;
			figure?: string;
	  }
	| {
			type: 'order';
			prompt: string;
			/** items in the correct order */
			items: string[];
			explain: string;
	  }
	| {
			type: 'match';
			prompt: string;
			/** [left, right] pairs that belong together */
			pairs: [string, string][];
			explain: string;
	  };

export interface QMeta {
	id: string;
	module: string;
	section: Section;
	difficulty: Difficulty;
	/** lesson block this question practises (for "review this topic" links) */
	block?: string;
	tags?: string[];
}

export type QuestionDef = QMeta &
	(
		| QContent
		| {
				type: 'gen';
				/** builds a fresh variant from the seeded rng: parametric numbers, random picks */
				generate: (r: Rng) => QContent;
		  }
	);

/** As the student sees it: no answers. */
export type PublicContent =
	| { type: 'mc'; prompt: string; choices: string[]; figure?: string }
	| { type: 'numeric'; prompt: string; unit: string; figure?: string }
	| { type: 'order'; prompt: string; items: string[] }
	| { type: 'match'; prompt: string; left: string[]; right: string[] };

export type PublicQuestion = PublicContent & {
	idx: number;
	qid: string;
	module: string;
	section: Section;
	difficulty: Difficulty;
	block?: string;
};

/** Full instance, server side, with the solution. */
export type Instance =
	| { type: 'mc'; prompt: string; choices: string[]; correct: number; explain: string; figure?: string }
	| {
			type: 'numeric';
			prompt: string;
			unit: string;
			answer: number;
			tolerance: number;
			explain: string;
			figure?: string;
	  }
	| { type: 'order'; prompt: string; items: string[]; correctOrder: number[]; explain: string }
	| { type: 'match'; prompt: string; left: string[]; right: string[]; mapping: number[]; explain: string };

export type Response = number | number[] | null;

export interface Solution {
	/** mc: choice index; numeric: value; order: item indices in order; match: right index per left */
	answer: number | number[];
	display: string;
}

export interface Graded {
	correct: boolean;
	solution: Solution;
	explain: string;
}

export interface AttemptItem {
	qid: string;
	seed: number;
}

export type QuizMode = 'practice' | 'exam';

export interface SectionScore {
	correct: number;
	total: number;
}

export interface AttemptSummary {
	bySection: Partial<Record<Section, SectionScore>>;
	byModule: Record<string, SectionScore>;
	/** exam only */
	partA?: SectionScore;
	partB?: SectionScore;
	passed?: boolean;
	/** sections the exam could not fill because content is not written yet */
	missing?: Partial<Record<Section, number>>;
}
