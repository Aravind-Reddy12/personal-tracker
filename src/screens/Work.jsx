import { useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { DAY_MODES, MODE_LABEL, WORK_MODES, isWorkMode, leaveDays, targets, weekMode, workDay, workMode } from '../lib/calc.js';
import { WEEKDAYS, addDays, fmtClock, fmtDur, fmtLongDate, nowTime, toMin, weekdayIndex } from '../lib/time.js';
import { CardTitle, Icon, Toggle, useToast } from '../ui.jsx';

const TOGGLES = [
  ['move', 'Move break every 60 min', 'Nudge to stand, stretch or walk 2 min while at your desk'],
  ['eye', 'Eye break, 20-20-20', 'Every 20 min, look 20 feet away for 20 seconds'],
  ['water', 'Water reminders', 'During work hours, until you reach your daily target'],
  ['stress', 'Ask about work stress', 'Adds a work stress question to your daily check-in'],
  ['quietFri', 'Quiet on WFH days', 'Fewer nudges, a longer walk at lunch instead'],
];

const LOOK = {
  Office: { background: 'var(--acc)', borderColor: 'var(--acc)', color: 'var(--onacc)' },
  WFH: { background: 'var(--accSoft)', borderColor: 'var(--acc)', color: 'var(--accInk)' },
  Off: { background: 'var(--card)', borderColor: 'var(--bd)', color: 'var(--mut)' },
};

export default function Work() {
  const { state, realToday: today, setWork, setDayMode, logBreak, addWater } = useStore();
  const [leaveDate, setLeaveDate] = useState(() => addDays(today, 1));
  const changes = Object.keys(state.workDays).filter((d) => d >= today && state.workDays[d].mode).sort();
  const dateMode = workMode(state, leaveDate);
  const toast = useToast();
  const [perm, setPerm] = useState(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);
  const w = state.work;
  const day = workDay(state, today, toMin(nowTime()));
  const todayIdx = weekdayIndex(today);
  const usual = weekMode(state, today);
  const working = isWorkMode(day.mode);
  const leaves = leaveDays(state, today);
  // Tapping the usual mode clears the one-off change for today.
  const pickToday = (m) => setDayMode(today, m === usual ? null : m);

  const cycle = (i) => {
    const week = w.week.slice();
    week[i] = WORK_MODES[(WORK_MODES.indexOf(week[i]) + 1) % WORK_MODES.length];
    setWork({ week });
  };

  return (
    <div className="page">
      <div className="row">
        <a href="#/" className="icon-btn" aria-label="Back to Today"><Icon name="back" /></a>
        <div><p className="lbl">Settings</p><h1 className="big h1" style={{ marginTop: 2 }}>Work &amp; desk time</h1></div>
      </div>

      <div className="card stack">
        <div className="between"><CardTitle icon="bag">Today at work</CardTitle><span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accInk)' }}>{MODE_LABEL[day.mode]}</span></div>
        <div className="grid4" style={{ gap: 6 }}>
          {DAY_MODES.map((m) => (
            <button key={m} type="button" className={`seg${day.mode === m ? ' on' : ''}`} aria-pressed={day.mode === m} onClick={() => pickToday(m)}>{m === 'WFH' ? 'WFH' : m}</button>
          ))}
        </div>
        {!working ? (
          <p className="sub">{day.mode === 'Leave' || day.mode === 'Holiday' ? `Enjoy the ${day.mode === 'Holiday' ? 'holiday' : 'day off'}. No desk nudges today, and it won't count as a work day in your insights.` : 'Not a work day. No desk nudges today.'}{usual !== day.mode && isWorkMode(usual) ? ` Tap ${usual} to switch back.` : ''}</p>
        ) : (<>
        <div className="grid3">
          <div><p className="big" style={{ fontSize: 20 }}>{fmtDur(day.sitting)}</p><p className="sub" style={{ marginTop: 2 }}>Sitting (est.)</p></div>
          <div><p className="big" style={{ fontSize: 20 }}>{day.breaks} of {day.breaksGoal}</p><p className="sub" style={{ marginTop: 2 }}>Move breaks</p></div>
          <div><p className="big" style={{ fontSize: 20 }}>{day.water} of {targets(state).water}</p><p className="sub" style={{ marginTop: 2 }}>Water, whole day</p></div>
        </div>
        <div style={{ display: 'flex', gap: 3, height: 10 }}>
          {day.strip.map((s, i) => (
            <div key={i} title={`${fmtClock(`${String(Math.floor((day.start + i * 60) / 60) % 24).padStart(2, '0')}:${String((day.start + i * 60) % 60).padStart(2, '0')}`)}: ${s === 'sat' ? 'sat the whole hour' : s === 'moved' ? 'took a break' : 'later'}`}
              style={{ flex: 1, borderRadius: 3, background: s === 'sat' ? 'var(--acc)' : s === 'moved' ? 'var(--accLight)' : 'var(--track)' }} />
          ))}
        </div>
        <div className="between" style={{ fontSize: 11, color: 'var(--mut)' }}><span>{w.start}</span><span>Dark = sat the whole hour</span><span>{w.end}</span></div>
        <div className="grid2">
          <button type="button" className="btn" onClick={() => { logBreak(); toast({ title: 'Break logged', text: 'Nice. Next nudge in an hour.', icon: 'stand' }); }}>I took a break</button>
          <button type="button" className="btn ghost" onClick={() => addWater()}>+ Glass of water</button>
        </div>
        </>)}
      </div>

      <div className="card stack" style={{ gap: 10 }}>
        <div className="between"><CardTitle icon="pen">Change another day</CardTitle><span className="sub">{leaves.length} leave day{leaves.length === 1 ? '' : 's'} in {today.slice(0, 4)}</span></div>
        <label className="field">Date<input type="date" value={leaveDate} onChange={(e) => setLeaveDate(e.target.value)} /></label>
        <div className="grid4" style={{ gap: 6 }}>
          {DAY_MODES.map((m) => (
            <button key={m} type="button" className={`seg${leaveDate && dateMode === m ? ' on' : ''}`} aria-pressed={dateMode === m} disabled={!leaveDate}
              onClick={() => { const off = dateMode === m || m === weekMode(state, leaveDate); setDayMode(leaveDate, off ? null : m); if (!off) toast({ title: `${fmtLongDate(leaveDate)}: ${MODE_LABEL[m]}`, icon: 'bag' }); }}>{m}</button>
          ))}
        </div>
        {changes.length > 0 && (
          <div className="list">
            {changes.map((d) => (
              <div key={d} className="li">
                <span style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{fmtLongDate(d)}{d === today ? ' (today)' : ''}</span>
                <span className="sub">{MODE_LABEL[state.workDays[d].mode]}</span>
                <button type="button" className="x" aria-label={`Undo change on ${fmtLongDate(d)}`} onClick={() => setDayMode(d, null)}>×</button>
              </div>
            ))}
          </div>
        )}
        <p className="sub">Swap a day to office or WFH, or mark leave or a holiday. Holidays don't use up your leave count. It only changes that date; your usual week stays the same.</p>
      </div>

      <div className="card stack" style={{ gap: 10 }}>
        <CardTitle icon="bag">My work week</CardTitle>
        <div className="grid7">
          {WEEKDAYS.map((d, i) => (
            <button key={d} type="button" onClick={() => cycle(i)} aria-label={`${d}: ${w.week[i]}`} style={{ height: 58, borderRadius: 14, border: '1.5px solid', ...LOOK[w.week[i]], display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, fontWeight: 700, fontSize: 13, cursor: 'pointer', padding: 0, outline: i === todayIdx ? '2px solid var(--ink2)' : 'none', outlineOffset: 2 }}>
              {d}<span style={{ fontSize: 10, fontWeight: 600 }}>{w.week[i]}</span>
            </button>
          ))}
        </div>
        <p className="sub">Your usual week. Tap a day to switch Office, WFH or Off.</p>
        <div className="grid2">
          <label className="field">Starts<input type="time" value={w.start} onChange={(e) => setWork({ start: e.target.value })} /></label>
          <label className="field">Ends<input type="time" value={w.end} onChange={(e) => setWork({ end: e.target.value })} /></label>
        </div>
        <label className="field">Commute<input value={w.commute} placeholder="Metro + walk" onChange={(e) => setWork({ commute: e.target.value })} /></label>
      </div>

      <div className="card list">
        {TOGGLES.map(([k, n, s]) => (
          <div key={k} className="li">
            <div style={{ flex: 1 }}><p style={{ fontSize: 14, fontWeight: 700 }}>{n}</p><p className="sub" style={{ marginTop: 2 }}>{s}</p></div>
            <Toggle label={n} on={!!w.toggles[k]} onChange={(v) => setWork({ toggles: { ...w.toggles, [k]: v } })} />
          </div>
        ))}
      </div>

      <div className="card stack" style={{ gap: 8 }}>
        <div className="row"><Icon name="bell" size={20} color="var(--acc)" /><p style={{ fontSize: 14, fontWeight: 700 }}>Phone notifications</p></div>
        <p className="sub">Nudges show inside the app while it is open. Allow notifications to also get them when the app is in the background on this device.</p>
        {perm === 'granted' && <p className="sub ok-t">Notifications are on.</p>}
        {perm === 'denied' && <p className="sub warn-t">Notifications are blocked. Turn them on in your browser's site settings.</p>}
        {perm === 'unsupported' && <p className="sub">This browser does not support notifications. On iPhone, add the app to your Home Screen first.</p>}
        {perm === 'default' && <button type="button" className="btn ghost" onClick={() => Notification.requestPermission().then(setPerm)}>Allow notifications</button>}
      </div>
    </div>
  );
}
