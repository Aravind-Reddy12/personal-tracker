import { useStore } from '../lib/store.jsx';
import { latestWeight } from '../lib/calc.js';
import { ageOn, dayEnergy, fmtDay, sortedWeights } from '../lib/energy.js';
import { fmtInt } from '../lib/time.js';
import { CardTitle, BodyFields, Header, LinkRow } from '../ui.jsx';

/** Your details: what the resting burn is worked out from. Saved as you type. */
export default function Details() {
  const { state, realToday: today, setProfile } = useStore();
  const { birth, sex, heightCm, name } = state.profile;
  const e = dayEnergy(state, today, 0);
  const age = ageOn(birth, today);
  const w = sortedWeights(state, today);
  const last = w[w.length - 1];
  return (
    <div className="page">
      <Header back eyebrow="Profile" title="Your details" />
      <div className="card stack">
        <p className="sub" style={{ fontSize: 13 }}>These set how much your body burns. Everything stays on this device.</p>
        <label className="field">Your name<input value={name} onChange={(ev) => setProfile({ name: ev.target.value })} /></label>
        <BodyFields birth={birth} sex={sex} onChange={setProfile} />
        {age !== null && <p className="sub" style={{ marginTop: -6 }}>Age {age}. It updates by itself in your birth month.</p>}
        <label className="field">Height (cm)<input inputMode="numeric" value={heightCm || ''} onChange={(ev) => setProfile({ heightCm: parseInt(ev.target.value.replace(/\D/g, ''), 10) || 0 })} /></label>
        <LinkRow href="#/weight" title={`Weight: ${latestWeight(state, today).toFixed(1)} kg`} text={last ? `Last weighed ${fmtDay(last.date, today)}. Log one for any day.` : 'Log a weight for any day.'} />
      </div>
      <div className="card stack" style={{ gap: 6 }}>
        <CardTitle icon="flame">Your body burns just to survive, about</CardTitle>
        <p className="big" style={{ fontSize: 36, lineHeight: 1.15 }}>{fmtInt(e.rest)} <span className="unit" style={{ fontSize: 14 }}>kcal a day</span></p>
        <p className="sub" style={{ fontSize: 13 }}>With desk work and normal moving around: {fmtInt(e.rest + e.living)}. Workouts are added on top.</p>
        {(!birth || !sex) && <p className="sub warn-t">{!birth ? 'Using age 30 until you add your birth month. ' : ''}{!sex ? 'With sex not set, this is midway between the male and female formulas.' : ''}</p>}
      </div>
      <div className="card stack" style={{ gap: 10, fontSize: 14, lineHeight: 1.45 }}>
        <CardTitle icon="eye">How it stays honest</CardTitle>
        <p>Weigh in once a week, in the morning. After about 4 weeks, the app compares the scale with your logged food and corrects your burn.</p>
        <p>Days with a missing meal are left out, and drops in your first week count as water.</p>
      </div>
      <a href="#/goal-date" className="btn" style={{ height: 48, borderRadius: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}>See your goal date</a>
    </div>
  );
}
