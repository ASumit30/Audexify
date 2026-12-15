# Audexify operations

Audexify serves static files. The browser parses archives locally and stores a snapshot only on request. The optional player calls Spotify directly. No Audexify API server, password database, mail sender or model endpoint is involved.

## Release and verify

1. Start from the latest `main`. Commit source and the regenerated `dist` files together. Use the [staging branch](https://github.com/ASumit30/Audexify/tree/staging) for a Vercel preview. Check the exact commit and the Vercel status on GitHub. Use synthetic data. Keep production OAuth callbacks limited to explicitly registered addresses.
2. Run the commands below with Node 24, Python 3 and Chrome or Chromium. GitHub Actions performs the same checks on staging, pull requests and main. The complete browser suite uses mocked Spotify responses. No credentials belong in these tests.
3. Verify the [checks](https://github.com/ASumit30/Audexify/actions/workflows/ci.yml) and preview before promoting the checked commit. Update main by fast-forward or reviewed PR. Vercel deploys main and runs the core checks in its build command. A failure there stops the build. The separate browser and dependency jobs are advisory unless GitHub rules require them. Do not assume branch protection.
4. Inspect the [availability run](https://github.com/ASumit30/Audexify/actions/workflows/availability.yml) on main. On releases it compares the live public files with the checked-out build, allowing time for deployment. It skips exact comparison for the player because a deployment can supply a different public client ID. After a push to main, an isolated browser also checks the production demo and imports a synthetic ZIP. Never paste callback URLs into bug reports.

```sh
node build.mjs
node tests/test.mjs
node tests/player.mjs
node tests/guards.mjs
node tests/secrets.mjs --history
python3 tests/seo.py
node tests/uptime.mjs --local --release
npm audit --prefix tests --audit-level=moderate
npm ci --prefix tests --ignore-scripts --no-audit --no-fund
node tests/artwork.mjs
node tests/recap.mjs
node tests/release.mjs
export CHROMIUM_PATH="$(command -v google-chrome || command -v chromium)"
node tests/smoke.cjs --local
node tests/stability.cjs
node tests/accessibility.cjs
node tests/browser.cjs
```

## Availability and incident response

- GitHub Actions requests the public HTTPS site twice an hour at minutes 13 and 43 UTC. It checks the apex redirect, homepage, script and style availability, policy pages, private route headers and 404 response. It records time to first byte and total time. A homepage load of five seconds or more or any failing check gets one retry in scheduled runs. Each request has a 12-second timeout. Schedules can be delayed or disabled. This is a single-provider check.
- Use `node tests/uptime.mjs` to check production without comparing to local files. Add `--release` from the matching checkout for a release check. Use **Run workflow** for an independent manual check. Failures appear in Actions. Verify the maintainer's GitHub Actions notification preferences and actual delivery before relying on alerts. No SMS, mail sender or paid monitoring account is configured here.
- For a failed probe, check the named route and Vercel deployment status first. Reproduce with the demo, never a listener’s files. Check whether the local archive still works. A Spotify outage can leave a write partially complete. Confirm the change in Spotify before retrying. For service-wide trouble check the [Vercel status page](https://www.vercel-status.com/).
- For a client issue, Settings → View diagnostics shows the latest observed largest contentful paint, workspace activation time and counters. Values are tab-local, have no stack traces or identifiers and reset on reload or clear. They are not a central record of user errors. The build also caps compressed asset sizes in `tests/guards.mjs`.
- Choose a spend threshold and alert recipient with the owner before editing [Vercel spend settings](https://vercel.com/docs/spend-management). Check team scope and other projects first. Auto-pausing can cause downtime. Review the plan, domain renewal and billing notices separately.

## Roll back a bad deployment

1. Record the failing commit, affected routes and time. Stop further promotions. Identify the last verified production deployment in Vercel and its matching Git commit. The pre-hardening baseline is [06ca57c](https://github.com/ASumit30/Audexify/commit/06ca57c1405249784cb34e8b51236f8d665fb8ba).
2. Use [Instant Rollback](https://vercel.com/docs/instant-rollback) in the Audexify project to restore an eligible prior production deployment. Verify the production domain points to it. Check the homepage, a synthetic import, snapshot restore and player launch. Older versions may lack newer routes and fail current probes. Verify against the matching version.
3. Revert the faulty changes in Git with a new commit or prepare a fix on staging. Rebuild and pass the checks. Do not rewrite shared history. If rollback disabled production domain auto-assignment, explicitly promote the verified replacement. Check the aliases and availability run again.
4. There is no central database migration to undo. Never erase listeners’ browser data as part of rollback. When changing the snapshot format, test previous-version fixtures before shipping. A rollback cannot reverse Spotify playlist or playback actions.

## Recovery and deletion

- Keep original Spotify exports private. A saved snapshot replaces one local copy in IndexedDB. It includes more than the portable backup but can disappear when site data is cleared. The browser and origin must match to restore it.
- Settings → Back up history → Download history exports all normalized plays, including dates, titles, artists, albums and IDs. It omits device fields, flags, other listeners, notes, queues and settings. Use Upload Spotify data to restore the JSON. The usual 160 MB limit for a single JSON file applies. The file is unencrypted. Keep it out of Git.
- The recovery drill in `tests/stability.cjs` saves, reloads, restores, checks selected fields, clears, reloads again, verifies the snapshot is gone, and re-imports the separate backup. The synthetic fixture must return three events totalling 445,000 ms.
- Clear all data removes this tab’s session and the saved snapshot. Close other tabs and clear other site addresses and profiles separately. Delete exports manually. A Spotify grant can be revoked at [account apps](https://www.spotify.com/account/apps/).

## Security boundaries

| Operation | Required condition |
| --- | --- |
| Read site, privacy, terms, offline copy, player shell or callback shell | Public static documents. No listener-specific server response. |
| Exchange a Spotify sign-in code | Fresh matching state and PKCE verifier. Callback removes the query string. |
| Catalogue search or single track lookup | Active Spotify access token and a supported read operation. |
| Playback state | Read playback permission. |
| Play, pause, skip or queue | Modify playback permission. |
| Private playlist creation and item writes | Private playlist modification permission. Only private creation is allowed. |
| Saved tracks and playlists | The app requests both library-read and private-playlist-read permissions for this view. |

The player accepts only known method and route pairs. It intersects requested and returned permissions, aborts on disconnect, and closes expired sessions. It limits requests to 45 per rolling 30 seconds and sign-in attempts to five per minute per loaded player. It honours Spotify’s retry delay and times out requests after 15 seconds. These client controls limit accidental bursts. Spotify enforces authorization and shared quotas. The frame is same-origin. No server firewall rule or distributed limiter is implied.

## Checklist coverage

| Items | Current scope |
| --- | --- |
| 1, 2, 5, 15, 32 | CI, Vercel build checks, staging preview, unit and browser tests, weekly dependency updates and documentation. The npm lockfile covers only test tools. |
| 3, 13, 14, 16 | Bundle budgets, private tab diagnostics, scheduled synthetic checks and the existing HTTPS domain. Alert delivery and account-level monitoring require separate verification. |
| 4, 10–12 | Spotify operation checks, Git ignore rules, pattern scanning and per-player throttling. Rotate real leaked credentials when identified. See [security reporting](SECURITY.md). |
| 6 | Owner decision and billing access required. No plan or spending changes made by the repository. |
| 7, 8, 9, 23 | Browser snapshot, portable history export, restore and clear tests, rollback procedure. No hosted user database or Audexify account. |
| 17, 31 | No outgoing mail service. Check sending-domain records before introducing mail. Avoid changing unrelated DNS. |
| 18 | Static 404 and 500 pages, loading and retry states, empty selections and missing snapshot guidance. Platform errors depend on hosting support. No intentional production outage test. |
| 19–21 | Deterministic search fixtures include instruction-like text. No model integration. Spotify outages leave local analysis available. |
| 22 | Public privacy policy and terms reflect current behavior. Review with qualified counsel before relying on them for legal compliance. |
| 24, 30 | Spotify manages passwords. No separate Audexify identity store, enterprise SSO or user activity log. Git and Actions retain engineering history. |
| 25–29 | No independent penetration test, Google CASA or Microsoft assessment is claimed. No enterprise customer agreement or questionnaire was provided. Review actual contractual and integration requirements as they arise. |
