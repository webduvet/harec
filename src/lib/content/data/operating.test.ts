import { describe, it, expect } from "vitest";
import {
  ME,
  TILE,
  CALL_MISSIONS,
  acceptedForms,
  checkCall,
  exampleCall,
  formatReport,
  describeReport,
  readabilityMask,
  pileUpScript,
  OK_TOPICS,
  AVOID_TOPICS,
  GOOD_PRACTICE,
  BAD_PRACTICE,
  BUSY_REPLIES,
  NOT_BUSY_REPLIES,
  ILLEGAL_ACTS,
  LEGAL_ACTS,
  MORSE_ENDINGS,
  R_SCALE,
  S_SCALE,
  T_SCALE,
} from "./operating";
import { makeRng } from "#lib/quiz/rng";

const mission = (id: string) => CALL_MISSIONS.find((m) => m.id === id)!;
const words = (s: string) => {
  // split a spelled-out call into tiles: longest tiles first
  const tiles = Object.values(TILE).sort((a, b) => b.length - a.length);
  const out: string[] = [];
  let rest = s.trim();
  while (rest) {
    const t = tiles.find((x) => rest === x || rest.startsWith(x + " "));
    if (!t) throw new Error(`no tile for "${rest}"`);
    out.push(t);
    rest = rest.slice(t.length).trim();
  }
  return out;
};
const check = (id: string, s: string) => checkCall(mission(id), words(s));

describe("RST reports", () => {
  it("formats phone and CW reports", () => {
    expect(formatReport({ r: 5, s: 9 }, "phone")).toBe("59");
    expect(formatReport({ r: 5, s: 9, over: 20 }, "phone")).toBe("59+20");
    expect(formatReport({ r: 5, s: 7, over: 20 }, "phone")).toBe("57");
    expect(formatReport({ r: 3, s: 3, t: 9 }, "cw")).toBe("339");
    expect(formatReport({ r: 5, s: 8 }, "cw")).toBe("589");
  });
  it("describes reports in words", () => {
    expect(describeReport({ r: 5, s: 9, over: 20 }, "phone")).toBe(
      "perfectly readable, very strong signals (S9), 20 dB over S9",
    );
    expect(describeReport({ r: 5, s: 7, t: 6 }, "cw")).toContain(
      "something is wrong",
    );
  });
  it("has complete scales", () => {
    expect(R_SCALE.filter(Boolean)).toHaveLength(5);
    expect(S_SCALE.filter(Boolean)).toHaveLength(9);
    expect(T_SCALE.filter(Boolean)).toHaveLength(9);
  });
});

describe("readability masks", () => {
  const text =
    "EI4QXZ from DL7XQ thanks for the call my name is Jens and the QTH is Hamburg over";
  const n = text.split(" ").length;
  it("loses nothing at R5", () => {
    expect(readabilityMask(text, 5).every((w) => !w.lost && !w.blurred)).toBe(
      true,
    );
  });
  it("blurs exactly two words by one letter at R4", () => {
    const m = readabilityMask(text, 4);
    expect(m.filter((w) => w.blurred)).toHaveLength(2);
    expect(m.some((w) => w.lost)).toBe(false);
    for (const w of m.filter((x) => x.blurred))
      expect([...w.text].filter((c) => c === "▒")).toHaveLength(1);
  });
  it("loses about a third at R3, all but three at R2, everything at R1", () => {
    expect(readabilityMask(text, 3).filter((w) => w.lost)).toHaveLength(
      Math.round(n / 3),
    );
    expect(readabilityMask(text, 2).filter((w) => !w.lost)).toHaveLength(3);
    expect(readabilityMask(text, 1).every((w) => w.lost)).toBe(true);
  });
  it("is the same every time for a seed", () => {
    expect(readabilityMask(text, 3, 7)).toEqual(readabilityMask(text, 3, 7));
  });
});

describe("CallBuilder checker", () => {
  it("accepts every listed form of every mission, and shows a valid example", () => {
    for (const m of CALL_MISSIONS) {
      const forms = acceptedForms(m);
      expect(forms.length, m.id).toBeGreaterThan(0);
      for (const f of forms)
        expect(checkCall(m, f).ok, `${m.id}: ${f.join(" ")}`).toBe(true);
      expect(checkCall(m, words(exampleCall(m))).ok).toBe(true);
    }
  });

  it("accepts the guide’s formats", () => {
    expect(
      check("cq-phone", `CQ CQ CQ from ${ME} ${ME} ${ME} standing by`).ok,
    ).toBe(true);
    expect(
      check("cq-phone", `CQ CQ CQ this is ${ME} ${ME} ${ME} standing by`).ok,
    ).toBe(true);
    expect(check("cq-cw", `CQ CQ CQ DE ${ME} ${ME} ${ME} K`).ok).toBe(true);
    expect(check("cq-cw", `CQ CQ CQ DE ${ME} ${ME} ${ME} <AR> K`).ok).toBe(
      true,
    );
    expect(check("cq-ja", `CQ JA CQ JA CQ JA DE ${ME} ${ME} ${ME} K`).ok).toBe(
      true,
    );
    expect(
      check(
        "cq-dx",
        `CQ DX CQ DX CQ DX outside Europe this is ${ME} ${ME} ${ME} standing by`,
      ).ok,
    ).toBe(true);
    expect(
      check("sked-cw", `OM3TKX OM3TKX OM3TKX DE ${ME} ${ME} ${ME} KN`).ok,
    ).toBe(true);
    expect(
      check("sked-cw", `OM3TKX OM3TKX OM3TKX SKED DE ${ME} ${ME} ${ME} KN`).ok,
    ).toBe(true);
    expect(
      check(
        "sked-phone",
        `OM3TKX OM3TKX OM3TKX from ${ME} ${ME} ${ME} calling on sked and listening for you`,
      ).ok,
    ).toBe(true);
    expect(
      check(
        "sked-phone",
        `OM3TKX OM3TKX OM3TKX from ${ME} ${ME} ${ME} standing by`,
      ).ok,
    ).toBe(true);
    for (const s of [
      `DL7XQ from ${ME} over`,
      `this is ${ME} over`,
      `${ME} over`,
      ME,
      `DL7XQ ${ME} over`,
    ])
      expect(check("answer-phone", s).ok, s).toBe(true);
    for (const s of [`DL7XQ DE ${ME} KN`, `DE ${ME} KN`, `${ME} KN`, ME])
      expect(check("answer-cw", s).ok, s).toBe(true);
  });

  it("accepts K for KN in a Morse answer, with a note", () => {
    const v = check("answer-cw", `DL7XQ DE ${ME} K`);
    expect(v.ok).toBe(true);
    expect(v.note).toContain("KN");
    // the main text must not claim KN was sent
    expect(v.text).not.toContain("KN");
  });

  it("names the first broken rule", () => {
    const why = (id: string, s: string) => {
      const v = check(id, s);
      expect(v.ok, s).toBe(false);
      return v.text;
    };
    expect(why("cq-cw", `CQ CQ CQ DE 4QXZ K`)).toMatch(/full call/);
    expect(why("cq-cw", `${ME} ${ME} ${ME} DE CQ CQ CQ K`)).toMatch(/order/i);
    expect(
      why("cq-phone", `CQ CQ CQ DE ${ME} ${ME} ${ME} standing by`),
    ).toMatch(/DE is Morse/);
    expect(why("cq-cw", `CQ CQ CQ from ${ME} ${ME} ${ME} K`)).toMatch(
      /send DE/,
    );
    expect(why("cq-cw", `CQ CQ CQ DE ${ME} ${ME} ${ME} <AR>`)).toMatch(/add K/);
    expect(why("cq-cw", `CQ CQ CQ DE ${ME} ${ME} ${ME} KN`)).toMatch(
      /KN invites only one/,
    );
    expect(why("cq-cw", `CQ CQ CQ DE ${ME} K`)).toMatch(/three times/);
    expect(why("cq-cw", `CQ CQ CQ ${ME} ${ME} ${ME} K`)).toMatch(/Put DE/);
    expect(why("cq-cw", `CQ CQ CQ DE ${ME} ${ME} ${ME}`)).toMatch(/End with K/);
    expect(why("cq-ja", `CQ CQ CQ DE ${ME} ${ME} ${ME} K`)).toMatch(/JA/);
    expect(
      why("cq-dx", `CQ DX CQ DX CQ DX from ${ME} ${ME} ${ME} standing by`),
    ).toMatch(/outside Europe/);
    expect(
      why(
        "cq-dx",
        `CQ DX CQ DX CQ DX from ${ME} ${ME} ${ME} outside Europe standing by`,
      ),
    ).toMatch(/straight after/);
    expect(why("sked-cw", `CQ CQ CQ DE ${ME} ${ME} ${ME} KN`)).toMatch(
      /Never call CQ for a sked/,
    );
    expect(
      why("sked-cw", `OM3TKX OM3TKX OM3TKX DE ${ME} ${ME} ${ME} K`),
    ).toMatch(/end with KN/);
    expect(
      why("sked-cw", `OM3TKX OM3TKX OM3TKX DE ${ME} ${ME} ${ME} SKED KN`),
    ).toMatch(/SKED goes/);
    expect(
      why("sked-phone", `OM3TKX OM3TKX OM3TKX SKED DE ${ME} ${ME} ${ME} KN`),
    ).toMatch(/Morse/);
    expect(why("answer-phone", `DL7XQ from ${ME} ${ME} ${ME} over`)).toMatch(
      /once is enough/,
    );
    expect(why("answer-phone", `DL7XQ over`)).toMatch(/identified/);
    expect(why("answer-phone", `${ME} from DL7XQ over`)).toMatch(/order/i);
    expect(
      why("answer-phone", `CQ CQ CQ from ${ME} ${ME} ${ME} standing by`),
    ).toMatch(/not calling CQ/);
    expect(why("answer-phone", `DL7XQ from ${ME} standing by`)).toMatch(/over/);
    expect(why("answer-cw", `DL7XQ DE ${ME} over`)).toMatch(/phone/);
    expect(why("answer-cw", `DL7XQ DE ${ME} <AR>`)).toMatch(/end with KN/);
    expect(why("cq-phone", "")).toMatch(/Tap/);
    expect(
      why("cq-phone", `CQ CQ CQ ${ME} ${ME} ${ME} from standing by`),
    ).toMatch(/just before your own call/);
    expect(
      why("cq-cw", `CQ CQ CQ DE ${ME} ${ME} ${ME} K KN`),
    ).toMatch(/put it last/);
    expect(why("answer-phone", `this is ${ME}`)).toMatch(/End with “over”/);
    expect(why("answer-phone", `from ${ME} over`)).toMatch(/this is/);
    expect(why("answer-cw", `DL7XQ ${ME} KN`)).toMatch(/Put DE/);
    expect(why("answer-cw", `DE ${ME}`)).toMatch(/with KN/);
    expect(why("sked-cw", `OM3TKX OM3TKX OM3TKX over`)).toMatch(/end with KN/);
    expect(why("cq-phone", `CQ CQ CQ CQ DX CQ DX CQ DX`)).toMatch(/just one/);
    expect(
      why("sked-cw", `OM3TKX OM3TKX OM3TKX DE ${ME} ${ME} ${ME}`),
    ).toMatch(/End with KN/);
    expect(why("cq-cw", `CQ CQ CQ DE ${ME} ${ME} ${ME}`)).toMatch(/End with K so/);
  });
});

describe("pile-up script", () => {
  it("has exactly one right action per step, in a fixed first run", () => {
    const a = pileUpScript();
    expect(pileUpScript()).toEqual(a);
    expect(a.steps).toHaveLength(10);
    for (const s of a.steps)
      expect(s.options.filter((o) => o.ok)).toHaveLength(1);
    // the right option is not always in the same place
    expect(
      new Set(a.steps.map((s) => s.options.findIndex((o) => o.ok))).size,
    ).toBeGreaterThan(1);
  });
  it("marks exactly one split step and one logging step, in the right places", () => {
    const a = pileUpScript();
    const splits = a.steps.filter((s) => s.splits);
    const logs = a.steps.findIndex((s) => s.logs);
    expect(splits).toHaveLength(1);
    expect(splits[0].you).toContain(a.tx.toFixed(3));
    expect(a.steps.filter((s) => s.logs)).toHaveLength(1);
    expect(a.steps[logs].dx).toBe(`${ME} 59`);
    expect(logs).toBeLessThan(a.steps.length - 1);
  });
  it("builds sensible variants", () => {
    for (let seed = 1; seed < 60; seed++) {
      const p = pileUpScript(makeRng(seed));
      expect(p.tx).toBeCloseTo(p.rx + p.up / 1000, 6);
      for (const s of p.steps) {
        expect(s.options.filter((o) => o.ok)).toHaveLength(1);
        expect(new Set(s.options.map((o) => o.text)).size).toBe(3);
      }
      // the partial call meant for you fits your call; the other one doesn't
      const partial = (i: number) =>
        p.steps[i].dx!.split(" ")[0].replace("?", "");
      expect(ME.includes(partial(7))).toBe(true);
      expect(ME.includes(partial(5))).toBe(false);
    }
  });
});

describe("Morse endings", () => {
  const tokens = (code: string) => code.replace(/&lt;|&gt;/g, "").split(" ");
  it("have one meaning each, and no ending is part of another", () => {
    expect(new Set(MORSE_ENDINGS.map((e) => e.meaning)).size).toBe(
      MORSE_ENDINGS.length,
    );
    for (const a of MORSE_ENDINGS)
      for (const b of MORSE_ENDINGS)
        if (a !== b)
          expect(
            tokens(b.code).some((t) => tokens(a.code).includes(t)),
            `${a.code} / ${b.code}`,
          ).toBe(false);
  });
});

describe("question pools", () => {
  const disjoint = (a: string[], b: string[]) => a.filter((x) => b.includes(x));
  it("never put one item in both the right and the wrong pool", () => {
    expect(disjoint(OK_TOPICS, AVOID_TOPICS)).toEqual([]);
    expect(disjoint(GOOD_PRACTICE, BAD_PRACTICE)).toEqual([]);
    expect(disjoint(BUSY_REPLIES, NOT_BUSY_REPLIES)).toEqual([]);
    expect(disjoint(ILLEGAL_ACTS, LEGAL_ACTS)).toEqual([]);
  });
});
