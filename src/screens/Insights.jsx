import { useState } from 'react';
import { useStore } from '../lib/store.jsx';
import { patterns, scoreSeries, summaryTiles } from '../lib/insights.js';
import { Header } from '../ui.jsx';

const W = 290;
const x = (i, n) => 12 + (i * (W - 24)) / Math.max(1, n - 1);
const y = (v) => 125 - (Math.max(20, Math.min(100, v)) - 20) * 1.25; // 20..100 -> 125..25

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
