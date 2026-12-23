'use client';
import PilotTools from './pilot-tools';
import ReviewQueue from './review-queue';
import { Button } from '@/components/ui/button';
import { downloadJson } from './clinic-intake';
import type { Intake } from './use-test-case';
import { useEffect, useState } from 'react';
function RecordWatch({
  patientId,
  revision,
  busy,
  reload,
}: {
  patientId: string;
  revision: number;
  busy: boolean;
  reload: () => void;
}) {
  const [status, setStatus] = useState('Checking for new check-ins…');
  const [changed, setChanged] = useState(false);
  useEffect(() => {
    let pending: AbortController | undefined;
    async function check() {
      if (document.hidden) return;
      pending?.abort();
      const request = new AbortController();
      pending = request;
      try {
        const res = await fetch(
          '/api/test-case?watch=1&patientId=' + encodeURIComponent(patientId),
          { cache: 'no-store', signal: request.signal },
        );
        if (!res.ok) throw Error();
        const next = (await res.json()) as {
          revision: number;
          concern: boolean;
        };
        if (request.signal.aborted) return;
        if (next.revision > revision) {
          setChanged(true);
          setStatus(
            next.concern
              ? 'New version with an open concern. Reload to review.'
              : 'Record updated. Reload to see the latest check-ins.',
          );
        } else
          setStatus(
            'Last checked ' +
              new Date().toLocaleTimeString() +
              ' · every 15 seconds while visible. No external alerts.',
          );
      } catch {
        if (!request.signal.aborted)
          setStatus('Update check failed. Reload to verify the latest record.');
      }
    }
    void check();
    const interval = setInterval(() => void check(), 15000);
    document.addEventListener('visibilitychange', check);
    return () => {
      pending?.abort();
      clearInterval(interval);
      document.removeEventListener('visibilitychange', check);
    };
  }, [patientId, revision]);
  return (
    <div className={changed ? 'care-alert' : 'care-notice'}>
      <output aria-live="polite">{status}</output>
      <Button variant="outline" disabled={busy} onClick={reload}>
        Refresh review queue
      </Button>
    </div>
  );
}
export default function ConnectedCase({
  watch,
  revision,
  reload,
  record,
  busy,
  command,
  onEvaluation,
}: {
  record: Intake;
  watch: boolean;
  revision: number;
  reload: () => void;
  busy: boolean;
  command: (
    action: string,
    payload?: Record<string, unknown>,
  ) => Promise<boolean>;
  onEvaluation: () => void;
}) {
  const reviewed = record.sessions.filter((s) =>
    s.status.startsWith('Reviewed'),
  ).length;
  return (
    <section className="care-card ce-connected">
      <div className="care-step">
        CONNECTED TEST RECORD
        <span>
          {record.approved ? 'Approved test plan' : 'Evaluation pending'}
        </span>
      </div>
      <h2>{record.alias} · evaluation → monitoring → billing</h2>
      {watch && (
        <RecordWatch
          key={revision}
          patientId={record.patientId}
          revision={revision}
          busy={busy}
          reload={reload}
        />
      )}
      <p>
        Account-scoped private test storage. Saved assessments for this patient
        appear below. Historical sample charts are available separately. Saved
        summaries contain derived observations, not video/audio.
      </p>
      <div className="care-stats">
        <div>
          <strong>{record.approved ? '✓' : '—'}</strong>
          <span>Plan approval</span>
        </div>
        <div>
          <strong>{record.sessions.length}</strong>
          <span>Saved assessments</span>
        </div>
        <div>
          <strong>{reviewed}</strong>
          <span>Clinician reviews</span>
        </div>
        <div>
          <strong>0</strong>
          <span>Verified billable device days</span>
        </div>
      </div>
      <p>
        <b>Diagnosis / ICD-10:</b> {record.diagnosis || 'Pending'} /{' '}
        {record.icd || 'Pending'} · <b>Follow-up:</b>{' '}
        {record.followupDate || 'Not scheduled'}
      </p>
      <p>
        <b>Baseline:</b> SARA {record.sara || 'not measured'}; TUG{' '}
        {record.tug ? record.tug + ' seconds' : 'not measured'}; EAT-10{' '}
        {record.eat10 || 'not measured'}. Camera observations do not create
        follow-up clinical scores.
      </p>
      <Button variant="outline" onClick={onEvaluation}>
        Review initial evaluation and plan
      </Button>
      <PilotTools
        key={record.patientId}
        record={record}
        busy={busy}
        command={command}
      />
      <h3>Assessment review queue</h3>
      <ReviewQueue record={record} busy={busy} command={command} />
      <h3>Billing department handoff</h3>
      <label>
        Connected-record preparation:{' '}
        {Math.round(
          (((record.approved ? 1 : 0) +
            (record.sessions.length ? 1 : 0) +
            (record.sessions.length && reviewed === record.sessions.length
              ? 1
              : 0)) /
            8) *
            100,
        )}
        %
        <progress
          style={{ width: '100%' }}
          max={8}
          value={
            (record.approved ? 1 : 0) +
            (record.sessions.length ? 1 : 0) +
            (record.sessions.length && reviewed === record.sessions.length
              ? 1
              : 0)
          }
          aria-label="Connected record preparation"
        />
      </label>
      <p>
        Three clinical handoff checks plus five unresolved billing controls.
        This is not a payment probability or a complete CPT rule determination.
      </p>
      <p>
        CPT review for MSK RTM remains conditional on a qualifying ordered
        service and device. R27.0 or a camera session alone does not qualify. No
        practitioner time or device days are inferred from these assessments.
      </p>
      <ul>
        <li>
          Clinical note and plan:{' '}
          {record.approved ? 'test approval recorded' : 'missing'}
        </li>
        <li>
          Assessment review: {reviewed} / {record.sessions.length}
        </li>
        <li>
          Device qualification, eligible time, synchronous communication,
          payer/MAC/modifiers and coding-owner review: not established
        </li>
      </ul>
      <div className="care-choices">
        <Button
          disabled={
            busy ||
            !record.approved ||
            !record.sessions.length ||
            reviewed !== record.sessions.length
          }
          onClick={() => void command('handoff')}
        >
          Place in internal test billing queue
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            downloadJson(`${record.patientId}-test-billing-packet.json`, {
              testOnly: true,
              claimEnabled: false,
              record,
            })
          }
        >
          Export review packet
        </Button>
      </div>
      <p>
        {record.handoff
          ? `${record.handoff.status} · ${record.handoff.at}`
          : 'No billing handoff yet.'}{' '}
        No claim, email or external department transmission is sent.
      </p>
    </section>
  );
}
