import { useState } from 'react';
import { useStore } from '../lib/store.jsx';
import {
  DAY_MODES, MODE_LABEL, advice, weekMode, bodyLabel, bodyScore, dayActivity, dayFood, dayGaming, dayNaps, daySleep, isWorkMode, mindLabel, mindScore, targets, workDay,
} from '../lib/calc.js';
import { dayEnergy, fmtDay, foodTarget, goalProgress, noPlanReason, projection, weighInDue } from '../lib/energy.js';
import { dayLook, lookLine } from '../lib/looks.js';
import { fmtClock, fmtDur, fmtInt, fmtLongDate, fromMin, greeting, nowTime, toMin } from '../lib/time.js';
import { firstDayTasks, showFirstDay } from '../lib/tour.js';
import { StreaksCard } from './Streaks.jsx';
import { PreviewBar } from '../LookPreview.jsx';
import { Bar, CardTitle, DayBar, Icon, LinkRow, Ring, Note } from '../ui.jsx';

/** Calorie deficit card: what is left to eat while meals are still to come, the deficit once the day is full. */
function EnergyCard({ state, today, isPast }) {
  const e = dayEnergy(state, today);
  const target = foodTarget(state, today, e);
  const why = noPlanReason(state, today);
  const left = target - e.eaten;
  const planned = e.burned - target;
  const settled = isPast || e.full;
  const over = e.deficit < 0;
  const pct = (v) => `${Math.max(0, Math.min(100, (v / Math.max(e.burned, e.eaten, 1)) * 100))}%`;
  const { birth, sex } = state.profile;
  let note = null;
  if (settled && !e.logged) note = null;
  else if (over) note = { tone: 'warn', title: `${fmtInt(-e.deficit)} kcal over what you ${isPast ? 'burned' : 'burn'}`, text: 'One day over is fine. Your weekly average is what counts.' };
  else if (settled && e.eaten < e.rest && !isPast) note = { tone: 'warn', title: `You can still eat ${fmtInt(Math.max(left, 0))} kcal`, text: `You have eaten less than your body burns at rest (${fmtInt(e.rest)}). ${e.workout > 200 ? 'After a workout, have' : 'Have'} a snack with protein.` };
  else if (!isPast && settled && left > 0) note = { tone: 'good', title: `You can still eat ${fmtInt(left)} kcal`, text: planned > 0 ? `That keeps your ${fmtInt(planned)} deficit. Past ${fmtInt(e.deficit)} more, you are out of deficit today.` : 'That matches what you burn today.' };
  else if (!isPast && left <= 0) note = { tone: 'info', title: 'Food target reached', text: `${fmtInt(e.deficit)} kcal more and you are out of deficit today.` };
  return (
    <div className="card stack">
      <a href="#/energy" className="stack" style={{ textDecoration: 'none', color: 'var(--ink)' }}>
        <div className="between" style={{ alignItems: 'center' }}><CardTitle icon="food">{isPast ? 'Calorie balance that day' : 'Calorie deficit today'}</CardTitle><Icon name="chev" size={18} color="var(--mut)" /></div>
        {settled
          ? <p className="big" style={{ fontSize: 34, lineHeight: 1.1 }}>{e.logged ? fmtInt(Math.abs(e.deficit)) : '–'} <span className="unit" style={{ fontSize: 14 }}>{!e.logged ? 'no food logged' : over ? 'kcal over what you burned' : 'kcal below what you burn'}</span></p>
          : <p className="big" style={{ fontSize: 34, lineHeight: 1.1 }}>{fmtInt(Math.max(left, 0))} <span className="unit" style={{ fontSize: 14 }}>{planned > 0 ? `kcal left to eat, for a ${fmtInt(planned)} deficit` : 'kcal left to eat'}</span></p>}
        <div className="grid3">
          {[['Burned', e.burned], ['Eaten', e.eaten], ['Your target', target]].map(([l, v]) => <div key={l}><p className="lbl" style={{ fontSize: 12 }}>{l}</p><p style={{ fontSize: 17, fontWeight: 800 }}>{fmtInt(v)}</p></div>)}
        </div>
        <div role="img" aria-label={`Eaten ${e.eaten} of ${e.burned} burned, target ${target}`} style={{ position: 'relative', height: 22 }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 6, height: 10, borderRadius: 5, background: 'var(--track)' }} />
          <div style={{ position: 'absolute', left: 0, width: pct(e.eaten), top: 6, height: 10, borderRadius: 5, background: over ? 'var(--warn)' : 'var(--acc)', transition: 'width .3s' }} />
          <div style={{ position: 'absolute', left: `calc(${pct(target)} - 3px)`, top: 0, width: 3, height: 22, borderRadius: 2, background: 'var(--ink)' }} />
        </div>
        {!isPast && !settled && <p className="sub">Burned is for the whole day{e.workout ? ', workouts included' : '. It goes up when you log a workout'}.</p>}
      </a>
      {note && <Note tone={note.tone} title={note.title} text={note.text} icon="food" />}
      {!isPast && (!birth || !sex) && <LinkRow href="#/details" title="Add your details" text={`${!birth && !sex ? 'Age and sex' : birth ? 'Sex' : 'Age'} not set, so these are rough numbers`} />}
      {!isPast && weighInDue(state, today) && <LinkRow href="#/weight" title="Time to weigh in" text="It keeps your goal date right" />}
    </div>
  );
}

/** Weight goal card: target, expected date and how far along you are. */
function GoalCard({ state, today }) {
  const why = noPlanReason(state, today);
  if (why === 'young' || why === 'light') return null;
  if (why === 'nogoal') {
    return (
      <a href="#/goal-date" className="card between" style={{ textDecoration: 'none', color: 'var(--ink)', alignItems: 'center' }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>Set a target weight<span className="sub" style={{ display: 'block', fontWeight: 500 }}>See when you would get there</span></span>
        <Icon name="chev" size={18} color="var(--mut)" />
      </a>
    );
  }
  const g = goalProgress(state, today);
  const date = why ? null : projection(state, today).plan?.date;
  const kg = (v) => `${Number(v.toFixed(1))} kg`;
  return (
    <a href="#/goal-date" className="card stack" style={{ textDecoration: 'none', color: 'var(--ink)', gap: 10 }}>
      <div className="between" style={{ alignItems: 'center' }}><CardTitle icon="target">Your weight goal</CardTitle><Icon name="chev" size={18} color="var(--mut)" /></div>
      <p className="big" style={{ fontSize: 26, lineHeight: 1.15 }}>{kg(g.target)} <span className="unit" style={{ fontSize: 14 }}>{why ? 'reached' : date ? `around ${fmtDay(date, today)}` : ''}</span></p>
      <div role="img" aria-label={`Started at ${kg(g.start)}, now ${kg(g.now)}, goal ${kg(g.target)}`} style={{ position: 'relative', height: 18 }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 4, height: 10, borderRadius: 5, background: 'var(--track)' }} />
        <div style={{ position: 'absolute', left: 0, width: `${g.pct}%`, top: 4, height: 10, borderRadius: 5, background: 'var(--acc)' }} />
        <div style={{ position: 'absolute', left: `calc(${g.pct}% - ${(g.pct / 100) * 18}px)`, top: 0, width: 18, height: 18, boxSizing: 'border-box', borderRadius: 9, background: 'var(--acc)', border: '3px solid var(--card)' }} />
      </div>
      <div className="grid3">
        {[['Start', g.start, 'left'], ['Now', g.now, 'center'], ['Goal', g.target, 'right']].map(([l, v, textAlign]) => <div key={l} style={{ textAlign }}><p style={{ fontSize: 14, fontWeight: 800 }}>{kg(v)}</p><p className="sub">{l}</p></div>)}
      </div>
      <p style={{ fontSize: 13, lineHeight: 1.4 }}>{why ? 'You have reached your target.' : `${g.lost > 0 ? `${kg(g.lost)} down, ` : ''}${kg(g.toLose)} to go${date ? ' at your planned pace' : ''}.`}</p>
    </a>
  );
}

/** For a new person: the first things to log and where they are. Ticks itself off. */
function FirstDayCard({ state, today, startTour, onHide }) {
  const tasks = firstDayTasks(state, today);
  return (
    <div className="card stack" style={{ gap: 0 }}>
      <div className="between" style={{ alignItems: 'center', paddingBottom: 12 }}>
        <h2 style={{ fontSize: 16, fontWeight: 800 }}>{today > state.profile.firstDay ? 'Getting started' : 'Your first day'}</h2>
        <p className="sub">{tasks.filter((t) => t.done).length} of {tasks.length} done</p>
      </div>
      {tasks.map((t) => (
        <a key={t.id} href={t.href} className={`todo${t.done ? ' done' : ''}`}>
          <span className="todo-tick"><Icon name="check" size={14} width={3.5} /></span>
          <span style={{ flex: 1 }}><span className="todo-title" style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>{t.title}{t.done && <span className="vh"> (done)</span>}</span><span className="sub">{t.text}</span></span>
          <Icon name="chev" size={18} color="var(--mut)" />
        </a>
      ))}
      <div className="between" style={{ borderTop: '1px solid var(--line)', marginBottom: -8 }}>
        <button type="button" className="link" style={{ minHeight: 44 }} onClick={startTour}>Show me around</button>
        <button type="button" className="link" style={{ minHeight: 44, color: 'var(--mut)' }} onClick={onHide}>Hide this</button>
      </div>
    </div>
  );
}

export default function Today({ theme, flipTheme, preview, setPreview, startTour }) {
  const { state, today, isPast, remove, setDayMode, setProfile } = useStore();
  const [, tick] = useState(0);
  const t = targets(state);
  const body = bodyScore(state, today);
  const mind = mindScore(state, today);
  const line = preview ? null : lookLine(dayLook(state, today), body, mind);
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
    ...act.items.map((a) => ({ id: a.id, list: 'activities', t: a.time, c: 'var(--acc)', what: a.steps ? `${a.kind}, ${fmtInt(a.steps)} steps` : `${a.kind}, ${a.min} min`, v: `${a.kcal} kcal` })),
    ...['Breakfast', 'Lunch', 'Snacks', 'Dinner'].map((m) => food.items.filter((f) => f.meal === m)).filter((l) => l.length).map((l) => ({
      id: l[0].id, meal: true, t: l[0].time, c: 'var(--warn)', what: l.map((f) => (f.qty !== 1 ? `${f.n} ×${f.qty}` : f.n)).join(', '), v: `${fmtInt(l.reduce((a, f) => a + f.k * f.qty, 0))} kcal`,
    })),
    ...game.items.map((g) => ({ id: g.id, list: 'gaming', t: g.start, c: 'var(--pur)', what: 'Gaming on laptop', v: fmtDur(g.min) })),
    ...naps.items.map((n) => ({ id: n.id, list: 'naps', t: n.start || '12:00', c: 'var(--b1)', what: n.kind, v: fmtDur(n.min) })),
    ...state.rests.filter((r) => r.date === today).map((r) => ({ id: r.id, list: 'rests', t: r.time, c: 'var(--accLight)', what: r.kind, v: 'Rest' })),
  ].sort((a, b) => a.t.localeCompare(b.t));

  const sleepDiff = sleep ? t.sleep - sleep.min - naps.min : 0;

  return (
    <div className="page">
      <div className="row today-head" style={{ justifyContent: 'space-between' }}>
        <div>
          <p className="lbl">{isPast ? 'Looking back' : fmtLongDate(today)}</p>
          <h1 className="big h1">{isPast ? fmtLongDate(today) : `${greeting()}${name ? `, ${name}` : ''}`}</h1>
          {line && <p className="look-line">{line}</p>}
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="icon-btn" onClick={flipTheme} aria-label={theme === 'dk' ? 'Switch to light mode' : 'Switch to dark mode'}>
            <Icon name={theme === 'dk' ? 'sun' : 'moon'} size={20} />
          </button>
          <a href="#/goals" className="icon-btn" data-tour="profile" aria-label="Profile, goals and BMI"><Icon name="user" color="var(--br)" /></a>
        </div>
      </div>

      <PreviewBar preview={preview} setPreview={setPreview} />
      <DayBar />

      {!isPast && showFirstDay(state, today) && <FirstDayCard state={state} today={today} startTour={startTour} onHide={() => setProfile({ firstDay: null })} />}

      <div className="card stack">
        <div className="between">
          <CardTitle icon="pulse">{isPast ? 'State that day' : "Today's state"}</CardTitle>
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
        <a href="#/sleep" className="card stack" style={{ textDecoration: 'none', color: 'var(--ink)', gap: 4 }}>
          <CardTitle icon="moon">Slept</CardTitle>
          <p className="big" style={{ fontSize: 22 }}>{sleep ? fmtDur(sleep.min) : '–'}{naps.min ? <span className="unit"> + {fmtDur(naps.min)} nap</span> : null}</p>
          {sleep ? <span className={sleepDiff > 0 ? 'sub warn-t' : 'sub ok-t'}>{sleepDiff > 0 ? `${fmtDur(sleepDiff)} under goal` : 'Goal met'}</span> : <span className="sub">Log last night</span>}
          <div style={{ marginTop: 'auto', paddingTop: 6 }}><Bar pct={sleep ? ((sleep.min + naps.min) / t.sleep) * 100 : 0} color="var(--br)" /></div>
        </a>
        <a href="#/log?type=Gaming" className="card stack" style={{ textDecoration: 'none', color: 'var(--ink)', gap: 4 }}>
          <CardTitle icon="game">Gaming</CardTitle>
          <p className="big" style={{ fontSize: 22 }}>{fmtDur(game.min)}</p>
          {state.timers.gamingStart ? <span className="sub live" style={{ color: 'var(--warnInk)' }}>Timer running</span>
            : <span className={game.min > t.gaming ? 'sub warn-t' : 'sub'}>{game.min > t.gaming ? `Over your ${fmtDur(t.gaming)} cap` : `${fmtDur(t.gaming - game.min)} left of cap`}</span>}
          <div style={{ marginTop: 'auto', paddingTop: 6 }}><Bar pct={(game.min / Math.max(t.gaming, 1)) * 100} color={game.min > t.gaming ? 'var(--warn)' : 'var(--br)'} /></div>
        </a>
      </div>

      <EnergyCard state={state} today={today} isPast={isPast} />

      <StreaksCard />

      {!isPast && <GoalCard state={state} today={today} />}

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
      <div className="grid4" style={{ gap: 6 }} role="group" aria-label={isPast ? 'Work mode that day' : 'Work mode today'}>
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
