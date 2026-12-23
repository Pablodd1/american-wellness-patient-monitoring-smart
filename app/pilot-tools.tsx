'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Intake } from './use-test-case';
import type { sampleDevices } from '@/lib/tenovi-measurements.mjs';
import { movementEvidence } from '@/lib/motion-evidence';
import { downloadJson } from './clinic-intake';

function replay(mode: string) {
  return movementEvidence(
    Array.from({ length: 291 }, (_, i) => {
      const phase = (i - 50) % 80;
      const angle =
        mode === 'Still' || i < 50 ? 150 : 150 - Math.min(phase, 80 - phase);
      return {
        timeMs: i * 100,
        usable: mode !== 'Interrupted' || phase < 20,
        msk: { left: angle, right: angle },
      };
    }),
  );
}
type Pair = { projected: number | null; reference: number };
export default function PilotTools({
  record,
  busy,
  command,
}: {
  record: Intake & { sampleDevices?: ReturnType<typeof sampleDevices> };
  busy: boolean;
  command: (action: string) => Promise<boolean>;
}) {
  const [mode, setMode] = useState('Still');
  const [pairs, setPairs] = useState<Pair[]>([]);
  const errors = pairs.flatMap((p) =>
    p.projected === null ? [] : [p.projected - p.reference],
  );
  const mae = errors.length
    ? errors.reduce((sum, e) => sum + Math.abs(e), 0) / errors.length
    : null;
  const batch = record.sampleDevices;
  const current = !!batch && batch.planVersion === record.approved?.digest;
  return (
    <>
      <details className="care-import-preview">
        <summary>Tenovi · fictional cuff and scale</summary>
        <p>
          One sample set per approved plan. No live pairing, alerts or billing.
          Loading a new set replaces the previous preview.
        </p>
        {batch && (
          <>
            <strong>
              {current ? 'Current' : 'Previous'} test plan · simulated
            </strong>
            <ul>
              {batch.events.map((event) => (
                <li key={event.eventKey}>
                  {event.metric === 'blood_pressure'
                    ? 'Blood pressure'
                    : event.metric === 'pulse'
                      ? 'Pulse'
                      : 'Weight'}{' '}
                  · {event.values.map((v) => v.value).join(' / ')}{' '}
                  {event.metric === 'weight'
                    ? 'lb'
                    : event.metric === 'pulse'
                      ? 'bpm'
                      : 'mmHg'}
                </li>
              ))}
            </ul>
            <small>
              Sample time {batch.events[0].sourceObservedAt} ·{' '}
              {batch.events[0].adapterVersion}
            </small>
          </>
        )}
        <Button
          disabled={busy || !record.approved || !record.consent || current}
          onClick={() => void command('sample-devices')}
        >
          {current ? 'Samples loaded' : 'Load simulated readings'}
        </Button>
      </details>
      <details className="care-import-preview">
        <summary>Movement quality · practice lab</summary>
        <p>
          29 seconds of synthetic angles. This exercises the signal rules only.
          It does not test camera accuracy.
        </p>
        <div className="care-choices">
          {['Still', 'Moving', 'Interrupted'].map((m) => (
            <Button
              key={m}
              variant={mode === m ? 'default' : 'outline'}
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
            >
              {m}
            </Button>
          ))}
        </div>
        <output>{replay(mode).description}</output>
        <h4>Compare matched frames · fictional data only</h4>
        <p>
          Use the same frame, side and angle definition. Leave the projection
          blank for a missed frame. Entries stay on this page until exported or
          cleared.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            setPairs([
              ...pairs,
              {
                reference: Number(data.get('reference')),
                projected:
                  data.get('projected') === ''
                    ? null
                    : Number(data.get('projected')),
              },
            ]);
            e.currentTarget.reset();
          }}
        >
          <label className="care-field">
            Manual reference (°)
            <input
              type="number"
              required
              name="reference"
              min="0"
              max="180"
              step="any"
            />
          </label>
          <label className="care-field">
            Camera projection (°)
            <input
              type="number"
              name="projected"
              min="0"
              max="180"
              step="any"
            />
          </label>
          <Button type="submit">Add frame</Button>
        </form>
        <output>
          {errors.length} paired · {pairs.length - errors.length} missing · mean
          absolute error {mae === null ? 'unavailable' : mae.toFixed(1) + '°'}
        </output>
        <Button
          disabled={!pairs.length}
          onClick={() =>
            downloadJson('fictional-frame-comparison.json', {
              synthetic: true,
              pairs,
              errors,
              missing: pairs.length - errors.length,
              meanAbsoluteError: mae,
            })
          }
        >
          Export comparisons
        </Button>
        <Button
          variant="outline"
          disabled={!pairs.length}
          onClick={() => setPairs([])}
        >
          Clear frames
        </Button>
      </details>
    </>
  );
}
