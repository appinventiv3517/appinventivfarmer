import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Ban, CalendarCheck, CalendarClock, CalendarDays, ChevronRight, Clock, Info, MapPin, MessageSquareText, Navigation, Phone, Ruler, Sprout, Tractor, UserRound, Wheat, XCircle } from 'lucide-react';
import { formatDate, formatPhone, initials } from '@/lib/format';
import { SPRING_SOFT } from '@/d3/motion/tokens';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, ErrorState, Note, Skel, StatusTag } from '../../ui/Blocks';
import { Section, useLoad } from '../../ui/Kit';
import { BOOKING_EXPLAIN, BOOKING_LABEL, BOOKING_TONE, SERVICE_LABEL, acres, bookingById, slotRange } from '../../data/bookings';
import { VERIFY_LABEL, VERIFY_TONE, farmerById } from '../../data/farmers';
import { useAccount, useFarmerVerification, useJobs } from '../../store';
import { OP_DEMO, PROCESS_TONE, processStatus } from '../../data/operator';
import { didiOf } from '../../data/fm';
import { to } from '../../paths';
import s from './Bookings.module.css';

function Fact({ icon, label, children, wide }: { icon?: ReactNode; label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`${s.fact} ${wide ? s.factWide : ''}`}>
      <dt>
        {icon}
        {label}
      </dt>
      <dd>{children || '—'}</dd>
    </div>
  );
}

/**
 * One booking, laid out as in the Kisani Urjaa booking design: the summary,
 * crop schedule, land address with a map link, the farmer, the assigned
 * operator with each job's status and the due date, and any cancellation reason.
 */
export default function BookingDetail() {
  const { id = '' } = useParams();
  const b = bookingById(id);
  const f = b ? farmerById(b.farmerId) : undefined;
  const v = useFarmerVerification(f);
  // The Farm Manager also sees the farmer's Kisani Didi .
  const kd = useAccount() === 'farm-manager' ? didiOf(f) : undefined;
  const load = useLoad(`booking-${id}`);
  const jobs = useJobs();

  if (!b)
    return (
      <Screen title="Booking details" backTo="/bookings">
        <EmptyState animation="search" title="Booking not found" body={`There’s no booking #${id.replace(/^#/, '')} for farmers in your cluster.`} action={<Button to="/bookings">See all bookings</Button>} />
      </Screen>
    );

  const land = f?.lands.find((l) => l.name === b.landName);
  const place = f ? [f.address, f.village, f.mandal, f.district, f.state, f.pincode].filter(Boolean).join(', ') : '';
  const mapUrl = land?.geo ? `https://www.google.com/maps/search/?api=1&query=${land.geo.lat},${land.geo.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
  // The operator's own progress on this booking, as he records it.
  const job = jobs.find((x) => x.id === b.id);
  const ops = (b.operators ?? []).map((o) => (job && o.phone === OP_DEMO.phone ? { ...o, jobs: o.jobs.map((x) => ({ ...x, status: processStatus(job, x.name) })) } : o));
  const cancelled = (b.status === 'cancel_requested' || b.status === 'cancelled') && b.cancelReason;

  return (
    <Screen title="Booking details" backTo="/bookings">
      <PageTitle title="Booking details" />
      {load.status === 'loading' ? (
        <div className={s.detail} aria-busy="true" aria-label="Loading booking">
          <Skel h={260} r="var(--r-xl)" />
          <Skel h={96} r="var(--r-lg)" />
          <Skel h={220} r="var(--r-xl)" />
        </div>
      ) : load.status === 'error' ? (
        <ErrorState error={load.error} onRetry={load.retry} />
      ) : (
        <div className={s.detail}>
          <motion.div className={s.hero} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING_SOFT}>
            <div className={s.heroHead}>
              <span className={s.cropTile} aria-hidden>
                <Wheat />
              </span>
              <span className={s.heroTitle}>
                <strong>
                  {b.crop} · {b.landName}
                </strong>
                <small>Booking #{b.id}</small>
              </span>
            </div>
            <div className={s.statusRow}>
              <span>Status</span>
              <StatusTag tone={BOOKING_TONE[b.status]}>{BOOKING_LABEL[b.status]}</StatusTag>
            </div>
            <p className={s.heroExplain}>{BOOKING_EXPLAIN[b.status]}</p>
            <dl className={s.factGrid}>
              <Fact icon={<Ruler aria-hidden />} label="Booked land size">
                {acres(b.acres)}
              </Fact>
              <Fact icon={<Sprout aria-hidden />} label="Crop">
                {b.crop}
              </Fact>
              <Fact icon={<CalendarDays aria-hidden />} label="Slot date and time" wide>
                {formatDate(b.date, 'medium')} · {slotRange(b)}
              </Fact>
            </dl>
            <dl className={s.factRow}>
              <Fact label="Booked on">{formatDate(b.createdAt, 'medium')}</Fact>
              <Fact label="Booking ID">{b.id}</Fact>
              <Fact label="Created by">{b.requestedBy}</Fact>
            </dl>
          </motion.div>

          {b.status === 'rejected' && b.rejectionReason && (
            <Note tone="danger" icon={<XCircle aria-hidden />} title="Reason for rejection">
              {b.rejectionReason}
            </Note>
          )}
          {b.remarks && (
            <Note tone="info" icon={<MessageSquareText aria-hidden />} title="Remarks from Kisani Urjaa">
              {b.remarks}
            </Note>
          )}

          <Section title="Crop schedule" id="cs">
            <div className={s.schedule}>
              <div className={s.tile}>
                <span className={`${s.tileIcon} ${s.tileSow}`} aria-hidden>
                  <Sprout />
                </span>
                <span>
                  <small>Sowing date</small>
                  <strong>{b.sowingDate ? formatDate(b.sowingDate, 'medium') : 'Not added'}</strong>
                </span>
              </div>
              <div className={s.tile}>
                <span className={`${s.tileIcon} ${s.tileHarvest}`} aria-hidden>
                  <Wheat />
                </span>
                <span>
                  <small>Harvest date</small>
                  <strong>{b.harvestDate ? formatDate(b.harvestDate, 'medium') : 'Not added'}</strong>
                </span>
              </div>
            </div>
          </Section>

          {f && (
            <Section
              title="Land address details"
              id="la"
              aside={
                <a className={s.mapLink} href={mapUrl} target="_blank" rel="noreferrer">
                  <Navigation aria-hidden /> Open in map
                </a>
              }
            >
              <dl className={`${s.panel} ${s.factGrid}`}>
                <Fact icon={<MapPin aria-hidden />} label="Complete address" wide>
                  {f.address}
                </Fact>
                <Fact label="State">{f.state}</Fact>
                <Fact label="Mandal">{f.mandal}</Fact>
                <Fact label="District">{f.district}</Fact>
                <Fact label="Village">{f.village}</Fact>
                <Fact label="Pincode">{f.pincode}</Fact>
              </dl>
            </Section>
          )}

          {f && (
            <Section title="Farmer information" id="fm">
              <Link to={to(`/farmers/${f.id}`)} className={s.farmerRow}>
                <span className={s.avatar} aria-hidden>
                  {initials(f.name)}
                </span>
                <span className={s.farmerText}>
                  <strong>{f.name}</strong>
                  <small>
                    <Phone aria-hidden /> {formatPhone(f.phone)}
                  </small>
                  {v && (
                    <span>
                      <StatusTag tone={VERIFY_TONE[v.status]}>{VERIFY_LABEL[v.status]}</StatusTag>
                    </span>
                  )}
                </span>
                <ChevronRight aria-hidden width={18} height={18} />
              </Link>
              <div className={s.farmerActions}>
                <Button size="sm" href={`tel:${f.phone}`} icon={<Phone aria-hidden />}>
                  Call {f.name.split(' ')[0]}
                </Button>
              </div>
            </Section>
          )}

          {kd && (
            <Section title="Kisani Didi information" id="kd">
              <Link to={to(`/didis/${kd.id}`)} className={s.farmerRow}>
                <span className={s.avatar} aria-hidden>
                  {initials(kd.name)}
                </span>
                <span className={s.farmerText}>
                  <strong>{kd.name}</strong>
                  <small>
                    <Phone aria-hidden /> {formatPhone(kd.phone)}
                  </small>
                </span>
                <ChevronRight aria-hidden width={18} height={18} />
              </Link>
            </Section>
          )}

          <Section title={ops.length > 1 ? `Assigned operators · ${ops.length}` : 'Assigned operator'} id="op">
            {ops.length ? (
              <div className={s.ops}>
                {ops.map((o) => (
                  <div key={o.phone} className={s.panel}>
                    <div className={s.opHead}>
                      <span className={s.opIcon} aria-hidden>
                        <UserRound />
                      </span>
                      <span className={s.farmerText}>
                        <strong>{o.name}</strong>
                        <small>
                          <Phone aria-hidden /> {formatPhone(o.phone)}
                        </small>
                        <small>
                          <Tractor aria-hidden /> {o.jobs.map((j) => j.name).join(', ')}
                        </small>
                      </span>
                      <a className={s.opCall} href={`tel:${o.phone}`} aria-label={`Call ${o.name}`}>
                        <Phone aria-hidden />
                      </a>
                    </div>
                    <ul className={s.jobs} aria-label={`${o.name}’s jobs`}>
                      {o.jobs.map((j) => (
                        <li key={j.name}>
                          <span>{j.name}</span>
                          <StatusTag tone={PROCESS_TONE[j.status]}>{SERVICE_LABEL[j.status]}</StatusTag>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                {b.dueDate && (
                  <div className={s.due}>
                    <span className={s.dueIcon} aria-hidden>
                      <CalendarClock />
                    </span>
                    <span>
                      <small>Due date</small>
                      <strong>{formatDate(b.dueDate, 'medium')}</strong>
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className={`${s.panel} ${s.noOp}`}>
                <Clock aria-hidden />
                <span>{b.status === 'pending' ? 'Operators are assigned once Kisani Urjaa approves the booking.' : 'No operator was assigned to this booking.'}</span>
              </div>
            )}
          </Section>

          {cancelled && (
            <Note tone={b.status === 'cancelled' ? 'neutral' : 'warning'} icon={<Ban aria-hidden />} title="Farmer cancellation reason">
              {b.cancelReason}
              {b.cancelRequestedAt ? ` Asked on ${formatDate(b.cancelRequestedAt, 'medium')}.` : ''}
            </Note>
          )}
          {b.status === 'completed' && b.completedAt && (
            <Note tone="success" icon={<CalendarCheck aria-hidden />} title="Field cleared">
              Completed on {formatDate(b.completedAt, 'medium')}.
            </Note>
          )}
          {b.notes && (
            <Note tone="info" icon={<Info aria-hidden />} title="Notes">
              {b.notes}
            </Note>
          )}
        </div>
      )}
    </Screen>
  );
}
