import { describe, expect, it } from 'vitest';
import { emptyState } from './store.jsx';
import { advice, bodyScore, mindScore } from './calc.js';
import { dayLook, lookFor, lookLine } from './looks.js';
import { addDays, dateKey } from './time.js';

const today = dateKey();

/** Slept well and in a great mood, but sore after four long games: sharp mind, tired body. */
function clashDay() {
  const s = { ...emptyState(), onboarded: true };
  s.sleeps = [{ id: 's', date: today, bed: '23:00', wake: '07:00', min: 465, quality: 3 }];
  s.checkins = { [today]: { Mood: 5, Energy: 3, Soreness: 3, 'Work stress': 1 } };
  s.activities = [1, 2, 3, 4].map((n) => ({ id: `a${n}`, date: addDays(today, -n), time: '07:00', kind: 'Badminton', min: 90, intensity: 'Hard', kcal: 600 }));
  return s;
}

describe('looks', () => {
  it('switches at Mind 85 and below Body 60', () => {
    expect(lookFor(70, 84)).toBe('calm');
    expect(lookFor(70, 85)).toBe('mind');
    expect(lookFor(60, 70)).toBe('calm');
    expect(lookFor(59, 70)).toBe('body');
    expect(lookFor(59, 85)).toBe('both');
  });
  it('gives a new user with nothing logged the ordinary-day look', () => {
    expect(dayLook(emptyState(), today)).toBe('calm');
  });
  it('gives a clash day its own look and advice, unless looks are off', () => {
    const s = clashDay();
    expect(mindScore(s, today)).toBeGreaterThanOrEqual(85);
    expect(bodyScore(s, today)).toBeLessThan(60);
    expect(dayLook(s, today)).toBe('both');
    expect(advice(s, today).title).toBe('Sharp mind, tired body');
    expect(dayLook({ ...s, profile: { ...s.profile, looks: false } }, today)).toBe(null);
  });
  it('says why the app looks different', () => {
    expect(lookLine('mind', 66, 99)).toBe('Mind at 99. Clear skies.');
    expect(lookLine('calm', 70, 70)).toBe(null);
  });
});
