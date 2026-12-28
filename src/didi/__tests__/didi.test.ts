import { describe, expect, it } from 'vitest';
import { FARMERS, FARMER_FILTERS, NO_FARMER_FILTERS, completion, farmerById, filterFarmers } from '../data/farmers';
import { BOOKINGS, bookingById, filterBookings, slotRange } from '../data/bookings';
import { validateBank } from '../data/bank';
import { NOTIFICATIONS } from '../data/notifications';
import { didi, getDidi } from '../store';
import { SAMPLE_CYCLES, STEP_ORDER, isComplete, missing, nextStep, stepDef, submittedCount } from '../data/collection';
import { SAMPLE_TASKS, actionsFor, completedOn, taskType, lastReview, progressOf, scoreOf, tabOf, tasksIn, type TaskStatus } from '../data/tasks';
import { TRANSACTIONS, filterTxns, totals, txnYears } from '../data/money';
import { board } from '../data/leaderboard';
import { sampleAttendance, workedMinutes } from '../data/attendance';
import { isDidiPath, to } from '../paths';
import { didiQrText, qrMatrix } from '../lib/qr';

describe('Kisani Didi paths', () => {
  it('prefixes app paths with /didi', () => {
    expect(to('/tasks')).toBe('/didi/tasks');
    expect(to('/')).toBe('/didi');
    expect(to('/didi/home')).toBe('/didi/home');
    expect(isDidiPath('/didi/farmers/KU-F-10231')).toBe(true);
    expect(isDidiPath('/d3/home')).toBe(false);
  });
});

describe('tasks', () => {
  it('puts each status in the right tab', () => {
    expect(tabOf('pending')).toBe('pending');
    expect(tabOf('in_progress')).toBe('progress');
    expect(tabOf('in_review')).toBe('progress');
    expect(tabOf('rejected')).toBe('progress');
    expect(tabOf('resubmitted')).toBe('progress');
    expect(tabOf('approved')).toBe('closed');
    expect(tabOf('lapsed')).toBe('closed');
  });
  it('covers every status in the sample data', () => {
    const statuses = new Set(SAMPLE_TASKS.map((t) => t.status));
    expect([...statuses].sort()).toEqual(['approved', 'in_progress', 'in_review', 'lapsed', 'pending', 'rejected', 'removed', 'resubmitted']);
    expect(tasksIn(SAMPLE_TASKS, 'pending').length + tasksIn(SAMPLE_TASKS, 'progress').length + tasksIn(SAMPLE_TASKS, 'closed').length).toBe(SAMPLE_TASKS.length);
  });
  it('caps progress at 100%', () => {
    expect(progressOf({ done: 46, target: 40 })).toBe(100);
    expect(progressOf({ done: 9, target: 15 })).toBe(60);
  });
});

describe('farmers', () => {
  it('searches by name, ID, village and phone', () => {
    expect(filterFarmers(FARMERS, 'sunanda', 'all').map((f) => f.id)).toEqual(['KU-F-10244']);
    expect(filterFarmers(FARMERS, 'ku-f-10305', 'all')).toHaveLength(1);
    expect(filterFarmers(FARMERS, '10278', 'all')[0].name).toBe('Vitthal Shankar Bhise');
    expect(filterFarmers(FARMERS, 'lonar', 'all').every((f) => f.village === 'Lonar')).toBe(true);
    expect(filterFarmers(FARMERS, 'zzzz', 'all')).toHaveLength(0);
  });
  it('filters by profile completion', () => {
    expect(filterFarmers(FARMERS, '', 'complete').every((f) => completion(f) === 100)).toBe(true);
    expect(filterFarmers(FARMERS, '', 'incomplete').every((f) => completion(f) < 100)).toBe(true);
    expect(FARMER_FILTERS.map((x) => x.value)).toEqual(['all', 'incomplete', 'complete']);
  });
});

describe('my QR code', () => {
  it('holds the partner ID', () => {
    expect(didiQrText('KD00001')).toBe('kisaniurjaa:didi:KD00001');
  });
  it('draws a square code with the three finder patterns', () => {
    const m = qrMatrix(didiQrText('KD00001'));
    expect(m.length).toBe(25);
    m.forEach((row) => expect(row.length).toBe(25));
    const finderAt = (x: number, y: number) => [0, 6].every((d) => m[y][x + d] && m[y + d][x]) && m[y + 3][x + 3] && !m[y + 1][x + 1];
    expect(finderAt(0, 0) && finderAt(18, 0) && finderAt(0, 18)).toBe(true);
  });
  it('picks a larger version for longer text', () => {
    expect(qrMatrix('x'.repeat(100)).length).toBeGreaterThan(25);
  });
});

describe('transactions', () => {
  it('filters by status and range, newest first', () => {
    const all = filterTxns(TRANSACTIONS, 'all');
    const now = new Date('2026-12-08T12:00:00');
    expect(filterTxns(TRANSACTIONS, 'year', 2026, now).every((t) => new Date(t.date).getFullYear() === 2026)).toBe(true);
    const years = txnYears(TRANSACTIONS, now);
    expect(years[0]).toBe(2026);
    expect(years.reduce((n, y) => n + filterTxns(TRANSACTIONS, 'year', y, now).length, 0)).toBe(TRANSACTIONS.length);
    expect(all).toHaveLength(TRANSACTIONS.length);
    expect(all[0].date >= all[all.length - 1].date).toBe(true);
  });
  it('totals only what is listed', () => {
    const t = totals(TRANSACTIONS);
    expect(t.count).toBe(TRANSACTIONS.length);
    expect(t.credited).toBe(TRANSACTIONS.reduce((a, x) => a + x.amount, 0));
  });
});

describe('leaderboard and attendance', () => {
  it('always gives the Didi her own rank', () => {
    for (const scope of ['mandal', 'state', 'national'] as const)
      for (const period of ['month', 'all'] as const) {
        const { list, me } = board(scope, period);
        expect(me.rank).toBeGreaterThan(0);
        expect(list[0].rank).toBe(1);
        const listed = list.find((l) => l.me);
        if (listed) expect(listed.rank).toBe(me.rank);
        expect(list.every((l, i) => i === 0 || l.score <= list[i - 1].score)).toBe(true);
      }
  });
  it('keeps Sundays off and works out hours', () => {
    const days = sampleAttendance(new Date('2026-11-27T12:00:00'));
    expect(days.some((d) => new Date(`${d.date}T00:00`).getDay() === 0)).toBe(false);
    expect(workedMinutes({ date: '2026-11-20', in: '2026-11-20T09:00:00', out: '2026-11-20T17:30:00' })).toBe(510);
  });
});

describe('task journey', () => {
  it('offers only the actions each status allows', () => {
    const at = (status: TaskStatus, x = {}) => actionsFor({ status, category: 'Farmer follow-up', dueOn: new Date().toISOString(), submissions: [], ...x });
    const none = { addProgress: false, createEvent: false, submit: false, resubmit: false, reopen: false };
    const saved = [{ id: 's', at: '', count: 1, note: '', proofs: [], kind: 'progress' as const }];
    expect(at('pending')).toEqual({ ...none, addProgress: true });
    expect(at('in_progress')).toEqual({ ...none, addProgress: true });
    expect(at('in_progress', { submissions: saved })).toEqual({ ...none, addProgress: true, submit: true });
    expect(at('pending', { category: 'Events' })).toEqual({ ...none, createEvent: true });
    expect(at('rejected')).toEqual({ ...none, resubmit: true });
    for (const st of ['in_review', 'resubmitted', 'approved', 'lapsed', 'removed'] as const) expect(at(st)).toEqual(none);
  });

  it('moves a task through start, progress, review, rejection, resubmission and approval', () => {
    const id = 'T-2611';
    const get = () => getDidi().tasks.find((t) => t.id === id)!;
    expect(get().status).toBe('pending');
    didi.saveProgress(id, 4, 'Four farmers registered', [{ id: 'x', kind: 'photo', name: 'a.jpg' }]);
    expect(get().status).toBe('in_progress');
    expect(get().done).toBe(4);
    didi.submitForReview(id, 10, 'All ten done', []);
    expect(get().status).toBe('in_review');
    didi.reviewTask(id, 'rejected', 5, 'Two photos are missing');
    expect(get().status).toBe('rejected');
    expect(lastReview(get())?.adminComment).toBe('Two photos are missing');
    didi.saveProgress(id, 10, 'Retaking photos', []);
    expect(get().status).toBe('rejected');
    didi.submitForReview(id, 10, 'Photos added', []);
    expect(get().status).toBe('resubmitted');
    expect(get().submissions[get().submissions.length - 1].resubmission).toBe(true);
    didi.reviewTask(id, 'approved', 9, 'Good');
    expect(get().status).toBe('approved');
    expect(completedOn(get())).toBeTruthy();
    expect(scoreOf(get())).toBe(9);
    expect(tabOf(get().status)).toBe('closed');
  });
  it('has a sample task in every status', () => {
    const statuses = new Set(SAMPLE_TASKS.map((t) => t.status));
    for (const st of ['pending', 'in_progress', 'in_review', 'rejected', 'resubmitted', 'approved', 'lapsed']) expect(statuses.has(st as never)).toBe(true);
  });
});

describe('farmer verification', () => {
  it('filters by verification and registration date', () => {
    const verified = filterFarmers(FARMERS, '', { ...NO_FARMER_FILTERS, verify: 'verified' });
    expect(verified.length).toBeGreaterThan(0);
    expect(verified.every((f) => f.verification.status === 'verified')).toBe(true);
    const recent = filterFarmers(FARMERS, '', { ...NO_FARMER_FILTERS, from: '2026-01-01' });
    expect(recent.every((f) => f.registeredOn >= '2026-01-01')).toBe(true);
    expect(filterFarmers(FARMERS, 'lonar', NO_FARMER_FILTERS).every((f) => f.village === 'Lonar')).toBe(true);
    const two = filterFarmers(FARMERS, '', { ...NO_FARMER_FILTERS, villages: ['Lonar', 'Mehkar'] });
    expect(two.length).toBeGreaterThan(0);
    expect(two.every((f) => ['Lonar', 'Mehkar'].includes(f.village))).toBe(true);
    expect(new Set(two.map((f) => f.village)).size).toBe(2);
  });
  it('a Didi verifies a farmer in person or by phone, with remarks', () => {
    const id = 'KU-F-10278';
    expect(FARMERS.find((f) => f.id === id)!.verification.status).toBe('unverified');
    didi.verifyFarmer(id, 'Telephonic verification', 'Confirmed by phone');
    expect(getDidi().farmerVerify[id]).toMatchObject({ status: 'verified', method: 'Telephonic verification', remarks: 'Confirmed by phone' });
    expect(getDidi().farmerVerify[id].verifiedBy).toContain('(KD)');
  });
});

describe('bookings', () => {
  const name = (id: string) => farmerById(id)?.name ?? id;
  it('belong to farmers in the cluster', () => {
    expect(BOOKINGS.every((b) => !!farmerById(b.farmerId))).toBe(true);
  });
  it('search by booking ID or farmer name, and filter by status and date', () => {
    expect(filterBookings(BOOKINGS, '#4619', { status: 'all' }, name).map((b) => b.id)).toEqual(['4619']);
    expect(filterBookings(BOOKINGS, 'manisha', { status: 'all' }, name).every((b) => b.farmerId === 'KU-F-10283')).toBe(true);
    expect(filterBookings(BOOKINGS, '', { status: 'rejected' }, name).every((b) => b.status === 'rejected')).toBe(true);
    expect(filterBookings(BOOKINGS, '', { status: 'all', crops: ['Paddy'] }, name).every((b) => b.crop === 'Paddy')).toBe(true);
    expect(filterBookings(BOOKINGS, '', { status: 'all', crops: ['Paddy', 'Cotton'] }, name).every((b) => ['Paddy', 'Cotton'].includes(b.crop))).toBe(true);
    expect(filterBookings(BOOKINGS, '', { status: 'all', crops: ['Paddy'], farmerId: 'KU-F-10283' }, name).map((b) => b.id)).toEqual(['4619']);
    const r = filterBookings(BOOKINGS, '', { status: 'all', from: '2000-01-01', to: '2000-01-02' }, name);
    expect(r).toEqual([]);
  });
  it('notifications name the booking and open it', () => {
    const notes = NOTIFICATIONS.filter((n) => n.category === 'booking');
    expect(notes.length).toBeGreaterThanOrEqual(3);
    for (const n of notes) {
      const id = n.link!.split('/').pop()!;
      expect(bookingById(id)).toBeTruthy();
      expect(n.title).toContain(`#${id}`);
    }
  });
});

describe('farmer data collection', () => {
  const field = (step: string, key: string) => stepDef(step)!.sections.flatMap((x) => x.fields).find((f) => f.key === key)!;
  it('works out totals from what is entered', () => {
    const e = { hours: '6', days: '2', fuelPerHour: '4', fuelCostPerHour: '360', rent: '1800', maleCount: '2', maleWage: '45', lHours: '6', lDays: '2', other: '100' };
    expect(field('land_prep', 'prepTime').compute!(e, {})).toBe(12);
    expect(field('land_prep', 'fuel').compute!(e, {})).toBe(48);
    expect(field('land_prep', 'labourCost').compute!(e, {})).toBe(1080);
    expect(field('land_prep', 'total').compute!(e, {})).toBe(1800 + 4320 + 1080 + 100);
    expect(field('transport', 'tripFuel').compute!({ distance: '18', economy: '6', fuelCost: '92' }, {})).toBe(276);
    expect(field('intercultivation', 'das').compute!({ date: '2026-07-04' }, { sown: '2026-06-24' })).toBe(10);
    expect(field('nutrient', 'fertCost').compute!({}, {})).toBeNull();
  });
  it('lists required fields left empty', () => {
    expect(missing(stepDef('intercultivation')!, { date: '2026-07-01' })).toEqual(['Method adopted']);
    expect(missing(stepDef('sowing')!, { date: '2026-07-01', seedOrSapling: 'Seed' })).toEqual([]);
  });
  it('fills steps in order and completes a cycle', () => {
    const id = didi.startCycle('KU-F-10283', 'l1', [{ date: '2026-06-20', prepType: 'Ploughing' }]);
    const get = () => getDidi().collection.find((c) => c.id === id)!;
    expect(submittedCount(get())).toBe(1);
    expect(nextStep(get())).toBe('sowing');
    for (const k of STEP_ORDER.slice(1)) didi.saveStep(id, k, [{ date: '2026-07-01' }]);
    expect(isComplete(get())).toBe(true);
    expect(nextStep(get())).toBeUndefined();
    expect(get().no).toBe(1);
  });
  it('has sample cycles for Ram Prasad Yadav: one complete, one in progress', () => {
    const mine = SAMPLE_CYCLES.filter((c) => c.farmerId === 'KU-F-10231');
    expect(mine.map(isComplete)).toEqual([true, false]);
    expect(mine.every((c) => !!farmerById(c.farmerId)!.lands.find((l) => l.id === c.landId))).toBe(true);
  });
});

describe('even sizes (Kisani Didi build)', () => {
  it('rounds lengths and font shorthands to even whole pixels', async () => {
    const { evenFont, evenLengths } = await import('../../../scripts/postcss-even.mjs');
    expect(evenLengths('7px 13px 0 1px')).toBe('8px 14px 0 2px');
    expect(evenLengths('0.9375rem')).toBe('1rem');
    expect(evenFont('650 0.9375rem/1.25 var(--font)')).toBe('650 1rem/1.25rem var(--font)');
    expect(evenFont('720 1.625rem/1.15 var(--font)')).toBe('720 1.625rem/1.875rem var(--font)');
  });
});

describe('sign-up and profile setup', () => {
  it('fills state and districts from the pincode, and lists mandals and villages with Other', async () => {
    const { placeForPincode, mandalsOf, villagesOf, OTHER } = await import('../data/places');
    expect(placeForPincode('443001')).toEqual({ state: 'Maharashtra', districts: ['Buldhana'] });
    expect(placeForPincode('110001')).toBeNull();
    expect(placeForPincode('4430')).toBeNull();
    expect(mandalsOf('Buldhana')).toContain('Mehkar');
    expect(mandalsOf('Buldhana').at(-1)).toBe(OTHER);
    expect(villagesOf('Mehkar')).toContain('Mehkar');
    expect(villagesOf('Mehkar').at(-1)).toBe(OTHER);
  });
  it('creates an account at step 1 and saves each setup step', () => {
    didi.createAccount({ userId: 'RamPrasad', phone: '9876543210', passwordHash: 'h' });
    expect(getDidi().newAccount).toMatchObject({ userId: 'RamPrasad', step: 1 });
    didi.saveSetup({ step: 2 });
    didi.saveSetup({ step: 'submitted', submittedAt: '2026-11-30T10:00:00Z' });
    expect(getDidi().newAccount?.step).toBe('submitted');
    expect(getDidi().session.signedIn).toBe(false);
  });
});

describe('bank accounts', () => {
  const draft = { number: '50100234567890', holder: 'Sumita Kumari', bank: 'HDFC Bank', branch: 'Mehkar', ifsc: 'hdfc0001234' };
  it('checks each field and refuses a duplicate account', () => {
    const e = validateBank({ number: '12', holder: '', bank: '', branch: '', ifsc: 'ABC' }, getDidi().bankAccounts);
    expect(Object.keys(e).sort()).toEqual(['bank', 'branch', 'holder', 'ifsc', 'number']);
    expect(validateBank({ ...draft, ifsc: 'HDFC0001234' }, getDidi().bankAccounts)).toEqual({});
    expect(validateBank({ ...draft, number: getDidi().bankAccounts[0].number, ifsc: 'HDFC0001234' }, getDidi().bankAccounts).number).toMatch(/already/);
  });
  it('adds more than one account and keeps exactly one primary', () => {
    const before = getDidi().bankAccounts.length;
    const id = didi.addBankAccount(draft, false);
    let list = getDidi().bankAccounts;
    expect(list).toHaveLength(before + 1);
    expect(list.find((a) => a.id === id)).toMatchObject({ primary: false, ifsc: 'HDFC0001234' });
    didi.setPrimaryAccount(id);
    list = getDidi().bankAccounts;
    expect(list.filter((a) => a.primary).map((a) => a.id)).toEqual([id]);
    didi.removeBankAccount(id);
    expect(getDidi().bankAccounts).toHaveLength(before + 1);
  });
});

describe('booking details', () => {
  it('has a slot range, crop schedule and operator jobs', () => {
    const b = bookingById('4619')!;
    expect(slotRange(b)).toBe('9:00 AM – 12:00 PM');
    expect(b.sowingDate < b.harvestDate && b.harvestDate <= b.date).toBe(true);
    expect(b.operators).toHaveLength(2);
    expect(b.operators!.flatMap((o) => o.jobs.map((j) => j.name))).toEqual(['Slashing', 'Raking', 'Baling', 'Trolley']);
    expect(bookingById('4588')!.operators).toHaveLength(1);
    expect(bookingById('4575')!.status).toBe('expired');
  });
});

describe('task type', () => {
  it('marks event tasks as Event and the rest as Task', () => {
    const types = SAMPLE_TASKS.map((t) => [t.category, taskType(t)]);
    expect(types.filter(([c]) => c === 'Events').every(([, ty]) => ty === 'event')).toBe(true);
    expect(types.filter(([c]) => c !== 'Events').every(([, ty]) => ty === 'task')).toBe(true);
  });
});

describe('land geo-tagging', () => {
  it('sorts land into geo-fenced, geo-tagged and not geo-fenced, and filters by status and crop', async () => {
    const { landStatus, filterLands, NO_LAND_FILTER, polygonAcres } = await import('../data/lands');
    const lands = FARMERS.flatMap((f) => f.lands);
    const by = (st: string) => lands.filter((l) => landStatus(l) === st);
    expect(by('fenced').length).toBeGreaterThan(0);
    expect(by('tagged').length).toBeGreaterThan(0);
    expect(by('none').length).toBeGreaterThan(0);
    expect(filterLands(lands, { ...NO_LAND_FILTER, status: 'tagged' }).every((l) => l.geo && l.geo.points === 0)).toBe(true);
    expect(filterLands(lands, { status: 'all', crops: ['Paddy'] }).every((l) => l.crop?.name === 'Paddy')).toBe(true);
    expect(filterLands(lands, { status: 'all', crops: ['none'] }).every((l) => !l.crop)).toBe(true);
    // A 100 m × 100 m square is about 2.47 acres.
    expect(polygonAcres([[0, 0], [100, 0], [100, 100], [0, 100]])).toBeCloseTo(2.47, 2);
  });
  it('saves a pin and then a drawn boundary for a land', async () => {
    const { landStatus, withTag } = await import('../data/lands');
    const f = farmerById('KU-F-10262')!;
    const l = f.lands[0];
    expect(landStatus(l)).toBe('none');
    didi.tagLand(f.id, l.id, { lat: 20.1, lng: 76.1, shape: [] });
    expect(landStatus(withTag(l, getDidi().landTags[`${f.id}:${l.id}`]))).toBe('tagged');
    didi.tagLand(f.id, l.id, { lat: 20.1, lng: 76.1, shape: [[10, 10], [90, 10], [90, 90], [10, 90]], drawnAcres: 1.7 });
    const tagged = withTag(l, getDidi().landTags[`${f.id}:${l.id}`]);
    expect(landStatus(tagged)).toBe('fenced');
    expect(tagged.shape).toHaveLength(4);
    expect(getDidi().landTags[`${f.id}:${l.id}`].by).toContain('(KD)');
  });
});

describe('Farm Manager', () => {
  it('can finish a lapsed task for seven days, then not', async () => {
    const { FM_TASKS, actionsFor: act, taskType } = await import('../data/tasks');
    const lapsed = FM_TASKS.filter((t) => t.status === 'lapsed');
    expect(lapsed.map((t) => act(t).reopen)).toEqual([true, false]);
    expect(FM_TASKS.every((t) => taskType(t) === 'task')).toBe(true);
    expect(new Set(FM_TASKS.map((t) => t.status)).size).toBe(7);
  });

  it('keeps progress as one editable entry until it is submitted', async () => {
    const { didi, getDidi } = await import('../store');
    didi.resetAll();
    const task = () => getDidi().tasks.find((t) => t.id === 'T-3107')!;
    didi.saveDraft('T-3107', 2, 'First visits', []);
    expect(task().status).toBe('in_progress');
    didi.saveDraft('T-3107', 1, 'Corrected count', []);
    expect(task().submissions).toHaveLength(1);
    expect(task().done).toBe(1);
    didi.saveDraft('T-3107', 5, 'All done', []);
    didi.submitSaved('T-3107');
    expect(task().status).toBe('in_review');
    expect(task().submissions.map((x) => x.kind)).toEqual(['review']);
  });

  it('opens a lapsed task again when progress is added', async () => {
    const { didi, getDidi } = await import('../store');
    didi.resetAll();
    didi.saveDraft('T-3078', 3, 'One more route agreed', []);
    const t = getDidi().tasks.find((x) => x.id === 'T-3078')!;
    expect(t.status).toBe('in_progress');
    expect(t.done).toBe(3);
    expect(t.reopenedOn).toBeTruthy();
  });

  it('creates a booking that waits for approval', async () => {
    const { didi, getDidi } = await import('../store');
    const { bookingById: find } = await import('../data/bookings');
    didi.resetAll();
    const id = didi.createBooking({ farmerId: 'KU-F-10402', landName: 'Canal field', crop: 'Soybean', acres: 3, date: '2099-01-10', slot: '15:00', sowingDate: '2026-06-29', notes: '' });
    expect(find(id)).toMatchObject({ status: 'pending', requestedBy: 'Farm Manager', slotEnd: '18:00' });
    expect(getDidi().addedBookings).toHaveLength(1);
    didi.resetAll();
  });

  it('gets no payment notifications', async () => {
    const { FM_NOTIFICATIONS } = await import('../data/notifications');
    expect(FM_NOTIFICATIONS.some((n) => n.category === 'payment')).toBe(false);
  });

  it('filters events by status and date, and adds up total land from current areas', async () => {
    const { SAMPLE_EVENTS: ev, NO_EVENT_FILTER, filterEvents } = await import('../data/events');
    const { FARMERS, totalAcres } = await import('../data/farmers');
    expect(filterEvents(ev, { ...NO_EVENT_FILTER, status: 'completed' }).map((e) => e.id)).toEqual(['ev2']);
    expect(filterEvents(ev, { ...NO_EVENT_FILTER, from: '2000-01-01', to: '2000-01-02' })).toEqual([]);
    expect(totalAcres(FARMERS[0].lands)).toBe(3.8);
  });
});

describe('Kisani Didi events', () => {
  it('need 59 minutes of notice and an end after the start', async () => {
    const { eventTimeError } = await import('../data/events');
    const now = new Date('2026-12-25T01:50:00');
    expect(eventTimeError('2026-12-25', '02:30', '03:30', now)).toMatch(/at least 59 mins/);
    expect(eventTimeError('2026-12-25', '03:50', '03:50', now)).toMatch(/later than start/);
    expect(eventTimeError('2026-12-25', '03:50', '04:50', now)).toBeNull();
  });

  it('move their task to In progress, and can be cancelled', async () => {
    const { didi, getDidi } = await import('../store');
    didi.resetAll();
    const id = didi.createEvent({ taskId: 'T-2620', title: 'Session', date: '2099-01-10', start: '10:00', end: '11:00', villages: ['Ratanpur'], participants: ['KU-F-10231'], location: '' });
    expect(getDidi().tasks.find((t) => t.id === 'T-2620')!.status).toBe('in_progress');
    expect(getDidi().events[0]).toMatchObject({ id, status: 'upcoming' });
    didi.cancelEvent(id);
    expect(getDidi().events[0].status).toBe('cancelled');
    didi.resetAll();
  });
});

describe('Farm Operator', () => {
  const form = { process: 'Slashing' as const, already: false, hours: '2', acres: '1', fuel: '5', bales: '', tons: '' };

  it('has bookings that match the Kisani Didi’s where they share a number', async () => {
    const { SAMPLE_JOBS, OP_DEMO, jobStatus } = await import('../data/operator');
    const shared = SAMPLE_JOBS.filter((j) => BOOKINGS.some((b) => b.id === j.id));
    expect(shared.map((j) => j.id).sort()).toEqual(['4588', '4594', '4603', '4619']);
    for (const j of shared) {
      const b = bookingById(j.id)!;
      expect(b).toMatchObject({ farmerId: j.farmerId, landName: j.landName, crop: j.crop, acres: j.acres, date: j.date, slot: j.slot, slotEnd: j.slotEnd, dueDate: j.dueDate, sowingDate: j.sowingDate, harvestDate: j.harvestDate });
      expect(b.operators!.find((o) => o.phone === OP_DEMO.phone)!.jobs.map((x) => x.name)).toEqual(j.processes);
      expect(jobStatus(j) === 'completed').toBe(b.status === 'completed');
    }
    for (const j of SAMPLE_JOBS) expect(farmerById(j.farmerId)!.lands.find((l) => l.name === j.landName), j.id).toBeTruthy();
    expect(SAMPLE_JOBS.map(jobStatus)).toEqual(['in_progress', 'in_progress', 'pending', 'pending', 'cancel_requested', 'completed', 'completed']);
  });

  it('checks the work form', async () => {
    const { SAMPLE_JOBS, workErrors } = await import('../data/operator');
    const j = SAMPLE_JOBS.find((x) => x.id === '4619')!;
    expect(workErrors(j, form)).toEqual({});
    expect(workErrors(j, { ...form, hours: '' })).toEqual({ hours: '' });
    expect(workErrors(j, { ...form, acres: '4' }).acres).toMatch(/Only 3.5 acres are left/);
    expect(workErrors(j, { ...form, hours: '1.2.3' }).hours).toMatch(/number/);
    expect(Object.keys(workErrors(j, { ...form, process: 'Baling' }))).toEqual(['bales']);
    expect(workErrors(j, { ...form, already: true, hours: '', acres: '', fuel: '' })).toEqual({});
  });

  it('completes a booking once every process covers the land', async () => {
    const { jobStatus, processStatus, workProgress } = await import('../data/operator');
    didi.resetAll();
    const get = () => getDidi().jobs.find((x) => x.id === '4619')!;
    const work = (process: 'Slashing' | 'Raking', acres: number, already?: true) => {
      didi.checkInJob('4619');
      didi.checkInJob('4619');
      expect(get().visits.filter((v) => !v.out)).toHaveLength(1);
      didi.checkOutJob('4619', { process, acres, already, hours: 2, fuel: 5, photos: [] });
    };
    work('Slashing', 2);
    expect([processStatus(get(), 'Slashing'), processStatus(get(), 'Raking'), jobStatus(get()), workProgress(get())]).toEqual(['in_progress', 'pending', 'in_progress', 28]);
    work('Slashing', 1.5);
    expect(processStatus(get(), 'Slashing')).toBe('completed');
    work('Raking', 0, true);
    expect([jobStatus(get()), workProgress(get())]).toEqual(['completed', 100]);
    didi.resetAll();
  });

  it('keeps attendance, profile and password apart from the other roles', async () => {
    const { passwordHashOf } = await import('../store');
    const { accountForRole, DEMO_LOGIN } = await import('../data/accounts');
    didi.resetAll();
    const proof = { selfie: 's', lat: 1, lng: 1 };
    didi.signIn('kisani-didi');
    didi.checkIn('Ratanpur', proof);
    didi.signIn('farm-operator');
    didi.checkInFm('On designated', undefined, proof);
    didi.checkOut(proof);
    didi.saveProfile({ email: 'new@example.com' });
    didi.setPasswordHash('h', 'farm-operator');
    const s = getDidi();
    expect(s.attendance.map((d) => [d.account, !!d.out, d.workType])).toEqual([['kisani-didi', false, undefined], ['farm-operator', true, 'On designated']]);
    expect([s.opProfile.email, s.profile.email === 'new@example.com', passwordHashOf('kisani-didi'), passwordHashOf('farm-operator')]).toEqual(['new@example.com', false, null, 'h']);
    expect([accountForRole(undefined), accountForRole('farm-operator'), accountForRole('unknown')]).toEqual(['kisani-didi', 'farm-operator', null]);
    expect(new Set(Object.values(DEMO_LOGIN).map((l) => l.phone)).size).toBe(5);
    didi.resetAll();
  });
});

describe('Farm Operator complaints', () => {
  it('ask for what each issue type needs', async () => {
    const { EMPTY_COMPLAINT: e, MACHINERY, OTHER_ISSUE, canRaise } = await import('../data/complaints');
    expect(canRaise(e)).toBe(false);
    expect(canRaise({ ...e, type: 'Manpower' })).toBe(true);
    expect(canRaise({ ...e, type: OTHER_ISSUE, description: '  ' })).toBe(false);
    expect(canRaise({ ...e, type: OTHER_ISSUE, description: 'x' })).toBe(true);
    expect(canRaise({ ...e, type: MACHINERY, mandal: 'Chikhli' })).toBe(false);
    expect(canRaise({ ...e, type: MACHINERY, mandal: 'Shegaon', location: 'Shegaon' })).toBe(true);
  });

  it('are numbered, listed first, and filtered', async () => {
    const { EMPTY_COMPLAINT, NO_COMPLAINT_FILTER, filterComplaints, omIn } = await import('../data/complaints');
    didi.resetAll();
    didi.signIn('farm-operator');
    // Mandal and O&M were picked for machinery before the type was changed.
    const id = didi.raiseComplaint({ ...EMPTY_COMPLAINT, type: 'Manpower', mandal: 'Chikhli', omId: 'ONM00002' });
    expect(id).toBe('TKT0088');
    const all = getDidi().complaints;
    expect(filterComplaints(all, NO_COMPLAINT_FILTER)[0]).toMatchObject({ id, status: 'open', omId: undefined, mandal: undefined });
    expect(filterComplaints(all, { status: 'resolved', type: '' }).map((c) => c.id)).toEqual(['TKT0051', 'TKT0042']);
    expect(filterComplaints(all, { status: 'all', type: 'Manpower' })).toHaveLength(2);
    expect([omIn('Chikhli').length, omIn('Shegaon').length, omIn('').length]).toEqual([2, 0, 0]);
    didi.resetAll();
  });
});

describe('Farm Manager complaints', () => {
  it('are kept apart from the Farm Operator’s, with ticket numbers never repeated', async () => {
    const { EMPTY_COMPLAINT, omById } = await import('../data/complaints');
    const { FM_NOTIFICATIONS } = await import('../data/notifications');
    didi.resetAll();
    const s = getDidi();
    const ids = [...s.complaints, ...s.fmComplaints].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    didi.signIn('farm-manager');
    const a = didi.raiseComplaint({ ...EMPTY_COMPLAINT, type: 'Manpower' });
    didi.signIn('farm-operator');
    const b = didi.raiseComplaint({ ...EMPTY_COMPLAINT, type: 'Manpower' });
    expect([a, b]).toEqual(['TKT0088', 'TKT0089']);
    expect([getDidi().fmComplaints[0].id, getDidi().complaints[0].id]).toEqual([a, b]);
    // The assigned notification names the person on that complaint.
    const n = FM_NOTIFICATIONS.find((x) => x.category === 'complaint')!;
    const c = s.fmComplaints.find((x) => n.link === `/complaints/${x.id}`)!;
    expect(n.body).toContain(omById(c.omId)!.name);
    didi.resetAll();
  });
});

describe('O&M tickets', () => {
  it('are the complaints assigned to him, with who raised them', async () => {
    const { EMPTY_COMPLAINT, MACHINERY, OM_PEOPLE, omById, ticketStatus, ticketsFor, ticketDue, assignedAt } = await import('../data/complaints');
    const { OM_ACCOUNT, OM_DEMO } = await import('../data/om');
    didi.resetAll();
    const mine = () => ticketsFor(OM_DEMO.id, getDidi().complaints, getDidi().fmComplaints, getDidi().omTickets);
    expect(OM_PEOPLE.find((o) => o.id === OM_DEMO.id)).toMatchObject({ name: OM_ACCOUNT.name, phone: OM_ACCOUNT.phone });
    const count = (st: string) => mine().filter((x) => ticketStatus(x) === st).length;
    expect([mine().length, count('pending'), count('in_progress'), count('resolved')]).toEqual([7, 2, 1, 4]);
    expect(mine().every((x) => x.raisedBy.name && x.raisedBy.phone && (x.status === 'resolved') === !!x.resolution)).toBe(true);
    expect(new Date(ticketDue(mine()[0])).getTime() - new Date(assignedAt(mine()[0])).getTime()).toBe(86_400_000);
    // Complaints saved before the role existed still find their O&M person.
    expect(omById('OM00006')?.id).toBe(OM_DEMO.id);

    didi.signIn('farm-operator');
    const id = didi.raiseComplaint({ ...EMPTY_COMPLAINT, type: MACHINERY, mandal: 'Mehkar', omId: OM_DEMO.id, location: 'Mehkar' });
    expect(id).toBe('TKT0088');
    expect(mine()[0]).toMatchObject({ id, raisedBy: { name: 'Arpit Verma' } });
    didi.signIn('om');
    didi.startTicket(id);
    expect([ticketStatus(mine()[0]), getDidi().complaints[0].status]).toEqual(['in_progress', 'open']);
    didi.resolveTicket(id, { notes: 'Fixed', files: [] });
    expect([ticketStatus(mine()[0]), getDidi().complaints[0].status, getDidi().complaints[0].resolution?.notes]).toEqual(['resolved', 'resolved', 'Fixed']);
    didi.resolveTicket(id, { notes: 'Again', files: [] });
    expect(getDidi().complaints[0].resolution?.notes).toBe('Fixed');
    didi.resetAll();
  });
});

describe('MTCC attendance', () => {
  it('counts this month, with days nobody marked', async () => {
    const { monthCells, monthSummary, mtccAttendance, dayStatus } = await import('../data/mtcc');
    const now = new Date(2026, 11, 28, 12);
    const days = mtccAttendance(now);
    const s = monthSummary(days, now);
    // 1 to 28 December 2026 has 24 working days.
    expect(s.present + s.absent + s.pending + s.notMarked).toBe(24);
    expect(Math.min(s.present, s.absent, s.pending, s.notMarked)).toBeGreaterThan(0);
    expect(days.every((d) => (dayStatus(d) === 'absent') === !d.in)).toBe(true);
    expect(days.filter((d) => d.km !== undefined).every((d) => d.kmOut! > d.km! && d.workType === 'Designated location')).toBe(true);
    // The calendar shows the same counts; 1 December 2026 is a Tuesday.
    const { lead, cells } = monthCells(days, now);
    const n = (st: string) => cells.filter((c) => c.state === st).length;
    expect([lead, cells.length, n('present'), n('absent'), n('pending'), n('unmarked'), n('off'), n('future')]).toEqual([1, 31, s.present, s.absent, s.pending, s.notMarked, 4, 3]);
    expect(monthSummary([], new Date(2026, 11, 7, 12))).toEqual({ present: 0, absent: 0, pending: 0, notMarked: 6 });
  });

  it('is pending after check-in, with KM readings only when travelling', async () => {
    const { dayStatus, filterDays, needsKm, validKm } = await import('../data/mtcc');
    didi.resetAll();
    didi.signIn('mtcc');
    const proof = { selfie: 's', lat: 17.2, lng: 78.4 };
    didi.checkInMtcc('Designated location', { ...proof, km: 122622.1, fuelPhoto: 'f' });
    didi.checkOut({ ...proof, km: 122640.1 });
    const d = getDidi().attendance[0];
    expect(d).toMatchObject({ account: 'mtcc', workType: 'Designated location', km: 122622.1, kmOut: 122640.1, status: 'pending' });
    expect([dayStatus(d), filterDays([d], { status: 'present' }).length, filterDays([d], { status: 'all', from: d.date }).length]).toEqual(['pending', 0, 1]);
    expect([needsKm('At main office'), validKm('122622.1'), validKm('12.34'), validKm('')]).toEqual([false, true, false, false]);
    didi.resetAll();
  });
});
