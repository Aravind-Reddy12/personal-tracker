import { useCallback, useEffect, useState } from 'react';
import { demoState, useStore } from './lib/store.jsx';
import { dayLook } from './lib/looks.js';
import { useNudges } from './lib/nudges.js';
import { BodyFields, Nav, Sheet, useToast } from './ui.jsx';
import Sky from './Sky.jsx';
import Tour, { TourOffer } from './Tour.jsx';
import Today from './screens/Today.jsx';
import Log from './screens/Log.jsx';
import Food from './screens/Food.jsx';
import Fasting from './screens/Fasting.jsx';
import Sleep from './screens/Sleep.jsx';
import Insights from './screens/Insights.jsx';
import Goals from './screens/Goals.jsx';
import Work from './screens/Work.jsx';
import Energy from './screens/Energy.jsx';
import GoalDate from './screens/GoalDate.jsx';
import Weight from './screens/Weight.jsx';
import Details from './screens/Details.jsx';
import Streaks from './screens/Streaks.jsx';
import StreakSettings from './screens/StreakSettings.jsx';
import Report from './screens/Report.jsx';

function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [path, qs] = raw.split('?');
  return { route: path || 'today', query: Object.fromEntries(new URLSearchParams(qs || '')) };
}

function useHashRoute() {
  const [r, setR] = useState(parseHash);
  useEffect(() => {
    const on = () => { setR(parseHash()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return r;
}

function useSystemDark() {
  const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const [dark, setDark] = useState(mq ? mq.matches : false);
  useEffect(() => {
    if (!mq) return undefined;
    const on = (e) => setDark(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [mq]);
  return dark;
}

function Onboarding() {
  const store = useStore();
  const [name, setName] = useState('');
  const [height, setHeight] = useState('175');
  const [kg, setKg] = useState('70');
  const [body, setBody] = useState({});
  const ok = name.trim() && +height > 100 && +kg > 25 && body.birth;
  const start = () => store.finishOnboarding({ name: name.trim(), heightCm: +height, kg: +kg, ...body });
  return (
    <Sheet title="Welcome" onClose={() => {}}>
      <p className="sub" style={{ fontSize: 14 }}>A few basics to work out your BMI, the calories your body burns and your deficit. Everything stays on this device.</p>
      <label className="field">Your name<input value={name} onChange={(e) => setName(e.target.value)} autoFocus /></label>
      <div className="grid2">
        <label className="field">Height (cm)<input inputMode="numeric" value={height} onChange={(e) => setHeight(e.target.value.replace(/\D/g, ''))} /></label>
        <label className="field">Weight (kg)<input inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value.replace(/[^\d.]/g, ''))} /></label>
      </div>
      <BodyFields birth={body.birth} sex={body.sex} onChange={(p) => setBody((b) => ({ ...b, ...p }))} />
      <button type="button" className="btn block" disabled={!ok} onClick={start}>Start tracking</button>
      <button type="button" className="btn ghost block" disabled={!ok} onClick={() => { start(); setTimeout(() => store.replaceAll(demoState({ ...store.state, profile: { ...store.state.profile, name: name.trim(), heightCm: +height, ...body, tourOffer: true } })), 0); }}>Start with two weeks of sample data</button>
      <p className="sub">Sample data lets you see every screen filled in. You can erase it later in Goals, Settings &amp; data.</p>
    </Sheet>
  );
}

/** Colour behind the phone's status bar: the top of the sky, or the plain background. */
const BAR_COLOR = {
  dk: { usual: '#0C110F', calm: '#0B2422', mind: '#071A33', body: '#322942', both: '#0A0A14' },
  lt: { usual: '#F2F4F1', calm: '#BFE3DC', mind: '#7CC4FF', body: '#D9CED6', both: '#B3AED0' },
};

export default function App() {
  const store = useStore();
  const { state, setProfile, logBreak, addWater } = store;
  const toast = useToast();
  const [touring, setTouring] = useState(false);
  const endTour = useCallback(() => setTouring(false), []);
  const startTour = () => { setProfile({ tourOffer: false }); setTouring(true); };
  const { route, query } = useHashRoute();
  const sysDark = useSystemDark();
  const pref = state.profile.theme;
  const theme = pref === 'dark' || (pref === 'system' && sysDark) ? 'dk' : 'lt';
  const [preview, setPreview] = useState(null);
  const look = preview || (state.onboarded ? dayLook(state, store.today) : null);
  const skin = look ? `${theme} looked look-${look}` : theme;

  useNudges(state, { toast, logBreak, addWater });

  useEffect(() => {
    document.documentElement.className = skin;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOR[theme][look || 'usual']);
  }, [skin, theme, look]);

  const flipTheme = () => setProfile({ theme: theme === 'dk' ? 'light' : 'dark' });
  const setThemePref = (v) => setProfile({ theme: v });

  const screens = {
    today: <Today theme={theme} flipTheme={flipTheme} preview={preview} setPreview={setPreview} startTour={startTour} />,
    log: <Log query={query} />,
    food: <Food />,
    fasting: <Fasting />,
    sleep: <Sleep />,
    insights: <Insights />,
    goals: <Goals setThemePref={setThemePref} setPreview={setPreview} startTour={startTour} />,
    work: <Work />,
    energy: <Energy />,
    'goal-date': <GoalDate />,
    weight: <Weight />,
    details: <Details />,
    streaks: <Streaks />,
    'streak-settings': <StreakSettings />,
    report: <Report key={query.week} query={query} />,
  };

  return (
    <div className={`app ${skin}`}>
      <Sky key={`${look}-${theme}`} look={look} dark={theme === 'dk'} />
      <div inert={touring ? '' : undefined} style={{ display: 'contents' }}>
        <div key={store.today} style={{ display: 'contents' }}>{screens[route] || screens.today}</div>
        <Nav route={route} />
      </div>
      {!state.onboarded && <Onboarding />}
      {state.onboarded && state.profile.tourOffer && !touring && <TourOffer onStart={startTour} onSkip={() => setProfile({ tourOffer: false })} />}
      {touring && <Tour onEnd={endTour} />}
    </div>
  );
}
