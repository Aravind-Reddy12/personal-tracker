import { createContext, useCallback, useContext, useState } from 'react';
import { useStore } from './lib/store.jsx';
import { addDays, fmtLongDate } from './lib/time.js';

const P = {
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  food: <path d="M4 11h16a8 8 0 0 1-16 0zM8 3v4M12 3v4M16 3v4" />,
  plus: <path d="M12 5v14M5 12h14" />,
  moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  pen: <path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" />,
  pulse: <path d="M3 12h4l3-8 4 16 3-8h4" />,
  flame: <path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 1.5-2 .5-6 2-9.5z" />,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" /></>,
  bag: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>,
  check: <path d="M5 12l5 5L20 7" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  chev: <path d="M9 5l7 7-7 7" />,
  back: <path d="M15 5l-7 7 7 7" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
  bell: <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0" />,
  stand: <><circle cx="12" cy="4" r="2" /><path d="M12 7v7M8 10h8M10 21l2-7 2 7" /></>,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  drop: <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />,
  game: <><rect x="2" y="6" width="20" height="12" rx="4" /><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>,
};

export function Icon({ name, size = 22, color = 'currentColor', width = 2, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none', ...style }}>
      {P[name]}
    </svg>
  );
}

/** `value` is the text in the middle; `pct` is how full the ring is when that isn't the same number. */
export function Ring({ value, pct = value, color = 'var(--acc)', size = 68 }) {
  const c = 2 * Math.PI * 30;
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg width={size} height={size} viewBox="0 0 72 72" aria-hidden="true">
        <circle cx="36" cy="36" r="30" fill="none" strokeWidth="8" stroke="var(--track)" />
        {pct > 0 && <circle cx="36" cy="36" r="30" fill="none" strokeWidth="8" strokeLinecap="round" stroke={color} strokeDasharray={`${(c * pct) / 100} ${c}`} transform="rotate(-90 36 36)" style={{ transition: 'stroke-dasharray .4s' }} />}
      </svg>
      <span className="big" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 21 }}>{value}</span>
    </div>
  );
}

/** A card's title, with its icon in a small tile. */
export function CardTitle({ icon, children, style }) {
  return <p className="card-title" style={style}><span className="card-ic"><Icon name={icon} size={17} /></span>{children}</p>;
}

export function Bar({ pct, color, lg }) {
  return <div className={`bar${lg ? ' lg' : ''}`}><div style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: color }} /></div>;
}

export function Toggle({ on, onChange, label }) {
  return <button type="button" className={`toggle${on ? ' on' : ''}`} aria-pressed={on} aria-label={label} onClick={() => onChange(!on)}><span /></button>;
}

export function Scale({ label, value, onPick, labelWidth = 74 }) {
  return (
    <div className="row" style={{ gap: 8 }}>
      <span style={{ width: labelWidth, fontSize: 13, fontWeight: 600, lineHeight: 1.2, flex: 'none' }}>{label}</span>
      {[1, 2, 3, 4, 5].map((v) => (
        <button key={v} type="button" className={`opt${value === v ? ' on' : ''}`} aria-label={`${label} ${v} of 5`} aria-pressed={value === v} onClick={() => onPick(v)} style={{ flex: 1, width: 'auto', maxWidth: 52 }}>{v}</button>
      ))}
    </div>
  );
}

export function Note({ tone = 'warn', title, text, icon = 'moon' }) {
  return (
    <div className={`note ${tone}`}>
      <Icon name={icon} size={20} color={tone === 'warn' ? 'var(--warnInk)' : tone === 'look' ? 'var(--brInk)' : 'var(--accInk)'} style={{ marginTop: 1 }} />
      <div><p className="t">{title}</p>{text && <p className="d">{text}</p>}</div>
    </div>
  );
}

export function Header({ eyebrow, title, right, back }) {
  return (
    <div className="row" style={{ justifyContent: 'space-between', alignItems: back ? 'center' : 'flex-end' }}>
      <div className="row" style={{ gap: 10 }}>
        {back && <a href={back === true ? '#/' : back} className="icon-btn" aria-label={back === true ? 'Back to Today' : 'Back'}><Icon name="back" color="var(--ink)" /></a>}
        <div>
          <p className="lbl">{eyebrow}</p>
          <h1 className="big h1">{title}</h1>
        </div>
      </div>
      {right}
    </div>
  );
}

/** A tappable row with a title, a line of detail and a chevron. `plain` drops the line above it. */
export function LinkRow({ href, title, text, plain }) {
  return (
    <a href={href} className="row" style={{ justifyContent: 'space-between', minHeight: 44, ...(plain ? {} : { borderTop: '1px solid var(--line)', paddingTop: 10 }), textDecoration: 'none', color: 'var(--ink)' }}>
      <span style={{ fontSize: 14, fontWeight: 700 }}>{title}<span className="sub" style={{ display: 'block', fontWeight: 500 }}>{text}</span></span>
      <Icon name="chev" size={18} color="var(--mut)" />
    </a>
  );
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SEXES = [['male', 'Male'], ['female', 'Female'], [undefined, 'Not set']];

/** Birth month, birth year and sex. `birth` is saved as 'YYYY-MM' once both parts are picked. */
export function BodyFields({ birth, sex, onChange }) {
  const [y0, m0] = (birth || '-').split('-');
  const [m, setM] = useState(m0);
  const [y, setY] = useState(y0);
  const thisYear = new Date().getFullYear();
  const set = (ny, nm) => { setY(ny); setM(nm); onChange({ birth: ny && nm ? `${ny}-${nm}` : undefined }); };
  return (
    <>
      <div className="grid2">
        <label className="field">Birth month<select value={m} onChange={(e) => set(y, e.target.value)}><option value="">Month</option>{MONTHS.map((n, i) => <option key={n} value={String(i + 1).padStart(2, '0')}>{n}</option>)}</select></label>
        <label className="field">Birth year<select value={y} onChange={(e) => set(e.target.value, m)}><option value="">Year</option>{Array.from({ length: 88 }, (_, i) => thisYear - 13 - i).map((n) => <option key={n}>{n}</option>)}</select></label>
      </div>
      <div className="field">Sex, for the calorie formula only
        <div className="grid3">
          {SEXES.map(([v, l]) => <button key={l} type="button" className={`seg${sex === v ? ' on' : ''}`} aria-pressed={sex === v} onClick={() => onChange({ sex: v })}>{l}</button>)}
        </div>
      </div>
    </>
  );
}

export function Sheet({ title, onClose, children }) {
  return (
    <div className="sheet-bg" onClick={onClose} role="presentation">
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="between" style={{ alignItems: 'center' }}>
          <h2 className="big" style={{ fontSize: 20 }}>{title}</h2>
          <button type="button" className="x" aria-label="Close" onClick={onClose}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

const TABS = [
  ['today', 'Today', 'home'],
  ['food', 'Food', 'food'],
  ['log', null, 'plus'],
  ['sleep', 'Sleep', 'moon'],
  ['insights', 'Insights', 'chart'],
];

export function Nav({ route }) {
  return (
    <>
      <div className="fade" aria-hidden="true" />
      <nav className="nav" aria-label="Main">
        {TABS.map(([r, label, icon]) => (
          <a key={r} data-tab={r} href={`#/${r === 'today' ? '' : r}`} className={`${route === r ? 'on' : ''}${label ? '' : ' plus'}`} aria-label={label ? undefined : 'Quick log'} aria-current={route === r ? 'page' : undefined}>
            <Icon name={icon} size={label ? 22 : 26} width={label ? 2 : 2.4} />
            {label}
          </a>
        ))}
      </nav>
    </>
  );
}

// ---- toasts ----
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const dismiss = useCallback((id) => setList((l) => l.filter((t) => t.id !== id)), []);
  const show = useCallback((t) => {
    const id = Math.random().toString(36).slice(2);
    setList((l) => [...l.filter((x) => !t.key || x.key !== t.key), { ...t, id }]);
    setTimeout(() => dismiss(id), t.ms || 4000);
  }, [dismiss]);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="toasts" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} className="toast">
            {t.icon && <div style={{ width: 36, height: 36, borderRadius: 12, background: 'var(--accSoft)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Icon name={t.icon} size={20} color="var(--acc)" /></div>}
            <div style={{ flex: 1 }}><p className="t">{t.title}</p>{t.text && <p className="d">{t.text}</p>}</div>
            {t.action && <button type="button" className="btn sm" onClick={() => { t.action.run(); dismiss(t.id); }}>{t.action.label}</button>}
            <button type="button" className="x" aria-label="Dismiss" onClick={() => dismiss(t.id)}>×</button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/** Pick which day you are viewing and logging to: today or up to 60 days back. */
export function DayBar() {
  const { today, realToday, isPast, setViewDay } = useStore();
  const go = (d) => setViewDay(d >= realToday ? null : d);
  const min = addDays(realToday, -60);
  const label = `${!isPast ? 'Today · ' : today === addDays(realToday, -1) ? 'Yesterday · ' : ''}${fmtLongDate(today)}`;
  return (
    <div className="stack" style={{ gap: 6 }}>
      <div className="daybar">
        <button type="button" className="x" aria-label="Previous day" disabled={today <= min} onClick={() => go(addDays(today, -1))}><Icon name="back" size={18} /></button>
        <label className="daybar-mid">
          <span>{label}</span>
          <input type="date" aria-label="Pick a day" value={today} min={min} max={realToday} onChange={(e) => e.target.value && go(e.target.value)} />
        </label>
        <button type="button" className="x" aria-label="Next day" disabled={!isPast} onClick={() => go(addDays(today, 1))}><Icon name="chev" size={18} /></button>
      </div>
      {isPast && (
        <div className="between" style={{ alignItems: 'center', background: 'var(--purSoft)', borderRadius: 12, padding: '8px 12px' }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--purInk)' }}>Editing a past day. Anything you log goes here.</span>
          <button type="button" className="link" style={{ color: 'var(--purInk)', padding: 0, whiteSpace: 'nowrap' }} onClick={() => setViewDay(null)}>Back to today</button>
        </div>
      )}
    </div>
  );
}
