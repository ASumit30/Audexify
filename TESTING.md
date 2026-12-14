# Audexify verification and release notes

## Change from SONAR v1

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
- No global listener rankings, streaming or live playlist writes, external popularity, artwork, genres, BPM or mood enrichment. The visual thumbnails are generated from names. The artist network is a 2D transition graph.
- Ask Audexify uses supported local patterns and may misunderstand unexpected phrasing. Check the displayed evidence. There is no generative language model. For precision use Research mode.
- No installed PWA, cloud sync or separate marketing landing page. The app opens on the marked synthetic dashboard. Account categories and coverage dates describe only imported records.
- Large ZIPs and high playlist counts can still consume substantial memory. Decompression and initial normalization run in a worker, while rendering, interactive aggregations and PDF generation still use the main thread. Some tables, charts, sample inventories and summaries show limited or sampled results. Rankings and history have pagination.
- Micro-interactions depend on browser support and reduced motion. Native date/select behavior varies. No exact visual parity claim for every effect in the reference. The quiz and bingo cover a subset of the proposed arcade. A release licence remains the owner's choice.

