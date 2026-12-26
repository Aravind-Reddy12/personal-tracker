// The moving sky behind the top of every screen when a look is on (see lib/looks.js).
// Each moving part is its own layer that only animates transform and opacity, so the
// phone's GPU does the work and nothing is redrawn frame by frame.

import { Fragment, useLayoutEffect, useRef } from 'react';

const W = 390;
const H = 340;
const n1 = (v) => Math.round(v * 10) / 10;
const rad = (deg) => (deg * Math.PI) / 180;

function Layer({ move, at, delay = 0, children }) {
  const style = { animationDelay: delay ? `-${delay}s` : undefined };
  if (at) style.transformOrigin = `${(at[0] / W) * 100}% ${(at[1] / H) * 100}%`;
  return <svg className={`sky-layer${move ? ` ${move}` : ''}`} viewBox={`0 0 ${W} ${H}`} style={style}>{children}</svg>;
}

/** Gradient whose stops are [offset, colour, opacity]. */
function Grad({ id, round, stops, ...rest }) {
  const Tag = round ? 'radialGradient' : 'linearGradient';
  const dir = round ? {} : { x1: 0, y1: 0, x2: 0, y2: 1 };
  return <defs><Tag id={id} {...dir} {...rest}>{stops.map(([o, c, a]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)}</Tag></defs>;
}

const STARS = [[22, 120], [60, 20], [118, 14], [160, 128], [205, 30], [236, 96], [318, 18], [300, 60], [372, 92], [344, 128], [90, 150], [20, 178], [262, 22], [188, 72]];

function Stars({ color, count = STARS.length, slow }) {
  return [0, 1, 2].map((g) => (
    <Layer key={g} move={slow ? 'sky-twinkle slow' : 'sky-twinkle'} delay={g * 2.1}>
      {STARS.slice(0, count).map(([x, y], i) => i % 3 === g && <circle key={x} cx={x} cy={y} r={g ? 1.3 : 1.9} fill={color} />)}
    </Layer>
  ));
}

/** Pointed rays around a centre, long and short in turn. */
function rays(cx, cy, count, inner, short, long, width) {
  const p = (r, a) => `${n1(cx + r * Math.cos(a))} ${n1(cy + r * Math.sin(a))}`;
  return Array.from({ length: count }, (_, i) => {
    const a = (2 * Math.PI * i) / count;
    const b = width / inner;
    return `M${p(inner, a - b)}L${p(i % 2 ? short : long, a)}L${p(inner, a + b)}Z`;
  }).join('');
}

/** Each curtain: where its lower edge hangs, how much it waves, how tall it is, and its colours from top to bottom. */
const CURTAINS = [
  { y: 128, wave: 13, height: 118, shift: 2.2, colors: ['112,92,255', '104,120,255', '140,176,255'], glow: 0.7 },
  { y: 172, wave: 17, height: 138, shift: 0, colors: ['88,104,255', '66,170,255', '140,244,255'], glow: 0.95 },
];
/** The curtain is wider than the screen on each side, so its ends never show while it sways. */
const SPILL = 60;

/**
 * Paints one unbroken curtain, a thin column at a time. `rays` changes where the bright rays sit,
 * so two paintings of the same curtain can fade into each other and shimmer without leaving gaps.
 */
function paintCurtain(canvas, { y, wave, height, shift, colors, glow }, rays) {
  const scale = 2;
  const width = W + SPILL * 2;
  canvas.width = width * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(scale, scale);
  const [top, middle, low] = colors;
  for (let x = 0; x < width; x += 1 / scale) {
    const edge = y + wave * Math.sin(x * 0.017 + shift) + wave * 0.4 * Math.sin(x * 0.041 + shift * 2);
    const broad = 0.5 + 0.5 * Math.sin(x * 0.033 + rays * 2.4 + 0.8 * Math.sin(x * 0.013 + rays));
    const fine = 0.5 + 0.25 * Math.sin(x * 0.19 + rays * 5) + 0.25 * Math.sin(x * 0.47 + rays * 3 + Math.sin(x * 0.07));
    const light = glow * (0.42 + 0.38 * broad + 0.2 * fine);
    const tall = height * (0.72 + 0.2 * broad + 0.08 * fine);
    const soft = 16;
    const fill = ctx.createLinearGradient(0, edge - tall, 0, edge + soft);
    const foot = tall / (tall + soft);
    fill.addColorStop(0, `rgba(${top},0)`);
    fill.addColorStop(foot * 0.4, `rgba(${top},${0.28 * light})`);
    fill.addColorStop(foot * 0.75, `rgba(${middle},${0.6 * light})`);
    fill.addColorStop(foot * 0.96, `rgba(${low},${light})`);
    fill.addColorStop(1, `rgba(${low},0)`);
    ctx.fillStyle = fill;
    ctx.fillRect(x, edge - tall, 1 / scale, tall + soft);
  }
}

function Curtain({ curtain, rays, move }) {
  const ref = useRef(null);
  useLayoutEffect(() => paintCurtain(ref.current, curtain, rays), [curtain, rays]);
  const style = { left: `${(-SPILL / W) * 100}%`, width: `${((W + SPILL * 2) / W) * 100}%`, transformOrigin: `50% ${(curtain.y / H) * 100}%` };
  return <canvas ref={ref} className={`sky-layer ${move}`} style={style} />;
}

function NorthernLights() {
  return (
    <>
      <Stars color="#DCEFFF" />
      {CURTAINS.map((c) => (
        <Fragment key={c.y}>
          <Curtain curtain={c} rays={1} move="sky-curtain" />
          <Curtain curtain={c} rays={2} move="sky-curtain back" />
        </Fragment>
      ))}
      <Layer move="sky-shoot"><path d="M330 22l34-17" stroke="#EAF8FF" strokeWidth="2" strokeLinecap="round" /></Layer>
      <Layer>
        <path d="M0 240L48 204L84 226L140 184L196 232L246 198L300 234L346 202L390 226V340H0Z" fill="#0A1A2E" />
        <path d="M0 280L70 240L130 270L210 230L290 274L350 246L390 264V340H0Z" fill="var(--bg)" />
      </Layer>
    </>
  );
}

const CLOUD = 'M0 34a17 17 0 0 1 17-17a25 25 0 0 1 47-7a19 19 0 0 1 29 13a13 13 0 0 1 6 25H14A14 14 0 0 1 0 34Z';

function ClearSky() {
  const at = [292, 150];
  return (
    <>
      <Layer move="sky-pulse" at={at}>
        <Grad id="sky-glow" round stops={[[0, '#FFF3B8', 0.95], [1, '#FFF3B8', 0]]} />
        <circle cx={at[0]} cy={at[1]} r="100" fill="url(#sky-glow)" />
      </Layer>
      <Layer move="sky-spin" at={at}><path d={rays(...at, 24, 46, 66, 82, 3.6)} fill="#FFC62E" /></Layer>
      <Layer><circle cx={at[0]} cy={at[1]} r="38" fill="#FFC62E" /></Layer>
      <Layer move="sky-drift"><path transform="translate(224 158) scale(1.15)" d={CLOUD} fill="#FFFFFF" /></Layer>
      <Layer move="sky-drift back">
        <path transform="translate(24 140) scale(.95)" d={CLOUD} fill="#FFFFFF" fillOpacity=".85" />
        <path transform="translate(140 196) scale(.7)" d={CLOUD} fill="#FFFFFF" fillOpacity=".7" />
      </Layer>
    </>
  );
}

function Crescent({ dark }) {
  const [cx, cy, r] = [282, 150, 44];
  const p = (deg) => `${n1(cx + r * Math.cos(rad(deg)))} ${n1(cy + r * Math.sin(rad(deg)))}`;
  const c = dark
    ? { stars: '#CFC6D8', glow: '#9A8AA8', g: [0.3, 0.12], moon: ['#BBA8CF', '#80709A'], shade: 0.6, hills: ['#30283D', '#221D2B'], mist: ['#A596B2', 0.13] }
    : { stars: null, glow: '#FBF6F4', g: [0.9, 0.28], moon: ['#FFFDFB', '#F1E6E4'], shade: 0.3, hills: ['#CBBEC8', '#DDD3DA'], mist: ['#FFFFFF', 0.5] };
  return (
    <>
      {c.stars && <Stars color={c.stars} count={10} slow />}
      <Layer move="sky-breathe" at={[cx, cy]}>
        <Grad id="sky-glow" round stops={[[0, c.glow, c.g[0]], [0.45, c.glow, c.g[1]], [1, c.glow, 0]]} />
        <circle cx={cx} cy={cy} r="104" fill="url(#sky-glow)" />
      </Layer>
      <Layer move="sky-float">
        <Grad id="sky-moon" stops={[[0, c.moon[0], 1], [1, c.moon[1], 1]]} />
        <circle cx={cx} cy={cy} r={r} fill={c.hills[0]} fillOpacity={c.shade} />
        <path d={`M${p(-85)}A${r} ${r} 0 1 0 ${p(35)}A39 39 0 1 1 ${p(-85)}Z`} fill="url(#sky-moon)" />
      </Layer>
      <Layer>
        <Grad id="sky-mist" round stops={[[0, c.mist[0], c.mist[1]], [1, c.mist[0], 0]]} />
        <path d="M0 226C60 190 120 196 180 218S300 236 390 196V340H0Z" fill={c.hills[0]} />
      </Layer>
      <Layer move="sky-drift"><ellipse cx="150" cy="226" rx="190" ry="20" fill="url(#sky-mist)" /></Layer>
      <Layer><path d="M0 250C80 236 130 214 210 236S330 262 390 236V340H0Z" fill={c.hills[1]} /></Layer>
      <Layer move="sky-drift back"><ellipse cx="250" cy="254" rx="210" ry="18" fill="url(#sky-mist)" /></Layer>
      <Layer><path d="M0 284C90 262 160 268 230 276S340 280 390 266V340H0Z" fill="var(--bg)" /></Layer>
    </>
  );
}

const RIPPLES = [[203, 84, 0.85], [211, 120, 0.6], [220, 78, 0.45], [230, 140, 0.3]];

/** Bright mind behind, tired body in front: the moon slides over the sun and stays there. */
function Eclipse({ dark }) {
  const at = [280, 124];
  const [cx, cy] = at;
  const c = dark
    ? { stars: '#EDE9FF', light: '#FFF1BE', disc: '#050508', water: '#0E0E18' }
    : { stars: '#FFFFFF', light: '#FFFFFF', disc: '#262238', water: '#CDC8E0' };
  return (
    <>
      <Stars color={c.stars} />
      <Layer move="sky-pulse" at={at}>
        <Grad id="sky-glow" round stops={[[0, c.light, 0.95], [0.42, c.light, 0.7], [0.6, c.light, 0.25], [1, c.light, 0]]} />
        <circle cx={cx} cy={cy} r="96" fill="url(#sky-glow)" />
      </Layer>
      <Layer move="sky-spin" at={at}><path d={rays(...at, 28, 40, 66, 90, 2.7)} fill={c.light} fillOpacity=".55" /></Layer>
      <Layer><circle cx={cx} cy={cy} r="42" fill={c.light} /></Layer>
      <Layer move="sky-cover"><circle cx={cx} cy={cy} r="39" fill={c.disc} /></Layer>
      <Layer move="sky-gem" at={[cx + 29, cy - 28]}>
        <Grad id="sky-gem" round stops={[[0, '#FFFFFF', 1], [0.3, c.light, 0.8], [1, c.light, 0]]} />
        <circle cx={cx + 29} cy={cy - 28} r="20" fill="url(#sky-gem)" />
      </Layer>
      <Layer>
        <defs><linearGradient id="sky-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c.water} /><stop offset="1" stopColor="var(--bg)" /></linearGradient></defs>
        <rect y="198" width={W} height="142" fill="url(#sky-water)" />
      </Layer>
      {RIPPLES.map(([y, w, o], i) => (
        <Layer key={y} move="sky-ripples" at={[cx, y]} delay={i * 1.6}><rect x={cx - w / 2} y={y} width={w} height="3" rx="1.5" fill={c.light} fillOpacity={o} /></Layer>
      ))}
    </>
  );
}

export default function Sky({ look, dark }) {
  if (!look) return null;
  return (
    <div className="sky" aria-hidden="true">
      <div className="sky-scene">
        {look === 'mind' && (dark ? <NorthernLights /> : <ClearSky />)}
        {look === 'body' && <Crescent dark={dark} />}
        {look === 'both' && <Eclipse dark={dark} />}
      </div>
    </div>
  );
}
