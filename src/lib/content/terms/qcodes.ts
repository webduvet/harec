import type { TermsFile } from '../glossary';

/** Operating shorthand that is safe to explain wherever it appears (the rest live in data/qcodes, for <Abbr t="…" />). */
export const GLOSSARY: TermsFile['GLOSSARY'] = {
	CQ: { full: 'General call to any station', note: 'Sent by a station that would like a contact with anyone who hears it.' },
	DX: { full: 'Long distance', note: 'Far-away stations, usually on another continent.' },
	TNX: { full: 'Thanks', note: 'Morse shorthand, also written TU (thank you).' }
};
