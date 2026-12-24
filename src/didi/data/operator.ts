import { DIDI_PROFILE, type DidiProfile } from './didi';
import { daysFromNow, isoDay } from './dates';
import type { ServiceName, ServiceStatus } from './bookings';
import type { Proof } from './tasks';

/*
 * The Farm Operator role. The demo operator is Arpit Verma, who is already the
 * assigned operator on the Kisani Didi's sample bookings, so all three roles
 * tell one story. Phone numbers are placeholders, not real contacts.
 */

/** Demo sign-in for the Farm Operator role. */
export const OP_DEMO = { id: 'OP00001', password: 'operator1234', phone: '9000000003', otp: '123456' } as const;

/** The operator's profile, in the same shape as the other roles', so My profile is one screen for all. */
export const OP_ACCOUNT: DidiProfile = {
  ...DIDI_PROFILE,
  partnerId: OP_DEMO.id,
  name: 'Arpit Verma',
  role: 'Farm Operator',
  phone: OP_DEMO.phone,
  email: 'arpit.v@kisaniurjaa.example',
  gender: 'Male',
  dob: '1994-11-22',
  cluster: 'Buldhana district',
  village: 'Chikhli',
  mandal: 'Chikhli',
  pincode: '443201',
  joined: '2024-09-16',
  relation: 'father',
  relativeName: 'Suresh Verma',
  altPhone: '9000000033',
  education: 'Higher secondary',
};

/** One visit to the field: check-in, then the work recorded at check-out. */
export interface Visit {
  id: string;
  in: string;
  out?: string;
  process?: ServiceName;
  /** The process was already finished before this visit, so no work was recorded for it. */
  already?: boolean;
  hours: number;
  acres: number;
  fuel: number;
  /** Baling: bales collected. Trolley: stock carried, in tons. */
  bales?: number;
  tons?: number;
  notes?: string;
  vehicle?: string;
  equipment?: string;
  photos: Proof[];
}

/** A booking assigned to the operator. Its status and progress come from the visits. */
export interface OperatorJob {
  /** Booking number, the same one the farmer and the Kisani Didi see. */
  id: string;
  farmerId: string;
  landName: string;
  crop: string;
  acres: number;
  date: string;
  slot: string;
  slotEnd: string;
  dueDate: string;
  sowingDate: string;
  harvestDate: string;
  processes: ServiceName[];
  cancelRequested?: boolean;
  visits: Visit[];
}

export type JobStatus = 'pending' | 'in_progress' | 'completed' | 'cancel_requested';
export const JOB_LABEL: Record<JobStatus, string> = { pending: 'Pending', in_progress: 'In progress', completed: 'Completed', cancel_requested: 'Cancel requested' };
export const JOB_TONE: Record<JobStatus, 'warning' | 'info' | 'success' | 'neutral'> = { pending: 'warning', in_progress: 'info', completed: 'success', cancel_requested: 'neutral' };
export const PROCESS_TONE: Record<ServiceStatus, 'warning' | 'info' | 'success'> = { pending: 'warning', in_progress: 'info', completed: 'success' };

export type JobTab = 'pending' | 'progress' | 'others';
export const JOB_TABS: { value: JobTab; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'progress', label: 'In progress' },
  { value: 'others', label: 'Others' },
];

const round = (n: number) => Math.round(n * 100) / 100;
const sum = (list: Visit[], k: 'hours' | 'acres' | 'fuel' | 'bales' | 'tons') => round(list.reduce((a, v) => a + (v[k] ?? 0), 0));

/** The visit the operator is checked in to, if any. */
export const openVisit = (j: OperatorJob) => j.visits.find((v) => !v.out);
/** Acres done for one process, never more than the booked land. */
export function acresDone(j: OperatorJob, p: ServiceName): number {
  const mine = j.visits.filter((v) => v.out && v.process === p);
  return mine.some((v) => v.already) ? j.acres : Math.min(j.acres, sum(mine, 'acres'));
}
export const acresLeft = (j: OperatorJob, p: ServiceName) => round(j.acres - acresDone(j, p));
/** Processes that still have land left to work, in the order they are done. */
export const openProcesses = (j: OperatorJob) => j.processes.filter((p) => acresLeft(j, p) > 0);
export function processStatus(j: OperatorJob, p: ServiceName): ServiceStatus {
  if (acresLeft(j, p) <= 0) return 'completed';
  const started = acresDone(j, p) > 0 || (!!openVisit(j) && openProcesses(j)[0] === p);
  return started ? 'in_progress' : 'pending';
}
export function jobStatus(j: OperatorJob): JobStatus {
  if (j.cancelRequested) return 'cancel_requested';
  if (!j.visits.length) return 'pending';
  return !openVisit(j) && !openProcesses(j).length ? 'completed' : 'in_progress';
}
export const jobTab = (j: OperatorJob): JobTab => ({ pending: 'pending', in_progress: 'progress', completed: 'others', cancel_requested: 'others' } as const)[jobStatus(j)];
/** Land work progress over all assigned processes, 0–100. */
export const workProgress = (j: OperatorJob) => Math.floor((j.processes.reduce((a, p) => a + acresDone(j, p), 0) / (j.acres * j.processes.length)) * 100);
export function jobTotals(j: OperatorJob) {
  const days = new Set(j.visits.map((v) => isoDay(new Date(v.in)))).size;
  return { days, hours: sum(j.visits, 'hours'), fuel: sum(j.visits, 'fuel'), bales: sum(j.visits, 'bales'), tons: sum(j.visits, 'tons') };
}
/** Soonest first for open bookings, latest first for the others. */
export const jobsIn = (list: OperatorJob[], tab: JobTab) => list.filter((j) => jobTab(j) === tab).sort((a, b) => (tab === 'others' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));

export type WorkForm = { process: ServiceName; already: boolean; hours: string; acres: string; fuel: string; bales: string; tons: string };
const number = (v: string) => (/^\d+(\.\d{1,2})?$/.test(v.trim()) ? Number(v) : NaN);
/** Problems with the work form, by field. An empty field is '' (not filled yet), not an error to show. */
export function workErrors(j: OperatorJob, f: WorkForm): Partial<Record<'hours' | 'acres' | 'fuel' | 'bales' | 'tons', string>> {
  if (f.already) return {};
  const left = acresLeft(j, f.process);
  const e: ReturnType<typeof workErrors> = {};
  const check = (k: 'hours' | 'acres' | 'fuel' | 'bales' | 'tons', bad: (n: number) => string | false) => {
    if (!f[k].trim()) return void (e[k] = '');
    const n = number(f[k]);
    const m = Number.isNaN(n) ? 'Enter a number, like 2 or 2.5.' : bad(n);
    if (m) e[k] = m;
  };
  check('hours', (n) => (n <= 0 || n > 24) && 'Enter hours between 0 and 24.');
  check('acres', (n) => (n <= 0 ? 'Enter more than 0 acres.' : n > left && `Only ${left} ${left === 1 ? 'acre is' : 'acres are'} left for ${f.process.toLowerCase()}.`));
  check('fuel', (n) => n > 500 && 'Enter 500 litres or less.');
  if (f.process === 'Baling') check('bales', (n) => !Number.isInteger(n) && 'Enter a whole number.');
  if (f.process === 'Trolley') check('tons', () => false);
  return e;
}

const ALL: ServiceName[] = ['Slashing', 'Raking', 'Baling', 'Trolley'];
const plus = (iso: string, days: number) => {
  const d = new Date(`${iso}T10:00:00`);
  d.setDate(d.getDate() + days);
  return isoDay(d);
};
type Seed = Pick<OperatorJob, 'id' | 'farmerId' | 'landName' | 'crop' | 'acres' | 'slot' | 'slotEnd' | 'processes' | 'cancelRequested'> & { on: number; visits?: Visit[] };
const visit = (id: string, on: number, from: number, to: number, process: ServiceName, x: Partial<Visit>): Visit => ({
  id,
  in: daysFromNow(on, from, 10),
  out: daysFromNow(on, to, 25),
  process,
  hours: to - from,
  acres: 0,
  fuel: 0,
  vehicle: 'MH 28 AB 4170',
  photos: [],
  ...x,
});
const field: Proof = { id: 'field', kind: 'photo', name: 'Field after work', slot: 'kisani-straw-field' };

/** Bookings 4619, 4603, 4594 and 4588 are the same ones as in the Kisani Didi's list. */
const SEED: Seed[] = [
  {
    id: '4623', farmerId: 'KU-F-10415', landName: 'North field', crop: 'Cotton', acres: 4, on: -1, slot: '09:00', slotEnd: '12:00', processes: ALL,
    visits: [
      visit('v1', -1, 9, 13, 'Slashing', { acres: 4, fuel: 18, equipment: 'SL-204', notes: 'Stalks were dry. Full field slashed.', photos: [field] }),
      { id: 'v2', in: new Date(Date.now() - 40 * 60_000).toISOString(), hours: 0, acres: 0, fuel: 0, photos: [] },
    ],
  },
  {
    id: '4606', farmerId: 'KU-F-10421', landName: 'Road side', crop: 'Paddy', acres: 2.25, on: -2, slot: '12:00', slotEnd: '15:00', processes: ALL,
    visits: [
      visit('v1', -2, 12, 14, 'Slashing', { acres: 2.25, fuel: 9.5, equipment: 'SL-204' }),
      visit('v2', -2, 15, 16, 'Raking', { acres: 2.25, fuel: 4, equipment: 'RK-117' }),
    ],
  },
  { id: '4621', farmerId: 'KU-F-10402', landName: 'Canal field', crop: 'Soybean', acres: 3, on: 0, slot: '15:00', slotEnd: '18:00', processes: ALL },
  { id: '4619', farmerId: 'KU-F-10283', landName: 'Main field', crop: 'Paddy', acres: 3.5, on: 3, slot: '09:00', slotEnd: '12:00', processes: ['Slashing', 'Raking'] },
  { id: '4603', farmerId: 'KU-F-10244', landName: 'Home field', crop: 'Cotton', acres: 3, on: 2, slot: '11:00', slotEnd: '14:00', processes: ALL, cancelRequested: true },
  {
    id: '4594', farmerId: 'KU-F-10368', landName: 'Main field', crop: 'Paddy', acres: 2.25, on: -8, slot: '09:00', slotEnd: '12:00', processes: ['Baling', 'Trolley'],
    visits: [
      visit('v1', -8, 9, 11, 'Baling', { acres: 2.25, fuel: 11, bales: 41, equipment: 'BL-032', photos: [field] }),
      visit('v2', -8, 12, 13, 'Trolley', { acres: 2.25, fuel: 6, tons: 1.2 }),
    ],
  },
  {
    id: '4588', farmerId: 'KU-F-10347', landName: 'South plot', crop: 'Soybean', acres: 2, on: -11, slot: '10:00', slotEnd: '13:00', processes: ALL,
    visits: [
      visit('v1', -11, 8, 9, 'Slashing', { acres: 2, fuel: 7, equipment: 'SL-204' }),
      visit('v2', -11, 9, 10, 'Raking', { in: daysFromNow(-11, 9, 30), acres: 2, fuel: 3.5, equipment: 'RK-117' }),
      visit('v3', -11, 10, 11, 'Baling', { in: daysFromNow(-11, 10, 30), acres: 2, fuel: 8, bales: 34, equipment: 'BL-032' }),
      visit('v4', -11, 11, 12, 'Trolley', { in: daysFromNow(-11, 11, 30), acres: 2, fuel: 4.5, tons: 1 }),
    ],
  },
];

export const SAMPLE_JOBS: OperatorJob[] = SEED.map(({ on, visits = [], ...j }) => {
  const date = isoDay(new Date(daysFromNow(on)));
  return { ...j, date, dueDate: plus(date, 2), sowingDate: plus(date, -112), harvestDate: plus(date, -3), visits };
});
