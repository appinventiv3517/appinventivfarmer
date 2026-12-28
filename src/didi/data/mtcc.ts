import { DIDI_PROFILE, type DidiProfile } from './didi';
import type { AttendanceDay } from './attendance';
import { isoDay, startOfDay } from './dates';

/*
 * The MTCC role: people who only mark their attendance. The demo person is
 * Sanjay Reddy at MTCC Hyderabad. Phone numbers are placeholders.
 */

/** Demo sign-in for the MTCC role. */
export const MTCC_DEMO = { id: 'MTCC00001', password: 'mtcc1234', phone: '9000000061', otp: '123456' } as const;

export const MTCC_ACCOUNT: DidiProfile = {
  ...DIDI_PROFILE,
  partnerId: MTCC_DEMO.id,
  name: 'Sanjay Reddy',
  role: 'MTCC',
  phone: MTCC_DEMO.phone,
  email: 'sanjay.r@kisaniurjaa.example',
  gender: 'Male',
  dob: '1991-01-09',
  cluster: 'MTCC Hyderabad',
  village: 'Shamshabad',
  mandal: 'Shamshabad',
  district: 'Rangareddy',
  state: 'Telangana',
  pincode: '501218',
  joined: '2024-07-01',
  relation: 'father',
  relativeName: 'Narsimha Reddy',
  altPhone: '9000000062',
  education: 'Bachelor’s degree',
};

/** Travelling to a designated location also needs the fuel meter photo and KM readings. */
export type MtccWork = 'At main office' | 'Designated location';
export const MTCC_WORK: MtccWork[] = ['At main office', 'Designated location'];
export const needsKm = (work?: string) => work === 'Designated location';
/** KM readings can have one decimal, as on the vehicle's meter. */
export const validKm = (v: string) => /^\d{1,7}(\.\d)?$/.test(v.trim());

/** Kisani Urjaa approves each day: it is Pending until then. */
export type DayStatus = 'present' | 'absent' | 'pending';
export const DAY_LABEL: Record<DayStatus, string> = { present: 'Present', absent: 'Absent', pending: 'Pending' };
export const DAY_TONE: Record<DayStatus, 'success' | 'danger' | 'info'> = { present: 'success', absent: 'danger', pending: 'info' };
export const dayStatus = (d: AttendanceDay): DayStatus => d.status ?? (d.in ? 'pending' : 'absent');

/** This month so far. Not marked: working days (Monday to Saturday) with no record at all, today included. */
export function monthSummary(days: AttendanceDay[], now = new Date()) {
  const month = isoDay(now).slice(0, 7);
  const mine = days.filter((d) => d.date.startsWith(month));
  const count = (st: DayStatus) => mine.filter((d) => dayStatus(d) === st).length;
  let notMarked = 0;
  for (const d = new Date(now.getFullYear(), now.getMonth(), 1); d <= now; d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 0 && !mine.some((x) => x.date === isoDay(d))) notMarked++;
  }
  return { present: count('present'), absent: count('absent'), pending: count('pending'), notMarked };
}

/** Every date of this month, for the Home calendar. `lead`: empty cells before the 1st (weeks start on Monday). */
export type MonthCell = { date: string; day: number; state: DayStatus | 'unmarked' | 'off' | 'future' };
export function monthCells(days: AttendanceDay[], now = new Date()): { lead: number; cells: MonthCell[] } {
  const today = isoDay(now);
  const cells: MonthCell[] = [];
  for (const d = new Date(now.getFullYear(), now.getMonth(), 1); d.getMonth() === now.getMonth(); d.setDate(d.getDate() + 1)) {
    const date = isoDay(d);
    const rec = days.find((x) => x.date === date);
    cells.push({ date, day: d.getDate(), state: rec ? dayStatus(rec) : d.getDay() === 0 ? 'off' : date > today ? 'future' : 'unmarked' });
  }
  return { lead: (new Date(now.getFullYear(), now.getMonth(), 1).getDay() + 6) % 7, cells };
}

export type DayFilter = { status: DayStatus | 'all'; from?: string; to?: string };
export const NO_DAY_FILTER: DayFilter = { status: 'all' };
export const filterDays = (days: AttendanceDay[], f: DayFilter) => days.filter((d) => (f.status === 'all' || dayStatus(d) === f.status) && (!f.from || d.date >= f.from) && (!f.to || d.date <= f.to));

/** Sample days for the last 60 days, the same on every load. Today comes from the store. */
export function mtccAttendance(now = new Date()): AttendanceDay[] {
  const days: AttendanceDay[] = [];
  let km = 122_100.4;
  for (let n = 60; n >= 1; n--) {
    const d = startOfDay(now);
    d.setDate(d.getDate() - n);
    if (d.getDay() === 0) continue;
    const seed = d.getDate() * 5 + d.getMonth() * 3;
    const date = isoDay(d);
    if (seed % 9 === 4) continue;
    if (seed % 13 === 6) {
      days.push({ date, status: 'absent' });
      continue;
    }
    const at = (h: number, m: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).toISOString();
    const away = seed % 3 === 0;
    const start = Math.round(km * 10) / 10;
    if (away) km += 12 + (seed % 17) + 0.7;
    days.push({
      date,
      in: at(9, seed % 25),
      out: at(17, 5 + ((seed * 7) % 45)),
      // The last two days are still waiting for approval.
      status: n <= 2 ? 'pending' : 'present',
      workType: away ? 'Designated location' : 'At main office',
      place: away ? 'Chevella, Rangareddy' : 'MTCC Hyderabad',
      ...(away ? { km: start, kmOut: Math.round(km * 10) / 10 } : {}),
    });
  }
  return days;
}
