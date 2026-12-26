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
| Today | Body and Mind scores, rest advice, sleep, gaming vs cap, calorie deficit and what is left to eat, weight goal with expected date, desk time, today's log |
| Quick log (+) | Activities with calorie estimate (MET × intensity × your weight), gaming (manual or live timer), rest, daily check-in |
| Food | About 140 common Indian foods with calories and macros, per-meal log with portions, your own custom foods, and water for the whole day |
| Fasting | Optional, off at first. Eating window, a timer since your last meal, and whether today or tomorrow suits a fast |
| Sleep & rest | "Going to bed" / "I'm awake" timer or manual times, quality, 7-night chart, sleep debt, training vs rest week |
| Streaks | Daily (deficit, bedtime, logging) and weekly (workouts, gaming under your cap) streaks that start by themselves, with targets you can change |
| Week report | Monday to Sunday against your goals, changes from the week before, best day and one thing to work on |
| Insights | Week and month score trends, deficit analysis, totals and patterns (gaming vs next-day mood, bedtime on workout days, protein, breaks, streak) |
| Calorie balance | Resting burn, daily living and workouts against food, and which of the last 12 days were in deficit |
| Goal date | Target weight, daily deficit plan (300, 400 or 500 kcal) and the date it leads to |
| Weight | Log, fix or delete a weight for any day, chart, weekly weigh-in day |
| Your details | Birth month, sex and height, which set the resting burn |
| Goals & BMI | BMI with trend, goals (weight, activity per week, sleep, gaming cap, protein, calories), theme, backup |
| Work & desk time | Office / WFH / Off week, leave and holidays for single dates, work hours, move breaks, water, estimated sitting time, nudge settings, notifications |

## How the scores work

Both scores run from 5 to 99 and are recalculated from your logs (`src/lib/calc.js`).

- **Body**: starts from last night's sleep vs your goal, then sleep quality and energy push it up;
  soreness, a heavy last 3 days of training and 3+ hard days in a row pull it down. A rest day helps.
- **Mind**: sleep, mood and energy push it up; work stress, gaming over your cap, late-night gaming
  the night before pull it down. A 20+ min workout helps.
- **Looks**: Mind at 85 or more, Body under 60, or both at once each give the whole app its own
  colours and moving sky (`src/lib/looks.js`, `src/Sky.jsx`), and other days get a quiet forest. Dark
  and light both have them, a switch in Settings turns them off, and they stay still when the phone
  asks for reduced motion.
- **Rest advice**: a rest day is recommended after 3+ hard days in a row combined with short sleep,
  high soreness or a low Body score.

Nudges (move, eye, water, gaming cap, wind-down) fire while the app is open, and as system
notifications in the background if you allow them. Browsers can't wake a closed web app, so keep
it open in a tab at work.

## How streaks work

In `src/lib/streaks.js`. Nothing needs setting up; `profile.streaks` only stores what you change.

- **Bedtime** target is the average of your first two weeks of nights, rounded up to the half hour.
  Until there are 3 nights, every logged night counts.
- **Deficit** counts days with all main meals logged, at least 1,200 kcal eaten and less than you
  burned. It is hidden for under-18s, at a low weight and once the target weight is reached.
- **Workouts** (4 days, 20+ min) and **gaming** (5 days under your cap) are counted by week.
- Days without enough logged are skipped, not missed, but 7 of them in a row end a daily streak.
- The first miss in a week is forgiven, unless you turn that off.

## How the calorie numbers work

All of it is an estimate, in `src/lib/energy.js`.

- **Resting burn**: Mifflin-St Jeor from weight, height, age and sex. With sex not set it uses the
  midpoint of the male and female formulas.
- **Day's burn**: resting burn x 1.2 for desk work and moving around, plus workouts with the resting
  part taken out so it is not counted twice.
- **Full days**: only days with breakfast, lunch and dinner logged (or marked complete) go into averages.
  On a fasting day breakfast can be skipped.
- **Food target**: burn minus your planned deficit, never below resting burn. A calorie goal you add
  yourself replaces it. No deficit is planned under 18, below BMI 18.5 or at your target weight.
- **Goal date**: weight to lose x 7,700 kcal per kg, divided by the daily deficit.
- **Scale correction**: after a skipped first week plus 3 weeks of weigh-ins, the gap between the scale
  and the logged food corrects your burn, by at most 400 kcal a day.

## How fasting works

In `src/lib/fasting.js`. Off until turned on, and never offered under 18 or below BMI 18.5.

- **Window**: 12, 14 or 16 hours without food, counted from the time you finish dinner.
- **Suggestion**: a fast suits a morning after 6+ hours of sleep and at least your resting burn eaten the
  day before, with no badminton or gym before the window opens. You can overrule it for any day.
- **Counting**: changing or turning off the settings only affects days from then on.
