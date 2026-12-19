# Blood-pressure and weight device decision — September 11, 2026

Status: procurement research and synthetic adapter contract. No vendor connection, purchase, production approval, coverage determination or billing claim has been made.

## Selected vendor update — September 21, 2026

The user selected **Tenovi for blood pressure**, citing its lower quoted cost. This supersedes the Withings recommendation below; independent price comparison has not been repeated. The local `lib/tenovi-measurements.mjs` decoder and tests are synthetic-only preparation. No Tenovi account, webhook, device or live data connection is configured. Do not change the active demo while the user is testing. See TENOVI-INTEGRATION.md.

## Previous recommended pilot path

### Blood pressure engineering unit: Withings BPM Connect, model WPM05

Buy one consumer BPM Connect directly from Withings for the current $129.95 listed price to learn the setup flow and build an engineering adapter. It uses Wi-Fi and Bluetooth and requires the Withings app for initial setup. Use a synthetic test account and synthetic identity only. This purchase does not approve WPM05 for the production RPM program, establish a BAA, or establish that any reading is covered or billable.

- [Buy Withings BPM Connect WPM05](https://www.withings.com/en-us/products/bpm-connect)

### Blood pressure production candidate: Withings professional line, WPM06/WPM07

Request a healthcare quote for five to ten devices covering both the previously cleared WPM06 and the current BPM Pro 2/WPM07 offering. FDA 510(k) K223374 explicitly identifies WPM06 as a Class II noninvasive blood-pressure system for adult upper-arm use, with a 22–42 cm arm circumference range and cellular, Wi-Fi and Bluetooth connectivity. Withings documents preconfigured cellular devices, automatic upload, API access and real-time notifications/webhooks. The US Medical Cloud route requires a contract and signed BAA. The current generation adds on-device questionnaires and a larger-cuff option, but the exact ordered model must be mapped to its own regulatory record before selection.

- [FDA K223374 decision and summary](https://www.accessdata.fda.gov/cdrh_docs/pdf22/K223374.pdf)
- [Withings professional BPM Connect Pro](https://wcs.withings.com/us/en/health-solutions/bpm-connect-pro)
- [Withings professional BPM Pro 2](https://wcs.withings.com/us/en/health-solutions/bpm-pro-2)
- [Request a Withings healthcare quote](https://www.withings.com/en-us/pages/contact-us)
- [Withings cellular integration](https://developer.withings.com/developer-guide/v3/withings-solutions/cellular-solutions/)
- [Withings API notifications](https://developer.withings.com/developer-guide/v3/integration-guide/public-health-data-api/data-api/notifications/notification-overview/)
- [Withings US Medical Cloud prerequisites](https://developer.withings.com/developer-guide/v3/integration-guide/dropship-only/developer-account/create-your-accesses/)

Before procurement, obtain the exact UDI and delivered SKU mapping, quote, cellular coverage/fees, API sandbox, webhook retry/idempotency behavior, BAA, security package, data-region commitment, service level, firmware/recall process, replacement workflow and cuff-size plan.

### Weight production candidate: Pylo 300-LTE Weight Scale Plus

Request a five-to-ten-unit quote from Prevounce/Pylo as the preferred scale pilot. The manufacturer specifies a wide textured standing platform, direct roaming 5G/4G LTE synchronization, a measurement range up to 551.2 lb and direct-to-patient fulfillment. Pylo publishes REST/JSON APIs, signed webhooks, retries and weight-reading fields.

The exact federal AccessGUDID record is now identified: primary DI 00860004709510, model 300-LTE, manufacturer Prevounce Health LLC, FDA product code FRI, Class I and 510(k)-exempt, with no premarket submission number. The vendor product page calls the scale “FDA cleared.” Procurement must require a written explanation and corrected claim language because that phrase does not match the public federal record. Preserve the federal record and the exact delivered label in the purchasing file.

- [Pylo 300-LTE Weight Scale Plus](https://www.pylo.com/devices/300-lte/)
- [Prevounce product and device consultation](https://www.prevounce.com/devices/pylo-300-lte-weight-scale)
- [Federal AccessGUDID record: DI 00860004709510](https://accessgudid.nlm.nih.gov/devices/00860004709510)
- [Pylo API and HMAC webhooks](https://docs.pylo.com/)
- [Pylo patient-kit BAA route](https://www.pylo.com/patient_kits/)

Before purchase, obtain the quote for hardware, cellular service, API access, fulfillment, replacements and returns; execute the BAA; test carrier coverage and the sandbox; and have the clinician define whether assistance is required for weighing. Never combine standing on a scale with gait, stance or balance exercises.

## Alternatives to quote

| Priority        | Device                                        | Why evaluate                                                                                     | Contract gate                                                                                                                        |
| --------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| BP 2            | A&D Medical UA-1020CEL                        | Direct multi-network cellular upload and documented API; FDA listing includes the model family   | Exact delivered SKU/UDI-to-clearance mapping, BAA, API/security package and total recurring cost                                     |
| Combined vendor | Tenovi BPM Gen 3 plus cellular scale          | One gateway and JSON webhook integration for multiple device types; avoids patient phone pairing | Exact ordered SKU mapping, executed BAA, gateway coverage, current API limits and quote; native FHIR/HL7 is described as future work |
| Turnkey         | OMRON VitalSight HEM-9210T/BP9310T plus scale | Established hub-based clinical workflow                                                          | Written API/EHR specification, BAA, exact device mapping and pricing                                                                 |
| Scale 2         | Smart Meter iScale Plus                       | Wide non-slip cellular scale, published UDI-DI, BAA route and two-year warranty                  | AT&T coverage at patient homes, API sandbox, current GUDID/classification evidence and full recurring-cost quote                     |

Low-cost Bluetooth devices can support engineering tests, but patient-phone pairing, app accounts and background synchronization add failure points for this population. A manually copied reading must never be relabeled as an automatic device transmission.

Patient tablets, stands, phone fallbacks and computer cameras are specified separately in [PATIENT-DEVICE-KIT.md](PATIENT-DEVICE-KIT.md). The endpoint camera is part of the measurement configuration and must be identified, fixed and validated; it is not itself an RPM physiologic device.

## Medicare and regulatory boundary

CMS currently describes RPM as collection of physiologic data such as blood pressure and weight using a connected medical device that automatically transmits data. Its current eligibility page says the internet-connected device must meet the FDA definition of a medical device and digitally upload data. Device status and connectivity do not make every episode covered or billable; medical necessity, consent, setup/education, applicable data-day rules, practitioner management, interactive communication, documentation, payer and effective date still control. [CMS RPM](https://www.cms.gov/medicare/coverage/telehealth/remote-patient-monitoring)

FDA registration or listing is not the same as clearance or approval. Preserve the exact regulatory evidence supplied for the purchased SKU and do not reuse a family-level claim without a documented mapping. [FDA registration/listing reminder](https://www.fda.gov/medical-devices/device-registration-and-listing/important-reminders-about-registration-and-listing)

## Integration contract

Every vendor adapter must feed the same server-side boundary:

1. Receive a signed webhook over TLS and preserve the original body and headers in restricted immutable storage.
2. Verify the vendor signature, reject replays, enforce idempotency by vendor reading ID and validate the tenant/device/patient assignment.
3. Preserve measured time, received time, timezone, vendor, model, serial/IMEI, UDI when available, firmware, battery, signal, units, vendor reading ID and payload hash.
4. Normalize blood pressure to LOINC 85354-9 with systolic 8480-6, diastolic 8462-4 and pulse 8867-4; normalize weight to 29463-7. Preserve the raw value and UCUM unit before any display conversion.
5. Apply versioned quality and clinician-authored threshold rules. Never let an LLM calculate units, decide medical necessity, release an urgent hold or approve a claim.
6. Write an audit event and route the normalized observation to the clinician review queue. Keep manual, patient-reported and automatically transmitted sources separate.

`lib/device-observations.mjs` implements and tests this vendor-neutral boundary with synthetic data only. A production adapter requires vendor credentials, executed agreements, server-side secrets, persistent storage, replay protection and operational monitoring.
