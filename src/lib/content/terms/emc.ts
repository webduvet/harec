import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	PIR: {
		full: 'Passive infrared',
		note: 'A sensor that switches on a security light or alarm when something warm moves in front of it. Old ones can be fooled by strong radio signals.'
	},
	TV: { full: 'Television', note: 'A TV set picks up broadcast signals through its aerial input, so it can also pick up yours.' },
	PC: { full: 'Personal computer', note: 'A desktop or laptop computer. Its many leads can act as accidental antennas.' }
};
