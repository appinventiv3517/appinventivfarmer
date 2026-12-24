import type { ReactNode } from 'react';
import { CalendarClock, CalendarDays, CalendarPlus, ChartColumn, ClipboardList, IndianRupee, Target } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';
import { StatusTag } from '../../ui/Blocks';
import { Bar } from '../../ui/Kit';
import { STATUS_LABEL, STATUS_TONE, TASK_TYPE_LABEL, progressOf, scoreOf, taskType, type Task } from '../../data/tasks';
import s from './Tasks.module.css';

/** The task at the top of its screens. A Kisani Didi also sees Task or Event and the progress bar; the Farm Manager has tasks only. */
export function TaskHead({ task }: { task: Task }) {
  const fm = task.owner === 'farm-manager';
  const type = taskType(task);
  const pct = progressOf(task);
  return (
    <div className={s.headCard}>
      <div className={s.headTop}>
        {fm ? (
          <span className={s.category}>{task.id}</span>
        ) : (
          <span className={`${s.typeBadge} ${type === 'event' ? s.typeEvent : ''}`}>
            {type === 'event' ? <CalendarDays aria-hidden /> : <ClipboardList aria-hidden />}
            {TASK_TYPE_LABEL[type]}
          </span>
        )}
        <StatusTag tone={STATUS_TONE[task.status]}>{STATUS_LABEL[task.status]}</StatusTag>
      </div>
      <h2>{task.title}</h2>
      <p>{task.summary}</p>
      {!fm && (
        <div className={s.headProgress}>
          <span>
            Progress <strong className="didi-num">{pct}%</strong>
          </span>
          <Bar value={pct} label={`${pct}% of target`} tone={task.status === 'approved' ? 'green' : 'clay'} />
        </div>
      )}
    </div>
  );
}

function Tile({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div>
      <span className={s.factIcon} aria-hidden>
        {icon}
      </span>
      <dt>{label}</dt>
      <dd className="didi-num">{children}</dd>
    </div>
  );
}

/** Due and assigned dates, score, target completed and, for a Kisani Didi, the amount. */
export function TaskFacts({ task }: { task: Task }) {
  return (
    <dl className={s.facts}>
      <Tile icon={<CalendarClock />} label="Due date">
        {formatDate(task.dueOn, 'medium')}
      </Tile>
      <Tile icon={<CalendarPlus />} label="Assigned date">
        {formatDate(task.assignedOn, 'medium')}
      </Tile>
      <Tile icon={<ChartColumn />} label="Score">
        {scoreOf(task) ?? 0}/10
      </Tile>
      <Tile icon={<Target />} label="Target completed">
        {task.done}/{task.target}
      </Tile>
      {task.amount !== undefined && (
        <Tile icon={<IndianRupee />} label="Amount up to">
          {formatCurrency(task.amount)}
        </Tile>
      )}
    </dl>
  );
}
