# Task instruction release

Patient camera workflow now offers explicit arm-demo vs face-setup selection, always-visible preflight instructions, task purpose, measured variables, stop rules, a labeled movement example, read-aloud, readiness confirmation, and repeat-current-instruction / pause / resume during the arm demo. Instructions render in the normal page flow instead of a parent-dependent portal. Body landmarks visible above the per-joint visibility gate can display for setup even if whole-task framing fails; measurement gates remain unchanged. Multiple detected people and stale results still suppress the overlay.

Task briefs are snapshotted into camera evidence and displayed in the existing doctor review. The two currently executable tasks remain tracking/setup demos, not validated SARA, gait, speech or swallowing assessments. Clinical task assignment and validated measurement pipelines for those domains are pending. No raw video upload or durable clinical storage added.

Validation: lint, typecheck, unit tests and production build. Physical camera validation still requires a participant and browser permission; do not infer accuracy from these software checks.
