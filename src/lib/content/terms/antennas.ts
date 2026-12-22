import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	EFHW: { full: 'End-fed half-wave', note: 'A half-wave wire fed at one end, through a transformer that steps its few thousand ohms down to suit 50 Ω coax.' },
	NEC: { full: 'Numerical Electromagnetics Code', note: 'The calculation engine inside most antenna modelling programs.' },
	RFID: { full: 'Radio-frequency identification', note: 'Tags read by radio from a few centimetres away, like contactless cards. They use the near field on purpose.' }
};

export const SYMBOLS: TermsFile['SYMBOLS'] = {
	ERP: { sym: 'ERP', name: 'Effective radiated power: what your signal is worth in its best direction, compared with a half-wave dipole', unit: 'dBW' },
	G_dBi: { sym: 'G dBi', name: 'Antenna gain compared with an isotropic antenna', unit: 'dBi' },
	G_dBd: { sym: 'G dBd', name: 'Antenna gain compared with a half-wave dipole in free space', unit: 'dBd' }
};
