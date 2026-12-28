import { Screen } from '../../layout/Screen';
import { EmptyState, SectionHead } from '../../ui/Blocks';
import { useDidi, useNotifications, useProfile } from '../../store';
import { isoDay } from '../../data/dates';
import { monthSummary } from '../../data/mtcc';
import { DayList, useDays } from '../mtcc/parts';
import m from '../mtcc/Mtcc.module.css';
import { Hero } from './Home';
import s from './Home.module.css';

/** MTCC Home: this month's attendance in numbers, and the latest days. */
export default function MtccHome() {
  const me = useProfile();
  const unread = useNotifications().unread.length;
  const all = useDays();
  const days = useDidi((st) => st.demo.empty) ? [] : all;
  const sum = monthSummary(days);
  const recent = days.filter((d) => d.date.startsWith(isoDay(new Date()).slice(0, 7))).slice(0, 3);
  const stats = [
    { label: 'Present', n: sum.present, tone: m.present },
    { label: 'Absent', n: sum.absent, tone: m.absent },
    { label: 'Pending', n: sum.pending, tone: m.pending },
    { label: 'Not marked', n: sum.notMarked, tone: '' },
  ];
  return (
    <Screen title="Home" variant="bare" tabRoot lightTop heroHeight={380}>
      <div className={s.home}>
        <Hero name={me.name} unread={unread} sub={me.cluster} />
        <section className={s.section} aria-labelledby="as-h">
          <SectionHead id="as-h" title="Attendance summary" meta={new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date())} />
          <dl className={m.summary}>
            {stats.map((x) => (
              <div key={x.label}>
                <dt>{x.label}</dt>
                <dd className={`didi-num ${x.tone}`}>{x.n}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className={s.section} aria-labelledby="ah-h">
          <SectionHead id="ah-h" title="Attendance history" to="/attendance/history" action="See all" />
          {recent.length ? (
            <div className={s.gutter}>
              <DayList days={recent} />
            </div>
          ) : (
            <EmptyState animation="records" title="No attendance records" body="No attendance records available for the current month." compact />
          )}
        </section>
      </div>
    </Screen>
  );
}
