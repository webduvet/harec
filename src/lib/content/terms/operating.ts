import type { TermsFile } from "../glossary";

export const GLOSSARY: TermsFile["GLOSSARY"] = {
  IARUMS: {
    full: "IARU Monitoring System",
    note: "Volunteers who track intruders and illegal signals on the amateur bands, and pass the evidence to the regulators.",
  },
  OM: {
    full: "Old man",
    note: "On-air word for any male radio amateur, whatever his age.",
  },
  YL: {
    full: "Young lady",
    note: "On-air word for any female radio amateur, whatever her age.",
  },
  AR: {
    full: "End of message",
    note: "A Morse procedural signal: A and R sent as one character, written <AR>. It does not invite a reply on its own.",
  },
  CL: {
    full: "Closing down",
    note: "Morse shorthand for “I’m switching off: please don’t call me.”",
  },
  SRI: { full: "Sorry", note: "Morse shorthand, as in “SRI DE EI4QXZ”." },
  DE: {
    full: "From (this is)",
    note: "Morse shorthand between the station called and the station calling: THEM DE ME.",
  },
  KN: {
    full: "Over, to you only",
    note: "Ends a Morse transmission when only the station you are working should reply.",
  },
  RST: {
    full: "Readability, Strength, Tone",
    note: "The signal report: R 1–5, S 1–9 and, in Morse and digital modes, T 1–9.",
  },
};
