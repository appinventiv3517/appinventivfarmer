import { CheckCircle2, CircleDashed, Clock3, Radio, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import type { BookingStatus, ContentItem, EventStatus, FarmEvent, GeoStatus, Land, OrderStatus } from '@/types';
import { CATEGORY_LABEL, readMinutes } from '@/data/content';
import { formatDuration } from '@/lib/format';
import { slotFor } from '../photo/catalog';
import type { Tone } from '../ui/Blocks';

export const KIND_PATH = { news: 'news', article: 'articles', video: 'videos' } as const;

export function contentPath(item: ContentItem) {
  return `/${KIND_PATH[item.kind]}/${item.id}`;
}

export function photoOf(item: ContentItem | FarmEvent | Land): string {
  return slotFor(item.scene, item.id);
}

export function contentMeta(item: ContentItem): string {
  return item.kind === 'video' ? `${formatDuration(item.video?.durationSec ?? 0)} watch` : `${readMinutes(item)} min read`;
}

export function category(item: ContentItem) {
  return CATEGORY_LABEL[item.category];
}

export interface StatusMeta {
  tone: Tone;
  label: string;
  icon: ReactNode;
  explain: string;
}

export function orderMeta(status: OrderStatus): StatusMeta {
  if (status === 'approved') return { tone: 'success', label: 'Approved', icon: <CheckCircle2 aria-hidden />, explain: 'Approved. It will be dispatched on the date shown.' };
  if (status === 'rejected') return { tone: 'danger', label: 'Rejected', icon: <XCircle aria-hidden />, explain: 'This order was not approved. The reason is below.' };
  return { tone: 'warning', label: 'Pending approval', icon: <Clock3 aria-hidden />, explain: 'The Kisani Urjaa team is checking stock and delivery for your village.' };
}

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  pending: 'Requested',
  approved: 'Approved',
  in_progress: 'In progress',
  completed: 'Completed',
  rejected: 'Rejected',
  cancellation_requested: 'Cancellation requested',
  cancelled: 'Cancelled',
  expired: 'Expired',
};

export function bookingMeta(status: BookingStatus): StatusMeta {
  const label = BOOKING_STATUS_LABEL[status];
  switch (status) {
    case 'approved':
      return { tone: 'success', label, icon: <CheckCircle2 aria-hidden />, explain: 'Approved, and an operator is assigned.' };
    case 'in_progress':
      return { tone: 'info', label, icon: <CircleDashed aria-hidden />, explain: 'The operator is working on your field.' };
    case 'completed':
      return { tone: 'success', label, icon: <CheckCircle2 aria-hidden />, explain: 'All the work on this booking is done.' };
    case 'rejected':
      return { tone: 'danger', label, icon: <XCircle aria-hidden />, explain: 'This booking could not be accepted. The reason is below.' };
    case 'cancellation_requested':
      return { tone: 'warning', label, icon: <Clock3 aria-hidden />, explain: 'You asked to cancel. Kisani Urjaa will confirm.' };
    case 'cancelled':
      return { tone: 'neutral', label, icon: <XCircle aria-hidden />, explain: 'This booking was cancelled.' };
    case 'expired':
      return { tone: 'danger', label, icon: <Clock3 aria-hidden />, explain: 'The slot passed before the booking was approved.' };
    default:
      return { tone: 'warning', label, icon: <Clock3 aria-hidden />, explain: 'Your request is with the team. You’ll be notified when it’s approved.' };
  }
}

export function eventMeta(status: EventStatus): StatusMeta {
  if (status === 'live') return { tone: 'live', label: 'Live now', icon: <Radio aria-hidden />, explain: 'Happening right now.' };
  if (status === 'completed') return { tone: 'neutral', label: 'Ended', icon: <CheckCircle2 aria-hidden />, explain: 'This event has ended.' };
  return { tone: 'info', label: 'Upcoming', icon: <CircleDashed aria-hidden />, explain: 'Coming up.' };
}

/** The status a farmer sees on an event card: plan changes first, then timing. */
export function eventCardMeta(ev: FarmEvent, status: EventStatus): StatusMeta {
  if (ev.state === 'cancelled') return { tone: 'danger', label: 'Cancelled', icon: <XCircle aria-hidden />, explain: ev.cancelReason ?? 'This event has been cancelled.' };
  if (ev.state === 'postponed' && status === 'upcoming') return { tone: 'warning', label: 'Postponed', icon: <Clock3 aria-hidden />, explain: 'This event has moved to a new date.' };
  if (status === 'upcoming' && ev.registration === 'full') return { tone: 'warning', label: 'Seats full', icon: <CircleDashed aria-hidden />, explain: 'All seats are taken.' };
  if (status === 'upcoming' && ev.registration === 'closed') return { tone: 'neutral', label: 'Registration closed', icon: <CircleDashed aria-hidden />, explain: 'Registration has closed.' };
  if (status === 'completed' && ev.attended) return { tone: 'success', label: 'Attended', icon: <CheckCircle2 aria-hidden />, explain: 'You attended this event.' };
  return eventMeta(status);
}

/** Field location status, as shown on field cards and the field page. */
export const GEO_LABEL: Record<GeoStatus, string> = { geofenced: 'Geofenced', geotagged: 'Geotagged', none: 'Not geofenced' };
export function geoMeta(status: GeoStatus = 'none'): StatusMeta {
  if (status === 'geofenced') return { tone: 'success', label: GEO_LABEL.geofenced, icon: <CheckCircle2 aria-hidden />, explain: 'The field boundary was walked and mapped by your Kisani Didi.' };
  if (status === 'geotagged') return { tone: 'info', label: GEO_LABEL.geotagged, icon: <CircleDashed aria-hidden />, explain: 'The field’s location is pinned. Your Kisani Didi will map its boundary on her next visit.' };
  return { tone: 'warning', label: GEO_LABEL.none, icon: <Clock3 aria-hidden />, explain: 'No location or boundary yet. Your Kisani Didi will geofence it on her next visit.' };
}
