/**
 * Distress & Emergency Comms (study guide ch. 27, plus the emergency parts of ch. 25).
 * - Emergency centres of activity: taken from the band-plan data (Table 25-C/25-E live in bandplans.ts), plus helpers.
 * - Irish served agencies: principal emergency services (PES), principal response agencies (PRA) and
 *   voluntary emergency services (VES), §27.4.2 and fn 441.
 * Frequencies are in MHz unless a name says kHz.
 */
import { IE_BANDS, EMERGENCY_IE, EMERGENCY_SPREAD, COA_80, mhz } from './bandplans';

export { EMERGENCY_IE, mhz };

// ── emergency centres of activity ────────────────────────────────────

/** Emergency traffic may be anywhere within this many kHz of a centre (§25.3.5). */
export const ZONE_KHZ = Math.round(EMERGENCY_SPREAD * 1000);

export interface HfCentre {
	band: string;
	/** centre of activity, MHz */
	f: number;
	/** Irish band edges, MHz */
	lo: number;
	hi: number;
	/** an Irish choice that differs from the IARU Region 1 plan */
	irish: boolean;
	/** one of the three every candidate memorises */
	key: boolean;
}

/** Ireland's own HF centres, MHz: they differ from the IARU Region 1 plan (Table 25-E). The other three follow Region 1. */
const IRISH_CHOICE = new Set([3.66, 7.115]);

/** The five HF centres of activity used in Ireland, low band first. */
export const HF_CENTRES: HfCentre[] = EMERGENCY_IE.filter((e) => e.f < 30).map((e) => {
	const b = IE_BANDS.find((x) => x.name === e.band)!;
	return { band: e.band, f: e.f, lo: b.lo, hi: b.hi, irish: IRISH_CHOICE.has(e.f), key: !!e.key };
});
export const centreOf = (band: string): HfCentre => {
	const c = HF_CENTRES.find((x) => x.band === band);
	if (!c) throw new Error(`no HF emergency centre on ${band}`);
	return c;
};

/** Bands with an emergency centre of activity in Ireland (Table 25-C), and those without. */
export const COA_BANDS = IE_BANDS.filter((b) => b.emergency.length).map((b) => b.name);
export const NO_COA_BANDS = IE_BANDS.filter((b) => !b.emergency.length).map((b) => b.name);

/** The IARU Region 1 80 m plan's own emergency centre, MHz. Ireland uses 3.660 instead. */
export const R1_80M = COA_80.find((c) => /emergency/i.test(c.what))!.f / 1000;

const r3 = (x: number) => Math.round(x * 1000) / 1000;
/** The ±20 kHz zone round a centre, clipped to the band edges (17 m: 18.140–18.168). */
export function zoneOf(c: { f: number; lo: number; hi: number }): { lo: number; hi: number } {
	return { lo: Math.max(c.lo, r3(c.f - EMERGENCY_SPREAD)), hi: Math.min(c.hi, r3(c.f + EMERGENCY_SPREAD)) };
}
/** Is f (MHz) inside the zone round a centre? The zone edges count as inside. */
export const inZone = (f: number, centre: number) => Math.abs(r3(f) - centre) <= EMERGENCY_SPREAD + 1e-9;
/** "7.095–7.135 MHz" */
export const zoneText = (c: { f: number; lo: number; hi: number }) => {
	const z = zoneOf(c);
	return `${mhz(z.lo)}–${mhz(z.hi)} MHz`;
};

// ── served agencies (Ireland) ────────────────────────────────────────

export type AgencyZone = 'pes' | 'both' | 'pra' | 'ves';
export interface Agency {
	id: string;
	name: string;
	/** a short label for tight spaces */
	short: string;
	zone: AgencyZone;
	/** why it belongs where it does, for feedback */
	why: string;
}

/** The parts of the AgencyMap diagram. The circles are the official lists, not who runs whom. */
export const ZONE_NAME: Record<AgencyZone, string> = {
	pes: 'PES list only',
	both: 'Both lists',
	pra: 'PRA list only',
	ves: 'VES'
};

/** The organisations named in §27.4.2 and fn 441, in the order the AgencyMap widget deals them. */
export const AGENCIES: Agency[] = [
	{ id: 'garda', name: 'An Garda Síochána', short: 'Garda', zone: 'both', why: 'Ireland’s police are on both lists: a blue-light service and a response agency.' },
	{ id: 'rnli', name: 'RNLI', short: 'RNLI', zone: 'ves', why: 'Lifeboat crews are volunteers. The Irish Coast Guard is the service that leads at sea.' },
	{ id: 'hse', name: 'HSE', short: 'HSE', zone: 'pra', why: 'The health service runs the wider response: it is a PRA, not a blue-light service.' },
	{ id: 'fire', name: 'Fire Service', short: 'Fire Service', zone: 'pes', why: 'A blue-light service. It is run by a Local Authority (a PRA), but the Fire Service itself is a PES.' },
	{ id: 'civil', name: 'Civil Defence', short: 'Civil Defence', zone: 'ves', why: 'Civil Defence is made up of volunteers: a voluntary emergency service.' },
	{ id: 'coastguard', name: 'Irish Coast Guard', short: 'Coast Guard', zone: 'pes', why: 'The fourth PES: it leads the response to maritime emergencies in Irish waters, harbours and along the coast.' },
	{ id: 'la', name: 'Local Authorities', short: 'Local Authorities', zone: 'pra', why: 'The councils are response agencies. They run the Fire Service, among much else.' },
	{ id: 'redcross', name: 'Irish Red Cross', short: 'Red Cross', zone: 'ves', why: 'A volunteer organisation, like Civil Defence: a voluntary emergency service (VES).' },
	{ id: 'ambulance', name: 'Ambulance Service', short: 'Ambulance', zone: 'pes', why: 'One of the three everyday blue-light services: a PES.' },
	{ id: 'mountain', name: 'Mountain Rescue', short: 'Mountain Rescue', zone: 'ves', why: 'Mountain rescue teams are volunteers: a VES.' },
	{ id: 'malta', name: 'Order of Malta', short: 'Order of Malta', zone: 'ves', why: 'The Order of Malta Ambulance Corps is a volunteer service: a VES.' },
	{ id: 'cave', name: 'Cave Rescue', short: 'Cave Rescue', zone: 'ves', why: 'Cave rescue teams are volunteers: a VES.' }
];

const names = (zones: AgencyZone[]) => AGENCIES.filter((a) => zones.includes(a.zone)).map((a) => a.name);
/** Principal emergency services: the blue-light services (plus the Coast Guard at sea). */
export const PES = names(['pes', 'both']);
/** Principal response agencies: run the whole response to a major emergency. */
export const PRA = names(['pra', 'both']);
/** Voluntary emergency services named in the guide (fn 441 lists more). */
export const VES = names(['ves']);
