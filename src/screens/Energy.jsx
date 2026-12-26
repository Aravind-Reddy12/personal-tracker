import { useStore } from '../lib/store.jsx';
import { dayEnergy, isFullDay, missingMeals, recentBalance, scaleAdjust } from '../lib/energy.js';
import { fmtInt, fmtLongDate, lastNDays, weekdayShort } from '../lib/time.js';
import { CardTitle, DayBar, Header } from '../ui.jsx';

function Part({ color, label, hint, value }) {
  return (
    <div className="li">
      <span style={{ width: 10, height: 10, borderRadius: 3, background: color, flex: 'none' }} />
      <span style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{label}<span className="sub" style={{ display: 'block', fontWeight: 500 }}>{hint}</span></span>
      <span style={{ fontSize: 15, fontWeight: 800 }}>{value}</span>
    </div>
  );
}

const describe = (e) => (e.deficit >= 0 ? `${fmtInt(e.deficit)} kcal deficit` : `${fmtInt(-e.deficit)} kcal over`);
const MID = 104; // px from the top of the chart to the zero line
const UP = 96;
const DOWN = 34;

/** Calorie balance: where the day's burn comes from, and which recent days were in deficit. */
export default function Energy() {
  const { state, today, realToday, isPast, setViewDay, setFullDay } = useStore();
  const adjust = scaleAdjust(state, realToday);
  const e = dayEnergy(state, today, adjust);
  const days = lastNDays(realToday, 12).map((d) => dayEnergy(state, d, adjust));
  const recent = recentBalance(state, realToday, 11, adjust);
  const shown = days.filter((d) => d.logged);
  const scale = Math.max(1, Math.max(0, ...shown.map((d) => d.deficit)) / UP, Math.max(0, ...shown.map((d) => -d.deficit)) / DOWN);
  const missing = missingMeals(state, today);
  const workouts = [...new Set(state.activities.filter((a) => a.date === today).map((a) => a.kind))].join(', ');

  return (
    <div className="page">
      <Header back eyebrow={isPast ? 'Looking back' : 'Today'} title="Calorie balance" />
      <DayBar />

      <div className="card">
        <CardTitle icon="flame" style={{ marginBottom: 12 }}>{isPast ? 'Burned that day' : 'Burned today'}</CardTitle>
        <div role="img" aria-label={`At rest ${e.rest}, daily living ${e.living}, workouts ${e.workout} kcal`} style={{ display: 'flex', gap: 2, height: 12, borderRadius: 6, overflow: 'hidden' }}>
          <div style={{ flex: e.rest, background: 'var(--acc)' }} />
          <div style={{ flex: e.living, background: 'var(--mut)' }} />
          {e.workout > 0 && <div style={{ flex: e.workout, background: 'var(--accLight)' }} />}
        </div>
        <Part color="var(--acc)" label="Just to survive" hint="Breathing, heartbeat, body heat" value={fmtInt(e.rest)} />
        <Part color="var(--mut)" label="Daily living" hint="Desk work, meals, moving around" value={fmtInt(e.living)} />
        <Part color="var(--accLight)" label="Workouts" hint={workouts ? `${workouts}, resting burn taken out` : 'None logged'} value={fmtInt(e.workout)} />
        {adjust !== 0 && <Part color="var(--pur)" label="Scale correction" hint="From your weigh-ins against your logged food" value={`${adjust > 0 ? '+' : '−'} ${fmtInt(Math.abs(adjust))}`} />}
        <div className="between" style={{ padding: '10px 0 2px', borderTop: '1px solid var(--line)' }}><span style={{ fontSize: 14, fontWeight: 700 }}>Total burned</span><span className="big" style={{ fontSize: 18 }}>{fmtInt(e.burned)}</span></div>
        <div className="between mut" style={{ padding: '2px 0 8px' }}><span style={{ fontSize: 14, fontWeight: 600 }}>Eaten</span><span style={{ fontSize: 15, fontWeight: 700 }}>− {fmtInt(e.eaten)}</span></div>
        <div className="between" style={{ paddingTop: 8, borderTop: '1px solid var(--line)' }}>
          <span style={{ fontSize: 14, fontWeight: 700 }}>{e.deficit >= 0 ? 'Deficit' : 'Over'}{!isPast && !e.full ? ' so far' : ''}</span>
          <span className="big" style={{ fontSize: 22, color: e.deficit >= 0 ? 'var(--accInk)' : 'var(--warnInk)' }}>{fmtInt(Math.abs(e.deficit))} kcal</span>
        </div>
        {!isPast && <p className="sub" style={{ marginTop: 6 }}>Burn is for the whole day, up to midnight.</p>}
        {e.logged && !isFullDay(state, today) && (
          <div className="note warn" style={{ marginTop: 12, alignItems: 'center' }}>
            <p className="d" style={{ flex: 1, margin: 0 }}>{missing.join(' and ')} not logged, so this day is left out of your averages.</p>
            <button type="button" className="btn sm" onClick={() => setFullDay(today, true)}>Count it</button>
          </div>
        )}
        {state.fullDays?.[today] && missing.length > 0 && <button type="button" className="link" onClick={() => setFullDay(today, false)}>Counted with {missing.join(' and ').toLowerCase()} skipped. Undo</button>}
      </div>

      <div className="card stack">
        <div className="between"><CardTitle icon="chart">When you were in deficit</CardTitle><span className="sub">tap a day</span></div>
        {recent.days > 0
          ? <p className="big" style={{ fontSize: 22 }}>{recent.inDeficit} of {recent.days} <span className="unit">full days · average {recent.deficit >= 0 ? `${fmtInt(recent.deficit)} kcal` : `${fmtInt(-recent.deficit)} over`}</span></p>
          : <p className="empty" style={{ padding: 0 }}>Log breakfast, lunch and dinner for a day and it shows up here tomorrow.</p>}
        <div style={{ position: 'relative' }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: MID, height: 1, background: 'var(--bd)' }} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}>
            {days.map((d) => {
              const h = Math.max(3, Math.round(Math.abs(d.deficit) / scale));
              const up = d.deficit >= 0;
              const on = d.date === today;
              return (
                <button key={d.date} type="button" aria-pressed={on} aria-label={`${fmtLongDate(d.date)}: ${d.logged ? describe(d) + (d.full ? '' : ', not counted') : 'no food logged'}`}
                  onClick={() => setViewDay(d.date === realToday ? null : d.date)}
                  style={{ position: 'relative', height: 164, border: 0, padding: 0, borderRadius: 8, background: on ? 'var(--track)' : 'transparent', cursor: 'pointer' }}>
                  {d.logged && (
                    <span style={{
                      position: 'absolute', left: '50%', width: 16, marginLeft: -8, height: h, top: up ? MID - h : MID + 1, borderRadius: up ? '4px 4px 0 0' : '0 0 4px 4px',
                      ...(d.full ? { background: up ? 'var(--acc)' : 'var(--warn)' } : { border: '1.5px dashed var(--mut)' }),
                    }} />
                  )}
                  <span style={{ position: 'absolute', left: 0, right: 0, bottom: 4, textAlign: 'center', fontSize: 11, fontWeight: 600, color: on ? 'var(--ink)' : 'var(--mut)' }}>{+d.date.slice(8)}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div style={{ background: 'var(--bg)', borderRadius: 12, padding: 12, fontSize: 13, lineHeight: 1.4 }}>
          <p style={{ fontWeight: 700 }}>{weekdayShort(today)} {+today.slice(8)} · {e.logged ? `${describe(e)}${isPast || e.full ? '' : ' so far'}` : 'no food logged'}</p>
          <p className="mut" style={{ marginTop: 2 }}>Burned {fmtInt(e.burned)}, ate {fmtInt(e.eaten)}</p>
        </div>
        <p className="sub">Up is deficit, down is over. A dashed day has a meal missing, so it is left out of your average.</p>
      </div>
    </div>
  );
}
