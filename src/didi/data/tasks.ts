import { daysFromNow } from './dates';

export type TaskStatus = 'pending' | 'in_progress' | 'in_review' | 'approved' | 'rejected' | 'resubmitted' | 'lapsed' | 'removed';
export type TaskTab = 'pending' | 'progress' | 'closed';

export const TASK_TABS: { value: TaskTab; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'progress', label: 'In progress' },
  { value: 'closed', label: 'Closed' },
];

export const STATUS_LABEL: Record<TaskStatus, string> = {
  pending: 'Pending',
  in_progress: 'In progress',
  in_review: 'In review',
  approved: 'Approved',
  rejected: 'Rejected',
  resubmitted: 'Resubmitted',
  lapsed: 'Lapsed',
  removed: 'Removed',
};

export const STATUS_TONE: Record<TaskStatus, 'neutral' | 'info' | 'warning' | 'success' | 'danger'> = {
  pending: 'neutral',
  in_progress: 'info',
  in_review: 'warning',
  approved: 'success',
  rejected: 'danger',
  resubmitted: 'warning',
  lapsed: 'danger',
  removed: 'neutral',
};

/** One line on what the status means for the Didi. */
export const STATUS_EXPLAIN: Record<TaskStatus, string> = {
  pending: 'Assigned to you. Add progress when you begin the work.',
  in_progress: 'Add progress as you go, then submit it for approval.',
  in_review: 'Submitted. Kisani Urjaa is reviewing your work.',
  approved: 'Approved by Kisani Urjaa. This task is closed.',
  rejected: 'Returned for changes. Fix it and resubmit.',
  resubmitted: 'Resubmitted. Kisani Urjaa is reviewing it again.',
  lapsed: 'Closed without approval.',
  removed: 'Kisani Urjaa removed this task. There’s nothing left to do.',
};

/**
 * Which tab a status belongs to. Rejected, in-review and resubmitted tasks stay in
 * In progress until Kisani Urjaa closes them; approved and lapsed ones are Closed.
 */
export function tabOf(status: TaskStatus): TaskTab {
  if (status === 'pending') return 'pending';
  if (status === 'approved' || status === 'lapsed' || status === 'removed') return 'closed';
  return 'progress';
}

/** Days after the due date in which a Farm Manager can still finish a lapsed task. */
export const GRACE_DAYS = 7;
export const graceEnds = (t: Pick<Task, 'dueOn'>): Date => {
  const d = new Date(t.dueOn);
  d.setDate(d.getDate() + GRACE_DAYS);
  return d;
};

export interface TaskActions {
  addProgress: boolean;
  /** Event tasks: progress comes from the events created for them. */
  createEvent: boolean;
  /** There is saved progress to send for approval. */
  submit: boolean;
  resubmit: boolean;
  /** A lapsed task still in its grace period: adding progress opens it again. */
  reopen: boolean;
}

/** What can be done with a task now. Nothing else is offered. */
export function actionsFor(t: Pick<Task, 'status' | 'owner' | 'type' | 'category' | 'dueOn' | 'submissions'>, now = new Date()): TaskActions {
  const open = t.status === 'pending' || t.status === 'in_progress';
  const event = taskType(t) === 'event';
  return {
    addProgress: open && !event,
    createEvent: open && event,
    submit: t.status === 'in_progress' && !!openDraft(t),
    resubmit: t.status === 'rejected',
    reopen: t.status === 'lapsed' && t.owner === 'farm-manager' && now <= graceEnds(t),
  };
}

export interface Proof {
  id: string;
  kind: 'photo' | 'video' | 'file';
  name: string;
  /** Data URL for photos picked on this device; sample proofs use a photo slot. */
  url?: string;
  slot?: string;
  size?: number;
}

export interface Submission {
  id: string;
  at: string;
  /** Target units reported in this submission. */
  count: number;
  note: string;
  proofs: Proof[];
  kind: 'progress' | 'review';
  outcome?: 'approved' | 'rejected';
  /** A submission sent again after a rejection. */
  resubmission?: boolean;
  score?: number;
  adminComment?: string;
  reviewedAt?: string;
}

export interface Task {
  id: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  /** Task (ongoing work) or Event (a meeting, camp or session on a date). Defaults from the category. */
  type?: TaskType;
  assignedBy: string;
  assignedOn: string;
  dueOn: string;
  /** The most the task can pay, in rupees (Kisani Didi tasks). */
  amount?: number;
  /** When Kisani Urjaa removed the task. */
  removedOn?: string;
  target: number;
  unit: string;
  done: number;
  status: TaskStatus;
  submissions: Submission[];
  draftNote?: string;
  /** Instructions from Kisani Urjaa shown with the task. */
  adminNote?: string;
  /** Whose task it is. Tasks without it are the Kisani Didi's. */
  owner?: 'farm-manager';
  /** When a lapsed task was opened again by adding progress in its grace period. */
  reopenedOn?: string;
}

/** Saved progress that hasn't been submitted yet: it can still be changed. */
export function openDraft(t: Pick<Task, 'submissions'>): Submission | undefined {
  const last = t.submissions[t.submissions.length - 1];
  return last?.kind === 'progress' ? last : undefined;
}

const ADMIN = 'Kisani Urjaa field team';

export const SAMPLE_TASKS: Task[] = [
  {
    id: 'T-2620',
    amount: 1000,
    title: 'Residue management sessions',
    summary: 'Hold sessions on clearing straw without burning it, in your villages.',
    description: 'Hold sessions on clearing straw without burning it, in your villages.',
    category: 'Events',
    assignedBy: ADMIN,
    assignedOn: daysFromNow(-1, 10),
    dueOn: daysFromNow(12, 18),
    target: 3,
    unit: 'events',
    done: 0,
    status: 'pending',
    submissions: [],
  },
  {
    id: 'T-2605',
    amount: 1200,
    title: 'Rabi awareness camps',
    summary: 'Hold camps on rabi crop care and invite farmers from nearby villages.',
    description: 'Hold camps on rabi crop care and invite farmers from nearby villages.',
    category: 'Events',
    assignedBy: ADMIN,
    assignedOn: daysFromNow(-9, 10),
    dueOn: daysFromNow(8, 18),
    target: 2,
    unit: 'events',
    done: 0,
    status: 'in_progress',
    submissions: [],
  },
  {
    id: 'T-2611',
    amount: 1000,
    title: 'Register new farmers in Mehkar',
    summary: 'Add farmers from Mehkar to the app with their personal details and land.',
    description: 'Visit Mehkar and register farmers who have not joined Kisani Urjaa yet. For each farmer, add personal details, address and at least one land record. Take a photo of the farmer at the visit as proof.',
    category: 'Farmer onboarding',
    assignedBy: ADMIN,
    assignedOn: daysFromNow(-1, 9),
    dueOn: daysFromNow(9, 18),
    target: 10,
    unit: 'farmers',
    done: 0,
    status: 'pending',
    submissions: [],
  },
  {
    id: 'T-2612',
    amount: 900,
    title: 'Geo-tag rabi wheat plots',
    summary: 'Walk the boundary of each wheat plot and capture its geo-tag.',
    description: 'Geo-tag the wheat plots registered for Rabi 2026–27 in the Ratanpur cluster. Walk the boundary with the farmer and capture each corner. Upload a photo of the plot with the farmer.',
    category: 'Land geo-tagging',
    assignedBy: ADMIN,
    assignedOn: daysFromNow(0, 8, 30),
    dueOn: daysFromNow(5, 18),
    target: 6,
    unit: 'plots',
    done: 0,
    status: 'pending',
    submissions: [],
    adminNote: 'Capture at least four corner points per plot. Skip plots that are already geo-tagged.',
  },
  {
    id: 'T-2598',
    amount: 750,
    title: 'Straw clearing follow-up calls',
    summary: 'Call farmers whose paddy straw was baled and note their feedback.',
    description: 'Call every farmer whose paddy straw was cleared this month. Ask whether the field was left clean and note any problems. Upload a short note or file listing who you reached.',
    category: 'Farmer follow-up',
    assignedBy: ADMIN,
    assignedOn: daysFromNow(-6, 10),
    dueOn: daysFromNow(2, 18),
    target: 15,
    unit: 'calls',
    done: 9,
    status: 'in_progress',
    submissions: [{ id: 's1', at: daysFromNow(-2, 17, 20), count: 9, note: 'Reached 9 farmers in Ratanpur and Dhad. Two asked for baling again next season.', proofs: [{ id: 'p1', kind: 'file', name: 'call-list-ratanpur.pdf', size: 184_000 }], kind: 'progress' }],
  },
  {
    id: 'T-2590',
    amount: 1500,
    title: 'Soil health camp turnout',
    summary: 'Bring farmers to the soil testing camp in Chikhli and record attendance.',
    description: 'Invite farmers from Chikhli and Amdapur to the soil health camp. Record how many attended and upload photos from the camp.',
    category: 'Events',
    assignedBy: ADMIN,
    assignedOn: daysFromNow(-12, 10),
    dueOn: daysFromNow(-1, 18),
    target: 25,
    unit: 'farmers',
    done: 25,
    status: 'in_review',
    submissions: [
      { id: 's1', at: daysFromNow(-5, 16), count: 14, note: 'First batch of invitations done.', proofs: [], kind: 'progress' },
      { id: 's2', at: daysFromNow(-1, 15, 40), count: 25, note: '25 farmers attended. Photos of the registration desk and session attached.', proofs: [{ id: 'p1', kind: 'photo', name: 'camp-session.jpg', slot: 'kisani-farmer-training' }, { id: 'p2', kind: 'photo', name: 'camp-crowd.jpg', slot: 'kisani-samriddhi-session' }], kind: 'review' },
    ],
  },
  {
    id: 'T-2584',
    amount: 600,
    title: 'Profile photos for Lonar farmers',
    summary: 'Add a clear profile photo for each registered farmer in Lonar.',
    description: 'Add a clear, front-facing profile photo for each farmer registered in Lonar. Photos must be taken in daylight.',
    adminNote: 'Face the farmer towards the light. No caps or sunglasses.',
    category: 'Farmer onboarding',
    assignedBy: ADMIN,
    assignedOn: daysFromNow(-14, 10),
    dueOn: daysFromNow(3, 18),
    target: 8,
    unit: 'photos',
    done: 8,
    status: 'rejected',
    submissions: [{ id: 's1', at: daysFromNow(-3, 12), count: 8, note: 'All 8 photos added.', proofs: [{ id: 'p1', kind: 'photo', name: 'lonar-visit.jpg', slot: 'kisani-field-farmers' }], kind: 'review', outcome: 'rejected', score: 4, adminComment: 'Three photos are too dark to recognise the farmer. Please retake them in daylight and resubmit.', reviewedAt: daysFromNow(-1, 11) }],
  },
  {
    id: 'T-2576',
    amount: 800,
    title: 'Residue-free field photos',
    summary: 'Photograph fields after straw clearing to show they were left clean.',
    description: 'Visit fields where straw was cleared this season and photograph each one, with the farmer, showing the field is clean. One photo per field.',
    category: 'Field verification',
    assignedBy: ADMIN,
    assignedOn: daysFromNow(-16, 10),
    dueOn: daysFromNow(4, 18),
    target: 12,
    unit: 'fields',
    done: 12,
    status: 'resubmitted',
    submissions: [
      { id: 's1', at: daysFromNow(-9, 16, 10), count: 7, note: 'Seven fields in Ratanpur photographed.', proofs: [{ id: 'p1', kind: 'photo', name: 'ratanpur-field.jpg', slot: 'kisani-paddy-green' }], kind: 'progress' },
      { id: 's2', at: daysFromNow(-6, 17, 30), count: 12, note: 'All 12 fields done.', proofs: [{ id: 'p1', kind: 'photo', name: 'dhad-field.jpg', slot: 'kisani-field-farmers' }], kind: 'review', outcome: 'rejected', score: 5, adminComment: 'Two photos do not show the farmer. Add photos with the farmer present for fields 4 and 9.', reviewedAt: daysFromNow(-4, 12) },
      { id: 's3', at: daysFromNow(-2, 15, 5), count: 12, note: 'Retook fields 4 and 9 with the farmers present.', proofs: [{ id: 'p1', kind: 'photo', name: 'field-4.jpg', slot: 'kisani-field-farmers' }, { id: 'p2', kind: 'video', name: 'field-9-walk.mp4', size: 6_400_000 }], kind: 'review', resubmission: true },
    ],
  },
  {
    id: 'T-2561',
    amount: 1500,
    title: 'Samriddhi awareness meeting',
    summary: 'Host the Samriddhi meeting in Ratanpur and share photos.',
    description: 'Host the Samriddhi awareness meeting in Ratanpur. Upload photos of the meeting and the attendance count.',
    category: 'Events',
    assignedBy: ADMIN,
    assignedOn: daysFromNow(-30, 10),
    dueOn: daysFromNow(-18, 18),
    target: 40,
    unit: 'farmers',
    done: 46,
    status: 'approved',
    submissions: [{ id: 's1', at: daysFromNow(-19, 17), count: 46, note: '46 farmers attended, 12 of them women farmers.', proofs: [{ id: 'p1', kind: 'photo', name: 'samriddhi-stage.jpg', slot: 'kisani-samriddhi-session' }, { id: 'p2', kind: 'photo', name: 'award.jpg', slot: 'kisani-team-award' }], kind: 'review', outcome: 'approved', score: 9, adminComment: 'Well organised. Good turnout of women farmers.', reviewedAt: daysFromNow(-17, 10) }],
  },
  {
    id: 'T-2547',
    amount: 1000,
    title: 'Kharif crop survey',
    summary: 'Record the kharif crop on every registered plot.',
    description: 'Record the crop sown on each registered plot for Kharif 2026, with the sowing date.',
    category: 'Crop survey',
    assignedBy: ADMIN,
    assignedOn: daysFromNow(-60, 10),
    dueOn: daysFromNow(-40, 18),
    target: 20,
    unit: 'plots',
    done: 20,
    status: 'approved',
    submissions: [{ id: 's1', at: daysFromNow(-41, 16), count: 20, note: 'All 20 plots recorded.', proofs: [{ id: 'p1', kind: 'photo', name: 'paddy.jpg', slot: 'kisani-paddy-green' }], kind: 'review', outcome: 'approved', score: 8, adminComment: 'Complete. Thank you.', reviewedAt: daysFromNow(-39, 10) }],
  },
  {
    id: 'T-2533',
    amount: 500,
    title: 'Collect bank details',
    summary: 'Add bank details for farmers who have none on file.',
    description: 'Collect and add bank account details for farmers who have none on file.',
    category: 'Farmer onboarding',
    assignedBy: ADMIN,
    assignedOn: daysFromNow(-45, 10),
    dueOn: daysFromNow(-25, 18),
    target: 6,
    unit: 'farmers',
    done: 3,
    status: 'lapsed',
    submissions: [{ id: 's1', at: daysFromNow(-28, 15), count: 3, note: 'Three farmers added. Others were away for the harvest.', proofs: [], kind: 'progress' }],
  },
  {
    id: 'T-2519',
    amount: 400,
    title: 'Seed trial photos',
    summary: 'Photograph the seed trial plots in Dhad.',
    description: 'Photograph the seed trial plots in Dhad.',
    category: 'Field verification',
    assignedBy: ADMIN,
    assignedOn: daysFromNow(-33, 10),
    dueOn: daysFromNow(-20, 18),
    removedOn: daysFromNow(-28, 12),
    target: 4,
    unit: 'plots',
    done: 0,
    status: 'removed',
    submissions: [],
  },
];

/** The Farm Manager's own tasks: every status, and lapsed both inside and past the grace period. Tasks only, no events. */
export const FM_TASKS: Task[] = [
  {
    id: 'T-3107',
    title: 'Visit Kisani Didis in Chikhli',
    summary: 'Meet each Kisani Didi in Chikhli and review her open tasks.',
    category: 'Team visits',
    assignedOn: daysFromNow(-1, 9),
    dueOn: daysFromNow(6, 18),
    target: 5,
    unit: 'visits',
    done: 0,
    status: 'pending',
    submissions: [],
  },
  {
    id: 'T-3104',
    title: 'Verify new farmer profiles',
    summary: 'Check the details of farmers added this month and verify them.',
    category: 'Farmer verification',
    assignedOn: daysFromNow(-5, 10),
    dueOn: daysFromNow(4, 18),
    target: 20,
    unit: 'farmers',
    done: 12,
    status: 'in_progress',
    submissions: [{ id: 's1', at: daysFromNow(-1, 16, 30), count: 12, note: '12 profiles checked in Ratanpur and Dhad. Eight left in Sakegaon.', proofs: [{ id: 'p1', kind: 'photo', name: 'ratanpur-visit.jpg', slot: 'kisani-field-farmers' }], kind: 'progress' }],
  },
  {
    id: 'T-3099',
    title: 'Straw clearing site checks',
    summary: 'Visit booked fields before the baler arrives and confirm access.',
    category: 'Field verification',
    assignedOn: daysFromNow(-10, 10),
    dueOn: daysFromNow(1, 18),
    target: 8,
    unit: 'fields',
    done: 8,
    status: 'in_review',
    submissions: [{ id: 's1', at: daysFromNow(-1, 15, 10), count: 8, note: 'All eight fields checked. Road access is clear at each one.', proofs: [{ id: 'p1', kind: 'photo', name: 'field-access.jpg', slot: 'kisani-paddy-green' }], kind: 'review' }],
  },
  {
    id: 'T-3092',
    title: 'Land boundary audit',
    summary: 'Compare geo-fenced boundaries with the field and report differences.',
    category: 'Field verification',
    assignedOn: daysFromNow(-13, 10),
    dueOn: daysFromNow(3, 18),
    target: 10,
    unit: 'plots',
    done: 10,
    status: 'rejected',
    submissions: [{ id: 's1', at: daysFromNow(-3, 12), count: 10, note: 'Audit done for 10 plots.', proofs: [{ id: 'p1', kind: 'photo', name: 'plot-corner.jpg', slot: 'kisani-paddy-green' }], kind: 'review', outcome: 'rejected', score: 5, adminComment: 'Plots 3 and 7 have no photo of the boundary. Add them and resubmit.', reviewedAt: daysFromNow(-1, 11) }],
  },
  {
    id: 'T-3085',
    title: 'Rabi crop records check',
    summary: 'Check the rabi crop on file against what is sown in the field.',
    category: 'Crop survey',
    assignedOn: daysFromNow(-18, 10),
    dueOn: daysFromNow(5, 18),
    target: 15,
    unit: 'plots',
    done: 15,
    status: 'resubmitted',
    submissions: [
      { id: 's1', at: daysFromNow(-7, 17), count: 15, note: 'All 15 plots checked.', proofs: [], kind: 'review', outcome: 'rejected', score: 6, adminComment: 'Add photos for the plots where the crop did not match.', reviewedAt: daysFromNow(-5, 12) },
      { id: 's2', at: daysFromNow(-2, 14, 20), count: 15, note: 'Photos added for the three plots that did not match.', proofs: [{ id: 'p1', kind: 'photo', name: 'wheat-plot.jpg', slot: 'kisani-field-farmers' }], kind: 'review', resubmission: true },
    ],
  },
  {
    id: 'T-3071',
    title: 'Kisani Didi onboarding support',
    summary: 'Help new Kisani Didis complete their profile and first tasks.',
    category: 'Team support',
    assignedOn: daysFromNow(-40, 10),
    dueOn: daysFromNow(-22, 18),
    target: 3,
    unit: 'Kisani Didis',
    done: 3,
    status: 'approved',
    submissions: [{ id: 's1', at: daysFromNow(-24, 16), count: 3, note: 'All three have complete profiles.', proofs: [{ id: 'p1', kind: 'photo', name: 'team-training.jpg', slot: 'kisani-farmer-training' }], kind: 'review', outcome: 'approved', score: 9, adminComment: 'Good support to the new team.', reviewedAt: daysFromNow(-21, 10) }],
  },
  {
    id: 'T-3078',
    title: 'Operator route planning',
    summary: 'Agree the baler route for Dhad and Sakegaon with the operators.',
    category: 'Team support',
    assignedOn: daysFromNow(-15, 10),
    dueOn: daysFromNow(-3, 18),
    target: 4,
    unit: 'routes',
    done: 2,
    status: 'lapsed',
    submissions: [{ id: 's1', at: daysFromNow(-6, 15), count: 2, note: 'Two routes agreed for Dhad.', proofs: [{ id: 'p1', kind: 'photo', name: 'route-meeting.jpg', slot: 'kisani-farmer-training' }], kind: 'progress' }],
  },
  {
    id: 'T-3066',
    title: 'Baler demand survey in Mehkar',
    summary: 'Ask farmers in Mehkar when they will need the baler this season.',
    category: 'Farmer follow-up',
    assignedOn: daysFromNow(-35, 10),
    dueOn: daysFromNow(-9, 18),
    target: 25,
    unit: 'farmers',
    done: 11,
    status: 'lapsed',
    submissions: [{ id: 's1', at: daysFromNow(-12, 15), count: 11, note: 'Eleven farmers answered. The rest were harvesting.', proofs: [], kind: 'progress' }],
  },
].map((t) => ({ ...t, description: t.summary, assignedBy: ADMIN, owner: 'farm-manager' }) as Task);

/** The date Kisani Urjaa approved the task, if it did. */
export function completedOn(t: Task): string | undefined {
  return [...t.submissions].reverse().find((x) => x.outcome === 'approved')?.reviewedAt;
}

/** The latest score Kisani Urjaa gave, if any. */
export function scoreOf(t: Task): number | undefined {
  return [...t.submissions].reverse().find((x) => x.score !== undefined)?.score;
}

/** The latest reviewed submission (approved or rejected). */
export function lastReview(t: Task): Submission | undefined {
  return [...t.submissions].reverse().find((x) => x.outcome);
}

export const progressOf = (t: Pick<Task, 'done' | 'target'>) => (t.target ? Math.min(100, Math.round((t.done / t.target) * 100)) : 0);

export function tasksIn(tasks: Task[], tab: TaskTab): Task[] {
  const list = tasks.filter((t) => tabOf(t.status) === tab);
  return tab === 'closed' ? list.sort((a, b) => b.dueOn.localeCompare(a.dueOn)) : list.sort((a, b) => a.dueOn.localeCompare(b.dueOn));
}

export type TaskType = 'task' | 'event';
export const TASK_TYPE_LABEL: Record<TaskType, string> = { task: 'Task', event: 'Event' };
/** Task or Event: as set by Kisani Urjaa, else events are the tasks filed under Events. */
export const taskType = (t: Pick<Task, 'type' | 'category'>): TaskType => t.type ?? (t.category === 'Events' ? 'event' : 'task');
