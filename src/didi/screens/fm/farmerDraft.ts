import { readSession, writeSession } from '@/lib/storage';

/**
 * The farmer being added by the Farm Manager, kept for this visit (session)
 * so Back between the setup steps keeps what was typed.
 */
export interface FarmerDraft {
  phone: string;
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
  photo: string;
  relation: 'father' | 'spouse';
  relationName: string;
  altPhone: string;
  email: string;
  education: string;
  /** Steps finished: 0 to 3. */
  completed: number;
}

const KEY = 'kisani-urjaa:didi-farmer-draft';

export const emptyDraft = (phone: string): FarmerDraft => ({
  phone,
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
});

export function getDraft(): FarmerDraft | null {
  try {
    const raw = readSession(KEY);
    return raw ? (JSON.parse(raw) as FarmerDraft) : null;
  } catch {
    return null;
  }
}

export function saveDraft(d: FarmerDraft | null) {
  writeSession(KEY, d ? JSON.stringify(d) : '');
}
