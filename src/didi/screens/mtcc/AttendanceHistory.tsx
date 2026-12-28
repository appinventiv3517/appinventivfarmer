import { useState } from 'react';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, ErrorState, SkelList } from '../../ui/Blocks';
import { useLoad } from '../../ui/Kit';
import { DateRangeGroup, FilterButton, FilterChip, FilterGroup, FilterSheet } from '../../ui/Filters';
import { useDidi } from '../../store';
import { DAY_LABEL, NO_DAY_FILTER, filterDays, type DayFilter } from '../../data/mtcc';
import { DayList, useDays } from './parts';
import s from './Mtcc.module.css';

/** Attendance history (MTCC), filtered by status and date. */
export default function AttendanceHistory() {
  const all = useDays();
  const days = useDidi((st) => st.demo.empty) ? [] : all;
  const load = useLoad('attendance-history');
  const [filter, setFilter] = useState<DayFilter>(NO_DAY_FILTER);
  const [open, setOpen] = useState(false);
  const list = filterDays(days, filter);
  const on = (filter.status !== 'all' ? 1 : 0) + (filter.from || filter.to ? 1 : 0);
  return (
    <Screen title="Attendance history" backTo="/home">
      <PageTitle title="Attendance history" />
      <div className={s.history}>
        <div className={s.tools}>
          <p aria-live="polite">{on ? `${list.length} of ${days.length} days` : `${days.length} days`}</p>
          <FilterButton count={on} onClick={() => setOpen(true)} />
        </div>
        {load.status === 'loading' ? (
          <SkelList count={3} thumb={0} />
        ) : load.status === 'error' ? (
          <ErrorState error={load.error} onRetry={load.retry} />
        ) : list.length ? (
          <DayList days={list} />
        ) : (
          <EmptyState animation={on ? 'search' : 'records'} title={on ? 'No days match' : 'No attendance records'} body={on ? 'Try another status or date range.' : 'Days you mark appear here.'} action={on ? <Button variant="secondary" onClick={() => setFilter(NO_DAY_FILTER)}>Clear filters</Button> : undefined} compact />
        )}
      </div>
      <FilterSheet open={open} onClose={() => setOpen(false)} title="Filter attendance" value={filter} empty={NO_DAY_FILTER} onApply={setFilter}>
        {(d, set) => (
          <>
            <FilterGroup label="Status">
              {(['all', 'present', 'absent', 'pending'] as const).map((x) => (
                <FilterChip key={x} on={d.status === x} onClick={() => set({ ...d, status: x })}>
                  {x === 'all' ? 'All statuses' : DAY_LABEL[x]}
                </FilterChip>
              ))}
            </FilterGroup>
            <DateRangeGroup label="Date" value={{ from: d.from, to: d.to }} onChange={(r) => set({ ...d, from: r.from, to: r.to })} />
          </>
        )}
      </FilterSheet>
    </Screen>
  );
}
