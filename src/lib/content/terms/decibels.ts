import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	dB: { full: 'Decibel', note: 'A tenth of a bel: it says how many times bigger or smaller one power is than another, on a scale where you add instead of multiply.' },
	dBW: { full: 'Decibels relative to one watt', note: 'A real power, given as dB above or below 1 W: 0 dBW = 1 W, 20 dBW = 100 W.' },
	dBm: { full: 'Decibels relative to one milliwatt', note: 'A real power, given as dB above or below 1 mW: 0 dBm = 1 mW, 30 dBm = 1 W.' },
	dBi: { full: 'Decibels relative to an isotropic antenna', note: 'Antenna gain compared with an imaginary antenna that radiates equally in every direction.' },
	dBd: { full: 'Decibels relative to a dipole', note: 'Antenna gain compared with a half-wave dipole. 0 dBd is 2.15 dBi.' },
	EIRP: {
		full: 'Effective isotropic radiated power',
		note: 'Transmitter power, minus the cable losses, plus the antenna gain in dBi: what your signal is worth in its best direction.'
	},
	ERP: { full: 'Effective radiated power', note: 'Like EIRP, but with the antenna gain measured against a half-wave dipole (dBd).' },
	SNR: { full: 'Signal-to-noise ratio', note: 'How much stronger the wanted signal is than the noise, usually given in dB.' },
	WSPR: { full: 'Weak Signal Propagation Reporter', note: 'A digital beacon mode that tests paths with tiny powers, which it states in dBm.' }
};

export const SYMBOLS: TermsFile['SYMBOLS'] = {
	dB: { sym: 'dB', name: 'The change in decibels: how many times bigger, counted in tenths of a bel', unit: 'decibels (dB)' },
	ratio: { sym: 'ratio', name: 'Power ratio: how many times bigger the output is than the input (out ÷ in)', unit: 'a plain number, no unit' },
	P_in: { sym: 'P in', name: 'Power going in', unit: 'watts (W)' },
	P_out: { sym: 'P out', name: 'Power coming out', unit: 'watts (W)' },
	dBW: { sym: 'dBW', name: 'Power as decibels above (or below) 1 watt', unit: 'dBW' },
	dBm: { sym: 'dBm', name: 'Power as decibels above (or below) 1 milliwatt', unit: 'dBm' },
	P_start: { sym: 'P start', name: 'Power at the start of the chain: the radio’s output', unit: 'dBW' },
	P_end: { sym: 'P end', name: 'Power at the end of the chain', unit: 'dBW' },
	gains: { sym: 'gains', name: 'Every gain along the chain, added up', unit: 'decibels (dB)' },
	losses: { sym: 'losses', name: 'Every loss along the chain, added up', unit: 'decibels (dB)' },
	EIRP: { sym: 'EIRP', name: 'Effective isotropic radiated power: what your signal is worth in its best direction', unit: 'dBW' },
	P_TX: { sym: 'P TX', name: 'Transmitter output power', unit: 'dBW' },
	L_cable: { sym: 'L cable', name: 'Loss in the cable (and anything else) between the radio and the antenna', unit: 'decibels (dB)' },
	G_ant: { sym: 'G ant', name: 'Antenna gain, compared with an isotropic antenna', unit: 'dBi' }
};
