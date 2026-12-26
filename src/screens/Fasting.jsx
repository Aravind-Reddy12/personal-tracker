import { useEffect, useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { restOn } from '../lib/energy.js';
import { DEFAULT_PLAN, END_RANGE, HOURS, changePlan, fastStatus, fastingBlocked, isFastDay, opensAt, planOn, verdictText } from '../lib/fasting.js';
import { fmtDur, fmtInt, fromMin, nowTime, toMin } from '../lib/time.js';
import { Bar, CardTitle, Header, Icon, LinkRow, Note, Sheet, Toggle } from '../ui.jsx';

/** Fasting card on Food: the timer while you fast, otherwise whether today or tomorrow suits one. */
export function FastingCard() {
  const { state, today, isPast, setFastDay } = useStore();
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 30000);
    return () => clearInterval(id);
  }, []);
  const plan = planOn(state, today);
  if (!plan || fastingBlocked(state, today)) return null;

  const link = (text, date, on) => <button type="button" className="link" style={{ alignSelf: 'flex-start', minHeight: 44, margin: '-8px 0' }} onClick={() => setFastDay(date, on)}>{text}</button>;
  let body;
  if (isPast) {
    const fasted = isFastDay(state, today);
    body = <>
      <p style={{ fontSize: 14, lineHeight: 1.45 }}>{fasted ? `Counted as a fasting day, eating from ${fromMin(opensAt(plan))}.` : 'Not counted as a fasting day.'}</p>
      {link(fasted ? 'I did not fast' : 'I fasted this day', today, !fasted)}
    </>;
  } else {
    const s = fastStatus(state, today, toMin(nowTime()));
    const v = s.verdict && verdictText(s.verdict, s.day, s.opens);
    const note = v && <Note tone={v.tone} title={v.title} text={v.text} icon={v.tone === 'good' ? 'check' : 'clock'} />;
    if (s.phase === 'before' && s.fasting) {
      body = <>
        <div className="between">
          {s.since === null
            ? <p className="big" style={{ fontSize: 30 }}>{fmtDur(s.toGo)} <span className="unit" style={{ fontSize: 14 }}>until you can eat</span></p>
            : <><p className="big" style={{ fontSize: 30 }}>{fmtDur(s.since)} <span className="unit" style={{ fontSize: 14 }}>since you last ate</span></p>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--accInk)', whiteSpace: 'nowrap' }}>{fmtDur(s.toGo)} to go</span></>}
        </div>
        {s.since !== null && <div className="stack" style={{ gap: 6 }}>
          <Bar lg pct={s.pct} />
          <div className="between"><span className="sub">Last meal {s.lastAt}</span><span className="sub">Eat from {fromMin(s.opens)}</span></div>
        </div>}
        {note}
        <button type="button" className="btn ghost" onClick={() => setFastDay(today, false)}>Not today</button>
      </>;
    } else if (s.phase === 'open') {
      body = <p style={{ fontSize: 14, lineHeight: 1.45 }}>{s.fasting ? `You can eat now. Finish dinner by ${fromMin(plan.end)}.` : `Not fasting today, so eat as usual. Finish dinner by ${fromMin(plan.end)} if you want to fast tomorrow.`}</p>;
    } else if (s.fasting && !s.verdict.ok) {
      body = <><p style={{ fontSize: 14, lineHeight: 1.45 }}>Fasting {s.day} until {fromMin(s.opens)}. Eat sooner if you feel dizzy, shaky or weak.</p>{link('Have breakfast instead', s.date, false)}</>;
    } else if (!s.fasting && s.verdict.ok) {
      body = <><p style={{ fontSize: 14, lineHeight: 1.45 }}>Not fasting {s.day}. Breakfast counts as usual.</p>{link(`Fast ${s.day}`, s.date, true)}</>;
    } else {
      body = <>{note}{s.verdict.why === 'nosleep' && <a href="#/sleep" className="btn ghost" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>Log sleep</a>}{s.fasting ? link(`Not ${s.day}`, s.date, false) : link('Fast anyway', s.date, true)}</>;
    }
  }
  return (
    <div className="card stack">
      <div className="between" style={{ alignItems: 'center' }}>
        <CardTitle icon="clock">Fasting</CardTitle>
        <a href="#/fasting" className="link" style={{ display: 'flex', alignItems: 'center', minHeight: 44, margin: '-10px 0' }}>Settings</a>
      </div>
      {body}
    </div>
  );
}

/** The way in while fasting is off. Not shown to anyone it is unsafe for. */
export function TryFasting() {
  const { state, realToday } = useStore();
  if (planOn(state, realToday) || fastingBlocked(state, realToday)) return null;
  return <div className="card"><LinkRow plain href="#/fasting" title="Try fasting" text="Eat within set hours, and see which days suit it" /></div>;
}

const RISKS = ['are under 18', 'are pregnant or breastfeeding', 'have diabetes or low blood sugar', 'have, or have had, an eating disorder', 'are underweight', 'have a long-term illness or take daily medicine'];

export default function Fasting() {
  const { state, realToday: today, setProfile } = useStore();
  const [check, setCheck] = useState(false);
  const plan = planOn(state, today);
  const { hours, end } = plan || DEFAULT_PLAN;
  const save = (p) => setProfile({ fasting: changePlan(state, today, p && { hours, end, ...p }) });
  const opens = fromMin(opensAt({ hours, end }));
  const rules = [
    ['You slept 6 hours or more', 'Short nights make you hungrier the next day.'],
    ['You ate enough the day before', `At least what your body burns at rest, about ${fmtInt(restOn(state, today))} kcal.`],
    ['You have not worked out that morning', 'After badminton or the gym, eat instead of waiting. Walks are fine.'],
  ];

  if (fastingBlocked(state, today)) {
    return (
      <div className="page">
        <Header back="#/food" eyebrow="Food" title="Fasting" />
        <Note tone="warn" icon="clock" title="Fasting is not available for you" text="It is not safe under 18 or at a low weight, going by the age, height and weight in your details." />
      </div>
    );
  }
  return (
    <div className="page">
      <Header back="#/food" eyebrow="Food" title="Fasting" />
      <div className="card row">
        <div style={{ flex: 1, minWidth: 0 }}><p style={{ fontSize: 15, fontWeight: 700 }}>Intermittent fasting</p><p className="sub" style={{ marginTop: 2 }}>Eat within set hours, and see which days suit it</p></div>
        <Toggle on={!!plan} label="Intermittent fasting" onChange={(on) => (on ? setCheck(true) : save(null))} />
      </div>
      {plan && <>
        <div className="card stack">
          <CardTitle icon="clock">Hours without food</CardTitle>
          <div className="grid3" role="group" aria-label="Hours without food">
            {HOURS.map(([h, l]) => (
              <button key={h} type="button" className={`seg${h === hours ? ' on' : ''}`} aria-pressed={h === hours} onClick={() => save({ hours: h })} style={{ height: 64, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, padding: 0 }}>
                <span style={{ fontSize: 16, fontWeight: 800 }}>{h}h</span><span style={{ fontSize: 11 }}>{l}</span>
              </button>
            ))}
          </div>
          <div className="field">Finish dinner by
            <div className="stepper">
              <button type="button" aria-label="Earlier" disabled={end <= END_RANGE[0]} onClick={() => save({ end: end - 30 })}>−</button>
              <span aria-live="polite">{fromMin(end)}</span>
              <button type="button" aria-label="Later" disabled={end >= END_RANGE[1]} onClick={() => save({ end: end + 30 })}>+</button>
            </div>
          </div>
          <p style={{ fontSize: 16, fontWeight: 800 }}>Eat between {opens} and {fromMin(end)}</p>
          {hours === 16 && <p className="sub warn-t">Some research links 16-hour fasts to higher heart risk. It is not settled, so ask your doctor if you have a heart condition.</p>}
        </div>
        <div className="card stack">
          <CardTitle icon="check">The app suggests a fast when</CardTitle>
          {rules.map(([t, d]) => (
            <div key={t} className="row" style={{ alignItems: 'flex-start' }}>
              <Icon name="check" size={18} color="var(--acc)" width={2.4} />
              <div><p style={{ fontSize: 14, fontWeight: 700 }}>{t}</p><p className="sub" style={{ marginTop: 2 }}>{d}</p></div>
            </div>
          ))}
        </div>
        <div className="card stack" style={{ gap: 8, fontSize: 14, lineHeight: 1.45 }}>
          <p>{opensAt({ hours, end }) >= 11 * 60 ? 'A breakfast you skip for a fast does not count as a missing meal.' : `You can still have breakfast from ${opens}, so it counts as usual.`} Your calorie target stays the same.</p>
          <p>Feeling dizzy, shaky or weak? Stop and eat.</p>
          <button type="button" className="link" style={{ alignSelf: 'flex-start' }} onClick={() => setCheck(true)}>Who should not fast</button>
        </div>
      </>}
      {check && (
        <Sheet title="Check this first" onClose={() => setCheck(false)}>
          <p style={{ fontSize: 14, lineHeight: 1.45, fontWeight: 600 }}>Fasting is not safe for everyone. Skip it, or ask your doctor first, if you:</p>
          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 7, fontSize: 14, lineHeight: 1.4 }}>{RISKS.map((r) => <li key={r}>{r}</li>)}</ul>
          <button type="button" className="btn block" onClick={() => { if (!plan) save({}); setCheck(false); }}>None of these, {plan ? 'keep it on' : 'turn it on'}</button>
          <button type="button" className="btn ghost block" onClick={() => { if (plan) save(null); setCheck(false); }}>{plan ? 'Turn it off' : 'Not now'}</button>
        </Sheet>
      )}
    </div>
  );
}
