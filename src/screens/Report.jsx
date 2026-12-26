import { useMemo, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { mondayOf, reportWeeks, weekLabel, weekReport } from '../lib/streaks.js';
import { WEEKDAYS } from '../lib/time.js';
import { Header, Icon, LinkRow, Ring } from '../ui.jsx';
import { Dot } from './Streaks.jsx';

const KIND_LABEL = { y: 'hit', n: 'missed', p: 'still open', k: 'not counted', f: 'to come' };

/** One week against your goals: what was met, what changed, and one thing to work on. */
export default function Report({ query }) {
  const { state, realToday: today } = useStore();
  const weeks = useMemo(() => reportWeeks(state, today), [state, today]);
  const [week, setWeek] = useState(weeks.includes(query.week) ? query.week : mondayOf(today));
  const i = Math.max(0, weeks.indexOf(week));
  const r = useMemo(() => weekReport(state, weeks[i], today), [state, weeks, i, today]);
  return (
    <div className="page">
      <Header back="#/insights" eyebrow="Week report" title={weekLabel(weeks[i])} />
      <div className="daybar">
        <button type="button" className="x" aria-label="Week before" disabled={i === 0} onClick={() => setWeek(weeks[i - 1])}><Icon name="back" size={18} /></button>
        <span className="daybar-mid" style={{ cursor: 'default' }}>{r.running ? 'This week so far' : i === weeks.length - 2 ? 'Last week' : `${weeks.length - 1 - i} weeks ago`}</span>
        <button type="button" className="x" aria-label="Week after" disabled={i === weeks.length - 1} onClick={() => setWeek(weeks[i + 1])}><Icon name="chev" size={18} /></button>
      </div>

      <div className="card row" style={{ gap: 16 }}>
        <Ring value={`${r.ok}/${r.total}`} pct={(r.ok / r.total) * 100} size={84} />
        <div><p style={{ fontSize: 17, fontWeight: 800, lineHeight: 1.3 }}>{r.summary}</p><p className="sub" style={{ marginTop: 4, fontSize: 13 }}>{r.sub}</p></div>
      </div>

      {!r.empty && r.goals.map((g) => (
        <div key={g.id} className="card stack" style={{ gap: 10 }}>
          <div className="between" style={{ alignItems: 'center' }}><h2 className="lbl">{g.title}</h2><span className={`tag ${g.tone}`}>{g.chip}</span></div>
          <div className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
            <p className="big" style={{ fontSize: 24, lineHeight: 1.1 }}>{g.value}<span className="unit"> {g.unit}</span></p>
            <div role="img" aria-label={g.dots.map((k, n) => `${WEEKDAYS[n]} ${KIND_LABEL[k]}`).join(', ')} style={{ display: 'flex', gap: 5, flex: 'none' }}>
              {g.dots.map((k, n) => <span key={WEEKDAYS[n]} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}><Dot k={k} /><span className="sub" style={{ fontSize: 11, lineHeight: 1 }}>{WEEKDAYS[n][0]}</span></span>)}
            </div>
          </div>
          <p style={{ fontSize: 13, lineHeight: 1.4 }}>{g.text}</p>
        </div>
      ))}

      {!r.empty && (r.best || r.streaks.length > 0) && (
        <div className="card stack" style={{ gap: 14 }}>
          {r.best && <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}><span className="tile-ic"><Icon name="sun" size={20} /></span><div><p className="lbl">Best day</p><p style={{ fontSize: 14, lineHeight: 1.4, marginTop: 2 }}>{r.best}</p></div></div>}
          {r.streaks.length > 0 && (
            <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
              <span className="tile-ic"><Icon name="flame" size={20} /></span>
              <div style={{ flex: 1 }}>
                <p className="lbl">Streaks</p>
                {r.streaks.map((s) => <div key={s.id} className="between" style={{ fontSize: 14, marginTop: 4 }}><span>{s.label}</span><span><b>{s.now}</b>{s.note && <span className="sub"> {s.note}</span>}</span></div>)}
              </div>
            </div>
          )}
          <LinkRow href="#/streaks" title="See your streaks" text="Day by day, and what keeps them going" />
        </div>
      )}

      {r.focus && (
        <div style={{ background: 'var(--accSoft)', color: 'var(--accInk)', borderRadius: 22, padding: 16 }}>
          <p style={{ fontSize: 13, fontWeight: 600 }}>{r.running ? 'One thing for next week' : 'One thing to work on'}</p>
          <p style={{ fontSize: 17, fontWeight: 800, marginTop: 4 }}>{r.focus.title}</p>
          <p style={{ fontSize: 13, lineHeight: 1.4, marginTop: 4 }}>{r.focus.text}</p>
        </div>
      )}
      {r.empty && <div className="card"><p className="empty">Log your sleep, meals, workouts and gaming, and this week's report fills itself in.</p></div>}
    </div>
  );
}
