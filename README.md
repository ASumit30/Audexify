# Audexify

A standalone listening archive and analysis workspace for downloaded Spotify JSON and ZIP packages. This is an independent project. It has no API credentials, analytics backend or music playback service.

## Run

Open dist/index.html in a current browser with JavaScript enabled. The separate Audexify.html download is the same file. Use a real browser instead of an email or file manager preview. Start with the marked synthetic workspace or choose Import data. On a phone use More for the full menu. Ctrl/Cmd + K searches the current selection and all pages.

If you prefer localhost, run `python -m http.server 8080 --bind 127.0.0.1 --directory dist` and open http://127.0.0.1:8080/. Stop the server with Ctrl+C. A static host only needs the contents of dist. Serve over HTTPS and disable analytics, third-party injection and script rewriting. The standalone file is the simplest offline option. There is no service worker.

## Build and verify

Use Node.js 24. No package install or network connection is required.

```sh
node build.mjs
node tests/test.mjs
```

The build assembles the source, runs syntax checks, embeds Inter subsets and the importer worker, and writes a single portable HTML document. Source files share one lexical scope in the order listed in build.mjs. Edit the source files and rebuild, as changes made directly to dist are overwritten.

| Source | Purpose |
| --- | --- |
| src/app.html, style.css, ui.js | Document, themes, responsive navigation, dialogs, controls and render state |
| src/zip.js, normalize.js, engine.js | Bounded ZIP reading, schema adaptation, reconciliation, grouping, metrics and rule-based questions |
| src/demo.js | Generated listening events, seeded with a small catalogue of song names |
| src/charts.js, explore.js | Canvas artwork, SVG trends, rankings, profiles, dashboard, history and memories |
| src/insights.js, research.js | Sessions, shifts, discovery, personal charts, artist graph and custom analysis |
| src/tools.js | Library, playlists, devices, data privacy, comparisons, questions and games |
| src/studio.js, pdf.js | Canvas designs and local PDF encoder |
| src/workspace.js, events.js | File handling, export, IndexedDB, worker lifecycle, application actions |
| assets/ | Locally bundled Inter fonts and SIL Open Font License |
| tests/ | Synthetic overlap fixtures and an executable suite against the compiled code |

## First use and coverage

1. The help button opens a guide. The external account link opens Spotify only when clicked. Request your available history, account and technical packages there. Keep downloaded archives private.
2. Import a ZIP or multiple JSON files for one listener. A new import replaces active history, playlist drafts, scores and memories. Save a snapshot first if needed. Use Merge files for additional packages from that same listener. Known multiple usernames within one batch are rejected. When usernames are absent or imports happen across batches, the app cannot verify ownership.
3. Review Data centre for counts, date coverage, warnings and missing fields. A backup of reduced JSON can be reimported as history. A daily aggregate cannot reconstruct individual plays.
4. Explore a track, save a favourite, open its event list or create a focused recap. Change the date range before opening a page to carry the selection across. Relative dates use the last recorded day. Use the calendar-day picker in Time machine for birthdays.
5. Music DNA uses qualified event counts for spikes and time shares for artist shifts. Select a personal chart period and open Time capsule. Research mode runs combined filters, groups rows and exports aggregate JSON or matching CSV. Query filters are included in the aggregate export, which may reveal search text.
6. Use Compare for separately consenting listeners. Only the primary profile is eligible for snapshot storage. Shared songs require the same normalized title and credited artist across the group. Percent overlap is intersection over union. Recording versions may be conflated by this social matching rule.
7. In Creative studio choose a template, format and palette. The group template requires at least one additional listener. Save PNG or PDF, or export the recap book. PDF pages contain raster artwork. Additional print actions use the browser print dialog. Inspect names, dates, custom text and thumbnails before sharing.
8. Settings can take one manual IndexedDB snapshot, including preferences and memories. It is unencrypted, tied to the browser origin, may be inaccessible on file URLs or in private browsing, and may be evicted. Changes after the save are not automatic. Restore explicitly. Clear all removes active data and attempts to erase that snapshot. Original files, browser downloads and copies on other devices remain.

## Data contract and assumptions

Extended playback fields and basic endTime / msPlayed records are recognized, along with common episode, video, audiobook and reduced SONAR schemas. Library and playlist support targets YourLibrary, saved tracks and playlist item structures. Album and artist lists and saved dates depend on fields supplied. Other JSON is classified heuristically. ZIP entries use stored or deflate compression and CRC checks. Limits per selection are 160 MB per JSON, 350 MB total uncompressed JSON, up to 5,000 entries per ZIP and a 350 MB input file ceiling. Encrypted, split and ZIP64 archives are unsupported. Extract JSON first if DecompressionStream deflate-raw is unavailable. Large imports may require a desktop browser.

Time is recorded milliseconds, including partial or overlapping playback. Qualified plays require at least 30 seconds and are an app metric. Dates group by recorded end, with offset-free supported timestamps interpreted as UTC. A session allows a gap up to 30 minutes from the previous end to the estimated next start. Listening time in a session excludes the gap. Music rankings use URI and fall back to credited artist plus title. Different credited artists on a compilation may split its album. Some zero-duration records can still appear in event rankings. Flag rates use only known booleans. Completion uses at least 90% of a supplied positive duration in milliseconds.

Exact duplicates share timestamp, duration, media and recording identity. Basic entries matching one detailed row on UTC minute, duration, title, artist and media are treated as probable overlaps. Multiple candidates are retained and flagged. This cannot guarantee perfect historical reconstruction, particularly with repeated short events. Comparisons of snapshots use exact signatures. A silent period may reflect missing coverage.

Artist diversity is normalized Shannon entropy. Monthly era boundaries use total variation distance of at least 0.33 between artist time shares in successive eligible months, each with 15 or more records. A spike exceeds or equals twice the other active months' average, with at least four active months and five plays at peak. A comeback requires a 90-day gap. The graveyard uses three plays and 180 days absent from selected music. Personal charts use recorded time, active periods only. The forecast is an illustrative recent mean and standard deviation, not a calibrated prediction. Research correlations use days with records and require at least seven days with variation.

## Privacy and scope

The application uses no network analysis calls. Its content security policy blocks outbound connections and permits inline application code, local fonts, data images and a blob worker. Opening a hosted page still contacts that site's host. For stronger isolation open the standalone file offline. Browser extensions, a modified host, shared profiles and device-level access are outside the app's protection.

Raw account values are not preserved for a detailed account viewer. Field names are sampled, and sensitivity rules may miss unusual keys or label harmless ones. Raw platform strings are reduced to families. Technical log values are not interpreted as volume, battery measurements or device identities. Reduced exports omit account fields and device metadata but remain identifying. Redaction codes are pseudonyms. Even daily totals can be sensitive.

Open tests and known limits are recorded in TESTING.md. Original application code has no new redistribution licence assigned. Inter is supplied under the included SIL OFL.

