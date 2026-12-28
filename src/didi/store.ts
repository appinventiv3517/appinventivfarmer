import { useMemo, useSyncExternalStore } from 'react';
import { readJSON, writeJSON, removeKey } from '@/lib/storage';
import { DIDI_PROFILE, type DidiProfile } from './data/didi';
import { FM_TASKS, SAMPLE_TASKS, openDraft, type Proof, type Task } from './data/tasks';
import { FARMERS as BASE_FARMERS, TEAM_FARMERS, type Farmer, type FarmerLand, type FarmerVerification, type VerifyMethod } from './data/farmers';
import { SAMPLE_ACCOUNTS, type BankAccount, type BankDraft } from './data/bank';
import { withTag, type LandTag } from './data/lands';
import { SAMPLE_CYCLES, type Cycle, type Entry, type StepKey } from './data/collection';
import { FM_NOTIFICATIONS, INITIALLY_UNREAD, MTCC_NOTIFICATIONS, NOTIFICATIONS, OM_NOTIFICATIONS, OP_NOTIFICATIONS } from './data/notifications';
import { BOOKINGS, newBooking, type BookingDraft, type DidiBooking } from './data/bookings';
import { FM_ACCOUNT, MANAGED_DIDIS, workPlace, type WorkType } from './data/fm';
import { OP_ACCOUNT, SAMPLE_JOBS, openVisit, type OperatorJob, type Visit } from './data/operator';
import type { Account } from './data/accounts';
import { FM_COMPLAINTS, OM_TICKETS, SAMPLE_COMPLAINTS, newComplaint, ticketsFor, type Complaint, type ComplaintDraft, type Resolution, type Ticket } from './data/complaints';
import { OM_ACCOUNT } from './data/om';
import { MTCC_ACCOUNT, type MtccWork } from './data/mtcc';
import { SAMPLE_EVENTS, type DidiEvent } from './data/events';
import { isoDay } from './data/dates';
import type { AttendanceDay, CheckProof } from './data/attendance';

/*
 * Kisani Didi app state. Kept on this device only (localStorage), separate
 * from the Farmer App's store so the two prototypes never touch each other.
 */

export type TextSize = 'xsmall' | 'small' | 'default' | 'large';
export const TEXT_SIZES: { value: TextSize; label: string }[] = [
  { value: 'xsmall', label: 'Smaller' },
  { value: 'small', label: 'Small' },
  { value: 'default', label: 'Default' },
  { value: 'large', label: 'Large' },
];

export interface Verification {
  status: 'none' | 'submitted' | 'verified';
  docType: string;
  idNumber: string;
  fullName: string;
  gender: string;
  dob: string;
  docFile?: string;
  submittedAt?: string;
}

/** A Kisani Didi who signed up on this device (not the demo account). */
export interface NewAccount {
  userId: string;
  phone: string;
  passwordHash: string;
  createdAt: string;
  /** Next profile setup step (1–3), or 'submitted' once sent for review. */
  step: 1 | 2 | 3 | 'submitted';
  basic?: { doc: string; idNumber: string; fullName: string; gender: string; dob: string; front?: string; back?: string };
  address?: { line: string; pincode: string; state: string; district: string; mandal: string; village: string };
  personal?: { photo?: string; relation: 'father' | 'spouse'; relativeName: string; altPhone: string; email: string; education: string };
  submittedAt?: string;
}

export type { Account };

export interface DidiState {
  /** role: the role chosen before the language (see ROLES in screens/onboarding/ChooseRole). */
  session: { onboarded: boolean; signedIn: boolean; language: string; role?: string; account?: Account };
  profile: DidiProfile;
  /** The Farm Manager's profile (same shape). */
  fmProfile: DidiProfile;
  /** The Farm Operator's profile (same shape). */
  opProfile: DidiProfile;
  /** The O&M person's profile (same shape). */
  omProfile: DidiProfile;
  /** The MTCC person's profile (same shape). */
  mtccProfile: DidiProfile;
  passwordHash: string | null;
  /** Passwords changed on this phone for the other roles. */
  rolePasswords: Partial<Record<Account, string>>;
  /** The Farm Operator's assigned bookings and his visits to them. */
  jobs: OperatorJob[];
  /** Complaints the Farm Operator raised. */
  complaints: Complaint[];
  /** Complaints the Farm Manager raised. */
  fmComplaints: Complaint[];
  /** Tickets other field staff raised, for the O&M person. */
  omTickets: Complaint[];
  tasks: Task[];
  /** Today's attendance and the days recorded on this device. */
  attendance: AttendanceDay[];
  unread: string[];
  verification: Verification;
  prefs: { text: TextSize; notifications: boolean };
  /** Verification records changed on this device (farmer ID → record). */
  farmerVerify: Record<string, FarmerVerification>;
  newAccount?: NewAccount;
  /** Farmer data collection form cycles. */
  collection: Cycle[];
  /** Bank accounts for payouts; one is primary. */
  bankAccounts: BankAccount[];
  /** Land locations and boundaries captured on this device, by `farmerId:landId`. */
  landTags: Record<string, LandTag>;
  /** Farmers the Farm Manager added on this phone. */
  addedFarmers: Farmer[];
  /** The Kisani Didi's events. */
  events: DidiEvent[];
  /** Bookings the Farm Manager created on this phone. */
  addedBookings: DidiBooking[];
  /** Prototype controls: show loading, error and empty states on demand. */
  demo: { slow: boolean; fail: boolean; empty: boolean };
  /** Sample-data version: when it changes, sample tasks are refreshed. */
  dataVersion: number;
}

/** Bump when the sample tasks change shape, so returning visitors see the new ones. */
const DATA_VERSION = 6;

const KEY = 'kisani-urjaa:didi';

function initial(): DidiState {
  return {
    session: { onboarded: false, signedIn: false, language: 'en' },
    profile: DIDI_PROFILE,
    fmProfile: FM_ACCOUNT,
    opProfile: OP_ACCOUNT,
    omProfile: OM_ACCOUNT,
    mtccProfile: MTCC_ACCOUNT,
    passwordHash: null,
    rolePasswords: {},
    jobs: SAMPLE_JOBS,
    complaints: SAMPLE_COMPLAINTS,
    fmComplaints: FM_COMPLAINTS,
    omTickets: OM_TICKETS,
    tasks: [...SAMPLE_TASKS, ...FM_TASKS],
    attendance: [],
    unread: INITIALLY_UNREAD,
    verification: { status: 'none', docType: '', idNumber: '', fullName: '', gender: '', dob: '' },
    prefs: { text: 'default', notifications: true },
    farmerVerify: {},
    collection: SAMPLE_CYCLES,
    bankAccounts: SAMPLE_ACCOUNTS,
    landTags: {},
    addedFarmers: [],
    addedBookings: [],
    events: SAMPLE_EVENTS,
    demo: { slow: false, fail: false, empty: false },
    dataVersion: DATA_VERSION,
  };
}

function load(): DidiState {
  const base = initial();
  const saved = readJSON<Partial<DidiState>>(KEY);
  if (!saved) return base;
  // Older saves keep their session, profile and attendance; sample tasks and notifications are refreshed.
  if (saved.dataVersion !== DATA_VERSION) {
    delete saved.tasks;
    delete saved.jobs;
    delete saved.unread;
    delete saved.farmerVerify;
    saved.dataVersion = DATA_VERSION;
  }
  return { ...base, ...saved, session: { ...base.session, ...saved.session }, profile: { ...base.profile, ...saved.profile }, fmProfile: { ...base.fmProfile, ...saved.fmProfile }, opProfile: { ...base.opProfile, ...saved.opProfile }, omProfile: { ...base.omProfile, ...saved.omProfile }, mtccProfile: { ...base.mtccProfile, ...saved.mtccProfile }, prefs: { ...base.prefs, ...saved.prefs }, demo: { ...base.demo, ...saved.demo }, verification: { ...base.verification, ...saved.verification } };
}

let state: DidiState = typeof window === 'undefined' ? initial() : load();
const listeners = new Set<() => void>();
let queued = false;

function set(update: (s: DidiState) => DidiState) {
  const next = update(state);
  if (next === state) return;
  state = next;
  if (!queued) {
    queued = true;
    queueMicrotask(() => {
      queued = false;
      writeJSON(KEY, state);
    });
  }
  listeners.forEach((l) => l());
}

export const getDidi = () => state;

/** The signed-in account (Kisani Didi unless another role signed in). */
export const accountOf = (s: DidiState): Account => s.session.account ?? 'kisani-didi';
/** The key each account's profile is kept under. */
const PROFILE_KEY = { 'kisani-didi': 'profile', 'farm-manager': 'fmProfile', 'farm-operator': 'opProfile', om: 'omProfile', mtcc: 'mtccProfile' } as const;
const profileOf = (s: DidiState): DidiProfile => s[PROFILE_KEY[accountOf(s)]];
/** The account's changed password, or null while it still has its first one. */
export const passwordHashOf = (a: Account): string | null => (a === 'kisani-didi' ? state.passwordHash : state.rolePasswords[a] ?? null);

export function useDidi<T>(selector: (s: DidiState) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => selector(state),
    () => selector(state),
  );
}

/** The signed-in account, kept current. */
export const useAccount = () => useDidi(accountOf);

/** The farmers the signed-in role looks after, the ones added on this phone first. The Farm Manager also sees his other Kisani Didis' farmers. */
export const useFarmers = (): Farmer[] => {
  const added = useDidi((st) => st.addedFarmers);
  const fm = useAccount() === 'farm-manager';
  return useMemo(() => [...added, ...BASE_FARMERS, ...(fm ? TEAM_FARMERS : [])], [added, fm]);
};
/** Bookings for the signed-in role's farmers, the ones created on this phone first. */
export const useBookings = (): DidiBooking[] => {
  const added = useDidi((st) => st.addedBookings);
  const farmers = useFarmers();
  return useMemo(() => [...added.filter((b) => farmers.some((f) => f.id === b.farmerId)), ...BOOKINGS], [added, farmers]);
};
/** The signed-in role's own tasks. */
export const useTasks = (): Task[] => {
  const tasks = useDidi((st) => st.tasks);
  const account = useAccount();
  return useMemo(() => tasks.filter((t) => (t.owner ?? 'kisani-didi') === account), [tasks, account]);
};
/** A Kisani Didi's events. The demo Kisani Didi's are kept in the store, so both roles see the same ones. */
export const useEventsOf = (didiId: string): DidiEvent[] => {
  const own = useDidi((st) => st.events);
  return didiId === DIDI_PROFILE.partnerId ? own : MANAGED_DIDIS.find((d) => d.id === didiId)?.events ?? [];
};
/** The signed-in person's profile. */
export const useProfile = (): DidiProfile => useDidi(profileOf);
/** Each role keeps its own complaints. */
const complaintsKey = (s: DidiState) => (accountOf(s) === 'farm-manager' ? 'fmComplaints' : 'complaints');
/** The signed-in role's complaints. */
export const useComplaints = (): Complaint[] => useDidi((st) => st[complaintsKey(st)]);
/** Tickets assigned to the signed-in O&M person. */
export function useTickets(): Ticket[] {
  const s = useDidi((st) => st);
  return useMemo(() => ticketsFor(OM_ACCOUNT.partnerId, s.complaints, s.fmComplaints, s.omTickets, { operator: s.opProfile, manager: s.fmProfile }), [s.complaints, s.fmComplaints, s.omTickets, s.opProfile, s.fmProfile]);
}
/** The Farm Operator's assigned bookings. */
export const useJobs = (): OperatorJob[] => useDidi((st) => st.jobs);
/** Notifications for the signed-in role, and which are unread. */
export function useNotifications() {
  const account = useAccount();
  const all = useDidi((st) => st.unread);
  const list = { 'kisani-didi': NOTIFICATIONS, 'farm-manager': FM_NOTIFICATIONS, 'farm-operator': OP_NOTIFICATIONS, om: OM_NOTIFICATIONS, mtcc: MTCC_NOTIFICATIONS }[account];
  return { list, unread: useMemo(() => all.filter((id) => list.some((n) => n.id === id)), [all, list]) };
}
/** "Sumita Kumari (KD)" or "Rahul Deshmukh (FM)", for records of who did something. */
const actor = (s: DidiState) => `${profileOf(s).name} (${{ 'kisani-didi': 'KD', 'farm-manager': 'FM', 'farm-operator': 'OP', om: 'O&M', mtcc: 'MTCC' }[accountOf(s)]})`;
/** The signed-in role's attendance record for a day. Records saved before roles had their own have no account. */
const isMine = (s: DidiState, d: AttendanceDay) => !d.account || d.account === accountOf(s);

const updateTask = (id: string, fn: (t: Task) => Task) => set((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? fn(t) : t)) }));
/** A ticket is the raiser's own complaint, so a change shows for both. */
const updateTicket = (id: string, fn: (c: Complaint) => Complaint) =>
  set((s) => {
    const each = (list: Complaint[]) => list.map((c) => (c.id === id && c.status === 'open' ? fn(c) : c));
    return { ...s, complaints: each(s.complaints), fmComplaints: each(s.fmComplaints), omTickets: each(s.omTickets) };
  });
const stamp = () => Math.random().toString(36).slice(2, 8);

/** Adding progress starts a pending task, and opens a lapsed one again. */
const started = (t: Task): Task => (t.status === 'pending' ? { ...t, status: 'in_progress' } : t.status === 'lapsed' ? { ...t, status: 'in_progress', reopenedOn: new Date().toISOString() } : t);

export const didi = {
  finishOnboarding: (language: string) => set((s) => ({ ...s, session: { ...s.session, onboarded: true, language } })),
  setLanguage: (language: string) => set((s) => ({ ...s, session: { ...s.session, language } })),
  setRole: (role: string) => set((s) => ({ ...s, session: { ...s.session, role } })),
  signIn: (account: Account = 'kisani-didi') => set((s) => ({ ...s, session: { ...s.session, onboarded: true, signedIn: true, account } })),
  signOut: () => set((s) => ({ ...s, session: { ...s.session, signedIn: false } })),
  setPasswordHash: (hash: string, a: Account = 'kisani-didi') => set((s) => (a === 'kisani-didi' ? { ...s, passwordHash: hash } : { ...s, rolePasswords: { ...s.rolePasswords, [a]: hash } })),
  saveProfile: (p: Partial<DidiProfile>) => set((s) => ({ ...s, [PROFILE_KEY[accountOf(s)]]: { ...profileOf(s), ...p } })),
  setText: (text: TextSize) => set((s) => ({ ...s, prefs: { ...s.prefs, text } })),
  setNotifications: (notifications: boolean) => set((s) => ({ ...s, prefs: { ...s.prefs, notifications } })),
  setDemo: (demo: Partial<DidiState['demo']>) => set((s) => ({ ...s, demo: { ...s.demo, ...demo } })),

  /* ---------- Tasks ---------- */
  saveDraftNote: (id: string, draftNote: string) => updateTask(id, (t) => ({ ...t, draftNote })),
  /** Save progress: records what was done so far, with the note and proofs. */
  saveProgress: (id: string, done: number, note: string, proofs: Proof[]) =>
    // A rejected task stays rejected while the Didi works on it, until she resubmits.
    updateTask(id, (t) => ({ ...started(t), done, draftNote: '', submissions: [...t.submissions, { id: stamp(), at: new Date().toISOString(), count: done, note, proofs, kind: 'progress' }] })),
  /**
   * Farm Manager: progress stays one editable entry until it is submitted, so
   * saving again changes it instead of adding another update.
   */
  saveDraft: (id: string, done: number, note: string, proofs: Proof[]) =>
    updateTask(id, (t) => {
      const draft = openDraft(t);
      const entry = { id: draft?.id ?? stamp(), at: new Date().toISOString(), count: done, note, proofs, kind: 'progress' as const };
      return { ...started(t), done, submissions: [...(draft ? t.submissions.slice(0, -1) : t.submissions), entry] };
    }),
  /** Sends the latest saved progress for approval. */
  submitSaved: (id: string) => {
    const draft = openDraft(state.tasks.find((t) => t.id === id) ?? { submissions: [] });
    if (!draft) return;
    updateTask(id, (t) => ({ ...t, submissions: t.submissions.slice(0, -1) }));
    didi.submitForReview(id, draft.count, draft.note, draft.proofs);
  },

  /* ---------- Events ---------- */
  /** Creates an event for an event task, which moves the task to In progress. Returns the event ID. */
  createEvent: (e: Omit<DidiEvent, 'id' | 'status' | 'interested' | 'notInterested'>): string => {
    const id = `ev-${stamp()}`;
    set((s) => ({ ...s, events: [{ ...e, id, status: 'upcoming', interested: [], notInterested: [] }, ...s.events] }));
    if (e.taskId) updateTask(e.taskId, started);
    return id;
  },
  cancelEvent: (id: string) => set((s) => ({ ...s, events: s.events.map((e) => (e.id === id && e.status === 'upcoming' ? { ...e, status: 'cancelled' } : e)) })),

  submitForReview: (id: string, done: number, note: string, proofs: Proof[]) =>
    updateTask(id, (t) => {
      const again = t.submissions.some((x) => x.outcome === 'rejected');
      return { ...t, done, draftNote: '', status: again ? 'resubmitted' : 'in_review', submissions: [...t.submissions, { id: stamp(), at: new Date().toISOString(), count: done, note, proofs, kind: 'review', ...(again ? { resubmission: true } : {}) }] };
    }),
  /** Prototype only: stands in for Kisani Urjaa's review of the latest submission. */
  reviewTask: (id: string, outcome: 'approved' | 'rejected', score: number, adminComment: string) =>
    updateTask(id, (t) => {
      if (t.status !== 'in_review' && t.status !== 'resubmitted') return t;
      const subs = [...t.submissions];
      const i = subs.map((x) => x.kind).lastIndexOf('review');
      if (i < 0) return t;
      subs[i] = { ...subs[i], outcome, score, adminComment, reviewedAt: new Date().toISOString() };
      return { ...t, status: outcome, submissions: subs };
    }),

  /* ---------- Sign-up and profile setup ---------- */
  createAccount: (a: Pick<NewAccount, 'userId' | 'phone' | 'passwordHash'>) => set((s) => ({ ...s, session: { ...s.session, onboarded: true }, newAccount: { ...a, createdAt: new Date().toISOString(), step: 1 } })),
  saveSetup: (patch: Partial<NewAccount>) => set((s) => (s.newAccount ? { ...s, newAccount: { ...s.newAccount, ...patch } } : s)),

  /* ---------- Land geo-tagging ---------- */
  /** Saves a location pin (no shape) or a drawn boundary for a farmer's land. */
  tagLand: (farmerId: string, landId: string, tag: Omit<LandTag, 'taggedOn' | 'by'>) =>
    set((s) => ({ ...s, landTags: { ...s.landTags, [`${farmerId}:${landId}`]: { ...tag, taggedOn: new Date().toISOString(), by: actor(s) } } })),

  /* ---------- Bank accounts ---------- */
  /** Adds an account; the first one, or one marked primary, becomes the primary account. Returns its ID. */
  addBankAccount: (d: BankDraft, makePrimary: boolean) => {
    const id = `BA-${Date.now().toString(36)}`;
    set((s) => {
      const primary = makePrimary || s.bankAccounts.length === 0;
      const acc: BankAccount = { id, number: d.number.trim(), holder: d.holder.trim(), bank: d.bank.trim(), branch: d.branch.trim(), ifsc: d.ifsc.trim().toUpperCase(), primary, addedOn: new Date().toISOString() };
      return { ...s, bankAccounts: [...s.bankAccounts.map((a) => (primary ? { ...a, primary: false } : a)), acc] };
    });
    return id;
  },
  setPrimaryAccount: (id: string) => set((s) => ({ ...s, bankAccounts: s.bankAccounts.map((a) => ({ ...a, primary: a.id === id })) })),
  removeBankAccount: (id: string) =>
    set((s) => {
      const gone = s.bankAccounts.find((a) => a.id === id);
      if (!gone || gone.primary) return s;
      return { ...s, bankAccounts: s.bankAccounts.filter((a) => a.id !== id) };
    }),

  /* ---------- Farmer data collection ---------- */
  /** Starts a new cycle with its first step. Returns the new cycle's ID. */
  startCycle: (farmerId: string, landId: string, firstStep: Entry[]): string => {
    const id = `c${Date.now().toString(36)}`;
    const now = new Date().toISOString();
    set((s) => {
      const no = s.collection.filter((c) => c.farmerId === farmerId).length + 1;
      return { ...s, collection: [...s.collection, { id, no, farmerId, landId, startedAt: now, steps: { land_prep: { entries: firstStep, submittedAt: now, updatedAt: now, updatedBy: actor(s) } } }] };
    });
    return id;
  },
  /** Submits a step, or saves changes to one already submitted. */
  saveStep: (cycleId: string, step: StepKey, entries: Entry[]) =>
    set((s) => ({
      ...s,
      collection: s.collection.map((c) => {
        if (c.id !== cycleId) return c;
        const now = new Date().toISOString();
        const prev = c.steps[step];
        return { ...c, steps: { ...c.steps, [step]: { entries, submittedAt: prev?.submittedAt ?? now, updatedAt: now, updatedBy: actor(s) } } };
      }),
    })),

  /* ---------- Bookings ---------- */
  /** Farm Manager: books straw clearing for a farmer. Returns the booking ID. */
  createBooking: (d: BookingDraft): string => {
    const b = newBooking(d, [...state.addedBookings, ...BOOKINGS], 'Farm Manager');
    set((s) => ({ ...s, addedBookings: [b, ...s.addedBookings] }));
    return b.id;
  },

  /** Farm Manager: a farmer registered with Add Farmer. */
  addFarmer: (f: Farmer) => set((s) => ({ ...s, addedFarmers: [f, ...s.addedFarmers.filter((x) => x.id !== f.id)] })),

  /* ---------- Farmer verification ---------- */
  /** The Didi verifies a farmer herself, in person or by phone. */
  verifyFarmer: (id: string, method: VerifyMethod, remarks: string) =>
    set((s) => ({ ...s, farmerVerify: { ...s.farmerVerify, [id]: { status: 'verified', method, remarks: remarks || undefined, verifiedOn: new Date().toISOString(), verifiedBy: actor(s) } } })),

  /* ---------- Attendance ---------- */
  /** Farm Operator: checks in at a booking's field. */
  checkInJob: (id: string) =>
    set((s) => ({ ...s, jobs: s.jobs.map((j) => (j.id === id && !openVisit(j) ? { ...j, visits: [...j.visits, { id: stamp(), in: new Date().toISOString(), hours: 0, acres: 0, fuel: 0, photos: [] }] } : j)) })),
  /** Farm Operator: saves the work done on this visit and checks out. */
  checkOutJob: (id: string, work: Omit<Visit, 'id' | 'in' | 'out'>) =>
    set((s) => ({ ...s, jobs: s.jobs.map((j) => (j.id === id ? { ...j, visits: j.visits.map((v) => (v.out ? v : { ...v, ...work, out: new Date().toISOString() })) } : j)) })),

  /** Raises a complaint for the signed-in Farm Operator or Farm Manager. Returns its ticket number. */
  raiseComplaint: (d: ComplaintDraft): string => {
    const c = newComplaint(d, [...state.complaints, ...state.fmComplaints, ...state.omTickets]);
    const key = complaintsKey(state);
    set((s) => ({ ...s, [key]: [c, ...s[key]] }));
    return c.id;
  },

  /** O&M: starts working on a ticket. */
  startTicket: (id: string) => updateTicket(id, (c) => (c.startedAt ? c : { ...c, startedAt: new Date().toISOString() })),
  /** O&M: resolves a ticket, which also resolves it for the person who raised it. */
  resolveTicket: (id: string, r: Omit<Resolution, 'at'>) => updateTicket(id, (c) => ({ ...c, status: 'resolved', resolution: { ...r, at: new Date().toISOString() } })),

  /** Farm Manager and Farm Operator check-in: the work type (and mandal on deputation) stands in for the place. */
  checkInFm: (workType: WorkType, mandal: string | undefined, proof: CheckProof) => {
    const date = isoDay(new Date());
    didi.checkIn(workPlace(workType, mandal), proof);
    set((s) => ({ ...s, attendance: s.attendance.map((d) => (d.date === date && !d.out && isMine(s, d) ? { ...d, workType, mandal, km: proof.km } : d)) }));
  },
  /** MTCC check-in. The day waits for Kisani Urjaa's approval. */
  checkInMtcc: (workType: MtccWork, proof: CheckProof) => {
    const date = isoDay(new Date());
    didi.checkIn(workType, proof);
    set((s) => ({ ...s, attendance: s.attendance.map((d) => (d.date === date && !d.out && isMine(s, d) ? { ...d, workType, km: proof.km, status: 'pending' } : d)) }));
  },
  checkIn: (place: string, proof: CheckProof) =>
    set((s) => {
      const date = isoDay(new Date());
      if (s.attendance.some((d) => d.date === date && d.in && isMine(s, d))) return s;
      return { ...s, attendance: [...s.attendance.filter((d) => d.date !== date || !isMine(s, d)), { date, account: accountOf(s), in: new Date().toISOString(), place, inProof: proof }] };
    }),
  checkOut: (proof: CheckProof) =>
    set((s) => {
      const date = isoDay(new Date());
      return { ...s, attendance: s.attendance.map((d) => (d.date === date && d.in && !d.out && isMine(s, d) ? { ...d, out: new Date().toISOString(), outProof: proof, ...(proof.km !== undefined ? { kmOut: proof.km } : {}) } : d)) };
    }),

  /* ---------- Notifications ---------- */
  markRead: (id: string) => set((s) => (s.unread.includes(id) ? { ...s, unread: s.unread.filter((x) => x !== id) } : s)),
  markUnread: (id: string) => set((s) => (s.unread.includes(id) ? s : { ...s, unread: [...s.unread, id] })),
  markAllRead: () => set((s) => ({ ...s, unread: [] })),

  /* ---------- Verification ---------- */
  submitVerification: (v: Omit<Verification, 'status' | 'submittedAt'>) => set((s) => ({ ...s, verification: { ...v, status: 'submitted', submittedAt: new Date().toISOString() } })),

  verifyNow: () => set((s) => (s.verification.status === 'submitted' ? { ...s, verification: { ...s.verification, status: 'verified' } } : s)),

  resetAll: () => {
    removeKey(KEY);
    set(() => initial());
  },
};

/** A farmer's lands, with locations and boundaries tagged on this device. */
export function useLands(f: Farmer | undefined): FarmerLand[] {
  const tags = useDidi((s) => s.landTags);
  return f ? f.lands.map((l) => withTag(l, tags[`${f.id}:${l.id}`])) : [];
}

/** A farmer's verification, including changes made on this device. */
export function useFarmerVerification(f: Farmer | undefined): FarmerVerification | undefined {
  return useDidi((s) => (f ? s.farmerVerify[f.id] ?? f.verification : undefined));
}

/** Today's attendance record, if any. */
export function useToday(): AttendanceDay | undefined {
  const date = isoDay(new Date());
  return useDidi((s) => s.attendance.find((d) => d.date === date && isMine(s, d)));
}

/** The signed-in role's attendance recorded on this phone. */
export function useMyAttendance(): AttendanceDay[] {
  const all = useDidi((s) => s.attendance);
  const account = useAccount();
  return useMemo(() => all.filter((d) => !d.account || d.account === account), [all, account]);
}
