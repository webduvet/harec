import { makeRng, hashString } from './rng';
import { withUnit, sig } from './format';
import type {
	QuestionDef,
	QContent,
	Instance,
	PublicQuestion,
	Response,
	Graded,
	QuizMode
} from './types';

/** Build the concrete question for a seed. Same (def, seed, mode) → same instance. */
export function instantiate(def: QuestionDef, seed: number, mode: QuizMode = 'practice'): Instance {
	const rng = makeRng(seed ^ hashString(def.id));
	const content: QContent = def.type === 'gen' ? def.generate(rng) : def;

	switch (content.type) {
		case 'mc': {
			const order = content.keepOrder
				? content.choices.map((_, i) => i)
				: rng.shuffle(content.choices.map((_, i) => i));
			return {
				type: 'mc',
				prompt: content.prompt,
				choices: order.map((i) => content.choices[i]),
				correct: order.indexOf(content.correct),
				explain: content.explain,
				figure: content.figure
			};
		}
		case 'numeric': {
			if (mode === 'exam') {
				// The real exam is all multiple choice: turn the calculation into 4 options.
				const digits = displayDigits(content.answer);
				const round = (v: number) => sig(v, digitsFor(v, Math.max(digits, displayDigits(v))));
				const answer = round(content.answer);
				const wrong = uniqueNumbers(content.distractors.map(round), answer).slice(0, 3);
				const values = rng.shuffle([answer, ...wrong]);
				return {
					type: 'mc',
					// the options already carry the unit
					prompt: content.prompt.replace(/\s*Answer in [^.]+\.\s*$/, ''),
					// already rounded: 6 figures here only keeps 145.5 and 16 384 intact
					choices: values.map((v) => withUnit(v, content.unit, 6)),
					correct: values.indexOf(answer),
					explain: content.explain,
					figure: content.figure
				};
			}
			return {
				type: 'numeric',
				prompt: content.prompt,
				unit: content.unit,
				answer: content.answer,
				tolerance: content.tolerance ?? 0.02,
				explain: content.explain,
				figure: content.figure
			};
		}
		case 'order': {
			let order = rng.shuffle(content.items.map((_, i) => i));
			// a shuffle that happens to come out already solved would be a free point: rotate it
			if (order.length > 1 && order.every((v, i) => v === i)) order = [...order.slice(1), order[0]];
			// correctOrder[k] = index (in shuffled list) of the k-th correct item
			const correctOrder = content.items.map((_, k) => order.indexOf(k));
			return {
				type: 'order',
				prompt: content.prompt,
				items: order.map((i) => content.items[i]),
				correctOrder,
				explain: content.explain
			};
		}
		case 'match': {
			const leftOrder = rng.shuffle(content.pairs.map((_, i) => i));
			const rightOrder = rng.shuffle(content.pairs.map((_, i) => i));
			return {
				type: 'match',
				prompt: content.prompt,
				left: leftOrder.map((i) => content.pairs[i][0]),
				right: rightOrder.map((i) => content.pairs[i][1]),
				mapping: leftOrder.map((pairIdx) => rightOrder.indexOf(pairIdx)),
				explain: content.explain
			};
		}
	}
}

/**
 * Significant figures for showing a numeric answer and its options: 3, or 4 when the answer is a tidy 4-figure
 * number (145.5 MHz) that 3 figures would round away (146 MHz) and so disagree with the explanation.
 */
function displayDigits(answer: number): number {
	const exact = (d: number) => Math.abs(sig(answer, d) - answer) <= Math.abs(answer) * 1e-9;
	return Number.isFinite(answer) && !exact(3) && exact(4) ? 4 : 3;
}

/** Whole numbers below a million (1004 mA, 16 384 levels) are always shown in full. */
const digitsFor = (v: number, digits: number) => (Number.isInteger(v) && Math.abs(v) < 1e6 ? 6 : digits);

function uniqueNumbers(values: number[], exclude: number): number[] {
	// compare at 3 figures, so two options never differ only in a 4th digit (7.118 vs 7.12)
	const key = (v: number) => sig(v, 3);
	const out: number[] = [];
	for (const v of values) {
		if (!Number.isFinite(v) || key(v) === key(exclude) || out.some((o) => key(o) === key(v))) continue;
		out.push(v);
	}
	// pad with simple scalings if a generator supplied too few distinct distractors
	for (const f of [10, 0.1, 2, 0.5, 3]) {
		if (out.length >= 3) break;
		const v = sig(exclude * f, 3);
		if (key(v) !== key(exclude) && !out.some((o) => key(o) === key(v))) out.push(v);
	}
	return out;
}

export function toPublic(def: QuestionDef, inst: Instance, idx: number): PublicQuestion {
	const meta = {
		idx,
		qid: def.id,
		module: def.module,
		section: def.section,
		difficulty: def.difficulty,
		block: def.block
	};
	switch (inst.type) {
		case 'mc':
			return { ...meta, type: 'mc', prompt: inst.prompt, choices: inst.choices, figure: inst.figure };
		case 'numeric':
			return { ...meta, type: 'numeric', prompt: inst.prompt, unit: inst.unit, figure: inst.figure };
		case 'order':
			return { ...meta, type: 'order', prompt: inst.prompt, items: inst.items };
		case 'match':
			return { ...meta, type: 'match', prompt: inst.prompt, left: inst.left, right: inst.right };
	}
}

export function grade(inst: Instance, response: Response): Graded {
	switch (inst.type) {
		case 'mc':
			return {
				correct: response === inst.correct,
				solution: { answer: inst.correct, display: inst.choices[inst.correct] },
				explain: inst.explain
			};
		case 'numeric': {
			const ok =
				typeof response === 'number' &&
				Number.isFinite(response) &&
				Math.abs(response - inst.answer) <= Math.max(Math.abs(inst.answer) * inst.tolerance, 1e-12);
			return {
				correct: ok,
				solution: { answer: inst.answer, display: withUnit(inst.answer, inst.unit, digitsFor(inst.answer, displayDigits(inst.answer))) },
				explain: inst.explain
			};
		}
		case 'order': {
			const ok =
				Array.isArray(response) &&
				response.length === inst.correctOrder.length &&
				response.every((v, i) => v === inst.correctOrder[i]);
			return {
				correct: ok,
				solution: {
					answer: inst.correctOrder,
					display: inst.correctOrder.map((i) => inst.items[i]).join(' → ')
				},
				explain: inst.explain
			};
		}
		case 'match': {
			const ok =
				Array.isArray(response) &&
				response.length === inst.mapping.length &&
				response.every((v, i) => v === inst.mapping[i]);
			return {
				correct: ok,
				solution: {
					answer: inst.mapping,
					display: inst.left.map((l, i) => `${l} = ${inst.right[inst.mapping[i]]}`).join('; ')
				},
				explain: inst.explain
			};
		}
	}
}
