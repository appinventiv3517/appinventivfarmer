import { isoDay, startOfDay } from './dates';
import { workPlace, type WorkType } from './fm';
import type { Account } from './accounts';
import type { DayStatus, MtccWork } from './mtcc';

export interface AttendanceDay {
  date: string;
  /** Whose day it is, so each role on this phone has its own attendance. */
  account?: Account;
  /** ISO times; absent days have none. */
  in?: string;
  out?: string;
  place?: string;
  /** Farm Manager and Farm Operator: the work type for the day, and the mandal when on deputation. */
  workType?: WorkType | MtccWork;
  mandal?: string;
  /** Farm Manager and MTCC: the KM reading at check-in. */
  km?: number;
  /** MTCC: the KM reading at check-out. */
  kmOut?: number;
  /** MTCC: whether Kisani Urjaa has approved the day. */
  status?: DayStatus;
  /** Selfie and location captured with the check-in and check-out (small JPEG data URLs). */
  inProof?: CheckProof;
  outProof?: CheckProof;
}

export interface CheckProof {
  selfie: string;
  lat: number;
  lng: number;
  /** Farm Manager check-in: photo of the vehicle's fuel meter and its KM reading. */
  fuelPhoto?: string;
  km?: number;
  /** True when the demo's sample location stood in for the phone's (prototype only). */
  sampleLocation?: boolean;
}

const PLACES = ['Ratanpur', 'Dhad', 'Chikhli', 'Mehkar', 'Sakharkherda', 'Lonar'];

/**
 * Sample attendance for the last 60 days (Sundays off, a few absences),
 * generated from the date so it is the same on every load. Today is not
 * included: it comes from the store when the Didi checks in.
 */
export function sampleAttendance(now = new Date()): AttendanceDay[] {
  const today = startOfDay(now);
  const days: AttendanceDay[] = [];
  for (let n = 60; n >= 1; n--) {
    const d = new Date(today);
    d.setDate(d.getDate() - n);
    if (d.getDay() === 0) continue;
    const seed = d.getDate() * 7 + d.getMonth() * 13;
    const date = isoDay(d);
    if (seed % 17 === 3) {
      days.push({ date });
      continue;
    }
    const inAt = new Date(d);
    inAt.setHours(9, (seed * 7) % 40, 0, 0);
    const outAt = new Date(d);
    outAt.setHours(17, 10 + ((seed * 11) % 45), 0, 0);
    days.push({ date, in: inAt.toISOString(), out: outAt.toISOString(), place: PLACES[seed % PLACES.length] });
  }
  return days;
}

/** The same sample days for the Farm Manager, with a work type and KM reading. */
export function fmAttendance(now = new Date()): AttendanceDay[] {
  return sampleAttendance(now).map((d, i) => {
    if (!d.in) return d;
    const workType: WorkType = i % 2 ? 'On designated' : 'On deputation';
    const mandal = workType === 'On deputation' ? (i % 4 ? 'Mehkar' : 'Chikhli') : undefined;
    return { ...d, workType, mandal, place: workPlace(workType, mandal), km: 48_120 + i * 37 };
  });
}

/** The same sample days for the Farm Operator: a work type, no KM reading. */
export const operatorAttendance = (now = new Date()): AttendanceDay[] => fmAttendance(now).map(({ km: _km, ...d }) => d);

export function workedMinutes(d: AttendanceDay, now = new Date()): number {
  if (!d.in) return 0;
  const end = d.out ? new Date(d.out) : now;
  return Math.max(0, Math.round((end.getTime() - new Date(d.in).getTime()) / 60000));
}

export function hoursLabel(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
}
