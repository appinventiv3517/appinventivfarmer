import { getDidi } from '../store';
import { DEFAULT_PROFILE } from '@/data/people';

export interface FarmerLand {
  id: string;
  name: string;
  surveyNo: string;
  areaAcres: number;
  ownership: 'Owned' | 'Leased';
  crop?: { name: string; season: string; sown: string };
  /** Every crop on a plot that grows several, with its share of the land. The first is the main crop above. */
  crops?: { name: string; acres: number }[];
  /** Active crops on the plot, when the records hold more than the crops listed. */
  activeCrops?: number;
  /** Area as recorded by each person in turn; the last entry is the current one. */
  areaLog?: { by: string; acres: number }[];
  /** Plot address, e.g. "Plot 24, Ratanpur". */
  place?: string;
  /** Geo-tag: the land's location, and its boundary (points > 0) once geo-fenced on a field visit. */
  geo?: { lat: number; lng: number; taggedOn: string; points: number; by?: string };
  /** A rough plot outline for the drawing, 0–100 units. */
  shape: [number, number][];
}

export interface Farmer {
  id: string;
  name: string;
  phone: string;
  /** Empty when the farmer chose not to say. */
  gender: 'Female' | 'Male' | '';
  /** 0 when the date of birth wasn't given. */
  age: number;
  village: string;
  mandal: string;
  district: string;
  state: string;
  pincode: string;
  address: string;
  registeredOn: string;
  /** Each step of the farmer profile: personal, address, ID, land, crops, bank. */
  steps: { personal: boolean; address: boolean; id: boolean; land: boolean; crops: boolean; bank: boolean };
  lands: FarmerLand[];
  verification: FarmerVerification;
  /** Who registered the farmer in the app, when not their Kisani Didi (e.g. the Farm Manager). */
  onboardedBy?: string;
  /** The Kisani Didi the farmer is assigned to (farmers added in the app). */
  didiId?: string;
}

/** Farmer verification, done by the Kisani Didi in person or by phone. */
export type VerifyStatus = 'verified' | 'unverified';
export type VerifyMethod = 'Physical verification' | 'Telephonic verification';
export const VERIFY_METHODS: VerifyMethod[] = ['Physical verification', 'Telephonic verification'];
export interface FarmerVerification {
  status: VerifyStatus;
  method?: VerifyMethod;
  remarks?: string;
  verifiedOn?: string;
  verifiedBy?: string;
}

export const VERIFY_LABEL: Record<VerifyStatus, string> = { verified: 'Verified', unverified: 'Unverified' };
export const VERIFY_TONE: Record<VerifyStatus, 'success' | 'warning'> = { verified: 'success', unverified: 'warning' };

export const PROFILE_STEPS: { key: keyof Farmer['steps']; label: string }[] = [
  { key: 'personal', label: 'Personal details' },
  { key: 'address', label: 'Address' },
  { key: 'id', label: 'ID document' },
  { key: 'land', label: 'Land records' },
  { key: 'crops', label: 'Crops' },
  { key: 'bank', label: 'Bank account' },
];

export function completion(f: Farmer): number {
  const done = PROFILE_STEPS.filter((s) => f.steps[s.key]).length;
  return Math.round((done / PROFILE_STEPS.length) * 100);
}

const all = { personal: true, address: true, id: true, land: true, crops: true, bank: true };
const S1: [number, number][] = [[8, 18], [86, 10], [92, 78], [14, 90]];
const S2: [number, number][] = [[12, 12], [70, 8], [94, 46], [76, 92], [10, 80]];
const S3: [number, number][] = [[6, 30], [60, 10], [94, 22], [88, 88], [20, 92]];
const S4: [number, number][] = [[18, 8], [90, 20], [80, 90], [8, 70]];

type Seed = [id: string, name: string, phone: string, gender: 'Female' | 'Male', age: number, village: string, mandal: string, pincode: string, steps: Partial<Farmer['steps']>, lands: FarmerLand[], registered: string];

const land = (id: string, name: string, surveyNo: string, areaAcres: number, crop: FarmerLand['crop'] | undefined, geo: FarmerLand['geo'] | undefined, shape = S1, ownership: FarmerLand['ownership'] = 'Owned'): FarmerLand => ({ id, name, surveyNo, areaAcres, ownership, crop, geo, shape });
const kharif = (name: string, sown = '2026-06-24') => ({ name, season: 'Kharif 2026', sown });
const rabi = (name: string, sown = '2026-11-08') => ({ name, season: 'Rabi 2026–27', sown });

const SEEDS: Seed[] = [
  ['KU-F-10231', DEFAULT_PROFILE.name, DEFAULT_PROFILE.phone, 'Male', 46, 'Ratanpur', 'Buldhana', '443001', all, [land('l1', 'Paddy plot', '112/2', 2.5, kharif('Paddy'), { lat: 20.5312, lng: 76.1824, taggedOn: '2026-06-18', points: 6 }, S1), land('l2', 'Wheat plot', '112/4', 1.5, rabi('Wheat'), { lat: 20.5298, lng: 76.1851, taggedOn: '2026-10-29', points: 0 }, S2)], '2024-06-12'],
  ['KU-F-10244', 'Sunanda Bhagwan Patil', '9000010244', 'Female', 39, 'Ratanpur', 'Buldhana', '443001', { ...all, bank: false }, [land('l1', 'Home field', '87/1', 3, kharif('Cotton', '2026-06-15'), { lat: 20.5341, lng: 76.1792, taggedOn: '2026-06-09', points: 7 }, S3)], '2024-07-03'],
  ['KU-F-10257', 'Ganesh Dattatray Jadhav', '9000010257', 'Male', 52, 'Sakharkherda', 'Sindkhed Raja', '443202', all, [land('l1', 'River side', '204', 4, kharif('Soybean', '2026-06-28'), { lat: 20.1832, lng: 76.1203, taggedOn: '2026-06-21', points: 8 }, S2), land('l2', 'North plot', '206/1', 2, rabi('Chana'), undefined, S4)], '2024-07-19'],
  ['KU-F-10262', 'Kavita Ramesh Wankhede', '9000010262', 'Female', 34, 'Mehkar', 'Mehkar', '443301', { personal: true, address: true, id: true, land: true }, [land('l1', 'Well field', '45/3', 1.75, undefined, undefined, S1)], '2025-01-08'],
  ['KU-F-10278', 'Vitthal Shankar Bhise', '9000010278', 'Male', 61, 'Lonar', 'Lonar', '443302', { personal: true, address: true }, [], '2026-10-22'],
  ['KU-F-10283', 'Manisha Dnyaneshwar Shinde', '9000010283', 'Female', 42, 'Chikhli', 'Chikhli', '443201', all, [land('l1', 'Main field', '310/2', 3.5, kharif('Paddy', '2026-06-30'), { lat: 20.3521, lng: 76.2512, taggedOn: '2026-06-25', points: 6 }, S3)], '2024-08-30'],
  ['KU-F-10291', 'Suresh Namdeo Gawande', '9000010291', 'Male', 48, 'Deulgaon Mahi', 'Deulgaon Raja', '443204', { personal: true, address: true, id: true, land: true, crops: true }, [land('l1', 'East field', '78', 5, kharif('Cotton', '2026-06-12'), { lat: 20.0912, lng: 76.0333, taggedOn: '2026-06-02', points: 9 }, S2)], '2024-09-14'],
  ['KU-F-10305', 'Rekha Prakash Thakare', '9000010305', 'Female', 37, 'Ratanpur', 'Buldhana', '443001', { personal: true, address: true, id: true }, [land('l1', 'Back plot', '115/1', 1.25, undefined, undefined, S4, 'Leased')], '2025-06-21'],
  ['KU-F-10312', 'Prakash Bhimrao Ingle', '9000010312', 'Male', 55, 'Amdapur', 'Chikhli', '443201', all, [land('l1', 'Road field', '19/2', 2.75, rabi('Wheat', '2026-11-12'), { lat: 20.3901, lng: 76.3012, taggedOn: '2026-11-01', points: 0 }, S1)], '2024-10-05'],
  ['KU-F-10326', 'Shobha Vasant Kale', '9000010326', 'Female', 44, 'Mehkar', 'Mehkar', '443301', { personal: true }, [], '2026-11-19'],
  ['KU-F-10334', 'Dnyaneshwar Sitaram More', '9000010334', 'Male', 50, 'Dhad', 'Buldhana', '443106', { ...all, crops: false }, [land('l1', 'Tank field', '63/4', 3.25, undefined, { lat: 20.5891, lng: 76.0102, taggedOn: '2026-09-17', points: 0 }, S3)], '2025-02-11'],
  ['KU-F-10347', 'Anita Gajanan Raut', '9000010347', 'Female', 31, 'Sakharkherda', 'Sindkhed Raja', '443202', all, [land('l1', 'South plot', '221/3', 2, kharif('Soybean', '2026-07-02'), { lat: 20.1799, lng: 76.1288, taggedOn: '2026-06-27', points: 5 }, S4)], '2025-03-27'],
  ['KU-F-10352', 'Ramdas Uttam Pawar', '9000010352', 'Male', 58, 'Lonar', 'Lonar', '443302', { personal: true, address: true, id: true, land: true }, [land('l1', 'Lake road field', '140', 4.5, undefined, undefined, S2)], '2025-08-09'],
  ['KU-F-10368', 'Lata Sudam Wagh', '9000010368', 'Female', 47, 'Chikhli', 'Chikhli', '443201', all, [land('l1', 'Main field', '402/1', 2.25, kharif('Paddy', '2026-06-26'), { lat: 20.3488, lng: 76.2601, taggedOn: '2026-06-20', points: 7 }, S1)], '2024-11-16'],
];

/** Sample verification records. Farmers not listed are unverified. */
const VERIFIED: Record<string, FarmerVerification> = {
  'KU-F-10231': { status: 'verified', method: 'Physical verification', verifiedOn: '2024-06-16', verifiedBy: 'Sumita Kumari (KD)', remarks: 'Met at home in Ratanpur. Details match his Aadhaar.' },
  'KU-F-10244': { status: 'verified', method: 'Physical verification', verifiedOn: '2024-07-08', verifiedBy: 'Sumita Kumari (KD)' },
  'KU-F-10283': { status: 'verified', method: 'Telephonic verification', verifiedOn: '2024-09-04', verifiedBy: 'Sumita Kumari (KD)', remarks: 'Confirmed name, village and land by phone.' },
  'KU-F-10291': { status: 'verified', method: 'Physical verification', verifiedOn: '2024-09-19', verifiedBy: 'Sumita Kumari (KD)' },
  'KU-F-10312': { status: 'verified', method: 'Physical verification', verifiedOn: '2024-10-09', verifiedBy: 'Sumita Kumari (KD)' },
  'KU-F-10334': { status: 'verified', method: 'Telephonic verification', verifiedOn: '2025-02-17', verifiedBy: 'Sumita Kumari (KD)' },
  'KU-F-10347': { status: 'verified', method: 'Physical verification', verifiedOn: '2025-04-01', verifiedBy: 'Sumita Kumari (KD)' },
  'KU-F-10368': { status: 'verified', method: 'Physical verification', verifiedOn: '2024-11-21', verifiedBy: 'Sumita Kumari (KD)' },
};

/** Extra land details for plots that have them. */
const LAND_EXTRA: Record<string, Partial<FarmerLand>> = {
  'KU-F-10231/l1': { place: 'Plot 24, Ratanpur', areaLog: [{ by: 'Farmer', acres: 2.5 }, { by: 'K.D.', acres: 2 }, { by: 'Admin', acres: 2.3 }] },
  'KU-F-10231/l2': {
    place: 'Plot 37, Ratanpur',
    activeCrops: 10,
    crops: [
      { name: 'Wheat', acres: 0.35 },
      { name: 'Chickpea', acres: 0.2 },
      { name: 'Mustard', acres: 0.15 },
      { name: 'Onion', acres: 0.15 },
      { name: 'Peas', acres: 0.1 },
      { name: 'Fenugreek', acres: 0.1 },
      { name: 'Coriander', acres: 0.1 },
    ],
  },
};

const build = (seeds: Seed[], didiId?: string): Farmer[] => seeds.map(([id, name, phone, gender, age, village, mandal, pincode, steps, lands, registeredOn]) => ({
  id,
  name,
  phone,
  gender,
  age,
  village,
  mandal,
  district: 'Buldhana',
  state: 'Maharashtra',
  pincode,
  address: `${village}, Tq. ${mandal}`,
  registeredOn,
  steps: { personal: false, address: false, id: false, land: false, crops: false, bank: false, ...steps },
  lands: lands.map((l) => ({ ...l, ...LAND_EXTRA[`${id}/${l.id}`] })),
  verification: VERIFIED[id] ?? { status: 'unverified' },
  ...(didiId ? { didiId } : {}),
}));

/** The demo Kisani Didi's own farmers. */
export const FARMERS: Farmer[] = build(SEEDS);

/** Farmers of the manager's other Kisani Didis: only the Farm Manager sees them. */
export const TEAM_FARMERS: Farmer[] = [
  ...build(
    [
      ['KU-F-10402', 'Bhagwan Tukaram Sonune', '9000010402', 'Male', 49, 'Dhad', 'Buldhana', '443106', all, [land('l1', 'Canal field', '71/2', 3, kharif('Soybean', '2026-06-29'), { lat: 20.4471, lng: 76.2188, taggedOn: '2026-07-04', points: 6 }, S2)], '2025-04-16'],
      ['KU-F-10409', 'Mira Santosh Gaikwad', '9000010409', 'Female', 36, 'Dhad', 'Buldhana', '443106', { ...all, bank: false }, [land('l1', 'Well field', '18/1', 1.5, rabi('Wheat', '2026-11-10'), { lat: 20.4502, lng: 76.2231, taggedOn: '2026-11-03', points: 0 }, S4)], '2025-09-02'],
    ],
    'KD00007',
  ),
  ...build(
    [
      ['KU-F-10415', 'Vilas Rambhau Jadhav', '9000010415', 'Male', 57, 'Sakegaon', 'Chikhli', '443201', { ...all, id: false }, [land('l1', 'North field', '95', 4, kharif('Cotton', '2026-06-18'), { lat: 20.3611, lng: 76.2715, taggedOn: '2026-06-30', points: 5 }, S1)], '2025-10-11'],
      ['KU-F-10421', 'Sangita Anil Mhaske', '9000010421', 'Female', 41, 'Sakegaon', 'Chikhli', '443201', { personal: true, address: true, land: true }, [land('l1', 'Road side', '52/3', 2.25, kharif('Paddy', '2026-07-01'), undefined, S3)], '2026-08-20'],
    ],
    'KD00012',
  ),
];

/** The land's area now: the latest recorded area, else what the farmer entered. */
export const currentAcres = (l: FarmerLand): number => l.areaLog?.[l.areaLog.length - 1].acres ?? l.areaAcres;
/** All of the farmer's land together, in acres. */
export const totalAcres = (lands: FarmerLand[]): number => Math.round(lands.reduce((a, l) => a + currentAcres(l), 0) * 100) / 100;

/** Farmers added in the app on this phone (Farm Manager → Add Farmer), newest first, then the cluster's farmers. */
export const allFarmers = (): Farmer[] => [...getDidi().addedFarmers, ...FARMERS, ...TEAM_FARMERS];

export const farmerById = (id: string) => allFarmers().find((f) => f.id.toLowerCase() === id.toLowerCase());

export type FarmerFilter = 'all' | 'incomplete' | 'complete';
export const FARMER_FILTERS: { value: FarmerFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'incomplete', label: 'Profile incomplete' },
  { value: 'complete', label: 'Complete' },
];

/** Filters from the Farmers filter sheet. */
export interface FarmerFilters {
  verify: VerifyStatus | 'all';
  profile: FarmerFilter;
  /** Any of these villages; empty means all villages. */
  villages: string[];
  /** Registered between these dates (yyyy-mm-dd), inclusive. */
  from?: string;
  to?: string;
}
export const NO_FARMER_FILTERS: FarmerFilters = { verify: 'all', profile: 'all', villages: [] };

export function activeFarmerFilters(f: FarmerFilters): number {
  return (f.verify !== 'all' ? 1 : 0) + (f.profile !== 'all' ? 1 : 0) + (f.villages.length ? 1 : 0) + (f.from || f.to ? 1 : 0);
}

export function filterFarmers(list: Farmer[], query: string, filter: FarmerFilter | FarmerFilters, verifyOf: (f: Farmer) => VerifyStatus = (f) => f.verification.status): Farmer[] {
  const opts: FarmerFilters = typeof filter === 'string' ? { ...NO_FARMER_FILTERS, profile: filter } : filter;
  const q = query.trim().toLowerCase();
  const digits = q.replace(/\D/g, '');
  return list.filter((f) => {
    if (opts.villages.length && !opts.villages.includes(f.village)) return false;
    if (opts.verify !== 'all' && verifyOf(f) !== opts.verify) return false;
    if (opts.from && f.registeredOn < opts.from) return false;
    if (opts.to && f.registeredOn > opts.to) return false;
    const pf = opts.profile;
    if (pf === 'incomplete' && completion(f) === 100) return false;
    if (pf === 'complete' && completion(f) < 100) return false;
    if (!q) return true;
    return f.name.toLowerCase().includes(q) || f.id.toLowerCase().includes(q) || f.village.toLowerCase().includes(q) || (digits.length >= 3 && f.phone.includes(digits));
  });
}
