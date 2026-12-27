'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  RefreshCw,
  Camera,
  House,
  Users,
  Activity,
  ClipboardList,
  ShieldCheck,
  ArrowUpRight,
  VideoOff,
} from 'lucide-react';
import RoomAlerts from './room-alerts';
import WorkflowHelp from '../workflow-help';
import Hardware from './hardware';
import Preview from './preview';
import {
  channels,
  currentDate,
  isOpen,
  reminderKinds,
  visitTypes,
  type Board,
  type Person,
} from '@/lib/monitor';
import { programs, payers, settings, floridaReview } from '@/lib/fl-review';
import './clinic.css';
import './control.css';
type Send = (kind: string, values?: Record<string, unknown>) => void;
const place = (p: Person) => (p.room ? 'Room ' + p.room : 'Home');
const when = (v: string) => new Date(v).toLocaleString();
const url = (p: Person, ws = 'mission') =>
  '/?workspace=' + ws + '&patient=' + encodeURIComponent(p.patient);
function Tabs({
  items,
  value,
  onChange,
}: {
  items: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="mc-tabs">
      {items.map((t) => (
        <button key={t} aria-pressed={t === value} onClick={() => onChange(t)}>
          {t}
        </button>
      ))}
    </div>
  );
}
function queuedKey(p: Person) {
  return (
    p.events.find((e) =>
      ['return', 'handoff', 'policy', 'transfer'].includes(e.kind),
    )?.event ?? ''
  );
}
function Billing({
  p,
  send,
  biller,
}: {
  p: Person;
  send: Send;
  biller: boolean;
}) {
  const base = p.policy ?? {
    payer: 'Unverified',
    program: 'Clinical only',
    setting: 'Unverified',
    plan: '',
    date: currentDate(),
  };
  const [draft, set] = useState(base);
  const dirty = JSON.stringify(draft) !== JSON.stringify(base);
  const rules = floridaReview(draft);
  const queued = p.events.find((e) =>
    ['return', 'handoff', 'transfer', 'policy'].includes(e.kind),
  );
  const routed =
    queued?.kind === 'handoff' && queued.revision === p.revision && !!p.handoff;
  const returned = queued?.kind === 'return' && queued.revision === p.revision;
  const checks = [
    p.approved,
    p.consent,
    !!p.icd,
    p.history.length > 0 && !p.pending && !p.held,
    !!p.policy,
    !!p.handoff,
  ];
  const count = checks.filter(Boolean).length;
  return (
    <section className="mc-panel">
      <div className="mc-row">
        <h2>Florida · billing review</h2>
        <span className="mc-flag">Claim locked</span>
      </div>
      <p>
        {rules.rule} · ICD-10-CM {p.icd || 'pending'} · verify the service-date
        edition. Zero verified device days and zero eligible minutes.
      </p>
      {!biller && (
        <>
          <label>
            Chart preparation · {count} of {checks.length} items{' '}
            <progress value={count} max={checks.length} />
          </label>
          <p>
            Plan, test consent, diagnosis, resolved assessments, review profile
            and internal packet. This measures documentation only.
          </p>
        </>
      )}
      <fieldset disabled={biller} className="mc-fields">
        {(
          [
            ['payer', 'Payer', payers],
            ['program', 'Service', programs],
            ['setting', 'Care setting', settings],
          ] as const
        ).map(([k, label, choices]) => (
          <label key={k}>
            {label}
            <select
              value={draft[k]}
              onChange={(e) => set({ ...draft, [k]: e.target.value })}
            >
              {choices.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Date of service
          <input
            type="date"
            value={draft.date}
            onChange={(e) => set({ ...draft, date: e.target.value })}
          />
        </label>
        <label>
          Plan name · fictional
          <input
            maxLength={90}
            value={draft.plan}
            onChange={(e) => set({ ...draft, plan: e.target.value })}
          />
        </label>
      </fieldset>
      {!biller && (
        <button
          disabled={!!p.policy && !dirty}
          onClick={() => send('policy', draft)}
        >
          Save Florida review profile
        </button>
      )}
      {dirty && <p>Unsaved preview. Save the profile before routing.</p>}
      <h3>Code review</h3>
      {rules.codes.length ? (
        <>
          <p>
            2026 Medicare FFS reference only. Choose one supply tier and one
            management base. Verify separate 30-day and calendar-month windows.
            Camera time, examples and reminders earn no credit.
          </p>
          {rules.codes.map(([code, desc]) => (
            <div className="mc-reading" key={code}>
              <strong>{code}</strong> {desc}
            </div>
          ))}
        </>
      ) : (
        <p>
          No automatic code selection for this payer, setting, date or service.
          Confirm coverage and local requirements before assigning any code.
        </p>
      )}
      <ul>
        {rules.checks.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <details>
        <summary>Official review sources</summary>
        {rules.sources.map(([name, href]) => (
          <a
            className="mc-source"
            key={href}
            href={href}
            target="_blank"
            rel="noreferrer"
          >
            {name} ↗
          </a>
        ))}
      </details>
      <p>
        {routed
          ? 'In coding review · verify current evidence'
          : returned
            ? 'Returned to clinician for supporting evidence'
            : 'Awaiting internal review'}{' '}
        · all transmissions disabled.
      </p>
      {!biller ? (
        <>
          <p>
            {returned
              ? 'Update the clinical evidence or review profile before routing again.'
              : routed
                ? 'The billing specialist can return this packet for more evidence.'
                : 'Resolve holds, review each check-in and prepare the packet in the clinical chart first.'}
          </p>
          <a href={url(p)}>Open clinical review ↗</a>{' '}
          <button
            disabled={
              !p.handoff ||
              !p.policy ||
              dirty ||
              p.held ||
              !!p.pending ||
              !p.consent ||
              !p.icd ||
              !p.history.length ||
              returned ||
              routed
            }
            onClick={() => send('handoff')}
          >
            Route to billing specialist
          </button>
        </>
      ) : (
        <button disabled={!routed || !p.policy} onClick={() => send('return')}>
          Return for evidence
        </button>
      )}
      {routed && p.policy && !dirty && (
        <>
          <details>
            <summary>Review packet contents</summary>
            <p>
              Fictional record · {p.name} · revision {p.revision} · routed{' '}
              {when(queued.at)}
            </p>
            <p>
              {p.policy.payer} · {p.policy.program} · {p.policy.setting} ·{' '}
              {p.policy.date} · {p.icd}
            </p>
            <p>
              Includes the review checklist and reference links. Excludes notes,
              recordings and device readings. No billing credit.
            </p>
          </details>
          <a
            download="fictional-review.json"
            href={'/api/monitor?packet=' + encodeURIComponent(queued.event)}
          >
            Download fictional review packet
          </a>
        </>
      )}
      <p>Human review required. The sandbox cannot submit claims.</p>
    </section>
  );
}
function Trends({ p, send }: { p: Person; send: Send }) {
  const [metric, setMetric] = useState('Blood pressure');
  const [bench, switchSource] = useState(false);
  const readings = p.readings.filter(
    (r) =>
      r.metric === metric && r.quality.startsWith('Tenovi bench') === bench,
  );
  const ready =
    p.devices.length === 3 &&
    p.devices.every((d) => d.assignment_version === p.version);
  const vals = readings.map((r) => Number(r.value.split('/')[0])).reverse();
  const lo = Math.min(...vals) - 2,
    hi = Math.max(...vals) + 2;
  return (
    <>
      <section className="mc-panel">
        <div className="mc-row">
          <h2>Monitoring</h2>
          <span className="mc-chip">
            {bench ? 'Bench · no billing' : 'Simulated only'}
          </span>
        </div>
        <Tabs
          items={['Simulated', 'Device bench']}
          value={bench ? 'Device bench' : 'Simulated'}
          onChange={(x) => switchSource(x === 'Device bench')}
        />
        {bench &&
          (p.canSync ? (
            <button
              disabled={!ready || !p.approved || !p.consent}
              onClick={() => send('sync')}
            >
              Sync Tenovi test devices
            </button>
          ) : (
            <p>No authorized test device link for this assignment.</p>
          ))}
        <Tabs
          items={['Blood pressure', 'Weight', 'Heart rate', 'HRV', 'Movement']}
          value={metric}
          onChange={setMetric}
        />
        {metric === 'Movement' ? (
          <>
            <p>
              Saved camera summaries and participant reports. Movement patterns
              are unvalidated. A missed measurement is not a health score.
            </p>
            {!p.history.length && <strong>No saved camera reports</strong>}
            {p.history.map((h, i) => (
              <details key={i}>
                <summary>
                  {when(h.receivedAt)} · {h.actor} · {h.status}
                </summary>
                <p>{h.cameraSummary || 'No camera data'}</p>
              </details>
            ))}
            <a href={url(p)}>Open assessment review ↗</a>
          </>
        ) : (
          <>
            {readings.length ? (
              <>
                <strong className="mc-large">
                  {readings[0].value} {readings[0].unit}
                </strong>
                <p>
                  {readings[0].quality} ·{' '}
                  {metric === 'HRV'
                    ? 'derived from synthetic beat intervals'
                    : 'Tenovi format'}{' '}
                  · {when(readings[0].observed)}
                </p>
                {vals.length > 1 && (
                  <>
                    <svg
                      className="mc-chart"
                      viewBox="0 0 500 104"
                      preserveAspectRatio="none"
                      aria-label={metric + ' sample trend, oldest to newest'}
                    >
                      <path d="M0 23H500M0 52H500M0 81H500" stroke="#d4e7e4" />
                      <polyline
                        fill="none"
                        stroke="#0d796d"
                        strokeWidth="3"
                        points={vals
                          .map((v, i) =>
                            [
                              7 + (486 * i) / (vals.length - 1),
                              100 - (96 * (v - lo)) / (hi - lo),
                            ].join(','),
                          )
                          .join(' ')}
                      />
                    </svg>
                    <p>
                      Oldest → newest{' '}
                      {metric === 'Blood pressure' ? '· systolic trend' : ''}
                    </p>
                  </>
                )}
                <details>
                  <summary>Reading history · {readings.length}</summary>
                  {readings.map((r) => (
                    <div className="mc-reading" key={r.observed}>
                      <b>
                        {r.value} {r.unit}
                      </b>{' '}
                      {r.equipment} · received {when(r.received)}
                    </div>
                  ))}
                </details>
              </>
            ) : (
              <p>No samples for this metric. Missing data stays blank.</p>
            )}
            {bench ? (
              <p>
                Only unverified hardware test readings appear here. No billing
                credit.
              </p>
            ) : !ready ? (
              <>
                <p>Reconfirm which test devices moved with the patient.</p>
                <button onClick={() => send('verify')}>
                  Confirm all three fictional devices
                </button>
              </>
            ) : (
              <>
                <button
                  disabled={!p.approved || !p.consent}
                  onClick={() => send('samples')}
                >
                  Add simulated reading set
                </button>
                {!p.approved && (
                  <p>Approve a test plan with consent to enable samples.</p>
                )}
              </>
            )}
            <p>
              Each set adds cuff, scale, pulse and sample HRV. No live device
              transmissions or billing credit.
            </p>
          </>
        )}
      </section>
      <section className="mc-panel">
        <h2>Assigned kit</h2>
        {p.devices.map((d) => (
          <div className="mc-reading" key={d.equipment}>
            <b>{d.kind}</b> {d.transport} ·{' '}
            {d.assignment_version === p.version
              ? 'Test assignment'
              : 'Reconfirmation required'}
          </div>
        ))}
      </section>
    </>
  );
}
function Actions({
  p,
  tab,
  send,
  board,
}: {
  p: Person;
  tab: string;
  send: Send;
  board: Board;
}) {
  const [metric, set] = useState('');
  if (tab === 'Location')
    return (
      <section className="mc-panel">
        <h2>Move {p.name}</h2>
        <p>
          End the old room link, reconfirm portable equipment and review the new
          billing setting. History, pending reviews and practice holds follow
          the patient. No remote home camera activation.
        </p>
        <label>
          Destination
          <select value={metric} onChange={(e) => set(e.target.value)}>
            <option value="">Select a destination</option>
            {p.room && <option value="home">Home</option>}
            {board.rooms
              .filter(
                (r) => !board.people.some((person) => person.room === r.room),
              )
              .map((r) => (
                <option key={r.room} value={r.room}>
                  {r.label} · {r.room}
                </option>
              ))}
          </select>
        </label>
        <button
          disabled={!metric}
          onClick={() =>
            send('transfer', {
              room: metric === 'home' ? null : Number(metric),
            })
          }
        >
          Confirm transfer
        </button>
      </section>
    );
  const visit = tab === 'Visit & note';
  return (
    <section className="mc-panel">
      <h2>{visit ? 'File a fictional visit' : 'Plan a reminder'}</h2>
      <p>
        {visit
          ? 'Rehearse a consultation. Calls are disabled. Record reviewed findings, decisions and follow-up.'
          : 'Local time on this device. Drafts only. No messages leave this workspace.'}
      </p>
      {visit && (
        <a href={url(p, 'evaluation')}>
          Open evaluation &amp; medical scribe ↗
        </a>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fields = new FormData(e.currentTarget);
          const values = Object.fromEntries(fields.entries());
          if (visit)
            send('visit', {
              ...values,
              minutes: Number(values.minutes),
              confirm: true,
            });
          else if (typeof values.due === 'string')
            send('reminder', {
              ...values,
              due: new Date(values.due).toISOString(),
              confirm: true,
            });
        }}
      >
        {visit ? (
          <>
            <label>
              Encounter
              <select name="mode">
                {visitTypes.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Duration in minutes · excluded from billing
              <input name="minutes" required type="number" min="0" max="240" />
            </label>
            <label>
              Reviewed test note
              <textarea
                name="note"
                maxLength={1500}
                rows={4}
                required
                placeholder="Fictional findings, decisions and next steps"
              />
            </label>
          </>
        ) : (
          <>
            <label>
              Task
              <select name="target">
                {reminderKinds.map((x) => (
                  <option key={x} disabled={p.held && x === 'Exercise'}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Channel
              <select name="channel">
                {channels.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Due locally
              <input name="due" type="datetime-local" required />
            </label>
            {p.held && <p>Exercise prompts paused pending review.</p>}
          </>
        )}
        <label className="mc-check">
          <input required type="checkbox" />
          {visit
            ? 'I checked identity, location, consent and the fictional note.'
            : 'I checked fictional contact permission for this channel.'}
        </label>
        <button disabled={!p.consent || (!visit && !p.approved)}>
          {visit ? 'File reviewed demo note' : 'Save reminder draft'}
        </button>
        {!p.consent && <p>Record consent in the evaluation first.</p>}
      </form>
      {p.events
        .filter((e) => (visit ? e.kind === 'visit' : isOpen(p, e)))
        .map((e) => (
          <article key={e.event}>
            <h3>{e.payload.summary}</h3>
            <p>
              {e.payload.due ? when(e.payload.due) : when(e.at)} · {e.actor}
            </p>
            {p.held && e.payload.target === 'Exercise' && (
              <p>Paused pending review</p>
            )}
            {visit ? (
              <p>
                {e.payload.note} · {e.payload.minutes} min
              </p>
            ) : (
              <button onClick={() => send('cancel', { target: e.event })}>
                Cancel draft
              </button>
            )}
          </article>
        ))}
    </section>
  );
}
export default function Clinic({
  role,
  initial,
}: {
  role: string;
  initial: string;
}) {
  const bill = role === 'billing',
    clinic = role === 'clinic',
    provider = !bill && !clinic;
  const [board, setBoard] = useState<Board | null>(null),
    [selected, select] = useState(initial),
    [tab, setTab] = useState('Overview'),
    [section, sectionTo] = useState(
      initial ? 'Chart' : bill ? 'Patients' : 'Cameras',
    );
  const [location, filter] = useState('All locations'),
    [query, search] = useState(''),
    [busy, waiting] = useState(false),
    [notice, tell] = useState(''),
    [saved, mark] = useState(0),
    [updated, stamp] = useState('');
  const epoch = useRef(0);
  const load = useCallback(async () => {
    const token = ++epoch.current;
    try {
      const res = await fetch('/api/monitor', {
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      });
      const next = (await res.json()) as Board;
      if (!res.ok || next.role !== role) throw Error();
      if (epoch.current !== token) return;
      setBoard(next);
      stamp(new Date().toLocaleTimeString());
    } catch {
      if (epoch.current === token) {
        setBoard(null);
        tell('Records unavailable. Check access and refresh.');
      }
    }
  }, [role]);
  useEffect(() => {
    const initialLoad = window.setTimeout(() => void load(), 0);
    const check = () => {
      if (!document.hidden) void load();
    };
    const timer = setInterval(check, 15000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      window.clearTimeout(initialLoad);
      document.removeEventListener('visibilitychange', check);
    };
  }, [load]);
  function go(to: string) {
    sectionTo(to);
    select('');
    tell('');
    setTab('Overview');
    filter('All locations');
    search('');
  }
  function open(p: Person, t = 'Overview') {
    sectionTo('Chart');
    select(p.patient);
    setTab(bill ? 'Billing' : t);
    tell('');
  }
  const p = board?.people.find((x) => x.patient === selected);
  const room = board?.rooms.find((x) => x.room === p?.room);
  async function command(kind: string, values?: Record<string, unknown>) {
    if (!p || busy) return;
    waiting(true);
    tell('');
    try {
      const res = await fetch('/api/monitor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          patient: p.patient,
          version: p.version,
          revision: p.revision,
          lastEvent: p.events[0]?.event ?? '',
          kind,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        tell(data.error ?? 'Action failed. Refresh and try again.');
        return;
      }
      await load();
      mark((n) => n + 1);
      if (bill && kind === 'return') go('Patients');
      tell(
        kind === 'return'
          ? 'Returned to clinician for supporting evidence.'
          : 'Saved to ' + p.name + '’s fictional record.',
      );
    } catch {
      tell('Unable to confirm save. Refresh before retrying.');
    } finally {
      waiting(false);
    }
  }
  const send: Send = (k, v) => void command(k, v);
  const people = (board?.people ?? []).filter(
    (x) =>
      (location === 'All locations' ||
        (x.room ? 'Facility' : 'Home') === location) &&
      (
        x.name +
        ' ' +
        place(x) +
        ' ' +
        (board?.rooms.find((r) => r.room === x.room)?.label ?? '')
      )
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  if (role === 'desk' || role === 'assistant')
    return (
      <main className="ca mc">
        <div className="ca-wrap">
          <h1>{role === 'desk' ? 'Front desk' : 'Medical assistant'}</h1>
          <p>Fictional room assignments · read only</p>
          <WorkflowHelp
            scope={role}
            choices={[
              {
                label: 'All rooms',
                terms: 'rooms|schedule|list',
                run: () => search(''),
              },
              ...people.map((v) => ({
                label: v.name,
                terms: 'room ' + v.room,
                run: () => search(v.name),
              })),
            ]}
          />
          <label>
            Find patient or room
            <input
              type="search"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <button onClick={() => void load()}>Refresh</button>
          <output>{notice}</output>
          {board && !people.length && <p>No matching assignments.</p>}
          {people.map((v) => (
            <section key={v.patient} className="mc-panel">
              <h2>
                {v.name} · {place(v)}
              </h2>
              <p>Follow-up · {v.followup || 'Confirm with provider'}</p>
              {role === 'assistant' && (
                <p>
                  {v.held
                    ? 'Practice paused · contact provider'
                    : !v.approved
                      ? 'Await physician plan'
                      : v.pending + ' reviews waiting'}
                </p>
              )}
            </section>
          ))}
        </div>
      </main>
    );
  const queue = people
    .filter((x) => x.pending || x.held || x.events.some((e) => isOpen(x, e)))
    .sort((a, b) => Number(b.held) - Number(a.held));
  const now = section === 'Chart' ? 'Patients' : section;
  return (
    <main className="ca mc">
      <header>
        <strong>
          <span
            aria-hidden="true"
            style={{
              display: 'inline-block',
              width: 54,
              height: 34,
              background: 'url(/aw-gold.png) center / contain no-repeat',
            }}
          />{' '}
          American Wellness
        </strong>
        <span>
          {role === 'clinic'
            ? 'Facility staff'
            : role === 'billing'
              ? 'Billing specialist'
              : role === 'doctor'
                ? 'Provider'
                : 'Demo workspace'}{' '}
          · Florida
        </span>
        {provider && (
          <Link prefetch={false} href="/">
            Clinical workspace <ArrowUpRight size={16} />
          </Link>
        )}
      </header>
      <div className="mc-demo">
        Fictional pilot · Empty rooms only · No emergency response, message
        delivery or claim submission
      </div>
      <div className="ca-wrap">
        <div className="mc-row">
          <div>
            <small>{board?.site ?? 'PRIVATE WORKSPACE'}</small>
            <h1>{bill ? 'Billing review' : 'Mission Control'}</h1>
          </div>
          <button
            disabled={busy}
            onClick={() => {
              tell('');
              void load();
            }}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
        <p>
          {updated
            ? 'Checked ' + updated + ' · checks every 15 seconds while visible'
            : 'Loading assigned records…'}
        </p>
        {board && (
          <>
            {bill ? (
              <p>
                Only current packets routed for coding review appear here.
                Returned packets leave this queue.
              </p>
            ) : (
              <div className="mc-stats">
                {[
                  [Users, 'Patients', board.people.length],
                  [Camera, 'Assigned rooms', board.rooms.length],
                  [
                    ShieldCheck,
                    'Practice holds',
                    board.people.filter((x) => x.held).length,
                  ],
                  [
                    ClipboardList,
                    'Pending reviews',
                    board.people.reduce((n, x) => n + x.pending, 0),
                  ],
                ].map(([Icon, label, n]) => {
                  const I = Icon as typeof Users;
                  return (
                    <div key={String(label)}>
                      <I size={18} />
                      <b>{String(n)}</b>
                      <span>{String(label)}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {!bill && (
              <Tabs
                items={[
                  'Cameras',
                  'Patients',
                  'Review queue',
                  'Local equipment',
                ]}
                value={now}
                onChange={go}
              />
            )}
          </>
        )}
        {board && !busy && (
          <WorkflowHelp
            key={section + selected}
            scope={role + selected}
            choices={[
              ...(bill
                ? ['Patients']
                : ['Cameras', 'Patients', 'Review queue', 'Local equipment']
              ).map((label) => ({ label, run: () => go(label) })),
              ...(p && provider
                ? [
                    'Overview',
                    'Camera',
                    'Monitoring',
                    'Visit & note',
                    'Reminders',
                    'Location',
                    'Billing',
                  ].map((label) => ({ label, run: () => setTab(label) }))
                : []),
              ...(!p
                ? people.map((v) => ({
                    label: v.name,
                    terms: v.room ? 'room ' + v.room : '',
                    run: () => open(v, clinic ? 'Camera' : 'Overview'),
                  }))
                : []),
            ]}
          />
        )}
        {board && !bill && (
          <RoomAlerts
            people={board.people.filter(
              (p) =>
                role === 'demo' ||
                board.rooms.some((r) => r.room === p.room && r.allowed),
            )}
            show={section === 'Cameras'}
          />
        )}
        <output aria-live="polite">{busy ? 'Saving…' : notice}</output>
        {board && (
          <fieldset disabled={busy}>
            {section !== 'Chart' && section !== 'Local equipment' && (
              <div className="mc-filters">
                <input
                  type="search"
                  placeholder="Find a patient or room"
                  aria-label="Find a patient or room"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                {!clinic && (
                  <select
                    aria-label="Care location"
                    value={location}
                    onChange={(e) => filter(e.target.value)}
                  >
                    <option>All locations</option>
                    <option>Facility</option>
                    <option>Home</option>
                  </select>
                )}
              </div>
            )}
            {section === 'Cameras' && (
              <>
                <div className="mc-cards">
                  {people.map((v) => {
                    const r = board.rooms.find((x) => x.room === v.room);
                    return (
                      <section key={v.patient} className="mc-camera">
                        <div className="mc-row">
                          <small>{place(v)}</small>
                          <span className="mc-chip">
                            {r
                              ? r.configured
                                ? 'Configured'
                                : 'Access off'
                              : 'Patient initiated'}
                          </span>
                        </div>
                        <div className="mc-slate">
                          {r ? <VideoOff size={32} /> : <House size={32} />}
                          <b>{r?.label ?? 'Home check-in'}</b>
                          <span>
                            {r
                              ? r.transport + ' · preview closed'
                              : 'Phone, tablet or desktop'}
                          </span>
                        </div>
                        <h2>{v.name}</h2>
                        <div className="mc-row">
                          <button onClick={() => open(v, 'Camera')}>
                            Camera details
                          </button>
                          {provider && (
                            <button
                              className="mc-secondary"
                              onClick={() => open(v)}
                            >
                              Chart
                            </button>
                          )}
                        </div>
                      </section>
                    );
                  })}
                  {location !== 'Home' &&
                    board.rooms
                      .filter(
                        (r) =>
                          !board.people.some((x) => x.room === r.room) &&
                          String(r.room + ' ' + r.label)
                            .toLowerCase()
                            .includes(query.toLowerCase()),
                      )
                      .map((r) => (
                        <section className="mc-camera" key={r.room}>
                          <small>Room {r.room}</small>
                          <h2>{r.label}</h2>
                          <p>Vacant · camera unlinked</p>
                        </section>
                      ))}
                </div>
                <p>
                  Transport labels are examples. Only an authorized, assigned
                  gateway can supply room frames. Use Local equipment to check
                  this browser.
                </p>
              </>
            )}
            {(section === 'Patients' || section === 'Review queue') && (
              <section className="mc-panel">
                <h2>
                  {bill
                    ? 'Packets awaiting review'
                    : section === 'Patients'
                      ? 'Assigned patients'
                      : 'Review next'}
                </h2>
                {(section === 'Patients' ? people : queue).map((v) => (
                  <div key={v.patient} className="mc-line">
                    <div>
                      <h3>{v.name}</h3>
                      <p>
                        {place(v)} ·{' '}
                        {v.approved ? 'Plan approved' : 'Evaluation pending'}
                      </p>
                    </div>
                    <span className={v.held ? 'mc-flag' : 'mc-chip'}>
                      {bill
                        ? (v.policy?.payer ?? 'Profile pending')
                        : v.held
                          ? 'Practice paused'
                          : v.pending +
                            ' reviews · ' +
                            v.events.filter((e) => isOpen(v, e)).length +
                            ' drafts'}
                    </span>
                    <button
                      aria-label={'Open ' + v.name}
                      onClick={() => open(v, clinic ? 'Camera' : 'Overview')}
                    >
                      {bill
                        ? 'Review file'
                        : clinic
                          ? 'Room details'
                          : 'Open chart'}
                    </button>
                  </div>
                ))}
                {!(section === 'Patients' ? people : queue).length && (
                  <p>No matching records.</p>
                )}
              </section>
            )}
            {section === 'Local equipment' && <Preview />}
            {section === 'Chart' &&
              (!p ? (
                <p>Assignment unavailable. Choose a current patient.</p>
              ) : (
                <>
                  <div className="mc-banner">
                    <div>
                      <small>
                        {place(p)} ·{' '}
                        {p.approved ? 'Plan approved' : 'Evaluation pending'}
                      </small>
                      <h2>{p.name}</h2>
                      <span>
                        {p.held
                          ? 'Practice paused · clinical review required'
                          : p.pending + ' pending reviews'}
                      </span>
                    </div>
                    <button onClick={() => go('Patients')}>All patients</button>
                  </div>
                  {provider && (
                    <Tabs
                      items={[
                        'Overview',
                        'Camera',
                        'Monitoring',
                        'Visit & note',
                        'Reminders',
                        'Location',
                        'Billing',
                      ]}
                      value={tab}
                      onChange={(t) => {
                        setTab(t);
                        tell('');
                      }}
                    />
                  )}
                  <div
                    key={p.patient + tab + p.version + saved}
                    className="mc-stack"
                  >
                    {tab === 'Camera' && (
                      <>
                        {room ? (
                          <>
                            <section className="mc-panel">
                              <h2>
                                {room.label} · {room.transport}
                              </h2>
                              <p>
                                {room.configured
                                  ? 'Gateway configured. Verify the empty room before testing.'
                                  : 'No verified live feed. A local pattern can exercise the display in an assigned room.'}{' '}
                                Room feeds are separate from clinical movement
                                measurements.
                              </p>
                            </section>
                            <Hardware
                              room={room.room}
                              allowed={room.allowed}
                              patient={p.patient}
                              version={p.version}
                            />
                          </>
                        ) : (
                          <section className="mc-panel">
                            <h2>Patient-controlled camera</h2>
                            <p>
                              Home camera access starts on the patient’s
                              signed-in device. No remote activation. Open
                              Monitoring for submitted summaries.
                            </p>
                          </section>
                        )}
                        {provider && (
                          <button onClick={() => setTab('Monitoring')}>
                            Review movement &amp; devices
                          </button>
                        )}
                      </>
                    )}
                    {tab === 'Overview' && provider && (
                      <>
                        <section className="mc-panel">
                          <h2>
                            <Activity />
                            Next action
                          </h2>
                          <p>
                            {p.held
                              ? 'Resolve the reported concern before resuming practice.'
                              : p.approved
                                ? 'Review assessment evidence and next follow-up.'
                                : 'Complete the initial physician evaluation.'}
                          </p>
                          <div className="ca-links">
                            <a href={url(p, 'evaluation')}>
                              Evaluation &amp; scribe ↗
                            </a>
                            <a href={url(p)}>Clinical review &amp; packet ↗</a>
                          </div>
                          <p>
                            Follow-up · {p.followup || 'Unscheduled'} ·{' '}
                            {p.readings.length} test readings
                          </p>
                        </section>
                        <section className="mc-panel">
                          <h2>Chart activity</h2>
                          {[
                            ...p.events.map((e) => ({
                              at: e.at,
                              label: e.payload.summary,
                              who: e.actor,
                            })),
                            ...p.history.map((h) => ({
                              at: h.receivedAt,
                              label: h.status,
                              who: h.actor,
                            })),
                          ]
                            .sort((a, b) => b.at.localeCompare(a.at))
                            .map((e, i) => (
                              <article key={i}>
                                <b>{e.label}</b>
                                <p>
                                  {when(e.at)} · {e.who}
                                </p>
                              </article>
                            ))}
                          {!p.events.length && !p.history.length && (
                            <p>No recorded activity yet.</p>
                          )}
                        </section>
                      </>
                    )}
                    {tab === 'Monitoring' && provider && (
                      <Trends p={p} send={send} />
                    )}
                    {tab === 'Billing' && !clinic && (
                      <Billing
                        key={queuedKey(p)}
                        p={p}
                        send={send}
                        biller={bill}
                      />
                    )}
                    {provider &&
                      ['Location', 'Visit & note', 'Reminders'].includes(
                        tab,
                      ) && (
                        <Actions p={p} tab={tab} send={send} board={board} />
                      )}
                  </div>
                </>
              ))}
          </fieldset>
        )}
      </div>
    </main>
  );
}
