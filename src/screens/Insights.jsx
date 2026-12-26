import { useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { balanceInsights, patterns, scoreSeries, summaryTiles } from '../lib/insights.js';
import { fmtInt } from '../lib/time.js';
import { Bar, Header, LinkRow } from '../ui.jsx';

const W = 290;
const x = (i, n) => 12 + (i * (W - 24)) / Math.max(1, n - 1);
const y = (v) => 125 - (Math.max(20, Math.min(100, v)) - 20) * 1.25; // 20..100 -> 125..25

const KEY = { width: 10, height: 10, borderRadius: 3 }; // legend swatch
const signed = (v) => `${v >= 0 ? fmtInt(v) : `${fmtInt(-v)} over`}`;

/** Deficit analysis: eaten vs burned, how the deficit adds up, and what goes with bigger or smaller ones. */
function DeficitCard({ b, range }) {
  const top = Math.max(1, ...b.points.map((p) => Math.max(p.burned || 0, p.eaten || 0)));
  const h = (v) => (v / top) * 104;
  const most = Math.max(1, ...b.compare.flat().map((c) => Math.abs(c.v)));
  const span = range === 'Week' ? 'week' : 'month';
  if (!b.points.some((p) => p.eaten)) {
    return <div className="card stack"><p className="lbl">Calorie deficit</p><p className="empty" style={{ padding: 0 }}>Log your meals for a few days and your deficit trend shows up here.</p></div>;
  }
  return (
    <div className="card stack">
      <div>
        <p className="lbl">Average daily deficit</p>
        {b.days > 0
          ? <p className="big" style={{ fontSize: 30, marginTop: 2 }}>{fmtInt(Math.abs(b.deficit))} <span className="unit">kcal{b.deficit < 0 ? ' over' : ''} · {b.inDeficit} of {b.days} full days in deficit</span></p>
          : <p className="sub">No full days yet. A day counts once breakfast, lunch and dinner are logged.</p>}
        {b.days > 0 && <p className="sub">{b.change === null ? '' : Math.abs(b.change) < 25 ? `About the same as the ${span} before` : `${fmtInt(Math.abs(b.change))} kcal ${b.change > 0 ? 'more' : 'less'} than the ${span} before`}{b.change === null ? '' : '. '}Today counts once it is over.</p>}
      </div>

      <div>
        <div className="row sub" style={{ gap: '4px 14px', marginBottom: 12, flexWrap: 'wrap' }}>
          <span className="row" style={{ gap: 5 }}><span style={{ ...KEY, background: 'var(--acc)' }} />Eaten, in deficit</span>
          <span className="row" style={{ gap: 5 }}><span style={{ ...KEY, background: 'var(--warn)' }} />Eaten, over</span>
          <span className="row" style={{ gap: 5 }}><span style={{ width: 16, height: 3, borderRadius: 2, background: 'var(--ink)' }} />Burned</span>
          {range === 'Week' && <span className="row" style={{ gap: 5 }}><span style={{ ...KEY, border: '1.5px dashed var(--mut)' }} />Meal missing, not counted</span>}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${b.points.length}, minmax(0, 1fr))`, gap: 8 }}>
          {b.points.map((p, i) => (
            <div key={i} role="img" aria-label={`${p.label}: ${p.eaten ? `ate ${fmtInt(p.eaten)}, burned ${fmtInt(p.burned)}${p.full ? '' : ', a meal is missing'}` : 'no full day logged'}`}>
              <div style={{ position: 'relative', height: 108, borderBottom: '1px solid var(--bd)' }}>
                {p.eaten > 0 && <span style={{ position: 'absolute', bottom: 0, left: '50%', width: 22, marginLeft: -11, height: h(p.eaten), borderRadius: '4px 4px 0 0', ...(p.full ? { background: p.eaten > p.burned ? 'var(--warn)' : 'var(--acc)' } : { border: '1.5px dashed var(--mut)', borderBottom: 0 }) }} />}
                {p.eaten > 0 && <span style={{ position: 'absolute', bottom: h(p.burned) - 1, left: '50%', width: 32, marginLeft: -16, height: 3, borderRadius: 2, background: 'var(--ink)' }} />}
              </div>
              <p className="sub" style={{ textAlign: 'center', fontSize: 11, marginTop: 4 }}>{p.label}</p>
              <p style={{ textAlign: 'center', fontSize: 11, fontWeight: 700, color: p.full && p.eaten > p.burned ? 'var(--warnInk)' : 'var(--ink)' }}>{p.full ? `${p.eaten > p.burned ? '+' : ''}${fmtInt(Math.abs(p.burned - p.eaten))}` : '–'}</p>
            </div>
          ))}
        </div>
      </div>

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

      <div className="card stack" style={{ gap: 8 }}>
        <div className="between">
          <p className="lbl">Body and Mind score</p>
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
        <p className="lbl">Patterns we noticed</p>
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
