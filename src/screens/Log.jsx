import { useEffect, useRef, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { ACTIVITIES, CHECKS, NAP_KINDS, burnKcal, dayGaming, latestWeight, targets, walkFromSteps } from '../lib/calc.js';
import { dateKey, fmtDur, fmtInt, nowTime, spanMin, fromMin, toMin } from '../lib/time.js';
import { CardTitle, DayBar, Scale, useToast } from '../ui.jsx';

const TYPES = ['Activity', 'Food', 'Sleep', 'Gaming', 'Rest', 'Weight'];
const LINKS = { Food: '#/food', Sleep: '#/sleep', Weight: '#/weight' };
const RESTS = ['Full rest day', 'Active recovery (light walk, stretching)', ...NAP_KINDS.map((n) => `${n.kind}, ${n.min} min`)];
const PACES = { Easy: 'Slow', Moderate: 'Normal', Hard: 'Brisk' };
const napOf = (r) => NAP_KINDS.find((n) => r.startsWith(n.kind));

export default function Log({ query }) {
  const { state, today, isPast, addActivity, addGaming, addNap, addRest, setCheckin, setProfile, setTimer } = useStore();
  const toast = useToast();
  const [type, setType] = useState(TYPES.includes(query.type) ? query.type : 'Activity');
  // Nothing is picked up front, so Save can't log a session nobody chose.
  const [kind, setKind] = useState(null);
  const [min, setMin] = useState('60');
  // Walks are logged by steps, or by time if you don't know them.
  const [walkBy, setWalkBy] = useState('Steps');
  const [steps, setSteps] = useState('');
  const [start, setStart] = useState(() => fromMin(toMin(nowTime()) - 60));
  const [intensity, setIntensity] = useState('Moderate');
  const [gStart, setGStart] = useState(() => fromMin(toMin(nowTime()) - 60));
  const [gEnd, setGEnd] = useState(nowTime());
  const [gTouched, setGTouched] = useState(false);
  const [rest, setRest] = useState(null);
  const [ciTouched, setCiTouched] = useState(false);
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
  const bySteps = kind === 'Walking' && walkBy === 'Steps';
  const stepCount = parseInt(steps, 10) || 0;
  const walk = walkFromSteps(stepCount, state.profile.heightCm, intensity);
  const mins = bySteps ? walk.min : Math.max(0, parseInt(min, 10) || 0);
  const kcal = kind ? burnKcal(kind, mins, intensity, kg) : 0;
  const ci = state.checkins[today] || {};
  const t = targets(state);
  const gamingToday = dayGaming(state, today).min;
  const more = !!state.profile.showMoreChecks;
  const checks = CHECKS.filter((c) => (!c.work || state.work.toggles.stress) && (more || c.core));

  const timing = !!running && !isPast;
  // A session the labelled button at the bottom can save.
  const hasSession = (type === 'Activity' && !!kind && mins > 0) || (type === 'Gaming' && !timing && spanMin(gStart, gEnd) > 0) || (type === 'Rest' && !!rest);
  // The top Save doesn't say what it saves, so it skips gaming times that are still the prefilled guess.
  const picked = hasSession && (type !== 'Gaming' || gTouched);
  // Picked an activity but gave no duration or steps: wait for them instead of dropping the session.
  const incomplete = type === 'Activity' && !!kind && !mins;
  const canSave = picked || (ciTouched && !incomplete);

  function save(session) {
    if (!session) {
      // Check-in answers are stored as they are tapped; this only confirms it.
      toast({ title: 'Check-in saved', text: 'No activity, gaming or rest added', icon: 'chart' });
    } else if (type === 'Activity') {
      addActivity({ kind, min: mins, intensity, time: start, kcal, ...(bySteps && { steps: stepCount }) });
      toast({ title: `${kind} logged`, text: bySteps ? `${fmtInt(stepCount)} steps, about ${fmtDur(mins)} and ${kcal} kcal` : `${mins} min, about ${kcal} kcal`, icon: 'chart' });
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
        <button type="button" className="btn" onClick={() => save(picked)} disabled={!canSave}>Save</button>
      </div>

      <DayBar />

      <div className="grid3" data-tour="log">
        {TYPES.map((n) => (LINKS[n]
          ? <a key={n} href={LINKS[n]} className="type">{n} ›</a>
          : <button key={n} type="button" className={`type${type === n ? ' on' : ''}`} aria-pressed={type === n} onClick={() => setType(n)}>{n}</button>))}
      </div>

      {type === 'Activity' && (
        <div className="card stack" data-tour="log" style={{ gap: 14 }}>
          <CardTitle icon="pulse">Activity</CardTitle>
          <div className="chips">
            {Object.keys(ACTIVITIES).map((n) => (
              <button key={n} type="button" className={`chip${kind === n ? ' on' : ''}`} aria-pressed={kind === n} onClick={() => setKind(kind === n ? null : n)}>{n}</button>
            ))}
          </div>
          {!kind && <p className="sub">Pick one to log a session. For just the check-in, scroll down.</p>}
          {kind && (<>
          {kind === 'Walking' && (
            <div className="grid2" style={{ gap: 6 }}>
              {['Steps', 'Time'].map((n) => (
                <button key={n} type="button" className={`seg${walkBy === n ? ' on' : ''}`} aria-pressed={walkBy === n} onClick={() => setWalkBy(n)}>{n}</button>
              ))}
            </div>
          )}
          <div className="grid2">
            {bySteps
              ? <label className="field">Steps on this walk<input value={steps} placeholder="e.g. 4000" maxLength={5} onChange={(e) => setSteps(e.target.value.replace(/\D/g, ''))} inputMode="numeric" /></label>
              : <label className="field">Duration (min)<input value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))} inputMode="numeric" /></label>}
            <label className="field">Start time<input type="time" value={start} onChange={(e) => setStart(e.target.value)} /></label>
          </div>
          <div className="chips" style={{ marginTop: -6 }}>
            {(bySteps ? ['2000', '3000', '4000', '5000'] : ['30', '45', '60', '90', '120']).map((n) => {
              const on = (bySteps ? steps : min) === n;
              return <button key={n} type="button" className={`chip${on ? ' on' : ''}`} style={{ minHeight: 32, padding: '0 12px', fontSize: 12 }} aria-pressed={on} onClick={() => (bySteps ? setSteps(n) : setMin(n))}>{bySteps ? fmtInt(+n) : +n >= 60 ? fmtDur(+n) : `${n}m`}</button>;
            })}
          </div>
          {bySteps && <p className="sub">Count only this walk, not your phone's total for the day. Everyday steps are already in your daily burn.</p>}
          <div className="stack" style={{ gap: 6 }}>
            <span className="lbl" style={{ fontSize: 12 }}>{bySteps ? 'Pace' : 'Intensity'}</span>
            <div className="grid3" style={{ gap: 6 }}>
              {['Easy', 'Moderate', 'Hard'].map((n) => (
                <button key={n} type="button" className={`seg${intensity === n ? ' on' : ''}`} aria-pressed={intensity === n} onClick={() => setIntensity(n)}>{bySteps ? PACES[n] : n}</button>
              ))}
            </div>
          </div>
          <div className="between" style={{ alignItems: 'center', background: 'var(--accSoft)', borderRadius: 12, padding: '10px 12px' }}>
            <span style={{ fontSize: 13, color: 'var(--accInk)' }}>{!bySteps ? `Estimated burn at ${kg} kg` : mins ? `About ${fmtDur(mins)}, ${walk.km.toFixed(1)} km` : 'Enter your steps'}</span>
            <span className="big" style={{ fontSize: 20, color: 'var(--accInk)' }}>{kcal} kcal</span>
          </div>
          </>)}
        </div>
      )}

      {type === 'Gaming' && (
        <div className="card stack" style={{ gap: 14 }}>
          <CardTitle icon="game">Gaming on laptop</CardTitle>
          {timing ? (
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
                <label className="field">Started<input type="time" value={gStart} onChange={(e) => { setGStart(e.target.value); setGTouched(true); }} /></label>
                <label className="field">Stopped<input type="time" value={gEnd} onChange={(e) => { setGEnd(e.target.value); setGTouched(true); }} /></label>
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
          <CardTitle icon="moon">Rest</CardTitle>
          {RESTS.map((n) => (
            <button key={n} type="button" className={`seg${rest === n ? ' on' : ''}`} aria-pressed={rest === n} onClick={() => setRest(rest === n ? null : n)} style={{ minHeight: 52, textAlign: 'left', padding: '0 14px', fontSize: 14, color: 'var(--ink)' }}>{n}</button>
          ))}
        </div>
      )}

      {hasSession && (
        <button type="button" className="btn block" onClick={() => save(true)} style={{ borderRadius: 24 }}>
          {type === 'Activity' ? `Save ${kind.toLowerCase()} · ${kcal} kcal` : type === 'Gaming' ? `Save ${fmtDur(spanMin(gStart, gEnd))} of gaming` : `Save: ${rest.split(' (')[0].toLowerCase()}`}
        </button>
      )}

      <div className="card stack" style={{ gap: 10, scrollMarginTop: 16 }} ref={checkinRef}>
        <div className="between"><CardTitle icon="sun">Daily check-in</CardTitle><span className="sub">{Object.keys(ci).length ? 'Saved' : '10 seconds'}</span></div>
        {['Body', 'Mind'].map((g) => (
          <div key={g} className="stack" style={{ gap: 8 }}>
            <p className="lbl sm" style={{ textTransform: 'uppercase', letterSpacing: '.06em' }}>{g}</p>
            {checks.filter((c) => c.g === g).map((c) => (
              <div key={c.k} className="stack" style={{ gap: 2 }}>
                <Scale label={c.k} labelWidth={86} value={ci[c.k]} onPick={(v) => { setCheckin(today, c.k, v); setCiTouched(true); }} />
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
