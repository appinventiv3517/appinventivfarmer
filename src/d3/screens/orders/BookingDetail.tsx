import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CalendarClock, CalendarDays, Hash, Info, Landmark, MapPin, MapPinned, Phone, RefreshCw, Ruler, Sprout, Tractor, UserRound, XCircle } from 'lucide-react';
import type { Booking, BookingOperation } from '@/types';
import { api } from '@/services/api';
import { invalidate, useQuery } from '@/services/query';
import { actions } from '@/services/store';
import { formatDate, formatPhone, formatTimeRange } from '@/lib/format';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { Avatar, ErrorState, Note, Skel, StatusTag } from '../../ui/Blocks';
import { TextArea } from '../../ui/Field';
import { Sheet } from '../../ui/Sheet';
import { useToast } from '../../ui/Toast';
import { Photo } from '../../photo/Photo';
import { bookingMeta } from '../../content/meta';
import { bookingCrop, bookingLandPhoto, bookingSlot } from '../../content/Cards';
import { useHelpContact, useMyDidi, useUI } from '../../providers';
import s from './BookingDetail.module.css';

const OP_STATUS: Record<BookingOperation['status'], { label: string; tone: 'warning' | 'info' | 'success' }> = {
  pending: { label: 'Pending', tone: 'warning' },
  in_progress: { label: 'In progress', tone: 'info' },
  done: { label: 'Done', tone: 'success' },
};

const createdBy = (b: Booking) => (b.requestedBy.role === 'You' ? 'Self' : b.requestedBy.role === 'Admin' ? 'Admin' : `${b.requestedBy.name} (farm manager)`);
const canCancel = (b: Booking) => b.status === 'pending' || b.status === 'approved';

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className={s.fact}>
      <span className={s.factIcon} aria-hidden>
        {icon}
      </span>
      <span>
        <small>{label}</small>
        <strong>{value}</strong>
      </span>
    </div>
  );
}

/** Ask to cancel: a reason is required, as in the Kisani Urjaa app. */
function CancelSheet({ booking, open, onClose }: { booking: Booking; open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const send = () => {
    if (reason.trim().length < 5) return setErr('Tell us why you want to cancel (at least 5 characters).');
    actions.requestBookingCancellation(booking.id, reason.trim());
    invalidate('booking');
    onClose();
    setReason('');
    toast({ message: 'Cancellation requested. Kisani Urjaa will confirm.', tone: 'success' });
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      kicker={`Booking #${booking.id}`}
      title="Cancel this booking?"
      description="Kisani Urjaa will review your request. The booking shows as Cancellation requested until it is confirmed."
      footer={
        <div className={s.footRow}>
          <Button size="lg" variant="secondary" onClick={onClose}>
            Keep booking
          </Button>
          <Button size="lg" block variant="danger" onClick={send}>
            Request cancellation
          </Button>
        </div>
      }
    >
      <TextArea label="Reason for cancelling" required placeholder="For example: the straw was already cleared" maxLength={200} value={reason} onChange={(e) => (setReason(e.target.value), setErr(null))} error={err} />
    </Sheet>
  );
}

/**
 * Booking details, as in the Kisani Urjaa app: status and key facts, booked on,
 * booking ID and who created it, the crop schedule, the land's address with a
 * map link, the assigned operator with each task's status and the visit date,
 * and any cancellation or rejection reason.
 */
export default function BookingDetail() {
  const { id = '' } = useParams();
  const { openContact } = useUI();
  const help = useHelpContact();
  const didi = useMyDidi();
  const q = useQuery(`booking:${id}`, () => api.getBooking(id));
  const [cancelOpen, setCancelOpen] = useState(false);
  const b = q.data;
  const meta = b ? bookingMeta(b.status) : null;
  const a = b?.address;
  const mapUrl = a ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${a.line}, ${a.village}, ${a.taluka}, ${a.district}, ${a.state} ${a.pincode}`)}` : undefined;

  return (
    <Screen
      title="Booking details"
      backTo="/orders?tab=bookings"
      footer={
        b && canCancel(b) ? (
          <Button size="lg" block variant="secondary" icon={<XCircle aria-hidden />} onClick={() => setCancelOpen(true)}>
            Cancel booking
          </Button>
        ) : b && (b.status === 'rejected' || b.status === 'expired' || b.status === 'cancelled') ? (
          <Button size="lg" block icon={<RefreshCw aria-hidden />} to="/bookings/new">
            Book again
          </Button>
        ) : undefined
      }
    >
      {q.status === 'loading' && (
        <div className={s.page}>
          <Skel h={260} r="var(--r-xl)" />
          <Skel h={120} r="var(--r-xl)" />
          <Skel h={220} r="var(--r-xl)" />
        </div>
      )}
      {q.status === 'error' && (
        <div className={s.page}>
          <ErrorState error={q.error} onRetry={q.refetch} />
        </div>
      )}
      {b && meta && (
        <motion.div className={s.page} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
          <section className={s.card} aria-label="Booking">
            <div className={s.head}>
              <span className={s.thumb}>
                <Photo id={bookingLandPhoto(b)} ratio="1/1" decorative />
              </span>
              <h2 className={s.title}>
                {b.crop} – {b.landName}
              </h2>
            </div>
            <div className={s.statusRow}>
              <span>Status</span>
              <StatusTag tone={meta.tone} icon={meta.icon}>
                {meta.label}
              </StatusTag>
            </div>
            <div className={s.facts}>
              <Fact icon={<Ruler />} label="Booked land size" value={`${b.acres} ${b.acres === 1 ? 'acre' : 'acres'}`} />
              <Fact icon={<Sprout />} label="Crop" value={bookingCrop(b)} />
              <Fact icon={<CalendarClock />} label="Slot date & time" value={`${formatDate(b.date)} · ${bookingSlot(b)}`} />
            </div>
            <dl className={s.metaRow}>
              <div>
                <dt>Booked on</dt>
                <dd>{formatDate(b.createdAt)}</dd>
              </div>
              <div>
                <dt>Booking ID</dt>
                <dd>#{b.id}</dd>
              </div>
              <div>
                <dt>Created by</dt>
                <dd>{createdBy(b)}</dd>
              </div>
            </dl>
          </section>

          {b.status === 'rejected' && (
            <Note tone="danger" icon={<Info aria-hidden />} title="Why it was rejected">
              {b.rejectionReason ?? 'No reason was given. Your Kisani Didi can explain.'}
            </Note>
          )}
          {b.status === 'expired' && (
            <Note tone="neutral" icon={<Info aria-hidden />} title="This booking expired">
              The slot date passed before it was approved. Book again for a new date.
            </Note>
          )}
          {b.cancellationReason && (
            <Note tone={b.status === 'cancelled' ? 'neutral' : 'warning'} icon={<Info aria-hidden />} title="Farmer cancellation reason">
              {b.cancellationReason}
            </Note>
          )}

          {(b.sowingDate || b.harvestDate) && (
            <section className={s.section} aria-label="Crop schedule">
              <h3 className={s.sectionTitle}>Crop schedule</h3>
              <div className={s.pair}>
                <Fact icon={<Sprout />} label="Sowing date" value={b.sowingDate ? formatDate(b.sowingDate) : '—'} />
                <Fact icon={<CalendarDays />} label="Harvest date" value={b.harvestDate ? formatDate(b.harvestDate) : '—'} />
              </div>
            </section>
          )}

          {a && (
            <section className={s.section} aria-label="Land address details">
              <div className={s.sectionHead}>
                <h3 className={s.sectionTitle}>Land address details</h3>
                {mapUrl && (
                  <a href={mapUrl} target="_blank" rel="noreferrer" className={s.mapLink}>
                    <MapPinned aria-hidden /> Open in map
                  </a>
                )}
              </div>
              <div className={s.address}>
                <div className={s.full}>
                  <small>
                    <MapPin aria-hidden /> Complete address
                  </small>
                  <strong>{a.line}</strong>
                </div>
                <div>
                  <small>
                    <Landmark aria-hidden /> State
                  </small>
                  <strong>{a.state}</strong>
                </div>
                <div>
                  <small>
                    <Landmark aria-hidden /> Mandal
                  </small>
                  <strong>{a.taluka}</strong>
                </div>
                <div>
                  <small>
                    <Landmark aria-hidden /> District
                  </small>
                  <strong>{a.district}</strong>
                </div>
                <div>
                  <small>
                    <Landmark aria-hidden /> Village
                  </small>
                  <strong>{a.village}</strong>
                </div>
                <div>
                  <small>
                    <Hash aria-hidden /> Pincode
                  </small>
                  <strong>{a.pincode}</strong>
                </div>
              </div>
            </section>
          )}

          {b.operator ? (
            <Operators b={b} onCall={(op) => openContact({ name: op.name, role: 'Machine operator', phone: op.phone, message: `Namaste, I am calling about booking #${b.id}.` })} />
          ) : (
            (b.status === 'pending' || b.status === 'cancellation_requested') && (
              <Note icon={<UserRound aria-hidden />} title="Operator">
                An operator is assigned once the booking is approved.
              </Note>
            )
          )}

          {b.notes && (
            <Note icon={<Info aria-hidden />} title="Your notes">
              {b.notes}
            </Note>
          )}

          <section className={s.help}>
            <Avatar name={help.name} size={44} />
            <div className={s.helpText}>
              <strong>Need to change the date?</strong>
              {didi ? `Ask ${didi.name.split(' ')[0]}, your Kisani Didi.` : 'Kisani Urjaa support can help.'}
            </div>
            <Button size="sm" variant="tonal" icon={<Phone aria-hidden />} onClick={() => openContact({ ...help, message: `Namaste, I want to change booking #${b.id}.` })}>
              Contact
            </Button>
          </section>
          <CancelSheet booking={b} open={cancelOpen} onClose={() => setCancelOpen(false)} />
        </motion.div>
      )}
    </Screen>
  );
}

type Op = { name: string; phone: string };
interface OperatorGroup {
  operator: Op;
  tasks: BookingOperation[];
  visitDate?: string;
  slot?: string;
  slotEnd?: string;
}

/** Group the four tasks by who does them. One group means a single operator does everything. */
export function operatorGroups(b: Booking): OperatorGroup[] {
  const out: OperatorGroup[] = [];
  (b.operations ?? []).forEach((o) => {
    const op = o.operator ?? b.operator!;
    const g = out.find((x) => x.operator.phone === op.phone);
    if (g) g.tasks.push(o);
    else out.push({ operator: op, tasks: [o], visitDate: o.visitDate ?? b.visitDate, slot: o.slot ?? b.slot, slotEnd: o.slotEnd ?? b.slotEnd });
  });
  if (out.length === 0 && b.operator) out.push({ operator: b.operator, tasks: [], visitDate: b.visitDate, slot: b.slot, slotEnd: b.slotEnd });
  return out;
}

function groupState(tasks: BookingOperation[]): BookingOperation['status'] {
  if (tasks.length && tasks.every((t) => t.status === 'done')) return 'done';
  if (tasks.some((t) => t.status !== 'pending')) return 'in_progress';
  return 'pending';
}

function Operators({ b, onCall }: { b: Booking; onCall: (op: Op) => void }) {
  const groups = operatorGroups(b);
  const ops = b.operations ?? [];
  const done = ops.filter((o) => o.status === 'done').length;
  const multi = groups.length > 1;
  return (
    <section className={s.section} aria-label={multi ? 'Assigned operators' : 'Assigned operator'}>
      <div className={s.sectionHead}>
        <h3 className={s.sectionTitle}>{multi ? 'Assigned operators' : 'Assigned operator'}</h3>
        {multi && <span className={s.opCount}>{groups.length} operators</span>}
      </div>

      {multi && ops.length > 0 && (
        <div className={s.workflow} aria-label={`${done} of ${ops.length} tasks done`}>
          <div className={s.workflowHead}>
            <strong>
              {done} of {ops.length} tasks done
            </strong>
            <small>Each operator comes for their own tasks</small>
          </div>
          <ol className={s.flow}>
            {ops.map((o) => {
              const who = groups.findIndex((g) => g.tasks.includes(o)) + 1;
              return (
                <li key={o.task} className={s[`flow_${o.status}`]}>
                  <span className={s.flowBar} aria-hidden />
                  <span className={s.flowTask}>{o.task}</span>
                  <span className={s.flowWho}>
                    Operator {who} · {OP_STATUS[o.status].label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {groups.map((g, i) => {
        const st = groupState(g.tasks);
        return (
          <div key={g.operator.phone} className={`${s.operator} ${multi ? s.operatorMulti : ''}`}>
            {multi && (
              <div className={s.opKickerRow}>
                <span className={s.opKicker}>
                  Operator {i + 1} · {g.tasks.map((t) => t.task).join(' + ')}
                </span>
                <StatusTag tone={OP_STATUS[st].tone}>{OP_STATUS[st].label}</StatusTag>
              </div>
            )}
            <div className={s.opHead}>
              <Avatar name={g.operator.name} size={44} />
              <span className={s.opText}>
                <strong>{g.operator.name}</strong>
                <small>{formatPhone(g.operator.phone)}</small>
              </span>
              <Button size="sm" variant="tonal" icon={<Phone aria-hidden />} onClick={() => onCall(g.operator)}>
                Call
              </Button>
            </div>
            {g.tasks.length > 0 && (
              <ul className={s.ops}>
                {g.tasks.map((o) => (
                  <li key={o.task}>
                    <span>
                      <Tractor aria-hidden /> {o.task}
                    </span>
                    <StatusTag tone={OP_STATUS[o.status].tone}>{OP_STATUS[o.status].label}</StatusTag>
                  </li>
                ))}
              </ul>
            )}
            {g.visitDate && (
              <div className={s.visit}>
                <CalendarDays aria-hidden />
                <span>
                  <small>Visit date</small>
                  <strong>{formatDate(g.visitDate, 'long')}</strong>
                  {multi && g.slot && <small>{g.slotEnd ? formatTimeRange(g.slot, g.slotEnd) : g.slot}</small>}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}
