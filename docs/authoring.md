# Writing a module: lesson, widgets and question bank

This is the house guide for building one module (chapter) of the HAREC study journey. The finished modules
`ac-signals` (chapter 5) and `resistors` (chapter 4) are the reference: when in doubt, copy what they do.

## 1. Who it is for, and the rules that matter most

The reader is studying for the HAREC amateur radio licence. They might be 14 or 60. Many have no electronics
background. Lessons are self-paced, with drill-downs for the curious.

1. **Original content only.** The IRTS study guide (`IRTS_HAREC_Amateur_Station_Licence_Study_Guide.pdf`, text
   extracted to `/tmp/claude-1000/s/625941709469/scratchpad/guide.txt`) is a **topic map**: it tells you *what*
   to cover. Never paraphrase it closely, never copy its sentences, figures, examples or footnotes. Write fresh
   explanations, analogies, numbers and distractors. Facts are free to use; wording is not.
2. **CEPT-generic, with Ireland callouts.** Write for any CEPT country. Where Irish rules differ or need stating
   (ComReg, Irish call signs, Irish power limits, Irish band plan), use `<Callout kind="ireland">`. Irish facts
   must come from the guide, not memory. Morse code is out of scope (mention CW as a mode, no Morse teaching).
3. **Write for teenagers too.** Short sentences. Explain every unit and idea with a concrete, everyday picture
   (an apple lifted 1 m ≈ 1 J; a saw going back and forth for AC). No bare definitions. Warm, direct, a bit of fun.
4. **Teach before you use.** Neither text nor widget may rely on an idea the student hasn't met yet. You may
   rely on modules with a lower `step` in `src/lib/content/modules.ts` (the journey order). Remind the reader in a
   sentence and link to it (`<a href="/learn/electricity#power">Power</a>`). If you need an idea from a *later*
   module, explain just enough in place, or leave it out.
5. **Every abbreviation is tagged** in body text with `<Abbr t="SWR" />` and defined (see §5). Block titles and
   gists are tagged automatically.
6. **Every formula symbol has a meaning**: hovering any letter in a `<Formula>` shows its name and unit (see §5).
7. **Widget visuals must be unambiguous.** It must be obvious what is reacting and why: the smoke must come
   from the resistor, a label must sit next to the line it names, units on every axis.
8. **Be correct.** Radio theory, numbers and rules must be right. When the guide and general knowledge
   disagree on an exam fact, the guide wins (the exam follows it). When unsure, leave it out.

## 2. Files for a module `<slug>`

| What | Path |
| --- | --- |
| Lesson | `src/lib/content/lessons/<slug>.svelte` |
| Widgets | `src/lib/widgets/<slug>/<Name>.svelte` (own folder; PascalCase names) |
| Maths/data/drawing helpers | `src/lib/<area>/<slug>-*.ts` or a new file under `src/lib/content/data/`, plus a `*.test.ts` next to non-trivial logic |
| Question bank | `src/lib/quiz/bank/<slug>.ts`: `export default defineBank('<slug>', '<main section>', [...])`. Picked up automatically. |
| Abbreviations + formula symbols | `src/lib/content/terms/<slug>.ts` (see §5). Picked up automatically. |
| Module entry | your entry in `src/lib/content/modules.ts`: set `ready: true`; refresh `blurb` and `topics` to match what you built |

Reusable helpers already exist; use them rather than writing your own:
- `src/lib/waves/wave.ts`: `plotPath`, `wavesSvg` (labelled sine plots), `sinDeg`, `WAVE_A/B/C` colours
- `src/lib/waves/scope.ts`: oscilloscope screen `scopeSvg`, `scaled`/`scaledText` (SI prefixes)
- `src/lib/waves/dsp.ts`: `spectrum` (DFT), `aliasOf`, `quantise`, harmonic recipes
- `src/lib/circuits/network.ts`: resistor networks, `drawNetwork`, `symbolSvg` (resistor, pot, variable, cell,
  junction, crossing), `resistorShape`, `parseOhms`
- `src/lib/content/data/bands.ts`: Region 1 amateur bands (`BANDS`, `bandAt`, `wavelength`)
- `src/lib/content/data/qcodes.ts`: Q-codes and operating abbreviations
- `src/lib/quiz/format.ts`: `sig`, `num`, `si` (SI prefixes: `si(0.0047,'A')` → "4.7 mA"), `withUnit`, `plain`
- `src/lib/quiz/rng.ts`: `makeRng(seed)` → `{ int, pick, sample, shuffle, chance }`, `randomSeed()`

## 3. The lesson file

A lesson is a sequence of 6–10 `<Block>`s. Each block is one idea, readable in 2–5 minutes, and ends with
at least one `<Check>`. A typical block: hook/analogy → explanation → formula (if any) → widget → drill-downs
→ callouts → check.

```svelte
<Block id="sampling" title="Snapshots of a wave" gist="One sentence (20+ chars) that says what this block teaches." ref="§6.3">
  <p>…</p>
  <Formula block tex={'f_s \\geq 2 \\times f_{\\text{max}}'} />
  <Widget id="sampler" title="Sample a wave" challenge="Complete all three missions.">
    <Sampler />
  </Widget>
  <Drill title="Why exactly twice?">…detail for the curious…</Drill>
  <Drill title="The maths behind it" level="rabbit">…deep rabbit hole…</Drill>
  <Callout kind="exam"><p>…what the exam likes to ask…</p></Callout>
  <Check qid="ds-nyquist-min" />
</Block>
```

Components (`#lib/components/lesson/*`):
- `Block` `{ id, title, gist, ref? }`: ids are kebab-case, unique in the lesson. Put `id`, `title`, `gist`, `ref` as
  plain `"…"` attributes on the opening tag (a regex reads them; no `{…}` expressions, no `>` inside values).
- `Widget` `{ id, title, challenge? }`: wraps a widget; adds the Reset button (remounts the child) and the
  completion tick. `challenge` says what completes it. Unique id across the lesson, kebab-case.
- `Check` `{ qid, label? }`: an inline question from **this module's** bank.
- `Drill` `{ title, level?: 'deeper' | 'rabbit' }`: collapsible detail.
- `Callout` `{ kind: 'ireland' | 'exam' | 'tip' | 'warn' | 'analogy' | 'memory', title? }`.
- `Formula` `{ tex, block?, label?, symbols? }`: KaTeX. Use `\text{…}` for word subscripts: `V_{\text{pk}}`.
- `Abbr` `{ t, text? }`: abbreviation with tooltip.

Static figures: build SVG strings in the `<script>` (e.g. with `wavesSvg`) and render with `{@html …}` inside
`<div class="fig">`. Give every SVG `role="img"` and an `aria-label`.

## 4. Widgets

Widgets are what make the site fun. Aim for **4–7 per module**, each a small game or lab with a goal,
not a slider demo. Good patterns from the reference modules: missions that tick off (`SineWheel`,
`Sampler`), measure-it-yourself with Check/Show me/New (`ScopeLab`, `CircuitSolver`), puzzles
(`MysteryTones`), matching/building (`WaveBuilder`), live simulations (`Waterfall`).

Rules:
- `const w = useWidget()` (from `#lib/components/lesson/context.svelte`) and call `w.complete()` once the
  challenge is met. Show progress (missions ✓/○, counters).
- **Typed numbers:** read them with `readNumber(text, unit)` from `#lib/quiz/format` (scientific notation, comma
  decimals, the unit typed after the number) and put `<NumberNote text={…} unit="…" />` next to the box. Every Check
  must answer visibly: empty, unreadable, wrong and right. Never `return` silently.
- **SSR determinism:** lesson pages are server-rendered and Svelte does not patch `{@html}` on hydration. The
  first state must be fixed (a fixed item or `makeRng(<constant>)`); use `makeRng(randomSeed())` only after the
  user clicks "New …". Never call `Math.random()`/`Date.now()` during initial render.
- Reset is free (the Widget remounts your component). Don't add your own reset.
- Use the CSS tokens from `src/app.css`: `--ink --ink-2 --muted --surface --surface-2 --surface-3 --line
  --line-strong --accent --accent-ink --accent-soft --ok --ok-soft --bad --bad-soft --info --info-soft --series
  --series-soft --series-2 --series-3 --night --night-2 --night-ink (dark "screen" colours) --radius --radius-sm
  --shadow --font-mono --font-sans`; utility classes `.btn` + `.small/.primary/.ghost/.ok`, `.row` (flex, gap via
  `style="--gap: .5rem"`), `.chip`, `.small .tiny .muted .mono`. There is no warning colour token: use `--series-2`
  (orange) or `--bad`. Figures: copy the `.fig` style from `src/lib/content/lessons/ac-signals.svelte`. Light and dark mode must both work: no hard-coded greys or blacks for ink or surface
  (an oscilloscope/waterfall screen may be dark in both modes).
- Charts: data lines `--series` (blue), then `--series-2` (orange), then `--series-3` (aqua). Label lines directly
  and use dashes as a second cue, so colour alone never carries meaning. Thin 2px lines, recessive axes, units.
- Accessibility: buttons are `<button>`, sliders have `aria-label`, SVGs have `role="img"` + a live
  `aria-label` that states the current value, status text uses `aria-live="polite"`.
- Mobile: layouts must collapse to one column under ~640px; SVGs use `viewBox` + `width:100%`.
- Svelte 5 runes only (`$state`, `$derived`, `$derived.by`, `$effect`, `$props`). Class lists use the array/object
  form `class={['btn', on && 'primary']}` (not `class:`). Audio via WebAudio is fine, but only on a click.

## 5. Abbreviations and formula symbols: `src/lib/content/terms/<slug>.ts`

```ts
import type { TermsFile } from '../glossary';
export const GLOSSARY: TermsFile['GLOSSARY'] = {
	SWR: { full: 'Standing wave ratio', note: 'One plain sentence on what it means.' }
};
export const SYMBOLS: TermsFile['SYMBOLS'] = {
	X_L: { sym: 'X_L', name: 'Inductive reactance: how strongly a coil resists AC', unit: 'ohms (Ω)' }
};
```

- Before adding a key, check it isn't already defined: `grep -rn "^\s*'\?KEY'\?:" src/lib/content/glossary.ts
  src/lib/content/symbols.ts src/lib/content/terms/`. A test fails on duplicates. Q-codes are built in.
- Symbol keys are TeX atoms: a letter or Greek name plus `_subscript`: `V_{\text{pk}}` → `V_pk`, `\theta_i`
  → `theta_i`, `\text{MUF}` → `MUF`, `\lambda` → `lambda`. Look at `src/lib/content/symbols.ts` for the core set.
- If a letter means something else in one formula (E = energy, not EMF), pass `symbols={{ E: {…} }}` to that
  `<Formula>`.

## 6. The question bank: `src/lib/quiz/bank/<slug>.ts`

Aim for **35–50 questions**, at least 3 per block, ids prefixed with a 2–3 letter module prefix (`ds-…`).
Each question names the `block` it practises; set `section` per question when it differs from the bank's
default (the module's `sections` in modules.ts; the exam blueprint is in `BLUEPRINT`).

```ts
import { defineBank, choicesFrom } from './define';
import { sig, num, plain, si } from '../format';
export default defineBank('dsp-sdr', 'A3', [
  { id: 'ds-fft-name', type: 'mc', difficulty: 1, block: 'domains', prompt: '…?', choices: ['correct', 'w1', 'w2', 'w3'], correct: 0, explain: '…' },
  { id: 'ds-nyquist-min', type: 'gen', difficulty: 2, block: 'sampling', generate: (r) => {
      const f = r.pick([3, 4, 5, 8, 10, 15, 20]);
      return { type: 'numeric', prompt: `… ${f} kHz …? Answer in kHz.`, answer: 2 * f, unit: 'kHz',
               distractors: [f, 4 * f, f / 2], explain: `…` };
  } },
  { id: '…', type: 'order', …, items: ['first', 'second', …] },
  { id: '…', type: 'match', …, pairs: [['left', 'right'], …] }
]);
```

- Types: `mc` (choices; `correct` index; `keepOrder` for ordered scales or "all of the above"), `numeric`
  (answer + unit + tolerance (default 2 %) + `distractors` used when the exam shows it as multiple choice),
  `order`, `match`, and `gen` (a function of the seeded rng returning any of those, for parametric variety).
- Numeric prompts end with `Answer in <unit>.` (exam mode strips it, since choices then carry the unit).
- Every wrong choice targets a real misconception (wrong formula, ×1000 prefix slip, peak vs rms,
  half vs double, confusing two terms). See `docs/research.md` §5–§8 for patterns and the misconception list.
- Explanations teach: show the working (`2 × 8 kHz = 16 kHz`), and say why the tempting wrong answer is wrong.
- Use `gen` for calculations and for "which of these" questions drawn from a pool (`choicesFrom(r, correct,
  wrongPool)` dedupes and samples 3 wrong ones). Keep numbers tidy (values an exam would use).
- Prompts/choices may hold small HTML (`<b>`, `<sub>`) and a `figure` (an SVG string). Choices may be SVGs.
- Difficulty: 1 = recall, 2 = understand/one-step calculation, 3 = multi-step or tricky. Mix roughly 40/40/20.
- Never show e-notation; `num()`/`plain()` print plain digits. Prefer sensible units (µs, kHz, MHz).

## 7. Checking your work

Other modules are being built **at the same time in this same folder**. Expect other people's half-finished
files; judge only your own module, and never edit, revert, format or delete files outside your module (beyond
the small shared edits listed below). Never run `git stash/checkout/reset/clean`, `npm install`, `prettier` on
the whole repo, or `pkill`/`kill` anything you didn't start.

Shared files you may touch, and only with a small, targeted Edit (never rewrite the whole file):
`src/lib/content/modules.ts` (your own entry only), `src/app.css` (append a token only if truly needed).

Commands (use your assigned PORT, e.g. 5201):
```sh
# unit + bank tests for your module (STRESS_SEEDS=400 before you finish)
STRESS_MODULE=<slug> STRESS_SEEDS=400 npx vitest run src/lib/quiz/bank.stress src/lib/content src/lib/<your helper tests>
# types: list only problems in your files
npx svelte-check --tsconfig ./tsconfig.json --output machine 2>&1 | grep -E "ERROR|WARNING" | grep -E "<slug>|/<slug>/"
# dev server in the background, own dependency cache, then stop it when done
DATABASE_URL=postgres://harec:harec@127.0.0.1:5491/harec VITE_CACHE_DIR=node_modules/.vite-<slug> npx vite dev --port $PORT --strictPort > <scratch>/dev.log 2>&1 &
pkill -f "vite dev --port $PORT"
```

Look at what you built, with Playwright (Node script; import from
`/home/andrej/gh/radio/node_modules/playwright/index.mjs`; see `/tmp/claude-1000/s/625941709469/scratchpad/ac.mjs`
for a full example): open `http://localhost:$PORT/learn/<slug>`, expand blocks (`section.block > button.head`),
screenshot each widget (`page.locator('.widget').filter({ hasText: '<title>' })`) before and after interacting,
in light mode and once in dark mode (`colorScheme: 'dark'` on the context) and at a 390px-wide viewport, and
collect console errors. **Open every screenshot with the Read tool and look at it**: overlapping labels,
clipped text, unreadable contrast, a visual that doesn't match the numbers, or a challenge that can't be
completed are bugs. Also start the chapter quiz at `/learn/<slug>/quiz` once and check that its questions render.

Keep screenshots and scripts in your own scratch folder, not in the repo.

## 8. Done means

- Lesson with 6–10 blocks, each with a gist and ≥1 Check; 4–7 widgets with clear challenges that complete.
- 35–50 questions; every block has ≥3; 400-seed stress test passes for your module.
- No svelte-check errors or new warnings in your files; no console errors on the lesson page.
- Every abbreviation tagged and defined; every formula symbol explained; nothing used before it is taught.
- Screenshots looked at in light, dark and mobile: nothing overlaps, clips or misleads.
- `ready: true` with an accurate `blurb` and `topics` in modules.ts.
