import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, MapPin, Play, Truck } from 'lucide-react';
import type { Booking, ContentItem, FarmEvent, FomOrder, Land } from '@/types';
import { eventStatus } from '@/data/events';
import { formatCurrency, formatDate, formatDayDistance, formatRelative, formatTime, formatTimeRange, monthShort, weekdayShort } from '@/lib/format';
import { formatQuantity, orderTotals } from '@/lib/pricing';
import { Photo, type Ratio } from '../photo/Photo';
import { slotFor } from '../photo/catalog';
import { StatusTag } from '../ui/Blocks';
import { UNIT_LABEL } from '@/lib/landUnits';
import { to } from '../paths';
import { bookingMeta, category, contentMeta, contentPath, eventCardMeta, orderMeta, photoOf, geoMeta } from './meta';
import s from './Cards.module.css';
import { TAP } from '../motion/tokens';

function Tap({ to: path, children, className, label }: { to: string; children: ReactNode; className?: string; label?: string }) {
  return (
    <motion.div whileTap={TAP} className={s.tapWrap}>
      <Link to={to(path)} className={`${s.tap} ${className ?? ''}`} aria-label={label}>
        {children}
      </Link>
    </motion.div>
  );
}

/*
 * Learn image template: every photo keeps its own shape, so nothing is ever
 * cropped. Text sits below the photo, never over it. A photo taller than the
 * card allows is shown whole on a plain sand mat.
 */

/* ---------- Cover story: the lead photo at its own shape, headline beneath ---------- */

export function CoverStory({ item, kicker = 'Cover story', bleed = true }: { item: ContentItem; kicker?: string; ratio?: Ratio; bleed?: boolean }) {
  return (
    <Tap to={contentPath(item)} className={`${s.cover} ${bleed ? s.bleed : ''}`}>
      <div className={s.coverMedia}>
        <Photo id={photoOf(item)} src={item.scene.src} ratio="natural" minRatio={0.8} reveal label decorative>
          {item.kind === 'video' && (
            <span className={s.playBig} aria-hidden>
              <Play fill="currentColor" />
            </span>
          )}
        </Photo>
      </div>
      <div className={s.coverText}>
        <p className={s.coverKicker}>
          <span>{kicker}</span> {category(item)}
        </p>
        <h3 className={s.coverTitle}>{item.title}</h3>
        <p className={s.coverMeta}>
          {formatRelative(item.publishedAt)} · {contentMeta(item)}
        </p>
      </div>
    </Tap>
  );
}

/* ---------- Story card: photo at its own shape, text beneath; laid out in a two-column masonry ---------- */

export function StoryRow({ item, index }: { item: ContentItem; flip?: boolean; index?: number }) {
  return (
    <Tap to={contentPath(item)} className={s.row}>
      <div className={s.rowMedia}>
        <Photo id={photoOf(item)} src={item.scene.src} ratio="natural" minRatio={0.75} decorative />
        {item.kind === 'video' && (
          <span className={s.playSmall} aria-hidden>
            <Play fill="currentColor" />
          </span>
        )}
      </div>
      <div className={s.rowText}>
        <p className={s.kicker}>
          {index !== undefined && <span className={s.num}>{String(index).padStart(2, '0')}</span>}
          {category(item)}
        </p>
        <h3 className={s.rowTitle}>{item.title}</h3>
        <p className={s.meta}>
          {formatRelative(item.publishedAt)} · {contentMeta(item)}
        </p>
      </div>
    </Tap>
  );
}

/* ---------- Story line: compact list row (search, bookmarks), thumbnail at its own shape ---------- */

export function StoryLine({ item }: { item: ContentItem }) {
  return (
    <Tap to={contentPath(item)} className={s.line}>
      <div className={s.lineMedia}>
        <Photo id={photoOf(item)} src={item.scene.src} ratio="natural" minRatio={0.75} decorative />
        {item.kind === 'video' && (
          <span className={s.playSmall} aria-hidden>
            <Play fill="currentColor" />
          </span>
        )}
      </div>
      <div className={s.rowText}>
        <p className={s.kicker}>{category(item)}</p>
        <h3 className={s.rowTitle}>{item.title}</h3>
        <p className={s.meta}>
          {formatRelative(item.publishedAt)} · {contentMeta(item)}
        </p>
      </div>
    </Tap>
  );
}

/* ---------- Index story: typographic, no image ---------- */

export function IndexStory({ item, index }: { item: ContentItem; index: number }) {
  return (
    <Tap to={contentPath(item)} className={s.index}>
      <span className={s.indexNum}>{String(index).padStart(2, '0')}</span>
      <span className={s.indexBody}>
        <span className={s.kicker}>{category(item)}</span>
        <span className={s.indexTitle}>{item.title}</span>
        <span className={s.meta}>{formatRelative(item.publishedAt)}</span>
      </span>
      <ArrowUpRight className={s.indexArrow} aria-hidden />
    </Tap>
  );
}

/* ---------- Video tile: poster at its own shape, play and length on it, title beneath ---------- */

export function VideoTile({ item, width, night }: { item: ContentItem; ratio?: Ratio; width?: number; night?: boolean }) {
  return (
    <div style={width ? { width } : undefined}>
      <Tap to={contentPath(item)} className={`${s.video} ${night ? s.videoNight : ''}`} label={`${item.title}, ${contentMeta(item)}`}>
        <Photo id={photoOf(item)} src={item.scene.src} ratio="natural" minRatio={0.8} decorative>
          <span className={s.videoPlay} aria-hidden>
            <Play fill="currentColor" />
          </span>
          <span className={s.videoDur}>{contentMeta(item).replace(' watch', '')}</span>
        </Photo>
        <span className={s.videoText} aria-hidden>
          <span className={s.kicker}>{category(item)}</span>
          <span className={s.videoTitle}>{item.title}</span>
        </span>
      </Tap>
    </div>
  );
}

/* ---------- Guide card: photo at its own shape, title beneath ---------- */

export function GuideCard({ item, width = 220 }: { item: ContentItem; width?: number | string }) {
  return (
    <div style={{ width }}>
      <Tap to={contentPath(item)} className={s.guide}>
        <Photo id={photoOf(item)} src={item.scene.src} ratio="natural" minRatio={0.75} decorative />
        <span className={s.kicker}>{category(item)}</span>
        <span className={s.guideTitle}>{item.title}</span>
        <span className={s.meta}>{contentMeta(item)}</span>
      </Tap>
    </div>
  );
}

/* ---------- Event poster: big date numerals over the photo ---------- */

export function EventPoster({ event, ratio = '4/5' }: { event: FarmEvent; ratio?: Ratio }) {
  const st = eventStatus(event);
  const meta = eventCardMeta(event, st);
  const d = new Date(event.start);
  return (
    <Tap to={`/events/${event.id}`} className={s.poster}>
      <Photo id={photoOf(event)} src={event.scene.src} ratio={ratio} shade="full" reveal>
        <div className={s.posterTop}>
          <span className={s.posterDate}>
            <span className={s.posterDay}>{String(d.getDate()).padStart(2, '0')}</span>
            <span className={s.posterMonth}>
              {monthShort(d)}
              <br />
              {weekdayShort(d)}
            </span>
          </span>
          <StatusTag tone={meta.tone} night>
            {meta.label}
          </StatusTag>
        </div>
        <div className={s.posterBottom}>
          <p className={s.coverKicker}>
            <span>{event.topic}</span>
          </p>
          <h3 className={s.posterTitle}>{event.title}</h3>
          <p className={s.posterMeta}>
            <MapPin aria-hidden /> {event.location.village} · {formatTime(event.start)}
            {st === 'upcoming' && <> · {formatDayDistance(event.start)}</>}
          </p>
        </div>
      </Photo>
    </Tap>
  );
}

/* ---------- Event line: used on the events timeline ---------- */

export function EventLine({ event }: { event: FarmEvent }) {
  const st = eventStatus(event);
  const meta = eventCardMeta(event, st);
  const d = new Date(event.start);
  return (
    <Tap to={`/events/${event.id}`} className={s.eventLine}>
      <span className={s.eventDate}>
        <span className={s.eventDay}>{d.getDate()}</span>
        <span className={s.eventWd}>{weekdayShort(d)}</span>
      </span>
      <span className={s.eventBody}>
        <span className={s.kicker}>{event.topic}</span>
        <span className={s.eventTitle}>{event.title}</span>
        <span className={s.meta}>
          {formatTime(event.start)} · {event.location.village}
        </span>
        {meta.label !== 'Upcoming' && (
          <span style={{ marginTop: 6 }}>
            <StatusTag tone={meta.tone}>{meta.label}</StatusTag>
          </span>
        )}
      </span>
      <span className={s.eventThumb}>
        <Photo id={photoOf(event)} src={event.scene.src} ratio="3/4" decorative muted={st === 'completed' || event.state === 'cancelled'} />
      </span>
    </Tap>
  );
}

/* ---------- Order ticket ---------- */

export function dispatchLabel(iso: string) {
  const days = Math.round((new Date(iso).getTime() - Date.now()) / 86_400_000);
  if (days < 0) return 'Dispatched';
  if (days === 0) return 'Dispatching today';
  return `Dispatch ${formatDayDistance(iso).toLowerCase()}`;
}

export function OrderTicket({ order }: { order: FomOrder }) {
  const meta = orderMeta(order.status);
  const t = orderTotals(order.quantity, order.unit, order.pricePerKg, order.shipping);
  const step = order.status === 'pending' ? 1 : order.status === 'approved' ? (order.dispatchDate && new Date(order.dispatchDate) < new Date() ? 3 : 2) : 1;
  return (
    <Tap to={`/orders/fom/${order.id}`} className={`${s.ticket} ${s[`ticket_${meta.tone}`]}`} label={`Order ${order.id}, ${formatQuantity(order.quantity, order.unit)}, ${meta.label}, ${formatCurrency(t.total)}`}>
      <span className={s.ticketRail} aria-hidden />
      <span className={s.ticketMain}>
        <span className={s.ticketTop}>
          <StatusTag tone={meta.tone} icon={meta.icon}>
            {meta.label}
          </StatusTag>
          <span className={s.ticketId}>#{order.id}</span>
        </span>
        <span className={s.ticketQty}>
          {formatQuantity(order.quantity, order.unit)}
          <small> FOM</small>
        </span>
        <span className={s.ticketFoot}>
          <span>{formatDate(order.createdAt)}</span>
          <strong>{formatCurrency(t.total)}</strong>
        </span>
        {order.status !== 'rejected' && (
          <span className={s.ticketSteps} aria-hidden>
            {[1, 2, 3].map((i) => (
              <span key={i} className={i <= step ? s.stepOn : ''} />
            ))}
          </span>
        )}
        {order.status === 'approved' && order.dispatchDate && (
          <span className={s.ticketNote}>
            <Truck aria-hidden /> {dispatchLabel(order.dispatchDate)} · {formatDate(order.dispatchDate, 'short')}
          </span>
        )}
      </span>
      <span className={s.ticketPhoto}>
        <Photo id="fom-product" ratio="3/4" decorative muted={order.status === 'rejected'} />
      </span>
    </Tap>
  );
}

const BOOKING_PHOTO: Record<string, string> = { Wheat: 'wheat-field', Rice: 'harvest-baler', Paddy: 'harvest-baler', Cotton: 'cotton-picking' };
export function bookingPhoto(b: Booking) {
  return BOOKING_PHOTO[b.crop.split(' ')[0]] ?? 'harvest-bales';
}

/** "Cotton · AKH-081". */
export function bookingCrop(b: Booking) {
  return b.variety ? `${b.crop} · ${b.variety}` : b.crop;
}
/** "7:00 AM – 10:00 AM", or the start time when there is no end. */
export function bookingSlot(b: Booking) {
  return b.slotEnd ? formatTimeRange(b.slot, b.slotEnd) : formatTime(b.slot);
}
/** The booked land's own photo when it has one, else one for the crop. */
export function bookingLandPhoto(b: Booking) {
  const own = slotFor(undefined, b.landId);
  return own !== 'dawn-field' ? own : bookingPhoto(b);
}

/**
 * Booking card, as in the Kisani Urjaa app: the land, then crop, booked land
 * size, slot date and time, booking ID, and the status at the foot. No names.
 */
export function BookingTicket({ booking: b }: { booking: Booking }) {
  const meta = bookingMeta(b.status);
  const muted = b.status === 'rejected' || b.status === 'cancelled' || b.status === 'expired';
  return (
    <Tap to={`/bookings/${b.id}`} className={s.bk} label={`Booking ${b.id}, ${b.landName}, ${b.crop}, ${b.acres} acres, ${meta.label}`}>
      <span className={s.bkHead}>
        <span className={s.bkThumb}>
          <Photo id={bookingLandPhoto(b)} ratio="1/1" decorative muted={muted} />
        </span>
        <span className={s.bkLand}>{b.landName}</span>
        <ArrowUpRight className={s.bkArrow} aria-hidden />
      </span>
      <span className={s.bkGrid}>
        <span className={s.bkCell}>
          <small>Crop</small>
          <strong>{bookingCrop(b)}</strong>
        </span>
        <span className={s.bkCell}>
          <small>Booked land size</small>
          <strong>{b.acres} {b.acres === 1 ? 'acre' : 'acres'}</strong>
        </span>
        <span className={s.bkCell}>
          <small>Slot date</small>
          <strong>{formatDate(b.date)}</strong>
        </span>
        <span className={s.bkCell}>
          <small>Slot time</small>
          <strong>{bookingSlot(b)}</strong>
        </span>
        <span className={s.bkCell}>
          <small>Booking ID</small>
          <strong>#{b.id}</strong>
        </span>
      </span>
      <span className={s.bkFoot}>
        <span>Status</span>
        <StatusTag tone={meta.tone} icon={meta.icon}>
          {meta.label}
        </StatusTag>
      </span>
    </Tap>
  );
}

/* ---------- Field tile ---------- */

export function FieldTile({ land, width = 240, ratio = '4/5' }: { land: Land; width?: number | string; ratio?: Ratio }) {
  const crops = land.crops.map((c) => c.name.replace(/\s*\(.*\)/, '')).join(', ') || 'No crops yet';
  return (
    <div style={{ width }}>
      <Tap to={`/lands/${land.id}`} className={s.field} label={`${land.name}, ${land.areaAcres} acres, ${geoMeta(land.geo).label}, ${crops}${land.active ? '' : ', inactive'}`}>
        <Photo id={photoOf(land)} src={land.scene.src} ratio={ratio} shade="bottom" decorative muted={!land.active}>
          <span className={s.fieldShade} aria-hidden />
          <span className={s.fieldAcres}>
            {land.areaUnit && land.areaUnit !== 'acre' && land.areaValue != null ? land.areaValue : land.areaAcres}
            <small>{land.areaUnit && land.areaUnit !== 'acre' && land.areaValue != null ? UNIT_LABEL[land.areaUnit].many : 'acres'}</small>
          </span>
          <span className={s.fieldGeo}>
            <StatusTag tone={geoMeta(land.geo).tone} night>
              {geoMeta(land.geo).label}
            </StatusTag>
          </span>
          <span className={s.fieldText}>
            <span className={s.fieldName}>{land.name}</span>
            <span className={s.fieldCrops}>{land.active ? crops : 'Inactive'}</span>
          </span>
        </Photo>
      </Tap>
    </div>
  );
}
