import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	UTC: { full: 'Coordinated Universal Time', note: 'The one world clock that radio logs use. Irish winter time equals UTC; in summer UTC is one hour behind the Irish clock.' },
	GMT: { full: 'Greenwich Mean Time', note: 'The older name for the world time that UTC replaced. Some people still say GMT.' },
	GPS: { full: 'Global Positioning System', note: 'Satellite positioning. An Irish licence lists each station address with its GPS coordinates.' },
	SWL: { full: 'Short-wave listener', note: 'Someone who listens to radio amateurs and other stations without transmitting.' },
	ICNIRP: {
		full: 'International Commission on Non-Ionizing Radiation Protection',
		note: 'The scientific body whose limits say how strong a radio field people may safely be exposed to.'
	},
	EMC: {
		full: 'Electromagnetic compatibility',
		note: 'Getting along electrically: equipment neither sends out interference nor gets upset easily by other signals.'
	},
	RED: { full: 'Radio Equipment Directive', note: 'The EU law that radio equipment sold in the EU must meet before it can carry the CE mark.' },
	CE: { full: 'Conformité Européenne', note: 'French for “European conformity”: the mark a maker puts on a product to declare that it meets EU rules.' },
	EU: { full: 'European Union', note: 'The 27 member countries that share laws such as the CE marking rules. Not every CEPT country is in the EU.' },
	Ofcom: { full: 'Office of Communications', note: 'The UK regulator. It licenses radio amateurs in Northern Ireland, England, Scotland and Wales.' }
};

export const SYMBOLS: TermsFile['SYMBOLS'] = {
	t_UTC: { sym: 't UTC', name: 'The time written in the log, in UTC', unit: 'hours and minutes (hh:mm)' },
	t_local: { sym: 't local', name: 'The time on an Irish clock', unit: 'hours and minutes (hh:mm)' }
};
