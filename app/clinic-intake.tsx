'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  exampleEvaluation,
  parseEvaluation,
  compareEvaluations,
} from '@/lib/evaluation-import.mjs';

export type Evaluation = ReturnType<typeof parseEvaluation>;
export type Baseline = {
  evaluation: Evaluation;
  approvedAt: string;
  reviewer: string;
  sourceText: string;
};
export function downloadJson(name: string, value: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' }),
  );
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function ClinicIntake({
  baseline,
  setBaseline,
  assigned,
  onAssign,
  audit,
}: {
  baseline: Baseline | null;
  setBaseline: (value: Baseline) => void;
  assigned: boolean;
  onAssign: (profile: 'ataxia' | 'mobility' | 'cognition') => void;
  audit: (kind: string, detail: string) => void;
}) {
  const [sourceText, setSourceText] = useState('');
  const [candidate, setCandidate] = useState<Evaluation | null>(null);
  const [followup, setFollowup] = useState<Evaluation | null>(null);
  const [error, setError] = useState('');
  const [reviewer, setReviewer] = useState('Demo clinician');
  const [consent, setConsent] = useState(false);
  const [caregiver, setCaregiver] = useState(false);
  const [trained, setTrained] = useState(false);
  const [destination, setDestination] = useState<'baseline' | 'followup'>(
    'baseline',
  );
  function preview(text: string) {
    setCandidate(null);
    setError('');
    try {
      const value = parseEvaluation(
        text,
        [baseline?.evaluation.evaluationId, followup?.evaluationId].filter(
          (id): id is string => !!id,
        ),
      );
      setSourceText(text);
      setCandidate(value);
      audit(
        'Import validated',
        `${value.evaluationId}; patient match confirmed; pending clinician review.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed.');
    }
  }
  const comparison =
    baseline && followup
      ? compareEvaluations(baseline.evaluation, followup)
      : null;
  return (
    <section className="care-card">
      <div className="care-step">
        01 / ENROLL & ESTABLISH BASELINE
        <span>{assigned ? 'Plan assigned' : 'Setup needed'}</span>
      </div>
      <h2>Jordan Ellis · Patient record</h2>
      <p>Patient ID: demo-jordan · Single-patient demonstration</p>
      <details open={!assigned}>
        <summary>Enrollment & caregiver checklist</summary>
        <label className="care-ready">
          <input
            type="checkbox"
            checked={consent}
            disabled={assigned}
            onChange={(e) => {
              setConsent(e.target.checked);
              audit(
                'Demo consent',
                e.target.checked
                  ? 'Consent v1 confirmed in demonstration.'
                  : 'Consent confirmation removed.',
              );
            }}
          />{' '}
          Demo patient consent confirmed
        </label>
        <label className="care-ready">
          <input
            type="checkbox"
            checked={caregiver}
            disabled={assigned}
            onChange={(e) => setCaregiver(e.target.checked)}
          />{' '}
          Caregiver authority reviewed in this demonstration
        </label>
        <label className="care-ready">
          <input
            type="checkbox"
            checked={trained}
            disabled={assigned}
            onChange={(e) => setTrained(e.target.checked)}
          />{' '}
          Seated setup, stop control and device training reviewed
        </label>
      </details>
      <h3>Import an evaluation</h3>
      <p>
        JSON format · Synthetic data only · 100 KB maximum. PDFs, EHR
        connections and device adapters are planned.
      </p>
      <div className="care-choices">
        <Button
          variant="outline"
          onClick={() =>
            downloadJson('sample-baseline.json', exampleEvaluation)
          }
        >
          Download sample baseline
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setDestination('baseline');
            preview(JSON.stringify(exampleEvaluation, null, 2));
          }}
        >
          Preview sample baseline
        </Button>
        {baseline && (
          <Button
            variant="outline"
            onClick={() => {
              setDestination('followup');
              preview(
                JSON.stringify(
                  {
                    ...baseline.evaluation,
                    evaluationId: 'eval-jordan-followup-002',
                    evaluatedAt: new Date(Date.now() - 1000).toISOString(),
                    source: 'Synthetic follow-up fixture',
                    measurements: baseline.evaluation.measurements.map((m) => ({
                      ...m,
                      value: Math.round(m.value * 0.9 * 100) / 100,
                    })),
                  },
                  null,
                  2,
                ),
              );
            }}
          >
            Preview synthetic follow-up
          </Button>
        )}
      </div>
      <label className="care-field">
        Import destination
        <select
          value={destination}
          onChange={(e) => {
            setDestination(e.target.value as 'baseline' | 'followup');
            setCandidate(null);
          }}
        >
          <option value="baseline">Baseline evaluation</option>
          <option value="followup">Follow-up evaluation</option>
        </select>
      </label>
      <label className="care-field">
        Choose evaluation JSON
        <input
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setCandidate(null);
            if (file.size > 100000) {
              setError('File exceeds 100 KB.');
              return;
            }
            try {
              preview(await file.text());
            } catch {
              setError('Unable to read this file.');
            }
            e.target.value = '';
          }}
        />
      </label>
      <output className="care-notice">{error}</output>
      {candidate && (
        <div className="care-import-preview">
          <h3>Review before accepting</h3>
          <dl className="care-evidence">
            <dt>Patient match</dt>
            <dd>{candidate.patientId}</dd>
            <dt>Evaluation</dt>
            <dd>{candidate.evaluationId}</dd>
            <dt>Source</dt>
            <dd>{candidate.source}</dd>
            <dt>Evaluated</dt>
            <dd>{new Date(candidate.evaluatedAt).toLocaleString()}</dd>
            <dt>Protocol</dt>
            <dd>{candidate.protocolVersion}</dd>
            <dt>Setup</dt>
            <dd>{candidate.setup}</dd>
          </dl>
          {candidate.measurements.map((m) => (
            <p key={m.name}>
              <strong>
                {m.name}: {m.value} {m.unit}
              </strong>
              <br />
              {m.method} · {m.quality}
            </p>
          ))}
          <label className="care-field">
            Reviewing clinician (demo)
            <input
              value={reviewer}
              onChange={(e) => setReviewer(e.target.value)}
              maxLength={100}
            />
          </label>
          <Button
            disabled={
              !reviewer.trim() ||
              candidate.measurements.some((m) => m.quality !== 'accepted') ||
              (destination === 'baseline' ? !!baseline : !baseline)
            }
            onClick={() => {
              if (destination === 'baseline') {
                setBaseline({
                  evaluation: candidate,
                  sourceText,
                  reviewer: reviewer.trim(),
                  approvedAt: new Date().toISOString(),
                });
                audit(
                  'Baseline approved',
                  `${candidate.evaluationId} approved by ${reviewer.trim()}; source retained.`,
                );
              } else {
                setFollowup(candidate);
                audit(
                  'Follow-up accepted',
                  `${candidate.evaluationId} reviewed by ${reviewer.trim()}.`,
                );
              }
              setCandidate(null);
            }}
          >
            Accept{' '}
            {destination === 'baseline' ? 'as approved baseline' : 'follow-up'}{' '}
            (demo)
          </Button>
          <p className="care-hint">
            Low-quality measurements block acceptance. An approved baseline
            cannot be overwritten in this demo.
          </p>
        </div>
      )}
      {baseline && (
        <div className="care-complete">
          <strong>Approved baseline: {baseline.evaluation.evaluationId}</strong>
          <p>
            {baseline.reviewer} ·{' '}
            {new Date(baseline.approvedAt).toLocaleString()}
          </p>
          <Button
            variant="outline"
            onClick={() => downloadJson('baseline-evidence.json', baseline)}
          >
            Export baseline with original source
          </Button>
        </div>
      )}
      <Button
        className="care-primary"
        disabled={!baseline || !consent || !caregiver || !trained || assigned}
        onClick={() => {
          if (!baseline) return;
          onAssign(
            baseline.evaluation.profile as 'ataxia' | 'mobility' | 'cognition',
          );
          audit(
            'Plan assigned',
            `${baseline.evaluation.profile}-v1 linked to ${baseline.evaluation.evaluationId}; caregiver and setup checks confirmed.`,
          );
        }}
      >
        {assigned
          ? 'Care plan assigned to patient demo'
          : 'Assign care plan to patient demo'}
      </Button>
      {comparison && (
        <>
          <h3>Baseline comparison</h3>
          <p>{comparison.reason}</p>
          <p>Paired values use the same scale within each measurement. Numeric change does not establish improvement or treatment effect.</p>
          <div className="care-quality-chart">{comparison.changes.filter(m=>m.delta !== null && m.baseline !== null).map(m=><article key={`plot-${m.name}`}><h4>{m.name} · {m.unit}</h4><p>Baseline: {m.baseline}</p><div className="care-quality-bar"><div style={{width:`${100*m.baseline!/Math.max(m.baseline!,m.followup,1)}%`}} /></div><p>Follow-up: {m.followup}</p><div className="care-quality-bar"><div style={{width:`${100*m.followup/Math.max(m.baseline!,m.followup,1)}%`,background:'#795548'}} /></div><p>Change: {m.delta!>0?'+':''}{m.delta} {m.unit}</p></article>)}</div>
          {comparison.changes.map((m) => (
            <p key={m.name}>
              <strong>{m.name}</strong>: {m.baseline ?? 'Missing'} →{' '}
              {m.followup} {m.unit}
              <br />
              Change:{' '}
              {m.delta === null
                ? 'Not comparable'
                : `${m.delta > 0 ? '+' : ''}${m.delta} ${m.unit}`}
              <br />
              <small>{m.reason}</small>
            </p>
          ))}
          <Button
            variant="outline"
            onClick={() =>
              downloadJson('evaluation-comparison.json', {
                baseline,
                followup,
                comparison,
                synthetic: true,
              })
            }
          >
            Export comparison evidence
          </Button>
        </>
      )}
    </section>
  );
}
