import { useMemo } from 'react';
import { useStore } from '../lib/store.jsx';
import { bedClock, bedTarget, targets } from '../lib/calc.js';
import { BREAKS_GOAL, allStreaks, streakSettings } from '../lib/streaks.js';
import { fmtDur } from '../lib/time.js';
import { CardTitle, Header, Icon, Note, Toggle } from '../ui.jsx';

function Stepper({ text, less, more, lessLabel, moreLabel }) {
  return (
    <div className="stepper" style={{ marginLeft: 52 }}>
      <button type="button" style={{ width: 48 }} aria-label={lessLabel} disabled={!less} onClick={less}>−</button>
      <span aria-live="polite" style={{ fontSize: 15 }}>{text}</span>
      <button type="button" style={{ width: 48 }} aria-label={moreLabel} disabled={!more} onClick={more}>+</button>
    </div>
  );
}

/** Streaks run by themselves. This is where to change a target or turn one off. */
export default function StreakSettings() {
  const { state, realToday: today, setProfile } = useStore();
  const set = streakSettings(state);
  const t = targets(state);
  const bed = bedTarget(state);
  const have = useMemo(() => allStreaks(state, today), [state, today]);
  const save = (p) => setProfile({ streaks: { ...state.profile.streaks, ...p } });
  const goal = state.goals.find((g) => g.kind === 'activity' && g.target > 0);

  const row = (id, icon, title, text, extra) => (have.some((s) => s.id === id) ? (
    <div key={id} className="stack">
      <div className="row" style={{ gap: 12, minHeight: 48 }}>
        <span className="tile-ic"><Icon name={icon} size={20} /></span>
        <div style={{ flex: 1 }}><p style={{ fontSize: 14, fontWeight: 700 }}>{title}</p><p className="sub">{text}</p></div>
        <Toggle on={!!set[id]} label={title} onChange={(v) => save({ [id]: v })} />
      </div>
      {set[id] && extra}
    </div>
  ) : null);
  const days = (key, what) => {
    const n = set[key];
    return <Stepper text={`${n} day${n === 1 ? '' : 's'} a week`} lessLabel={`One day fewer, ${what}`} moreLabel={`One day more, ${what}`} less={n > 1 ? () => save({ [key]: n - 1 }) : null} more={n < 7 ? () => save({ [key]: n + 1 }) : null} />;
  };
  // Before there are 3 nights to average, stepping starts from 11:00 pm.
  const bedStep = (n) => save({ bedAt: bed.at === null ? 23 * 60 : Math.max(19 * 60, Math.min(29 * 60, bed.at + n)) });

  return (
    <div className="page">
      <Header back="#/streaks" eyebrow="Streaks" title="Adjust your streaks" />
      <Note tone="good" icon="flame" title="These started on their own" text="You don't need to set anything. Change a target or turn one off if you like." />
      <div className="card stack">
        <CardTitle icon="sun">Daily</CardTitle>
        {row('deficit', 'food', 'In a calorie deficit', 'A bigger deficit earns nothing extra')}
        {row('bed', 'moon', 'In bed on time', bed.own ? 'The time you set' : bed.at === null ? 'Set from your average after 3 nights' : `Your average, ${bedClock(bed.average)}, rounded up`, (
          <>
            <Stepper text={bed.at === null ? 'Automatic' : `By ${bedClock(bed.at)}`} lessLabel="15 minutes earlier" moreLabel="15 minutes later" less={() => bedStep(-15)} more={() => bedStep(15)} />
            {bed.own && <button type="button" className="seg" style={{ marginLeft: 52, height: 44, color: 'var(--brInk)' }} onClick={() => save({ bedAt: null })}>Go back to my average</button>}
          </>
        ))}
        {row('log', 'pen', 'Logging', 'Anything logged that day')}
      </div>
      <div className="card stack">
        <CardTitle icon="flame">Weekly, rest days never break these</CardTitle>
        {row('workout', 'pulse', 'Workouts', 'Walks, badminton and gym all count, from 20 min', days('workoutDays', 'workouts'))}
        {row('gaming', 'game', `Gaming under ${fmtDur(t.gaming)}`, 'Your daily cap, on this many days', days('gamingDays', 'gaming'))}
      </div>
      <div className="card stack">
        <CardTitle icon="plus">More you can turn on</CardTitle>
        {goal && row('activity', 'pulse', `${goal.activity} ${goal.target} times a week`, 'From your goals')}
        {row('sleep', 'sun', `Sleep ${fmtDur(t.sleep)}`, 'From your goals')}
        {row('protein', 'food', `Eat ${t.protein} g protein`, 'From your goals')}
        {row('breaks', 'stand', `${BREAKS_GOAL} move breaks on work days`, 'Skips weekends, leave and holidays')}
      </div>
      <p className="sub" style={{ padding: '0 4px' }}>Turning a streak on counts back through the days you have already logged. Changing a target recounts them.</p>
    </div>
  );
}
