import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	UN: { full: 'United Nations', note: 'The worldwide organisation of countries. The ITU is one of its agencies.' },
	IARU: {
		full: 'International Amateur Radio Union',
		note: 'The worldwide federation of national amateur radio societies. It speaks for radio amateurs at the ITU, but it makes no laws.'
	},
	IRTS: { full: 'Irish Radio Transmitters Society', note: 'Ireland’s national amateur radio society, a member of IARU Region 1.' },
	ComReg: { full: 'Commission for Communications Regulation', note: 'Ireland’s radio regulator. It sets the exam (run by the IRTS), and issues the HAREC certificate and amateur licences.' },
	ECC: {
		full: 'Electronic Communications Committee',
		note: 'The CEPT committee that writes radio recommendations, including T/R 61-01 and T/R 61-02.'
	},
	'T/R 61-01': { full: 'CEPT Recommendation T/R 61-01', note: 'The CEPT licence: operate on short visits to other countries without a temporary licence.' },
	'T/R 61-02': { full: 'CEPT Recommendation T/R 61-02', note: 'The HAREC: an exam pass recognised by other countries when you live there.' },
	AREN: { full: 'Amateur Radio Emergency Network', note: 'Irish volunteer network, run by the IRTS with ComReg, that passes messages for the emergency services.' },
	WRC: { full: 'World Radiocommunication Conference', note: 'The ITU meeting, held every few years, that updates the Radio Regulations.' },
	RTTY: { full: 'Radioteletype', note: 'Typed text sent by shifting a signal between two frequencies. One of the oldest digital modes.' },
	FT8: { full: 'Franke–Taylor design, 8 tones', note: 'A popular computer mode for short, weak-signal exchanges: call signs, signal reports and rough locations.' },
	PSK31: { full: 'Phase shift keying, 31 symbols a second', note: 'A keyboard-to-keyboard text mode that sends its bits by flipping the phase of the signal.' },
	AMTOR: { full: 'Amateur teleprinting over radio', note: 'An older text mode, from the teleprinter days, that checks and corrects errors.' }
};
