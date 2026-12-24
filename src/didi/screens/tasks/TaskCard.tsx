import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CalendarCheck2, CalendarClock, CalendarDays, CalendarPlus, ChevronRight, ClipboardList, Send } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { TAP } from '@/d3/motion/tokens';
import { StatusTag } from '../../ui/Blocks';
import { Bar } from '../../ui/Kit';
import { STATUS_LABEL, STATUS_TONE, TASK_TYPE_LABEL, completedOn, progressOf, scoreOf, tabOf, taskType, type Task } from '../../data/tasks';
import { dayDiff } from '../../data/dates';
import { to } from '../../paths';
import s from './Tasks.module.css';

/** "Due today", "Due in 3 days", "2 days overdue", or the date. */
export function dueLabel(iso: string): string {
  const d = dayDiff(iso);
  if (d === 0) return 'Due today';
  if (d === 1) return 'Due tomorrow';
  if (d > 1 && d <= 14) return `Due in ${d} days`;
  if (d < 0 && d >= -14) return `${-d} day${d === -1 ? '' : 's'} overdue`;
  return `Due ${formatDate(iso, 'short')}`;
}

export function TaskCard({ task }: { task: Task }) {
  const pct = progressOf(task);
  const type = taskType(task);
  const fm = task.owner === 'farm-manager';
  const score = scoreOf(task);
  const closed = tabOf(task.status) === 'closed';
  const d = dayDiff(task.dueOn);
  const waiting = task.status === 'in_review' || task.status === 'resubmitted';
  const late = !closed && !waiting && d <= 2;
  const done = completedOn(task);
  const sentOn = waiting ? [...task.submissions].reverse().find((x) => x.kind === 'review')?.at : undefined;
  // The Farm Manager's live list is short: title, due date and status. Target and score are added on request.
  if (fm)
    return (
      <motion.div whileTap={TAP}>
        <Link to={to(`/tasks/${task.id}`)} className={s.card}>
          <span className={s.cardTop}>
            <strong className={s.title}>{task.title}</strong>
            <StatusTag tone={STATUS_TONE[task.status]}>{STATUS_LABEL[task.status]}</StatusTag>
          </span>
          <span className={s.targets}>
            <span>
              Target completed{' '}
              <strong>
                {task.done}/{task.target} {task.unit}
              </strong>
            </span>
            <span>
              Score <strong>{score ?? 0}/10</strong>
            </span>
          </span>
          <span className={s.dates}>
            <span>
              <CalendarClock aria-hidden /> Due date {formatDate(task.dueOn, 'medium')}
            </span>
            <ChevronRight aria-hidden className={s.chev} />
          </span>
        </Link>
      </motion.div>
    );
  return (
    <motion.div whileTap={TAP}>
      <Link to={to(`/tasks/${task.id}`)} className={s.card}>
        <span className={s.cardTop}>
          <span className={s.typeRow}>
            <span className={`${s.typeBadge} ${type === 'event' ? s.typeEvent : ''}`}>
              {type === 'event' ? <CalendarDays aria-hidden /> : <ClipboardList aria-hidden />}
              {TASK_TYPE_LABEL[type]}
            </span>
            {!(type === 'event' && task.category === 'Events') && <span className={s.category}>{task.category}</span>}
          </span>
          <StatusTag tone={STATUS_TONE[task.status]}>{STATUS_LABEL[task.status]}</StatusTag>
        </span>
        <strong className={s.title}>{task.title}</strong>
        <span className={s.summary}>{task.summary}</span>
        <span className={s.progressRow}>
          <Bar value={pct} label={`${pct}% done`} tone={task.status === 'approved' ? 'green' : task.status === 'rejected' || task.status === 'lapsed' ? 'warn' : 'clay'} />
          <span className={s.pct}>
            {task.done}/{task.target} {task.unit}
          </span>
        </span>
        <span className={s.dates}>
          <span>
            <CalendarPlus aria-hidden /> Assigned {formatDate(task.assignedOn, 'short')}
          </span>
          <span className={late ? s.late : ''}>
            <CalendarClock aria-hidden /> {task.status === 'lapsed' ? `Lapsed on ${formatDate(task.dueOn, 'short')}` : task.status === 'removed' ? `Removed on ${formatDate(task.removedOn ?? task.dueOn, 'short')}` : closed || waiting ? `Due ${formatDate(task.dueOn, 'short')}` : dueLabel(task.dueOn)}
          </span>
          {done && (
            <span className={s.doneOn}>
              <CalendarCheck2 aria-hidden /> Completed {formatDate(done, 'short')}
            </span>
          )}
          {sentOn && (
            <span>
              <Send aria-hidden /> {task.status === 'resubmitted' ? 'Resubmitted' : 'Submitted'} {formatDate(sentOn, 'short')}
            </span>
          )}
          <ChevronRight aria-hidden className={s.chev} />
        </span>
      </Link>
    </motion.div>
  );
}
