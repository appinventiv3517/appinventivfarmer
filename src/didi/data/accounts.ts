import { DIDI_DEMO } from './didi';
import { FM_DEMO } from './fm';
import { MTCC_DEMO } from './mtcc';
import { OM_DEMO } from './om';
import { OP_DEMO } from './operator';

/** Which account is signed in: the role decides the app's tabs and Home. */
export type Account = 'kisani-didi' | 'farm-manager' | 'farm-operator' | 'om' | 'mtcc';

/** Demo sign-in for each role: User ID, first password and registered number. */
export const DEMO_LOGIN: Record<Account, { id: string; password: string; phone: string }> = {
  'kisani-didi': { id: DIDI_DEMO.partnerId, password: DIDI_DEMO.password, phone: DIDI_DEMO.phone },
  'farm-manager': FM_DEMO,
  'farm-operator': OP_DEMO,
  om: OM_DEMO,
  mtcc: MTCC_DEMO,
};
const LOGINS = Object.values(DEMO_LOGIN);
export const isRegisteredPhone = (digits: string) => LOGINS.some((l) => l.phone === digits);
export const isTakenId = (id: string) => LOGINS.some((l) => l.id === id.trim().toUpperCase());

/** The account a role chosen before the language logs in to. An older install never chose one: it is a Kisani Didi's. */
export function accountForRole(role?: string): Account | null {
  if (!role) return 'kisani-didi';
  return role in DEMO_LOGIN ? (role as Account) : null;
}
