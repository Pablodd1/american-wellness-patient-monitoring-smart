# Tenovi blood-pressure integration — staged, September 21, 2026

User-selected BP vendor: Tenovi. Keep the active demonstration unchanged during current testing.

Implemented locally: synthetic-only BP/pulse decoder, trusted device/patient matching, separate metric events, stable event/group keys, numeric/unit validation, explicit estimated timestamps. No pulse is invented when only BP arrives. This module is not imported into the live app and is not a webhook endpoint.

Verified vendor contract:
- https://docs.tenovi.com/hwi-api/webhooks/measurement-webhooks/
- https://docs.tenovi.com/hwi-api/webhooks/webhooks-overview/
- https://docs.tenovi.com/devices/tenovi-bpm/
- https://docs.tenovi.com/hwi-api/measurement-data/

Connection path: BPM -> Tenovi gateway -> Tenovi cloud -> authenticated server webhook -> durable event inbox -> decoder -> patient observations -> clinician review.

Remaining before activation:
1. Obtain Tenovi client account/domain and test device/gateway assignment. Configure secrets through secure server-side settings, never chat or browser bundles.
2. Configure required header authentication over HTTPS. Vendor docs describe configurable header authentication; do not claim an HMAC signature without an agreed specification.
3. Deploy a dedicated ingestion endpoint reachable by Tenovi. The owner-private demo login cannot serve as Tenovi webhook authentication. Keep clinical records protected separately.
4. Persist verified requests before acknowledgment, with size limits and unique event keys. Preserve payload hash; quarantine conflicting values with the same key. Keys in the staged decoder do not implement persistent deduplication or replay protection.
5. Use dated organization/device/patient assignments to handle delayed readings and reassignments. Quarantine unknown devices and estimated/future timestamps for review. Preserve other metrics separately rather than dropping an entire mixed production batch; staged decoder deliberately rejects unsupported metrics.
6. Test retries, separate/array delivery, delayed/out-of-order uploads, duplicates, reassignment and paginated reconciliation against the vendor sandbox. Do not acknowledge rejected events as successfully processed.
7. Connect BP/pulse trends and transmission status to the clinician dashboard, with approved threshold and escalation policies. No billing qualification is inferred.
8. Before real patient data, establish applicable BAAs, approved hosting/access/audit/retention controls and exact device qualification. No procurement, billing or clinical approval is implied.

The old Withings fixtures remain unchanged in the currently tested demo. No external requests or webhook configuration have been performed.
