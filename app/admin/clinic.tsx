'use client';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import {
  HeartPulse,
  ArrowUpRight,
  RefreshCw,
  DoorOpen,
  Activity,
  ChevronRight,
} from 'lucide-react';
import { DEMO_PATIENTS } from '@/lib/clinical-intake.mjs';
import type { Intake } from '../use-test-case';
import Hardware from './hardware';
import Preview from './preview';
import './clinic.css';

const rooms = [
  {
    name: 'Rehab studio',
    person: DEMO_PATIENTS[0],
    devices: [
      ['Blood pressure', '124/78', 'mmHg', '09:32'],
      ['Pulse', '72', 'bpm', '09:32'],
      ['Scale', '74.2', 'kg', '08:15'],
    ],
  },
  {
    name: 'Consultation',
    person: DEMO_PATIENTS[1],
    devices: [
      ['Pulse oximeter', '97', '% SpO₂', '09:30'],
      ['Thermometer', '36.7', '°C', '09:30'],
      ['Activity tracker', '620', 'steps', '09:00'],
    ],
  },
  {
    name: 'Observation',
    person: DEMO_PATIENTS[2],
    devices: [
      ['Blood pressure', '—', 'mmHg', 'Offline'],
      ['Glucose meter', '114', 'mg/dL', '08:30'],
      ['ECG patch', '—', '', 'Awaiting sync'],
    ],
  },
  {
    name: 'PT office',
    person: { name: 'Jordan Ellis', id: 'demo-jordan', scenario: 'Open case' },
    devices: [],
  },
];
type Summary = {
  approved: boolean;
  tasks: string[];
  count: number;
  pending: number;
  last?: { status: string; receivedAt: string };
  held: boolean;
};
async function loadSummary(
  id: string,
  signal: AbortSignal,
): Promise<Summary | null> {
  try {
    const res = await fetch(
      '/api/test-case?patientId=' + encodeURIComponent(id),
      { cache: 'no-store', signal },
    );
    if (!res.ok) return null;
    const { record: r } = (await res.json()) as { record: Intake };
    if (r.patientId !== id || !r.testOnly) return null;
    const last = r.sessions.at(-1);
    return {
      approved: !!r.approved,
      tasks: r.approved ? r.tasks : [],
      count: r.sessions.length,
      pending: r.sessions.filter((s) => !s.status.startsWith('Reviewed'))
        .length,
      held: r.sessions.some(
        (s) =>
          // A prior hold stays active across plan revisions until clinician review.
          (s.status === 'Needs review' ||
            s.status === 'Reviewed — hold for reassessment'),
      ),
      last: last && { status: last.status, receivedAt: last.receivedAt },
    };
  } catch {
    return null;
  }
}
export default function Clinic({
  role,
  roomsAllowed,
}: {
  role: string;
  roomsAllowed: number[];
}) {
  const [index, select] = useState(0);
  const [filter, search] = useState('');
  const [revision, refresh] = useState(0);
  const [rows, setRows] = useState<(Summary | null)[]>([]);
  const [checked, setChecked] = useState('');
  useEffect(() => {
    let request: AbortController | undefined;
    async function poll() {
      if (document.hidden) return;
      request?.abort();
      const controller = new AbortController();
      request = controller;
      const next = await Promise.all(
        rooms.map((r) => loadSummary(r.person.id, controller.signal)),
      );
      if (!controller.signal.aborted) {
        setRows(next);
        setChecked(new Date().toLocaleTimeString());
      }
    }
    void poll();
    const interval = setInterval(() => void poll(), 30000);
    document.addEventListener('visibilitychange', poll);
    return () => {
      request?.abort();
      clearInterval(interval);
      document.removeEventListener('visibilitychange', poll);
    };
  }, [revision]);
  const room = rooms[index],
    summary = rows[index];
  const visible = rooms
    .map((r, i) => ({ ...r, i }))
    .filter((r) =>
      (r.name + ' ' + r.person.name + ' ' + (101 + r.i))
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
    );
  const devices = rooms.flatMap((r) => r.devices);
  const pending = rows.reduce((n, r) => n + (r?.pending ?? 0), 0);
  return (
    <main className="ca">
      <header>
        <strong>
          <HeartPulse /> American Wellness
        </strong>
        {role === 'clinic' ? (
          <a href={'/signout-with-chatgpt?return_to=%2F'} target="_top">Sign out</a>
        ) : (
          <Link prefetch={false} href="/">
            Doctor workspace <ArrowUpRight />
          </Link>
        )}
      </header>
      <div className="ca-wrap">
        <div className="ca-title">
          <div>
            <small>CLINIC ADMIN / FICTIONAL DEMO</small>
            <h1>Room overview</h1>
          </div>
          <button
            onClick={() => {
              setChecked('');
              refresh((r) => r + 1);
            }}
          >
            <RefreshCw /> Refresh records
          </button>
        </div>
        <p>
          Room assignments and device readings are simulated. Use Hardware check
          for authorized equipment only.
        </p>
        <div className="ca-metrics">
          {[
            ['Assigned rooms', rooms.length],
            [
              'Pending reviews',
              rows.length === 0 || rows.includes(null) ? '—' : pending,
            ],
            ['Sample devices', devices.length],
            ['Missing readings', devices.filter((d) => d[1] === '—').length],
          ].map(([title, value]) => (
            <div key={title}>
              <b>{value}</b>
              {title}
            </div>
          ))}
        </div>
        <div className="ca-grid">
          <aside>
            <h2>Rooms & people</h2>
            <input
              type="search"
              value={filter}
              onChange={(e) => search(e.target.value)}
              placeholder="Find a room or name"
              aria-label="Find a room or name"
            />
            {visible.map((r) => (
              <button
                key={r.name}
                aria-pressed={index === r.i}
                onClick={() => select(r.i)}
              >
                <span>
                  <small>
                    {101 + r.i} · {r.name}
                  </small>
                  <strong>{r.person.name}</strong>
                  <em>
                    {rows[r.i] === null
                      ? 'Record unavailable'
                      : !rows[r.i]
                        ? 'Loading…'
                        : rows[r.i]?.held
                          ? 'Review hold'
                          : rows[r.i]?.pending + ' pending reviews'}
                  </em>
                </span>
                <ChevronRight />
              </button>
            ))}
            {!visible.length && (
              <p>No matching room. Clear search to see all.</p>
            )}
            <output>
              {checked ? 'Checked at ' + checked : 'Checking records…'} ·
              Updates every 30 seconds while visible.
            </output>
          </aside>
          <div className="ca-details" key={index}>
            <section>
              <small>
                <DoorOpen /> ROOM {101 + index} · {room.name}
              </small>
              <h2 className="ca-name">{room.person.name}</h2>
              <p>Fictional scenario · {room.person.scenario}</p>
              {summary ? (
                <>
                  <div className="ca-plan">
                    <strong>
                      {summary.held
                        ? 'Hold for clinician review'
                        : summary.approved
                          ? 'Approved test plan'
                          : 'Evaluation required'}
                    </strong>
                    <p>
                      {summary.tasks.join(' · ') || 'No approved tasks'} ·{' '}
                      {summary.count} saved check-ins · {summary.pending}{' '}
                      pending
                    </p>
                    {summary.last && (
                      <p>
                        Latest ·{' '}
                        {new Date(summary.last.receivedAt).toLocaleString()} ·{' '}
                        {summary.last.status}
                      </p>
                    )}
                  </div>
                  {role !== 'clinic' && (
                    <div className="ca-links">
                      <Link
                        prefetch={false}
                        href={'/?workspace=provider&patient=' + room.person.id}
                      >
                        Open evaluation <ArrowUpRight />
                      </Link>
                      <Link
                        prefetch={false}
                        href={'/?workspace=mission&patient=' + room.person.id}
                      >
                        Review results <ArrowUpRight />
                      </Link>
                      <Link
                        prefetch={false}
                        href={'/?workspace=patient&patient=' + room.person.id}
                      >
                        Patient view <ArrowUpRight />
                      </Link>
                    </div>
                  )}
                </>
              ) : (
                <output>
                  {summary === null
                    ? 'Record unavailable. Refresh to retry.'
                    : 'Loading test record…'}
                </output>
              )}
            </section>
            <section>
              <h2>
                <Activity /> Device readings
              </h2>
              <p>Simulated shift · Sample values only</p>
              {room.devices.map(([label, value, unit, time]) => (
                <div key={label} className="ca-reading">
                  <strong>{label}</strong>
                  <span>
                    {value} {unit}
                  </span>
                  <em>{time}</em>
                </div>
              ))}
              {!room.devices.length && <p>No devices assigned.</p>}
            </section>
            <Hardware
              room={101 + index}
              allowed={roomsAllowed.includes(101 + index)}
            />
            <Preview />
          </div>
        </div>
      </div>
    </main>
  );
}
