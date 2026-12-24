import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { formatDate } from '@/lib/format';
import { TextArea } from '@/d3/ui/Field';
import { Sheet } from '@/d3/ui/Sheet';
import { useToast } from '@/d3/ui/Toast';
import { Button } from '../../ui/Button';
import { DateField } from '../../ui/DateField';
import { didi } from '../../store';
import { isoDay } from '../../data/dates';
import type { Task } from '../../data/tasks';
import s from './Tasks.module.css';

/** Farm Manager: opens a lapsed task again. Needs a new due date and a reason; work already done is kept. */
export function ReopenSheet({ task, open, onClose }: { task: Task; open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [due, setDue] = useState('');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<{ due?: string; reason?: string }>({});
  useEffect(() => {
    if (open) (setDue(''), setReason(''), setErr({}));
  }, [open]);
  const reopen = () => {
    const e = { due: due ? undefined : 'Pick a new due date.', reason: reason.trim() ? undefined : 'Add a reason for reopening.' };
    setErr(e);
    if (e.due || e.reason) return;
    didi.reopenTask(task.id, due, reason.trim());
    onClose();
    toast({ message: `Task reopened. Due ${formatDate(`${due}T00:00`, 'medium')}.`, tone: 'success' });
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      kicker={task.id}
      title="Reopen task"
      footer={
        <div className="fj3-stack" style={{ ['--gap' as string]: '8px' }}>
          <Button size="lg" block icon={<RotateCcw aria-hidden />} onClick={reopen}>
            Reopen task
          </Button>
          <Button size="lg" block variant="ghost" onClick={onClose}>
            Not now
          </Button>
        </div>
      }
    >
      <div className={s.reopen}>
        <p>
          This task lapsed on {formatDate(task.dueOn, 'medium')} with {task.done} of {task.target} {task.unit} done. Your progress is kept.
        </p>
        <DateField label="New due date" required value={due} min={isoDay(new Date())} onChange={(v) => (setDue(v), setErr((x) => ({ ...x, due: undefined })))} error={err.due} />
        <TextArea label="Reason" required placeholder="Why does it need more time?" maxLength={200} value={reason} onChange={(e) => (setReason(e.target.value), setErr((x) => ({ ...x, reason: undefined })))} error={err.reason} />
      </div>
    </Sheet>
  );
}
