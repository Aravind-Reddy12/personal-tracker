import { useStore } from '../lib/store.jsx';
import { bmi, latestWeight } from '../lib/calc.js';
import { DEFICITS, dayEnergy, fmtDay, minTargetKg, noPlanReason, planDeficit, projection, sortedWeights, weightGoal } from '../lib/energy.js';
import { fmtInt } from '../lib/time.js';
import { CardTitle, Header, LinkRow, Note } from '../ui.jsx';

export const NO_PLAN = {
  young: ['No deficit plan under 18', 'Growing bodies need the energy. The app still shows your calorie balance.'],
  light: ['No deficit needed', 'You are at or below the healthy weight range, so your target is to eat what you burn.'],
  reached: ['You are at your target', 'Your daily target is now what you burn, to hold this weight.'],
  nogoal: ['Pick a target weight', 'Then you will see a date and how much to eat each day.'],
};

function Chart({ p }) {
  const ends = [p.plan, p.logged].filter(Boolean).map((x) => x.days);
  const max = Math.max(1, ...ends);
  const X = (d) => 34 + (d / max) * 250;
  return (
    <svg viewBox="0 0 318 132" width="100%" role="img" aria-label={`From ${p.now} kg today to ${p.target} kg around ${fmtDay(p.plan.date)}`} style={{ display: 'block' }}>
      <path d="M34 14H318" stroke="var(--line)" />
      <path d="M34 104H318" stroke="var(--bd)" />
      <g fontSize="11" fontWeight="600" fill="var(--mut)">
        <text x="0" y="18">{p.now}</text><text x="0" y="108">{p.target}</text>
        {X(p.plan.days) > 100 && <text x="34" y="126">Today</text>}
      </g>
      {p.logged && <path d={`M34 14L${X(p.logged.days)} 104`} fill="none" stroke="var(--mut)" strokeWidth="2" strokeDasharray="4 4" />}
      <path d={`M34 14L${X(p.plan.days)} 104`} fill="none" stroke="var(--acc)" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx={X(p.plan.days)} cy="104" r="5" fill="var(--acc)" stroke="var(--card)" strokeWidth="2" />
      <text x={X(p.plan.days)} y="126" fontSize="11" fontWeight="700" textAnchor="middle" fill="var(--ink)">{fmtDay(p.plan.date)}</text>
    </svg>
  );
}

/** Goal date: pick a target weight and a daily deficit, and see when you would get there. */
export default function GoalDate() {
  const { state, realToday: today, setProfile, saveGoal } = useStore();
  const goal = weightGoal(state);
  const kg = latestWeight(state, today);
  const min = minTargetKg(state.profile.heightCm);
  const why = noPlanReason(state, today);
  const plan = planDeficit(state);
  const p = projection(state, today);
  const e = dayEnergy(state, today, p.adjust);
  const base = e.rest + e.living + p.adjust;
  const w = sortedWeights(state, today);
  const last = w[w.length - 1];
  const setTarget = (v) => saveGoal({ ...(goal || { kind: 'weight' }), target: Math.max(min, Math.min(250, Math.round(v * 2) / 2)) });
  const eat = (burn) => fmtInt(Math.max(e.rest, burn - plan));
  // Two hours of moderate badminton on top of a normal day: (5.5 - 1) kcal per kg per hour.
  const play = Math.round(4.5 * kg * 2);
  const weeks = p.plan ? Math.round(p.plan.days / 7) : 0;

  return (
    <div className="page">
      <Header back eyebrow={`From ${kg} kg now`} title="Goal date" />

      <div className="card stack">
        <div className="between" style={{ alignItems: 'center' }}>
          <CardTitle icon="target">Target weight</CardTitle>
          <div className="stepper" style={{ width: 170 }}>
            <button type="button" aria-label="Lower target" disabled={!!goal && goal.target <= min} onClick={() => setTarget(goal ? goal.target - 0.5 : kg - 1)}>−</button>
            <span>{goal ? `${goal.target.toFixed(1)} kg` : 'Not set'}</span>
            <button type="button" aria-label="Raise target" onClick={() => setTarget(goal ? goal.target + 0.5 : kg)}>+</button>
          </div>
        </div>
        {goal && goal.target <= min && <p className="sub">{min} kg is the bottom of the healthy range for your height.</p>}
        {why ? <Note tone="info" icon="target" title={NO_PLAN[why][0]} text={NO_PLAN[why][1]} /> : (
          <>
            <div>
              <p className="lbl">You would get there around</p>
              <p className="big" style={{ fontSize: 36, lineHeight: 1.15, marginTop: 2 }}>{p.plan ? fmtDay(p.plan.date) : 'Too slow to say'}</p>
              <p className="sub" style={{ fontSize: 13 }}>{p.plan ? `${weeks < 1 ? 'Under a week' : `About ${weeks} week${weeks === 1 ? '' : 's'}`}, ` : ''}BMI {bmi(goal.target, state.profile.heightCm).toFixed(1)}</p>
            </div>
            {p.plan && <Chart p={p} />}
            <div className="row sub" style={{ gap: 16, flexWrap: 'wrap' }}>
              <span className="row" style={{ gap: 6 }}><span style={{ width: 16, borderTop: '3px solid var(--acc)' }} />Your plan</span>
              {p.logged && <span className="row" style={{ gap: 6 }}><span style={{ width: 16, borderTop: '2px dashed var(--mut)' }} />As logged so far: {fmtDay(p.logged.date)}</span>}
              {!p.logged && p.recent.days >= 3 && <span className="warn-t">As logged so far, you are not in a steady deficit.</span>}
              {p.recent.days < 3 && <span>Log 3 full days of food to compare your real pace.</span>}
            </div>
          </>
        )}
        <LinkRow href="#/weight" title="Log your weight" text={last ? `Last: ${last.kg.toFixed(1)} kg on ${fmtDay(last.date, today)}. The date follows it.` : 'No weigh-in yet. The date follows it.'} />
      </div>

      {why !== 'young' && why !== 'light' && (
        <div className="card stack">
          <CardTitle icon="food">Daily deficit to aim for</CardTitle>
          <div className="grid3">
            {DEFICITS.map(([l, k]) => (
              <button key={k} type="button" className={`seg${plan === k ? ' on' : ''}`} style={{ height: 48 }} aria-pressed={plan === k} onClick={() => setProfile({ deficit: k })}>{l}<span style={{ display: 'block', fontSize: 12, fontWeight: 500 }}>{k} kcal</span></button>
            ))}
          </div>
          {!why && (state.profile.targets?.kcal
            ? <p className="sub">Your own goal of {fmtInt(state.profile.targets.kcal)} kcal a day is used as your food target. Delete it in Goals to follow this plan instead.</p>
            : (
              <>
                <div className="between"><span style={{ fontSize: 14, fontWeight: 600 }}>Rest day food</span><span style={{ fontSize: 15, fontWeight: 800 }}>{eat(base)} kcal</span></div>
                <div className="between"><span style={{ fontSize: 14, fontWeight: 600 }}>2h badminton day food</span><span style={{ fontSize: 15, fontWeight: 800 }}>{eat(base + play)} kcal</span></div>
                {base - plan < e.rest && <p className="sub warn-t">Food never goes below your resting burn of {fmtInt(e.rest)}, so rest days give a smaller deficit. {p.capped ? `That makes your plan about ${fmtInt(p.pace)} a day on average, and the date uses that.` : 'Workout days make up the rest.'}</p>}
              </>
            ))}
        </div>
      )}

      {!why && p.slip && (
        <Note tone="warn" icon="food" title="Snacks can move this date" text={`No snacks logged in 2 weeks. If a fifth of your food is missing, your real deficit is nearer ${fmtInt(Math.round(p.slipPace / 10) * 10)} and the date becomes ${fmtDay(p.slip.date)}. A weekly weigh-in corrects it.`} />
      )}
      <p className="sub">Estimates, not medical advice. Skip a deficit if you are pregnant or unwell. Scale weight moves 1 to 2 kg with water.</p>
    </div>
  );
}
