import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { AlertTriangle, RotateCcw, Save } from 'lucide-react';
import { Counter } from '@/d3/ui/Controls';
import { TextArea } from '@/d3/ui/Field';
import { useToast } from '@/d3/ui/Toast';
import { Screen } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState, Note } from '../../ui/Blocks';
import { didi, useDidi } from '../../store';
import { STATUS_LABEL, actionsFor, lastReview, openDraft, type Proof } from '../../data/tasks';
import { useNav } from '../../nav';
import { to } from '../../paths';
import { ProofPicker } from './ProofPicker';
import { SubmitSheet } from './SubmitSheet';
import { TaskHead } from './TaskHead';
import s from './Tasks.module.css';

/**
 * Add progress, as in the live apps: photos and videos, target completed and
 * notes, all required, then Save progress. Submitting for approval happens on
 * the task's page. A rejected task is reworked and sent again from here.
 */
export default function AddProgress() {
  const { id = '' } = useParams();
  const task = useDidi((st) => st.tasks.find((t) => t.id === id));
  const nav = useNav();
  const toast = useToast();
  const fm = task?.owner === 'farm-manager';
  const act = task && actionsFor(task);
  const [start] = useState(() => {
    // The Farm Manager's saved progress opens again for editing. A rejected task is counted afresh.
    const draft = fm && task ? openDraft(task) : undefined;
    const again = task?.status === 'rejected';
    const before = again ? 0 : draft ? (task!.submissions[task!.submissions.length - 2]?.count ?? 0) : task?.done ?? 0;
    return { draft, again, before, value: again ? task!.done : draft ? draft.count - before : 0 };
  });
  const [value, setValue] = useState(start.value);
  const [note, setNote] = useState(start.draft?.note ?? '');
  const [proofs, setProofs] = useState<Proof[]>(start.draft?.proofs ?? []);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  if (!task || !act) return <Navigate to={to('/tasks')} replace />;

  if (!act.addProgress && !act.resubmit && !act.reopen && !confirm)
    return (
      <Screen title="Add progress" backTo={`/tasks/${task.id}`}>
        <EmptyState animation="records" title="Progress can’t be added now" body={`This task is ${STATUS_LABEL[task.status].toLowerCase()}.`} action={<Button to={`/tasks/${task.id}`}>Back to task</Button>} />
      </Screen>
    );

  const review = lastReview(task);
  const room = Math.max(0, task.target - start.before);
  const done = start.before + value;
  const ready = proofs.length > 0 && note.trim() !== '' && (value > 0 || room === 0);
  const title = start.again ? 'Resubmit task' : start.draft && !act.reopen ? 'Edit progress' : 'Add progress';

  const save = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 600));
    (fm ? didi.saveDraft : didi.saveProgress)(task.id, done, note.trim(), proofs);
    toast({ message: act.reopen ? 'Task reopened and progress saved' : 'Progress saved', tone: 'success', carry: true });
    nav(`/tasks/${task.id}`, { replace: true });
  };

  const uploads = (
    <section key="up" aria-labelledby="up-h">
      <h3 className={s.fieldLabel} id="up-h">
        Upload photos &amp; videos (max 5) <span className={s.req}>*</span>
      </h3>
      <p className={s.fieldHint}>JPG, PNG or MP4, up to 30 MB each.</p>
      <ProofPicker value={proofs} onChange={setProofs} />
    </section>
  );
  const target = (
    <section key="tc" aria-labelledby="tc-h">
      <h3 className={s.fieldLabel} id="tc-h">
        Target completed <span className={s.req}>*</span>
      </h3>
      <div className={s.counterRow}>
        <span>
          <strong className="didi-num">
            {done} of {task.target} {task.unit}
          </strong>
        </span>
        <Counter value={value} onChange={setValue} label={task.unit} max={room} />
      </div>
      <p className={s.remaining}>
        Remaining target: {room - value} out of {task.target}
      </p>
    </section>
  );
  const notes = (
    <section key="no">
      <TextArea label={start.again ? 'What did you change?' : 'Add notes'} required placeholder="Add note details" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
    </section>
  );

  return (
    <Screen
      title={title}
      backTo={`/tasks/${task.id}`}
      footer={
        start.again ? (
          <Button size="lg" block icon={<RotateCcw aria-hidden />} onClick={() => setConfirm(true)} disabled={!ready}>
            Resubmit
          </Button>
        ) : (
          <Button size="lg" block icon={<Save aria-hidden />} onClick={save} loading={busy} disabled={!ready}>
            Save progress
          </Button>
        )
      }
    >
      <div className={`${s.detail} ${s.formDetail}`}>
        <TaskHead task={task} />
        {start.again && review?.adminComment && (
          <Note tone="danger" icon={<AlertTriangle aria-hidden />} title="What to fix">
            “{review.adminComment}”
          </Note>
        )}
        {/* The two live apps ask for these in a different order. */}
        {fm ? [notes, target, uploads] : [uploads, target, notes]}
      </div>
      <SubmitSheet task={task} done={done} again open={confirm} onClose={() => setConfirm(false)} onSubmit={() => didi.submitForReview(task.id, done, note.trim(), proofs)} />
    </Screen>
  );
}
