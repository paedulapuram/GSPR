Study Poker integration snapshot

Source: https://github.com/paedulapuram/studypoker
Commit: ae95029b02ffd4153780879ae09f421b1673f670

Original functionality is embedded in the GSPR Study Poker tab. Update these five source files together when importing upstream changes.

GSPR additions: My Training and Poker Coach are local modules. The original index.html and stack-module.js now expose lesson adapters; preserve those adapters and module includes when merging upstream updates.

Poker Coach is a pre-flop exploration tool, not an AI service or solver. It samples 2,500 independent boards against an explicit weighted opponent range, removes blocked combinations, and includes split-pot equity. Its percentage-range ordering and suggested actions are labeled heuristic teaching rules. It assumes heads-up showdown, no ante, no rake, and no payout adjustment.
