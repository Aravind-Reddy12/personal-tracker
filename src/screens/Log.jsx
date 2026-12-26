import { useEffect, useRef, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { ACTIVITIES, CHECKS, NAP_KINDS, burnKcal, dayGaming, latestWeight, targets } from '../lib/calc.js';
import { dateKey, fmtDur, nowTime, spanMin, fromMin, toMin } from '../lib/time.js';
import { DayBar, Scale, useToast } from '../ui.jsx';

const TYPES = ['Activity', 'Food', 'Sleep', 'Gaming', 'Rest', 'Weight'];
const LINKS = { Food: '#/food', Sleep: '#/sleep', Weight: '#/weight' };
const RESTS = ['Full rest day', 'Active recovery (light walk, stretching)', ...NAP_KINDS.map((n) => `${n.kind}, ${n.min} min`)];
const napOf = (r) => NAP_KINDS.find((n) => r.startsWith(n.kind));

export default function Log({ query }) {
  const { state, today, isPast, addActivity, addGaming, addNap, addRest, setCheckin, setProfile, setTimer } = useStore();
  const toast = useToast();
  const [type, setType] = useState(TYPES.includes(query.type) ? query.type : 'Activity');
  const [kind, setKind] = useState('Badminton');
  const [min, setMin] = useState('60');
  const [start, setStart] = useState(() => fromMin(toMin(nowTime()) - 60));
  const [intensity, setIntensity] = useState('Moderate');
  const [gStart, setGStart] = useState(() => fromMin(toMin(nowTime()) - 60));
  const [gEnd, setGEnd] = useState(nowTime());
  const [rest, setRest] = useState(RESTS[0]);
  const [, setNow] = useState(0);

  useEffect(() => { if (TYPES.includes(query.type)) setType(query.type); }, [query.type]);
  const checkinRef = useRef(null);
  useEffect(() => { if (query.focus === 'checkin') setTimeout(() => checkinRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }, [query.focus]);
  const running = state.timers.gamingStart;
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setNow((n) => n + 1), 15000);
    return () => clearInterval(id);
  }, [running]);

  const kg = latestWeight(state, today);
  const mins = Math.max(0, parseInt(min, 10) || 0);
  const kcal = burnKcal(kind, mins, intensity, kg);
  const ci = state.checkins[today] || {};
  const t = targets(state);
  const gamingToday = dayGaming(state, today).min;
  const more = !!state.profile.showMoreChecks;
  const checks = CHECKS.filter((c) => (!c.work || state.work.toggles.stress) && (more || c.core));

  const canSave = (type === 'Activity' && mins > 0) || (type === 'Gaming' && spanMin(gStart, gEnd) > 0) || type === 'Rest';

  function save() {
    if (type === 'Activity') {
      addActivity({ kind, min: mins, intensity, time: start, kcal });
      toast({ title: `${kind} logged`, text: `${mins} min, about ${kcal} kcal`, icon: 'chart' });
    } else if (type === 'Gaming') {
      addGaming({ start: gStart, end: gEnd });
      toast({ title: 'Gaming logged', text: fmtDur(spanMin(gStart, gEnd)), icon: 'game' });
    } else if (type === 'Rest' && napOf(rest)) {
      const n = napOf(rest);
      addNap({ start: fromMin(toMin(nowTime()) - n.min), end: nowTime(), kind: n.kind });
      toast({ title: `${n.kind} logged`, text: `${n.min} min`, icon: 'moon' });
    } else if (type === 'Rest') {
      addRest(rest);
      toast({ title: 'Rest logged', text: rest, icon: 'moon' });
    }
    window.location.hash = '#/';
  }

  function stopTimer() {
    const s = new Date(running);
    const from = `${String(s.getHours()).padStart(2, '0')}:${String(s.getMinutes()).padStart(2, '0')}`;
    const to = nowTime();
    setTimer('gamingStart', null);
    if (spanMin(from, to) >= 1) {
      addGaming({ start: from, end: to, date: dateKey() });
      toast({ title: 'Gaming session saved', text: fmtDur(spanMin(from, to)), icon: 'game' });
    }
  }

  const elapsed = running ? Math.round((Date.now() - new Date(running).getTime()) / 60000) : 0;

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <p className="lbl">Quick log</p>
          <h1 className="big h1">What did you do?</h1>
        </div>
        <button type="button" className="btn" onClick={save} disabled={!canSave}>Save</button>
      </div>

      <DayBar />

      <div className="grid3">
        {TYPES.map((n) => (LINKS[n]
          ? <a key={n} href={LINKS[n]} className="type">{n} ›</a>
          : <button key={n} type="button" className={`type${type === n ? ' on' : ''}`} aria-pressed={type === n} onClick={() => setType(n)}>{n}</button>))}
      </div>

      {type === 'Activity' && (
        <div className="card stack" style={{ gap: 14 }}>
          <p className="lbl">Activity</p>
          <div className="chips">
            {Object.keys(ACTIVITIES).map((n) => (
              <button key={n} type="button" className={`chip${kind === n ? ' on' : ''}`} aria-pressed={kind === n} onClick={() => setKind(n)}>{n}</button>
            ))}
          </div>
          <div className="grid2">
            <label className="field">Duration (min)<input value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))} inputMode="numeric" /></label>
            <label className="field">Start time<input type="time" value={start} onChange={(e) => setStart(e.target.value)} /></label>
          </div>
          <div className="chips" style={{ marginTop: -6 }}>
            {['30', '45', '60', '90', '120'].map((n) => (
              <button key={n} type="button" className={`chip${min === n ? ' on' : ''}`} style={{ minHeight: 32, padding: '0 12px', fontSize: 12 }} aria-pressed={min === n} onClick={() => setMin(n)}>{+n >= 60 ? fmtDur(+n) : `${n}m`}</button>
            ))}
          </div>
          <div className="stack" style={{ gap: 6 }}>
            <span className="lbl" style={{ fontSize: 12 }}>Intensity</span>
            <div className="grid3" style={{ gap: 6 }}>
              {['Easy', 'Moderate', 'Hard'].map((n) => (
                <button key={n} type="button" className={`seg${intensity === n ? ' on' : ''}`} aria-pressed={intensity === n} onClick={() => setIntensity(n)}>{n}</button>
              ))}
            </div>
          </div>
          <div className="between" style={{ alignItems: 'center', background: 'var(--accSoft)', borderRadius: 12, padding: '10px 12px' }}>
            <span style={{ fontSize: 13, color: 'var(--accInk)' }}>Estimated burn at {kg} kg</span>
            <span className="big" style={{ fontSize: 20, color: 'var(--accInk)' }}>{kcal} kcal</span>
          </div>
        </div>
      )}

      {type === 'Gaming' && (
        <div className="card stack" style={{ gap: 14 }}>
          <p className="lbl">Gaming on laptop</p>
          {running && !isPast ? (
            <div className="stack">
              <div className="between" style={{ alignItems: 'center' }}>
                <span className="live" style={{ fontSize: 15 }}>Timer running</span>
                <span className="big" style={{ fontSize: 24 }}>{fmtDur(elapsed)}</span>
              </div>
              <button type="button" className="btn block" onClick={stopTimer}>Stop and save</button>
            </div>
          ) : (
            <>
              <div className="grid2">
                <label className="field">Started<input type="time" value={gStart} onChange={(e) => setGStart(e.target.value)} /></label>
                <label className="field">Stopped<input type="time" value={gEnd} onChange={(e) => setGEnd(e.target.value)} /></label>
              </div>
              {!isPast && <button type="button" className="btn ghost pur block" onClick={() => { setTimer('gamingStart', new Date().toISOString()); toast({ title: 'Gaming timer started', text: `I'll nudge you at your ${fmtDur(t.gaming)} cap`, icon: 'game' }); }}>Start a live timer instead</button>}
            </>
          )}
          <p style={{ fontSize: 13, lineHeight: 1.45, color: 'var(--mut)' }}>
            {fmtDur(gamingToday)} {isPast ? 'that day' : 'today'}, cap {fmtDur(t.gaming)}. Gaming after 11 pm pushes your bedtime and lowers tomorrow's Mind score.
          </p>
        </div>
      )}

      {type === 'Rest' && (
        <div className="card stack">
          <p className="lbl">Rest</p>
          {RESTS.map((n) => (
            <button key={n} type="button" className={`seg${rest === n ? ' on' : ''}`} aria-pressed={rest === n} onClick={() => setRest(n)} style={{ minHeight: 52, textAlign: 'left', padding: '0 14px', fontSize: 14, color: 'var(--ink)' }}>{n}</button>
          ))}
        </div>
      )}

      {canSave && !(type === 'Gaming' && running && !isPast) && (
        <button type="button" className="btn block" onClick={save} style={{ borderRadius: 24 }}>
          {type === 'Activity' ? `Save ${kind.toLowerCase()} · ${kcal} kcal` : type === 'Gaming' ? `Save ${fmtDur(spanMin(gStart, gEnd))} of gaming` : `Save: ${rest.split(' (')[0].toLowerCase()}`}
        </button>
      )}

      <div className="card stack" style={{ gap: 10, scrollMarginTop: 16 }} ref={checkinRef}>
        <div className="between"><p className="lbl">Daily check-in</p><span className="sub">{Object.keys(ci).length ? 'Saved' : '10 seconds'}</span></div>
        {['Body', 'Mind'].map((g) => (
          <div key={g} className="stack" style={{ gap: 8 }}>
            <p className="lbl sm" style={{ textTransform: 'uppercase', letterSpacing: '.06em' }}>{g}</p>
            {checks.filter((c) => c.g === g).map((c) => (
              <div key={c.k} className="stack" style={{ gap: 2 }}>
                <Scale label={c.k} labelWidth={86} value={ci[c.k]} onPick={(v) => setCheckin(today, c.k, v)} />
                {more && c.hint && <span className="sub" style={{ fontSize: 11, paddingLeft: 2 }}>{c.hint}</span>}
              </div>
            ))}
          </div>
        ))}
        <button type="button" className="link" style={{ alignSelf: 'flex-start' }} onClick={() => setProfile({ showMoreChecks: !more })}>{more ? 'Show fewer questions' : 'More questions: back & neck, eye strain, focus, calm…'}</button>
        <p className="sub">1 is low, 5 is high. For soreness, back &amp; neck, eye strain and work stress, 5 means a lot.</p>
      </div>
    </div>
  );
}
