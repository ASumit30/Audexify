# Audexify 3.2 verification

## Release checks added 16 December 2026

See [Operations](OPERATIONS.md) for reproducible commands, the release gates and the scope of the checks. Test-only packages are locked under tests/. The hosted and standalone variants use synthetic fixtures. Current checks include a save, restore, delete and re-import drill, callback cleanup, permission denial, quota and outage handling, script integrity, static-page accessibility and compressed size budgets. Historical measurements below apply to the named builds.

## Performance on 15 December 2026

The supplied 3.1 PageSpeed report recorded performance of 74 on mobile and 83 on desktop. Blocking time was 1,390 ms and 390 ms. Accessibility was 98 on both profiles. Best Practices and SEO scored 100. Those are external lab results.

For a controlled comparison, the 3.1 build from `e41b7ee` and the 3.2 build ran alternately on the same machine. Each cell below is the median of three Lighthouse 13.0.1 runs using Chromium 141, fresh browser launches, simulated throttling, gzip and the local server in `tests/lab.cjs`. The desktop runs used the desktop preset. These figures do not represent Vercel field traffic.

| Metric | Mobile 3.1 | Mobile 3.2 | Desktop 3.1 | Desktop 3.2 |
| --- | ---: | ---: | ---: | ---: |
| Performance | 72 | 100 | 81 | 100 |
| Accessibility | 98 | 100 | 98 | 100 |
| Best Practices | 100 | 100 | 100 | 100 |
| SEO | 92 | 92 | 92 | 92 |
| Total blocking time | 1,728 ms | 0 ms | 451 ms | 0 ms |
| First contentful paint | 1.55 s | 0.68 s | 0.41 s | 0.22 s |
| Largest contentful paint | 1.56 s | 1.80 s | 0.41 s | 0.54 s |
| Layout shift | 0 | 0 | 0 | 0 |

Mobile blocking time in the three 3.2 runs was 25, 0 and 0 ms. Desktop was 0 in each run. A zero median does not imply that every device or later interaction is free of long tasks.

A separate 4× CPU profile of 3.1 recorded a 1,420 ms main-thread task. The largest JavaScript sample groups were the 1,080 × 1,080 CD texture loop and its light-band calculation. On 3.2 neither ran at hosted startup. The CD uses responsive WebP artwork rendered from the same code, with the interactive shader allocated on demand. Landing animations use transforms and opacity. Lighthouse reported no non-composited animations on the updated homepage.

Initial HTML shrank from 388,907 to 36,365 bytes. It now preloads local fonts and defers the workspace until needed. The full stylesheet remains available for all workspace states. The tradeoff is an extra first-use request for the workspace and more desktop image bytes. In the first paired runs, total transfer changed from 163,500 to 158,870 bytes on mobile and 163,500 to 324,531 on desktop. The visible disc can now count toward LCP. Both measured medians remain below 2.5 seconds.

The only failed local SEO audit was Lighthouse's robots.txt download. The Chromium DevTools request returned a CSP violation on both versions. Audexify keeps `connect-src 'none'` on the archive. Check the real HTTP response, canonical metadata, sitemap, structured data, Google token and private-route controls separately with `python tests/seo.py --live`. No review or rating was added. A fresh external PageSpeed run was rate-limited. The local Chromium runner could not establish a trusted remote connection through the test proxy. The HTTPS checks below used the system trust store. No fresh external score, security grade, ranking or real-user result is inferred from these tests.

## Production verification

Vercel marked [02d5219](https://github.com/ASumit30/Audexify/commit/02d5219b9d4d230440aa8e54097f603b26312fbd) successful. The deployed HTML and core workspace and landing assets matched the build. The public robots file and sitemap passed direct HTTPS checks. The main domain returned all six expected security headers, including HSTS. The offline document returned noindex. Both www and the separate legacy hostname served the same home HTML. Both player and callback routes returned noindex and private, no-store on both hosts. The apex led to www. The short domain and legacy origin retain their existing behavior.

## Reproduce

Build with Node 24 and run the following from the project root. The build and first two JavaScript suites use only Node. Canvas suites use @napi-rs/canvas. Browser suites use Playwright and Chromium, with optional CHROMIUM_PATH. Accessibility checks use axe-core 4.14.1. Test tools are separate from the shipped site.

```sh
node build.mjs
node tests/test.mjs
node tests/player.mjs
python tests/seo.py
node tests/artwork.mjs
node tests/recap.mjs
node tests/release.mjs
node tests/browser.cjs
node tests/stability.cjs
node tests/accessibility.cjs
```

With Lighthouse installed locally, specify CHROME_PATH if needed. Set LAB_DIST to another build directory to compare releases. Run each profile three times, in sequence. In an isolated container without a browser sandbox the measured runs used the additional Chromium flag `--no-sandbox`.

```sh
node -r ./tests/lab.cjs node_modules/lighthouse/cli/index.js http://127.0.0.1:8183/ --chrome-flags="--disable-dev-shm-usage --headless --disable-gpu" --only-categories=performance,accessibility,best-practices,seo --output=json --output-path=mobile.json
node -r ./tests/lab.cjs node_modules/lighthouse/cli/index.js http://127.0.0.1:8183/ --preset=desktop --chrome-flags="--disable-dev-shm-usage --headless --disable-gpu" --only-categories=performance,accessibility,best-practices,seo --output=json --output-path=desktop.json
```

To refresh the CD and sample covers after artwork changes, build, run `node tests/render-disc.cjs` in Chromium and build again. The release uses checked-in renders. Review the standalone and hosted layouts together. Keep critical styles inside matching home:start and home:end comments, including complete media rules.

## Test coverage and limits

- Synthetic ZIP, JSON, duplicate and overlap handling, time zones, malformed files, library and account categories, masking and CSV formula escaping. A separate desktop browser check used 100,000 generated events spaced four minutes apart, 180 seconds each. Both builds returned 2,100 titles and 18,000,000,000 ms. Time to overview changed from 1,413 to 1,187 ms and the longest observed import task from 338 to 223 ms in this single comparison. Structured cloning and rendering still cost time.
- Chromium at 320, 390, 820 and 1440 px. Checked dashboard, search, queues, listening story, annual recap, design settings, layers, history, Nerd tools and mobile menu. The portable file was exercised in an offline context. Cold workspace activation, subsequent actions, retry after a failed script request, snapshot save/restore/clear and escaped imported text were tested.
- PNG, single PDF, book PDF, slides ZIP and silent MP4 downloads checked by signature. CSV, JSON, M3U and URI text inspected. Static canvas tests covered templates, yearly masks, chapter changes and moving parts. WebM, native share sheets, hardware-specific WebGL, physical phones and browser print dialogs need device testing.
- Keyboard entry, Escape, focus return, search shortcut and reduced motion passed. Automated axe checks returned no violations in the tested welcome, import, overview, timeline, Studio, Story, queue, library, analytics, privacy, research, settings and data views. This is not a manual screen-reader certification.
- Spotify tests simulated PKCE, callback and state checks, playback controls, saved tracks, playlist retrieval, search, queueing, private playlist creation, errors, expiry and disconnect. No live Spotify account, real playback or writes were used.

## Security and privacy review

The audit covered the 12 commits reachable from the sole branch at the migration baseline, including commit messages and 153 distinct Git blobs verified by object hash. Pattern checks for credential assignments, provider tokens, private keys, credential-bearing URLs and contact details produced no confirmed exposed secrets. Two matches were README prose. The public client ID and search verification value are intentional. This is a bounded scan of repository content. It cannot establish that no secret exists in deleted refs, third-party systems or unrecognised formats.

Reviewed the frame boundary, user-triggered Spotify requests, authorization state, callback cleanup, local snapshots, DOM insertion, cover sources, file limits and exports. Both callback origins are retained. The player and archive share an origin. Access is held in memory and session teardown aborts outstanding requests. No client secret is used. Workspace snapshots remain unencrypted and origin-specific. The legacy origin is still needed to retrieve earlier snapshots. Exports and user-entered text can reveal private information.

ZIP directory bounds, counts, compression methods, size budgets and checksums are validated. Stored entries use byte views. Unsupported JSON entries are discarded before joining the imported data. Imports have a 5,000-file workspace limit. Memory use still depends on record count and the browser. File processing stays on the device. The optional player receives selected API inputs and Spotify's artwork host receives image requests. The hosting service sees normal static resource requests.


## 3.1 checks

Run `node build.mjs`, then `node tests/test.mjs` and `node tests/player.mjs`. With @napi-rs/canvas installed, run `node tests/artwork.mjs` and `node tests/release.mjs`. The latter exercises dashboard and comparison rendering, time filters, both directions of the artwork interface with synthetic messages, all six story canvases, masks and workspace reset. For visual inspection set VISUAL_DIR to an existing temporary directory. The fixture includes a user caption.

These tests simulate Spotify calls. They do not prove account authorization, delivery to an active device or real private playlist writes. The separate Playwright suite requires a working Chromium installation. Browser support for video encoding and native file sharing varies. Use the PNG ZIP when no encoder is available.

## Earlier release notes

# Audexify verification and release notes

## v2 verification

- Run node build.mjs, node tests/test.mjs and node tests/player.mjs. The local suite includes checks for opt-in demo state, 100,000 events, typo and time search, queue deduplication, ZIP checksums and reset. The isolated player suite simulates Spotify endpoints and OAuth events, including invalid and repeated state, queue writes, private playlist creation, 403, 404 and 429 responses. No real credentials or account changes are needed.
- Optional node tests/artwork.mjs requires @napi-rs/canvas. The suite renders 27 designs at four sizes and the annual recap in portrait with masks on and off. Checks include expected dimensions and drawn strings. Manual review is still necessary for custom content.
- Browser preview checks covered the welcome guide, demo, Minimal and Nerd layouts, 320, 390 and 820 pixel frames, queueing, reordering, saving a named queue, studio, separate player frame, PNG and PDF downloads and explicit ZIP and MP4 downloads. Both phone widths showed three tracks, three active days and seven minutes after import of the synthetic ZIP containing one exact duplicate.
- Optional node tests/browser.cjs requires Playwright and Chromium. It intercepts HTTP requests and simulates the Spotify flow. Set CHROMIUM_PATH if needed. Use WIDTHS to supply a comma-separated subset of viewport widths. The default covers 320, 390, 820 and 1440 CSS pixels. The tests use synthetic data and mock Spotify responses.
- Live Spotify sign-in, provider permissions, API responses, physical devices, Safari/Firefox, and real customer archives remain unverified. Playback and queue controls depend on Spotify eligibility. Raw history is kept out of the player.

## Historical v1 results

Rebuilt the single-file prototype as separately editable modules with a deterministic standalone build. Adapted the original catalogue, normalizer and ZIP reader. Added local worker imports, cross-format overlap reporting, timezone selection, exact-title matching, detailed profiles, chart replay, observed musical eras, custom queries, saved memories, local comparisons, playlist building, a canvas studio with 15 designs including the group design, raster PDF books, and explicit browser snapshots. The current interface has 17 navigation destinations. The prior prototype remains separate.

## Tests executed during development

- Node.js 24 against the built application. Run node tests/test.mjs from the project directory to repeat. All assertions passed. The synthetic ZIP contains three distinct plays plus one exact duplicate. The second fixture repeats the original Track 10 in the basic format. Together they yield three accepted events and 445,000 ms. A Track 10 query yields one qualified play and excludes the live recording. Midnight City is handled as a title. The top track for 2024 is Track 10.
- The same suite covers merge ordering, unknown flags, a 29,999 / 30,000 ms boundary, leap dates, timezone rollover, sessions, invalid records, corrupt ZIP, unrecognized or empty history, playlist and technical records, mixed usernames, podcast, video, audiobook, ambiguous candidates, masking, CSV formula guarding and reduced JSON round-trip. It checks the worker entry point in a VM and a static list of network calls. The static check is not a privacy audit.
- 100,000 generated events and 2,100 track names passed normalization, indexing and aggregate assertions. The measured engine run was approximately 2–3 seconds on the build machine. This is not an end-to-end phone benchmark.
- Chrome browser checks with synthetic data included desktop navigation, all 17 destinations, a 390 px and 800 px responsive preview, dark and light mode, global year selection, layout ordering, track details and matching history. A demo comparison yielded 14 shared tracks, two playlists merged into 15 unique tracks and a quiz question rendered. Monthly replay advanced, and Time capsule correctly selected April 1–30, 2024.
- A browser import of both fixtures reported one duplicate and one likely overlap. Browser queries confirmed the expected original title and year. CSV, reduced JSON, 1080 × 1350 PNG and single-page and six-page PDFs downloaded. Both PDFs were independently opened and all pages rendered with a PDF reader.

## Further verification needed

Real Spotify packages with consent, browser matrix including Safari and Firefox, physical low-memory Android/iOS devices, accessibility testing with assistive technology, IndexedDB retention and failure recovery across origins, long sessions, and independent security review. No assurance of compatibility with every export schema. The hosted wrapper may handle authentication and logging separately.

## Remaining scope

- Technical logs have a sampled field inventory. There is no validated headset, battery, interruption or volume decoder. Search, payment and advertising data are inventoried at category and field level only.
- No global listener rankings, built-in streaming, external popularity, genres, BPM or mood enrichment. The visual thumbnails are generated from names. The artist network is a 2D transition graph.
- Ask Audexify uses supported local patterns and may misunderstand unexpected phrasing. Check the displayed evidence. There is no generative language model. For precision use Research mode.
- No installed PWA or cloud sync. The app starts on a welcome page. Account categories and coverage dates describe only imported records.
- Large ZIPs and high playlist counts can still consume substantial memory. Decompression and initial normalization run in a worker, while rendering, interactive aggregations and PDF generation still use the main thread. Some tables, charts, sample inventories and summaries show limited or sampled results. Rankings and history have pagination.
- Micro-interactions depend on browser support and reduced motion. Native date/select behavior varies. No exact visual parity claim for every effect in the reference. The quiz and bingo cover a subset of the proposed arcade. A release licence remains the owner's choice.


Run node tests/recap.mjs with @napi-rs/canvas to verify annual filtering, story masks, record rotation, text layout and reset. Run python tests/seo.py after building and python tests/seo.py --live after deploying. The checks confirm the public token and metadata, not account ownership or search position.
