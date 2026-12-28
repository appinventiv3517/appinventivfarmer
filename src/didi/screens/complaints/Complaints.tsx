import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquareWarning } from 'lucide-react';
import { Cascade, Rise } from '@/d3/motion/Reveal';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, ErrorState, SkelList } from '../../ui/Blocks';
import { useLoad } from '../../ui/Kit';
import { DateRangeGroup, FilterButton, FilterChip, FilterGroup, FilterSheet } from '../../ui/Filters';
import { useComplaints, useDidi } from '../../store';
import { COMPLAINT_LABEL, ISSUE_TYPES, NO_COMPLAINT_FILTER, filterComplaints, type ComplaintFilter } from '../../data/complaints';
import { to } from '../../paths';
import { ComplaintCard } from './ComplaintCard';
import s from './Complaints.module.css';

/** My complaints: every ticket the Farm Operator or Farm Manager raised, latest first. */
export default function Complaints() {
  const mine = useComplaints();
  const all = useDidi((st) => st.demo.empty) ? [] : mine;
  const load = useLoad('complaints');
  const [filter, setFilter] = useState<ComplaintFilter>(NO_COMPLAINT_FILTER);
  const [open, setOpen] = useState(false);
  const list = filterComplaints(all, filter);
  const on = (filter.status !== 'all' ? 1 : 0) + (filter.type ? 1 : 0) + (filter.from || filter.to ? 1 : 0);
  return (
    <Screen
      title="My complaints"
      backTo="/profile"
      footer={
        <Button size="lg" block icon={<MessageSquareWarning aria-hidden />} to="/complaints/new">
          Raise a complaint
        </Button>
      }
    >
      <PageTitle title="My complaints" />
      <div className={s.page}>
        <div className={s.tools}>
          <p aria-live="polite">{on ? `${list.length} of ${all.length} shown` : `${all.length} ${all.length === 1 ? 'complaint' : 'complaints'}`}</p>
          <FilterButton count={on} onClick={() => setOpen(true)} />
        </div>
        {load.status === 'loading' ? (
          <SkelList count={3} thumb={0} />
        ) : load.status === 'error' ? (
          <ErrorState error={load.error} onRetry={load.retry} />
        ) : list.length ? (
          <Cascade className={s.list}>
            {list.map((c) => (
              <Rise key={c.id}>
                <ComplaintCard
                  c={c}
                  title={
                    <Link to={to(`/complaints/${c.id}`)} className={s.link}>
                      {c.id}
                    </Link>
                  }
                />
              </Rise>
            ))}
          </Cascade>
        ) : on ? (
          <EmptyState animation="search" title="No complaints match" body="Try another status, issue type or date." action={<Button variant="secondary" onClick={() => setFilter(NO_COMPLAINT_FILTER)}>Clear filters</Button>} compact />
        ) : (
          <EmptyState animation="records" title="No complaints yet" body="Complaints you raise appear here." compact />
        )}
      </div>
      <FilterSheet open={open} onClose={() => setOpen(false)} title="Filter complaints" value={filter} empty={NO_COMPLAINT_FILTER} onApply={setFilter}>
        {(d, set) => (
          <>
            <FilterGroup label="Status">
              {(['all', 'open', 'resolved'] as const).map((x) => (
                <FilterChip key={x} on={d.status === x} onClick={() => set({ ...d, status: x })}>
                  {x === 'all' ? 'All' : COMPLAINT_LABEL[x]}
                </FilterChip>
              ))}
            </FilterGroup>
            <FilterGroup label="Issue type">
              {['', ...ISSUE_TYPES].map((x) => (
                <FilterChip key={x} on={d.type === x} onClick={() => set({ ...d, type: x })}>
                  {x || 'All'}
                </FilterChip>
              ))}
            </FilterGroup>
            <DateRangeGroup label="Raised on" value={{ from: d.from, to: d.to }} onChange={(r) => set({ ...d, from: r.from, to: r.to })} />
          </>
        )}
      </FilterSheet>
    </Screen>
  );
}
