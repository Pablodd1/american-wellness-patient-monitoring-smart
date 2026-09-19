'use client';

import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  CalendarDays,
  ClipboardCheck,
  FileText,
  ShieldAlert,
  Users,
  Video,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  billingSummary,
  DOCUMENTS,
  draftNote,
  makePatients,
  PERIOD,
  recordDocument,
  recordEvent,
  RULESET,
  type DemoPatient,
} from '@/lib/mission-control.mjs';
import { downloadJson } from './clinic-intake';
import './mission-control.css';

function Progress({ value, label }: { value: number; label: string }) {
  return (
    <div className="mc-progress">
      <div>
        <span>{label}</span>
        <strong>{value}%</strong>
      </div>
      <progress max="100" value={value} aria-label={label} />
    </div>
  );
}

function OutcomeChart({
  patient,
  metric,
  label,
  unit,
}: {
  patient: DemoPatient;
  metric: 'tug' | 'sara';
  label: string;
  unit: string;
}) {
  const points = patient.points;
  const first = points[0][metric],
    last = points[points.length - 1][metric];
  return (
    <section className="mc-chart">
      <div className="mc-chart-title">
        <h3>{label}</h3>
        <span>{unit}</span>
      </div>
      <p className="mc-chart-number">
        {last}
        <small> {unit}</small>
        <span>
          {last - first > 0 ? '+' : ''}
          {last - first} from baseline
        </span>
      </p>
      {/* An SVG chart needs an image role; replacing it with img loses its vector content. */}
      {/* oxlint-disable jsx-a11y/prefer-tag-over-role */}
      <svg
        viewBox="0 0 360 160"
        role="img"
        aria-label={`${label}: ${points.map((p) => `${p.date}: ${p[metric]} ${unit}`).join(', ')}. Synthetic clinician measurements.`}
      >
        {[0, 10, 20, 30, 40].map((v) => (
          <g key={v}>
            <line
              x1="34"
              x2="342"
              y1={130 - v * 2.8}
              y2={130 - v * 2.8}
              stroke="#dce5ee"
            />
            <text x="6" y={134 - v * 2.8}>
              {v}
            </text>
          </g>
        ))}
        <polyline
          fill="none"
          stroke={patient.tone === 'urgent' ? '#b74632' : '#246d81'}
          strokeWidth="3"
          points={points
            .map((p, i) => `${42 + i * 96},${130 - p[metric] * 2.8}`)
            .join(' ')}
        />
        {points.map((p, i) => (
          <g key={p.date}>
            <circle
              cx={42 + i * 96}
              cy={130 - p[metric] * 2.8}
              r="5"
              fill={patient.tone === 'urgent' ? '#b74632' : '#246d81'}
            />
            <text x={42 + i * 96} y="153" textAnchor="middle">
              Sep {Number(p.date.slice(-2))}
            </text>
          </g>
        ))}
      </svg>
      {/* oxlint-enable jsx-a11y/prefer-tag-over-role */}
      <p>
        Clinician{' '}
        {metric === 'tug'
          ? 'timed; same setup and assistance'
          : 'scored; full SARA'}
        . Lower scores/time are descriptive; interpretation requires review.
      </p>
    </section>
  );
}

export default function MissionControl({
  liveCount,
  onLive,
  onReview,
}: {
  liveCount: number;
  onLive: () => void;
  onReview: () => void;
}) {
  const [patients, setPatients] = useState(makePatients);
  const [selected, setSelected] = useState('demo-cameron');
  const [tab, setTab] = useState<
    'overview' | 'billing' | 'note' | 'followup' | 'evidence'
  >('overview');
  const [notice, setNotice] = useState('');
  const [reviewKey, setReviewKey] = useState('baseline');
  const [minutes, setMinutes] = useState('10');
  const [interaction, setInteraction] = useState(true);
  const [timeDetail, setTimeDetail] = useState(
    'Reviewed patient data and discussed the existing plan with caregiver.',
  );
  const [reminderDate, setReminderDate] = useState('2026-09-20T10:00');
  const [channel, setChannel] = useState('Portal');
  const [message, setMessage] = useState(
    'Your scheduled check-in is ready. Please open your care plan or contact the clinic for help.',
  );
  const [report, setReport] = useState('No new concern');
  const patient = patients.find((p) => p.id === selected)!;
  const billing = billingSummary(patient);
  function update(fn: (p: DemoPatient) => DemoPatient) {
    setPatients((previous) =>
      previous.map((p) => (p.id === selected ? fn(p) : p)),
    );
  }
  function choose(id: string) {
    setSelected(id);
    setNotice('');
    setReport('No new concern');
    setReviewKey('baseline');
    setMinutes('10');
    setInteraction(true);
    setTimeDetail('Reviewed patient data and discussed the existing plan with caregiver.');
    setReminderDate('2026-09-20T10:00');
    setChannel('Portal');
    setMessage('Your scheduled check-in is ready. Please open your care plan or contact the clinic for help.');
  }
  function event(kind: string, detail: string, amount = 0) {
    return {
      id: `${selected}-${kind}-${crypto.randomUUID()}`,
      patientId: selected,
      date: PERIOD.asOf,
      kind,
      minutes: amount,
      eligible: ['management', 'interactive'].includes(kind),
      duplicate: false,
      detail,
      actor: 'Demo clinician · simulated',
    };
  }
  function logTime() {
    const amount = Number(minutes);
    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      amount > 120 ||
      !timeDetail.trim()
    )
      return;
    const management = event('management', `SIMULATED: ${timeDetail}`, amount),
      call = event(
        'interactive',
        'SIMULATED synchronous patient/caregiver communication; minutes included in the management entry.',
      );
    update((p) => {
      const next = recordEvent(p, management);
      return interaction ? recordEvent(next, call) : next;
    });
    setNotice(
      'Simulated time recorded. Note and billing reviews are now pending because evidence changed.',
    );
  }
  function exportPacket() {
    downloadJson(`synthetic-${patient.id}-${PERIOD.month}.json`, {
      synthetic: true,
      claimSubmissionEnabled: false,
      generatedAt: new Date().toISOString(),
      rules: RULESET,
      period: PERIOD,
      patient,
      billing,
      note: patient.note || draftNote(patient),
      limitations: [
        'Fixture device events are not real transmissions',
        'No production PHI storage, claim submission or messaging integration',
        'Local MAC and coding owner approval pending',
      ],
    });
  }
  const due = patient.assessments.filter((a) => a.date <= PERIOD.asOf);
  const completedDue = due.filter((a) => a.complete).length;
  const attention = patients.filter((p) => p.tone === 'urgent').length;
  return (
    <div className="mc-shell">
      <div className="mc-banner">
        <ShieldAlert size={19} />
        <div>
          <strong>Synthetic clinic demonstration</strong>
          <span>
            {' '}
            All five people, clinical scores, device days and approvals are
            fictional. Session changes clear on refresh. Export a packet to keep
            your test.
          </span>
        </div>
      </div>
      <div className="mc-topline">
        <div>
          <p className="mc-eyebrow">AMERICAN WELLNESS · CLINIC OPERATIONS</p>
          <h2>Every patient. A clear next step.</h2>
          <p>
            Clinical trajectory first. Documentation readiness alongside it.
          </p>
        </div>
        <div className="mc-period">
          <CalendarDays size={19} />
          <span>
            September 2026
            <br />
            <small>Demo snapshot · September 19</small>
          </span>
        </div>
      </div>
      <div className="mc-kpis">
        <div>
          <Users />
          <span>Synthetic patients</span>
          <strong>5</strong>
        </div>
        <div className="mc-alert-kpi">
          <ShieldAlert />
          <span>Priority clinical review</span>
          <strong>{attention}</strong>
        </div>
        <div>
          <ClipboardCheck />
          <span>Complete demo packets</span>
          <strong>
            {patients.filter((p) => billingSummary(p).percent === 100).length}
            <small> / 5</small>
          </strong>
        </div>
        <div>
          <Video />
          <span>Live demo sessions</span>
          <strong>{liveCount}</strong>
          <button onClick={onReview}>Review real camera evidence →</button>
        </div>
      </div>
      <div className="mc-layout">
        <aside className="mc-roster">
          <div className="mc-roster-heading">
            <h3>Patient panel</h3>
            <small>5 fictional cases</small>
          </div>
          {patients.map((p) => (
            <button
              key={p.id}
              className={`mc-patient ${p.id === selected ? 'mc-selected' : ''}`}
              aria-pressed={p.id === selected}
              onClick={() => choose(p.id)}
            >
              <span className="mc-avatar">
                {p.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')}
              </span>
              <span>
                <strong>{p.name}</strong>
                <span className={`mc-tag mc-${p.tone}`}>{p.scenario}</span>
                <Progress
                  value={billingSummary(p).percent}
                  label="Documentation"
                />
              </span>
            </button>
          ))}
          <div className="mc-live">
            <Video size={23} />
            <h3>Live camera demonstration</h3>
            <p>
              The patient selected above has a separate saved workflow. Camera evidence stays
              separate from these five fixture histories.
            </p>
            <Button variant="outline" onClick={onLive}>
              Open patient assessment
            </Button>
            <Button variant="ghost" onClick={onReview}>
              Review current patient results
            </Button>
          </div>
        </aside>
        <main className="mc-main" aria-label="Selected synthetic patient">
          <section className="mc-patient-heading">
            <div>
              <p className="mc-eyebrow">SYNTHETIC PATIENT · {patient.id}</p>
              <h2>{patient.name}</h2>
              <p>
                {patient.caregiver} · Physician-led coordination and mobility
                plan
              </p>
              <div className="mc-diagnoses">
                {patient.diagnoses.map((d) => (
                  <span key={d.code}>
                    <b>{d.code}</b> {d.label}
                  </span>
                ))}
              </div>
              <small>
                Fixture diagnoses documented by a simulated clinician. ICD-10
                supports the clinical record; it does not establish coverage.
              </small>
            </div>
            <div className="mc-packet">
              <Progress
                value={billing.percent}
                label="Documentation preparation"
              />
              <small>
                Evidence checklist completion, not payment probability.
              </small>
              <Button variant="outline" onClick={exportPacket}>
                <FileText size={16} /> Export demo packet
              </Button>
            </div>
          </section>
          <nav className="mc-tabs" aria-label="Patient details">
            {(
              [
                ['overview', 'Outcomes'],
                ['billing', 'Billing readiness'],
                ['note', 'Medical note'],
                ['followup', 'Plan & follow-up'],
                ['evidence', 'Evidence log'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                aria-current={tab === id ? 'page' : undefined}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </nav>
          <output className="mc-notice">{notice}</output>
          {tab === 'overview' && (
            <>
              <section className={`mc-concern mc-${patient.tone}`}>
                <Activity size={22} />
                <div>
                  <strong>{patient.scenario}</strong>
                  <p>{patient.concern}</p>
                  <small>
                    Prewritten demonstration scenario, not an AI assessment.
                  </small>
                </div>
                <Button variant="outline" onClick={() => setTab('followup')}>
                  Review plan <ArrowRight size={15} />
                </Button>
              </section>
              <div className="mc-charts">
                <OutcomeChart
                  patient={patient}
                  metric="tug"
                  label="Timed Up and Go"
                  unit="seconds"
                />
                <OutcomeChart
                  patient={patient}
                  metric="sara"
                  label="Ataxia severity · SARA"
                  unit="/ 40"
                />
              </div>
              <section className="mc-card">
                <h3>Safety and functional context</h3>
                <div className="mc-falls">
                  {patient.points.map((p) => (
                    <div key={p.date}>
                      <div className="mc-fall-track">
                        <span
                          style={{
                            height: `${Math.max(4, (p.falls / 4) * 100)}%`,
                          }}
                        />
                      </div>
                      <strong>{p.falls}</strong>
                      <small>Sep {Number(p.date.slice(-2))}</small>
                    </div>
                  ))}
                  <p>
                    <b>Reported falls</b>
                    <br />
                    Preceding 7 days at each visit. These windows overlap; do
                    not add them together.
                  </p>
                </div>
                <p>
                  <b>Functional goal:</b> {patient.goal}
                </p>
                <p>
                  <b>Not measured here:</b> swallowing safety, cognition,
                  medication benefit, clinical range of motion, or an automated
                  SARA score. Face landmarks are acquisition feedback.
                </p>
              </section>
              <section className="mc-card">
                <h3>Assigned assessments · clinical plan</h3>
                <Progress
                  value={Math.round((completedDue / due.length) * 100)}
                  label={`${completedDue} of ${due.length} assessments due by September 19 completed`}
                />
                <p>
                  Illustrative physician-assigned schedule. Completion is
                  separate from CPT evidence; a camera task is not a full
                  clinical assessment.
                </p>
                <ul className="mc-checks">
                  {patient.assessments.map((a) => (
                    <li key={a.id}>
                      <span
                        className={
                          a.complete ? 'mc-check-done' : 'mc-check-missing'
                        }
                      >
                        {a.complete ? '✓' : '○'}
                      </span>
                      <span>
                        <b>{a.date}</b> · {a.label}
                        <small>
                          {a.complete
                            ? 'Completed in fixture'
                            : a.date > PERIOD.asOf
                              ? 'Scheduled · not yet due'
                              : 'Overdue · follow up with the care team'}
                        </small>
                        {!a.complete && a.date <= PERIOD.asOf && (
                          <Button
                            variant="outline"
                            onClick={() => {
                              const entry = event(
                                'assessment',
                                `SIMULATED completion of ${a.label}; original due date ${a.date}. No clinical score invented.`,
                              );
                              update((p) => ({
                                ...recordEvent(p, entry),
                                assessments: p.assessments.map((item) =>
                                  item.id === a.id
                                    ? { ...item, complete: true }
                                    : item,
                                ),
                              }));
                              setNotice(
                                'Simulated assessment completion recorded. Clinical completion updated; RTM device days and minutes unchanged.',
                              );
                            }}
                          >
                            Record simulated completion
                          </Button>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="mc-card">
                <h3>Next work for the care team</h3>
                <ul>
                  {billing.missing.slice(0, 4).map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                  {!billing.missing.length && (
                    <li>
                      Demo packet complete. A real deployment still needs
                      device, compliance and local coding approval.
                    </li>
                  )}
                </ul>
                <Button variant="outline" onClick={() => setTab('billing')}>
                  Open requirement checklist
                </Button>
              </section>
              <details className="mc-card">
                <summary>View exact clinical values and source</summary>
                <table>
                  <caption>
                    Synthetic clinician-entered assessments, same method and
                    setup across visits. No causal treatment inference.
                  </caption>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>TUG · sec</th>
                      <th>SARA · /40</th>
                      <th>Falls · preceding 7d</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patient.points.map((p) => (
                      <tr key={p.date}>
                        <td>{p.date}</td>
                        <td>{p.tug}</td>
                        <td>{p.sara}</td>
                        <td>{p.falls}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          )}
          {tab === 'billing' && (
            <>
              <section className="mc-card mc-policy">
                <h3>Candidate RTM codes · human coding review required</h3>
                <p>
                  MSK therapeutic monitoring is the candidate pathway only when
                  the ordered service and device qualify. Face observation alone
                  creates no billable code. Clinical improvement is not a
                  billing requirement.
                </p>
                <p>
                  <b>Data window:</b> {PERIOD.start}–{PERIOD.end} (30 days).{' '}
                  <b>Management:</b> September calendar month. Counts stop at{' '}
                  {PERIOD.asOf}.
                </p>
                <p>
                  Do not combine 98985 with 98977 for the same window, or 98979
                  with 98980 for the same month. No RPM/RTM overlap or duplicate
                  time.
                </p>
              </section>
              <div className="mc-charts">
                {billing.cards.map((c) => (
                  <section className="mc-card" key={c.title}>
                    <p className="mc-eyebrow">{c.title}</p>
                    <h3 className="mc-code">{c.code}</h3>
                    <p>{c.detail}</p>
                    <Progress
                      value={c.percent}
                      label={`${c.title} checklist`}
                    />
                    <ul className="mc-checks">
                      {c.checks.map((check) => (
                        <li key={check.key}>
                          <span
                            className={
                              check.done ? 'mc-check-done' : 'mc-check-missing'
                            }
                          >
                            {check.done ? '✓' : '○'}
                          </span>
                          <span>
                            {check.label}
                            <small>
                              {check.done
                                ? 'Documented in demo'
                                : 'Missing / requires review'}
                            </small>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
              <section className="mc-card">
                <h3>Additional and initial services</h3>
                <p>
                  <b>98981:</b> {billing.additionalUnits} potential additional
                  20-minute unit{billing.additionalUnits === 1 ? '' : 's'} after
                  98980, subject to the same required evidence and payer edits.
                  This is a threshold calculation, not approved units.
                </p>
                <p>
                  <b>98975:</b> initial setup / education is{' '}
                  {patient.documents.education
                    ? 'documented in this fixture'
                    : 'missing'}
                  . It is tracked once per episode, separately from the monthly
                  readiness percentage. Applicable setup-day threshold and
                  episode eligibility remain a coding-owner review; no automatic
                  setup charge.
                </p>
              </section>
              <section className="mc-card">
                <h3>Rehearse a documentation review</h3>
                <p>
                  Changes apply only to {patient.name}. Updating upstream
                  evidence reopens the note and final review.
                </p>
                <label>
                  Review item
                  <select
                    value={reviewKey}
                    onChange={(e) => setReviewKey(e.target.value)}
                  >
                    {DOCUMENTS.map((d) => (
                      <option key={d.key} value={d.key}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </label>
                <Button
                  onClick={() => {
                    update((p) => recordDocument(p, reviewKey));
                    setNotice(
                      'Simulated evidence review saved; percentages recalculated. No real attestation created.',
                    );
                  }}
                >
                  Record simulated review
                </Button>
              </section>
              <section className="mc-card">
                <h3>Rehearse a practitioner time entry</h3>
                <p>
                  Only qualified human treatment-management work counts. The
                  same minutes must never be used for another billed service.
                  Camera running time, exercise, AI processing and reminders are
                  excluded.
                </p>
                <div className="mc-form-grid">
                  <label>
                    Minutes
                    <input
                      type="number"
                      min="1"
                      max="120"
                      value={minutes}
                      onChange={(e) => setMinutes(e.target.value)}
                    />
                  </label>
                  <label>
                    Work performed
                    <input
                      value={timeDetail}
                      onChange={(e) => setTimeDetail(e.target.value)}
                    />
                  </label>
                </div>
                <label className="mc-inline">
                  <input
                    type="checkbox"
                    checked={interaction}
                    onChange={(e) => setInteraction(e.target.checked)}
                  />{' '}
                  Included a synchronous patient/caregiver conversation
                </label>
                <Button
                  onClick={logTime}
                  disabled={
                    !timeDetail.trim() ||
                    !Number.isFinite(Number(minutes)) ||
                    Number(minutes) <= 0 ||
                    Number(minutes) > 120
                  }
                >
                  Record simulated management event
                </Button>
              </section>
              <section className="mc-card mc-policy">
                <h3>Production claim gate remains closed</h3>
                <p>
                  Even 100% means the selected demo checklist is complete. The
                  real app has no approved medical-device qualification, local
                  MAC configuration, claim submission or production compliance
                  sign-off. Commercial insurance and Medicare Advantage require
                  separate rules. Amounts are not estimated without locality and
                  practitioner details.
                </p>
                <Button disabled>Claim submission unavailable</Button>
                <details>
                  <summary>Rule version and official sources</summary>
                  <p>
                    {RULESET.id} · CPT effective {RULESET.effectiveFrom}–
                    {RULESET.effectiveThrough}; this ICD-10 release ends{' '}
                    {RULESET.icdThrough}. Reviewed {RULESET.reviewedAt}.{' '}
                    {RULESET.jurisdiction}.
                  </p>
                  <ul>
                    {RULESET.sources.map(([name, url]) => (
                      <li key={url}>
                        <a href={url} target="_blank" rel="noreferrer">
                          {name}
                        </a>
                      </li>
                    ))}
                  </ul>
                </details>
              </section>
            </>
          )}
          {tab === 'note' && (
            <section className="mc-card">
              <h3>Evidence-linked medical note</h3>
              <p>
                A deterministic draft from this patient’s fixture data. No
                external AI model is called. The clinician supplies
                interpretation, disposition and plan changes.
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  update((p) => {
                    const documents = { ...p.documents };
                    delete documents.note;
                    delete documents.coder;
                    return {
                      ...p,
                      note: draftNote(p),
                      documents,
                      noteSigned: false,
                    };
                  });
                  setNotice(
                    'Draft generated from this patient’s evidence. Review required.',
                  );
                }}
              >
                Generate / refresh draft
              </Button>
              <label>
                Review and edit synthetic note
                <textarea
                  rows={19}
                  value={patient.note}
                  placeholder="Generate a draft to review the source-linked clinical and billing summary."
                  onChange={(e) => {
                    const value = e.target.value;
                    update((p) => {
                      const documents = { ...p.documents };
                      delete documents.note;
                      delete documents.coder;
                      return {
                        ...p,
                        note: value,
                        documents,
                        noteSigned: false,
                      };
                    });
                  }}
                />
              </label>
              <Button
                disabled={!patient.note.trim() || patient.noteSigned}
                onClick={() => {
                  update((p) => recordDocument(p, 'note'));
                  setNotice(
                    'Simulated note review recorded. Final billing review remains separate.',
                  );
                }}
              >
                {patient.noteSigned
                  ? 'Note review recorded · simulated'
                  : 'Record simulated note review'}
              </Button>
              <p>
                This demo action is not an authenticated clinical signature.
                Editing the note invalidates its previous review.
              </p>
            </section>
          )}
          {tab === 'followup' && (
            <>
              <section className="mc-card">
                <h3>Physician-directed plan</h3>
                <p>{patient.plan}</p>
                <p>
                  <b>Goal:</b> {patient.goal}
                </p>
                <p>
                  <b>Next decision:</b> {patient.concern}
                </p>
                <p>
                  Daily: patient/caregiver reports coordination,
                  falls/near-falls, speech or swallowing concerns, fatigue,
                  daily function and medication concerns. New or worsening
                  concerns route to clinician review; a missed assessment is not
                  recorded as normal.
                </p>
              </section>
              <section className="mc-card">
                <h3>Patient / caregiver → clinic demonstration</h3>
                <p>
                  Rehearse a daily check-in for {patient.name}. This creates a
                  synthetic clinical event, not a qualifying device day or
                  practitioner time.
                </p>
                <label>
                  Daily check-in
                  <select
                    value={report}
                    onChange={(e) => setReport(e.target.value)}
                  >
                    <option>No new concern</option>
                    <option>New or worsening concern — clinician review</option>
                    <option>Unable to complete — needs assistance</option>
                  </select>
                </label>
                <Button
                  onClick={() => {
                    const e = event(
                      'check-in',
                      `Synthetic caregiver check-in: ${report}`,
                    );
                    update((p) => ({
                      ...recordEvent(p, e),
                      concern:
                        report === 'No new concern'
                          ? 'Latest caregiver check-in reports no new concern; existing trend still requires review.'
                          : report,
                      tone: report.startsWith('New') ? 'urgent' : p.tone,
                    }));
                    setNotice(
                      'Synthetic check-in reached this patient’s clinic record. Previous note and billing reviews reopened.',
                    );
                  }}
                >
                  Submit synthetic check-in
                </Button>
              </section>
              <section className="mc-card">
                <h3>Appointment and reminder draft</h3>
                <p>
                  Prepare an exercise check-in, follow-up call or reassessment
                  invitation. Nothing is sent or booked. Delivery, consent,
                  opt-out and failure handling need a production messaging
                  integration.
                </p>
                <div className="mc-form-grid">
                  <label>
                    Planned local date / time
                    <input
                      type="datetime-local"
                      value={reminderDate}
                      onChange={(e) => setReminderDate(e.target.value)}
                    />
                  </label>
                  <label>
                    Channel
                    <select
                      value={channel}
                      onChange={(e) => setChannel(e.target.value)}
                    >
                      <option>Portal</option>
                      <option>Text</option>
                      <option>Email</option>
                      <option>Appointment request</option>
                    </select>
                  </label>
                </div>
                <label>
                  Minimal reminder text
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </label>
                <Button
                  disabled={!reminderDate || !message.trim()}
                  onClick={() => {
                    const draft = {
                      id: crypto.randomUUID(),
                      date: reminderDate,
                      channel,
                      text: message,
                      status: 'Draft only — not sent / not booked',
                    };
                    update((p) => ({
                      ...p,
                      reminders: [...p.reminders, draft],
                    }));
                    setNotice(
                      'Reminder draft saved for this synthetic patient. No communication sent.',
                    );
                  }}
                >
                  Save follow-up draft
                </Button>
                <ul>
                  {patient.reminders.map((r) => (
                    <li key={r.id}>
                      <b>
                        {r.channel} · {r.date.replace('T', ' ')}
                      </b>
                      <p>{r.text}</p>
                      <small>{r.status}</small>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
          {tab === 'evidence' && (
            <>
              <section className="mc-card">
                <h3>Reconstructable demonstration evidence</h3>
                <p>
                  {billing.days} distinct data days · {billing.minutes}{' '}
                  practitioner minutes ·{' '}
                  {billing.interactive
                    ? 'interactive communication present'
                    : 'interactive communication missing'}
                  . Every item below belongs to {patient.id}. Source device
                  entries are fictional, never actual camera transmissions.
                </p>
                <div className="mc-table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Source / event</th>
                        <th>Evidence</th>
                        <th>Minutes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {patient.events
                        .slice()
                        .reverse()
                        .map((e) => (
                          <tr key={e.id}>
                            <td>{e.date}</td>
                            <td>
                              {e.actor}
                              <br />
                              <small>
                                {e.kind} · {e.id}
                              </small>
                            </td>
                            <td>
                              {e.detail}
                              <br />
                              <b>
                                {e.eligible
                                  ? 'Fixture eligibility only'
                                  : 'Excluded from billing counters'}
                              </b>
                            </td>
                            <td>
                              {e.kind === 'management' && e.eligible
                                ? e.minutes
                                : '—'}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <section className="mc-card">
                <h3>Documentation sources</h3>
                <ul>
                  {DOCUMENTS.map((d) => (
                    <li key={d.key}>
                      <b>{d.label}</b>
                      <p>
                        {patient.documents[d.key]
                          ? `${patient.documents[d.key].date} · ${patient.documents[d.key].actor} · ${patient.documents[d.key].detail}`
                          : `Missing · owner: ${d.owner}`}
                      </p>
                    </li>
                  ))}
                </ul>
                <Button variant="outline" onClick={exportPacket}>
                  Export this evidence packet
                </Button>
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
