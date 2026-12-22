import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	EFHW: { full: 'End-fed half-wave', note: 'A half-wave wire fed at one end, through a transformer that steps its few thousand ohms down to suit 50 Ω coax.' },
	NEC: { full: 'Numerical Electromagnetics Code', note: 'The calculation engine inside most antenna modelling programs.' },
	RFID: { full: 'Radio-frequency identification', note: 'Tags read by radio at short range, like contactless cards. Those cards use the near field on purpose.' },
	G5RV: { full: 'G5RV antenna, named after its designer’s call sign', note: 'A centre-fed wire with a length of parallel line as a transformer, then coax. It covers several HF bands.' },
	'QO-100': { full: 'Qatar-OSCAR 100', note: 'An amateur radio relay on a geostationary satellite: you send up to it on 2.4 GHz.' }
};

export const SYMBOLS: TermsFile['SYMBOLS'] = {
	ERP: { sym: 'ERP', name: 'Effective radiated power: what your signal is worth in its best direction, compared with a half-wave dipole', unit: 'dBW' },
	G_dBi: { sym: 'G dBi', name: 'Antenna gain compared with an isotropic antenna', unit: 'dBi' },
	G_dBd: { sym: 'G dBd', name: 'Antenna gain compared with a half-wave dipole in free space', unit: 'dBd' }
};
