import { daysFromNow } from './dates';

export type NoteCategory = 'task' | 'deadline' | 'review' | 'farmer' | 'booking' | 'attendance' | 'payment' | 'complaint' | 'announcement';

export interface DidiNotification {
  id: string;
  category: NoteCategory;
  title: string;
  body: string;
  at: string;
  /** In-app path opened when the notification is tapped. */
  link?: string;
}

export const NOTE_CATEGORY: Record<NoteCategory, string> = {
  task: 'New task',
  deadline: 'Deadline',
  review: 'Task review',
  farmer: 'Farmers',
  booking: 'Bookings',
  attendance: 'Attendance',
  payment: 'Payments',
  complaint: 'Complaints',
  announcement: 'Announcement',
};

export const NOTIFICATIONS: DidiNotification[] = [
  { id: 'b1', category: 'booking', title: 'Booking #4619 approved', body: 'Manisha Shinde · Main field, 3.5 acres. Operator Arpit Verma is assigned for the visit.', at: daysFromNow(0, 11, 12), link: '/bookings/4619' },
  { id: 'b2', category: 'booking', title: 'Cancellation requested: booking #4603', body: 'Sunanda Patil asked to cancel the visit to Home field. Kisani Urjaa is checking it.', at: daysFromNow(-1, 19, 5), link: '/bookings/4603' },
  { id: 'b3', category: 'booking', title: 'Booking #4612 rejected', body: 'Suresh Gawande · East field. No baler is free in Deulgaon Mahi on this date.', at: daysFromNow(-1, 10, 20), link: '/bookings/4612' },
  { id: 'b4', category: 'booking', title: 'Cancellation approved: booking #4608', body: 'Ram Prasad Yadav · Paddy plot. The visit is cancelled, with no charge.', at: daysFromNow(-4, 9, 30), link: '/bookings/4608' },
  { id: 'n1', category: 'task', title: 'New task: Geo-tag rabi wheat plots', body: '6 plots in the Ratanpur cluster. Due in 5 days.', at: daysFromNow(0, 8, 32), link: '/tasks/T-2612' },
  { id: 'n2', category: 'deadline', title: 'Due in 2 days: Straw clearing follow-up calls', body: '9 of 15 calls done.', at: daysFromNow(0, 7, 0), link: '/tasks/T-2598' },
  { id: 'n3', category: 'review', title: 'Resubmit: Profile photos for Lonar farmers', body: 'Three photos are too dark. Retake them in daylight.', at: daysFromNow(-1, 11, 4), link: '/tasks/T-2584' },
  { id: 'n4', category: 'task', title: 'New task: Register new farmers in Mehkar', body: 'Register 10 farmers. Due in 9 days.', at: daysFromNow(-1, 9, 2), link: '/tasks/T-2611' },
  { id: 'n5', category: 'payment', title: 'Payout recorded: ₹4,200', body: 'Pending until the transfer is confirmed.', at: daysFromNow(-2, 11, 6), link: '/transactions/TX-90412' },
  { id: 'n6', category: 'farmer', title: 'Shobha Vasant Kale joined', body: 'Her profile is 17% complete. Add her address and land.', at: daysFromNow(-3, 16, 20), link: '/farmers/KU-F-10326' },
  { id: 'n7', category: 'attendance', title: 'You didn’t check out yesterday', body: 'Your day was closed at 7:00 PM. Contact support if this is wrong.', at: daysFromNow(-4, 19, 0), link: '/attendance' },
  { id: 'n8', category: 'announcement', title: 'Rabi season training on 4 December', body: 'All Kisani Didis of Buldhana district are invited. Details will follow.', at: daysFromNow(-5, 12, 0) },
  { id: 'n9', category: 'payment', title: 'Payout credited: ₹6,500', body: 'Credited to SBI ···· 4821.', at: daysFromNow(-9, 14, 22), link: '/transactions/TX-90377' },
  { id: 'n10', category: 'review', title: 'Approved: Samriddhi awareness meeting', body: 'Score 9 / 10. “Well organised.”', at: daysFromNow(-17, 10, 2), link: '/tasks/T-2561' },
];

/** The Farm Manager's notifications: the cluster's bookings, his own tasks, farmers, attendance and complaints. No payments. */
export const FM_NOTIFICATIONS: DidiNotification[] = [
  ...NOTIFICATIONS.filter((n) => n.category === 'booking').map((n) => ({ ...n, id: `m-${n.id}` })),
  { id: 'm1', category: 'task', title: 'New task: Visit Kisani Didis in Chikhli', body: '5 visits. Due in 6 days.', at: daysFromNow(-1, 9, 2), link: '/tasks/T-3107' },
  { id: 'm2', category: 'deadline', title: 'Due in 4 days: Verify new farmer profiles', body: '12 of 20 farmers done.', at: daysFromNow(0, 7, 0), link: '/tasks/T-3104' },
  { id: 'm6', category: 'complaint', title: 'Complaint assigned: TKT0086', body: 'Vinod Tayade (O&M) will handle your complaint.', at: daysFromNow(-1, 15, 10), link: '/complaints/TKT0086' },
  { id: 'm3', category: 'review', title: 'Resubmit: Land boundary audit', body: 'Plots 3 and 7 have no photo of the boundary.', at: daysFromNow(-1, 11, 4), link: '/tasks/T-3092' },
  { id: 'm4', category: 'farmer', title: 'Sangita Anil Mhaske joined', body: 'Sakegaon · with Kisani Didi Rekha Pawar. Her profile is 50% complete.', at: daysFromNow(-3, 16, 20), link: '/farmers/KU-F-10421' },
  { id: 'm5', category: 'review', title: 'Approved: Kisani Didi onboarding support', body: 'Score 9 / 10. “Good support to the new team.”', at: daysFromNow(-21, 10, 2), link: '/tasks/T-3071' },
];

/** The Farm Operator's notifications: his assigned bookings and attendance. */
export const OP_NOTIFICATIONS: DidiNotification[] = [
  { id: 'o1', category: 'booking', title: 'New booking #4619 assigned', body: 'Paddy, 3.5 acres in Chikhli. Your work: slashing and raking.', at: daysFromNow(0, 11, 12), link: '/bookings/4619' },
  { id: 'o2', category: 'booking', title: 'Booking #4621 is today', body: 'Soybean, 3 acres in Dhad. 3:00 PM – 6:00 PM.', at: daysFromNow(0, 7, 0), link: '/bookings/4621' },
  { id: 'o3', category: 'booking', title: 'Cancellation requested: booking #4603', body: 'Don’t visit until Kisani Urjaa decides.', at: daysFromNow(-1, 19, 5), link: '/bookings/4603' },
  { id: 'o4', category: 'booking', title: 'Booking #4594 completed', body: '41 bales collected. Good work.', at: daysFromNow(-8, 14, 0), link: '/bookings/4594' },
  { id: 'o5', category: 'attendance', title: 'You didn’t check out yesterday', body: 'Your day was closed at 7:00 PM. Contact support if this is wrong.', at: daysFromNow(-4, 19, 0), link: '/attendance' },
];

/** The O&M person's notifications: his tickets. */
export const OM_NOTIFICATIONS: DidiNotification[] = [
  { id: 'k1', category: 'complaint', title: 'New ticket assigned: TKT0085', body: 'Machinery issue in Lonar, raised by Santosh Jadhav. Resolve it within 24 hours.', at: daysFromNow(0, 7, 5), link: '/tickets/TKT0085' },
  { id: 'k2', category: 'complaint', title: 'New ticket assigned: TKT0086', body: 'App issue in Mehkar, raised by Rahul Deshmukh. Resolve it within 24 hours.', at: daysFromNow(-1, 15, 10), link: '/tickets/TKT0086' },
  { id: 'k3', category: 'complaint', title: 'Ticket TKT0076 is past its due date', body: 'Machinery issue in Mehkar. Mark it as resolved when the work is done.', at: daysFromNow(-6, 9, 0), link: '/tickets/TKT0076' },
  { id: 'k4', category: 'complaint', title: 'Ticket TKT0072 resolved', body: 'Your resolution was sent to the admin.', at: daysFromNow(-10, 9, 10), link: '/tickets/TKT0072' },
];

/** MTCC notifications: attendance only. */
export const MTCC_NOTIFICATIONS: DidiNotification[] = [
  { id: 't1', category: 'attendance', title: 'Mark your attendance', body: 'Check in with your work type, location and a selfie when you reach your site.', at: daysFromNow(0, 8, 30), link: '/attendance' },
  { id: 't2', category: 'attendance', title: 'Your attendance was approved', body: 'Last week’s days are marked Present.', at: daysFromNow(-3, 18, 0), link: '/attendance/history' },
];

export const INITIALLY_UNREAD = ['b1', 'b2', 'b3', 'n1', 'n2', 'n3', 'n4', 'n5', 'm-b1', 'm-b2', 'm1', 'm2', 'm3', 'm6', 'o1', 'o2', 'o3', 'k1', 'k2', 't1'];
