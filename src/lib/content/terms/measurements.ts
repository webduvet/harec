import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	DMM: { full: 'Digital multimeter', note: 'A multimeter with a number display. On its volts ranges it typically has about 10 MΩ inside.' },
	VNA: {
		full: 'Vector network analyser',
		note: 'An analyser that measures how much of a test signal comes back and also its timing, so it can show resistance and reactance as well as SWR.'
	},
	DUT: { full: 'Device under test', note: 'Whatever you are testing: an amplifier, a filter, a whole transmitter…' },
	COM: { full: 'Common', note: 'The meter socket the black lead always goes in.' },
	OL: { full: 'Overload', note: 'What a digital meter shows when the value is too big for the range, or when there is no connection on the ohms range.' }
};

export const SYMBOLS: TermsFile['SYMBOLS'] = {
	R_m: { sym: 'R m', name: 'The meter’s own internal resistance', unit: 'ohms (Ω)' }
};
