# Audexify — Development History

This register records selected development and publication milestones for Audexify, an independent, privacy-first personal music intelligence platform. It is maintained as a public-safe project history, not a complete evidence archive or a legal determination of ownership.

## Milestones

Dates use Indian Standard Time (UTC+05:30). Entries are recorded retrospectively where indicated; repository commit and deployment histories remain the primary technical records.

| Date | Milestone | Status / evidence basis |
| --- | --- | --- |
| 2026-12-14 | Product development and Audexify 3.0 planning, including music analytics, creative tools and a year-in-review experience. | Project planning record; not a claim of the initial creation date. |
| 2026-12-15 | Production website available at https://audexify-five.vercel.app/. | Existing production deployment and repository documentation. |
| 2026-12-15 | Google Search Console ownership verification completed for the production URL; sitemap submitted and live URL inspection passed. | Project owner's recorded confirmations. |
| 2026-12-15 | Homepage indexing requested. | Request accepted; actual Google indexing and search ranking not confirmed. |
| 2026-12-15 | Custom domain audexify.in registered. | Registration receipt retained privately; original billing documents are not published. |
| 2026-12-15 | Custom domain added to Vercel. | Initial configuration recorded by the project owner; subsequent validation is recorded below. |
| 2026-12-15 | Audexify 3.1 documented in the repository. | README describes local Spotify history import, analytics, creative Studio, year-in-review tools and optional Spotify player integration. This entry records the documented state, not a verified release date. |
| 2026-12-15 | Custom domain DNS configured and Vercel validation completed. | Project owner supplied successful Vercel configuration and browser HTTPS confirmation. |
| 2026-12-15 | Custom-domain HTTPS launch and optional Spotify connection tested. | Project owner confirmed secure connection and successful authorization and playlist retrieval; full application testing and global availability are not established. |
| 2026-12-15 | Canonical domain migration prepared in source and generated site files. | SEO metadata, sitemap, robots directives, hosted-site link, validation target and documentation updated to www.audexify.in; production deployment verification pending. |
| 2026-12-15 | Domain migration baseline | Commit [e41b7ee](https://github.com/ASumit30/Audexify/commit/e41b7ee6c64f6c547fb95fc8fd1a886d97ae7a62) rebuilt byte for byte. The canonical and legacy homepages responded over HTTPS. |
| 2026-12-15 | Audexify 3.2 performance, accessibility and stability update | Split the hosted landing page and workspace, retained a portable offline build, pre-rendered the CD surface, moved initial rankings to the importer worker and tightened ZIP and Spotify session handling. |
| 2026-12-15 | 3.2 regression checks and lab measurements | Three paired local runs per profile. Median mobile and desktop blocking time fell from 1,728 and 451 ms to 0 ms. Browser checks covered four widths and a synthetic archive. See [test notes](TESTING.md) for the complete figures, tradeoffs and scope. |
| 2026-12-15 | 3.2 production checks | Vercel reported success for [02d5219](https://github.com/ASumit30/Audexify/commit/02d5219b9d4d230440aa8e54097f603b26312fbd). Both origins served the tested homepage. The apex redirected to www. Both player and callback pairs responded with noindex and private, no-store. The live SEO and asset suite passed. |

## Project references

- Source repository: https://github.com/ASumit30/Audexify
- Canonical production website: https://www.audexify.in/
- Short domain: https://audexify.in/ (redirects to www)
- Legacy deployment: https://audexify-five.vercel.app/ (retained during migration)
- Technical details and build instructions: [README.md](README.md)

## Pending milestones

- Verify the updated production deployment, HTTPS and canonical responses externally.
- Complete broader feature testing and confirm local workspace export/import across origins where needed.
- Verify the custom domain in Google Search Console, submit its sitemap and request indexing.
- Confirm indexing and consider a permanent legacy-domain redirect only after compatibility and workspace migration are addressed.

## Evidence and privacy policy

Keep original registrar receipts, identity verification documents, deployment exports, private planning records and other sensitive evidence in a separate access-controlled archive. Never commit personal addresses, phone numbers, account identifiers, payment details, private user data, credentials, access tokens, environment files or unredacted screenshots to this public repository.

Record future milestones with their actual dates, status and a public-safe source reference (such as a commit, release or public announcement). Distinguish completed work from planned or unverified work. Do not rewrite historical dates to imply earlier publication. This document is supporting provenance, not proof of exclusive trademark or domain rights.
