import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { SectionTabs } from '@/d3/ui/Controls';
import { Cascade, Rise } from '@/d3/motion/Reveal';
import { SWAP } from '@/d3/motion/tokens';
import { Screen } from '../../layout/Screen';
import { EmptyState, ErrorState, SkelList } from '../../ui/Blocks';
import { useLoad } from '../../ui/Kit';
import { useDidi, useTickets } from '../../store';
import o from '../operator/Operator.module.css';
import { TicketCard } from './parts';

/** My Tickets (O&M): Open holds pending and in-progress tickets. */
export default function Tickets() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'resolved' ? 'resolved' : 'open';
  const all = useTickets();
  const tickets = useDidi((st) => st.demo.empty) ? [] : all;
  const load = useLoad('tickets');
  const list = tickets.filter((t) => t.status === tab);
  return (
    <Screen title="My tickets" variant="masthead" tabRoot kicker="O&M" deck="Complaints assigned to you by Kisani Urjaa.">
      <div className={o.list}>
        <div className={o.tabs}>
          <SectionTabs label="Ticket status" value={tab} onChange={(v) => setParams(v === 'open' ? {} : { tab: v }, { replace: true })} items={(['open', 'resolved'] as const).map((x) => ({ value: x, label: x === 'open' ? 'Open' : 'Resolved', count: tickets.filter((t) => t.status === x).length }))} />
        </div>
        {load.status === 'loading' ? (
          <SkelList count={3} thumb={0} />
        ) : load.status === 'error' ? (
          <ErrorState error={load.error} onRetry={load.retry} />
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={tab} {...SWAP}>
              {list.length ? (
                <Cascade className={o.cards}>
                  {list.map((t) => (
                    <Rise key={t.id}>
                      <TicketCard t={t} />
                    </Rise>
                  ))}
                </Cascade>
              ) : (
                <EmptyState animation="records" title={tab === 'open' ? 'No open tickets' : 'No resolved tickets'} body={tab === 'open' ? 'New tickets assigned to you appear here.' : 'Tickets you resolve are kept here.'} compact />
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </Screen>
  );
}
