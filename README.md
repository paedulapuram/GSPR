# Georgia Study Poker Room (GSPR)

Browser-local poker tournament manager and play-chip bot tournaments.

## Online

https://paedulapuram.github.io/GSPR/

Demo login: **admin / admin**. This is a UI prototype, not server-side authentication.

## Features

- Save and duplicate tournaments before starting; Running, Upcoming, and Past sections.
- Player profiles, reusable player lists, and separate buy-in, rebuy, and add-on records.
- Protected default tournament and blind templates with editable clones.
- Regular and TV timers with current/next blinds, breaks, stack statistics, and 50/30/20 payouts.
- Bot tournaments with generated opponents or saved profiles and a selectable human seat.
- Profile-driven bot behavior is a bounded rule-based approximation of written notes.
- Pause, resume, saved templates, and recoverable tournament deletion.

## Data storage

Data stays in localStorage for each browser and site origin. Devices do not share tournament data. Localhost data does not automatically appear on GitHub Pages. No player data or saved games are included in this repository. Mirror your display for TV use.

## Local development

```sh
python3 -m http.server 4381 --directory dist
```

Open http://localhost:4381/.

## Tests

```sh
for test in tests/*.cjs; do node "$test" || exit 1; done
```

## Deployment

Push to `main` to run the regression tests and deploy `dist/` to GitHub Pages through GitHub Actions. Pages uses GitHub Actions as its publishing source.

## Study Poker

The Study Poker navigation tab embeds a source snapshot from https://github.com/paedulapuram/studypoker in `dist/study-poker/`. It retains practice, hints, reviews, replay, notebook, stack drills and its existing demo login. Source provenance is in `dist/study-poker/SOURCE.md`. Study accounts and progress remain browser-local; localhost and hosted sites have separate storage.

## Study Poker training

Study Poker → My Training provides focused sessions, confidence/reasoning capture, a mistake queue, saved progress and reflections. Study Poker → Poker Coach provides a clickable 169-hand matrix, selectable seats, 10–100 BB stacks, limp/raise/3-bet/4-bet/all-in scenarios, custom weighted ranges, simulated heads-up equity and pot odds. Scenario preferences are saved per demo user in localStorage.

Coach guidance is explicitly heuristic, not solver output or an AI service. The equity worker uses the existing tested Hold'em evaluator; it does not calculate optimal action frequencies, multiway strategy, future-street EV or ICM. No API key or external server is required.

## Poker Terminology

Study Poker → Poker Terminology contains 206 original teaching entries in 14 categories, from basic table vocabulary through ranges, math, tournaments, live rules and advanced strategy. Each entry includes a definition, example and misconception. Category examples offer play/pause, manual stepping and replay, with reduced-motion support. The searchable glossary and saved terms are available without completing lessons.

Each category quiz contains six choice questions, one four-pair matching exercise, and one ordering exercise. Scores use 11 possible points; matching earns partial credit and ordering earns one point for the full correct sequence. Drag/drop has tap matching and up/down ordering alternatives. Draft answers, lesson progress, bookmarks and the last 40 results are saved per demo user in browser localStorage. Reset starts a fresh quiz without deleting completed history.

Run `node tests/terminology.cjs` for content completeness, quiz generation, scoring, resume, reset and saved-data validation checks.

## Playwright login smoke tests

Use Node.js 22, Python 3 and Google Chrome. From the repository root run:

```sh
npm ci
npm run test:smoke
npm run test:report
```

Playwright starts a local server for dist on 127.0.0.1:4471 and closes it after
the run. Leave this port free. The default login run reuses one Chrome window and tab, clearing local site data, session storage and cookies between cases. A failed test can restart the worker. The
mobile project emulates a phone viewport and touch input in Chrome.
For bundled Chromium, run `npx playwright install chromium` and then
`PW_CHANNEL=chromium npm run test:smoke`.

Run visibly with `npm run test:login -- --headed`. Filter with `--grep mobile` or `--grep desktop`. For fresh contexts per case use `GSPR_ISOLATED=1 npm run test:login -- --project=mobile` or omit the project for both sizes. The HTML report is in
playwright-report/index.html. Failed tests retain a screenshot and trace in
test-results. Both directories are ignored by Git.

Add page objects in tests/e2e/pages and register shared setup in
tests/e2e/fixtures.js. Import test and expect from that fixture in each
new spec. Tag smoke cases with @smoke. The current suite targets only
the local demo sign-in and session lifecycle.

Default login smoke runs cover successful sign-in by button and Enter only. Run `npm run test:login:full` explicitly for validation, invalid credentials and sign-out checks.
