import { useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { advice, bedtimeTarget, dayActivity, daySleep, isRestDay, targets } from '../lib/calc.js';
import { activityLetter } from '../lib/insights.js';
import { addDays, dateKey, fmtClock, fmtDur, lastNDays, nowTime, spanMin, weekdayShort } from '../lib/time.js';
import { Header, Note, Scale, useToast } from '../ui.jsx';

const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export default function Sleep() {
  const { state, today, addSleep, setSleepQuality, setTimer } = useStore();
  const toast = useToast();
  const t = targets(state);
  const last = daySleep(state, today);
  const [bed, setBed] = useState(last?.bed || '23:30');
  const [wake, setWake] = useState(last?.wake || '07:00');
  const [editing, setEditing] = useState(!last);
  const bedStart = state.timers.bedStart;

  function wokeUp() {
    const b = new Date(bedStart);
    const sl = { date: dateKey(), bed: hhmm(b), wake: nowTime(), quality: 3 };
    setTimer('bedStart', null);
    if (spanMin(sl.bed, sl.wake) < 60) { toast({ title: 'Too short to count as sleep', text: 'Bed timer cleared', icon: 'moon' }); return; }
    addSleep(sl);
    setBed(sl.bed); setWake(sl.wake); setEditing(false);
    toast({ title: 'Good morning', text: `You slept ${fmtDur(spanMin(sl.bed, sl.wake))}`, icon: 'sun' });
  }

  const days = lastNDays(today, 7);
  const goalPx = 112;
  const nights = days.map((d) => {
    const s = daySleep(state, d);
    const h = s ? s.min / 60 : 0;
    return { d: weekdayShort(d), h, px: s ? Math.min(138, Math.round((s.min / t.sleep) * goalPx)) : 0, ok: s && s.min >= t.sleep, tip: s ? `${weekdayShort(d)}: ${fmtDur(s.min)}` : `${weekdayShort(d)}: not logged` };
  });
  const debt = days.reduce((a, d) => { const s = daySleep(state, d); return s ? a + Math.max(0, t.sleep - s.min) : a; }, 0);

  const week = days.map((d) => {
    const acts = dayActivity(state, d).items.filter((a) => a.min >= 20);
    const main = [...acts].sort((a, b) => b.min - a.min)[0];
    const rest = isRestDay(state, d) || !main;
    return { d: weekdayShort(d), tag: rest ? 'R' : activityLetter(main.kind), rest, light: main && main.kind === 'Walking' };
  });
  const tip = advice(state, today);
  const tomorrow = weekdayShort(addDays(today, 1));

  return (
    <div className="page">
      <Header eyebrow="Sleep & rest" title="Last night" right={
        bedStart
          ? <button type="button" className="btn" onClick={wokeUp}>I'm awake</button>
          : <button type="button" className="btn ghost" onClick={() => { setTimer('bedStart', new Date().toISOString()); toast({ title: 'Good night', text: 'Tap “I’m awake” when you get up', icon: 'moon' }); }}>Going to bed</button>
      } />

      {bedStart && <Note tone="info" icon="moon" title={`In bed since ${fmtClock(hhmm(new Date(bedStart)))}`} text="Tap “I'm awake” in the morning to save your sleep." />}

      <div className="card stack">
        {editing ? (
          <>
            <div className="grid2">
              <label className="field">Bedtime<input type="time" value={bed} onChange={(e) => setBed(e.target.value)} /></label>
              <label className="field">Woke up<input type="time" value={wake} onChange={(e) => setWake(e.target.value)} /></label>
            </div>
            <div className="between" style={{ alignItems: 'center' }}>
              <span className="sub">That is {fmtDur(spanMin(bed, wake))} of sleep</span>
              <button type="button" className="btn sm" onClick={() => { addSleep({ date: today, bed, wake, quality: last?.quality || 3 }); setEditing(false); }}>Save</button>
            </div>
          </>
        ) : (
          <button type="button" onClick={() => setEditing(true)} className="grid3" aria-label="Edit last night's sleep" style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', color: 'inherit', cursor: 'pointer' }}>
            <div><p className="lbl sm">Bedtime</p><p className="big" style={{ fontSize: 20, marginTop: 2 }}>{fmtClock(last.bed)}</p></div>
            <div><p className="lbl sm">Woke up</p><p className="big" style={{ fontSize: 20, marginTop: 2 }}>{fmtClock(last.wake)}</p></div>
            <div><p className="lbl sm">Slept</p><p className="big" style={{ fontSize: 20, marginTop: 2, color: last.min < t.sleep ? 'var(--warnInk)' : 'var(--accInk)' }}>{fmtDur(last.min)}</p></div>
          </button>
        )}
        {last && <Scale label="Quality" labelWidth={58} value={last.quality} onPick={(v) => setSleepQuality(today, v)} />}
      </div>

      <div className="card stack" style={{ gap: 10 }}>
        <div className="between"><p className="lbl">Last 7 nights</p><span className="sub">Goal {fmtDur(t.sleep)}</span></div>
        <div style={{ position: 'relative', height: 140, borderBottom: '1px solid var(--bd)' }} className="grid7">
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: goalPx, borderTop: '1.5px dashed var(--mut2)' }} />
          {nights.map((n, i) => (
            <div key={i} title={n.tip} style={{ height: 140, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink2)', marginBottom: 3 }}>{n.h ? n.h.toFixed(1) : '–'}</span>
              <div style={{ width: 22, height: n.px, borderRadius: '4px 4px 0 0', background: n.ok ? 'var(--acc)' : 'var(--accLight)' }} />
            </div>
          ))}
        </div>
        <div className="grid7" style={{ textAlign: 'center', fontSize: 11, color: 'var(--mut)' }}>{nights.map((n, i) => <span key={i}>{n.d}</span>)}</div>
        <p style={{ fontSize: 13, color: 'var(--ink2)' }}>Sleep debt this week: <strong>{fmtDur(debt)}</strong>. Lighter bars are under goal. Bed by {fmtClock(bedtimeTarget(state, today))} meets your goal.</p>
      </div>

      <div className="card stack" style={{ gap: 10 }}>
        <div className="between"><p className="lbl">Training vs rest</p><span style={{ fontSize: 11, color: 'var(--mut)' }}>G gym · B badminton · W walk · R rest</span></div>
        <div className="grid7">
          {week.map((w, i) => (
            <div key={i} className="stack" style={{ alignItems: 'center', gap: 4 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, background: w.rest ? 'var(--warnSoft)' : w.light ? 'var(--accSoft)' : 'var(--acc)', color: w.rest ? 'var(--warnInk2)' : w.light ? 'var(--accInk)' : 'var(--onacc)', border: `1.5px solid ${w.rest ? 'var(--warn)' : 'transparent'}` }}>{w.tag}</div>
              <span style={{ fontSize: 11, color: 'var(--mut)' }}>{w.d}</span>
            </div>
          ))}
        </div>
        <Note tone={tip.tone} icon={tip.tone === 'good' ? 'sun' : 'moon'} title={tip.title.replace('tomorrow', `tomorrow (${tomorrow})`)} text={tip.text} />
      </div>
    </div>
  );
}
