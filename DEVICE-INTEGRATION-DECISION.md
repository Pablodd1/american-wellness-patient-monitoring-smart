# Blood-pressure and weight device decision — September 11, 2026

Status: procurement research and synthetic adapter contract. No vendor connection, purchase, production approval, coverage determination or billing claim has been made.

## Recommended pilot path

### Blood pressure: Withings BPM Connect Pro, model WPM06

This is the preferred first production-integration candidate. FDA 510(k) K223374 explicitly identifies WPM06 as a Class II noninvasive blood-pressure system for adult upper-arm use, with a 22–42 cm arm circumference range and cellular, Wi-Fi and Bluetooth connectivity. Withings documents preconfigured cellular devices, automatic upload, API access and real-time notifications/webhooks. The US Medical Cloud route requires a contract and signed BAA.

- [FDA K223374 decision and summary](https://www.accessdata.fda.gov/cdrh_docs/pdf22/K223374.pdf)
- [Withings cellular integration](https://developer.withings.com/developer-guide/v3/withings-solutions/cellular-solutions/)
- [Withings API notifications](https://developer.withings.com/developer-guide/v3/integration-guide/public-health-data-api/data-api/notifications/notification-overview/)
- [Withings US Medical Cloud prerequisites](https://developer.withings.com/developer-guide/v3/integration-guide/dropship-only/developer-account/create-your-accesses/)

Before procurement, obtain the exact UDI and delivered SKU mapping, quote, cellular coverage/fees, API sandbox, webhook retry/idempotency behavior, BAA, security package, data-region commitment, service level, firmware/recall process, replacement workflow and cuff-size plan.

### Weight: Pylo 300-LTE Weight Scale Plus — conditional candidate

Evaluate this candidate first for integration and standing-safety review because the manufacturer specifies a wide textured standing platform, direct 4G synchronization and capacity up to 550 lb. Pylo publishes REST/JSON APIs, signed webhooks, retries and weight-reading fields. The manufacturer states that the product is FDA cleared and clinically validated, but the public research did not locate an FDA record under the trade name. Do not select or purchase it until the exact UDI, FDA-device evidence, contract review and clinician standing-safety approval are complete.

- [Pylo 300-LTE Weight Scale Plus](https://www.pylo.com/devices/300-lte/)
- [Pylo API and HMAC webhooks](https://docs.pylo.com/)

The clinician must define whether assistance is required for weighing. Never combine standing on a scale with gait, stance or balance exercises.

## Alternatives to quote

| Priority        | Device                                        | Why evaluate                                                                                     | Contract gate                                                                                                                        |
| --------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| BP 2            | A&D Medical UA-1020CEL                        | Direct multi-network cellular upload and documented API; FDA listing includes the model family   | Exact delivered SKU/UDI-to-clearance mapping, BAA, API/security package and total recurring cost                                     |
| Combined vendor | Tenovi BPM Gen 3 plus cellular scale          | One gateway and JSON webhook integration for multiple device types; avoids patient phone pairing | Exact ordered SKU mapping, executed BAA, gateway coverage, current API limits and quote; native FHIR/HL7 is described as future work |
| Turnkey         | OMRON VitalSight HEM-9210T/BP9310T plus scale | Established hub-based clinical workflow                                                          | Written API/EHR specification, BAA, exact device mapping and pricing                                                                 |
| Scale 2         | Smart Meter iScale Plus                       | Wide non-slip cellular scale, published UDI-DI and BAA route                                     | Carrier coverage, API sandbox, current GUDID/classification evidence and quote                                                       |

Low-cost Bluetooth devices can support engineering tests, but patient-phone pairing, app accounts and background synchronization add failure points for this population. A manually copied reading must never be relabeled as an automatic device transmission.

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
