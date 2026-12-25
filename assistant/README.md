# GSPR AI assistant

Start from a clean checkout with Node 22, Chrome, Codex CLI signed in, GitHub push access and npm dependencies installed. Run `npm run assistant` in this repository. Keep that terminal open. Open the AI assistant tab in GSPR or visit http://127.0.0.1:4488 and paste the key printed in the terminal. Restart to rotate the key. Never share it.

For a local copy of the room run `python3 -m http.server 4487 --bind 127.0.0.1 --directory dist` in a second terminal and visit http://127.0.0.1:4487. Data is browser-origin specific. Do not use public tunnel services.

Enter a small change request. Relevant source and the request may be sent to Codex under your account. The assistant reads a temporary copy of existing HTML, CSS and JS under dist. It cannot modify server or workflow files. One proposal at a time. Preview uses separate browser storage and restricts external content. Review the entire diff and test the feature manually. Automated checks cover syntax and login only. Discard removes the preview and proposal.

Approval fast-forwards the current local checkout and pushes the reviewed commit including any local ancestor commits to main, triggering Pages. Check GitHub Actions for successful deployment. If push fails after local commit, inspect git status and the remote before retrying. No automatic rollback or data migration. Stop with Ctrl+C.

Run `node assistant/smoke.cjs` with the assistant stopped for an offline fixture test without invoking Codex or publishing.
