'use client';
import { useState, useEffect, useRef } from 'react';
import type { Person } from '@/lib/monitor';
type Review = {
  patient: string;
  room: number;
  version: number;
  source: string;
  reason: string;
  opened: string;
  accepted: string | null;
  closed: string | null;
  id: string;
};
const url = '/api/room/reviews';
export default function RoomAlerts({
  people,
  show,
}: {
  people: Person[];
  show: boolean;
}) {
  const [rows, set] = useState<Review[]>([]);
  const [error, warn] = useState('Checking alerts…');
  const [pending, wait] = useState(false);
  const [room, choose] = useState(0);
  const current = useRef(0);
  async function refresh() {
    const seq = ++current.current;
    try {
      const res = await fetch(url, {
        cache: 'no-store',
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (seq === current.current) {
        set(data as Review[]);
        warn('');
      }
    } catch {
      if (seq === current.current) {
        set([]);
        warn('Alerts unavailable · check rooms directly');
      }
    }
  }
  useEffect(() => {
    const initial = setTimeout(() => void refresh(), 0);
    const timer = setInterval(() => void refresh(), 8000);
    return () => {
      clearInterval(timer);
      clearTimeout(initial);
    };
  }, []);
  const selected =
    people.find((p) => p.room === room) ?? people.find((p) => p.room);
  async function submit(action: string, item?: Review) {
    const target = item ?? selected;
    if (!target) return;
    wait(true);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action,
          id: item?.id,
          room: target.room,
          patient: target.patient,
          version: target.version,
        }),
        signal: AbortSignal.timeout(6000),
      });
      await refresh();
      if (!res.ok) warn('No change · check room access or existing review.');
    } catch {
      warn('Could not verify update. Refresh before retrying.');
    } finally {
      wait(false);
    }
  }
  const active = rows.filter((r) => !r.closed);
  return (
    <section
      style={{
        background: '#102f38',
        color: 'white',
        padding: 18,
        borderRadius: 16,
        marginBlock: 12,
      }}
    >
      <div className="mc-row">
        <output style={{ color: '#ffda77' }}>
          {error || active.length + ' open room alerts'}
        </output>
        <span>Staff review · no dispatch</span>
      </div>
      {active.map((r) => (
        <div key={r.id} className="mc-row">
          <span>
            Room {r.room} · {r.source} · {r.reason} ·{' '}
            {new Date(r.opened).toLocaleTimeString()}
          </span>
          <button
            type="button"
            disabled={pending}
            onClick={() => void submit(r.accepted ? 'close' : 'accept', r)}
          >
            {r.accepted ? 'Close after checking' : 'Acknowledge'}
          </button>
        </div>
      ))}
      {show && (
        <details>
          <summary style={{ cursor: 'pointer', paddingBlock: 10 }}>
            YOLOX replay &amp; recent checks
          </summary>
          <p style={{ color: 'white' }}>
            Two boxes from a duplicated test image. Check the room before
            closing. A missing or extra detection can be a camera error.
          </p>
          <div className="mc-row">
            <svg
              width="240"
              viewBox="0 0 2000 667"
              aria-label="Replay of two YOLOX detections"
            >
              <rect width="2000" height="667" fill="#1f4752" />
              {[
                [1242, 235, 519, 412],
                [240, 235, 522, 412],
              ].map(([x, y, w, h]) => (
                <rect
                  key={x}
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  stroke="#ffd162"
                  strokeWidth="14"
                  fill="none"
                />
              ))}
            </svg>
            <select
              aria-label="Replay room"
              style={{ color: '#123' }}
              value={selected?.room ?? 0}
              onChange={(e) => choose(Number(e.target.value))}
            >
              {people
                .filter((p) => p.room)
                .map((p) => (
                  <option key={p.room} value={p.room!}>
                    Room {p.room}
                  </option>
                ))}
            </select>
            <button
              type="button"
              disabled={!selected || pending}
              onClick={() => void submit('replay')}
            >
              Simulate room alert
            </button>
          </div>
          {rows
            .filter((r) => r.closed)
            .slice(0, 4)
            .map((r) => (
              <div key={r.id}>
                Room {r.room} · {r.source} · closed{' '}
                {new Date(r.closed!).toLocaleString()}
              </div>
            ))}
        </details>
      )}
    </section>
  );
}
