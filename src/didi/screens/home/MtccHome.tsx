import { Link } from 'react-router-dom';
import { Screen } from '../../layout/Screen';
import { EmptyState, SectionHead } from '../../ui/Blocks';
import { useDidi, useNotifications, useProfile } from '../../store';
import { isoDay } from '../../data/dates';
import { DAY_LABEL, monthCells, monthSummary, type MonthCell } from '../../data/mtcc';
import type { AttendanceDay } from '../../data/attendance';
import { formatDate } from '@/lib/format';
import { to } from '../../paths';
import { DayList, useDays } from '../mtcc/parts';
import m from '../mtcc/Mtcc.module.css';
import { AttendanceCard, Hero } from './Home';
import s from './Home.module.css';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CELL_LABEL: Record<MonthCell['state'], string> = { ...DAY_LABEL, unmarked: 'Not marked', off: 'Day off', future: 'Upcoming' };

/** This month: how many days are present, the month as a calendar, and the four counts, which are also its colour key. */
function MonthCard({ days }: { days: AttendanceDay[] }) {
  const sum = monthSummary(days);
  const { lead, cells } = monthCells(days);
  const today = isoDay(new Date());
  const total = sum.present + sum.absent + sum.pending + sum.notMarked;
  const stats = [
    { label: 'Present', n: sum.present, tone: m.present },
    { label: 'Pending', n: sum.pending, tone: m.pending },
    { label: 'Absent', n: sum.absent, tone: m.absent },
    { label: 'Not marked', n: sum.notMarked, tone: m.unmarked },
  ];
  return (
    <div className={m.month}>
      <p className={m.score}>
        <strong className="didi-num">{sum.present}</strong>
        <span>
          {sum.present === 1 ? 'day' : 'days'} present
          <small>
            of {total} working {total === 1 ? 'day' : 'days'} so far
          </small>
        </span>
      </p>
      <div className={m.week} aria-hidden>
        {WEEKDAYS.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <ol className={m.cal}>
        {cells.map((c, i) => {
          const cls = `${m.cell} ${m[c.state]} ${c.date === today ? m.today : ''}`;
          const label = `${formatDate(`${c.date}T00:00`, 'weekday')}: ${CELL_LABEL[c.state]}`;
          const style = i === 0 ? { gridColumnStart: lead + 1 } : undefined;
          return (
            <li key={c.date} style={style}>
              {c.state in DAY_LABEL ? (
                <Link to={to(`/attendance/${c.date}`)} className={cls} aria-label={label}>
                  {c.day}
                </Link>
              ) : (
                <span className={cls}>
                  <span aria-hidden>{c.day}</span>
                  <span className="sr-only">{label}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <dl className={m.counts}>
        {stats.map((x) => (
          <div key={x.label}>
            <dt>
              <span className={`${m.key} ${x.tone}`} aria-hidden />
              {x.label}
            </dt>
            <dd className="didi-num">{x.n}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** MTCC Home: today's attendance, this month as a calendar, and the latest days. */
export default function MtccHome() {
  const me = useProfile();
  const unread = useNotifications().unread.length;
  const all = useDays();
  const days = useDidi((st) => st.demo.empty) ? [] : all;
  const recent = days.filter((d) => d.date.startsWith(isoDay(new Date()).slice(0, 7))).slice(0, 3);
  return (
    <Screen title="Home" variant="bare" tabRoot lightTop heroHeight={380}>
      <div className={s.home}>
        <Hero name={me.name} unread={unread} sub={me.cluster} />
        <div className={s.overlap}>
          <AttendanceCard />
        </div>
        <section className={`${s.section} ${s.tight}`} aria-labelledby="as-h">
          <SectionHead id="as-h" title="Attendance summary" meta={new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(new Date())} />
          <div className={s.gutter}>
            <MonthCard days={days} />
          </div>
        </section>
        <section className={`${s.section} ${s.tight}`} aria-labelledby="ah-h">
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
