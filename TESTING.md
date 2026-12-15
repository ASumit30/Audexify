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
