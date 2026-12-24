import { daysFromNow, isoDay } from './dates';

/** Upcoming, Completed, Lapsed (date passed without being closed) or Cancelled by the Kisani Didi. */
export type EventStatus = 'upcoming' | 'completed' | 'lapsed' | 'cancelled';

/** An event held by a Kisani Didi. */
export interface DidiEvent {
  id: string;
  /** The event task it was created for. */
  taskId?: string;
  title: string;
  status: EventStatus;
  /** Address or place; empty when no location was added. */
  location: string;
  pin?: { lat: number; lng: number };
  /** yyyy-mm-dd, and HH:mm for the start and end. */
  date: string;
  start: string;
  end: string;
  villages: string[];
  /** Farmer IDs: who was invited, and their replies. */
  participants?: string[];
  interested?: string[];
  notInterested?: string[];
}

export const EVENT_LABEL: Record<EventStatus, string> = { upcoming: 'Upcoming', completed: 'Completed', lapsed: 'Lapsed', cancelled: 'Cancelled' };
export const EVENT_TONE: Record<EventStatus, 'info' | 'success' | 'warning' | 'neutral'> = { upcoming: 'info', completed: 'success', lapsed: 'warning', cancelled: 'neutral' };

export type EventFilter = { status: EventStatus | 'all'; from?: string; to?: string };
export const NO_EVENT_FILTER: EventFilter = { status: 'all' };
export const filterEvents = (list: DidiEvent[], f: EventFilter) => list.filter((e) => (f.status === 'all' || e.status === f.status) && (!f.from || e.date >= f.from) && (!f.to || e.date <= f.to)).sort((a, b) => b.date.localeCompare(a.date));

const day = (n: number) => isoDay(new Date(daysFromNow(n, 10)));

/** The demo Kisani Didi's events. The Farm Manager sees the same ones in her details. */
export const SAMPLE_EVENTS: DidiEvent[] = [
  { id: 'ev1', taskId: 'T-2605', title: 'Farmer awareness camp', status: 'upcoming', location: 'Gram Panchayat hall, Ratanpur, Buldhana 443001', pin: { lat: 20.5307, lng: 76.1819 }, date: day(3), start: '10:30', end: '13:00', villages: ['Ratanpur', 'Dhad'], participants: ['KU-F-10231', 'KU-F-10244', 'KU-F-10305', 'KU-F-10334'], interested: ['KU-F-10231', 'KU-F-10244'], notInterested: ['KU-F-10334'] },
  { id: 'ev3', taskId: 'T-2605', title: 'Residue management demo', status: 'lapsed', location: 'Field 4, Dhad, Buldhana 443106', date: day(-6), start: '16:59', end: '17:57', villages: ['Dhad'], participants: ['KU-F-10334'], interested: [], notInterested: [] },
  { id: 'ev2', taskId: 'T-2561', title: 'Kisan Samriddhi session', status: 'completed', location: 'Krishi Vigyan Kendra, Buldhana 443001', date: day(-19), start: '15:30', end: '18:10', villages: ['Ratanpur', 'Dhad'], participants: ['KU-F-10231', 'KU-F-10244', 'KU-F-10305', 'KU-F-10334'], interested: ['KU-F-10231', 'KU-F-10244', 'KU-F-10305'], notInterested: [] },
];

/** An event needs this much notice. */
export const EVENT_NOTICE_MIN = 59;

/** What is wrong with the event's time, if anything. */
export function eventTimeError(date: string, start: string, end: string, now = new Date()): string | null {
  if (date && start && new Date(`${date}T${start}:00`).getTime() - now.getTime() < EVENT_NOTICE_MIN * 60_000) return `Start time must be at least ${EVENT_NOTICE_MIN} mins from now.`;
  if (start && end && end <= start) return 'End time must be later than start time.';
  return null;
}
