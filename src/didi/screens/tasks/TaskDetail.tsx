import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { AlertTriangle, CalendarPlus, ChevronRight, ClipboardList, Clock, Info, PenLine, Plus, RotateCcw, Send, ShieldCheck } from 'lucide-react';
import { formatDate, formatDateTime } from '@/lib/format';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { Note, StatusTag } from '../../ui/Blocks';
import { Section } from '../../ui/Kit';
import { didi, useDidi } from '../../store';
import { STATUS_EXPLAIN, actionsFor, graceEnds, lastReview, openDraft, taskType } from '../../data/tasks';
import { EVENT_LABEL, EVENT_TONE } from '../../data/events';
import { to } from '../../paths';
import { SubmitSheet } from './SubmitSheet';
import { TaskFacts, TaskHead } from './TaskHead';
import s from './Tasks.module.css';

/**
 * Task details, as in the live apps. One action at a time: add progress (or
 * create an event, for a Kisani Didi's event tasks), then submit what was
 * saved. The Farm Manager's saved progress stays editable until then.
 */
export default function TaskDetail() {
  const { id = '' } = useParams();
  const task = useDidi((st) => st.tasks.find((t) => t.id === id));
  const allEvents = useDidi((st) => st.events);
  const [submitting, setSubmitting] = useState(false);
  if (!task) return <Navigate to={to('/tasks')} replace />;

  const fm = task.owner === 'farm-manager';
  const act = actionsFor(task);
  const draft = openDraft(task);
  const review = lastReview(task);
  const waiting = task.status === 'in_review' || task.status === 'resubmitted';
  const sent = [...task.submissions].reverse().find((x) => x.kind === 'review');
  const events = allEvents.filter((e) => e.taskId === task.id).sort((a, b) => b.date.localeCompare(a.date));
  const form = `/tasks/${task.id}/progress`;
  const last = task.submissions[task.submissions.length - 1];

  const footer = act.createEvent ? (
    <Button size="lg" block icon={<CalendarPlus aria-hidden />} to={`/tasks/${task.id}/events/new`}>
      Create event
    </Button>
  ) : act.submit ? (
    <div className="fj3-stack" style={{ ['--gap' as string]: '8px' }}>
      <Button size="lg" block icon={<Send aria-hidden />} onClick={() => setSubmitting(true)}>
        Submit for approval
      </Button>
      <Button size="lg" block variant="secondary" icon={fm ? <PenLine aria-hidden /> : <Plus aria-hidden />} to={form}>
        {fm ? 'Edit progress' : 'Add progress'}
      </Button>
    </div>
  ) : act.addProgress ? (
    <Button size="lg" block icon={<Plus aria-hidden />} to={form}>
      Add progress
    </Button>
  ) : act.resubmit ? (
    <Button size="lg" block icon={<RotateCcw aria-hidden />} to={form}>
      Resubmit
    </Button>
  ) : act.reopen ? (
    <Button size="lg" block icon={<RotateCcw aria-hidden />} to={form}>
      Reopen and add progress
    </Button>
  ) : undefined;

  return (
    <Screen title="Task details" backTo="/tasks" footer={footer}>
      <div className={s.detail}>
        <TaskHead task={task} />
        <TaskFacts task={task} />
        {(waiting || task.status === 'approved' || task.status === 'lapsed') ? null : <p className={s.explain}>{fm && act.submit ? 'You can change your progress until you submit it.' : act.createEvent ? 'Create events for this task and invite farmers to them.' : STATUS_EXPLAIN[task.status]}</p>}

        {task.status === 'rejected' && review && (
          <Note tone="danger" icon={<AlertTriangle aria-hidden />} title="Rejected · returned for changes">
            “{review.adminComment}” — {task.assignedBy}
            {review.reviewedAt ? `, ${formatDate(review.reviewedAt, 'short')}` : ''}
          </Note>
        )}
        {waiting && (
          <Note tone="warning" icon={<Clock aria-hidden />} title={task.status === 'resubmitted' ? 'Resubmitted · waiting for review' : 'Waiting for review'}>
            {sent ? `Sent ${formatDateTime(sent.at)}. ` : ''}You’ll get a notification when Kisani Urjaa reviews it. You can’t change it meanwhile.
          </Note>
        )}
        {task.status === 'approved' && review && (
          <Note tone="success" icon={<ShieldCheck aria-hidden />} title={review.score !== undefined ? `Approved · score ${review.score} / 10` : 'Approved'}>
            {review.adminComment}
          </Note>
        )}
        {task.status === 'lapsed' && (
          <Note tone="neutral" icon={<Clock aria-hidden />} title={`Lapsed on ${formatDate(task.dueOn, 'medium')}`}>
            {act.reopen
              ? `You can still add progress and submit it until ${formatDate(graceEnds(task), 'medium')}.`
              : fm
                ? 'The 7-day grace period has expired. You can no longer add progress or submit this task.'
                : 'The due date passed before this task was submitted. It can’t be changed now.'}
          </Note>
        )}
        {task.reopenedOn && task.status === 'in_progress' && (
          <Note tone="info" icon={<RotateCcw aria-hidden />} title={`Reopened on ${formatDate(task.reopenedOn, 'medium')}`}>
            Submit it by {formatDate(graceEnds(task), 'medium')}, when its grace period ends.
          </Note>
        )}
        {task.adminNote && (
          <Note tone="info" icon={<Info aria-hidden />} title="Note from Kisani Urjaa">
            {task.adminNote}
          </Note>
        )}

        {taskType(task) === 'event' && events.length > 0 && (
          <Section title="Event details" id="ted">
            <ul className={s.eventList}>
              {events.map((e) => (
                <li key={e.id}>
                  <Link to={to(`/tasks/${task.id}/events/${e.id}`)} className={s.eventRow}>
                    <span>
                      <strong>{e.title}</strong>
                      <small>{formatDate(`${e.date}T00:00`, 'medium')}</small>
                    </span>
                    <StatusTag tone={EVENT_TONE[e.status]}>{EVENT_LABEL[e.status]}</StatusTag>
                    <ChevronRight aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {last && (
          <Section title="Progress" id="ph">
            <Link to={to(`/tasks/${task.id}/history`)} className={s.historyLink}>
              <ClipboardList aria-hidden />
              <span>
                <strong>Progress details</strong>
                <small>
                  {task.submissions.length} {task.submissions.length === 1 ? 'update' : 'updates'} · last {formatDate(last.at, 'short')}
                </small>
              </span>
            </Link>
          </Section>
        )}
      </div>
      <SubmitSheet task={task} done={draft?.count ?? task.done} open={submitting} onClose={() => setSubmitting(false)} onSubmit={() => didi.submitSaved(task.id)} />
    </Screen>
  );
}
