import {
	pgTable,
	uuid,
	text,
	timestamp,
	integer,
	boolean,
	jsonb,
	primaryKey,
	serial,
	index,
	uniqueIndex
} from 'drizzle-orm/pg-core';
import type { AttemptItem, AttemptSummary } from '#lib/quiz/types';

const ts = (name: string) => timestamp(name, { withTimezone: true });

/**
 * A student. Right now every visitor gets an anonymous profile (cookie session).
 * The auth_* columns are reserved for linking an OAuth identity (Google, …) later.
 */
export const users = pgTable('users', {
	id: uuid('id').primaryKey().defaultRandom(),
	nickname: text('nickname'),
	callsign: text('callsign'),
	onboarded: boolean('onboarded').notNull().default(false),
	authProvider: text('auth_provider'),
	authSubject: text('auth_subject'),
	email: text('email'),
	createdAt: ts('created_at').notNull().defaultNow()
});

export const sessions = pgTable('sessions', {
	/** sha-256 of the session token stored in the cookie */
	id: text('id').primaryKey(),
	userId: uuid('user_id')
		.notNull()
		.references(() => users.id, { onDelete: 'cascade' }),
	createdAt: ts('created_at').notNull().defaultNow(),
	expiresAt: ts('expires_at').notNull()
});

/** Lesson blocks read/skipped and widget challenges completed. */
export const progress = pgTable(
	'progress',
	{
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		module: text('module').notNull(),
		kind: text('kind').$type<'block' | 'widget'>().notNull(),
		item: text('item').notNull(),
		state: text('state').$type<'done' | 'skipped'>().notNull(),
		updatedAt: ts('updated_at').notNull().defaultNow()
	},
	(t) => [primaryKey({ columns: [t.userId, t.module, t.kind, t.item] })]
);

export const attempts = pgTable(
	'quiz_attempts',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		kind: text('kind').$type<'chapter' | 'review' | 'exam' | 'check'>().notNull(),
		module: text('module'),
		items: jsonb('items').$type<AttemptItem[]>().notNull(),
		total: integer('total').notNull(),
		score: integer('score'),
		xp: integer('xp').notNull().default(0),
		summary: jsonb('summary').$type<AttemptSummary>(),
		startedAt: ts('started_at').notNull().defaultNow(),
		finishedAt: ts('finished_at')
	},
	(t) => [index('attempts_user_idx').on(t.userId, t.startedAt)]
);

export const answers = pgTable(
	'answers',
	{
		id: serial('id').primaryKey(),
		attemptId: uuid('attempt_id')
			.notNull()
			.references(() => attempts.id, { onDelete: 'cascade' }),
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		idx: integer('idx').notNull(),
		qid: text('qid').notNull(),
		module: text('module').notNull(),
		section: text('section').notNull(),
		correct: boolean('correct').notNull(),
		response: jsonb('response'),
		answeredAt: ts('answered_at').notNull().defaultNow()
	},
	(t) => [
		uniqueIndex('answers_attempt_idx').on(t.attemptId, t.idx),
		index('answers_user_idx').on(t.userId, t.answeredAt)
	]
);

/** Spaced-repetition state per question (Leitner boxes). */
export const questionStats = pgTable(
	'question_stats',
	{
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		qid: text('qid').notNull(),
		box: integer('box').notNull().default(0),
		seen: integer('seen').notNull().default(0),
		correct: integer('correct').notNull().default(0),
		lastAt: ts('last_at').notNull(),
		dueAt: ts('due_at').notNull()
	},
	(t) => [primaryKey({ columns: [t.userId, t.qid] })]
);

/** Every XP award. (user, reason, ref) is unique so awards are idempotent. */
export const xpEvents = pgTable(
	'xp_events',
	{
		id: serial('id').primaryKey(),
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		amount: integer('amount').notNull(),
		reason: text('reason').notNull(),
		ref: text('ref').notNull(),
		createdAt: ts('created_at').notNull().defaultNow()
	},
	(t) => [uniqueIndex('xp_unique_idx').on(t.userId, t.reason, t.ref)]
);

/** The student's logbook: automatic entries plus their own notes. */
export const journal = pgTable(
	'journal',
	{
		id: serial('id').primaryKey(),
		userId: uuid('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		kind: text('kind').$type<'note' | 'auto'>().notNull(),
		/** idempotency key for automatic entries */
		key: text('key'),
		module: text('module'),
		block: text('block'),
		title: text('title').notNull(),
		body: text('body').notNull().default(''),
		link: text('link'),
		createdAt: ts('created_at').notNull().defaultNow()
	},
	(t) => [
		index('journal_user_idx').on(t.userId, t.createdAt),
		uniqueIndex('journal_key_idx').on(t.userId, t.key)
	]
);
