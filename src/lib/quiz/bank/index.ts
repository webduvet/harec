import type { QuestionDef } from '../types';

/**
 * Every question in the site: each module's bank file in this folder (default export of defineBank(...)).
 * A new module's bank is picked up automatically; no need to register it here.
 */
const files = import.meta.glob<QuestionDef[]>(['./*.ts', '!./index.ts', '!./define.ts', '!./*.test.ts'], { eager: true, import: 'default' });

export const BANK: QuestionDef[] = Object.values(files).flat();

export const BANK_BY_ID = new Map(BANK.map((q) => [q.id, q]));
