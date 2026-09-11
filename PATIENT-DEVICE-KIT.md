# Patient endpoint and camera purchase plan — September 11, 2026

Status: recommended equipment for a controlled usability and acquisition pilot. Prices and public purchase links were checked September 11, 2026 and must be confirmed before checkout. A tablet, phone, webcam or stand is not independently HIPAA compliant or a medical device. The controlled clinical system includes the application, approved configuration, access controls, contracts, documentation, validation and clinician workflow.

## What to buy first

Standardize the first patient pilot on the **Apple iPad 11-inch (A16), 128GB, Wi-Fi + Cellular** in a fixed landscape position. It offers a large patient view, a landscape 12MP front camera, sufficient local processing for the experimental landmark checks, 5G data when home Wi-Fi is unreliable, and a simpler caregiver experience than a phone.

| Quantity | Item                                                 | Current price each | Purchase path                                                                                                                                         | Purpose                                                             |
| -------: | ---------------------------------------------------- | -----------------: | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
|        2 | Apple iPad 11-inch (A16), 128GB, Wi-Fi + Cellular    |            $599.00 | [Apple direct](https://www.apple.com/shop/buy-ipad/ipad/128gb-silver-wifi-cellular) or [Apple Small Business](https://www.apple.com/retail/business/) | Standard patient endpoint and repeatability pilot                   |
|        2 | CTA Digital PAD-HFS Heavy-Duty Gooseneck Floor Stand |            $105.00 | [CTA Digital direct](https://ctadigital.com/products/heavy-duty-gooseneck-floor-stand)                                                                | Hands-free seated, face, hand and full-body framing                 |
|        1 | Twelve South HoverBar Duo, second generation         |             $79.99 | [Twelve South direct](https://www.twelvesouth.com/products/hoverbar-duo)                                                                              | Optional clinic comparison for seated face/hand tasks               |
|        1 | Withings BPM Connect WPM05                           |            $129.95 | [Withings direct](https://www.withings.com/en-us/products/bpm-connect)                                                                                | Engineering integration and setup test with synthetic identity only |

The initial endpoint and engineering-device subtotal is **$1,617.94 before tax, cellular data service and MDM**. The two repeatable iPad/floor-stand kits alone total **$1,408.00**. Add a protective case only after confirming that the exact case fits the stand holder without blocking the landscape camera; do not bulk-order cases before the physical fit test.

Buy through the clinic’s Apple business account or a participating authorized reseller and connect the order to Apple Business Manager. [Automated Device Enrollment](https://support.apple.com/guide/security/automated-device-enrollment-secc2cd563ef/web) allows the clinic’s approved mobile-device management system to supervise the device during setup.

## Lower-cost tablet comparison

If endpoint cost needs to be reduced, test two **Samsung Galaxy Tab A11+ 5G, 128GB** units before choosing them for the fleet. Samsung Business currently hides account and volume pricing on the purchase page, so obtain the exact price for the 5G 128GB SKU at checkout rather than relying on a retail snippet.

- [Samsung Business Galaxy Tab A11+ purchase page](https://www.samsung.com/us/business/tablets/galaxy-tab-a11-plus/buy/)
- [Samsung Knox Mobile Enrollment](https://docs.samsungknox.com/admin/knox-mobile-enrollment/how-to-guides/enroll-devices/complete-device-enrollment/)
- [Samsung 25W wall adapter](https://www.samsung.com/us/mobile-accessories/25w-pd-power-adapter-white-sku-ep-t2510nwegus/)

The 11-inch screen is appropriate, but its 5MP front camera is materially different from the iPad’s front camera. Run the face, mouth-area framing, hand, seated-body and low-light failure tests on the physical unit. Do not mix its measurements with the iPad configuration until a documented compatibility study shows acceptable agreement and failure rates.

## Phone option

Use a phone only when voice calling or portability is required, or when an enrolled patient cannot use the standardized tablet. The preferred Android fallback is the **Google Pixel 10a**, listed at $499 from the [Google Store](https://store.google.com/product/pixel_10a?hl=en-US). It has a seven-year software-update commitment, but its 6.3-inch display makes instructions, caregiver controls and full-body framing harder than on the tablet.

A phone used for measurement still needs a weighted stand. It must not be held by the patient or caregiver while the app calculates landmarks or timing. Test the exact device, browser, camera, stand and orientation together. A patient-owned phone may be accepted only after it passes the support matrix and the office approves the privacy, enrollment and support model.

The cellular iPad provides data service; it is not a voice telephone, medical-alert device or substitute for an independently available way to call 911. Test carrier coverage at each patient location before assignment.

## External camera option

Do not buy an external webcam for the iPad kit. Use the iPad’s built-in landscape front camera so the camera, browser and display remain one controlled configuration.

For a patient who already has a stable Windows, macOS or ChromeOS computer, buy the **Logitech C920e Business Webcam** for $69.99 from [Logitech](https://www.logitech.com/en-us/products/webcams/c920e-business-webcam.html). It provides 1080p at 30 frames per second, autofocus, a fixed 78-degree field of view, privacy shutter and tripod thread. Logitech does not list iPadOS, iOS or Android compatibility for this webcam.

Use the C920e only after testing the specific computer, USB connection, browser and mount. Record the camera model, selected resolution, frame rate and test geometry with every captured measurement. Do not compare longitudinal measurements across camera models or fields of view without a documented compatibility decision.

## Fixed camera setup

For every measurement session:

1. A caregiver places the device in landscape on the locked stand before the patient starts.
2. Place the camera at the protocol-defined height and distance; mark the stand and patient positions on the floor.
3. Turn off Center Stage or other auto-framing, Portrait/background blur, visual filters, digital zoom and automatic camera switching. Those effects can change measurement geometry. They may be used for ordinary telemedicine conversation only if the clinic approves them.
4. Keep the 25-inch weighted stand base and every charging cable outside the walking or transfer path. Lock all five casters.
5. Fully charge the endpoint before any mobility session. Do not run a power cable across the task area.
6. Patients with an elevated fall risk do not perform gait, Timed Up and Go, stance or transfer assessments without the supervision level assigned by the clinician.
7. If the patient, caregiver or system reports unsafe framing, missing landmarks, a device move or a connectivity failure, stop the measurement and route it for review. Missing data does not become a low clinical score.

## Clinic enrollment controls

Before a clinic-owned endpoint can contain or access protected health information:

- enroll it through Apple Business Manager/Automated Device Enrollment or Samsung Knox/Android Enterprise into the clinic’s approved MDM;
- prohibit personal Apple, Google and Samsung accounts;
- enforce a device passcode, supported operating-system version, automatic security updates, encryption, remote lock/wipe, inactivity timeout and approved app/browser list;
- configure a patient-facing single-app or guided mode with a documented caregiver/admin exit path;
- keep emergency calling and the approved medical-alert path available outside any kiosk restriction;
- assign the endpoint to one patient through an audited office workflow and remove all local patient access before reuse;
- disable unapproved cloud photo/video backup, screenshots and raw-media retention; and
- document loss, theft, repair, return, cleaning and reassignment procedures.

The application should use derived metrics by default. Raw video or selected clips require a specific care-plan need, consent, restricted access and retention schedule.

## Physical pilot acceptance gate

Test the two identical iPad kits with representative patients and caregivers before fleet purchasing. The endpoint configuration passes only when the office records:

- completion and abandonment rates for both patient and caregiver roles;
- task time, help required, permission failures and ability to find the stop control;
- framing success, failure-to-measure rate, dropped frames and lighting failures for each supported camera task;
- repeated-measure agreement after the stand is removed and repositioned;
- accessibility results with larger text, higher contrast, screen reader/read-aloud and touch accommodations;
- successful MDM enrollment, remote lock, remote wipe, update enforcement and kiosk exit;
- successful Wi-Fi and cellular failover at intended patient locations;
- a documented fall-risk review of the stand, floor marks, scale and cables; and
- specialist approval of the exact device, camera, browser, model versions and task protocol for the next validation phase.

This hardware pilot evaluates usability and acquisition reliability. It does not validate a clinical score, establish treatment effectiveness, determine Medicare eligibility or authorize a billing claim.
