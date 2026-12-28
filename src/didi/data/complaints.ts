import { daysFromNow, isoDay } from './dates';
import type { Proof } from './tasks';

/*
 * Complaints (tickets) the Farm Operator and the Farm Manager raise with
 * Kisani Urjaa. An O&M person handles each one. Sample data; phone numbers are placeholders.
 */
export type ComplaintStatus = 'open' | 'resolved';
export const COMPLAINT_LABEL: Record<ComplaintStatus, string> = { open: 'Open', resolved: 'Resolved' };
export const COMPLAINT_TONE: Record<ComplaintStatus, 'warning' | 'success'> = { open: 'warning', resolved: 'success' };

export const MACHINERY = 'Machinery related issues (equipment)';
export const OTHER_ISSUE = 'Other';
/** Issue types a complaint can be raised for. */
export const ISSUE_TYPES = [MACHINERY, 'Manpower', 'App related (operational issues)', OTHER_ISSUE];

export interface OmPerson {
  id: string;
  name: string;
  phone: string;
  mandals: string[];
}
export const OM_PEOPLE: OmPerson[] = [
  { id: 'OM00003', name: 'Deepak Wankhede', phone: '9000000051', mandals: ['Buldhana', 'Chikhli', 'Motala'] },
  { id: 'OM00006', name: 'Vinod Tayade', phone: '9000000052', mandals: ['Chikhli', 'Mehkar', 'Lonar'] },
];
export const omById = (id?: string) => OM_PEOPLE.find((o) => o.id === id);
export const omIn = (mandal: string) => OM_PEOPLE.filter((o) => o.mandals.includes(mandal));

export interface Complaint {
  /** Ticket number, like TKT0087. */
  id: string;
  type: string;
  status: ComplaintStatus;
  at: string;
  description: string;
  mandal?: string;
  /** The O&M person handling it. Empty until Kisani Urjaa assigns one. */
  omId?: string;
  location?: string;
  pin?: { lat: number; lng: number };
  files: Proof[];
}

export interface ComplaintDraft {
  type: string;
  description: string;
  mandal: string;
  omId: string;
  location: string;
  pin?: { lat: number; lng: number };
  files: Proof[];
}
export const EMPTY_COMPLAINT: ComplaintDraft = { type: '', description: '', mandal: '', omId: '', location: '', files: [] };

/** What each issue type asks for: machinery needs the mandal and the place; Other needs a description. */
export const complaintNeeds = (type: string) => ({ mandal: type === MACHINERY, location: type === MACHINERY, description: type === OTHER_ISSUE });
export function canRaise(d: ComplaintDraft): boolean {
  const need = complaintNeeds(d.type);
  return !!d.type && (!need.mandal || !!d.mandal) && (!need.location || !!d.location.trim()) && (!need.description || !!d.description.trim());
}
export function newComplaint(d: ComplaintDraft, existing: Complaint[]): Complaint {
  const n = Math.max(0, ...existing.map((c) => Number(c.id.slice(3)))) + 1;
  const need = complaintNeeds(d.type);
  return {
    id: `TKT${String(n).padStart(4, '0')}`,
    type: d.type,
    status: 'open',
    at: new Date().toISOString(),
    description: d.description.trim(),
    // Picked for machinery, then the issue type was changed: they no longer apply.
    mandal: need.mandal ? d.mandal : undefined,
    omId: need.mandal ? d.omId || undefined : undefined,
    location: d.location.trim() || undefined,
    pin: d.pin,
    files: d.files,
  };
}

export type ComplaintFilter = { status: ComplaintStatus | 'all'; type: string; from?: string; to?: string };
export const NO_COMPLAINT_FILTER: ComplaintFilter = { status: 'all', type: '' };
export const filterComplaints = (list: Complaint[], f: ComplaintFilter) =>
  list
    .filter((c) => {
      const day = isoDay(new Date(c.at));
      return (f.status === 'all' || c.status === f.status) && (!f.type || c.type === f.type) && (!f.from || day >= f.from) && (!f.to || day <= f.to);
    })
    .sort((a, b) => b.at.localeCompare(a.at));

const photo = (slot: string, name: string): Proof => ({ id: slot, kind: 'photo', name, slot });
export const SAMPLE_COMPLAINTS: Complaint[] = [
  { id: 'TKT0087', type: 'Manpower', status: 'open', at: daysFromNow(-2, 18, 49), description: 'One more helper is needed to load the trolley at Sakegaon.', location: 'Sakegaon, Chikhli, Buldhana', files: [photo('kisani-straw-field', 'Straw still on the field')] },
  { id: 'TKT0079', type: MACHINERY, status: 'open', at: daysFromNow(-6, 11, 20), description: 'The baler knotter is missing every third bale.', mandal: 'Chikhli', omId: 'OM00003', location: 'Dhad, Buldhana', pin: { lat: 20.4471, lng: 76.2188 }, files: [] },
  { id: 'TKT0064', type: 'App related (operational issues)', status: 'open', at: daysFromNow(-13, 17, 37), description: 'Photos took very long to upload at check-out.', files: [] },
  { id: 'TKT0051', type: OTHER_ISSUE, status: 'resolved', at: daysFromNow(-24, 16, 20), description: 'The field road at Amdapur was blocked by a fallen tree.', omId: 'OM00006', location: 'Amdapur, Chikhli, Buldhana', files: [] },
  { id: 'TKT0042', type: MACHINERY, status: 'resolved', at: daysFromNow(-38, 15, 30), description: 'Hydraulic oil was leaking from the slasher.', mandal: 'Mehkar', omId: 'OM00006', location: 'Mehkar, Buldhana', files: [] },
];

/** The Farm Manager's own complaints. */
export const FM_COMPLAINTS: Complaint[] = [
  { id: 'TKT0086', type: 'App related (operational issues)', status: 'open', at: daysFromNow(-1, 12, 35), description: 'A farmer’s new land doesn’t show in the New booking list.', omId: 'OM00006', files: [] },
  { id: 'TKT0083', type: 'Manpower', status: 'open', at: daysFromNow(-3, 13, 39), description: 'Two operators are on leave this week. Chikhli needs one more for the booked fields.', location: 'Chikhli, Buldhana', files: [] },
  { id: 'TKT0076', type: MACHINERY, status: 'open', at: daysFromNow(-8, 10, 27), description: 'The rake at Mehkar has three broken tines.', mandal: 'Mehkar', omId: 'OM00006', location: 'Mehkar, Buldhana', files: [photo('kisani-straw-field', 'Field waiting for raking')] },
  { id: 'TKT0058', type: 'App related (operational issues)', status: 'resolved', at: daysFromNow(-19, 16, 42), description: 'The attendance page stayed on loading after check-in.', omId: 'OM00003', files: [] },
  { id: 'TKT0047', type: MACHINERY, status: 'resolved', at: daysFromNow(-33, 12, 50), description: 'The trolley tyre burst on the way to Dhad.', mandal: 'Buldhana', omId: 'OM00003', location: 'Dhad, Buldhana', files: [] },
];
