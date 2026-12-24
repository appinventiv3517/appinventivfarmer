import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, ChevronRight, Clock, Hash, MapPin, Plus, Ruler, Sprout } from 'lucide-react';
import { formatDate, initials } from '@/lib/format';
import { SearchBox } from '@/d3/ui/SearchBox';
import { Chip, ChipRow } from '@/d3/ui/Controls';
import { TAP } from '@/d3/motion/tokens';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, ErrorState, SkelList, StatusTag } from '../../ui/Blocks';
import { useLoad } from '../../ui/Kit';
import { MultiPickField, PickField } from '../../ui/PickField';
import { DateRangeGroup, FilterButton, FilterGroup, FilterSheet, SearchRow } from '../../ui/Filters';
import { useAccount, useBookings, useDidi } from '../../store';
import { useNav } from '../../nav';
import { BOOKING_LABEL, BOOKING_TONE, acres, filterBookings, slotRange, type BookingFilter, type BookingStatus, type DidiBooking } from '../../data/bookings';
import { farmerById } from '../../data/farmers';
import { to } from '../../paths';
import fh from '../home/FmHome.module.css';
import s from './Bookings.module.css';

const STATUSES: BookingStatus[] = ['pending', 'approved', 'rejected', 'cancel_requested', 'cancelled', 'completed', 'expired'];
const NONE: BookingFilter = { status: 'all' };
const farmerName = (id: string) => farmerById(id)?.name ?? id;

export function BookingCard({ b }: { b: DidiBooking }) {
  const f = farmerById(b.farmerId);
  const name = f?.name ?? b.farmerId;
  return (
    <motion.div whileTap={TAP}>
      <Link to={to(`/bookings/${b.id}`)} className={s.card} aria-label={`Booking ${b.id}, ${name}, ${BOOKING_LABEL[b.status]}`}>
        <span className={s.cardHead}>
          <span className={s.cardAvatar} aria-hidden>
            {initials(name)}
          </span>
          <span className={s.cardWho}>
            <strong>{name}</strong>
            <small>Village: {f?.village ?? '—'}</small>
          </span>
          <ChevronRight aria-hidden className={s.chev} />
        </span>
        <dl className={s.cardGrid}>
          <div>
            <dt>
              <MapPin aria-hidden /> Land name
            </dt>
            <dd>{b.landName}</dd>
          </div>
          <div>
            <dt>
              <Sprout aria-hidden /> Crop
            </dt>
            <dd>{b.crop}</dd>
          </div>
          <div>
            <dt>
              <Ruler aria-hidden /> Booked land size
            </dt>
            <dd>{acres(b.acres)}</dd>
          </div>
          <div>
            <dt>
              <Hash aria-hidden /> Booking ID
            </dt>
            <dd>{b.id}</dd>
          </div>
          <div>
            <dt>
              <CalendarDays aria-hidden /> Slot date
            </dt>
            <dd>{formatDate(b.date, 'medium')}</dd>
          </div>
          <div>
            <dt>
              <Clock aria-hidden /> Slot time
            </dt>
            <dd>{slotRange(b)}</dd>
          </div>
        </dl>
        <span className={s.cardFoot}>
          <span>Status</span>
          <StatusTag tone={BOOKING_TONE[b.status]}>{BOOKING_LABEL[b.status]}</StatusTag>
        </span>
      </Link>
    </motion.div>
  );
}

export default function Bookings() {
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState<BookingFilter>(NONE);
  const [open, setOpen] = useState(false);
  const load = useLoad('bookings');
  const empty = useDidi((st) => st.demo.empty);
  const bookings = useBookings();
  const fm = useAccount() === 'farm-manager';
  const nav = useNav();
  const all = empty ? [] : bookings;
  const list = filterBookings(all, q, filters, farmerName);
  const n = (filters.crops?.length ? 1 : 0) + (filters.farmerId ? 1 : 0) + (filters.from || filters.to ? 1 : 0);
  const crops = [...new Set(all.map((b) => b.crop))].sort();
  const farmers = [...new Set(all.map((b) => b.farmerId))].map((id) => ({ value: id, label: farmerName(id), meta: `${id} · ${farmerById(id)?.village ?? ''}` })).sort((a, b) => a.label.localeCompare(b.label));
  const count = (st: BookingStatus) => all.filter((b) => b.status === st).length;
  const clear = () => (setQ(''), setFilters(NONE));

  return (
    <Screen
      title="Bookings"
      variant="masthead"
      tabRoot
      overlay={
        fm && (
          <motion.button type="button" whileTap={TAP} className={fh.fab} onClick={() => nav('/bookings/new')} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
            <Plus aria-hidden /> New booking
          </motion.button>
        )
      }
    >
      <div className={s.page}>
        <div className={s.tools}>
          <SearchRow>
            <SearchBox value={q} onChange={setQ} placeholder="Search booking ID or farmer" label="Search bookings" />
            <FilterButton compact count={n} onClick={() => setOpen(true)} />
          </SearchRow>
          <ChipRow label="Booking status" className={s.chips}>
            <Chip selected={filters.status === 'all'} onClick={() => setFilters({ ...filters, status: 'all' })} count={all.length}>
              All
            </Chip>
            {STATUSES.filter((st) => count(st) > 0).map((st) => (
              <Chip key={st} selected={filters.status === st} onClick={() => setFilters({ ...filters, status: st })} count={count(st)}>
                {BOOKING_LABEL[st]}
              </Chip>
            ))}
          </ChipRow>
        </div>
        {load.status === 'loading' ? (
          <SkelList count={4} thumb={0} />
        ) : load.status === 'error' ? (
          <ErrorState error={load.error} onRetry={load.retry} />
        ) : all.length === 0 ? (
          <EmptyState animation="records" title="No bookings yet" body="Bookings for your farmers will appear here." compact />
        ) : list.length === 0 ? (
          <EmptyState animation="search" title="No bookings found" body={q ? `Nothing matches “${q}”. Search by booking number, like 4619, or by farmer name.` : 'No bookings match these filters.'} action={<Button variant="secondary" onClick={clear}>Clear search and filters</Button>} compact />
        ) : (
          <>
            <p className="sr-only" aria-live="polite">
              {list.length === all.length ? `All ${list.length} bookings` : `${list.length} of ${all.length} bookings`}
            </p>
            <motion.ul className={s.list} initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.04 } } }}>
              <AnimatePresence initial={false}>
                {list.map((b) => (
                  <motion.li key={b.id} layout variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }} exit={{ opacity: 0, scale: 0.98 }}>
                    <BookingCard b={b} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          </>
        )}
        {fm && <div className={fh.fabSpace} aria-hidden />}
      </div>

      <FilterSheet open={open} onClose={() => setOpen(false)} title="Filter bookings" value={filters} empty={{ ...NONE, status: filters.status }} onApply={setFilters} resultCount={(d) => filterBookings(all, q, d, farmerName).length}>
        {(d, set) => (
          <>
            <FilterGroup label="Crop" block>
              <MultiPickField label="Crop" hideLabel noun="crops" allLabel="All crops" value={d.crops ?? []} onChange={(v) => set({ ...d, crops: v.length ? v : undefined })} options={crops.map((c) => { const n = all.filter((b) => b.crop === c).length; return { value: c, label: c, meta: `${n} ${n === 1 ? 'booking' : 'bookings'}` }; })} emptyText="No crop found" />
            </FilterGroup>
            <FilterGroup label="Farmer" block>
              <PickField label="Farmer" hideLabel searchable value={d.farmerId ?? ''} onChange={(v) => set({ ...d, farmerId: v || undefined })} options={[{ value: '', label: 'All farmers' }, ...farmers]} placeholder="All farmers" emptyText="No farmer found" />
            </FilterGroup>
            <DateRangeGroup label="Visit date" value={{ from: d.from, to: d.to }} onChange={(r) => set({ ...d, from: r.from, to: r.to })} presets="both" />
          </>
        )}
      </FilterSheet>
    </Screen>
  );
}
