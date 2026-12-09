import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CalendarDays, CheckCheck, Circle, CircleDot, ClipboardList, Package, Tractor, UserRound } from 'lucide-react';
import type { AppNotification, NotificationCategory } from '@/types';
import { api } from '@/services/api';
import { useQuery } from '@/services/query';
import { actions, useStore } from '@/services/store';
import { diffDays } from '@/lib/dates';
import { formatRelative } from '@/lib/format';
import { Screen, PageTitle } from '../../layout/Screen';
import { Chip, ChipRow } from '../../ui/Controls';
import { EmptyState, ErrorState, SkelList, StaleNote } from '../../ui/Blocks';
import { useToast } from '../../ui/Toast';
import { useNav } from '../../nav';
import s from './Notifications.module.css';

const ICON: Record<NotificationCategory, typeof Bell> = { booking: Tractor, order: Package, event: CalendarDays, form: ClipboardList, account: UserRound };
const LABEL: Record<NotificationCategory, string> = { booking: 'Bookings', order: 'Orders', event: 'Events', form: 'Records', account: 'Account' };
type Filter = 'all' | 'unread' | NotificationCategory;
const FILTERS: Filter[] = ['all', 'unread', 'order', 'booking', 'event', 'form'];

/**
 * Notifications in the Kisani Didi app's style: a category icon on each
 * card, read and unread, and two groups, Today and Earlier.
 */
export default function Notifications() {
  const nav = useNav();
  const toast = useToast();
  const unread = useStore((st) => st.unreadNotifications);
  const deviceCount = useStore((st) => st.deviceNotifications.length);
  const q = useQuery(`notifications:${deviceCount}`, () => api.listNotifications());
  const [filter, setFilter] = useState<Filter>('all');
  const all = q.data ?? [];
  const list = all.filter((n) => (filter === 'all' ? true : filter === 'unread' ? unread.includes(n.id) : n.category === filter));
  const isToday = (n: AppNotification) => diffDays(new Date(n.createdAt), new Date()) === 0;
  const hasUnread = all.some((n) => unread.includes(n.id));

  const markAll = () => {
    const prev = actions.markAllRead();
    toast({ message: 'All marked as read', tone: 'success', action: { label: 'Undo', onClick: () => actions.restoreUnread(prev) } });
  };
  const open = (n: AppNotification) => {
    actions.markRead(n.id);
    if (n.link) nav(n.link);
  };

  const group = (title: string, items: AppNotification[]) =>
    items.length > 0 && (
      <section className={s.group} aria-label={title}>
        <h2 className={s.groupTitle}>{title}</h2>
        <ul className={s.list}>
          <AnimatePresence initial={false}>
            {items.map((n) => {
              const Icon = ICON[n.category];
              const isNew = unread.includes(n.id);
              return (
                <motion.li key={n.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className={`${s.item} ${isNew ? s.unread : ''}`}>
                  <button type="button" className={s.main} onClick={() => open(n)}>
                    <span className={`${s.icon} ${s[`c_${n.category}`]}`}>
                      <Icon aria-hidden />
                    </span>
                    <span className={s.text}>
                      <span className={s.meta}>
                        {LABEL[n.category]} · {formatRelative(n.createdAt)}
                      </span>
                      <strong>
                        {isNew && <span className="sr-only">New: </span>}
                        {n.title}
                      </strong>
                      <span className={s.body}>{n.body}</span>
                    </span>
                  </button>
                  <button type="button" className={s.toggle} onClick={() => (isNew ? actions.markRead(n.id) : actions.markUnread(n.id))} aria-label={isNew ? 'Mark as read' : 'Mark as unread'}>
                    {isNew ? <CircleDot aria-hidden /> : <Circle aria-hidden />}
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </section>
    );

  return (
    <Screen
      title="Notifications"
      backTo="/home"
      actions={
        hasUnread && (
          <button type="button" className={s.markAll} onClick={markAll}>
            <CheckCheck aria-hidden /> Mark all read
          </button>
        )
      }
    >
      <PageTitle title="Notifications" />
      {q.status === 'success' && all.length > 0 && (
        <ChipRow label="Show" className={s.chips}>
          {FILTERS.filter((f) => f === 'all' || f === 'unread' || all.some((n) => n.category === f)).map((f) => (
            <Chip key={f} selected={filter === f} onClick={() => setFilter(f)}>
              {f === 'all' ? 'All' : f === 'unread' ? 'Unread' : LABEL[f]}
            </Chip>
          ))}
        </ChipRow>
      )}
      <StaleNote error={q.data ? q.error : undefined} />
      <div className={s.page}>
        {q.status === 'loading' && (
          <div className="fj3-gutter">
            <SkelList count={5} thumb={44} />
          </div>
        )}
        {q.status === 'error' && (
          <div className="fj3-gutter">
            <ErrorState error={q.error} onRetry={q.refetch} />
          </div>
        )}
        {q.status === 'success' &&
          (list.length === 0 ? (
            <EmptyState animation="bell" title={filter === 'unread' ? 'No unread notifications' : 'Nothing here'} body="Updates about orders, bookings, events and season records will appear here." compact />
          ) : (
            <motion.div key={filter} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
              {group('Today', list.filter(isToday))}
              {group('Earlier', list.filter((n) => !isToday(n)))}
            </motion.div>
          ))}
      </div>
    </Screen>
  );
}
