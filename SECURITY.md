# Security reporting

Please [contact the maintainer privately](https://www.instagram.com/asumit_30/) to arrange a private report. Include the affected feature, browser and approximate time. Use synthetic examples. Do not share listening histories, passwords, tokens, screenshots of personal data or full OAuth URLs. Do not post sensitive details in public issues.

## Maintainer response

1. Identify the affected release and stop further exposure. Reproduce using synthetic data only. For a broken deployment, follow the [rollback procedure](OPERATIONS.md#roll-back-a-bad-deployment).
2. For a real credential leak, revoke or rotate it at its issuer immediately, replace it in authorized environments and check use logs. Removing it from the latest commit alone is insufficient. Coordinate any required history cleanup with collaborators. Review who might be affected and applicable notification duties.
3. Keep private credentials out of this static build. The public Spotify client ID and Google verification tag are meant to be visible. The browser uses PKCE. Never embed a Spotify client secret, long-lived token or a Vercel credential in the site.
4. Add a regression test, verify the candidate on staging and recheck production. Document the resolution without exposing listener data.

The pattern check in `tests/secrets.mjs` covers common credentials in tracked text and reachable Git blobs. It cannot prove the absence of secrets, inspect every binary format or cover third-party system logs. Review changes before pushing. Routine automated checks do not constitute an independent security assessment.
