import { DIDI_PROFILE, type DidiProfile } from './didi';
import type { Farmer } from './farmers';
import { isoDay } from './dates';
import type { DidiEvent } from './events';

/*
 * The Farm Manager role. The demo Farm Manager is Rahul Deshmukh, the same
 * person the Kisani Didi's profile names as her farm manager, so both roles
 * tell one story. Phone numbers are placeholders, not real contacts.
 */

export interface FmProfile {
  id: string;
  name: string;
  role: 'Farm Manager';
  phone: string;
  email: string;
  district: string;
  state: string;
  joined: string;
}

export const FM_PROFILE: FmProfile = {
  id: 'FM00001',
  name: DIDI_PROFILE.farmManager.name,
  role: 'Farm Manager',
  phone: DIDI_PROFILE.farmManager.phone,
  email: 'rahul.d@kisaniurjaa.example',
  district: 'Buldhana',
  state: 'Maharashtra',
  joined: '2023-06-12',
};

/** Demo sign-in for the Farm Manager role. */
export const FM_DEMO = { id: 'FM00001', password: 'manager1234', phone: FM_PROFILE.phone, otp: '123456' } as const;

/** The Farm Manager's profile in the same shape as a Kisani Didi's, so My profile is one screen for both. */
export const FM_ACCOUNT: DidiProfile = {
  ...DIDI_PROFILE,
  partnerId: FM_PROFILE.id,
  name: FM_PROFILE.name,
  role: FM_PROFILE.role,
  phone: FM_PROFILE.phone,
  email: FM_PROFILE.email,
  gender: 'Male',
  dob: '1986-03-05',
  cluster: 'Buldhana district',
  village: 'Buldhana',
  mandal: 'Buldhana',
  joined: FM_PROFILE.joined,
  relation: 'father',
  relativeName: 'Vasant Deshmukh',
  altPhone: '9000000032',
  education: 'Bachelor’s degree',
};

/** Work type for today: at the manager's own posting, or sent to another mandal. */
export type WorkType = 'On designated' | 'On deputation';
export const WORK_TYPES: WorkType[] = ['On designated', 'On deputation'];
/** Mandals a Farm Manager can be deputed to (Buldhana district). */
export const DEPUTATION_MANDALS = ['Buldhana', 'Chikhli', 'Deulgaon Raja', 'Jalgaon Jamod', 'Khamgaon', 'Lonar', 'Malkapur', 'Mehkar', 'Motala', 'Nandura', 'Sangrampur', 'Shegaon', 'Sindkhed Raja'];
export const workPlace = (type: WorkType, mandal?: string) => (type === 'On deputation' && mandal ? `${type} · ${mandal}` : type);

/** A Kisani Didi who reports to the Farm Manager. */
export interface ManagedDidi {
  id: string;
  name: string;
  phone: string;
  village: string;
  mandal: string;
  district: string;
  state: string;
  pincode: string;
  address: string;
  /** Her location pin, when she has shared it. */
  pin?: { lat: number; lng: number };
  completion: number;
  events: DidiEvent[];
}

const day = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return isoDay(d);
};

export const MANAGED_DIDIS: ManagedDidi[] = [
  {
    id: DIDI_PROFILE.partnerId,
    name: DIDI_PROFILE.name,
    phone: DIDI_PROFILE.phone,
    village: DIDI_PROFILE.village,
    mandal: DIDI_PROFILE.mandal,
    district: DIDI_PROFILE.district,
    state: DIDI_PROFILE.state,
    pincode: DIDI_PROFILE.pincode,
    address: 'Near Gram Panchayat office, Ratanpur',
    pin: { lat: 20.5301, lng: 76.1812 },
    completion: 100,
    // Hers come from the store, so events she creates show here too (useEventsOf).
    events: [],
  },
  {
    id: 'KD00007',
    name: 'Kavita Jadhav',
    phone: '9000000041',
    village: 'Dhad',
    mandal: 'Buldhana',
    district: 'Buldhana',
    state: 'Maharashtra',
    pincode: '443106',
    address: 'Ward 3, Dhad',
    pin: { lat: 20.4489, lng: 76.2201 },
    completion: 80,
    events: [{ id: 'ev4', title: 'Baling sign-up drive', status: 'upcoming', location: 'Market yard, Dhad, Buldhana 443106', date: day(6), start: '09:00', end: '12:00', villages: ['Dhad', 'Sakegaon'] }],
  },
  {
    id: 'KD00012',
    name: 'Rekha Pawar',
    phone: '9000000042',
    village: 'Sakegaon',
    mandal: 'Chikhli',
    district: 'Buldhana',
    state: 'Maharashtra',
    pincode: '443201',
    address: '',
    completion: 45,
    events: [],
  },
  { id: 'KD00015', name: 'Anjali Kakade', phone: '9000000043', village: 'Amdapur', mandal: 'Chikhli', district: 'Buldhana', state: 'Maharashtra', pincode: '443201', address: 'Main road, Amdapur', completion: 100, events: [] },
  { id: 'KD00019', name: 'Sushma Ingole', phone: '9000000044', village: 'Mehkar', mandal: 'Mehkar', district: 'Buldhana', state: 'Maharashtra', pincode: '443301', address: 'Ward 7, Mehkar', completion: 60, events: [] },
];

/** The Kisani Didi a farmer belongs to. The demo cluster's farmers are all Sumita's. */
export const didiOf = (f?: Pick<Farmer, 'didiId'>): ManagedDidi => MANAGED_DIDIS.find((d) => d.id === f?.didiId) ?? MANAGED_DIDIS[0];
