import { daysFromNow } from './dates';

/**
 * Sample payments credited to the Kisani Didi, as Kisani Urjaa records them.
 * Every record is a credit, so there is no status. The app only shows these records; it does not calculate amounts or decide when
 * anything is paid.
 */
export interface Transaction {
  id: string;
  title: string;
  /** Reference shown by the payer. */
  reference: string;
  amount: number;
  date: string;
  method: string;
  account: string;
  relatedTask?: string;
  note?: string;
}

export const TRANSACTIONS: Transaction[] = [
  { id: 'TX-90412', title: 'Partner payout', reference: 'KU/PAY/2611/0427', amount: 4200, date: daysFromNow(-2, 11, 5), method: 'Bank transfer', account: 'SBI ···· 4821', relatedTask: 'T-2590' },
  { id: 'TX-90377', title: 'Partner payout', reference: 'KU/PAY/2610/0427', amount: 6500, date: daysFromNow(-9, 14, 20), method: 'Bank transfer', account: 'SBI ···· 4821', relatedTask: 'T-2561' },
  { id: 'TX-90321', title: 'Travel reimbursement', reference: 'KU/TRV/2610/0427', amount: 850, date: daysFromNow(-16, 12, 40), method: 'UPI', account: 'sumita@upi' },
  { id: 'TX-90289', title: 'Partner payout', reference: 'KU/PAY/2609/0427', amount: 3800, date: daysFromNow(-21, 16, 2), method: 'Bank transfer', account: 'SBI ···· 4821' },
  { id: 'TX-90230', title: 'Partner payout', reference: 'KU/PAY/2608/0427', amount: 5200, date: daysFromNow(-38, 11, 30), method: 'Bank transfer', account: 'SBI ···· 4821', relatedTask: 'T-2547' },
  { id: 'TX-90199', title: 'Travel reimbursement', reference: 'KU/TRV/2608/0427', amount: 640, date: daysFromNow(-44, 15, 0), method: 'UPI', account: 'sumita@upi' },
  { id: 'TX-90145', title: 'Partner payout', reference: 'KU/PAY/2607/0427', amount: 4700, date: daysFromNow(-68, 12, 10), method: 'Bank transfer', account: 'SBI ···· 4821' },
  { id: 'TX-88910', title: 'Partner payout', reference: 'KU/PAY/2512/0427', amount: 3900, date: daysFromNow(-372, 11, 0), method: 'Bank transfer', account: 'SBI ···· 4821' },
  { id: 'TX-88702', title: 'Travel reimbursement', reference: 'KU/TRV/2511/0427', amount: 520, date: daysFromNow(-401, 15, 30), method: 'UPI', account: 'sumita@upi' },
];

/** The My transactions periods: everything, or one calendar year. */
export type TxnRange = 'all' | 'year';
export const TXN_RANGES: { value: TxnRange; label: string }[] = [
  { value: 'all', label: 'All time' },
  { value: 'year', label: 'Year' },
];

/** Years that have payments, newest first, always including this year. */
export function txnYears(list: Transaction[], now = new Date()): number[] {
  return [...new Set([now.getFullYear(), ...list.map((t) => new Date(t.date).getFullYear())])].sort((a, b) => b - a);
}

/** Records for All time, one calendar year, or the last 30 days (the Home card), newest first. */
export function filterTxns(list: Transaction[], range: TxnRange | 'last30', year = new Date().getFullYear(), now = new Date()): Transaction[] {
  const keep = (t: Transaction) => {
    const d = new Date(t.date);
    if (range === 'year') return d.getFullYear() === year;
    if (range === 'last30') return d.getTime() >= now.getTime() - 30 * 86_400_000;
    return true;
  };
  return list.filter(keep).sort((a, b) => b.date.localeCompare(a.date));
}

/** Sum and count of the listed records. A plain total of what is shown, not a calculation of earnings. */
export function totals(list: Transaction[]) {
  return { credited: list.reduce((a, t) => a + t.amount, 0), count: list.length, last: list[0]?.date };
}
