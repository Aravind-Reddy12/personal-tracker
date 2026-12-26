// The moving sky behind the top of every screen when a look is on (see lib/looks.js).
// Each moving part is its own <svg> layer that only animates transform and opacity, so the
// phone's GPU does the work and nothing is redrawn frame by frame.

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

/** One curtain of light. Three groups of beams rise and fall out of step, which makes it ripple. */
function Curtain({ id, y0, wave, phase, height, count, step }) {
  return [0, 1, 2].map((g) => (
    <Layer key={g} move="sky-ripple" at={[195, y0]} delay={g * 3.4 + phase}>
      {Array.from({ length: count }, (_, i) => {
        if (i % 3 !== g) return null;
        const y = y0 + wave * Math.sin(i * 0.33 + phase);
        const h = height * (0.72 + 0.28 * Math.sin(i * 1.7 + phase));
        return <ellipse key={i} cx={i * step - 50} cy={n1(y - h / 2)} rx={n1(step * 1.15)} ry={n1(h / 2)} fill={`url(#${id})`} />;
      })}
    </Layer>
  ));
}

function NorthernLights() {
  return (
    <>
      <Stars color="#DCEFFF" />
      <Layer>
        <Grad id="sky-violet" round fx=".5" fy=".9" stops={[[0, '#A9C2FF', 0.85], [0.35, '#6A83FF', 0.5], [1, '#6A5CFF', 0]]} />
        <Grad id="sky-cyan" round fx=".5" fy=".9" stops={[[0, '#A6F8FF', 0.95], [0.3, '#4FC8FF', 0.6], [1, '#4F7BFF', 0]]} />
      </Layer>
      <Curtain id="sky-violet" y0={172} wave={16} phase={2.2} height={150} count={25} step={20} />
      <Curtain id="sky-cyan" y0={212} wave={20} phase={0} height={150} count={33} step={15} />
      <Layer move="sky-shoot"><path d="M330 22l34-17" stroke="#EAF8FF" strokeWidth="2" strokeLinecap="round" /></Layer>
      <Layer>
        <path d="M0 262L48 222L84 246L140 200L196 250L246 214L300 252L346 218L390 244V340H0Z" fill="#0A1A2E" />
        <path d="M0 290L70 250L130 280L210 240L290 284L350 256L390 274V340H0Z" fill="var(--bg)" />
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
