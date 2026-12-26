import { useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { NAP_KINDS, advice, asleepMin, bedtimeTarget, dayActivity, dayNaps, daySleep, isRestDay, napKind, sleepBuffer, targets } from '../lib/calc.js';
import { activityLetter } from '../lib/insights.js';
import { addDays, dateKey, fmtClock, fmtDur, fromMin, lastNDays, nowTime, spanMin, toMin, weekdayShort } from '../lib/time.js';
import { DayBar, Header, Note, Scale, useToast } from '../ui.jsx';

const BUFFERS = [0, 10, 15, 20, 30];

const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export default function Sleep() {
  const { state, today, isPast, addSleep, addNap, remove, setProfile, setSleepQuality, setTimer } = useStore();
  const toast = useToast();
  const t = targets(state);
  const last = daySleep(state, today);
  const [bed, setBed] = useState(last?.bed || '23:30');
  const [wake, setWake] = useState(last?.wake || '07:00');
  const buf = sleepBuffer(state);
  const [buffer, setBuffer] = useState(last?.buffer ?? buf);
  const [editing, setEditing] = useState(!last);
  const [napFrom, setNapFrom] = useState(() => fromMin(toMin(nowTime()) - 20));
  const [napTo, setNapTo] = useState(nowTime());
  const bedStart = state.timers.bedStart;
  const napStart = state.timers.napStart;
  const naps = dayNaps(state, today);

  // Timers always save to the real date; the quick buttons and custom times save to the day you're viewing.
  function saveNap(start, end, date) {
    const min = spanMin(start, end);
    if (min < 5) { toast({ title: 'Too short to count as a nap', icon: 'moon' }); return; }
    addNap({ start, end, ...(date ? { date } : {}) });
    toast({ title: `${napKind(min)} logged`, text: fmtDur(min), icon: 'moon' });
  }

  function wokeUp() {
    const from = hhmm(new Date(bedStart));
    const to = nowTime();
    const span = spanMin(from, to);
    setTimer('bedStart', null);
    // A short daytime sleep is a nap, so it doesn't replace last night.
    const h = toMin(from) / 60;
    if (span <= 180 && h >= 9 && h < 20) { saveNap(from, to, dateKey()); return; }
    if (span < 60) { toast({ title: 'Too short to count as sleep', text: 'Bed timer cleared', icon: 'moon' }); return; }
    const sl = { date: dateKey(), bed: from, wake: to, quality: 3, buffer: buf };
    addSleep(sl);
    setBed(sl.bed); setWake(sl.wake); setBuffer(buf); setEditing(false);
    toast({ title: 'Good morning', text: `You slept about ${fmtDur(asleepMin(from, to, buf))}`, icon: 'sun' });
  }

  function napUp() {
    const from = hhmm(new Date(napStart));
    setTimer('napStart', null);
    saveNap(from, nowTime(), dateKey());
  }

  const days = lastNDays(today, 7);
  const goalPx = 112;
  const nights = days.map((d) => {
    const s = daySleep(state, d);
    const h = s ? s.min / 60 : 0;
    return { d: weekdayShort(d), h, px: s ? Math.min(138, Math.round((s.min / t.sleep) * goalPx)) : 0, ok: s && s.min >= t.sleep, tip: s ? `${weekdayShort(d)}: ${fmtDur(s.min)}` : `${weekdayShort(d)}: not logged` };
  });
  const debt = days.reduce((a, d) => { const s = daySleep(state, d); return s ? a + Math.max(0, t.sleep - s.min - dayNaps(state, d).min) : a; }, 0);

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
      <Header eyebrow="Sleep & rest" title={isPast ? 'Night before' : 'Last night'} right={
        isPast ? null : bedStart
          ? <button type="button" className="btn" onClick={wokeUp}>I'm awake</button>
          : <button type="button" className="btn ghost" onClick={() => { setTimer('bedStart', new Date().toISOString()); toast({ title: 'Good night', text: 'Tap “I’m awake” when you get up', icon: 'moon' }); }}>Going to bed</button>
      } />

      <DayBar />

      {bedStart && !isPast && <Note tone="info" icon="moon" title={`In bed since ${fmtClock(hhmm(new Date(bedStart)))}`} text={`Counting you asleep from about ${fmtClock(fromMin(new Date(bedStart).getHours() * 60 + new Date(bedStart).getMinutes() + buf))} (${buf} min to fall asleep). Tap “I'm awake” when you get up. A short daytime sleep is saved as a nap.`} />}

      <div className="card stack" data-tour="sleep">
        {editing ? (
          <>
            <div className="grid2">
              <label className="field">Bedtime<input type="time" value={bed} onChange={(e) => setBed(e.target.value)} /></label>
              <label className="field">Woke up<input type="time" value={wake} onChange={(e) => setWake(e.target.value)} /></label>
            </div>
            <BufferPick value={buffer} onPick={setBuffer} />
            <div className="between" style={{ alignItems: 'center' }}>
              <span className="sub">That is {fmtDur(asleepMin(bed, wake, buffer))} asleep{buffer ? `, after ${buffer} min to fall asleep` : ''}</span>
              <button type="button" className="btn sm" onClick={() => { addSleep({ date: today, bed, wake, buffer, quality: last?.quality || 3 }); setProfile({ sleepBuffer: buffer }); setEditing(false); }}>Save</button>
            </div>
          </>
        ) : (
          <button type="button" onClick={() => { setBed(last.bed); setWake(last.wake); setBuffer(last.buffer ?? buf); setEditing(true); }} className="stack" aria-label="Edit last night's sleep" style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', color: 'inherit', cursor: 'pointer', gap: 6 }}>
            <div className="grid3" style={{ width: '100%' }}>
              <div><p className="lbl sm">Bedtime</p><p className="big" style={{ fontSize: 20, marginTop: 2 }}>{fmtClock(last.bed)}</p></div>
              <div><p className="lbl sm">Woke up</p><p className="big" style={{ fontSize: 20, marginTop: 2 }}>{fmtClock(last.wake)}</p></div>
              <div><p className="lbl sm">Slept</p><p className="big" style={{ fontSize: 20, marginTop: 2, color: last.min < t.sleep ? 'var(--warnInk)' : 'var(--accInk)' }}>{fmtDur(last.min)}</p></div>
            </div>
            {!!last.buffer && <span className="sub">Fell asleep about {fmtClock(fromMin(toMin(last.bed) + last.buffer))}, {last.buffer} min after going to bed</span>}
          </button>
        )}
        {last && <Scale label="Quality" labelWidth={58} value={last.quality} onPick={(v) => setSleepQuality(today, v)} />}
      </div>

      <div className="card stack" style={{ gap: 10 }}>
        <div className="between"><p className="lbl">{isPast ? 'Naps that day' : 'Naps today'}</p><span className="sub">{naps.min ? fmtDur(naps.min) : 'None yet'}</span></div>
        {napStart && !isPast ? (
          <div className="between" style={{ alignItems: 'center' }}>
            <span className="live" style={{ fontSize: 14 }}>Napping since {fmtClock(hhmm(new Date(napStart)))}</span>
            <button type="button" className="btn sm" onClick={napUp}>I'm up</button>
          </div>
        ) : (
          <>
            <div className="grid2">
              {NAP_KINDS.map((n) => (
                <button key={n.kind} type="button" className="seg" style={{ height: 'auto', padding: '8px 10px', textAlign: 'left' }} onClick={() => saveNap(fromMin(toMin(nowTime()) - n.min), nowTime())}>
                  <span style={{ display: 'block', fontSize: 14 }}>{n.kind} · {n.min}m</span>
                  <span style={{ display: 'block', fontSize: 11, fontWeight: 500, color: 'var(--mut)' }}>{isPast ? 'Add one to this day' : 'Just woke up from one'}</span>
                </button>
              ))}
            </div>
            <div className="grid2" style={{ alignItems: 'end' }}>
              <label className="field">From<input type="time" value={napFrom} onChange={(e) => setNapFrom(e.target.value)} /></label>
              <label className="field">To<input type="time" value={napTo} onChange={(e) => setNapTo(e.target.value)} /></label>
            </div>
            <div className="grid2">
              <button type="button" className="btn ghost sm" onClick={() => saveNap(napFrom, napTo)}>Add {fmtDur(spanMin(napFrom, napTo))} nap</button>
              <button type="button" className="btn ghost sm" disabled={isPast} onClick={() => { setTimer('napStart', new Date().toISOString()); toast({ title: 'Nap timer started', text: 'Tap “I’m up” when you wake', icon: 'moon' }); }}>Start nap timer</button>
            </div>
          </>
        )}
        {naps.items.length > 0 && (
          <div className="list">
            {naps.items.map((n) => (
              <div key={n.id} className="li">
                <span style={{ flex: 1, fontSize: 14, fontWeight: 600 }}>{n.kind}</span>
                <span className="sub">{n.start ? `${fmtClock(n.start)} · ` : ''}{fmtDur(n.min)}</span>
                <button type="button" className="x" aria-label={`Delete ${n.kind}`} onClick={() => remove('naps', n.id)}>×</button>
              </div>
            ))}
          </div>
        )}
        <p className="sub">Power naps (up to 30 min) give a quick lift. Naps count toward your sleep debt and nudge up your Body and Mind scores.</p>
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
        <p style={{ fontSize: 13, color: 'var(--ink2)' }}>Sleep debt this week: <strong>{fmtDur(debt)}</strong>{debt ? ' (after naps)' : ''}. Lighter bars are under goal. Bed by {fmtClock(bedtimeTarget(state, today))} meets your goal, with {buf} min to fall asleep.</p>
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

function BufferPick({ value, onPick }) {
  return (
    <div className="stack" style={{ gap: 6 }}>
      <span className="lbl" style={{ fontSize: 12 }}>Time to fall asleep</span>
      <div className="grid5">
        {BUFFERS.map((b) => (
          <button key={b} type="button" className={`seg${value === b ? ' on' : ''}`} aria-pressed={value === b} onClick={() => onPick(b)}>{b ? `${b}m` : 'None'}</button>
        ))}
      </div>
    </div>
  );
}
