import { describe, expect, it } from 'vitest';
import { emptyState } from './store.jsx';
import { STOPS, firstDayTasks, hasData, showFirstDay } from './tour.js';

const day = '2026-12-26';
const person = (profile = {}, rest = {}) => {
  const s = emptyState();
  return { ...s, onboarded: true, profile: { ...s.profile, heightCm: 170, startKg: 75, birth: '1995-01', sex: 'male', firstDay: day, ...profile }, weights: [{ date: day, kg: 75 }], ...rest };
};
const done = (s) => firstDayTasks(s, day).filter((t) => t.done).map((t) => t.id);

describe('first day list', () => {
  it('starts with nothing ticked', () => {
    expect(firstDayTasks(person(), day)).toHaveLength(4);
    expect(done(person())).toEqual([]);
  });
  it('ticks each line from real entries', () => {
    expect(done(person({}, { sleeps: [{ date: day, min: 420 }] }))).toEqual(['sleep']);
    expect(done(person({}, { foods: [{ date: day, k: 100, qty: 1 }], checkins: { [day]: { Energy: 3 } } }))).toEqual(['food', 'checkin']);
    expect(done(person({}, { goals: [{ id: 'g', kind: 'weight', target: 68 }] }))).toEqual(['target']);
  });
  it('does not suggest a target weight to someone young or already light', () => {
    expect(firstDayTasks(person({ birth: '2012-01' }), day).map((t) => t.id)).not.toContain('target');
    expect(firstDayTasks(person({}, { weights: [{ date: day, kg: 50 }] }), day).map((t) => t.id)).not.toContain('target');
  });
  it('never shows for people from before the tour, or once hidden', () => {
    expect(showFirstDay(person({ firstDay: undefined }), day)).toBe(false);
    expect(showFirstDay(person({ firstDay: null }), day)).toBe(false);
  });
  it('stays until everything is done, then goes the next day', () => {
    const all = person({}, { sleeps: [{ date: day }], foods: [{ date: day }], checkins: { [day]: { Mood: 4 } }, goals: [{ id: 'g', kind: 'weight', target: 68 }] });
    expect(showFirstDay(person(), '2026-12-28')).toBe(true);
    expect(showFirstDay(all, day)).toBe(true);
    expect(showFirstDay(all, '2026-12-27')).toBe(false);
  });
});

describe('tour text', () => {
  const insights = STOPS.find((s) => s.route === 'insights');
  it('only calls Insights empty when nothing is logged', () => {
    expect(hasData(person())).toBe(false);
    expect(insights.text(person())).toMatch(/Not much here yet/);
    expect(insights.text(person({}, { foods: [{ date: day }] }))).not.toMatch(/Not much here yet/);
  });
});
