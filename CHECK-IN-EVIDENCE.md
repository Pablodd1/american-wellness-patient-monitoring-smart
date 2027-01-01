# What the synthetic check-in demonstrates

Run `node --test tests/daily-report.test.mjs tests/demo-engine.test.mjs tests/device-observations.test.mjs` from the repository root with Node 24.

| Scenario | Expected behavior | Test source |
| --- | --- | --- |
| A person reports feeling better overall but is unsure about a near-fall | The review flag remains set. The daily report test covers this combination. | [Daily report](tests/daily-report.test.mjs) |
| The activity is paused even though consent, framing and caregiver conditions are satisfied | The start gate stays closed. | [Demo engine](tests/demo-engine.test.mjs) |
| Two fixture assessments agree | Evidence still requires review. Disagreement or incomplete camera provenance holds the record. | [Demo engine](tests/demo-engine.test.mjs) |
| A synthetic device observation lacks required provenance | The normalizer rejects the input. | [Device observations](tests/device-observations.test.mjs) |

An empty daily report alone returns false from the concern check. The absence of a review flag cannot establish completeness or safety. The tests exercise isolated functions with synthetic inputs. They do not verify a clinician received an alert, a device transmitted data, or an intervention improved outcomes.
