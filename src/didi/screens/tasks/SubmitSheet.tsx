import { useState } from 'react';
import { Send } from 'lucide-react';
import { Sheet } from '@/d3/ui/Sheet';
import { Button } from '../../ui/Button';
import { SuccessMark } from '../../ui/SuccessMark';
import { useNav, useReturn } from '../../nav';
import type { Task } from '../../data/tasks';
import s from './Tasks.module.css';

/** Asks before work goes to Kisani Urjaa, then confirms it was sent. */
export function SubmitSheet({ task, done, again, open, onClose, onSubmit }: { task: Task; done: number; again?: boolean; open: boolean; onClose: () => void; onSubmit: () => void }) {
  const nav = useNav();
  const goBack = useReturn();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const submit = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 900));
    onSubmit();
    setBusy(false);
    setSent(true);
  };
  const close = () => {
    if (busy) return;
    // Resubmitting happens on the form; submitting saved progress, on the task's own page.
    if (sent && again) goBack(`/tasks/${task.id}`);
    setSent(false);
    onClose();
  };
  return (
    <Sheet
      open={open}
      onClose={close}
      variant="dialog"
      icon={sent ? undefined : <Send aria-hidden />}
      tone={sent ? 'success' : 'neutral'}
      title={sent ? (again ? 'Resubmitted' : 'Submitted for approval') : again ? 'Resubmit for approval?' : 'Submit for approval?'}
      description={sent ? 'Kisani Urjaa will review it. You’ll get a notification with the result.' : `You’re reporting ${done} of ${task.target} ${task.unit}. You can’t change it while it’s in review.`}
      footer={
        <div className="fj3-stack" style={{ ['--gap' as string]: '8px' }}>
          {sent && (
            <div className={s.sentMark}>
              <SuccessMark size={72} label="Sent" />
            </div>
          )}
          <Button block onClick={sent ? close : submit} loading={busy}>
            {sent ? 'View task' : again ? 'Resubmit' : 'Submit'}
          </Button>
          <Button block variant="ghost" onClick={sent ? () => nav('/tasks?tab=progress', { replace: true }) : close} disabled={busy}>
            {sent ? 'Back to my tasks' : 'Not yet'}
          </Button>
        </div>
      }
    />
  );
}
