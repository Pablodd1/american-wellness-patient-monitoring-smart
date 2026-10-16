# HTTP monitoring

Scheduled monitoring verifies HTTP contracts. It does not verify clinical workflows,
connected vendors, browser behavior or compliance. Authentication stays enabled.

## Private production access

Set these GitHub Actions secrets only for the configured production origin:

- `SITES_SERVICE_TOKEN`: the Sites service-access credential. The monitor sends it
  as `OAI-Sites-Authorization: Bearer ...`. It passes the platform wall but does
  not impersonate a user or provide a user identity.
- `MONITOR_SESSION_COOKIE`: a valid signed-in, authorized synthetic test-account
  session cookie. It is needed for the existing identity-protected health and
  application routes. Keep it secret and renew it when the session expires.

The guard check sends the platform credential but deliberately omits the session.
A 401 counts as an application guard pass only after another application contract
passes. A platform-wide 401 is blocked coverage, never an auth-guard pass.
Credentials are pinned to `MONITOR_AUTH_ORIGIN`, which defaults to the current
production Site. Set this repository variable explicitly when changing origins.
Redirects are never followed. Never supply fabricated identity headers.

Without authorized access, the report remains blocked. The script exits 2, while
GitHub Actions records a warning and an **Application health: UNVERIFIED** summary.
A successful workflow in this case means the monitor executed, not that application
health passed. Actual route, network, content, database and notification failures
remain exit 1 and fail the workflow. Artifacts preserve sanitized evidence.
PR runs test the monitor without contacting production or loading credentials.

## Optional TypeSafe classification

`JEV_ENABLED` defaults to false. Heuristic mode is an intentional, valid mode and
requires no TypeSafe credential. To explicitly request vendor enrichment, set the
repository variable `JEV_ENABLED=true`, secret `TYPESAFE_API_KEY` and a verified
`JEV_MODEL` value. Missing credentials or vendor failures are reported as blocked
requested enrichment. Model output never overrides deterministic route failures.
Only sanitized HTTP check results go to the vendor; no response bodies or sessions.

## Validation

Run `node --test tests/jev-audit.test.mjs`, then `npm run lint`,
`npm run typecheck`, `npm test` and `npm run build`.
Deployment is separate from this workflow. Merging a monitor change does not
publish a new Site version or provision GitHub secrets.

The default monitoring model is pinned to `jev-1.13.0` (official stable release checked October 16, 2026). `JEV_MODEL` can override the HTTP monitor; the separate note-evaluation pilot keeps its own pinned contract. See JEV-NOTE-PILOT.md.
