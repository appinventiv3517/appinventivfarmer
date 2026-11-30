import { readSession, writeSession } from '@/lib/storage';

const KEY = 'kisani-urjaa:didi-login';
export const setLoginPhone = (phone: string, purpose: 'login' | 'reset') => writeSession(KEY, JSON.stringify({ phone, purpose }));
export function getLoginPhone(): { phone: string; purpose: 'login' | 'reset' } | null {
  try {
    return JSON.parse(readSession(KEY) ?? 'null');
  } catch {
    return null;
  }
}

/** Sign-up in progress: kept for this tab only, until the account is created. */
const SIGNUP = 'kisani-urjaa:didi-signup';
export interface SignUpFlow {
  phone: string;
  verified?: boolean;
  userId?: string;
}
export const startSignUp = (phone: string) => writeSession(SIGNUP, JSON.stringify({ phone }));
export function readSignUp(): SignUpFlow | null {
  try {
    return JSON.parse(readSession(SIGNUP) ?? 'null');
  } catch {
    return null;
  }
}
export const updateSignUp = (patch: Partial<SignUpFlow>) => {
  const cur = readSignUp();
  if (cur) writeSession(SIGNUP, JSON.stringify({ ...cur, ...patch }));
};
export const endSignUp = () => writeSession(SIGNUP, 'null');
