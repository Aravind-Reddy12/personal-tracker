import { useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { balanceInsights, patterns, scoreSeries, summaryTiles } from '../lib/insights.js';
import { fmtInt } from '../lib/time.js';
import { CardTitle, Bar, Header, LinkRow } from '../ui.jsx';

const W = 290;
const x = (i, n) => 12 + (i * (W - 24)) / Math.max(1, n - 1);
const y = (v) => 125 - (Math.max(20, Math.min(100, v)) - 20) * 1.25; // 20..100 -> 125..25

const signed = (v) => `${v >= 0 ? fmtInt(v) : `${fmtInt(-v)} over`}`;

/** One bar per day (or week) from a zero line that stands for "ate exactly what you burned": over goes up, under goes down. */
function DeficitChart({ points, week }) {
  const net = (p) => (p.full ? p.eaten - p.burned : 0);
  const up = Math.max(0, ...points.map(net));
  const down = Math.max(0, ...points.map((p) => -net(p)));
  const h = (v) => Math.max(3, (Math.abs(v) / Math.max(1, up + down)) * 120);
  const LABEL = 20; // room for the number at the end of a bar
  const above = (up ? h(up) : 0) + LABEL;
  const below = Math.max(down ? h(down) : 0, 24) + LABEL;
  return (
    <div>
      <p className="sub row" style={{ gap: 6 }}><span aria-hidden="true" style={{ color: 'var(--warnInk)', fontWeight: 700 }}>↑</span>Ate more than you burned</p>
      <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))` }}>
        <span style={{ position: 'absolute', left: 0, right: 0, top: above - 1, height: 2, borderRadius: 1, background: 'var(--mut2)' }} />
        {points.map((p, i) => {
          const v = net(p);
          const now = week && i === points.length - 1; // today is not over, so it is drawn lighter
          const over = v > 0;
          return (
            <div key={i} role="img" aria-label={`${now ? 'Today so far' : p.label}: ${p.full ? `${fmtInt(Math.abs(v))} kcal ${over ? 'over' : 'under'} what you burned` : p.eaten ? 'a meal is missing, not counted' : 'nothing to show'}`}>
              <div style={{ position: 'relative', height: above + below }}>
                {p.full ? <>
                  <span style={{ position: 'absolute', left: '50%', width: 24, marginLeft: -12, height: h(v), opacity: now ? 0.45 : 1, ...(over ? { bottom: below + 1, borderRadius: '4px 4px 0 0', background: 'var(--warn)' } : { top: above + 1, borderRadius: '0 0 4px 4px', background: 'var(--acc)' }) }} />
                  <span style={{ position: 'absolute', left: 0, right: 0, textAlign: 'center', fontSize: 12, lineHeight: '16px', fontWeight: 700, color: over ? 'var(--warnInk)' : 'var(--ink)', ...(over ? { bottom: below + h(v) + 3 } : { top: above + h(v) + 3 }) }}>{over ? '+' : v < 0 ? '−' : ''}{fmtInt(Math.abs(v))}</span>
                </> : <span className="mut" style={{ position: 'absolute', left: 0, right: 0, top: above + 6, textAlign: 'center', fontSize: 11, lineHeight: 1.25 }}>{p.eaten ? <>meal<br />missing</> : '–'}</span>}
              </div>
              <p className="sub" style={{ textAlign: 'center', fontSize: 11, fontWeight: now ? 700 : undefined }}>{now ? 'Today' : p.label}</p>
            </div>
          );
        })}
      </div>
      <p className="sub row" style={{ gap: 6, marginTop: 8 }}><span aria-hidden="true" style={{ color: 'var(--acc)', fontWeight: 700 }}>↓</span>Ate less than you burned (deficit)</p>
    </div>
  );
}

/** Deficit analysis: eaten vs burned, how the deficit adds up, and what goes with bigger or smaller ones. */
function DeficitCard({ b, range }) {
  const most = Math.max(1, ...b.compare.flat().map((c) => Math.abs(c.v)));
  const span = range === 'Week' ? 'week' : 'month';
  if (!b.points.some((p) => p.eaten)) {
    return <div className="card stack"><CardTitle icon="food">Calorie deficit</CardTitle><p className="empty" style={{ padding: 0 }}>Log your meals for a few days and your deficit trend shows up here.</p></div>;
  }
  return (
    <div className="card stack">
      <div>
        <CardTitle icon="food">Average daily deficit</CardTitle>
        {b.days > 0
          ? <p className="big" style={{ fontSize: 30, marginTop: 2 }}>{fmtInt(Math.abs(b.deficit))} <span className="unit">kcal{b.deficit < 0 ? ' over' : ''} · {b.inDeficit} of {b.days} full days in deficit</span></p>
          : <p className="sub">No full days yet. A day counts once breakfast, lunch and dinner are logged.</p>}
        {b.days > 0 && <p className="sub">{b.change === null ? '' : Math.abs(b.change) < 25 ? `About the same as the ${span} before` : `${fmtInt(Math.abs(b.change))} kcal ${b.change > 0 ? 'more' : 'less'} than the ${span} before`}{b.change === null ? '' : '. '}Today counts once it is over.</p>}
      </div>

      <DeficitChart points={b.points} week={range === 'Week'} />

      {b.days > 0 && (
        <div style={{ background: 'var(--bg)', borderRadius: 12, padding: 12, fontSize: 13, lineHeight: 1.45 }}>
          <p style={{ fontWeight: 700 }}>{b.sum >= 0 ? `${fmtInt(b.sum)} kcal below what you burned, about ${b.fatKg.toFixed(2)} kg of fat` : `${fmtInt(-b.sum)} kcal above what you burned`}</p>
          <p className="mut" style={{ marginTop: 2 }}>{b.scale === null ? 'Weigh in weekly to compare this with the scale.' : `The scale moved ${b.scale > 0 ? '+' : b.scale < 0 ? '−' : ''}${Math.abs(b.scale).toFixed(1)} kg in this ${span}. Water can hide or add 1 to 2 kg.`}</p>
        </div>
      )}

      {b.compare.length > 0 && (
        <div className="stack" style={{ gap: 8 }}>
          <p className="lbl">Average deficit, last 4 weeks</p>
          {b.compare.flat().map((c) => (
            <div key={c.l} className="row" style={{ gap: 8, fontSize: 13 }}>
              <span style={{ width: 124, fontWeight: 600, flex: 'none', whiteSpace: 'nowrap' }}>{c.l} <span className="mut" style={{ fontWeight: 500 }}>({c.n})</span></span>
              <div style={{ flex: 1 }}><Bar lg pct={(Math.abs(c.v) / most) * 100} color={c.v < 0 ? 'var(--warn)' : undefined} /></div>
              <span style={{ width: 62, textAlign: 'right', fontWeight: 700 }}>{signed(c.v)}</span>
            </div>
          ))}
        </div>
      )}

      {b.foods.length > 0 && (
        <div className="stack" style={{ gap: 8 }}>
          <p className="lbl">Where your calories came from</p>
          {b.foods.map((f) => (
            <div key={f.n} className="between" style={{ fontSize: 13 }}>
              <span style={{ fontWeight: 600, minWidth: 0 }}>{f.n} <span className="mut" style={{ fontWeight: 500 }}>×{f.times}</span></span>
              <span style={{ whiteSpace: 'nowrap' }}><span className="mut">{fmtInt(f.k)} kcal</span> <b>{f.share}%</b></span>
            </div>
          ))}
        </div>
      )}
      <LinkRow href="#/energy" title="Calorie balance" text="Day by day, with where your burn comes from" />
    </div>
  );
}

export default function Insights() {
  const { state, realToday: today } = useStore();
  const [range, setRange] = useState('Week');
  const series = scoreSeries(state, today, range);
  const n = series.length;
  const line = (k) => series.map((p, i) => `${i ? 'L' : 'M'}${x(i, n).toFixed(1)} ${y(p[k]).toFixed(1)}`).join(' ');
  const tiles = summaryTiles(state, today, range);
  const pats = patterns(state, today);
  const dotColor = { warn: 'var(--warn)', good: 'var(--acc)', streak: 'var(--pur)' };

  return (
    <div className="page">
      <Header eyebrow="Insights" title={range === 'Week' ? 'Your week' : 'Your month'} right={
        <div role="group" aria-label="Range" style={{ display: 'flex', background: 'var(--track)', borderRadius: 22, padding: 3 }}>
          {['Week', 'Month'].map((r) => (
            <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)} style={{ height: 38, padding: '0 14px', borderRadius: 19, border: 0, background: range === r ? 'var(--card)' : 'transparent', color: 'var(--ink)', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>{r}</button>
          ))}
        </div>
      } />

      <div className="card stack" data-tour="insights" style={{ gap: 8 }}>
        <div className="between">
          <CardTitle icon="pulse">Body and Mind score</CardTitle>
          <div className="row" style={{ gap: 12, fontSize: 12, color: 'var(--ink2)' }}>
            <span className="row" style={{ gap: 5 }}><svg width="16" height="4" aria-hidden="true"><path d="M0 2H16" stroke="var(--acc)" strokeWidth="2.5" /></svg>Body</span>
            <span className="row" style={{ gap: 5 }}><svg width="16" height="4" aria-hidden="true"><path d="M0 2H16" stroke="var(--warn)" strokeWidth="2.5" strokeDasharray="4 3" /></svg>Mind</span>
          </div>
        </div>
        <svg viewBox={`0 0 ${W + 28} 135`} width="100%" role="img" aria-label={`Body score ${series.map((p) => p.body).join(', ')}. Mind score ${series.map((p) => p.mind).join(', ')}.`}>
          {[80, 60, 40].map((v) => (
            <g key={v}>
              <path d={`M0 ${y(v)}H${W}`} stroke="var(--track)" strokeWidth="1" />
              <text x={W + 28} y={y(v) + 4} textAnchor="end" fontSize="10" fill="var(--mut)">{v}</text>
            </g>
          ))}
          <path d={line('body')} fill="none" stroke="var(--acc)" strokeWidth="2" strokeLinejoin="round" />
          <path d={line('mind')} fill="none" stroke="var(--warn)" strokeWidth="2" strokeDasharray="5 4" strokeLinejoin="round" />
          {series.map((p, i) => (
            <g key={i} opacity={p.logged ? 1 : 0.35}>
              <circle cx={x(i, n)} cy={y(p.body)} r="4" fill="var(--acc)" stroke="var(--card)" strokeWidth="2"><title>{`${p.label}: Body ${p.body}`}</title></circle>
              <circle cx={x(i, n)} cy={y(p.mind)} r="4" fill="var(--warn)" stroke="var(--card)" strokeWidth="2"><title>{`${p.label}: Mind ${p.mind}`}</title></circle>
            </g>
          ))}
        </svg>
        <div style={{ position: 'relative', height: 14, marginTop: -4 }}>
          {series.map((p, i) => (
            <span key={i} style={{ position: 'absolute', left: `${(x(i, n) / (W + 28)) * 100}%`, transform: 'translateX(-50%)', fontSize: 11, color: 'var(--mut)', whiteSpace: 'nowrap' }}>{p.label}</span>
          ))}
        </div>
        {series.every((p) => !p.logged) && <p className="sub">Scores fill in as you log sleep, workouts and check-ins.</p>}
      </div>

      <div className="card" data-tour="insights" style={{ padding: '10px 16px' }}><LinkRow plain href="#/report" title="Week report" text="Your goals this week, and what to work on next" /></div>

      <DeficitCard b={balanceInsights(state, today, range)} range={range} />

      <div className="grid2">
        {tiles.map((t) => (
          <div key={t.l} className="card" style={{ padding: '12px 14px' }}>
            <p className="lbl sm">{t.l}</p>
            <p className="big" style={{ fontSize: 20, marginTop: 3 }}>{t.v}</p>
            <p className={t.warn ? 'sub warn-t' : 'sub'} style={{ marginTop: 2 }}>{t.s}</p>
          </div>
        ))}
      </div>

      <div className="card stack" style={{ gap: 10 }}>
        <CardTitle icon="eye">Patterns we noticed</CardTitle>
        {pats.length === 0 && <p className="empty" style={{ padding: 0 }}>Log for a week or so and patterns will show up here, such as how gaming affects your next day.</p>}
        {pats.map((p, i) => (
          <div key={i} className="row" style={{ alignItems: 'flex-start' }}>
            <span className="dot" style={{ background: dotColor[p.tone], marginTop: 6 }} />
            <p style={{ fontSize: 13, lineHeight: 1.45, color: 'var(--ink2)' }}>{p.t}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
