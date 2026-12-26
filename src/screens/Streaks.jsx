import { useMemo } from 'react';
import { useStore } from '../lib/store.jsx';
import { hasAnyLog } from '../lib/insights.js';
import { allStreaks, mondayOf, streakSettings, weekDays, weekReport } from '../lib/streaks.js';
import { addDays, fmtLongDate, weekdayIndex } from '../lib/time.js';
import { CardTitle, Header, Icon, LinkRow, Note, Toggle } from '../ui.jsx';

const KIND_LABEL = { y: 'hit', n: 'missed', s: 'miss forgiven', p: 'still open', k: 'not counted', f: 'to come' };
const LEGEND = [['y', 'Hit'], ['n', 'Missed'], ['s', 'Miss forgiven'], ['p', 'Today, still open'], ['k', 'Not counted'], ['f', 'Still to come']];
const unit = (s) => `${s.unit}${s.n === 1 ? '' : 's'}`;

export function Dot({ k }) {
  return <span className={`sdot ${k}`} />;
}

/** Streaks at a glance on Today, with the way in to the week report. */
export function StreaksCard() {
  const { state, realToday: today, isPast } = useStore();
  const data = useMemo(() => {
    if (isPast) return null;
    const on = allStreaks(state, today).filter((s) => s.on);
    // Logging is the least telling one, so it only shows when there is room.
    const top = [...on.filter((s) => s.id !== 'log'), ...on.filter((s) => s.id === 'log')].slice(0, 4);
    const lastMonday = addDays(mondayOf(today), -7);
    const ready = weekdayIndex(today) === 0 && weekDays(lastMonday).some((d) => hasAnyLog(state, d));
    const report = weekReport(state, ready ? lastMonday : mondayOf(today), today);
    return { top, ready, report, tip: (top.find((s) => s.id === 'bed') || top[0])?.next };
  }, [state, today, isPast]);
  if (!data) return null;
  const { top, ready, report, tip } = data;
  return (
    <div className="card stack">
      <a href="#/streaks" className="stack" style={{ textDecoration: 'none', color: 'var(--ink)', gap: 10 }}>
        <div className="between" style={{ alignItems: 'center' }}><CardTitle icon="flame">Streaks</CardTitle><Icon name="chev" size={18} color="var(--mut)" /></div>
        {top.length > 0 ? (
          <div className="grid4">
            {top.map((s) => <div key={s.id}><p className="big" style={{ fontSize: 24, lineHeight: 1.15 }}>{s.n}<span className="unit" style={{ fontSize: 12 }}> {s.unit === 'work day' ? 'days' : unit(s)}</span></p><p className="sub" style={{ marginTop: 2 }}>{s.short}</p></div>)}
          </div>
        ) : <p className="sub">All streaks are off. Tap to turn some on.</p>}
        {tip && <p style={{ fontSize: 13, lineHeight: 1.4 }}>{tip}</p>}
      </a>
      <LinkRow href={`#/report?week=${report.monday}`} title={ready ? "Last week's report is ready" : 'Your week so far'} text={report.summary} />
    </div>
  );
}

function StreakCard({ s, today }) {
  const mon = mondayOf(today);
  const kind = (d) => (d > today ? 'f' : s.kinds[d] || 'k');
  const weeks = [['Last week', weekDays(addDays(mon, -7))], ['This week, Mon to Sun', weekDays(mon)]];
  return (
    <div className="card stack" style={{ gap: 10 }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div><h2 style={{ fontSize: 15, fontWeight: 800 }}>{s.title}</h2><p className="sub" style={{ marginTop: 2 }}>{s.sub}</p></div>
        <div style={{ textAlign: 'right', flex: 'none' }}><p className="big" style={{ fontSize: 26, lineHeight: 1 }}>{s.n}<span className="unit"> {unit(s)}</span></p><p className="sub" style={{ marginTop: 4 }}>Best {s.best}</p></div>
      </div>
      {s.id !== 'activity' && (
        <div className="grid2" style={{ gap: 14 }}>
          {weeks.map(([label, days]) => (
            <div key={label}>
              <div role="img" aria-label={`${label}: ${days.map((d) => KIND_LABEL[kind(d)]).join(', ')}`} style={{ display: 'flex', justifyContent: 'space-between' }}>{days.map((d) => <Dot key={d} k={kind(d)} />)}</div>
              <p className="sub" style={{ fontSize: 11, marginTop: 6 }}>{label}</p>
            </div>
          ))}
        </div>
      )}
      <p style={{ fontSize: 13, lineHeight: 1.4 }}>{s.next}</p>
    </div>
  );
}

/** Every streak that is on, with the last two weeks day by day. */
export default function Streaks() {
  const { state, realToday: today, setProfile } = useStore();
  const list = useMemo(() => allStreaks(state, today).filter((s) => s.on), [state, today]);
  const { forgive } = streakSettings(state);
  const isNew = list.every((s) => s.best <= 1);
  return (
    <div className="page">
      <Header back eyebrow={fmtLongDate(today)} title="Streaks" right={<a href="#/streak-settings" className="icon-btn" aria-label="Adjust streaks"><Icon name="pen" size={20} color="var(--br)" /></a>} />
      {isNew && list.length > 0 && <Note tone="good" icon="flame" title="Your streaks have started" text="Nothing to set up. Just log your day, and change the targets later if you want." />}
      {list.map((s) => <StreakCard key={s.id} s={s} today={today} />)}
      {!list.length && <div className="card"><p className="empty">All streaks are off. Tap the pencil to turn some on.</p></div>}
      <div className="card stack">
        <div className="row" style={{ gap: 12 }}>
          <div style={{ flex: 1 }}><p style={{ fontSize: 15, fontWeight: 800 }}>Forgive one miss a week</p><p className="sub" style={{ marginTop: 2 }}>The first miss in a week does not reset a daily streak. The second one does.</p></div>
          <Toggle on={forgive} label="Forgive one miss a week" onChange={(v) => setProfile({ streaks: { ...state.profile.streaks, forgive: v } })} />
        </div>
        <div className="grid2" style={{ gap: '8px 14px', borderTop: '1px solid var(--line)', paddingTop: 12 }}>
          {LEGEND.map(([k, t]) => <span key={k} className="sub row" style={{ gap: 8 }}><Dot k={k} />{t}</span>)}
        </div>
      </div>
    </div>
  );
}
