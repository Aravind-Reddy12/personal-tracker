// The app tour's stops, and the "Your first day" list a new person sees on Today.
import { noPlanReason } from './energy.js';

/** True once anything has been logged, so the tour doesn't call a full screen empty. */
export const hasData = (s) => [s.sleeps, s.foods, s.activities, s.gaming].some((l) => l.length > 0);

/**
 * Each stop opens a screen, lights up the parts marked data-tour={spot}, and points at a menu tab
 * (or, with no tab, at the lit part itself).
 */
export const STOPS = [
  { route: 'log', tab: 'log', spot: 'log', merge: true, label: 'Quick log', title: 'Tap + to log what you did', text: () => 'Workouts, gaming and rest go here. Pick one and save it. The 10-second check-in on how you feel is further down this screen.' },
  { route: 'food', tab: 'food', spot: 'food', label: 'Food', title: 'Food and water live here', text: () => 'Search for a dish under any meal and its calories are counted. Tap once for every glass of water.' },
  { route: 'sleep', tab: 'sleep', spot: 'sleep', label: 'Sleep', title: "Log last night's sleep", text: () => 'Put in when you went to bed and when you woke up. Naps go on this screen too.' },
  { route: 'insights', tab: 'insights', spot: 'insights', label: 'Insights', title: 'See how your week is going', text: (s) => `${hasData(s) ? 'Your' : 'Not much here yet. Your'} scores, calorie deficit and week report fill in as you log.` },
  { route: 'today', tab: null, spot: 'profile', label: 'Profile', title: 'Your goals and details', text: () => 'Target weight, BMI and work hours are behind this icon. App tour is in there too, if you want to see this again.' },
];

/** First things to log. Each ticks itself off once there is a real entry. */
export function firstDayTasks(state, today) {
  const why = noPlanReason(state, today);
  const tasks = [
    { id: 'sleep', title: "Log last night's sleep", text: 'In Sleep', href: '#/sleep', done: state.sleeps.length > 0 },
    { id: 'food', title: "Add what you've eaten today", text: 'In Food', href: '#/food', done: state.foods.length > 0 },
    { id: 'checkin', title: 'Do the 10-second check-in', text: 'Tap +, then scroll down', href: '#/log?focus=checkin', done: Object.values(state.checkins).some((c) => Object.keys(c).length > 0) },
  ];
  // Losing weight is not suggested to anyone under 18 or already light.
  if (why !== 'young' && why !== 'light') tasks.push({ id: 'target', title: 'Set a target weight', text: 'Optional, behind the person icon', href: '#/goal-date', done: state.goals.some((g) => g.kind === 'weight') });
  return tasks;
}

/** The list shows from sign-up until it is hidden, or until the day after everything is done. */
export function showFirstDay(state, today) {
  const since = state.profile.firstDay;
  return !!since && (today <= since || firstDayTasks(state, today).some((t) => !t.done));
}
