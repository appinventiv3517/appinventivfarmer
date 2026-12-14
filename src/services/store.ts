import { useSyncExternalStore } from 'react';
import type { Booking, Crop, FomOrder, Interest, Land, Machinery, Profile, AppNotification } from '@/types';
import { readJSON, writeJSON, removeKey } from '@/lib/storage';
import { DEFAULT_PROFILE, DEMO_ACCOUNT, DEMO_ACCOUNT_NO_DIDI } from '@/data/people';
import { buildLands } from '@/data/lands';
import { INITIALLY_UNREAD } from '@/data/notifications';

/* ------------------------------------------------------------------ */
/* State shape                                                          */
/* ------------------------------------------------------------------ */

export interface Session {
  onboarded: boolean;
  signedIn: boolean;
  verified: boolean;
  phone: string;
  location: 'unknown' | 'granted' | 'denied' | 'skipped';
  /** Signed in as the built-in demo farmer (Ver 3), not the account made on this device. */
  demo?: boolean;
  /** Demo farmer who has no Kisani Didi assigned yet. */
  noDidi?: boolean;
}

export type TextSize = 'xsmall' | 'small' | 'default' | 'large';
export const TEXT_SIZES: { value: TextSize; label: string; px: number }[] = [
  { value: 'xsmall', label: 'Smaller', px: 13 },
  { value: 'small', label: 'Small', px: 14.5 },
  { value: 'default', label: 'Default', px: 16 },
  { value: 'large', label: 'Large', px: 18 },
];

export interface Prefs {
  /** App text size. Smaller sizes help on phones set to a large system font. */
  text: TextSize;
  motion: 'system' | 'reduce';
  language: Language;
  /** Push notifications on or off (the inbox keeps every update either way). */
  notifications: boolean;
}

/** Animals the farmer keeps, by kind. */
export type LivestockKind = 'cows' | 'buffaloes' | 'bullocks' | 'goats' | 'sheep' | 'poultry';
export const LIVESTOCK_KINDS: { value: LivestockKind; label: string; note?: string }[] = [
  { value: 'cows', label: 'Cows' },
  { value: 'buffaloes', label: 'Buffaloes' },
  { value: 'bullocks', label: 'Bullocks', note: 'Draught animals' },
  { value: 'goats', label: 'Goats' },
  { value: 'sheep', label: 'Sheep' },
  { value: 'poultry', label: 'Poultry', note: 'Hens and other birds' },
];
export type Livestock = Record<LivestockKind, number>;
export const NO_LIVESTOCK: Livestock = { cows: 0, buffaloes: 0, bullocks: 0, goats: 0, sheep: 0, poultry: 0 };

/** A member of the farmer's household. */
export interface FamilyMember {
  id: string;
  name: string;
  relation: string;
  age?: string;
  phone?: string;
}
export const FAMILY_RELATIONS = ['Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Brother', 'Sister', 'Daughter-in-law', 'Grandchild', 'Other'];

/** App languages. Hindi and Marathi currently cover the Home screen only. */
export type Language = 'en' | 'hi' | 'pa' | 'gu' | 'mr' | 'te' | 'or';
export const LANGUAGES: readonly Language[] = ['en', 'hi', 'pa', 'gu', 'mr', 'te', 'or'];
export const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', hi: 'हिन्दी', pa: 'ਪੰਜਾਬੀ', gu: 'ગુજરાતી', mr: 'मराठी', te: 'తెలుగు', or: 'ଓଡ଼ିଆ' };

/**
 * Every language Kisani Urjaa offers; all can be chosen. `translated` marks
 * the ones whose Home strings exist today (the others show Home in English
 * until their strings are added). `mark` is a short native-script sign used
 * as the picker's visual.
 */
export const LANGUAGE_CATALOG: { code: Language; native: string; english: string; mark: string; translated: boolean }[] = [
  { code: 'en', native: 'English', english: 'English', mark: 'Aa', translated: true },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi', mark: 'हि', translated: true },
  { code: 'pa', native: 'ਪੰਜਾਬੀ', english: 'Punjabi', mark: 'ਪੰ', translated: false },
  { code: 'gu', native: 'ગુજરાતી', english: 'Gujarati', mark: 'ગુ', translated: false },
  { code: 'mr', native: 'मराठी', english: 'Marathi', mark: 'म', translated: true },
  { code: 'te', native: 'తెలుగు', english: 'Telugu', mark: 'తె', translated: false },
  { code: 'or', native: 'ଓଡ଼ିଆ', english: 'Odia', mark: 'ଓ', translated: false },
];

/** The device's language, if it is one we list. */
export function deviceLanguage(): Language | undefined {
  if (typeof navigator === 'undefined') return undefined;
  const codes = (navigator.languages?.length ? navigator.languages : [navigator.language]).map((l) => l?.slice(0, 2).toLowerCase());
  return LANGUAGE_CATALOG.find((l) => codes.includes(l.code))?.code;
}

/** Unknown or missing values (older saves, hand-edited storage) fall back to English. */
export function normalizeLanguage(value: unknown): Language {
  return LANGUAGES.includes(value as Language) ? (value as Language) : 'en';
}

/**
 * Sign-in details created in the Ver 3 sign-up flow. Prototype only: kept on
 * this device, and the password is stored as a salted SHA-256 hash, never as
 * typed. A real backend owns these.
 */
export interface Account {
  userId: string;
  phone: string;
  passwordHash: string;
}

/** Profile set up after sign-up (Ver 3, three steps). Saved step by step. */
export interface ProfileDetails {
  didiId: string;
  docType: string;
  idNumber: string;
  fullName: string;
  gender: '' | 'male' | 'female';
  dob: string;
  address: string;
  pincode: string;
  state: string;
  district: string;
  mandal: string;
  otherMandal: string;
  village: string;
  /** Small JPEG data URL, resized on the device. */
  photo: string;
  relation: 'father' | 'spouse';
  relationName: string;
  altPhone: string;
  email: string;
  education: string;
  /** Steps finished: 0 to 3. */
  completed: number;
}

export const EMPTY_PROFILE_DETAILS: ProfileDetails = {
  didiId: '',
  docType: '',
  idNumber: '',
  fullName: '',
  gender: '',
  dob: '',
  address: '',
  pincode: '',
  state: '',
  district: '',
  mandal: '',
  otherMandal: '',
  village: '',
  photo: '',
  relation: 'father',
  relationName: '',
  altPhone: '',
  email: '',
  education: '',
  completed: 0,
};

export interface DemoSettings {
  network: 'normal' | 'slow' | 'offline';
  emptyData: boolean;
}

export interface AppState {
  version: 3;
  session: Session;
  profile: Profile;
  prefs: Prefs;
  demo: DemoSettings;
  bookmarks: string[];
  unreadNotifications: string[];
  eventInterest: Record<string, Interest>;
  /** Created in this prototype; stored on this device only. */
  deviceOrders: FomOrder[];
  deviceBookings: Booking[];
  /** Changes the farmer made to a booking on this phone, e.g. asking to cancel. */
  bookingUpdates: Record<string, Partial<Booking>>;
  deviceNotifications: AppNotification[];
  lands: Land[];
  machinery: Machinery;
  livestock: Livestock;
  family: FamilyMember[];
  coords: { latitude: number; longitude: number } | null;
  /** Ver 3 sign-up (null until an account is created on this device). */
  account: Account | null;
  profileDetails: ProfileDetails;
}

const STORAGE_KEY = 'kisani-urjaa:state';

const DEFAULT_MACHINERY: Machinery = {
  tractor: { count: 1, brand: 'Mahindra', year: '2019', hp: '45', driver: 'Self', clutch: 'Dual', powerSteering: 'Yes' },
  slasher: 0,
  raker: 0,
  baler: { count: 0, model: '' },
  trolley: { count: 1, type: 'Hydraulic', capacityTonnes: '3' },
  harvester: 0,
  pump: { count: 1, capacityHp: '5' },
  others: '',
};

export function initialState(): AppState {
  return {
    version: 3,
    session: { onboarded: false, signedIn: false, verified: false, phone: '', location: 'unknown' },
    profile: DEFAULT_PROFILE,
    prefs: { text: 'default', motion: 'system', language: 'en', notifications: true },
    demo: { network: 'normal', emptyData: false },
    bookmarks: ['a-soil-health-card', 'v-baling', 'n-stubble-cost'],
    unreadNotifications: [...INITIALLY_UNREAD],
    eventInterest: { 'e-training': 'interested' },
    deviceOrders: [],
    deviceBookings: [],
    bookingUpdates: {},
    deviceNotifications: [],
    lands: buildLands(),
    machinery: DEFAULT_MACHINERY,
    // Sample household for the demo farmer.
    livestock: { cows: 2, buffaloes: 1, bullocks: 2, goats: 4, sheep: 0, poultry: 0 },
    family: [
      { id: 'f1', name: 'Kamla Devi Yadav', relation: 'Spouse', age: '42' },
      { id: 'f2', name: 'Suresh Yadav', relation: 'Son', age: '19', phone: '9000012346' },
      { id: 'f3', name: 'Pooja Yadav', relation: 'Daughter', age: '15' },
    ],
    coords: null,
    account: null,
    profileDetails: EMPTY_PROFILE_DETAILS,
  };
}

function load(): AppState {
  const saved = readJSON<AppState>(STORAGE_KEY);
  if (!saved || saved.version !== 3) return initialState();
  // Merge so new fields get defaults after an update.
  const base = initialState();
  const prefs = { ...base.prefs, ...saved.prefs };
  prefs.language = normalizeLanguage(prefs.language);
  if (!TEXT_SIZES.some((x) => x.value === prefs.text)) prefs.text = 'default';
  // The app is light only; drop a theme saved by older versions.
  delete (prefs as Partial<Prefs> & { theme?: unknown }).theme;
  // Fields saved before newer details existed (location status, crop harvest
  // dates) pick them up from the sample data with the same id.
  const lands = (saved.lands ?? base.lands).map((l) => {
    const seed = base.lands.find((x) => x.id === l.id);
    if (!seed) return { ...l, geo: l.geo ?? 'none' };
    return {
      ...l,
      geo: l.geo ?? seed.geo,
      coords: l.coords ?? seed.coords,
      crops: l.crops.map((c) => ({ ...c, harvestDate: c.harvestDate ?? seed.crops.find((x) => x.id === c.id)?.harvestDate })),
    };
  });
  return { ...base, ...saved, lands, session: { ...base.session, ...saved.session }, prefs, demo: { ...base.demo, ...saved.demo }, profileDetails: { ...base.profileDetails, ...saved.profileDetails } };
}

/* ------------------------------------------------------------------ */
/* Store core                                                           */
/* ------------------------------------------------------------------ */

let state: AppState = typeof window === 'undefined' ? initialState() : load();
const listeners = new Set<() => void>();
let persistQueued = false;

function persist() {
  if (persistQueued) return;
  persistQueued = true;
  queueMicrotask(() => {
    persistQueued = false;
    writeJSON(STORAGE_KEY, state);
  });
}

export function getState(): AppState {
  return state;
}

export function setState(update: (s: AppState) => AppState): void {
  const next = update(state);
  if (next === state) return;
  state = next;
  persist();
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Select a slice of state. Return existing references or primitives from the selector. */
export function useStore<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(state),
  );
}

/* ------------------------------------------------------------------ */
/* Actions                                                              */
/* ------------------------------------------------------------------ */

/**
 * The profile to show after a real (non-demo) sign-in: the device account's
 * own details from profile setup, so a demo session never leaves its sample
 * profile behind.
 */
function profileForAccount(s: AppState, phone: string) {
  const d = s.profileDetails;
  if (!s.account || s.account.phone !== phone) return phone ? { ...s.profile, phone } : s.profile;
  return {
    ...s.profile,
    phone,
    username: s.account.userId,
    ...(d.completed >= 3
      ? { name: d.fullName.trim(), village: d.village.trim(), taluka: d.mandal === 'Other' ? d.otherMandal.trim() : d.mandal, district: d.district.trim(), state: d.state, pincode: d.pincode }
      : {}),
  };
}

export const actions = {
  completeOnboarding() {
    setState((s) => ({ ...s, session: { ...s.session, onboarded: true } }));
  },
  signIn(phone: string, verified: boolean) {
    setState((s) => ({
      ...s,
      session: { ...s.session, onboarded: true, signedIn: true, verified, phone: phone || s.session.phone, demo: false, noDidi: false },
      profile: profileForAccount(s, phone),
    }));
  },
  /** Ver 3: sign in as the built-in demo farmer (sample profile, profile setup already done). */
  signInDemo(noDidi = false) {
    const acc = noDidi ? DEMO_ACCOUNT_NO_DIDI : DEMO_ACCOUNT;
    setState((s) => ({
      ...s,
      session: { ...s.session, onboarded: true, signedIn: true, verified: true, phone: acc.phone, demo: true, noDidi },
      profile: { ...DEFAULT_PROFILE, ...(noDidi ? { name: DEMO_ACCOUNT_NO_DIDI.name, farmerId: 'KU-F-10288' } : {}), phone: acc.phone, username: acc.userId },
      // The demo farmer's own details, so My profile shows a filled-in example.
      profileDetails: s.profileDetails.relationName ? s.profileDetails : { ...s.profileDetails, gender: 'male', dob: '1980-03-14', relation: 'father', relationName: 'Shivram Yadav', altPhone: '9000012346', education: 'High school' },
    }));
  },
  verify(phone?: string) {
    setState((s) => ({ ...s, session: { ...s.session, verified: true, phone: phone ?? s.session.phone } }));
  },
  setLocation(location: Session['location'], coords?: { latitude: number; longitude: number }) {
    setState((s) => ({ ...s, session: { ...s.session, location }, coords: coords ?? s.coords }));
  },
  /** `verified` is false when the farmer skipped the OTP at sign-up; Home then asks them to verify. */
  createAccount(account: Account, verified = true) {
    setState((s) => ({
      ...s,
      account,
      profileDetails: EMPTY_PROFILE_DETAILS,
      livestock: NO_LIVESTOCK,
      family: [],
      session: { ...s.session, onboarded: true, signedIn: true, verified, phone: account.phone, demo: false, noDidi: false },
      profile: { ...DEFAULT_PROFILE, farmerId: `KU-F-${account.phone.slice(-5)}`, phone: account.phone, username: account.userId, memberSince: new Date().toISOString().slice(0, 10) },
    }));
  },
  setPasswordHash(passwordHash: string) {
    setState((s) => (s.account ? { ...s, account: { ...s.account, passwordHash } } : s));
  },
  saveProfileDetails(patch: Partial<ProfileDetails>) {
    setState((s) => ({ ...s, profileDetails: { ...s.profileDetails, ...patch } }));
  },
  signOut() {
    setState((s) => ({ ...s, session: { ...s.session, signedIn: false } }));
  },
  updateProfile(patch: Partial<Profile>) {
    setState((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
  },
  toggleBookmark(id: string): boolean {
    let added = false;
    setState((s) => {
      added = !s.bookmarks.includes(id);
      return { ...s, bookmarks: added ? [id, ...s.bookmarks] : s.bookmarks.filter((b) => b !== id) };
    });
    return added;
  },
  markRead(id: string) {
    setState((s) => (s.unreadNotifications.includes(id) ? { ...s, unreadNotifications: s.unreadNotifications.filter((n) => n !== id) } : s));
  },
  markUnread(id: string) {
    setState((s) => (s.unreadNotifications.includes(id) ? s : { ...s, unreadNotifications: [...s.unreadNotifications, id] }));
  },
  markAllRead(): string[] {
    const previous = state.unreadNotifications;
    setState((s) => ({ ...s, unreadNotifications: [] }));
    return previous;
  },
  restoreUnread(ids: string[]) {
    setState((s) => ({ ...s, unreadNotifications: ids }));
  },
  setInterest(eventId: string, interest: Interest) {
    setState((s) => ({ ...s, eventInterest: { ...s.eventInterest, [eventId]: interest } }));
  },
  addOrder(order: FomOrder, notification: AppNotification) {
    setState((s) => ({
      ...s,
      deviceOrders: [order, ...s.deviceOrders],
      deviceNotifications: [notification, ...s.deviceNotifications],
      unreadNotifications: [notification.id, ...s.unreadNotifications],
    }));
  },
  addBooking(booking: Booking, notification: AppNotification) {
    setState((s) => ({
      ...s,
      deviceBookings: [booking, ...s.deviceBookings],
      deviceNotifications: [notification, ...s.deviceNotifications],
      unreadNotifications: [notification.id, ...s.unreadNotifications],
    }));
  },
  addLand(land: Land) {
    setState((s) => ({ ...s, lands: [...s.lands, land] }));
  },
  updateLand(id: string, patch: Partial<Land>) {
    setState((s) => ({ ...s, lands: s.lands.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  },
  upsertCrop(landId: string, crop: Crop) {
    setState((s) => ({
      ...s,
      lands: s.lands.map((l) => {
        if (l.id !== landId) return l;
        const exists = l.crops.some((c) => c.id === crop.id);
        return { ...l, crops: exists ? l.crops.map((c) => (c.id === crop.id ? crop : c)) : [...l.crops, crop] };
      }),
    }));
  },
  removeCrop(landId: string, cropId: string) {
    setState((s) => ({ ...s, lands: s.lands.map((l) => (l.id === landId ? { ...l, crops: l.crops.filter((c) => c.id !== cropId) } : l)) }));
  },
  /** Ask to cancel a booking: it shows as Cancellation requested until Kisani Urjaa confirms. */
  requestBookingCancellation(id: string, reason: string) {
    setState((s) => ({ ...s, bookingUpdates: { ...s.bookingUpdates, [id]: { ...s.bookingUpdates[id], status: 'cancellation_requested', cancellationReason: reason } } }));
  },
  setMachinery(machinery: Machinery) {
    setState((s) => ({ ...s, machinery }));
  },
  setLivestock(livestock: Livestock) {
    setState((s) => ({ ...s, livestock }));
  },
  saveFamilyMember(m: FamilyMember) {
    setState((s) => ({ ...s, family: s.family.some((x) => x.id === m.id) ? s.family.map((x) => (x.id === m.id ? m : x)) : [...s.family, m] }));
  },
  removeFamilyMember(id: string) {
    setState((s) => ({ ...s, family: s.family.filter((x) => x.id !== id) }));
  },
  setPrefs(patch: Partial<Prefs>) {
    setState((s) => ({ ...s, prefs: { ...s.prefs, ...patch } }));
  },
  setDemo(patch: Partial<DemoSettings>) {
    setState((s) => ({ ...s, demo: { ...s.demo, ...patch } }));
  },
  resetAll() {
    removeKey(STORAGE_KEY);
    state = initialState();
    listeners.forEach((l) => l());
  },
};
