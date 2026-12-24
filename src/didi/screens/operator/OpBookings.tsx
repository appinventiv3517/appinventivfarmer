import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { SectionTabs } from '@/d3/ui/Controls';
import { Cascade, Rise } from '@/d3/motion/Reveal';
import { SWAP } from '@/d3/motion/tokens';
import { Screen } from '../../layout/Screen';
import { EmptyState, ErrorState, SkelList } from '../../ui/Blocks';
import { useLoad } from '../../ui/Kit';
import { useDidi, useJobs } from '../../store';
import { JOB_TABS, jobsIn, type JobTab } from '../../data/operator';
import { JobCard } from './JobCard';
import s from './Operator.module.css';

/** Bookings assigned to the Farm Operator: Pending, In progress and Others (completed or cancelled). */
export default function OpBookings() {
  const [params, setParams] = useSearchParams();
  const tab: JobTab = JOB_TABS.find((x) => x.value === params.get('tab'))?.value ?? 'pending';
  const all = useJobs();
  const empty = useDidi((st) => st.demo.empty);
  const jobs = empty ? [] : all;
  const load = useLoad('bookings');
  const list = jobsIn(jobs, tab);
  return (
    <Screen title="Bookings" variant="masthead" tabRoot kicker="Farm Operator" deck="Fields assigned to you by Kisani Urjaa.">
      <div className={s.list}>
        <div className={s.tabs}>
          <SectionTabs label="Booking status" value={tab} onChange={(v) => setParams(v === 'pending' ? {} : { tab: v }, { replace: true })} items={JOB_TABS.map((x) => ({ ...x, count: jobsIn(jobs, x.value).length }))} />
        </div>
        {load.status === 'loading' ? (
          <SkelList count={3} thumb={0} />
        ) : load.status === 'error' ? (
          <ErrorState error={load.error} onRetry={load.retry} />
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={tab} {...SWAP}>
              {list.length ? (
                <Cascade className={s.cards}>
                  {list.map((j) => (
                    <Rise key={j.id}>
                      <JobCard j={j} />
                    </Rise>
                  ))}
                </Cascade>
              ) : (
                <EmptyState animation="records" title="No bookings found" body="There are no bookings in this category." compact />
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </Screen>
  );
}
