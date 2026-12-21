import { useState } from 'react';
import { useStore } from '../lib/store.jsx';
import {
  DAY_MODES, MODE_LABEL, advice, weekMode, bodyLabel, bodyScore, dayActivity, dayFood, dayGaming, dayNaps, daySleep, isWorkMode, mindLabel, mindScore, targets, workDay,
} from '../lib/calc.js';
import { fmtClock, fmtDur, fmtInt, fmtLongDate, fromMin, greeting, nowTime, toMin } from '../lib/time.js';
import { Bar, DayBar, Icon, Ring, Note } from '../ui.jsx';

export default function Today({ theme, flipTheme }) {
  const { state, today, isPast, remove, setDayMode } = useStore();
  const [, tick] = useState(0);
  const t = targets(state);
  const body = bodyScore(state, today);
  const mind = mindScore(state, today);
  const tip = advice(state, today);
  const food = dayFood(state, today);
  const act = dayActivity(state, today);
  const sleep = daySleep(state, today);
  const game = dayGaming(state, today);
  const naps = dayNaps(state, today);
  const work = workDay(state, today, isPast ? undefined : toMin(nowTime()));
  const name = (state.profile.name || '').trim().split(/\s+/)[0];
  const nowMin = toMin(nowTime());
  const nextBreak = work.inHours ? Math.max(work.lastBreak + 60, nowMin) : null;
  const lastBackup = state.profile.lastBackup;
  const daysLogged = new Set(state.foods.map((f) => f.date)).size;
  const backupDue = !isPast && daysLogged >= 5 && (!lastBackup || (Date.parse(today) - Date.parse(lastBackup)) / 86400000 >= 7);

  const log = [
    ...act.items.map((a) => ({ id: a.id, list: 'activities', t: a.time, c: 'var(--acc)', what: `${a.kind}, ${a.min} min`, v: `${a.kcal} kcal` })),
    ...['Breakfast', 'Lunch', 'Snacks', 'Dinner'].map((m) => food.items.filter((f) => f.meal === m)).filter((l) => l.length).map((l) => ({
      id: l[0].id, meal: true, t: l[0].time, c: 'var(--warn)', what: l.map((f) => (f.qty !== 1 ? `${f.n} ×${f.qty}` : f.n)).join(', '), v: `${fmtInt(l.reduce((a, f) => a + f.k * f.qty, 0))} kcal`,
    })),
    ...game.items.map((g) => ({ id: g.id, list: 'gaming', t: g.start, c: 'var(--pur)', what: 'Gaming on laptop', v: fmtDur(g.min) })),
    ...naps.items.map((n) => ({ id: n.id, list: 'naps', t: n.start || '12:00', c: 'var(--b1)', what: n.kind, v: fmtDur(n.min) })),
    ...state.rests.filter((r) => r.date === today).map((r) => ({ id: r.id, list: 'rests', t: r.time, c: 'var(--accLight)', what: r.kind, v: 'Rest' })),
  ].sort((a, b) => a.t.localeCompare(b.t));

  const actNames = [...new Set(act.items.map((a) => a.kind.toLowerCase()))];
  const sleepDiff = sleep ? t.sleep - sleep.min - naps.min : 0;

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div>
          <p className="lbl">{isPast ? 'Looking back' : fmtLongDate(today)}</p>
          <h1 className="big h1">{isPast ? fmtLongDate(today) : `${greeting()}${name ? `, ${name}` : ''}`}</h1>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="icon-btn" onClick={flipTheme} aria-label={theme === 'dk' ? 'Switch to light mode' : 'Switch to dark mode'}>
            <Icon name={theme === 'dk' ? 'sun' : 'moon'} size={20} />
          </button>
          <a href="#/goals" className="icon-btn" aria-label="Goals and BMI"><Icon name="target" color="var(--acc)" /></a>
        </div>
      </div>

      <DayBar />

      <div className="card stack">
        <div className="between">
          <p className="lbl">{isPast ? 'State that day' : "Today's state"}</p>
          <button type="button" className="sub" style={{ background: 'none', border: 0, cursor: 'pointer' }} onClick={() => tick((n) => n + 1)}>updated {fmtClock(nowTime())}</button>
        </div>
        <div className="grid2" style={{ gap: 12 }}>
          <div className="row">
            <Ring value={body} color={body >= 60 ? 'var(--acc)' : 'var(--warn)'} />
            <div><p style={{ fontSize: 15, fontWeight: 800 }}>Body</p><p className="sub" style={{ marginTop: 2 }}>{bodyLabel(state, today, body)}</p></div>
          </div>
          <div className="row">
            <Ring value={mind} color={mind >= 60 ? 'var(--acc)' : 'var(--warn)'} />
            <div><p style={{ fontSize: 15, fontWeight: 800 }}>Mind</p><p className="sub" style={{ marginTop: 2 }}>{mindLabel(state, today, mind)}</p></div>
          </div>
        </div>
        <Note tone={tip.tone} title={tip.title} text={tip.text} icon={tip.tone === 'good' ? 'sun' : 'moon'} />
        {!state.checkins[today] && (
          <a href="#/log?focus=checkin" className="row" style={{ textDecoration: 'none', fontSize: 13, fontWeight: 600 }}>
            Do your 10-second check-in for a sharper score <Icon name="chev" size={16} />
          </a>
        )}
      </div>

      <div className="grid2">
        <a href="#/food" className="card stack" style={{ textDecoration: 'none', color: 'var(--ink)', gap: 4 }}>
          <p className="lbl">Eaten</p>
          <p className="big" style={{ fontSize: 22 }}>{fmtInt(food.k)} <span className="unit">/ {fmtInt(t.kcal)} kcal</span></p>
          <Bar pct={(food.k / t.kcal) * 100} color={food.k > t.kcal ? 'var(--warn)' : undefined} />
        </a>
        <a href="#/log" className="card stack" style={{ textDecoration: 'none', color: 'var(--ink)', gap: 4 }}>
          <p className="lbl">Burned</p>
          <p className="big" style={{ fontSize: 22 }}>{fmtInt(act.kcal)} <span className="unit">kcal · {act.min} min</span></p>
          <span className="sub">{actNames.length ? actNames.join(' + ').replace(/^./, (c) => c.toUpperCase()) : 'Tap to log a workout'}</span>
        </a>
        <a href="#/sleep" className="card stack" style={{ textDecoration: 'none', color: 'var(--ink)', gap: 4 }}>
          <p className="lbl">Slept</p>
          <p className="big" style={{ fontSize: 22 }}>{sleep ? fmtDur(sleep.min) : '–'}{naps.min ? <span className="unit"> + {fmtDur(naps.min)} nap</span> : null}</p>
          {sleep ? <span className={sleepDiff > 0 ? 'sub warn-t' : 'sub ok-t'}>{sleepDiff > 0 ? `${fmtDur(sleepDiff)} under goal` : 'Goal met'}</span> : <span className="sub">Log last night</span>}
        </a>
        <a href="#/log?type=Gaming" className="card stack" style={{ textDecoration: 'none', color: 'var(--ink)', gap: 4 }}>
          <p className="lbl">Gaming</p>
          <p className="big" style={{ fontSize: 22 }}>{fmtDur(game.min)}</p>
          {state.timers.gamingStart ? <span className="sub live" style={{ color: 'var(--warnInk)' }}>Timer running</span>
            : <span className={game.min > t.gaming ? 'sub warn-t' : 'sub'}>{game.min > t.gaming ? `Over your ${fmtDur(t.gaming)} cap` : `${fmtDur(t.gaming - game.min)} left of cap`}</span>}
        </a>
      </div>

      <div className="card stack" style={{ gap: 12 }}>
      <a href="#/work" className="row" style={{ textDecoration: 'none', color: 'var(--ink)', gap: 12 }}>
        <div style={{ width: 44, height: 44, borderRadius: 14, background: 'var(--accSoft)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Icon name="bag" color="var(--acc)" /></div>
        <div style={{ flex: 1 }}>
          {!isWorkMode(work.mode)
            ? <><p style={{ fontSize: 14, fontWeight: 700 }}>{MODE_LABEL[work.mode]}</p><p className="sub">No desk nudges today.</p></>
            : <><p style={{ fontSize: 14, fontWeight: 700 }}>{work.mode === 'WFH' ? 'Work from home' : 'Office day'} · sat {fmtDur(work.sitting)}</p>
              <p className="sub">{work.breaks} of {work.breaksGoal} move breaks taken. {nextBreak !== null ? (nextBreak <= nowMin ? 'A break is due now.' : `Next break by ${fmtClock(fromMin(nextBreak))}.`) : isPast || nowMin >= work.end ? 'Work day done.' : work.mode === 'WFH' ? 'Get a longer walk in at lunch.' : ''}</p></>}
        </div>
        <Icon name="chev" size={18} color="var(--mut)" />
      </a>
      <div className="grid3" style={{ gap: 6 }} role="group" aria-label={isPast ? 'Work mode that day' : 'Work mode today'}>
        {DAY_MODES.map((m) => (
          <button key={m} type="button" className={`seg${work.mode === m ? ' on' : ''}`} style={{ height: 34, fontSize: 12 }} aria-pressed={work.mode === m}
            onClick={() => setDayMode(today, work.mode === m || m === weekMode(state, today) ? null : m)}>{m}</button>
        ))}
      </div>
      </div>

      {backupDue && (
        <a href="#/goals" className="row" style={{ textDecoration: 'none', fontSize: 13, fontWeight: 600, color: 'var(--warnInk)' }}>
          {lastBackup ? 'Over a week since your last backup.' : 'Your data lives only on this phone.'} Export a backup <Icon name="chev" size={16} />
        </a>
      )}

      <div className="stack" style={{ gap: 8 }}>
        <div className="between"><p className="lbl">{isPast ? 'Log for this day' : "Today's log"}</p><a href="#/log" className="link">Add</a></div>
        <div className="card list">
          {log.length === 0 && <p className="empty">Nothing logged yet. Tap + to add a workout, a meal, sleep or gaming time.</p>}
          {log.map((e) => (
            <div key={e.id} className="li">
              <span style={{ width: 44, fontSize: 12, color: 'var(--mut)' }}>{e.t}</span>
              <span className="dot" style={{ background: e.c }} />
              <span style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.what}</span>
              <span style={{ fontSize: 13, color: 'var(--mut)', whiteSpace: 'nowrap' }}>{e.v}</span>
              {e.meal
                ? <a href="#/food" className="x" aria-label="Edit meal in Food" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="chev" size={16} /></a>
                : <button type="button" className="x" aria-label={`Delete ${e.what}`} onClick={() => remove(e.list, e.id)}>×</button>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
