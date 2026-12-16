import { useMemo, useSyncExternalStore } from 'react';
import { readJSON, writeJSON, removeKey } from '@/lib/storage';
import { DIDI_PROFILE, type DidiProfile } from './data/didi';
import { SAMPLE_TASKS, type Proof, type Task } from './data/tasks';
import { FARMERS as BASE_FARMERS, type Farmer, type FarmerLand, type FarmerVerification, type VerifyMethod } from './data/farmers';
import { SAMPLE_ACCOUNTS, type BankAccount, type BankDraft } from './data/bank';
import { withTag, type LandTag } from './data/lands';
import { SAMPLE_CYCLES, type Cycle, type Entry, type StepKey } from './data/collection';
import { INITIALLY_UNREAD } from './data/notifications';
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

/** Which account is signed in: the role decides the app's tabs and Home. */
export type Account = 'kisani-didi' | 'farm-manager';

export interface DidiState {
  /** role: the role chosen before the language (see ROLES in screens/onboarding/ChooseRole). */
  session: { onboarded: boolean; signedIn: boolean; language: string; role?: string; account?: Account };
  profile: DidiProfile;
  passwordHash: string | null;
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
  /** Prototype controls: show loading, error and empty states on demand. */
  demo: { slow: boolean; fail: boolean; empty: boolean };
  /** Sample-data version: when it changes, sample tasks are refreshed. */
  dataVersion: number;
}

/** Bump when the sample tasks change shape, so returning visitors see the new ones. */
const DATA_VERSION = 3;

const KEY = 'kisani-urjaa:didi';

function initial(): DidiState {
  return {
    session: { onboarded: false, signedIn: false, language: 'en' },
    profile: DIDI_PROFILE,
    passwordHash: null,
    tasks: SAMPLE_TASKS,
    attendance: [],
    unread: INITIALLY_UNREAD,
    verification: { status: 'none', docType: '', idNumber: '', fullName: '', gender: '', dob: '' },
    prefs: { text: 'default', notifications: true },
    farmerVerify: {},
    collection: SAMPLE_CYCLES,
    bankAccounts: SAMPLE_ACCOUNTS,
    landTags: {},
    addedFarmers: [],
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
    delete saved.unread;
    delete saved.farmerVerify;
    saved.dataVersion = DATA_VERSION;
  }
  return { ...base, ...saved, session: { ...base.session, ...saved.session }, profile: { ...base.profile, ...saved.profile }, prefs: { ...base.prefs, ...saved.prefs }, demo: { ...base.demo, ...saved.demo }, verification: { ...base.verification, ...saved.verification } };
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

/** The signed-in account (Kisani Didi unless a Farm Manager signed in). */
export const accountOf = (s: DidiState): Account => s.session.account ?? 'kisani-didi';
export const isFarmManager = () => accountOf(state) === 'farm-manager';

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
/** Every farmer: the ones added on this phone first, then the cluster's. */
export const useFarmers = (): Farmer[] => {
  const added = useDidi((st) => st.addedFarmers);
  return useMemo(() => [...added, ...BASE_FARMERS], [added]);
};
export const useAccount = () => useDidi(accountOf);

const updateTask = (id: string, fn: (t: Task) => Task) => set((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? fn(t) : t)) }));
const stamp = () => Math.random().toString(36).slice(2, 8);

export const didi = {
  finishOnboarding: (language: string) => set((s) => ({ ...s, session: { ...s.session, onboarded: true, language } })),
  setLanguage: (language: string) => set((s) => ({ ...s, session: { ...s.session, language } })),
  setRole: (role: string) => set((s) => ({ ...s, session: { ...s.session, role } })),
  signIn: (account: Account = 'kisani-didi') => set((s) => ({ ...s, session: { ...s.session, onboarded: true, signedIn: true, account } })),
  signOut: () => set((s) => ({ ...s, session: { ...s.session, signedIn: false } })),
  setPasswordHash: (passwordHash: string) => set((s) => ({ ...s, passwordHash })),
  saveProfile: (p: Partial<DidiProfile>) => set((s) => ({ ...s, profile: { ...s.profile, ...p } })),
  setText: (text: TextSize) => set((s) => ({ ...s, prefs: { ...s.prefs, text } })),
  setNotifications: (notifications: boolean) => set((s) => ({ ...s, prefs: { ...s.prefs, notifications } })),
  setDemo: (demo: Partial<DidiState['demo']>) => set((s) => ({ ...s, demo: { ...s.demo, ...demo } })),

  /* ---------- Tasks ---------- */
  startTask: (id: string) => updateTask(id, (t) => (t.status === 'pending' ? { ...t, status: 'in_progress' } : t)),
  saveDraftNote: (id: string, draftNote: string) => updateTask(id, (t) => ({ ...t, draftNote })),
  /** Save progress: records what was done so far, with the note and proofs. */
  saveProgress: (id: string, done: number, note: string, proofs: Proof[]) =>
    // A rejected task stays rejected while the Didi works on it, until she resubmits.
    updateTask(id, (t) => ({ ...t, done, draftNote: '', status: t.status === 'pending' ? 'in_progress' : t.status, submissions: [...t.submissions, { id: stamp(), at: new Date().toISOString(), count: done, note, proofs, kind: 'progress' }] })),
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
    set((s) => ({ ...s, landTags: { ...s.landTags, [`${farmerId}:${landId}`]: { ...tag, taggedOn: new Date().toISOString(), by: `${s.profile.name} (KD)` } } })),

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
      return { ...s, collection: [...s.collection, { id, no, farmerId, landId, startedAt: now, steps: { land_prep: { entries: firstStep, submittedAt: now, updatedAt: now, updatedBy: `${s.profile.name} (KD)` } } }] };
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
        return { ...c, steps: { ...c.steps, [step]: { entries, submittedAt: prev?.submittedAt ?? now, updatedAt: now, updatedBy: `${s.profile.name} (KD)` } } };
      }),
    })),

  /** Farm Manager: a farmer registered with Add Farmer. */
  addFarmer: (f: Farmer) => set((s) => ({ ...s, addedFarmers: [f, ...s.addedFarmers.filter((x) => x.id !== f.id)] })),

  /* ---------- Farmer verification ---------- */
  /** The Didi verifies a farmer herself, in person or by phone. */
  verifyFarmer: (id: string, method: VerifyMethod, remarks: string) =>
    set((s) => ({ ...s, farmerVerify: { ...s.farmerVerify, [id]: { status: 'verified', method, remarks: remarks || undefined, verifiedOn: new Date().toISOString(), verifiedBy: `${s.profile.name} (KD)` } } })),

  /* ---------- Attendance ---------- */
  checkIn: (place: string, proof: CheckProof) =>
    set((s) => {
      const date = isoDay(new Date());
      if (s.attendance.some((d) => d.date === date && d.in)) return s;
      return { ...s, attendance: [...s.attendance.filter((d) => d.date !== date), { date, in: new Date().toISOString(), place, inProof: proof }] };
    }),
  checkOut: (proof: CheckProof) =>
    set((s) => {
      const date = isoDay(new Date());
      return { ...s, attendance: s.attendance.map((d) => (d.date === date && d.in && !d.out ? { ...d, out: new Date().toISOString(), outProof: proof } : d)) };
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
  return useDidi((s) => s.attendance.find((d) => d.date === date));
}
