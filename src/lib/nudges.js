// In-app nudges: move, eye and water breaks during work hours, gaming cap and bedtime.
// They run while the app is open. If notifications are allowed they also show as system
// notifications when the tab is in the background.
import { useEffect, useRef } from 'react';
import { bedtimeTarget, dayGaming, isWorkMode, targets, workDay } from './calc.js';
import { dateKey, fmtClock, fmtDur, nowTime, toMin } from './time.js';

function notify(title, body) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted' || !document.hidden) return;
  if (navigator.serviceWorker?.controller) {
    navigator.serviceWorker.ready.then((r) => r.showNotification(title, { body, icon: './icon-192.png', tag: title })).catch(() => {});
  } else {
    try { new Notification(title, { body, icon: './icon-192.png' }); } catch { /* not allowed here */ }
  }
}

export function useNudges(state, { toast, logBreak, addWater }) {
  const last = useRef(null);
  const ref = useRef(state);
  ref.current = state;

  useEffect(() => {
    const start = Date.now();
    last.current = { move: start, eye: start, water: start, cap: null, bed: null };

    const fire = (key, t) => {
      toast({ ...t, key, ms: 12000 });
      notify(t.title, t.text);
    };

    const check = () => {
      const s = ref.current;
      const today = dateKey();
      const now = toMin(nowTime());
      const ms = Date.now();
      const L = last.current;
      const w = workDay(s, today, now);
      const tg = s.work.toggles;

      if (isWorkMode(w.mode) && w.inHours) {
        const quiet = w.mode === 'WFH' && tg.quietFri;
        const sinceBreak = now - w.lastBreak;
        const every = quiet ? 90 : 60;
        if (tg.move && sinceBreak >= every && ms - L.move >= every * 60000) {
          L.move = ms;
          fire('move', { title: 'Time to stand up', text: `You've been sitting about ${fmtDur(sinceBreak)}. Walk or stretch for 2 min.`, icon: 'stand', action: { label: 'Done', run: () => logBreak() } });
        } else if (tg.eye && !quiet && ms - L.eye >= 20 * 60000) {
          L.eye = ms;
          fire('eye', { title: 'Eye break', text: 'Look at something 20 feet away for 20 seconds.', icon: 'eye' });
        } else if (tg.water && w.water < targets(s).water && ms - L.water >= 65 * 60000) {
          L.water = ms;
          fire('water', { title: 'Drink some water', text: `${w.water} of ${targets(s).water} glasses today.`, icon: 'drop', action: { label: '+1 glass', run: () => addWater() } });
        }
      }

      if (s.timers.gamingStart) {
        const cap = targets(s).gaming;
        const running = (ms - new Date(s.timers.gamingStart).getTime()) / 60000;
        const total = dayGaming(s, today).min + running;
        if (total >= cap && L.cap !== s.timers.gamingStart) {
          L.cap = s.timers.gamingStart;
          fire('cap', { title: 'Gaming cap reached', text: `${fmtDur(total)} today. Time to wrap up this game.`, icon: 'game' });
        }
      }

      const bed = toMin(bedtimeTarget(s, today));
      const windDown = (bed - 30 + 1440) % 1440;
      const sinceWind = (now - windDown + 1440) % 1440;
      if (sinceWind < 120 && L.bed !== today && !s.timers.bedStart) {
        L.bed = today;
        fire('bed', { title: 'Start winding down', text: `Bed by ${fmtClock(bedtimeTarget(s, today))} keeps your sleep goal. Screens off soon.`, icon: 'moon' });
      }
    };

    const id = setInterval(check, 60000);
    return () => clearInterval(id);
  }, [toast, logBreak, addWater]);
}
