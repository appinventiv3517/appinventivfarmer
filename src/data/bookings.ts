import type { Booking, BookingOperation } from '@/types';
import { relativeISO } from '@/lib/dates';

export const FARM_MANAGER = { name: 'Vijay Sharma', role: 'Farm manager' as const };
const YOU = { name: 'Ram Prasad Yadav', role: 'You' as const };
const ADMIN = { name: 'Kisani Urjaa', role: 'Admin' as const };

const addr = (line: string) => ({ line, village: 'Ratanpur', taluka: 'Buldhana', district: 'Buldhana', state: 'Maharashtra', pincode: '443001' });
const PADDY = addr('Survey no. 214, beside the Ratanpur canal');
const WHEAT = addr('Gat no. 88, Dhad road');
const COTTON = addr('Plot 12, behind the village well');

const OP = {
  arpit: { name: 'Arpit Verma', phone: '9000000003' },
  ankur: { name: 'Ankur Singh', phone: '9000000004' },
  ramesh: { name: 'Ramesh Pawar', phone: '9000000005' },
  suresh: { name: 'Suresh Gaikwad', phone: '9000000006' },
};
const ops = (...s: BookingOperation['status'][]): BookingOperation[] => (['Slashing', 'Raking', 'Baling', 'Trolley'] as const).map((task, i) => ({ task, status: s[i] ?? 'pending' }));

/** Sample bookings for the demo farmer, one for each status. Dates are relative to today. */
export function buildBookings(now = new Date()): Booking[] {
  const at = (days: number, h = 10, m = 0) => relativeISO(days, h, m, now);
  const day = (days: number) => at(days).slice(0, 10);
  return [
    { id: '4581', createdAt: new Date(now.getTime() - 65 * 60_000).toISOString(), landId: 'l-wheat', landName: 'Wheat Field', crop: 'Wheat', variety: 'Lokwan', acres: 30, date: day(5), slot: '12:00', slotEnd: '15:00', status: 'pending', requestedBy: YOU, sowingDate: day(-140), harvestDate: day(-2), address: WHEAT, notes: 'Straw is spread across the whole field.', origin: 'server' },
    { id: '4589', createdAt: at(-1, 17, 10), landId: 'l-wheat', landName: 'Wheat Field', crop: 'Wheat', variety: 'Lokwan', acres: 30, date: day(6), slot: '09:00', slotEnd: '12:00', status: 'pending', requestedBy: FARM_MANAGER, sowingDate: day(-140), harvestDate: day(-2), address: WHEAT, origin: 'server' },
    { id: '8458', createdAt: at(-4, 9, 30), landId: 'l-paddy', landName: 'Paddy Field', crop: 'Rice', variety: 'IR-64', acres: 12, date: day(3), slot: '07:00', slotEnd: '10:00', status: 'approved', decidedAt: at(-2, 11, 15), operator: OP.arpit, operations: [
      { task: 'Slashing', status: 'pending', operator: OP.arpit, visitDate: day(3), slot: '07:00', slotEnd: '10:00' },
      { task: 'Raking', status: 'pending', operator: OP.arpit, visitDate: day(3), slot: '07:00', slotEnd: '10:00' },
      { task: 'Baling', status: 'pending', operator: OP.ramesh, visitDate: day(4), slot: '09:00', slotEnd: '12:00' },
      { task: 'Trolley', status: 'pending', operator: OP.ramesh, visitDate: day(4), slot: '09:00', slotEnd: '12:00' },
    ], visitDate: day(3), requestedBy: YOU, sowingDate: day(-112), harvestDate: day(-1), address: PADDY, origin: 'server' },
    { id: '8431', createdAt: at(-5, 12, 0), landId: 'l-paddy', landName: 'Paddy Field', crop: 'Rice', variety: 'IR-64', acres: 4, date: day(0), slot: '09:00', slotEnd: '13:00', status: 'in_progress', decidedAt: at(-3, 10, 0), operator: OP.ankur, operations: [
      { task: 'Slashing', status: 'done', operator: OP.ankur, visitDate: day(0), slot: '09:00', slotEnd: '13:00' },
      { task: 'Raking', status: 'done', operator: OP.ankur, visitDate: day(0), slot: '09:00', slotEnd: '13:00' },
      { task: 'Baling', status: 'in_progress', operator: OP.ramesh, visitDate: day(0), slot: '13:00', slotEnd: '16:00' },
      { task: 'Trolley', status: 'pending', operator: OP.suresh, visitDate: day(1), slot: '09:00', slotEnd: '12:00' },
    ], visitDate: day(0), requestedBy: ADMIN, sowingDate: day(-112), harvestDate: day(-1), address: PADDY, origin: 'server' },
    { id: '8402', createdAt: at(-20, 10, 0), landId: 'l-cotton', landName: 'Cotton Field', crop: 'Cotton', variety: 'AKH-081', acres: 8, date: day(-12), slot: '07:00', slotEnd: '12:00', status: 'completed', decidedAt: at(-18, 10, 0), operator: { name: 'Ankur Singh', phone: '9000000004' }, operations: ops('done', 'done', 'done', 'done'), visitDate: day(-12), requestedBy: YOU, sowingDate: day(-150), harvestDate: day(-14), address: COTTON, origin: 'server' },
    { id: '4410', createdAt: at(-3, 16, 0), landId: 'l-cotton', landName: 'Cotton Field', crop: 'Cotton', variety: 'AKH-081', acres: 3, date: day(8), slot: '12:00', slotEnd: '16:00', status: 'cancellation_requested', decidedAt: at(-2, 9, 0), operator: { name: 'Arpit Verma', phone: '9000000003' }, operations: ops(), visitDate: day(8), requestedBy: YOU, sowingDate: day(-150), harvestDate: day(-14), address: COTTON, cancellationReason: 'The straw was already cleared by hand.', origin: 'server' },
    { id: '4396', createdAt: at(-30, 11, 0), landId: 'l-wheat', landName: 'Wheat Field', crop: 'Wheat', variety: 'Lokwan', acres: 10, date: day(-9), slot: '07:00', slotEnd: '10:00', status: 'expired', requestedBy: YOU, sowingDate: day(-140), harvestDate: day(-20), address: WHEAT, origin: 'server' },
    { id: '5848', createdAt: at(-6, 14, 0), landId: 'l-cotton', landName: 'Cotton Field', crop: 'Cotton', variety: 'AKH-081', acres: 8, date: day(-2), slot: '15:00', slotEnd: '18:00', status: 'rejected', decidedAt: at(-3, 10, 0), rejectionReason: 'No operator is free in your area on this date. Please pick another date.', requestedBy: YOU, sowingDate: day(-150), harvestDate: day(-14), address: COTTON, origin: 'server' },
    { id: '4377', createdAt: at(-40, 9, 0), landId: 'l-paddy', landName: 'Paddy Field', crop: 'Rice', variety: 'IR-64', acres: 6, date: day(-30), slot: '09:00', slotEnd: '12:00', status: 'cancelled', decidedAt: at(-32, 10, 0), requestedBy: YOU, sowingDate: day(-112), harvestDate: day(-35), address: PADDY, cancellationReason: 'Harvest was delayed by rain.', origin: 'server' },
  ];
}

/** Slot start times (Directions 01 and 02). */
export const BOOKING_SLOTS = ['07:00', '09:00', '12:00', '15:00'];

/** Ver 3 time slots: start and end, HH:mm. */
export const BOOKING_SLOT_RANGES: { start: string; end: string }[] = [
  { start: '07:00', end: '10:00' },
  { start: '09:00', end: '12:00' },
  { start: '12:00', end: '15:00' },
  { start: '15:00', end: '18:00' },
];
