/**
 * Operating procedures and the code of conduct (chapters 28–29): the module's cast of call signs, the RST scales,
 * the call-format checker used by CallBuilder, readability masks for SignalReport, the pile-up script, and the
 * pools the question bank draws from. Everything here is pure and deterministic for a given seed.
 */
import { makeRng, type Rng } from "#lib/quiz/rng";

// ── the cast (all fictional) ────────────────────────────────────────────────

/** You, throughout the module. */
export const ME = "EI4QXZ";
export const CAST = {
  me: ME,
  /** a newcomer friend */
  friend: "EI8JMS",
  usa: "K2WQV",
  germany: "DL7XQ",
  /** your sked partner */
  sked: "OM3TKX",
  japan: "JA1QZV",
  /** a rare DX station (Tristan da Cunha prefix, made-up suffix) */
  dx: "ZD9QX",
  /** the hidden-station game on 2 m */
  stationA: "EI3PQA",
  stationB: "EI6TKB",
  answerer: "EI9KRT",
} as const;

/** Other call signs for questions, so the bank doesn't always use the same pair. */
export const CALL_POOL = ["EI4QXZ", "EI8JMS", "EI2FTB", "EI7RNL", "EI5HWK"];
export const OTHER_POOL = [
  "DL7XQ",
  "OM3TKX",
  "K2WQV",
  "F4GZT",
  "SP6RKB",
  "G0XMV",
  "ON3VLA",
];

// ── RST ─────────────────────────────────────────────────────────────────────

export type Mode = "phone" | "cw";

/** Readability, R1–R5: the one table to learn by heart. Index = R value. */
export const R_SCALE = [
  "",
  "Unreadable",
  "Barely readable, occasional words distinguishable",
  "Readable with considerable difficulty",
  "Readable with practically no difficulty",
  "Perfectly readable",
];
/** Short labels for buttons. */
export const R_SHORT = [
  "",
  "unreadable",
  "barely readable",
  "considerable difficulty",
  "practically no difficulty",
  "perfectly readable",
];

/** Strength, S1–S9 (for reference only: in practice you read the S-meter). Index = S value. */
export const S_SCALE = [
  "",
  "Faint, barely there",
  "Very weak",
  "Weak",
  "Fair",
  "Fairly good",
  "Good",
  "Moderately strong",
  "Strong",
  "Very strong",
];

/** Tone, T1–T9, in our own words (for reference only: just know that anything below 9 means trouble). */
export const T_SCALE = [
  "",
  "Extremely rough, hissing",
  "Very rough buzz, nothing musical about it",
  "Rough buzz with a hint of a note",
  "Rough note, a little smoothing",
  "Smoothed, but with a strong ripple wobble",
  "A clear note with a definite ripple",
  "Nearly pure, a trace of ripple",
  "Nearly perfect, the slightest wobble",
  "Perfect tone, no ripple at all",
];

export interface Report {
  r: number;
  s: number;
  /** dB over S9 (only when s = 9) */
  over?: number;
  /** tone, CW and digital only */
  t?: number;
}

/** "59", "59+20", "579". */
export function formatReport(rep: Report, mode: Mode): string {
  const over = rep.s === 9 && rep.over ? `+${rep.over}` : "";
  return mode === "phone"
    ? `${rep.r}${rep.s}${over}`
    : `${rep.r}${rep.s}${rep.t ?? 9}${over}`;
}

/** "perfectly readable, very strong signals, 20 dB over S9, perfect tone" */
export function describeReport(rep: Report, mode: Mode): string {
  const parts = [
    R_SCALE[rep.r].toLowerCase(),
    `${S_SCALE[rep.s].toLowerCase()} signals (S${rep.s})`,
  ];
  if (rep.s === 9 && rep.over) parts.push(`${rep.over} dB over S9`);
  if (mode === "cw")
    parts.push(
      rep.t === 9 || rep.t === undefined
        ? "perfect tone"
        : `tone T${rep.t}: something is wrong with the transmitter`,
    );
  return parts.join(", ");
}

// ── readability: what a listener actually copies ────────────────────────────

export interface Word {
  text: string;
  /** fully lost */
  lost: boolean;
  /** one letter blurred, still guessable */
  blurred: boolean;
}

const BLOCK = "▒";
const isWordLike = (w: string) => /[A-Za-z0-9]/.test(w);

/**
 * Turns a transmission into what you would copy at readability r (1–5). Fixed for a given seed, so the server and the
 * browser agree. R5 nothing lost; R4 two words each lose one letter; R3 about a third of the words lost; R2 only three
 * words survive; R1 nothing survives.
 */
export function readabilityMask(text: string, r: number, seed = 1): Word[] {
  const words = text
    .split(" ")
    .map((t) => ({ text: t, lost: false, blurred: false }));
  const idx = words
    .map((w, i) => (isWordLike(w.text) ? i : -1))
    .filter((i) => i >= 0);
  const rng = makeRng(seed * 131 + r);
  if (r >= 5) return words;
  if (r === 4) {
    const long = idx.filter(
      (i) => words[i].text.replace(/[^A-Za-z]/g, "").length >= 4,
    );
    for (const i of rng.sample(long, Math.min(2, long.length))) {
      const w = words[i].text;
      const letters = [...w]
        .map((c, j) => (/[A-Za-z]/.test(c) && j > 0 ? j : -1))
        .filter((j) => j > 0);
      const j = rng.pick(letters);
      words[i] = {
        text: w.slice(0, j) + BLOCK + w.slice(j + 1),
        lost: false,
        blurred: true,
      };
    }
    return words;
  }
  const keep =
    r === 3
      ? idx.length - Math.round(idx.length / 3)
      : r === 2
        ? Math.min(3, idx.length)
        : 0;
  const kept = new Set(rng.sample(idx, keep));
  for (const i of idx)
    if (!kept.has(i))
      words[i] = {
        text: BLOCK.repeat(Math.max(2, words[i].text.length)),
        lost: true,
        blurred: false,
      };
  return words;
}

// ── building a call: the CallBuilder checker ────────────────────────────────

export const TILE = {
  cq: "CQ CQ CQ",
  cqDx: "CQ DX CQ DX CQ DX",
  cqJa: "CQ JA CQ JA CQ JA",
  sked3: `${CAST.sked} ${CAST.sked} ${CAST.sked}`,
  de1: CAST.germany,
  me3: `${ME} ${ME} ${ME}`,
  me1: ME,
  suffix: ME.slice(2),
  from: "from",
  thisIs: "this is",
  DE: "DE",
  SKED: "SKED",
  outside: "outside Europe",
  K: "K",
  KN: "KN",
  AR: "<AR>",
  over: "over",
  standingBy: "standing by",
  onSked: "calling on sked and listening for you",
} as const;

export const TILE_GROUPS: { name: string; tiles: string[] }[] = [
  {
    name: "Who",
    tiles: [
      TILE.cq,
      TILE.cqDx,
      TILE.cqJa,
      TILE.sked3,
      TILE.de1,
      TILE.me3,
      TILE.me1,
      TILE.suffix,
    ],
  },
  {
    name: "Link",
    tiles: [TILE.from, TILE.thisIs, TILE.DE, TILE.SKED, TILE.outside],
  },
  {
    name: "End",
    tiles: [TILE.K, TILE.KN, TILE.AR, TILE.over, TILE.standingBy, TILE.onSked],
  },
];

export type CallKind = "cq" | "sked" | "answer";

export interface CallMission {
  id: string;
  mode: Mode;
  kind: CallKind;
  /** what the student must do */
  goal: string;
  /** accepted forms: each slot lists its alternatives; '' makes a slot optional */
  accept: string[][][];
  /** shown once it is right */
  why: string;
}

const PHONE_LINK = [TILE.from, TILE.thisIs];

export const CALL_MISSIONS: CallMission[] = [
  {
    id: "cq-phone",
    mode: "phone",
    kind: "cq",
    goal: "Call CQ: any station may answer.",
    accept: [[[TILE.cq], PHONE_LINK, [TILE.me3], [TILE.standingBy]]],
    why: "CQ three times, “from”, your call three times, then “standing by” to hand over to anyone.",
  },
  {
    id: "cq-cw",
    mode: "cw",
    kind: "cq",
    goal: "Call CQ: any station may answer.",
    accept: [[[TILE.cq], [TILE.DE], [TILE.me3], [TILE.AR, ""], [TILE.K]]],
    why: "CQ CQ CQ DE, your call three times, then K: the invitation for anyone to transmit.",
  },
  {
    id: "cq-ja",
    mode: "cw",
    kind: "cq",
    goal: "Call CQ so that only stations in Japan reply.",
    accept: [[[TILE.cqJa], [TILE.DE], [TILE.me3], [TILE.AR, ""], [TILE.K]]],
    why: "JA is the prefix that stands for all of Japan, so CQ JA asks for Japanese stations only.",
  },
  {
    id: "cq-dx",
    mode: "phone",
    kind: "cq",
    goal: "Call CQ DX, making clear that you want stations outside Europe.",
    accept: [
      [[TILE.cqDx], [TILE.outside], PHONE_LINK, [TILE.me3], [TILE.standingBy]],
    ],
    why: "From Ireland on HF, DX means another continent. “Outside Europe” says so in plain words.",
  },
  {
    id: "sked-cw",
    mode: "cw",
    kind: "sked",
    goal: `Call your sked partner ${CAST.sked}, and make clear nobody else should reply.`,
    accept: [[[TILE.sked3], [TILE.SKED, ""], [TILE.DE], [TILE.me3], [TILE.KN]]],
    why: `A sked is a call to one station, so no CQ. KN at the end means “only ${CAST.sked}, please”.`,
  },
  {
    id: "sked-phone",
    mode: "phone",
    kind: "sked",
    goal: `Call your sked partner ${CAST.sked}.`,
    accept: [
      [[TILE.sked3], PHONE_LINK, [TILE.me3], [TILE.onSked, TILE.standingBy]],
    ],
    why: "Their call three times, then yours three times. “Calling on sked and listening for you” tells everyone else it’s a planned contact.",
  },
  {
    id: "answer-phone",
    mode: "phone",
    kind: "answer",
    goal: `${CAST.germany} has just called CQ. Answer it.`,
    accept: [
      [[TILE.de1], [...PHONE_LINK, ""], [TILE.me1], [TILE.over]],
      [[TILE.thisIs], [TILE.me1], [TILE.over]],
      [[TILE.me1], [TILE.over, ""]],
    ],
    why: "Their call is optional, yours is not. Once is enough: they will read back what they heard.",
  },
  {
    id: "answer-cw",
    mode: "cw",
    kind: "answer",
    goal: `${CAST.germany} has just called CQ in Morse. Answer it.`,
    accept: [
      [[TILE.de1, ""], [TILE.DE], [TILE.me1], [TILE.KN]],
      [[TILE.me1], [TILE.KN, ""]],
    ],
    why: `Their call is optional, yours is not. KN hands back to ${CAST.germany} only.`,
  },
];

/** Every accepted tile sequence of a mission. */
export function acceptedForms(m: CallMission): string[][] {
  const out: string[][] = [];
  for (const pattern of m.accept) {
    let seqs: string[][] = [[]];
    for (const slot of pattern)
      seqs = seqs.flatMap((s) => slot.map((alt) => (alt ? [...s, alt] : s)));
    out.push(...seqs);
  }
  return out;
}

export interface CallVerdict {
  ok: boolean;
  /** why it is right, or the first rule it breaks */
  text: string;
  /** a remark on an accepted form */
  note?: string;
}

const PHONE_ONLY: string[] = [
  TILE.from,
  TILE.thisIs,
  TILE.over,
  TILE.standingBy,
  TILE.onSked,
  TILE.outside,
];
const CW_ONLY: string[] = [TILE.DE, TILE.K, TILE.KN, TILE.AR, TILE.SKED];
const CQS: string[] = [TILE.cq, TILE.cqDx, TILE.cqJa];
const MINE: string[] = [TILE.me1, TILE.me3, TILE.suffix];
const LINKS: string[] = [TILE.from, TILE.thisIs, TILE.DE];
const ENDS: string[] = [
  TILE.K,
  TILE.KN,
  TILE.AR,
  TILE.over,
  TILE.standingBy,
  TILE.onSked,
];

/** Checks a built transmission. Wrong ones get the first broken rule, in a fixed order. */
export function checkCall(m: CallMission, seq: string[]): CallVerdict {
  const same = (a: string[], b: string[]) =>
    a.length === b.length && a.every((x, i) => x === b[i]);
  if (acceptedForms(m).some((f) => same(f, seq)))
    return { ok: true, text: m.why };
  // answering in Morse with K instead of KN: fine, just not the neatest
  if (m.id === "answer-cw" && seq.at(-1) === TILE.K) {
    const asKn = [...seq.slice(0, -1), TILE.KN];
    if (acceptedForms(m).some((f) => same(f, asKn)))
      return {
        ok: true,
        text: `Their call is optional, yours is not. K hands the turn back to ${CAST.germany}.`,
        note: `K works (many operators send it), but KN is neater: it says only ${CAST.germany} should reply.`,
      };
  }
  return { ok: false, text: diagnose(m, seq) };
}

function diagnose(m: CallMission, seq: string[]): string {
  const has = (t: string) => seq.includes(t);
  const at = (t: string) => seq.indexOf(t);
  if (!seq.length) return "Tap some tiles to build your transmission first.";
  if (has(TILE.suffix))
    return `Always give your full call sign, ${ME}. Just “${TILE.suffix}” doesn’t identify you, and in Ireland it’s illegal.`;
  if (new Set(seq).size < seq.length)
    return "Each tile once is enough: no repeats.";
  if (seq.filter((t) => CQS.includes(t)).length > 1)
    return "Use just one of the CQ tiles: the one that asks for the stations you want.";
  if (seq.filter((t) => LINKS.includes(t)).length > 1)
    return "One linking word is enough: pick one of them.";
  if (has(TILE.me1) && has(TILE.me3))
    return `Your call is in there twice: use one ${ME} tile only.`;

  // their call (or CQ) first, then yours
  const mine = seq.findIndex((t) => MINE.includes(t));
  const theirs = seq.findIndex(
    (t) => CQS.includes(t) || t === TILE.sked3 || t === TILE.de1,
  );
  if (mine >= 0 && theirs > mine)
    return "Wrong order: the station you are calling (or CQ) comes first, then your own call.";

  // mode words
  if (m.mode === "phone") {
    const cw = seq.find((t) => CW_ONLY.includes(t));
    if (cw === TILE.DE)
      return "DE is Morse. On phone, say “from” or “this is”.";
    if (cw === TILE.SKED)
      return "SKED is the Morse shorthand. On phone, say it in words: “calling on sked and listening for you”.";
    if (cw)
      return `${cw} is a Morse ending. On phone, finish with ${m.kind === "answer" ? "“over”" : "“standing by”"}.`;
  } else {
    const ph = seq.find((t) => PHONE_ONLY.includes(t));
    if (ph === TILE.from || ph === TILE.thisIs)
      return `“${ph}” is for phone. In Morse, send DE between the calls.`;
    if (ph === TILE.outside)
      return "“Outside Europe” is phone wording, and this mission doesn’t need it.";
    if (ph)
      return `“${ph}” is spoken phone language. In Morse, end with ${m.kind === "cq" ? "K" : "KN"}.`;
  }

  // the right kind of call
  const cqUsed = seq.find((t) => CQS.includes(t));
  if (m.kind === "sked") {
    if (cqUsed)
      return `Never call CQ for a sked: a CQ is for anyone, but this call is only for ${CAST.sked}.`;
    if (has(TILE.de1)) return `Wrong station: your sked is with ${CAST.sked}.`;
    if (!has(TILE.sked3))
      return `Start with your partner’s call, ${CAST.sked}, three times.`;
  }
  if (m.kind === "answer") {
    if (cqUsed)
      return `You are answering ${CAST.germany}, not calling CQ yourself.`;
    if (has(TILE.sked3))
      return `Wrong station: you are answering ${CAST.germany}.`;
    if (has(TILE.me3))
      return "No need to repeat your call three times when you answer: once is enough. The CQ station will read back what it heard.";
  }
  if (m.kind === "cq") {
    if (has(TILE.sked3) || has(TILE.de1))
      return "This is a CQ, a call to anyone: start with CQ, not a station’s call sign.";
    if (!cqUsed) return "Start with the CQ tile: it is the general call.";
    if (m.id === "cq-ja" && cqUsed !== TILE.cqJa)
      return "Narrow it down to Japan: put its prefix, JA, after each CQ.";
    if (m.id === "cq-dx" && cqUsed !== TILE.cqDx)
      return "You want far-away stations only: use the CQ DX tile.";
    if ((m.id === "cq-phone" || m.id === "cq-cw") && cqUsed !== TILE.cq)
      return "This CQ is for any station at all, so plain CQ CQ CQ.";
  }

  // endings: an ending tile goes last (<AR> has its own rules below)
  const end = seq.at(-1)!;
  const early = seq
    .slice(0, -1)
    .find((t) => ENDS.includes(t) && t !== TILE.AR);
  if (early)
    return `“${early}” is how you finish: put it last, with nothing after it.`;
  if (m.mode === "cw") {
    if (end === TILE.AR)
      return `<AR> means “end of message”. On its own it doesn’t invite anyone to reply: ${m.kind === "cq" ? "add K after it" : "end with KN"}.`;
    if (has(TILE.AR) && m.kind !== "cq")
      return `Leave <AR> out here: the format is ${m.kind === "sked" ? "THEM ×3 DE ME ×3 KN" : "DE ME KN"}.`;
    if (has(TILE.AR) && at(TILE.AR) !== seq.length - 2)
      return "<AR> goes just before the final K.";
    if (m.kind === "cq" && end === TILE.KN)
      return "KN invites only one station, but a CQ is for anyone: end with K.";
    if (m.kind === "sked" && end === TILE.K)
      return `K lets anyone join in. To keep it to ${CAST.sked}, end with KN.`;
    if (!ENDS.includes(end) && m.kind !== "answer")
      return `End with ${m.kind === "sked" ? "KN" : "K"} so they know it is their turn.`;
  } else {
    if (m.kind === "cq" && end === TILE.onSked)
      return "That ending is for a sked. A CQ ends with “standing by”.";
    if (m.kind === "cq" && end === TILE.over)
      return "A CQ ends with “standing by”: you are waiting for anyone to call.";
    if (m.kind === "answer" && (end === TILE.standingBy || end === TILE.onSked))
      return "When you answer, end with “over” (or just your call).";
    if (m.kind === "sked" && end === TILE.over)
      return "End a sked call with “standing by” or “calling on sked and listening for you”.";
    if (!ENDS.includes(end) && m.kind !== "answer")
      return "End with “standing by” so they know it is their turn.";
  }

  // your call three times in a call
  if (m.kind !== "answer" && has(TILE.me1))
    return "In a CQ or a sked call, give your call sign three times so it can be caught through noise.";
  if (!seq.some((t) => t === TILE.me1 || t === TILE.me3))
    return `You haven’t identified: put your call, ${ME}, in.`;

  // links: the link word sits just before your own call sign
  const link = seq.find((t) => LINKS.includes(t));
  if (link && !MINE.includes(seq[at(link) + 1]))
    return `“${link}” goes just before your own call sign: the station you are calling comes first.`;
  if (m.kind === "answer" && has(TILE.from) && !has(TILE.de1))
    return `“From” follows their call sign. If you leave their call out, say “this is” instead.`;
  if (m.kind === "answer" && m.mode === "cw" && has(TILE.de1) && !has(TILE.DE))
    return "Put DE (“from”) between their call and your own.";
  if (m.mode === "cw" && m.kind !== "answer" && !has(TILE.DE))
    return "Put DE (“from”) between the call and your own call sign.";
  if (
    m.mode === "phone" &&
    m.kind !== "answer" &&
    !has(TILE.from) &&
    !has(TILE.thisIs)
  )
    return "Put “from” (or “this is”) between the call and your own call sign.";
  if (m.id === "cq-dx" && !has(TILE.outside))
    return "Add “outside Europe” to make clear who you want to hear from.";
  if (m.id === "cq-dx" && at(TILE.outside) !== 1)
    return "“Outside Europe” goes straight after the CQ DX, before “from” and your call.";
  if (m.id !== "cq-dx" && has(TILE.outside))
    return "“Outside Europe” only belongs in a CQ DX.";
  if (has(TILE.SKED) && m.kind !== "sked")
    return "SKED only belongs in a call to your sked partner.";
  if (has(TILE.SKED) && at(TILE.SKED) !== 1)
    return `SKED goes straight after ${CAST.sked}’s call, before DE.`;
  if (
    m.kind === "answer" &&
    m.mode === "cw" &&
    end !== TILE.KN &&
    (end !== TILE.me1 || has(TILE.DE))
  )
    return "End your answer with KN (or send your call on its own).";
  if (
    m.kind === "answer" &&
    m.mode === "phone" &&
    (has(TILE.de1) || has(TILE.thisIs)) &&
    end !== TILE.over
  )
    return "End with “over” to hand back.";
  return "Not quite. Check the order: who you are calling, the link word, your call, then the ending.";
}

/** A correct example for the "Show me" button: the first accepted form. */
export const exampleCall = (m: CallMission) => acceptedForms(m)[0].join(" ");

// ── pile-up ────────────────────────────────────────────────────────────────

export type DxState = "tx" | "listening" | "working";
export interface PileOption {
  text: string;
  ok: boolean;
  /** shown after picking: the rule */
  why: string;
}
export interface PileStep {
  /** what the DX sends (null: no DX line, just the crowd) */
  dx: string | null;
  state: DxState;
  /** a short hint shown under the DX line */
  note?: string;
  options: PileOption[];
  /** what you transmit when you pick the right option (shown in the log) */
  you?: string;
  /** picking the right option here sets your transmitter to the split frequency */
  splits?: true;
  /** picking the right option here puts you in the DX's log */
  logs?: true;
}
export interface PileUp {
  dx: string;
  rx: number;
  /** your transmit frequency once you set up split */
  tx: number;
  up: number;
  steps: PileStep[];
}

const WORKED_POOL = ["K2WQV", "JA1QZV", "DL7XQ", "VK3TGA", "PY2MRB", "SP6RKB"];
const AREAS: { say: string; who: string }[] = [
  { say: "Japan only, JA only please", who: "Japanese stations" },
  { say: "North America only please", who: "North American stations" },
  {
    say: "Oceania only, VK and ZL please",
    who: "stations in Australia and New Zealand",
  },
  { say: "South America only please", who: "South American stations" },
];
const NOT_ME = ["EA5Q?", "DL7X?", "K2W?", "G0X?", "SP6R?"];
const IS_ME = ["EI4Q?", "QXZ?", "EI4QX?"];

/** The scripted pile-up. No rng: the fixed first run. With an rng: a variant with other calls and areas. */
export function pileUpScript(r?: Rng): PileUp {
  const rng = r ?? makeRng(17);
  const up = r ? r.pick([5, 10]) : 5;
  const worked = r ? r.pick(WORKED_POOL) : "K2WQV";
  const area = r ? r.pick(AREAS) : AREAS[0];
  const notMe = r ? r.pick(NOT_ME) : "EA5Q?";
  const isMe = r ? r.pick(IS_ME) : "EI4Q?";
  const rx = 14.195;
  const tx = Math.round((rx + up / 1000) * 1000) / 1000;
  const dx = CAST.dx;
  const steps: PileStep[] = [
    {
      dx: null,
      state: "tx",
      note: "A wall of callers. Somewhere underneath, a faint station is working them one by one.",
      options: [
        {
          text: "Listen first: learn its call sign, where it listens and how it works",
          ok: true,
          why: "Right. If you don’t know the DX’s call and where it listens, you can only add to the noise.",
        },
        {
          text: "Start calling straight away: the early bird gets the worm",
          ok: false,
          why: "Calling before you know the call sign or where the DX listens just adds to the noise.",
        },
        {
          text: "Ask on the frequency: “Who is the DX?”",
          ok: false,
          why: "Asking on the DX frequency adds more interference. Listen, and you will hear the call soon enough.",
        },
      ],
    },
    {
      dx: `${dx} listening up ${up}`,
      state: "tx",
      note: `“Up ${up}” means the DX transmits here but listens ${up} kHz higher: working split.`,
      options: [
        {
          text: `Keep receiving on ${rx.toFixed(3)} MHz and set your transmitter to ${tx.toFixed(3)} MHz`,
          ok: true,
          why: `Right: you must hear the DX on ${rx.toFixed(3)} and be heard where it listens, ${tx.toFixed(3)}.`,
        },
        {
          text: `Call on ${rx.toFixed(3)} MHz, where you can hear it`,
          ok: false,
          why: `The DX isn’t listening there. You would only cover its signal for everyone else. Transmit ${up} kHz up.`,
        },
        {
          text: "Send “UP! UP!” to tell the others",
          ok: false,
          why: "Policing the frequency is just more interference. Never do it.",
        },
      ],
      you: `(transmitter set to ${tx.toFixed(3)} MHz)`,
      splits: true,
    },
    {
      dx: `${worked} 59`,
      state: "working",
      options: [
        {
          text: "Wait: it is in a contact",
          ok: true,
          why: `Right. Calling now would cover ${worked}’s reply.`,
        },
        {
          text: "Call now, to be first in the queue",
          ok: false,
          why: `The DX is working ${worked}. Calling now covers their reply. Wait for “QRZ?” or “thank you”.`,
        },
        {
          text: `Send “${ME.slice(3)}” quickly in a gap`,
          ok: false,
          why: "Never call in the middle of someone else’s contact, and never with a partial call.",
        },
      ],
    },
    {
      dx: "Thank you. QRZ?",
      state: "listening",
      options: [
        {
          text: `Send “${ME}” once, then listen`,
          ok: true,
          why: "Right: full call, once (twice at most), then listen for the DX’s reply.",
        },
        {
          text: `Send “${ME.slice(3)} ${ME.slice(3)} ${ME.slice(3)}”`,
          ok: false,
          why: "A partial call isn’t a call sign. Always your full call, and in Ireland anything else is illegal.",
        },
        {
          text: "Send your call over and over for 20 seconds",
          ok: false,
          why: "If you’re still calling, you can’t hear the DX answer someone, maybe you. Call once, then listen.",
        },
      ],
      you: ME,
    },
    {
      dx: area.say,
      state: "listening",
      options: [
        {
          text: "Wait quietly",
          ok: true,
          why: `Right: the DX is only listening for ${area.who}. Your turn will come.`,
        },
        {
          text: "Call anyway: it might pick you",
          ok: false,
          why: `The DX asked for ${area.who} only. Calling now is ignoring its instructions.`,
        },
        {
          text: "Ask when it will be Europe’s turn",
          ok: false,
          why: "Any transmission now is interference. Follow the instructions and wait.",
        },
      ],
    },
    {
      dx: `${notMe} ${notMe}`,
      state: "listening",
      note: "A partial call: the DX caught only part of somebody’s call sign.",
      options: [
        {
          text: "Stay quiet: that isn’t you",
          ok: true,
          why: `Right. ${notMe} doesn’t match ${ME}, so only the station it fits should answer.`,
        },
        {
          text: "Call: it might have misheard you",
          ok: false,
          why: `Only the station that matches ${notMe} should answer. Everyone else waits.`,
        },
        {
          text: `Reply “No, ${ME}!”`,
          ok: false,
          why: "That covers the station the DX is trying to work. Stay quiet.",
        },
      ],
    },
    {
      dx: "Europe, QRZ?",
      state: "listening",
      options: [
        {
          text: `Send “${ME}” once`,
          ok: true,
          why: "Right: Europe’s turn. Full call, once.",
        },
        {
          text: `Send “${ME} ${ME} ${ME} ${ME}”`,
          ok: false,
          why: "Four times is too long: you’d still be calling while the DX answers. Once or twice, then listen.",
        },
        {
          text: "Send “QRZ?” back",
          ok: false,
          why: "QRZ? asks who is calling. The DX is asking you: answer with your call sign.",
        },
      ],
      you: ME,
    },
    {
      dx: `${isMe} ${isMe}`,
      state: "listening",
      note: "Part of a call sign again. Does it fit yours?",
      options: [
        {
          text: `Send your full call: “${ME}”`,
          ok: true,
          why: `Right: ${isMe} fits ${ME}. Give the full call so the DX can complete it.`,
        },
        {
          text: "Stay quiet: it didn’t say your whole call",
          ok: false,
          why: `${isMe} fits ${ME}. That’s the DX asking for you: answer with your full call.`,
        },
        {
          text: `Send just “${ME.slice(3)}”`,
          ok: false,
          why: "Always your full call sign, never just the end of it.",
        },
      ],
      you: ME,
    },
    {
      dx: `${ME} 59`,
      state: "working",
      note: "It’s you! Keep it short: dozens are waiting.",
      options: [
        {
          text: "“59, thanks, 73”",
          ok: true,
          why: "Right: the bare minimum. In a pile-up everyone gets 59 and a thank-you.",
        },
        {
          text: "Give your name, your town and the weather",
          ok: false,
          why: "A pile-up is not the time for a chat. Dozens of people are waiting: report and thanks, that’s all.",
        },
        {
          text: "“Please repeat my call sign?”",
          ok: false,
          why: `It sent ${ME}: you’re in. Asking again wastes everyone’s time.`,
        },
      ],
      you: "59, thanks, 73",
      logs: true,
    },
    {
      dx: "Thanks. QRZ?",
      state: "listening",
      options: [
        {
          text: "Nothing: you’re in the log, let others have their turn",
          ok: true,
          why: "Right. A good DXer works it once, then steps aside.",
        },
        {
          text: "Call again, just to be sure",
          ok: false,
          why: "It confirmed your call. A second contact takes a place someone else needs.",
        },
        {
          text: "Call again to say thanks",
          ok: false,
          why: "You already said thanks. Now it’s someone else’s turn.",
        },
      ],
    },
  ];
  // mix the option order (fixed for the first run, so server and browser agree)
  for (const s of steps) s.options = rng.shuffle(s.options);
  return { dx, rx, tx, up, steps };
}

// ── pools for the question bank ─────────────────────────────────────────────

export const HAM_WORDS: { term: string; meaning: string }[] = [
  { term: "a ham", meaning: "A radio amateur" },
  { term: "to work a station", meaning: "To make a contact with it" },
  { term: "a QSO", meaning: "A contact between radio stations" },
  { term: "a ragchew", meaning: "A long, relaxed chat on the air" },
  {
    term: "contesting",
    meaning: "Racing to log as many good contacts as you can",
  },
  { term: "OM", meaning: "A male operator, whatever his age" },
  { term: "YL", meaning: "A female operator, whatever her age" },
  { term: "73", meaning: "Best regards" },
];
/** Everyday meanings that make tempting wrong answers. */
export const HAM_FAKES = [
  "A heated argument on the air between two stations",
  "To repair a broken radio for another operator",
  "A licence class for beginners, with lower power",
  "Wishing someone good luck before a contest",
];

export const GOOD_PRACTICE = [
  "Introducing yourself by first name and call sign",
  "Spelling with the ITU phonetic alphabet only",
  "A few common Q-codes on phone, in plain sentences",
  "Chatting in Irish with another Irish speaker",
  "Ending with a simple “73”",
  "Explaining in words that you are running low power",
];
export const BAD_PRACTICE = [
  "Introducing yourself by your surname and your job title",
  "Inventing funny spelling words for your call sign",
  "Saying “ten-four” and other codes from CB radio",
  "Talking on phone in long strings of Q-codes, with few plain words",
  "Insisting that every contact must be in English",
  "Signing off every contact with “best 73s”",
  "Giving only the last letters of your call sign",
];

export const OK_TOPICS = [
  "Your new antenna",
  "The weather where you are",
  "A hike you did at the weekend",
  "What you do for a living",
  "How the band conditions are today",
  "Your other hobbies",
];
export const AVOID_TOPICS = [
  "Which political party people should vote for",
  "Why your religion is the right one",
  "Special offers from your shop",
  "A joke that mocks people from another country",
  "A rude toilet joke",
];

export const AREA_PREFIXES: { country: string; prefix: string }[] = [
  { country: "Japan", prefix: "JA" },
  { country: "Australia", prefix: "VK" },
  { country: "New Zealand", prefix: "ZL" },
  { country: "Brazil", prefix: "PY" },
  { country: "South Africa", prefix: "ZS" },
  { country: "Canada", prefix: "VE" },
  { country: "Argentina", prefix: "LU" },
];

/** Each meaning fits exactly one ending. `note` says how it differs from its nearest neighbour. */
export const MORSE_ENDINGS: { code: string; meaning: string; note: string }[] =
  [
    {
      code: "K",
      meaning: "Over: anyone may reply",
      note: "K opens the door to anyone; KN would keep it to the station you are working.",
    },
    {
      code: "KN",
      meaning: "Over: only the station I am working may reply",
      note: "KN is K with a fence round it: only your partner may answer.",
    },
    {
      code: "&lt;AR&gt;",
      meaning: "End of message, but on its own no invitation to reply",
      note: "&lt;AR&gt; only marks the end of a message. To hand over you add K after it (&lt;AR&gt; K).",
    },
    {
      code: "&lt;SK&gt;",
      meaning: "End of the contact",
      note: "&lt;SK&gt; ends the whole contact, not just one message (that is &lt;AR&gt;), and it doesn’t say you are switching off (that is CL).",
    },
    {
      code: "CL",
      meaning: "Closing down: I am switching off",
      note: "CL says your station is closing, so nobody should call you; &lt;SK&gt; only ends the contact.",
    },
  ];

export const BUSY_REPLIES = ["QRL", "C", "R", "Y", "YES"];
export const NOT_BUSY_REPLIES = ["QRL?", "QRZ?", "QSY?", "QRV?", "CQ"];

export const ILLEGAL_ACTS = [
  "Transmitting a few kHz outside the edge of an amateur band",
  "Causing harmful interference to an aircraft navigation beacon",
  "Running more power than your licence allows on that band",
  "Signing with only the last three letters of your call sign",
];
export const LEGAL_ACTS = [
  "Using a transmitter you built yourself from a magazine design",
  "Talking to an amateur in another country about the weather",
  "Running 5 W from a hilltop and saying on air that you are portable",
  "Transmitting on a band where amateurs are only secondary users",
  "Telling your contact on air that you work as a nurse",
  "Calling CQ in Irish and chatting in Irish with whoever answers",
];
