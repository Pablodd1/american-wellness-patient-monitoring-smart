# Clinical explanation and provider analytics

Updated About the service and clinician tools with a referenced physician-first framework, daily reporting domains, current feature boundaries and interpretation rules. Sources: NINDS spinocerebellar ataxias, RehabMeasures SARA, CDC telehealth STEADI; checked September 18, 2026. Ataxia subtype is not inferred and the checklist is not a validated clinical scale.

Added six past-24-hour report categories with explicit missing values. New/worse concerns or uncertainty hold camera practice for review. Recorded reports retain respondent and session timestamp and are included in existing session export and clinician details. Overlapping reports are not incident counts. This remains a synthetic-patient, page-memory demo with no clinic notifications.

Added a report timeline, accepted/excluded frame bars per attempt, source/quality summary, explicit clinical-trend unknown state, and paired baseline/follow-up bars only for comparisons passing existing method/unit/setup/quality rules. No health or recovery score is generated.

Validation: 44 unit tests plus lint/typecheck/build. Browser test: a reported fall concern combined with overall About the same still paused the camera flow; finishing routed to Needs review; doctor details preserved the specific fall concern and unreported fields. No physical camera performance validation was performed in this release.
