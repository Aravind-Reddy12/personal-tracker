// The whole app changes its look with the Body and Mind scores.
import { BODY_LOW, MIND_HIGH, bodyScore, mindScore } from './calc.js';

/** 'mind', 'body', 'both', or 'calm' for an ordinary day. */
export function lookFor(body, mind) {
  const high = mind >= MIND_HIGH;
  const low = body < BODY_LOW;
  if (high && low) return 'both';
  if (high) return 'mind';
  return low ? 'body' : 'calm';
}

/** The look for a date, or null (the plain app) when looks are switched off in Settings. */
export function dayLook(state, date) {
  if (state.profile.looks === false) return null;
  return lookFor(bodyScore(state, date), mindScore(state, date));
}

/** The line under the greeting that says why the app looks different. */
export function lookLine(look, body, mind) {
  if (look === 'mind') return `Mind at ${mind}. Clear skies.`;
  if (look === 'body') return `Body at ${body}. Slow day, go easy.`;
  if (look === 'both') return `Mind ${mind}, body ${body}. Think hard, move light.`;
  return null;
}
