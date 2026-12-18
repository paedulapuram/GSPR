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
