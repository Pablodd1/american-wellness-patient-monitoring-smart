# Empty-room and device rehearsal

Only fictional identities and authorized test assets. The cloud app and room gateway run separately. No clinical use, continuous surveillance, emergency coverage or claims.

## Camera adapter

Use a dedicated clinic machine with Python 3.12. From the repository root run npm run prebuild to prepare the pinned MediaPipe asset after dependency installation. In an isolated Python environment install the packages in gateway/requirements.txt. Download [OpenCV Zoo YOLOX](https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/object_detection_yolox/object_detection_yolox_2022nov.onnx) to artifacts/yolox.onnx. The gateway enforces SHA-256 c5c2d13e59ae883e6af3b45daea64af4833a4951c92d116ec270d9ddbe998063. Review model terms before redistribution. Run python gateway/room.py with environment values supplied by a local secrets manager.

- ROOM_SOURCE is a USB camera index or a credential-free rtsp://127.0.0.1:port/path from a local relay. Keep camera credentials and any Wi-Fi, PoE or ESP32 conversion in the relay. A file path is allowed only with ROOM_FIXTURE=1.
- ROOM_PORT defaults to 9471. ROOM_TOKEN must be unique per room and randomly generated with at least 32 bytes of entropy encoded as ASCII.
- The handler binds to loopback only. Use an approved TLS gateway with restricted access, disabled caching and request body/header logging off. Never forward an open camera port. Allow GET /snapshot with Authorization Bearer and preserve X-AW-Captured. Keep gateway time synchronized. A timestamp refers to receipt by this process. It cannot guarantee the upstream relay is live. Test stale frames, latency and disconnects on actual equipment.
- AW_CAMERAS is a server secret keyed by room number. Each entry requires enabled true, patient (fictional chart ID), numeric assignment version, token, until (UTC expiration), and HTTPS url to /snapshot. Transfers require new authorization. Clinic or doctor must also have a matching room grant. A valid JPEG must be under the size and age limits. Only the metadata of successful releases goes to the access log.
- A single pose with visible shoulders and hips can show joint overlays. Partial, missing or multiple detected poses suppress the overlay. This is not identity verification. Images can show bystanders. Use only staged subjects with permission or an empty room. No audio requested, no video saved. During an authorized viewer session, zero or multiple YOLOX detections create an in-app review. No background checks or dispatch. The 3-second snapshot viewer is unsuitable for continuous gait analysis.

## Device bench

The clinician chooses Monitoring → Device bench → Sync Tenovi test devices. This makes an on-demand server request, with no recurring polling of the vendor. Configure only with a test tenant. No personal data.

AW_TENOVI is a server-only JSON secret with mode fictional-bench, domain, key and links. Every link contains owner (same as AW_ROSTER), patient (internal fictional ID), external (vendor test patient ID), device (HWI device ID), kind (cuff or scale), unit (mmHg or lb respectively, verify the vendor configuration), version (numeric assignment), since and until (UTC timestamps). Limit to one of each kind per chart. Scope the test API key to the intended tenant. Never paste keys into a chat.

Use the documented [measurement API](https://docs.tenovi.com/hwi-api/measurement-data/). The adapter expects the flat response, exact source identifiers, UTC timestamps and non-estimated readings. It rejects a potentially truncated response or more than 40 matching rows per device. Narrow the assignment window for bench testing. Verify units, clock, device ID, replay and disconnection with the vendor before expansion. No unsolicited webhook endpoint. Pulse, BP and weight only. No HRV inferred from pulse.

## Tasks and voice

AW_ROSTER adds desk and assistant with numeric rooms. Both are read-only. Neither can open the clinical record, camera or billing queue. Existing demo accounts cannot grant themselves permissions. Hosted multi-user sign-in needs a separate authorized roster and site audience review.

Open Find a task and enable local speech or type. Try “Wellness who needs attention” followed by “Wellness open review queue”. With a chart selected, try “Wellness open monitoring”. The matcher suggests destinations using phrases and synonyms. It cannot execute arbitrary requests. Patient voice commands include “Wellness bigger text”, “Wellness high contrast”, “Wellness normal display”, and Spanish equivalents. Voice availability depends on browser and installed local language support. Verify all choices before submitting. An assistant should confirm any ambiguous request with the person.
## In-app review
Apply migration 0005 before the app update. The loopback gateway emits X-AW-People with 0, 1 or 2 (two or more). CPU inference uses the person class at score > 0.5 with 0.45 NMS. These are engineering defaults. A single detection and single pose are prerequisites for joint display. The hosted replay uses normalized display coordinates from a duplicated fixture and stores only a review record. Acknowledge, check independently, then close. Active records deduplicate by assignment, reason and source until closed. The panel refreshes every eight seconds. Reassignment removes old reviews from the current queue while retaining the database record. Review before transfers. Missing snapshots show unavailable and do not imply an empty room. No clinical, emergency, or billing use.
