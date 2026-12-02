/**
 * The Didi's bank accounts for payouts. She can add more than one and pick
 * which is primary. Kept on this device in the prototype; the real app sends
 * them to Kisani Urjaa. Sample data.
 */
export interface BankAccount {
  id: string;
  number: string;
  holder: string;
  bank: string;
  branch: string;
  ifsc: string;
  primary: boolean;
  addedOn: string;
}

export const SAMPLE_ACCOUNTS: BankAccount[] = [
  { id: 'BA-1', number: '30214568214821', holder: 'Sumita Kumari', bank: 'State Bank of India', branch: 'Buldhana', ifsc: 'SBIN0000356', primary: true, addedOn: '2023-11-02T10:00:00+05:30' },
];

/** ···· 4821 */
export const lastFour = (n: string) => n.slice(-4);

export type BankDraft = Pick<BankAccount, 'number' | 'holder' | 'bank' | 'branch' | 'ifsc'>;

const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;

/** Field errors for a new account; empty when it can be saved. */
export function validateBank(d: BankDraft, existing: BankAccount[]): Partial<Record<keyof BankDraft, string>> {
  const e: Partial<Record<keyof BankDraft, string>> = {};
  const num = d.number.trim();
  if (!num) e.number = 'Enter the bank account number.';
  else if (!/^\d{9,18}$/.test(num)) e.number = 'An account number has 9 to 18 digits.';
  else if (existing.some((a) => a.number === num)) e.number = 'This account is already added.';
  if (!d.holder.trim()) e.holder = 'Enter the account holder’s name.';
  else if (!/^[\p{L} .']{2,60}$/u.test(d.holder.trim())) e.holder = 'Use letters only, as on the passbook.';
  if (!d.bank.trim()) e.bank = 'Enter the bank name.';
  if (!d.branch.trim()) e.branch = 'Enter the branch name.';
  const ifsc = d.ifsc.trim().toUpperCase();
  if (!ifsc) e.ifsc = 'Enter the IFSC code.';
  else if (!IFSC.test(ifsc)) e.ifsc = 'IFSC has 11 characters, like SBIN0000356.';
  return e;
}
