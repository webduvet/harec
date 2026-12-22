import { defineBank, choicesFrom } from "./define";
import {
  ME,
  CALL_POOL,
  OTHER_POOL,
  R_SCALE,
  S_SCALE,
  HAM_WORDS,
  HAM_FAKES,
  GOOD_PRACTICE,
  BAD_PRACTICE,
  OK_TOPICS,
  AVOID_TOPICS,
  AREA_PREFIXES,
  MORSE_ENDINGS,
  BUSY_REPLIES,
  NOT_BUSY_REPLIES,
  ILLEGAL_ACTS,
  LEGAL_ACTS,
} from "../../content/data/operating";
import {
  LETTER_BY_CH,
  DIGIT_BY_CH,
  IMPOSTORS,
} from "../../content/data/phonetic";

const mono = (s: string) => `<span class="mono">${s}</span>`;
const x3 = (c: string) => `${c} ${c} ${c}`;

/** Why each good habit is good, and each bad one is bad (for explanations). */
const PRACTICE_WHY: Record<string, string> = {
  "Introducing yourself by first name and call sign":
    "hams use first names (or nicknames) with call signs; surnames are rare",
  "Spelling with the ITU phonetic alphabet only":
    "only the ITU words are understood everywhere, even through noise",
  "A few common Q-codes on phone, in plain sentences":
    "a handful of common Q-codes are fine on phone, in otherwise plain speech",
  "Chatting in Irish with another Irish speaker":
    "English is the most common language on air, but any language is fine",
  "Ending with a simple “73”": "73 already means “best regards”",
  "Explaining in words that you are running low power":
    "you may say you are on low power; you just can’t add it to your call sign",
  "Introducing yourself by your surname and your job title":
    "hams use first names; surnames and titles are rare",
  "Inventing funny spelling words for your call sign":
    "home-made words can’t be guessed through noise",
  "Saying “ten-four” and other codes from CB radio":
    "CB codes aren’t used in amateur radio and many hams won’t understand them",
  "Talking on phone in long strings of Q-codes, with few plain words":
    "on phone, a sentence made only of Q-codes is a puzzle, not a conversation",
  "Insisting that every contact must be in English": "any language is fine",
  "Signing off every contact with “best 73s”":
    "73 already means “best regards”, so no “best” and no “s”",
  "Giving only the last letters of your call sign":
    "you must always give your full call sign",
};

/** Why each legal act in the pool is fine (for explanations). */
const LEGAL_WHY: Record<string, string> = {
  "Using a transmitter you built yourself from a magazine design":
    "home-built gear is allowed, as long as it is clean (you are responsible for it)",
  "Talking to an amateur in another country about the weather":
    "contacts abroad are allowed, and the weather is a personal remark",
  "Running 5 W from a hilltop and saying on air that you are portable":
    "you may say in words that you are portable, though you may not add /P",
  "Transmitting on a band where amateurs are only secondary users":
    "secondary bands are yours to use, as long as you give way to the primary service",
  "Telling your contact on air that you work as a nurse":
    "mentioning your job is a personal remark, not business",
  "Calling CQ in Irish and chatting in Irish with whoever answers":
    "any language is allowed",
};

/** A call sign spelled with ITU words, or with a word chosen by `pick` for each letter. */
function spell(call: string, pick?: (ch: string) => string): string {
  return [...call]
    .map((ch) =>
      /\d/.test(ch)
        ? DIGIT_BY_CH.get(ch)!.word
        : pick
          ? pick(ch)
          : LETTER_BY_CH.get(ch)!.word,
    )
    .join(" ");
}

export default defineBank("operating", "B7", [
  // ── one band, many neighbours (B6) ──────────────────────────────────
  {
    id: "op-principles-match",
    type: "match",
    difficulty: 1,
    block: "spirit",
    section: "B6",
    prompt:
      "Match each principle of the amateur code of conduct with what it looks like on the air.",
    pairs: [
      [
        "Friendly spirit",
        "Treating the operator at the other end as a friend and colleague",
      ],
      [
        "Tolerance",
        "Accepting that others prefer different modes, gear and opinions",
      ],
      [
        "Politeness",
        "Keeping your words and tone courteous, because many people may be listening",
      ],
      [
        "Comprehension",
        "Correcting a mistake kindly and constructively, without showing anyone up",
      ],
    ],
    explain:
      "Friendly spirit is how you treat people, tolerance is how you treat their opinions, politeness is how you speak, and comprehension is how you help someone who has got something wrong: positively, never by putting them down.",
  },
  {
    id: "op-clash-reply",
    type: "gen",
    difficulty: 2,
    block: "spirit",
    section: "B6",
    generate: (r) => {
      const scene =
        "For 40 minutes you have chatted on a frequency nobody else was using. Suddenly a station calls CQ right on top of you.";
      if (r.chance(0.5))
        return {
          type: "mc",
          prompt: `${scene} What is the most likely reason?`,
          choices: [
            "Radio conditions have changed, so you can now hear each other",
            "The other operator wants to take your frequency from you",
            "The other operator is breaking the law, because you were there first",
            "The other station’s radio has drifted onto your frequency",
          ],
          correct: 0,
          explain:
            "Radio conditions change all the time. Two stations that could not hear each other a minute ago suddenly can, and each may think the other barged in. Assume no malice. Nobody owns a frequency, however long they have used it, and a drifting radio is far less likely than changing conditions.",
        };
      return {
        type: "mc",
        prompt: `${scene} What is the best response?`,
        choices: [
          "Politely say the frequency is in use, and agree with them who will move",
          "Tell them firmly that you were here first, so they must find another frequency",
          "Turn up your power and carry on with your contact",
          "Report them to the regulator for deliberate interference",
        ],
        correct: 0,
        explain:
          "Most likely conditions have changed and they simply couldn’t hear you. A friendly word sorts it out. Nobody owns a frequency, a power battle only adds interference, and an honest mix-up is not deliberate interference.",
      };
    },
  },
  {
    id: "op-newcomer",
    type: "mc",
    difficulty: 2,
    block: "spirit",
    section: "B6",
    prompt:
      "You are in a contact with a newcomer who keeps spelling their call sign with home-made words instead of the ITU alphabet. What is the best thing to do?",
    choices: [
      "Mention it kindly, perhaps after the contact, and explain why",
      "Correct them firmly on air, so everyone learns too",
      "Say nothing at all: other people’s habits are none of your business",
      "Report them to the regulator, so they are warned before it spreads",
    ],
    correct: 0,
    explain:
      "That is comprehension: if you want to help, be constructive and kind, ideally after the contact, and never show anyone up in front of the listeners. Saying nothing doesn’t help them learn, and an honest beginner’s habit is no matter for the regulator.",
  },
  {
    id: "op-iaru-guide",
    type: "mc",
    difficulty: 1,
    block: "spirit",
    section: "B6",
    prompt:
      "Which document is the radio amateur’s guide to good manners and good operating on the air?",
    choices: [
      "The IARU guide <i>Ethics and Operating Procedures</i>",
      "The amateur-service rules in the ITU Radio Regulations",
      "The CEPT recommendation T/R 61-01",
      "The conditions printed on your licence",
    ],
    correct: 0,
    explain:
      "The IARU’s <i>Ethics and Operating Procedures for the Radio Amateur</i> collects a century of good amateur practice. The ITU Radio Regulations and your licence are the law: they say what you may do, not how to be a good neighbour. T/R 61-01 is about operating abroad.",
  },

  // ── speaking ham (B6) ───────────────────────────────────────────────
  {
    id: "op-73",
    type: "mc",
    difficulty: 1,
    block: "ham-talk",
    section: "B6",
    prompt:
      "You want to end an email to another radio amateur with “best regards”. What do you write?",
    choices: ["73", "73s", "Best 73", "Best 73s"],
    correct: 0,
    explain:
      "73 already means “best regards”. “73s” would be “best regardses”, and “best 73” says “best” twice.",
  },
  {
    id: "op-ham-words",
    type: "gen",
    difficulty: 1,
    block: "ham-talk",
    section: "B6",
    generate: (r) => {
      const w = r.pick(HAM_WORDS);
      // an OM or a YL is a radio amateur too, so “a ham” would be half-right for them
      const overlaps = (h: (typeof HAM_WORDS)[number]) =>
        (w.term === "OM" || w.term === "YL") && h.term === "a ham";
      const pool = [
        ...HAM_WORDS.filter((h) => h !== w && !overlaps(h)).map(
          (h) => h.meaning,
        ),
        ...HAM_FAKES,
      ];
      return {
        type: "mc",
        prompt: `What is meant by <b>“${w.term}”</b> in amateur radio?`,
        ...choicesFrom(r, w.meaning, pool),
        explain: `“${w.term}” means: ${w.meaning.charAt(0).toLowerCase()}${w.meaning.slice(1)}. Hams pick up words like this by listening: ham (a radio amateur), work (make a contact), QSO (a contact), ragchew (a long chat), OM and YL (male and female operators, at any age) and 73 (best regards).`,
      };
    },
  },
  {
    id: "op-talk-true",
    type: "gen",
    difficulty: 1,
    block: "ham-talk",
    section: "B6",
    generate: (r) => {
      const good = r.pick(GOOD_PRACTICE);
      const c = choicesFrom(r, good, BAD_PRACTICE);
      const bad = c.choices.slice(1);
      return {
        type: "mc",
        prompt: "Which of these is good on-air practice?",
        ...c,
        explain: `${good}: fine, because ${PRACTICE_WHY[good]}. The others are habits to drop: ${bad.map((b) => `${b.charAt(0).toLowerCase()}${b.slice(1)} (${PRACTICE_WHY[b]})`).join("; ")}.`,
      };
    },
  },
  {
    id: "op-phonetic-mix",
    type: "gen",
    difficulty: 2,
    block: "ham-talk",
    section: "B6",
    generate: (r) => {
      const call = r.pick(["EI4QXZ", "EI8JMS", "DL7XQ", "OM3TKX", "EI2FTB"]);
      const odd = (ch: string) => r.pick(IMPOSTORS[ch]).word;
      const itu = spell(call);
      const fake = spell(call, odd);
      const half = Math.ceil(call.length / 2);
      const mixed = [
        ...spell(call).split(" ").slice(0, half),
        ...spell(call, odd).split(" ").slice(half),
      ].join(" ");
      const twice = `${itu}, ${spell(call, odd)}`;
      const choices = [itu, fake, mixed, twice];
      return {
        type: "mc",
        prompt: `Band conditions are poor and you need to spell the call sign <b>${call}</b>. Which is the best way?`,
        choices,
        correct: 0,
        explain: `Use only the ITU words, and the same set all the way through: ${itu}. Home-made or old words may sound fun, but through noise nobody can guess them. Switching between two spellings in one sentence, even after a correct one, only adds to the confusion.`,
      };
    },
  },
  {
    id: "op-which-suffix",
    type: "gen",
    difficulty: 2,
    block: "ham-talk",
    section: "B6",
    generate: (r) => {
      const S = [
        {
          sit: "running 5 W from a hilltop with a handheld",
          key: ME,
          wrong: [`${ME}/P`, `${ME}/QRP`, `${ME}/M`],
        },
        {
          sit: "operating from a radio installed in your car",
          key: `${ME}/M`,
          wrong: [`${ME}/P`, ME, `${ME}/MM`],
        },
        {
          sit: "paddling a kayak on a lake, with a handheld",
          key: `${ME}/MM`,
          wrong: [`${ME}/M`, `${ME}/P`, ME],
        },
        {
          sit: "on holiday in a cottage in Kerry, with a small radio",
          key: ME,
          wrong: [`${ME}/P`, `${ME}/M`, `${ME}/QRP`],
        },
        {
          sit: "testing how far 1 W gets you from home",
          key: ME,
          wrong: [`${ME}/QRP`, `${ME}/P`, `${ME}/M`],
        },
      ];
      const s = r.pick(S);
      return {
        type: "mc",
        prompt: `You hold the Irish call sign <b>${ME}</b> and you are ${s.sit}. How do you identify?`,
        choices: [s.key, ...s.wrong].map(mono),
        correct: 0,
        explain: `Irish rules allow just two additions: /M in a land vehicle and /MM on water. No /P and no /QRP, though you may say in plain words that you are portable or on low power. So here it is ${s.key}.`,
      };
    },
  },

  {
    id: "op-full-call",
    type: "gen",
    difficulty: 1,
    block: "ham-talk",
    section: "B6",
    generate: (r) => {
      const me = r.pick(CALL_POOL);
      return {
        type: "mc",
        prompt: `Your call sign is <b>${me}</b>. How should you identify on the air?`,
        choices: [
          `${mono(me)}, exactly as it was issued`,
          `${mono(me.slice(2))}: the prefix is obvious on a local frequency`,
          `${mono(me.slice(3))}: the last letters are enough once you’ve met`,
          "Your first name, once the other station knows who you are",
        ],
        correct: 0,
        explain: `Always the full call, exactly as issued: ${me}. A shortened call could belong to somebody else (there are ${me.slice(3)} suffixes all over the world), a first name isn’t a call sign at all, and in Ireland identifying with anything other than your exact call is against the regulations.`,
      };
    },
  },

  // ── what to talk about ──────────────────────────────────────────────
  {
    id: "op-topic-pick",
    type: "gen",
    difficulty: 1,
    block: "topics",
    generate: (r) => {
      const avoid = r.chance(0.5);
      const c = avoid
        ? choicesFrom(r, r.pick(AVOID_TOPICS), OK_TOPICS)
        : choicesFrom(r, r.pick(OK_TOPICS), AVOID_TOPICS);
      return {
        type: "mc",
        prompt: avoid
          ? "Which of these topics should you avoid on the air?"
          : "Which of these topics is fine to chat about on the air?",
        ...c,
        explain:
          "The five subjects to avoid are religion, politics, business (advertising), remarks that put down any group of people, and rude “bathroom” humour. Your hobbies, your job, the weather, your weekend and radio itself are all fine.",
      };
    },
  },
  {
    id: "op-business",
    type: "mc",
    difficulty: 2,
    block: "topics",
    prompt: "You are an electrician. Can you talk about your job on the air?",
    choices: [
      "Yes, you may say what you do, but never advertise or do business",
      "No: any mention of your work counts as business",
      "Yes, and you may advertise too, as long as the advert is free",
      "Yes, and you may take orders from stations in your own country",
    ],
    correct: 0,
    explain:
      "Saying what you do for a living is a personal remark, and that is fine. Advertising or doing business is not: amateur radio is never for money. In Ireland that is written into the rules, even for contacts inside the country.",
  },
  {
    id: "op-broadcast",
    type: "mc",
    difficulty: 1,
    block: "topics",
    prompt:
      "You would like to play a song you recorded “for everyone out there listening”. Is that allowed on the amateur bands?",
    choices: [
      "No: that is broadcasting, which needs a different licence",
      "Yes, as long as the song is shorter than five minutes",
      "Yes, as long as you give your call sign before and after",
      "Yes, but only on VHF FM, where it won’t bother HF users",
    ],
    correct: 0,
    explain:
      "Amateur transmissions are always meant for a particular station or net, apart from test signals, CQ calls and some emergency calls. Sending speech or music to an unknown audience is broadcasting, whatever its length, band or mode.",
  },
  {
    id: "op-art25",
    type: "mc",
    difficulty: 3,
    block: "topics",
    prompt:
      "What do the ITU Radio Regulations say about what amateurs may talk about?",
    choices: [
      "Between countries: radio matters and personal remarks; at home, national rules decide",
      "Every contact, even between two stations in the same town, must stick to technical radio matters",
      "Contacts between countries may cover anything at all, except business and politics",
      "Personal remarks are forbidden in contacts with other countries, but fine at home",
    ],
    correct: 0,
    explain:
      "Article 25 limits contacts between different countries to the purposes of the amateur service plus remarks of a personal character, so personal chat is allowed but “anything at all” is not. It sets no limits on contacts inside one country, which are left to national rules: Irish rules, for example, forbid doing business on the air.",
  },

  // ── taking turns ────────────────────────────────────────────────────
  {
    id: "op-call-order",
    type: "gen",
    difficulty: 1,
    block: "qso",
    generate: (r) => {
      const me = r.pick(CALL_POOL);
      const them = r.pick(OTHER_POOL);
      const cw = r.chance(0.5);
      const choices = cw
        ? [
            `${them} DE ${me}`,
            `${me} DE ${them}`,
            `DE ${them} ${me}`,
            `${them} K`,
          ]
        : [
            `${them} from ${me}`,
            `${me} from ${them}`,
            `${me} ${them}`,
            `${them}, over`,
          ];
      return {
        type: "mc",
        prompt: `You are <b>${me}</b> and you want to call <b>${them}</b> ${cw ? "in Morse" : "on phone"}. Which is right?`,
        choices: choices.map(mono),
        correct: 0,
        explain: `Their call first, then yours: ${choices[0]}. You get their attention first, then say who you are. ${cw ? "In Morse DE means “from”." : "On phone you can even drop the “from”: “" + them + " " + me + "”."} Leaving your own call out means you haven’t identified.`,
      };
    },
  },
  {
    id: "op-id-ireland",
    type: "mc",
    difficulty: 3,
    block: "qso",
    prompt:
      "You are operating from home in Ireland. How often do Irish rules say you must give your call sign?",
    choices: [
      "No fixed interval: just “at short intervals”",
      "At least once every 5 minutes during a contact",
      "At least once every 30 minutes, and at the end",
      "Only once, at the very start of each contact",
    ],
    correct: 0,
    explain:
      "Irish rules fix an interval only for /M and /MM: at the start and end of each contact and at least every 30 minutes. From home it is “short intervals”, and good practice is the start and end of every transmission. Some other countries do ask for every 5 minutes.",
  },
  {
    id: "op-contest-id",
    type: "mc",
    difficulty: 3,
    block: "qso",
    prompt:
      "In a fast contest you make one quick contact after another, each a few short overs long. What is the best practice for identifying?",
    choices: [
      "At least once in every contact",
      "In every single over, without exception",
      "Once, at the start of the contest",
      "Every 30 minutes, whatever the pace",
    ],
    correct: 0,
    explain:
      "A string of short overs counts as one transmission, so you don’t need your call in every over. But each contact should hear it at least once, so the best practice is your call in every contact.",
  },
  {
    id: "op-handover",
    type: "mc",
    difficulty: 1,
    block: "qso",
    prompt:
      "Your partner has just said “over”. What is a good habit before you start talking?",
    choices: [
      "Pause for a second, in case someone else needs the frequency",
      "Start at once, so nobody else can grab the frequency",
      "Send “QRZ?” to check who else is there",
      "Repeat their call sign three times first",
    ],
    correct: 0,
    explain:
      "A one-second pause lets anyone who needs the frequency, or wants to join you, get a word in. QRZ? asks who is calling you, and repeating their call three times wastes time: you only need it once.",
  },
  {
    id: "op-sign-off",
    type: "mc",
    difficulty: 2,
    block: "qso",
    prompt:
      "At the end of a Morse contact you are switching off and don’t want anyone else to call you. How do you finish?",
    choices: ["73 &lt;SK&gt; CL", "73 K", "73 QRZ?", "73 &lt;AR&gt; KN"].map(
      mono,
    ),
    correct: 0,
    explain:
      "&lt;SK&gt; marks the end of the contact and CL (or QRT) says you are closing down, so nobody calls you. K invites anyone to reply, QRZ? asks who is calling, and &lt;AR&gt; KN hands the turn back to your partner: all three keep the contact going.",
  },

  // ── is this frequency in use? ───────────────────────────────────────
  {
    id: "op-freq-order",
    type: "order",
    difficulty: 2,
    block: "clear-frequency",
    prompt: "You want to call CQ. Put the steps in the right order.",
    items: [
      "Check the band plan for the right part of the band",
      "Listen carefully for a while",
      "Ask “Is this frequency in use?” and give your call sign",
      "Ask once more, then listen and wait",
      "Call CQ",
    ],
    explain:
      "Band plan first (are you in the right place for your mode?), then listen, then ask, then ask again and wait, and only then call. Asking twice gives a station you can’t hear a fair chance to answer.",
  },
  {
    id: "op-why-ask",
    type: "gen",
    difficulty: 2,
    block: "clear-frequency",
    generate: (r) => {
      if (r.chance(0.5))
        return {
          type: "mc",
          prompt:
            "You have listened on a frequency and heard nothing. On phone, what do you say before calling CQ?",
          choices: [
            `“Is this frequency in use? This is ${ME}”`,
            `“Is this frequency clear? This is ${ME}”`,
            `“QRZ? This is ${ME}”`,
            `“CQ, is anybody out there? This is ${ME}”`,
          ],
          correct: 0,
          explain:
            "“In use?” is the clear question. “Clear?” is ambiguous: a frequency can be clear for you and busy for someone else. QRZ? means “who is calling me?”, and a CQ is already a call, not a question.",
        };
      return {
        type: "mc",
        prompt:
          "You have listened for two minutes and heard nothing at all. Why should you still ask whether the frequency is in use?",
        choices: [
          "A station you can’t hear may be sending to one that can hear you",
          "The band plan says you must ask before every call, even on an empty band",
          "It lets monitoring stations log your call sign before you start calling",
          "Two minutes of silence may mean the band is closed, and a reply proves it is open",
        ],
        correct: 0,
        explain:
          "One half of a contact may be out of your range, behind a hill or too far away. You hear silence, but their partner hears you, and your CQ would drown out the station they are listening to. Asking lets that partner say “yes, in use”. It isn’t a band-plan rule, it registers nothing with anyone, and a reply tells you nothing about the band: the point is the station you can’t hear.",
      };
    },
  },
  {
    id: "op-reply-busy",
    type: "gen",
    difficulty: 2,
    block: "clear-frequency",
    generate: (r) => {
      const yes = r.pick(BUSY_REPLIES);
      return {
        type: "mc",
        prompt:
          "You are in a Morse contact and hear someone send <b>QRL?</b> Which reply tells them the frequency is in use?",
        ...choicesFrom(r, yes, NOT_BUSY_REPLIES),
        explain: `Any of QRL, R, Y, YES or C answers “yes, it’s in use”, so ${yes} is right. QRL? with a question mark is the question itself; without it, QRL means “this frequency is busy”. QRZ? asks who is calling, QSY? asks about changing frequency, and QRV? asks if someone is ready.`,
      };
    },
  },
  {
    id: "op-ft8-spot",
    type: "mc",
    difficulty: 2,
    block: "clear-frequency",
    prompt: "You want to call CQ on FT8. How do you choose where to transmit?",
    choices: [
      "Pick a clear spot on the software’s waterfall",
      "Anywhere: FT8 can decode several stations, so overlapping doesn’t matter",
      "Right on top of the strongest station, so everyone sees you",
      "Ask by voice on the frequency first",
    ],
    correct: 0,
    explain:
      "The FT8 software shows every signal on its waterfall. Look for a gap and put your signal there. FT8 can decode stations that overlap, but that’s no reason to pile on top of someone.",
  },
  {
    id: "op-tune-up",
    type: "mc",
    difficulty: 1,
    block: "clear-frequency",
    section: "B6",
    prompt:
      "Your transmitter and its antenna tuner need adjusting before you go on the air. What is the best way to do it?",
    choices: [
      "Into a dummy load, so that no signal goes out on the air",
      "On the DX station’s frequency, so you are ready to call it",
      "On a quiet-sounding frequency, at full power, for as long as it takes",
      "In a pause in someone’s contact: it’s only seconds",
    ],
    correct: 0,
    explain:
      "A dummy load soaks up your power without radiating it, so nobody is disturbed. If you must tune on the air, first make sure the frequency is not in use, then use low power, keep it short and give your call. Never on a DX station’s frequency, and never in someone else’s contact, however short.",
  },

  // ── calling CQ, and answering ───────────────────────────────────────
  {
    id: "op-cq-format",
    type: "gen",
    difficulty: 1,
    block: "calling",
    generate: (r) => {
      const me = r.pick(CALL_POOL);
      const ok = `CQ CQ CQ DE ${x3(me)} K`;
      return {
        type: "mc",
        prompt: `You are <b>${me}</b>. Which is the recommended way to call CQ in Morse?`,
        choices: [
          ok,
          `${x3(me)} DE CQ CQ CQ K`,
          `CQ CQ CQ DE ${x3(me)} &lt;AR&gt;`,
          `CQ CQ CQ DE ${x3(me)} KN`,
        ].map(mono),
        correct: 0,
        explain: `CQ three times, DE, your call three times, then K: “anyone may answer”. CQ goes first. &lt;AR&gt; on its own only means “end of message”, so it must be followed by K, and KN would invite only one station, which makes no sense for a CQ.`,
      };
    },
  },
  {
    id: "op-morse-endings",
    type: "gen",
    difficulty: 2,
    block: "calling",
    generate: (r) => {
      const e = r.pick(MORSE_ENDINGS);
      const others = MORSE_ENDINGS.filter((x) => x !== e);
      const lc = (t: string) => `${t.charAt(0).toLowerCase()}${t.slice(1)}`;
      const all = MORSE_ENDINGS.map((x) => `${x.code} = ${lc(x.meaning)}`).join(
        "; ",
      );
      const explain = `${e.code} means “${lc(e.meaning)}”. ${e.note} The whole set: ${all}.`;
      if (r.chance(0.5)) {
        return {
          type: "mc",
          prompt: `What does <b>${e.code}</b> at the end of a Morse transmission mean?`,
          ...choicesFrom(
            r,
            e.meaning,
            others.map((x) => x.meaning),
          ),
          explain,
        };
      }
      return {
        type: "mc",
        prompt: `In Morse, which ending means “${lc(e.meaning)}”?`,
        ...choicesFrom(
          r,
          mono(e.code),
          others.map((x) => mono(x.code)),
        ),
        explain,
      };
    },
  },
  {
    id: "op-sked-call",
    type: "mc",
    difficulty: 1,
    block: "calling",
    prompt:
      "You have arranged a sked with OM3TKX. Which call is right on phone?",
    choices: [
      `OM3TKX OM3TKX OM3TKX from ${x3(ME)}, calling on sked and listening for you`,
      `CQ OM3TKX CQ OM3TKX CQ OM3TKX from ${x3(ME)}, calling on sked and listening for you`,
      `CQ DX CQ DX CQ DX from ${x3(ME)}, standing by for OM3TKX`,
      `QRZ? OM3TKX, this is ${ME}, standing by`,
    ],
    correct: 0,
    explain:
      "A sked is a planned contact with one station, so you call that station by name: their call, then yours, “calling on sked and listening for you”. Never call CQ for a sked, not even with their call after it: CQ invites everyone. QRZ? means “who is calling me?”.",
  },
  {
    id: "op-cq-area",
    type: "gen",
    difficulty: 2,
    block: "calling",
    generate: (r) => {
      const [a, b] = r.sample(AREA_PREFIXES, 2);
      const cq = (p: string) => `CQ ${p} CQ ${p} CQ ${p} DE ${x3(ME)} K`;
      return {
        type: "mc",
        prompt: `You want only stations in <b>${a.country}</b> to answer your Morse CQ. What do you send?`,
        choices: [
          cq(a.prefix),
          cq(b.prefix),
          `CQ DX CQ DX CQ DX DE ${x3(ME)} K`,
          `${x3(a.prefix)} DE ${x3(ME)} KN`,
        ].map(mono),
        correct: 0,
        explain: `${a.prefix} is the prefix that stands for all of ${a.country}, so “CQ ${a.prefix}” asks for ${a.country} only (${b.prefix} is ${b.country}). CQ DX would invite every far-away station, and “${a.prefix} ${a.prefix} ${a.prefix} … KN” looks like a call to one station, not a CQ.`,
      };
    },
  },
  {
    id: "op-cq-dx",
    type: "gen",
    difficulty: 2,
    block: "calling",
    generate: (r) => {
      const v = r.int(0, 2);
      if (v === 0)
        return {
          type: "mc",
          prompt:
            "You call CQ DX on HF from Ireland. Which stations are you hoping to hear from?",
          choices: [
            "Stations on other continents",
            "Any station outside Ireland",
            "Only stations with big antennas",
            "Any station at all",
          ],
          correct: 0,
          explain:
            "On HF, DX means another continent. A station elsewhere in Europe isn’t DX for you, and CQ DX has nothing to do with the size of anyone’s antenna.",
        };
      if (v === 1)
        return {
          type: "mc",
          prompt: "On VHF or UHF, a CQ DX call asks for stations how far away?",
          choices: [
            "More than 30 km",
            "More than 300 km",
            "More than 3000 km",
            "On another continent",
          ],
          correct: 1,
          keepOrder: true,
          explain:
            "On VHF and UHF, signals rarely go much beyond the horizon, so DX means more than 300 km. “Another continent” is what DX means on HF.",
        };
      return {
        type: "mc",
        prompt:
          "You are in Ireland and hear a French station calling CQ DX on the 20 m band. What should you do?",
        choices: [
          "Don’t answer: you aren’t DX for a station in France",
          "Answer: any contact is welcome",
          "Answer with high power, so you are sure to be heard",
          "Answer, adding “DX” after your call sign",
        ],
        correct: 0,
        explain:
          "France and Ireland are both in Europe, so you aren’t DX for that station. Only answer a CQ DX if you are DX for the caller. (If a nearby station answers your CQ DX by mistake, be polite and make a quick contact.)",
      };
    },
  },
  {
    id: "op-reply-format",
    type: "gen",
    difficulty: 3,
    block: "calling",
    generate: (r) => {
      const me = r.pick(CALL_POOL);
      const them = r.pick(OTHER_POOL);
      const cw = r.chance(0.5);
      const ok = cw
        ? r.pick([`${them} DE ${me} KN`, `DE ${me} KN`, `${me} KN`])
        : r.pick([
            `${them} from ${me}, over`,
            `This is ${me}, over`,
            `${me}, over`,
          ]);
      const wrong = cw
        ? [`${me} DE ${them} KN`, `${them} ${them} KN`, `CQ CQ CQ DE ${me} K`]
        : [
            `${me} from ${them}, over`,
            `${them} ${them}, over`,
            `CQ CQ CQ from ${me}, standing by`,
          ];
      return {
        type: "mc",
        prompt: `<b>${them}</b> has just called CQ ${cw ? "in Morse" : "on phone"}, and you (<b>${me}</b>) want to answer. Which reply is correct?`,
        choices: [ok, ...wrong].map(mono),
        correct: 0,
        explain: `${ok} is right. When you answer a CQ, their call is optional but yours is not, and once is enough: they will read back what they heard. ${cw ? "End with KN (or K)." : "End with “over”."} The reversed order names them as the caller, the one with only their call never identifies you, and calling CQ isn’t answering.`,
      };
    },
  },
  {
    id: "op-contact-order",
    type: "order",
    difficulty: 2,
    block: "calling",
    prompt:
      "You decide to call CQ. Put the whole contact in order, from your first listen to the goodbye.",
    items: [
      "Listen on the frequency for a while",
      "Ask whether the frequency is in use, and give your call",
      "Call CQ",
      "A station answers with its call sign",
      "Exchange signal reports, names and locations",
      "Thank each other and say 73, with both call signs",
    ],
    explain:
      "Listen, ask (twice, really), and only then call CQ. A station answers with its call, you exchange reports and a little news in short overs, and finally you thank each other and sign off with 73 and both call signs.",
  },

  // ── RST ─────────────────────────────────────────────────────────────
  {
    id: "op-r-scale",
    type: "gen",
    difficulty: 1,
    block: "rst",
    generate: (r) => {
      const n = r.int(1, 5);
      const table = [1, 2, 3, 4, 5]
        .map((i) => `R${i} ${R_SCALE[i].toLowerCase()}`)
        .join(", ");
      if (r.chance(0.5)) {
        return {
          type: "mc",
          prompt: `In a signal report, what does <b>R${n}</b> mean?`,
          ...choicesFrom(r, R_SCALE[n], [
            ...R_SCALE.filter((t, i) => i && i !== n),
            "Very strong signals",
            "Weak signals",
          ]),
          explain: `R is readability: how easily the words can be copied, not how strong the signal is. ${table}.`,
        };
      }
      const values = [
        n,
        ...r.sample(
          [1, 2, 3, 4, 5].filter((i) => i !== n),
          3,
        ),
      ].sort((a, b) => a - b);
      return {
        type: "mc",
        prompt: `Which readability value means “${R_SCALE[n].toLowerCase()}”?`,
        choices: values.map((i) => `R${i}`),
        correct: values.indexOf(n),
        keepOrder: true,
        explain: `The R scale runs from 1 (unreadable) to 5 (perfectly readable): ${table}.`,
      };
    },
  },
  {
    id: "op-rst-decode",
    type: "gen",
    difficulty: 1,
    block: "rst",
    generate: (r) => {
      const R = r.int(3, 5);
      const S = r.int(3, 9);
      const line = (rr: number, ss: number, tone: string) =>
        `${R_SCALE[rr]}; S${ss} on the S-meter; ${tone} tone`;
      const otherR = R === 5 ? 3 : R + 1;
      const third =
        S <= 5 && S !== R
          ? line(S, R, "perfect")
          : line(R === 3 ? 5 : R - 1, S, "perfect");
      const choices = [
        line(R, S, "perfect"),
        line(otherR, S, "perfect"),
        line(R, S, "very rough"),
        third,
      ];
      return {
        type: "mc",
        prompt: `A Morse station gives you <b>RST ${R}${S}9</b>. What does it mean?`,
        choices: [...new Set(choices)],
        correct: 0,
        explain: `Read the digits in order: R${R} = ${R_SCALE[R].toLowerCase()}, S${S} = the S-meter reading (${S_SCALE[S].toLowerCase()}), and T9 = a perfect tone. On the T scale 9 is the best, not the worst.`,
      };
    },
  },
  {
    id: "op-rst-encode",
    type: "gen",
    difficulty: 3,
    block: "rst",
    generate: (r) => {
      const R = r.int(3, 5);
      const S = r.pick([3, 4, 5, 6, 7, 8, 9].filter((s) => s !== R));
      const cw = r.chance(0.5);
      const ok = cw ? `${R}${S}9` : `${R}${S}`;
      const wrong = cw
        ? [`${R}${S}`, `${S}${R}9`, `${R}${S}1`]
        : [`${R}${S}9`, `${S}${R}`, `${R === 5 ? 4 : R + 1}${S}`];
      return {
        type: "mc",
        prompt: cw
          ? `In a Morse contact the other station is <b>${R_SCALE[R].toLowerCase()}</b>, your S-meter reads <b>S${S}</b>, and the note is perfectly clean. What report do you send?`
          : `On a phone (voice) contact the other station is <b>${R_SCALE[R].toLowerCase()}</b>, and your S-meter reads <b>S${S}</b>. What report do you give?`,
        choices: [ok, ...wrong].map(mono),
        correct: 0,
        explain: cw
          ? `Morse reports have three digits: R${R}, S${S}, and T9 for a perfect tone, so ${ok}. Two digits leaves out the tone; R always comes first; and T1 would mean an extremely rough note.`
          : `Phone reports have only two digits, R then S: ${ok}. There is no T on phone, R always comes first, and “${R_SCALE[R].toLowerCase()}” is R${R}.`,
      };
    },
  },
  {
    id: "op-59-plus",
    type: "gen",
    difficulty: 1,
    block: "rst",
    generate: (r) => {
      const n = r.pick([10, 20, 30, 40]);
      return {
        type: "mc",
        prompt: `On phone, the other station is perfectly readable, and your S-meter shows <b>${n} dB over S9</b>. What report do you give?`,
        choices: [`59+${n}`, `599+${n}`, `9+${n}`, `95+${n}`].map(mono),
        correct: 0,
        explain: `Readable 5, strength 9, plus the extra dB the meter shows: “59 plus ${n}”, also said “${n} over 59”. Phone reports have no tone digit, the R digit can’t be dropped, and R always comes first, so never 95.`,
      };
    },
  },
  {
    id: "op-t-not-9",
    type: "gen",
    difficulty: 2,
    block: "rst",
    generate: (r) => {
      const t = r.int(5, 8);
      const s = r.int(6, 9);
      return {
        type: "mc",
        prompt: `In a Morse contact you receive <b>RST 5${s}${t}</b>. What is the other station telling you?`,
        choices: [
          "Your note isn’t clean: check your transmitter",
          "Your signal is weak: try more power",
          "Your Morse is hard to copy, so send it more slowly",
          "All is normal: only a T of 3 or less means a real problem",
        ],
        correct: 0,
        explain: `T is the tone, the quality of your transmitted note. Modern gear gives T9, so anything less, like T${t}, means a problem to look into. Your strength is the S (S${s}: ${S_SCALE[s].toLowerCase()}) and your readability is the R (R5: ${R_SCALE[5].toLowerCase()}), so neither of those is the trouble.`,
      };
    },
  },
  {
    id: "op-ft8-report",
    type: "mc",
    difficulty: 1,
    block: "rst",
    prompt: "What kind of signal report do FT8 stations exchange?",
    choices: [
      "A signal-to-noise figure in dB, measured by the software",
      "An RST report with three digits, typed in by the operator",
      "The reading of the receiving operator’s S-meter, sent automatically",
      "None: FT8 contacts are too short to include reports",
    ],
    correct: 0,
    explain:
      "FT8 software measures each signal’s strength compared with the noise and sends that number, in dB, as the report. Negative numbers such as −12 mean the signal is below the noise, which FT8 can still decode. Nobody reads an S-meter or types an RST: RS and RST belong to phone, Morse and older digital modes such as RTTY.",
  },

  // ── pile-ups and contests ───────────────────────────────────────────
  {
    id: "op-pileup-call",
    type: "gen",
    difficulty: 2,
    block: "pile-ups",
    generate: (r) => {
      if (r.chance(0.5))
        return {
          type: "mc",
          prompt:
            "A rare DX station appears and dozens of stations are calling it. What should you do first?",
          choices: [
            "Listen: learn its call sign, where it is listening and how it works",
            "Call at once, and keep calling until it answers",
            "Ask on the frequency what the DX station’s call sign is",
            "Turn your power up to the maximum, so the DX hears you over the crowd",
          ],
          correct: 0,
          explain:
            "Listen first. Until you know the DX’s call, where it listens and how it is working, any call you make is just more noise. Asking on the frequency adds to the noise, and more power doesn’t make up for bad timing.",
        };
      return {
        type: "mc",
        prompt:
          "In a pile-up, the DX station sends “QRZ?”. How should you call?",
        choices: [
          "Your full call sign once, then listen",
          "The last three letters of your call sign, several times",
          "Your call sign over and over until it answers",
          "Your call sign, followed by your name and location",
        ],
        correct: 0,
        explain:
          "Full call, once (twice at most), then listen. A partial call isn’t a call sign, non-stop calling means you can’t hear the DX answering you, and your name and location can wait: speed is everything in a pile-up.",
      };
    },
  },
  {
    id: "op-pileup-partial",
    type: "mc",
    difficulty: 2,
    block: "pile-ups",
    prompt: `You are <b>${ME}</b>, calling in a pile-up. The DX station sends “EA5Q?”. What should you do?`,
    choices: [
      "Stay quiet: it is asking for a different station",
      "Call: your call has a Q in it too, so it may mean you",
      `Send “No, ${ME}!”`,
      "Send “QRZ?”",
    ],
    correct: 0,
    explain:
      "The DX has caught part of a call sign, EA5Q, and only the station it fits should answer. Everybody else waits, or they cover the very station the DX is trying to work.",
  },
  {
    id: "op-split",
    type: "gen",
    difficulty: 3,
    block: "pile-ups",
    generate: (r) => {
      const [rx, up] = r.pick<[number, number]>([
        [14.195, 5],
        [14.195, 10],
        [21.295, 5],
        [18.145, 5],
        [7.065, 5],
        [14.025, 2],
      ]);
      const tx = Math.round((rx + up / 1000) * 1000) / 1000;
      const f = (v: number) => `${v.toFixed(3)} MHz`;
      return {
        type: "mc",
        prompt: `A DX station on ${f(rx)} says “listening up ${up}”. How do you set up your radio?`,
        choices: [
          `Receive on ${f(rx)}, transmit on ${f(tx)}`,
          `Receive and transmit on ${f(rx)}`,
          `Receive and transmit on ${f(tx)}`,
          `Receive on ${f(tx)}, transmit on ${f(rx)}`,
        ],
        correct: 0,
        explain: `“Up ${up}” means the DX transmits on ${f(rx)} but listens ${up} kHz higher. So you keep receiving on ${f(rx)} to hear it, and transmit on ${f(tx)}, where it is listening. Calling on ${f(rx)} only covers the DX for everyone else.`,
      };
    },
  },
  {
    id: "op-599-why",
    type: "mc",
    difficulty: 2,
    block: "pile-ups",
    prompt:
      "In many contests everybody sends “59” or “599”, even to weak stations. Why?",
    choices: [
      "It’s a fixed, expected part of the exchange, easy to catch",
      "Contest rules forbid reporting anything weaker than S9, to keep it fair",
      "All contest stations run high power, so their signals really are that strong",
      "“599” is a code that means “this is a contest contact”",
    ],
    correct: 0,
    explain:
      "As a signal report it says nothing, but everyone expects it and knows how it sounds, so it is easy to pick out through noise, even for operators with little English. That helps the rest of the exchange get through. In normal contacts, give honest reports.",
  },

  // ── sharing with other services ─────────────────────────────────────
  {
    id: "op-responsible",
    type: "mc",
    difficulty: 1,
    block: "non-interference",
    prompt:
      "You buy a cheap transceiver online, and it turns out to cause interference to other services. Who is legally responsible?",
    choices: [
      "You, the licensee who uses it",
      "The manufacturer",
      "The online shop that sold it",
      "The regulator, for letting it be sold",
    ],
    correct: 0,
    explain:
      "Whoever transmits is responsible, whether the gear is home-built, a kit or a bargain. That’s why it pays to check for the CE mark and a declaration of conformity before you buy, and to keep your station clean.",
  },
  {
    id: "op-secondary-stop",
    type: "mc",
    difficulty: 2,
    block: "non-interference",
    prompt:
      "You are using a band on which amateurs are secondary. A non-amateur station starts transmitting near your frequency. What must you do?",
    choices: [
      "Stop using that frequency",
      "Carry on: you were there first",
      "Ask them politely to move",
      "Turn up your power so you stay readable",
    ],
    correct: 0,
    explain:
      "On a secondary band the other service has right of way. If a frequency isn’t clear you don’t use it, and if a non-amateur starts up you stop. Being there first counts for nothing, and asking them to move gets the rule backwards.",
  },
  {
    id: "op-0945",
    type: "mc",
    difficulty: 2,
    block: "non-interference",
    prompt:
      "In Ireland, where do you find the frequencies, power limits and modes that your licence allows?",
    choices: [
      "ComReg’s <i>Amateur Station Licence Guidelines</i> (09/45)",
      "The IARU Region 1 band plan, which ComReg recommends",
      "The IARU <i>Ethics and Operating Procedures</i> guide",
      "The CEPT recommendation T/R 61-01 on licences",
    ],
    correct: 0,
    explain:
      "ComReg’s 09/45 and its annexes set the legal limits. ComReg does recommend the IARU band plan, but that only says which modes go where inside your bands; the IARU ethics guide covers manners, and T/R 61-01 is for operating abroad. Rules change, so keep up to date.",
  },
  {
    id: "op-illegal-pick",
    type: "gen",
    difficulty: 2,
    block: "non-interference",
    generate: (r) => {
      const bad = r.pick(ILLEGAL_ACTS);
      const c = choicesFrom(r, bad, LEGAL_ACTS);
      const fine = c.choices
        .filter((x) => x !== bad)
        .map((x) => LEGAL_WHY[x])
        .join("; ");
      return {
        type: "mc",
        prompt:
          "Which of these is against the law for a licensed amateur in Ireland?",
        ...c,
        explain: `${bad}: illegal. You may only transmit on the frequencies, at the power and with the identification your licence allows, and never cause harmful interference, especially to radio-navigation and other radio services. The others are fine: ${fine}.`,
      };
    },
  },

  // ── self-discipline and reporting interference ──────────────────────
  {
    id: "op-self-reg",
    type: "mc",
    difficulty: 1,
    block: "self-discipline",
    section: "B6",
    prompt: "Who keeps good manners on the amateur bands?",
    choices: [
      "The amateurs themselves, by self-discipline",
      "The regulator, which listens in on contacts",
      "IARU inspectors, who can fine rude operators",
      "Radio clubs, which can suspend a member’s licence",
    ],
    correct: 0,
    explain:
      "Amateur radio runs on self-regulation and self-discipline, and has done for over a century. Regulators care that you keep the law, not how polite you are. There is no amateur police: only the authorities can act on a breach of the law.",
  },
  {
    id: "op-comreg-plan",
    type: "mc",
    difficulty: 2,
    block: "self-discipline",
    section: "B6",
    prompt:
      "Which modes belong in which part of each Irish amateur band? What does ComReg do about it?",
    choices: [
      "It recommends the IARU Region 1 band plans",
      "It writes its own detailed mode plan for every band into Irish law",
      "It forbids band plans, so every mode may go anywhere",
      "Nothing: every operator decides",
    ],
    correct: 0,
    explain:
      "In 09/45 ComReg recommends the IARU Region 1 band plans, which amateurs drew up themselves by agreement. It is a vote of confidence in self-regulation: amateurs write the plan, and nearly everyone follows it.",
  },
  {
    id: "op-jammer",
    type: "mc",
    difficulty: 1,
    block: "self-discipline",
    section: "B6",
    prompt:
      "Someone is deliberately transmitting over your club’s net. What is the best response?",
    choices: [
      "Ignore them on air, note the details and report it",
      "Tell them off on air, so everyone knows who it is",
      "Turn up your power to drown them out",
      "Play music back at them until they give up",
    ],
    correct: 0,
    explain:
      "A jammer wants an audience, so any reaction on air rewards them and adds even more interference. Write down the time, frequency and what you heard, record it if you can, and report it through the proper channels.",
  },
  {
    id: "op-report-abroad",
    type: "gen",
    difficulty: 2,
    block: "self-discipline",
    generate: (r) => {
      if (r.chance(0.5))
        return {
          type: "mc",
          prompt:
            "Every evening a strong station with no call sign, apparently from abroad, blots out part of the 40 m band. Where should an Irish amateur report it first?",
          choices: [
            "To the IRTS, for the IARU Monitoring System",
            "Nowhere: nothing can be done about stations abroad",
            "Straight to the regulator of the country it seems to come from",
            "Nowhere: just transmit over it until it stops",
          ],
          correct: 0,
          explain:
            "Intruders from abroad are what the IARU Monitoring System (IARUMS) is for. It works with the regulators concerned under the ITU rules. Report to your national society first (the IRTS in Ireland, through its IARUMS officer), which helps gather the evidence. A lone report to a foreign regulator rarely gets far, and never fight it on air.",
        };
      return {
        type: "mc",
        prompt:
          "A local amateur you know keeps causing you harmful interference, even after you have told them about it. In Ireland, who should you report it to?",
        choices: ["ComReg", "The ITU", "CEPT", "IARU Region 1"],
        correct: 0,
        explain:
          "A known person in Ireland who won’t stop is a matter for the Irish regulator, ComReg (the IRTS can advise you). The ITU and CEPT write international rules but don’t deal with individuals, and the IARU can’t enforce anything.",
      };
    },
  },
  {
    id: "op-emc-not-iarums",
    type: "mc",
    difficulty: 3,
    block: "self-discipline",
    prompt:
      "Your neighbour’s TV buzzes whenever you transmit. Is this a case for the IARU Monitoring System?",
    choices: [
      "No: it’s an everyday EMC problem. Start with your own station",
      "Yes: IARUMS deals with all interference that amateurs cause",
      "No: report it to the regulator as deliberate interference",
      "No: it is always the neighbour’s job to fix their own TV set",
    ],
    correct: 0,
    explain:
      "Nobody is interfering on purpose: your signal is getting into a TV that can’t cope with it. That is an everyday EMC (electromagnetic compatibility) problem. Check your own station first, then help your neighbour. The Interference & EMC module covers the fixes.",
  },
]);
