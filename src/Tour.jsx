import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useStore } from './lib/store.jsx';
import { STOPS } from './lib/tour.js';

const GAP = 14; // between the card, the lit parts and the menu
const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 14 }; };
const grow = (b, n) => ({ x: b.x - n, y: b.y - n, w: b.w + 2 * n, h: b.h + 2 * n, r: b.r + n });
const union = (l) => {
  const x = Math.min(...l.map((b) => b.x));
  const y = Math.min(...l.map((b) => b.y));
  return { x, y, w: Math.max(...l.map((b) => b.x + b.w)) - x, h: Math.max(...l.map((b) => b.y + b.h)) - y, r: 18 };
};
function rounded({ x, y, w, h, r: want }) {
  const r = Math.min(want, w / 2, h / 2);
  const a = `A${r} ${r} 0 0 1`;
  return `M${x + r} ${y}H${x + w - r}${a} ${x + w} ${y + r}V${y + h - r}${a} ${x + w - r} ${y + h}H${x + r}${a} ${x} ${y + h - r}V${y + r}${a} ${x + r} ${y}Z`;
}

/** Walks through the real screens, dimming all but the part each stop is about. */
export default function Tour({ onEnd }) {
  const { state, setViewDay } = useStore();
  const [n, setN] = useState(0);
  const [spot, setSpot] = useState(null);
  const card = useRef(null);
  const nRef = useRef(0);
  const stop = STOPS[n];
  const last = n === STOPS.length - 1;

  // replace() keeps the stops out of the browser history, so Back doesn't step through them.
  const go = useCallback((i) => {
    nRef.current = i;
    setN(i);
    window.location.replace(`#/${STOPS[i].route === 'today' ? '' : STOPS[i].route}`);
  }, []);
  const end = useCallback(() => { window.location.replace('#/'); onEnd(); }, [onEnd]);

  useEffect(() => { setViewDay(null); go(0); }, [go, setViewDay]);

  useEffect(() => {
    // Leaving by the phone's back button ends the tour.
    const onHash = () => { if ((window.location.hash.replace(/^#\/?/, '') || 'today') !== STOPS[nRef.current].route) onEnd(); };
    const onKey = (e) => { if (e.key === 'Escape') end(); };
    const root = document.documentElement;
    const was = root.style.overflow;
    root.style.overflow = 'hidden';
    window.addEventListener('hashchange', onHash);
    window.addEventListener('keydown', onKey);
    return () => { root.style.overflow = was; window.removeEventListener('hashchange', onHash); window.removeEventListener('keydown', onKey); };
  }, [end, onEnd]);

  // Measure the real screen: scroll the part into the space above the card, then cut holes around it.
  useLayoutEffect(() => {
    let frame;
    const place = () => {
      const parts = [...document.querySelectorAll(`[data-tour="${stop.spot}"]`)];
      const tab = stop.tab && document.querySelector(`[data-tab="${stop.tab}"]`);
      if (!parts.length || !card.current) return;
      const W = window.innerWidth;
      const H = window.innerHeight;
      const tip = card.current.offsetHeight;
      const tipX = card.current.getBoundingClientRect().left;
      if (!tab) {
        window.scrollTo(0, 0);
        const b = grow(box(parts[0]), 4);
        setSpot({ W, H, holes: [b], top: b.y + b.h + GAP, arrow: b.x + b.w / 2 - tipX, up: true });
        return;
      }
      const t = box(tab);
      const top = document.querySelector('.nav').getBoundingClientRect().top - GAP - tip;
      const all = union(parts.map(box));
      const docTop = all.y + window.scrollY;
      const over = docTop + all.h - (top - GAP);
      window.scrollTo(0, over > 0 ? Math.max(0, Math.min(over, docTop - 2 * GAP)) : 0);
      const list = parts.map(box);
      const holes = (stop.merge ? [grow(union(list), 6)] : list)
        .map((b) => ({ ...b, h: Math.min(b.h, top - GAP / 2 - b.y) })).filter((b) => b.h > 40);
      setSpot({ W, H, holes: [...holes, grow({ ...t, r: 20 }, 3)], top, arrow: t.x + t.w / 2 - tipX });
    };
    const queue = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(place); };
    queue();
    // The screen changes just after the address does, and fonts or cards can settle later.
    const seen = new MutationObserver(queue);
    seen.observe(document.querySelector('.app'), { childList: true, subtree: true });
    window.addEventListener('resize', queue);
    document.fonts?.ready.then(queue);
    return () => { cancelAnimationFrame(frame); seen.disconnect(); window.removeEventListener('resize', queue); };
  }, [stop]);

  useEffect(() => { card.current?.focus({ preventScroll: true }); }, [n]);

  const { W = 0, H = 0, holes = [], top = 0, arrow = 0, up } = spot || {};
  return (
    <div className="tour">
      <svg className="tour-dim" width={W} height={H} aria-hidden="true">
        <path fillRule="evenodd" d={`M0 0H${W}V${H}H0Z${holes.map(rounded).join('')}`} />
        {holes.map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx={Math.min(b.r, b.w / 2, b.h / 2)} />)}
      </svg>
      <div ref={card} className="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text" tabIndex={-1} style={{ top, visibility: spot ? 'visible' : 'hidden' }}>
        <span className="tour-arrow" style={{ left: arrow - 8, ...(up ? { top: -7 } : { bottom: -7 }) }} aria-hidden="true" />
        <div className="between" style={{ alignItems: 'center' }}><p className="lbl">{stop.label}</p><p className="sub">{n + 1} of {STOPS.length}</p></div>
        <div className="stack" style={{ gap: 6 }}>
          <h2 id="tour-title" className="big" style={{ fontSize: 19, lineHeight: 1.25 }}>{stop.title}</h2>
          <p id="tour-text" style={{ fontSize: 14, lineHeight: 1.45, color: 'var(--ink2)' }}>{stop.text(state)}</p>
        </div>
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: -4 }}>
          <div className="row" style={{ gap: 5 }} aria-hidden="true">{STOPS.map((s, i) => <span key={s.route} className={`tour-dot${i === n ? ' on' : ''}`} />)}</div>
          <div className="row" style={{ gap: 4 }}>
            {last ? <button type="button" className="txt-btn" onClick={() => go(n - 1)}>Back</button> : <button type="button" className="txt-btn" onClick={end}>Skip</button>}
            <button type="button" className="btn" onClick={() => (last ? end() : go(n + 1))}>{last ? 'Done' : 'Next'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Asked once, right after a new person fills in their details. */
export function TourOffer({ onStart, onSkip }) {
  const { state } = useStore();
  const name = (state.profile.name || '').trim().split(/\s+/)[0];
  return (
    <div className="sheet-bg">
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="offer-title">
        <h2 id="offer-title" className="big" style={{ fontSize: 22, lineHeight: 1.2 }}>You&apos;re all set{name ? `, ${name}` : ''}</h2>
        <p style={{ fontSize: 15, lineHeight: 1.5, color: 'var(--ink2)' }}>Want a quick look around? Five stops, under a minute, so you know where to log things and where to find them later.</p>
        <button type="button" className="btn block" onClick={onStart}>Show me around</button>
        <button type="button" className="txt-btn" onClick={onSkip}>Skip, I&apos;ll explore myself</button>
      </div>
    </div>
  );
}
