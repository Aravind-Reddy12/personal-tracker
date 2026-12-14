import { useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { WORK_MODES, workDay } from '../lib/calc.js';
import { WEEKDAYS, fmtClock, fmtDur, nowTime, toMin, weekdayIndex } from '../lib/time.js';
import { Icon, Toggle, useToast } from '../ui.jsx';

const TOGGLES = [
  ['move', 'Move break every 60 min', 'Nudge to stand, stretch or walk 2 min while at your desk'],
  ['eye', 'Eye break, 20-20-20', 'Every 20 min, look 20 feet away for 20 seconds'],
  ['water', 'Water reminders', '8 glasses across work hours'],
  ['stress', 'Ask about work stress', 'Adds a work stress question to your daily check-in'],
  ['quietFri', 'Quiet on WFH days', 'Fewer nudges, a longer walk at lunch instead'],
];

const LOOK = {
  Office: { background: 'var(--acc)', borderColor: 'var(--acc)', color: 'var(--onacc)' },
  WFH: { background: 'var(--accSoft)', borderColor: 'var(--acc)', color: 'var(--accInk)' },
  Off: { background: 'var(--card)', borderColor: 'var(--bd)', color: 'var(--mut)' },
};

export default function Work() {
  const { state, today, setWork, logBreak, addWater } = useStore();
  const toast = useToast();
  const [perm, setPerm] = useState(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);
  const w = state.work;
  const day = workDay(state, today, toMin(nowTime()));
  const todayIdx = weekdayIndex(today);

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
        <div className="between"><p className="lbl">Today at work</p><span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accInk)' }}>{day.mode === 'Office' ? 'Office day' : day.mode === 'WFH' ? 'Work from home' : 'Day off'}</span></div>
        <div className="grid3">
          <div><p className="big" style={{ fontSize: 20 }}>{fmtDur(day.sitting)}</p><p className="sub" style={{ marginTop: 2 }}>Sitting (est.)</p></div>
          <div><p className="big" style={{ fontSize: 20 }}>{day.breaks} of {day.breaksGoal}</p><p className="sub" style={{ marginTop: 2 }}>Move breaks</p></div>
          <div><p className="big" style={{ fontSize: 20 }}>{day.water} of 8</p><p className="sub" style={{ marginTop: 2 }}>Glasses of water</p></div>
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
      </div>

      <div className="card stack" style={{ gap: 10 }}>
        <p className="lbl">My work week</p>
        <div className="grid7">
          {WEEKDAYS.map((d, i) => (
            <button key={d} type="button" onClick={() => cycle(i)} aria-label={`${d}: ${w.week[i]}`} style={{ height: 58, borderRadius: 14, border: '1.5px solid', ...LOOK[w.week[i]], display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, fontWeight: 700, fontSize: 13, cursor: 'pointer', padding: 0, outline: i === todayIdx ? '2px solid var(--ink2)' : 'none', outlineOffset: 2 }}>
              {d}<span style={{ fontSize: 10, fontWeight: 600 }}>{w.week[i]}</span>
            </button>
          ))}
        </div>
        <p className="sub">Tap a day to switch Office, WFH or Off.</p>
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
