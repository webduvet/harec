# QRV: HAREC study journey

An interactive, gamified study site for the CEPT HAREC amateur radio licence. Topics follow the HAREC syllabus and the
chapter order of the IRTS study guide; all explanations, widgets and questions are original.

**Pilot scope:** three complete modules: Electricity (A3), Propagation (A7) and Q-codes (B2). The other 21 modules appear
on the journey map as "in preparation".

## Run it

| | |
|---|---|
| `make up` | build the image and start the pod (app + Postgres) on **http://localhost:8731** |
| `make reset` | wipe everything and start fresh: the database has no volume, so progress is throwaway |
| `make down` | stop and remove the pod |
| `make logs` | follow the app logs |

Development, with hot reload:

```sh
cp .env.example .env   # DATABASE_URL → 127.0.0.1:5491
make dev               # starts the dev Postgres container (harec-dev-db), then `vite dev`
```

Tests: `npx vitest run` (question bank, selection, mastery and lesson-coverage checks) and `npx playwright test`
(end-to-end, against a production build; needs the dev database).

## How it fits together

- **Lessons** are Svelte components in `src/lib/content/lessons/<slug>.svelte`, built from `<Block>` (a topic with a
  one-line gist, which can be skimmed, skipped or studied), `<Drill>` (go deeper), `<Callout>`, `<Formula>` (KaTeX),
  `<Check>` (an inline question) and `<Widget>` (an interactive gadget with a challenge). The server reads the block and
  widget tags from the source, so the outline, progress tracking and validation all come from the lesson file itself.
- **Questions** live in `src/lib/quiz/bank/<module>.ts`. They are fixed, or parametric generators that produce a new
  variant from a seed. Every question links to its exam section (A1–A8, B1–B10) and to the lesson block that teaches it.
  Grading is server-side; an attempt stores only `(question id, seed)` and rebuilds the instance.
- **Quizzes:** a chapter quiz mixes in questions from modules already studied, weighted towards prerequisites. Review
  uses Leitner spaced repetition. The mock exam follows the Irish 60-question blueprint; while the site is
  incomplete it runs a partial paper and says so.
- **Progress:** XP and ranks (SWL → Elmer), streaks, awards, mastery per section (recency-weighted, shown as an
  S-meter), coverage, and an exam-readiness estimate with an uncertainty band. The logbook keeps automatic entries plus your own notes.
- **Accounts:** anonymous cookie sessions for now. The `users` table already has columns reserved for OAuth (Google later).

Adding a module: write the lesson file, add a bank file and register it in `bank/index.ts`, then set `ready: true` in
`src/lib/content/modules.ts`. The tests in `src/lib/content/lessons.test.ts` check that blocks, questions and `<Check>`
ids line up.

Research notes (syllabus, other countries' exams, question patterns): `docs/research.md`.
