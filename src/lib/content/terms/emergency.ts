import type { TermsFile } from '../glossary';

export const GLOSSARY: TermsFile['GLOSSARY'] = {
	CQD: { full: 'CQ Distress', note: 'An early radio distress call, later replaced by SOS: CQ (calling all stations) with D for distress.' },
	EMCOMM: { full: 'Emergency communications', note: 'Getting messages through when the normal ways of communicating have failed.' },
	NCS: { full: 'Net control station', note: 'The station that runs a net and decides who transmits next.' },
	PES: {
		full: 'Principal emergency services',
		note: 'The blue-light services that respond first. In Ireland: the Garda, Ambulance and Fire Services, and the Irish Coast Guard at sea.'
	},
	PRA: {
		full: 'Principal response agencies',
		note: 'The bodies that run the whole response to a major emergency. In Ireland: the Garda, the HSE and the Local Authorities.'
	},
	VES: {
		full: 'Voluntary emergency services',
		note: 'Volunteer organisations that help in emergencies, such as Civil Defence and the Irish Red Cross. Treat them as served agencies.'
	},
	HSE: { full: 'Health Service Executive', note: 'Ireland’s public health service, one of the principal response agencies.' },
	RNLI: { full: 'Royal National Lifeboat Institution', note: 'The volunteer lifeboat charity around the coasts of Ireland and Britain.' },
	'AX.25': { full: 'Amateur X.25', note: 'The packet-radio system: data sent as small addressed bundles called packets.' },
	AREDN: { full: 'Amateur Radio Emergency Data Network', note: 'A fast data network that amateurs build from Wi-Fi-style equipment.' }
};

export const SYMBOLS: TermsFile['SYMBOLS'] = {
	f_centre: { sym: 'f centre', name: 'Emergency centre of activity: the frequency listed in the band plan', unit: 'MHz' }
};
