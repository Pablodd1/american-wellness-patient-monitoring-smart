# Agent capabilities and Jev monitoring

## Installed

Thirteen upstream skills are vendored in `.agents/skills/`; `skills-lock.json` records their source hashes. The Windows installer copied them rather than creating symlinks. Skills are instructions, not proof of a security review, an authenticated CodeRabbit account or a Vercel deployment. New skills become discoverable by agents on the next turn/session.

TypeSafe SDK 0.6.0 is a development-only dependency. It is imported only by the Node monitoring script, never the patient interface. Existing clinical requirements in AGENTS.md remain intact.

## Run and configure

Run `npm run monitor`. BASE_URL defaults to the private demo. Set JEV_ENABLED=true and supply a rotated TYPESAFE_API_KEY securely in the shell or GitHub repository secrets to request Jev enrichment; by default the monitor runs deterministic heuristics. The default model is `jev-1.13.0`; set repository variable JEV_MODEL to a vendor-supported ID if your account does not accept that version. No model availability or latency claim has been verified. SDK errors are summarized without printing credentials or response bodies.

The GitHub workflow runs on main/master pushes, manual dispatch and every six hours at minute 17 UTC. GitHub scheduling is best-effort, not a clinical alert SLA. Actions have read-only repository permissions and pinned action revisions. Reports expire after seven days. The existing application-check workflow retains build gates.

Secrets: TYPESAFE_API_KEY; optionally RESEND_API_KEY and NOTIFICATION_EMAIL, or NOTIFICATION_WEBHOOK. Variables: BASE_URL, JEV_MODEL, NOTIFICATION_FROM (verified Resend sender) and JEV_NOTIFY. Set JEV_NOTIFY=true only after the recipient/destination is configured and authorized. No notification credentials or recipient were supplied; no test email/webhook was sent. A pasted API key must be rotated; it was not persisted.

## Scope and limitations

Checks cover homepage, /testing, unauthenticated /api/test-case rejection and the vision manifest. Requested storefront routes (/categories, /products, /contact) and SEO files (/sitemap.xml, /robots.txt) are probed but marked not configured when they return 404. This private clinical app must not acquire public patient sitemaps for SEO.

Redirects and sign-in screens are blocked coverage, not a healthy application result. A 401 at the API only proves unauthenticated access was denied somewhere in the serving stack. No authentication bypass is created. An authenticated synthetic monitoring identity or a deliberately designed health endpoint is still needed for deeper coverage.

The monitor never sends page contents, cookies, raw exceptions, query strings or patient records to Jev/notifications. Only predefined routes, numeric status/timing and fixed classification labels are exported. Jev is advisory; it cannot override deterministic failures. No medical alerts, browser actions, accessibility measurement, Core Web Vitals, device connectivity or clinician workflow is tested by this script.

Exit 0: configured required HTTP checks passed. Exit 1: route/notification/execution error. Exit 2: authentication-blocked coverage or Jev fallback after provider failure. Skipped routes remain explicit. Monitor failures must not be changed to success merely to make CI green.

## Verification

- All 13 requested skill folders and lock entries verified.
- Focused tests cover auth walls, HTTP errors, missing-key fallback, data minimization, notification failure, Jev request/response contract and AI inability to suppress outage facts.
- Production unauthenticated check: 0 HTTP errors, 8 blocked checks. This is not an all-clear.
- Build succeeds but emits existing plugin-timing and route-classification advisories. Test runtime may emit Node experimental SQLite notice. Zero-warning acceptance is not met.
- CodeRabbit CLI was not discoverable; no CodeRabbit review ran. Install/authenticate through the vendor workflow before requiring its result.
- Live Jev model execution, notifications and authenticated production coverage remain unverified.

Dependency audit against registry.npmjs.org: 11 advisories (2 high, 9 moderate) in existing toolchain dependencies. The configured npm mirror lacks an audit endpoint; the official registry was used explicitly. No blind audit-fix or breaking downgrade was applied. Security-clean acceptance remains unmet.

Vendored skill text received whitespace-only normalization for the pre-commit diff gate; lockfile hashes identify the upstream source, not the locally normalized bytes.

## Technical operations panel — October 1, 2026

Provider workspace > System health now checks the authenticated API/database and displays account-scoped technical incidents. Camera permission/start failures, unusable/stale tracking and failed assessment writes report only allowlisted codes. Recovery resolves the matching incident; duplicate reports within 60 seconds do not increase the count. The panel provides separate simulation controls for failure and recovery. It does not send notifications or provide production staff authorization.

GET /api/health verifies the incident table is reachable. GET/POST /api/system-events require platform identity; writes also require same origin, JSON and a strict payload allowlist. Incident rows are filtered to seven days and older rows removed on the next write. No patient identifiers, recordings, measurements or transcripts are accepted. These aggregates are not an immutable clinical audit trail.

The HTTP monitor now checks the health response contract. The private platform authentication boundary still blocks unauthenticated GitHub checks; this endpoint does not bypass authentication. A supported authenticated monitoring identity remains necessary for external coverage.

Verification: lint, TypeScript, 85 local tests and production build passed. Five local tests belong to existing uncommitted Tenovi work, excluded from this change. New tests cover identity/origin validation, extra-field rejection, duplicate suppression, recovery, account/simulation isolation, retention and database failure. Existing build advisories remain.
