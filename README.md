<div align="center">

<img src="assets/brand/wave.svg" alt="Audexify logo" width="88" height="88" />

# Audexify

**Your music. Decoded.**

A privacy-first listening archive and music intelligence workspace.

`v3.2` · `Local-first` · `Spotify history` · `No build dependencies`

[**Open Audexify**](https://www.audexify.in/) · [Quick start](#run) · [Operations](OPERATIONS.md) · [Development history](DEVELOPMENT_HISTORY.md) · [Privacy](#privacy-and-scope)

</div>

---

## Discover your listening identity

Audexify turns downloaded Spotify JSON and ZIP packages into a personal listening archive, interactive analytics and creative recaps. Explore your history in your browser without connecting a Spotify account. An optional Spotify Web API player is available for invited accounts.

| Experience | What you can explore |
| :--- | :--- |
| **Listening analytics** | Top tracks and artists, trends, sessions, listening patterns and personal charts. |
| **Music DNA & discovery** | Artist networks, musical eras, rediscovery and local music search. |
| **Your year in sound** | A personalised year-in-review based on imported listening history. |
| **Creative Studio** | Customisable designs, layers, artwork, slides and supported image, PDF and video exports. |
| **Story** | Six illustrated chapters with local Canvas artwork and customisable exports. |
| **Compare & research** | Compare listening periods or consenting listeners; filter and export results. |
| **Optional Spotify player** | Search, playback, artwork, queues and private playlists for eligible invited accounts. |

## Get started in three steps

1. Request your Spotify Extended streaming history using the welcome guide.
2. Open Audexify and import the downloaded ZIP or JSON files.
3. Explore your analytics, build a recap or experiment with the synthetic demo.

> **Privacy by design.** Local analysis does not require Spotify sign-in. Imported history is processed in the browser. Optional Spotify features have separate network and authorization requirements; see [Privacy and scope](#privacy-and-scope) for limitations.

## Project links

| Resource | Location |
| :--- | :--- |
| Production website | [www.audexify.in](https://www.audexify.in/) |
| Short domain | [audexify.in](https://audexify.in/) — redirects to www |
| Development milestones | [DEVELOPMENT_HISTORY.md](DEVELOPMENT_HISTORY.md) |
| Testing and known limits | [TESTING.md](TESTING.md) |

Audexify is an independent project and is not affiliated with or endorsed by Spotify.

---

## Documentation

[Run locally](#run) · [Build and verify](#build-and-verify) · [Creative tools](#public-site-and-creative-tools) · [3.2 changes](#32-changes) · [3.1 changes](#31-changes) · [Existing features](#existing-features) · [Spotify setup](#optional-spotify-setup) · [First use](#first-use-and-coverage) · [Data contract](#data-contract-and-assumptions) · [Privacy](#privacy-and-scope)

## Operations and recovery

- [Privacy policy](https://www.audexify.in/privacy) · [Terms of use](https://www.audexify.in/terms) · [Report a security issue privately](SECURITY.md)
- [Build checks](https://github.com/ASumit30/Audexify/actions/workflows/ci.yml) · [Production availability](https://github.com/ASumit30/Audexify/actions/workflows/availability.yml) · [Release, restore and rollback guide](OPERATIONS.md)
- **Settings → Back up history** exports the entire listening history as unencrypted JSON, even with filters applied. Restore it through **Upload Spotify data**. Keep original archives for fields omitted from the backup. **Save snapshot** also keeps local preferences, notes and queues in this browser.
- **Settings → Clear all data** removes the current workspace and saved snapshot. Close other tabs and remove downloaded copies separately. **View diagnostics** shows timings and error counts in this tab only.

## Run

For a portable copy, download [dist/offline.html](dist/offline.html) and open it in a current browser with JavaScript enabled. Use a real browser instead of an email or file manager preview. Use the welcome guide to request Extended streaming history from Spotify. Upload reads files locally. Explore demo generates a synthetic workspace only on request. On a phone use More for the full menu. Ctrl/Cmd + K searches the current selection and all pages.

If you prefer localhost, run `python -m http.server 8080 --bind 127.0.0.1 --directory dist` and open http://127.0.0.1:8080/. Stop the server with Ctrl+C. For Spotify, serve dist over HTTPS with clean paths for /player and /callback. The local Python server above is for offline features. Serve over HTTPS and disable analytics, third-party injection and script rewriting. The standalone file is the simplest offline option. There is no service worker.

## Build and verify

Use Node.js 24. The build and core checks need no package installation or network connection. Additional browser, accessibility and rendering checks use the isolated lockfile in tests/. See [Operations](OPERATIONS.md) for the complete commands.

```sh
node build.mjs
node tests/test.mjs
node tests/player.mjs
node tests/guards.mjs
```

The build checks JavaScript syntax and writes a hosted homepage, landing script, workspace code and styles, self-hosted Inter fonts, player and callback documents, and the separate single-file offline edition. Both editions embed the local importer worker. Source files share one lexical scope in the order listed in build.mjs. Edit the source files and rebuild, as changes made directly to dist are overwritten.

| Source | Purpose |
| --- | --- |
| src/boot.js, landing.js, disc.js, texture.js | Hosted activation, shared interactions, WebGL light and original procedural artwork |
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

## Public site and creative tools

- The production homepage is https://www.audexify.in/. The build renders the public introduction, guide and feature copy from the same template that runs in a browser. Only this URL is in the sitemap. The previous Vercel address remains available during migration; saved local workspaces are origin-specific and do not transfer automatically. Export any needed data before switching hosts. Google can crawl the player and callback to read their noindex directives. Workspace data lives in the browser and never becomes a public page.
- The token in src/app.html is a public Google verification tag. Keep it after verification. If the domain changes, update the canonical URL, schema, social tags, robots file, sitemap, deployment checks and the Spotify redirect.
- Run python tests/seo.py on the build and add --live to verify the deployed HTML, assets and headers. The brand icons and link artwork ship in assets/brand. Run node brand.mjs with @napi-rs/canvas installed to rebuild them from the site mark.
- Choose a year on Home to play Your year in sound. Rankings use recorded listening time. Repeat play counts use the 30-second threshold. New tracks are compared with earlier imported years only. Comparisons use each year's available dates. This independent recap does not reproduce Spotify's rankings.
- Studio has Design, Layers, Motion and Export tabs. Edit headings, colours, order and visibility for recap slides. The recap uses portrait output. Design edits are temporary. Changing recap year or resetting the workspace clears chapter edits. The layer stack is shared across templates until cleared.
- Record movement is rendered separately from stationary type. The default duration is four seconds per slide. Choose a transition and speed in Motion. The player respects reduced motion by starting paused.

## 3.2 changes

- The hosted homepage displays the existing holographic CD from two responsive renders of the original canvas artwork. Spin and tilt stay interactive. WebGL starts on a lighting change on supported desktops. The standalone edition retains the original local renderer.
- The first workspace action loads the full styles and code. A failed load can be retried. Standalone use requires only `dist/offline.html`. Keep the entire `dist` directory together for hosting.
- Imports now compute initial rankings in the worker, validate ZIP boundaries and discard incomplete entries. Studio draws templates near the visible strip. Paused recaps stop scheduling frames.
- Each view has a main landmark. Dialog headings, navigation, screen-reader labels, keyboard focus and reduced motion have dedicated checks. Player requests bypass browser caches. Expiry and disconnect cancel requests and clear the local player state.
- In three paired local Lighthouse runs per profile, median performance went from 72 to 100 mobile and 81 to 100 desktop. Median blocking time fell from 1,728 ms and 451 ms to 0 ms. Accessibility reached 100. The CD increased desktop transfer size and LCP rose slightly. [Measurements and test scope](TESTING.md) include the local robots.txt audit limitation.

## 3.1 changes

- On Home, try “weekday evenings”, “Surprise me” or “Rediscover”. The random mix draws up to 15 tracks. Rediscover requires three qualified plays and 90 days of absence relative to the selected period’s last event. Press Enter to add the set to the local playlist. Choosing Search on Spotify copies the text into the separate player where you can review and submit it.
- The default workspace includes an hourly chart, records, story and mix shortcuts. Compare periods in Compare or Analytics. The two dates on each side are inclusive and refer to the full import. Queue up to 25 songs per column ranked by time. Listener comparisons also offer a shared queue.
- Open Story for six illustrated chapters. The scenes use local Canvas drawing, parallax and a reduced-motion mode. Use Customise & export to select a chapter, change type, palette and format, or download the six PNGs in a ZIP. Story video records six silent chapters in supported browsers. Keep the tab visible. The scene artwork and code are original.
- In Studio, Layers adds local images, stickers and text with drag positioning, size, opacity and text colour. The current preview, single-card downloads, motion clip and all six Kyoto slides use these layers. Top 10 slides use their own layout. Masks apply to generated content only. Review custom text and photos separately. Uploaded covers and layers are session-only. Clear layers to remove them before making another design.
- On a track, use Album art after connecting. Only the selected track ID goes to Spotify when available. Otherwise a title and artist query supplies choices for manual matching. A selected match can link a track without an ID to the Spotify playlist review. Live playback appears on Home when enabled. Spotify images are excluded from Studio outputs.

## Existing features

- Guided entry, optical disc with an optional WebGL highlight, original ambient sound off by default, and Calm / Immersive / Reduced motion.
- Minimal home with swipe navigation, a separate Nerd Mode, a scrollable month journey (most recent 120 active months) and a zoomable artist network.
- Press Ctrl/Cmd + K. Try “queue Charli songs”, “my late night music”, “on repeat” or “top 5 songs in 2025”. Review matches before using them. Matching uses local words, typos, time filters and same-artist suggestions. Mood phrases are only time-of-day shortcuts. Named queues can be included in a manually saved snapshot. The unsaved active queue is session-only.
- Studio defaults to 1080 × 1920. Choose from up to 28 designs including a queue cover and a group design. Full-size PNG, JPEG slide ZIP, PDF, native sharing when supported and silent MP4 or WebM clips. Browser codecs vary. Review hidden fields and free text before sharing.
- Code in src/disc.js, experience.js, v2.css, queue.js and editions.js adds the v2 interface. src/bridge.js, player.html, player.js and callback.html implement the optional connection.

## Optional Spotify setup

1. Vercel runs node build.mjs and the core checks, then serves dist with clean URLs. Register https://www.audexify.in/callback exactly in Spotify for Developers. Keep https://audexify-five.vercel.app/callback while the legacy deployment remains available. The player derives the redirect URI from the current origin. For another host use its exact HTTPS origin plus /callback and set VITE_SPOTIFY_CLIENT_ID at build time to your public client ID. Never set a client secret or Soloist key. The default public client ID belongs to this project.
2. Use an invited account on the Personal tier. Open Connect Spotify, select permissions and complete authorization in the pop-up. This uses PKCE, a fresh state and a same-origin BroadcastChannel. The original tab must stay open. Sign in again after expiry or reload. No refresh token is saved. Disconnect removes the player. Revoke access separately at https://www.spotify.com/account/apps/.
3. The separate player displays playback and artwork, supports search, library browsing, active-device controls, queueing and private playlist creation for permitted accounts. Playback controls require an eligible Premium account and active device. Local demo IDs are never sent. A batch sends up to 25 tracks per queue action. A partial write can leave a playlist or tracks in Spotify. Verify there before retrying.
4. For public rollout, review Spotify's current developer terms and access tier. Keep API content separate from metrics, games, generated images, exports and model training. No public API approval is implied.

## First use and coverage

1. Use How it works on the welcome page to open the guide. The external account link opens Spotify only when clicked. Request your available history, account and technical packages there. Keep downloaded archives private.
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

The archive makes no network analysis calls. Its content security policy blocks fetch and socket connections. The hosted homepage runs scripts and fonts only from its own origin. The offline file embeds both. Each permits local images, Spotify artwork and a blob worker. Opening a hosted page still contacts the host. Only after choosing Spotify does the archive load a same-origin player frame, with its own policy allowing Spotify API, token and artwork hosts. The iframe separates code paths but shares the site origin. Signed-in playback refreshes every 20 seconds in the foreground, even when minimised. Catalogue searches and deliberately submitted track identifiers go to Spotify. The archive receives a colour, track details for the playback strip and requested artwork matches. The player holds the access token in memory until expiry, reload or disconnect. Hiding controls keeps the connection active. Displaying remote covers loads images from i.scdn.co. Disconnect clears remote matches. For stronger isolation open the standalone file offline. Browser extensions, a modified host, shared profiles and device-level access are outside the app's protection.

Raw account values are not preserved for a detailed account viewer. Field names are sampled, and sensitivity rules may miss unusual keys or label harmless ones. Raw platform strings are reduced to families. Technical log values are not interpreted as volume, battery measurements or device identities. Reduced exports omit account fields and device metadata but remain identifying. Redaction codes are pseudonyms. Even daily totals can be sensitive.

Open tests and known limits are recorded in TESTING.md. Original application code has no new redistribution licence assigned. Inter is supplied under the included SIL OFL.

---

<div align="center">

**Audexify** · Explore the music that shaped you.

[Open Audexify](https://www.audexify.in/) · [Development history](DEVELOPMENT_HISTORY.md) · [Back to top](#audexify)

</div>
