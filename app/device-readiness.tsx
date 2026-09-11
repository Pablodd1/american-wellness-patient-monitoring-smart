'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  normalizeDeviceObservation,
  syntheticDeviceReadings,
} from '@/lib/device-observations.mjs';

const candidates = [
  {
    kind: 'Blood pressure',
    device: 'Withings BPM Connect Pro · WPM06',
    state: 'Preferred procurement candidate',
    evidence:
      'FDA 510(k) K223374 names WPM06; cellular, Wi-Fi and Bluetooth; vendor API/webhooks.',
    condition:
      'Requires quote, exact UDI, executed BAA, sandbox and contract review.',
    url: 'https://www.accessdata.fda.gov/cdrh_docs/pdf22/K223374.pdf',
  },
  {
    kind: 'Weight',
    device: 'Pylo 300-LTE Weight Scale Plus',
    state: 'Conditional candidate for standing-safety review',
    evidence:
      'Direct 4G, wide textured platform, 550-lb capacity and documented API/webhooks.',
    condition:
      'Do not select until exact UDI, FDA-device evidence, contract review and clinician standing-safety approval are complete.',
    url: 'https://www.pylo.com/devices/300-lte/',
  },
  {
    kind: 'One-vendor alternative',
    device: 'Tenovi BPM + cellular scale',
    state: 'Quote and validation comparison',
    evidence:
      'One gateway/API can reduce integrations and patient phone setup.',
    condition:
      'Require exact ordered SKU-to-FDA mapping, BAA, current API schema and total cost.',
    url: 'https://www.tenovi.com/rpm-devices/',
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
