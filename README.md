# Personal tracker

A phone-friendly web app for tracking workouts, food, sleep, rest, laptop gaming and desk time,
and turning that into a daily Body and Mind score with rest nudges. Built for mostly Indian food
and an office desk job (Mon to Thu in office, Friday WFH).

All data stays in your browser's local storage on one device. There is no server or login.
Use **Goals → Settings & data → Export backup** now and then.

## Run it

```bash
npm install
npm run dev      # local dev server
npm test         # unit tests for scores, calories, goals and work-day maths
npm run build    # static build in dist/ (works from any sub-path)
```

To use it on your phone, deploy `dist/` to any static host (Vercel, Netlify or Cloudflare Pages
all work with a private repo), open it in your phone browser and choose **Add to Home Screen**.
It works offline after the first load.

## What's in it

| Screen | What it does |
| --- | --- |
| Today | Body and Mind scores, rest advice, calories in and out, sleep, gaming vs cap, desk time, today's log |
| Quick log (+) | Activities with calorie estimate (MET × intensity × your weight), gaming (manual or live timer), rest, daily check-in |
| Food | About 140 common Indian foods with calories and macros, per-meal log with portions, your own custom foods |
| Sleep & rest | "Going to bed" / "I'm awake" timer or manual times, quality, 7-night chart, sleep debt, training vs rest week |
| Insights | Week and month score trends, totals and patterns (gaming vs next-day mood, bedtime on workout days, protein, breaks, streak) |
| Goals & BMI | BMI with trend, weight log, goals (weight, activity per week, sleep, gaming cap, protein, calories), theme, backup |
| Work & desk time | Office / WFH / Off week, leave and holidays for single dates, work hours, move breaks, water, estimated sitting time, nudge settings, notifications |

## How the scores work

Both scores run from 5 to 99 and are recalculated from your logs (`src/lib/calc.js`).

- **Body**: starts from last night's sleep vs your goal, then sleep quality and energy push it up;
  soreness, a heavy last 3 days of training and 3+ hard days in a row pull it down. A rest day helps.
- **Mind**: sleep, mood and energy push it up; work stress, gaming over your cap, late-night gaming
  the night before pull it down. A 20+ min workout helps.
- **Rest advice**: a rest day is recommended after 3+ hard days in a row combined with short sleep,
  high soreness or a low Body score.

Nudges (move, eye, water, gaming cap, wind-down) fire while the app is open, and as system
notifications in the background if you allow them. Browsers can't wake a closed web app, so keep
it open in a tab at work.
