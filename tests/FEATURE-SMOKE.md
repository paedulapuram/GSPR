# GSPR feature smoke tests

Run from the GSPR folder in VS Code using the integrated terminal.

```sh
GSPR_ISOLATED=1 ./node_modules/.bin/playwright test --workers=2
```

Both Chrome projects run each case with isolated local data. Mobile uses device emulation. This suite includes positive admin sign-in flows. The assistant case checks the launch target only. Announcement tests simulate speech and buzzer timing. No deployment is performed.

[Shareable HTML status](../reports/GSPR-status.html) · [Playwright report](../playwright-report/index.html)

| Case | Module | Scenario | Source |
| --- | --- | --- | --- |
| TC-01 | Break clock | next break follows the clock across levels, pauses, TV and breaks | [break-clock.spec.js:3](e2e/break-clock.spec.js#L3) |
| TC-02 | Login | Sign in and refresh | [login.spec.js:4](e2e/login.spec.js#L4) |
| TC-03 | Login | Sign in with Enter | [login.spec.js:11](e2e/login.spec.js#L11) |
| TC-04 | Players | Players · save without playing style and edit the profile | [modules.spec.js:11](e2e/modules.spec.js#L11) |
| TC-05 | Blinds | Blinds · clone Kupozi and save an independent schedule | [modules.spec.js:24](e2e/modules.spec.js#L24) |
| TC-06 | Bots | Bots · clone a preset, start play, pause and resume | [modules.spec.js:38](e2e/modules.spec.js#L38) |
| TC-07 | Assistant | Assistant · verify the local launch target without submitting a request | [modules.spec.js:51](e2e/modules.spec.js#L51) |
| TC-08 | Study Poker | Study Poker · switch from practice to notebook and back | [modules.spec.js:68](e2e/modules.spec.js#L68) |
| TC-09 | My Training | My Training · start a session and review an answer | [modules.spec.js:76](e2e/modules.spec.js#L76) |
| TC-10 | Poker Coach | Poker Coach · verify 169 hands and select suited ace king | [modules.spec.js:85](e2e/modules.spec.js#L85) |
| TC-11 | Terminology | Terminology · open a lesson and start a quiz | [modules.spec.js:94](e2e/modules.spec.js#L94) |
| TC-12 | Stacks | Stacks · reveal a hint, answer and move to the next hand | [modules.spec.js:103](e2e/modules.spec.js#L103) |
| TC-13 | Live controls | 25 minute TV clock, purchases, announcements and selected ICM | [night.spec.js:2](e2e/night.spec.js#L2) |
| TC-14 | Live controls | create Kupozi and buy in a waiting player from TV | [night.spec.js:61](e2e/night.spec.js#L61) |
| TC-15 | Live controls | venue welcome, both warnings once and two buzzer pulses at zero | [night.spec.js:81](e2e/night.spec.js#L81) |
| TC-16 | Live controls | blind schedule toggles back to the same running tournament and buy-ins | [night.spec.js:109](e2e/night.spec.js#L109) |
| TC-17 | Overview | Overview filters events and shows saved prize splits without horizontal overflow | [overview.spec.js:2](e2e/overview.spec.js#L2) |
| TC-18 | Overview | Sample tournaments open real roster controls without mixing with existing results | [overview.spec.js:31](e2e/overview.spec.js#L31) |
| TC-19 | Overview | Dashboard actions target the chosen event and both running clocks stay independent | [overview.spec.js:58](e2e/overview.spec.js#L58) |
| TC-20 | Seating | shuffled table and seat assignments survive reload | [seating.spec.js:2](e2e/seating.spec.js#L2) |
| TC-21 | Seating | Locked seats survive the draw, reload, and a skip into settlement | [seating.spec.js:27](e2e/seating.spec.js#L27) |
| TC-22 | Seating | Live player moves, swaps and individual locks keep the clock and purchases intact | [seating.spec.js:86](e2e/seating.spec.js#L86) |
| TC-23 | Settlement | settlement is gated, saved per tournament and exportable | [settlement.spec.js:3](e2e/settlement.spec.js#L3) |
| TC-24 | Settlement | food buyers share once, exact payouts preview before saving and survive reload | [settlement.spec.js:47](e2e/settlement.spec.js#L47) |
| TC-25 | Tournament flow | admin can swap seats, skip blinds, finish and save all payout methods | [tournament.spec.js:2](e2e/tournament.spec.js#L2) |
| TC-26 | TV display | TV countdown and level labels | [tv-clock.spec.js:2](e2e/tv-clock.spec.js#L2) |
| TC-27 | TV display | TV names, seat numbers and purchase totals fit nine rows | [tv-clock.spec.js:41](e2e/tv-clock.spec.js#L41) |
