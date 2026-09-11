'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  normalizeDeviceObservation,
  syntheticDeviceReadings,
} from '@/lib/device-observations.mjs';

const patientEndpoints = [
  {
    kind: 'Default patient kit',
    device: 'Apple iPad 11-inch (A16) · 128GB cellular',
    state: '$599 tablet + $105 heavy-duty floor stand',
    evidence:
      'Large 11-inch view, landscape 12MP front camera, 5G data and no separate webcam. The stand supports 7–13-inch tablets and locks on five casters.',
    condition:
      'Buy two through Apple Business, enroll in clinic MDM and validate with the CTA PAD-HFS stand before broader purchasing.',
    links: [
      {
        label: 'Buy iPad from Apple',
        url: 'https://www.apple.com/shop/buy-ipad/ipad/128gb-silver-wifi-cellular',
      },
      {
        label: 'Buy CTA stand',
        url: 'https://ctadigital.com/products/heavy-duty-gooseneck-floor-stand',
      },
    ],
  },
  {
    kind: 'Lower-cost tablet pilot',
    device: 'Samsung Galaxy Tab A11+ 5G · 128GB',
    state: 'Business pricing varies by account and quantity',
    evidence:
      '11-inch display and cellular option. Its 5MP front camera needs a physical face-and-mouth acquisition test before selection.',
    condition:
      'Buy two only for comparison and enroll through Knox or Android Enterprise. Do not mix tablet models in longitudinal capture without validation.',
    links: [
      {
        label: 'Buy from Samsung Business',
        url: 'https://www.samsung.com/us/business/tablets/galaxy-tab-a11-plus/buy/',
      },
    ],
  },
  {
    kind: 'Phone fallback',
    device: 'Google Pixel 10a',
    state: '$499 list price',
    evidence:
      'Current supported Android phone with a seven-year update commitment, but the 6.3-inch view and handheld framing are less accessible than a tablet.',
    condition:
      'Use only when phone service or portability is required. Pair it with a weighted phone stand and validate the exact browser/camera configuration.',
    links: [
      {
        label: 'Buy from Google Store',
        url: 'https://store.google.com/product/pixel_10a?hl=en-US',
      },
    ],
  },
  {
    kind: 'Existing-computer camera',
    device: 'Logitech C920e Business Webcam',
    state: '$69.99',
    evidence:
      'Affordable fixed 78° field of view, 1080p/30, autofocus, privacy shutter and tripod thread for a stable computer setup.',
    condition:
      'Use only with a supported Windows, macOS or ChromeOS computer. Logitech does not list iPadOS, iOS or Android compatibility.',
    links: [
      {
        label: 'Buy from Logitech',
        url: 'https://www.logitech.com/en-us/products/webcams/c920e-business-webcam.html',
      },
    ],
  },
];

const candidates = [
  {
    kind: 'Blood pressure · engineering',
    device: 'Withings BPM Connect · WPM05',
    state: 'Buy one now for a $129.95 engineering test',
    evidence:
      'Wi-Fi/Bluetooth consumer model in the same vendor ecosystem; useful for test integration and setup learning.',
    condition:
      'Synthetic identity only until the office has approved vendor terms, US Medical Cloud access and a BAA. It is not the production RPM selection.',
    url: 'https://www.withings.com/en-us/products/bpm-connect',
  },
  {
    kind: 'Blood pressure · production',
    device: 'Withings WPM06 / current WPM07 professional line',
    state: 'Request a 5–10 device healthcare quote',
    evidence:
      'FDA 510(k) K223374 names WPM06; the professional line supports preconfigured cellular upload and vendor API/webhooks.',
    condition:
      'Quote both generations and require exact delivered SKU/UDI, cuff range, carrier coverage, BAA, API sandbox and full recurring cost.',
    url: 'https://www.withings.com/en-us/pages/contact-us',
  },
  {
    kind: 'Weight · production',
    device: 'Pylo 300-LTE Weight Scale Plus',
    state: 'Preferred 5–10 device quote candidate',
    evidence:
      'Roaming 5G/4G, wide textured platform, 551.2-lb range and documented API/webhooks. AccessGUDID DI 00860004709510 lists model 300-LTE as Class I and 510(k)-exempt.',
    condition:
      'Require the vendor to reconcile its “FDA cleared” wording with the federal Class I exempt record, then complete BAA, API, coverage, standing-safety and total-cost review.',
    url: 'https://accessgudid.nlm.nih.gov/devices/00860004709510',
  },
];

type Observation = ReturnType<typeof normalizeDeviceObservation>;
type ObservationValue = { name: string; value: number; unit: string };

export default function DeviceReadiness({
  audit,
}: {
  audit: (kind: string, detail: string) => void;
}) {
  const [observations, setObservations] = useState<Observation[]>([]);
  return (
    <section className="care-card">
      <h2>Connected device readiness</h2>
      <p>
        Procurement candidates only. No device vendor is connected, and no
        reading is represented as qualifying or billable in this demo.
      </p>
      <h3>Patient-side equipment</h3>
      <p>
        Recommended prices and links were checked September 11, 2026. Confirm
        price, stock, carrier coverage and exact model before checkout.
      </p>
      <div className="care-device-grid care-endpoint-grid">
        {patientEndpoints.map((candidate) => (
          <article key={candidate.kind}>
            <small>{candidate.kind}</small>
            <h3>{candidate.device}</h3>
            <strong>{candidate.state}</strong>
            <p>{candidate.evidence}</p>
            <p>{candidate.condition}</p>
            <div className="care-device-links">
              {candidate.links.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </article>
        ))}
      </div>
      <p className="care-alert">
        A cellular iPad provides data service; it is not a telephone or medical
        alert device. Keep an independently available caregiver phone or
        approved alert path for emergency calling.
      </p>
      <h3>Connected measurement devices</h3>
      <div className="care-device-grid">
        {candidates.map((candidate) => (
          <article key={candidate.kind}>
            <small>{candidate.kind}</small>
            <h3>{candidate.device}</h3>
            <strong>{candidate.state}</strong>
            <p>{candidate.evidence}</p>
            <p>{candidate.condition}</p>
            <a href={candidate.url} target="_blank" rel="noreferrer">
              Review primary source
            </a>
          </article>
        ))}
      </div>
      <div className="care-device-pipeline">
        <strong>Required ingestion boundary</strong>
        <p>
          Signed vendor webhook → replay/idempotency check → device/patient
          match → immutable raw event → normalized observation → quality and
          clinical rules → clinician queue. Manual entry stays a different
          source and never counts as automatic transmission.
        </p>
        <Button
          variant="outline"
          disabled={observations.length > 0}
          onClick={() => {
            const normalized = syntheticDeviceReadings.map((reading) =>
              normalizeDeviceObservation(reading),
            );
            setObservations(normalized);
            audit(
              'Synthetic device adapter check',
              'Normalized one blood-pressure and one weight fixture; no vendor connection.',
            );
          }}
        >
          Test normalized synthetic readings
        </Button>
        {observations.length > 0 && (
          <div className="care-device-results" aria-live="polite">
            {observations.map((observation) => (
              <article key={observation.vendorReadingId}>
                <strong>
                  {observation.kind === 'blood-pressure'
                    ? 'Synthetic blood pressure'
                    : 'Synthetic weight'}
                </strong>
                <span>
                  {observation.values
                    .map(
                      (value: ObservationValue) =>
                        `${value.name}: ${value.value} ${value.unit}`,
                    )
                    .join(' · ')}
                </span>
                <small>
                  {observation.device.model} · automatic-upload fixture ·
                  unreviewed
                </small>
              </article>
            ))}
          </div>
        )}
      </div>
      <p className="care-alert">
        Scale use needs a clinician-defined fall-risk plan. Never combine
        weighing with gait, stance, or balance exercises.
      </p>
    </section>
  );
}
