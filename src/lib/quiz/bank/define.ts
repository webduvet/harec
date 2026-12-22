import type { QuestionDef, Section } from '../types';
import type { Rng } from '../rng';

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** A question as written in a module's bank file: module (and usually section) come from the bank. */
export type Authored = DistributiveOmit<QuestionDef, 'module' | 'section'> & { section?: Section };

export function defineBank(module: string, section: Section, items: Authored[]): QuestionDef[] {
	return items.map((q) => ({ ...q, module, section: q.section ?? section }) as QuestionDef);
}

/** Build a 4-option multiple choice from one correct answer and a pool of wrong ones. */
export function choicesFrom(r: Rng, correct: string, wrongPool: string[], n = 3) {
	const wrong = r.sample(
		[...new Set(wrongPool)].filter((w) => w !== correct),
		n
	);
	return { choices: [correct, ...wrong], correct: 0 };
}
