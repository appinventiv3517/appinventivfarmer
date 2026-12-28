import { useState } from 'react';
import { SearchBox } from '@/d3/ui/SearchBox';
import { Screen, PageTitle } from '../../layout/Screen';
import { Accordion, EmptyState } from '../../ui/Blocks';
import { Button } from '../../ui/Button';
import { LANGUAGE_CATALOG } from '@/services/store';
import { useAccount } from '../../store';
import s from './Profile.module.css';

const FAQS = [
  { q: 'How do I start a task?', a: 'Open My tasks, choose a task in Pending and tap Add progress. Once you save, it moves to In progress. When the work is done, submit it for approval. For an event task, tap Create event instead.' },
  { q: 'A task was rejected. What now?', a: 'Open the task to read the rejection reason, then tap Resubmit. Fix what was asked, add new photos or videos if needed, and resubmit it for approval.' },
  { q: 'Where do I see bookings?', a: 'Home → Bookings, or Profile → Bookings. You get a notification, with the booking number, whenever Kisani Urjaa approves, rejects or cancels a booking.' },
  { q: 'How do I verify a farmer?', a: 'Open an unverified farmer and tap Verify now. Choose how you verified them, Physical verification (in person) or Telephonic verification (by phone), add remarks if needed (up to 500 characters) and tap Submit. The farmer is marked Verified with the method, date and your name.' },
  { q: 'What counts as proof?', a: 'A clear photo, or a short video that shows the work, such as a photo of the farmer at the visit. Each photo or video can be up to 30 MB, and you can add up to 5.' },
  { q: 'My task was rejected. What now?', a: 'Open the task to read the reviewer’s comment, fix what they asked for, add new proof and tap Resubmit.' },
  { q: 'I forgot to check out. What happens?', a: 'You’ll see a notification. If your times are wrong, contact support with the date.' },
  { q: 'My QR code won’t scan.', a: 'Turn up your screen brightness and hold the phone steady. You can also read out your Partner ID, shown under the code.' },
  { q: 'How do I mark attendance?', a: 'Tap Check in on Home or Attendance, take a selfie and let the app capture your location. Do the same with Check out when you finish.' },
  { q: 'When are payments credited?', a: 'Kisani Urjaa makes and records payments. Each one shows as Pending until the transfer is confirmed. For a question, contact support with the reference number.' },
  { q: 'How is the leaderboard decided?', a: 'Kisani Urjaa sets points from reviewed tasks. The app shows the ranks it receives.' },
];

/** The general questions from the live app, for the Farm Operator and Farm Manager. */
const general = (work: string, support: string) => [
  { q: 'What is the purpose of Kisani Partner?', a: `Kisani Partner is the app for Kisani Urjaa’s field partners. It keeps your ${work} in one place.` },
  { q: 'How does Kisani Partner support field staff?', a: `${support}, and raise a complaint when something goes wrong.` },
  { q: 'Do I need to pay to use the app?', a: 'No. Kisani Urjaa’s field partners use the app free of charge.' },
  { q: 'What languages are supported?', a: `You can choose ${LANGUAGE_CATALOG.map((l) => l.english).join(', ')} in Profile → Change language. Screens not yet translated stay in English.` },
  { q: 'How do I report a problem?', a: 'Go to Profile → My complaints and tap Raise a complaint. Choose the issue type, add the details and photos, then follow its status there.' },
];
const from = (re: RegExp) => FAQS.filter((f) => re.test(f.q));

/** The Farm Operator works on bookings, not on tasks, farmers or payouts. */
const OP_FAQS = [
  ...general('bookings, field work and attendance', 'You see the bookings assigned to you, check in and out at the field, record the work you did'),
  { q: 'How do I start work on a booking?', a: 'Open the booking from Home or Bookings and tap Proceed to check-in. When you’re at the field, tap Check in. The booking moves to In progress.' },
  { q: 'How do I record the work I did?', a: 'Open the booking and tap Proceed to check-out. Choose the process, enter the hours, acres and fuel, add photos if you have them, then tap Save progress & check out.' },
  { q: 'I couldn’t finish the field in one day.', a: 'Enter the acres you worked and check out. The rest stays open. Check in again on your next visit.' },
  { q: 'When is a booking completed?', a: 'When every process assigned to you covers all of the booked land.' },
  ...from(/^(I forgot|My QR|How do I mark)/),
];

/** O&M handles tickets: the same general questions, without raising complaints. */
const OM_FAQS = [
  ...general('tickets', '').slice(0, 4).map((f, i) => (i === 1 ? { ...f, a: 'You see the tickets assigned to you, contact the person who raised each one, find the place on a map, and record how you fixed it.' } : f)),
  { q: 'How do I work on a ticket?', a: 'Open the ticket from Home or My Tickets and tap Start working. It moves to In progress.' },
  { q: 'How do I close a ticket?', a: 'When the work is done, open the ticket and tap Mark as resolved. Write what you did, add photos or videos if you have them, and tap Submit. The admin is notified.' },
  { q: 'How long do I have to resolve a ticket?', a: 'Resolve it within 24 hours of getting it. The due date is on the ticket.' },
];

/** MTCC only marks attendance. */
const MTCC_FAQS = [
  ...general('attendance', '').slice(0, 4).map((f, i) => (i === 1 ? { ...f, a: 'You mark your attendance from your site, and see which days are approved.' } : f)),
  { q: 'How do I mark attendance?', a: 'Open Attendance, choose your work type, share your location and take a selfie, then tap Check in. For a designated location, also add the fuel meter photo and KM reading. Check out the same way when you finish.' },
  { q: 'Why is my attendance Pending?', a: 'Kisani Urjaa checks each day. It shows Pending until it is approved, then Present.' },
  { q: 'What does Not marked mean?', a: 'It counts the working days this month with no attendance.' },
  ...from(/^I forgot/),
];

/** The Farm Manager has tasks, bookings and Kisani Didis, but no events, payouts or leaderboard. */
const FM_FAQS = [
  ...general('farmers, Kisani Didis, bookings and tasks', 'You follow your farmers and Kisani Didis, create bookings, record progress on your tasks'),
  { q: 'How do I add progress to a task?', a: 'Open My Tasks, choose the task and tap Add progress. You can change what you saved until you submit it for approval.' },
  { q: 'My task lapsed. Can I still finish it?', a: 'Yes, for 7 days after the due date. Open the task and tap Reopen and add progress. After that it is closed.' },
  { q: 'How do I create a booking?', a: 'Open Bookings and tap New booking. Select the Kisani Didi and farmer, then the land, crop, area, date and slot. Kisani Urjaa approves it.' },
  { q: 'How do I mark attendance?', a: 'Tap Check in on Home or Attendance. Choose your work type, take a selfie, share your location, and add the fuel meter photo and KM reading. Tap Check out when you finish.' },
  ...from(/^(A task was|What counts|I forgot)/),
];

export default function Faqs() {
  const faqs = { 'kisani-didi': FAQS, 'farm-manager': FM_FAQS, 'farm-operator': OP_FAQS, om: OM_FAQS, mtcc: MTCC_FAQS }[useAccount()];
  const [q, setQ] = useState('');
  const list = faqs.filter((f) => `${f.q} ${f.a}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Screen title="FAQs" backTo="/profile">
      <PageTitle title="FAQs" deck="Answers to common questions." />
      <div className={s.sub}>
        <div className={s.gutter}>
          <SearchBox value={q} onChange={setQ} placeholder="Search questions" />
        </div>
        <div className={`${s.gutter} ${s.faqs}`}>
          {list.length ? list.map((f, i) => (
            <Accordion key={f.q} title={f.q} defaultOpen={i === 0 && !q}>
              <p className={s.answer}>{f.a}</p>
            </Accordion>
          )) : <EmptyState animation="search" title="No matching questions" action={<Button variant="secondary" to="/profile/contact">Contact us</Button>} compact />}
        </div>
      </div>
    </Screen>
  );
}
