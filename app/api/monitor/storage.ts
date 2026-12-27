import { connections } from './tenovi';
import type { sampleDevices } from '@/lib/tenovi-measurements.mjs';
import { env } from 'cloudflare:workers';
import { DEMO_PATIENTS, emptyIntake } from '@/lib/clinical-intake.mjs';
import type { access } from '../../access';
import type { Activity, Device, Reading, Board, Person } from '@/lib/monitor';
import { devices } from '@/lib/monitor';
export type Grant = NonNullable<ReturnType<typeof access>>;
export const db = () => (env as unknown as { DB: D1Database }).DB;

export function cameraSource(room: number, patient: string, version: number) {
  try {
    const c = JSON.parse(
      (env as unknown as { AW_CAMERAS?: string }).AW_CAMERAS || '{}',
    )[room];
    if (
      c?.enabled !== true ||
      c.patient !== patient ||
      c.version !== version ||
      typeof c.token !== 'string' ||
      !c.token.trim() ||
      !(Date.parse(c.until) > Date.now())
    )
      return null;
    const url = new URL(c.url);
    return url.protocol === 'https:' && !url.username && !url.password
      ? { url, token: c.token, until: c.until }
      : null;
  } catch {
    return null;
  }
}
const catalog = [
  ...DEMO_PATIENTS.slice(0, 3),
  { id: 'demo-jordan', name: 'Jordan Ellis' },
  ...DEMO_PATIENTS.slice(3),
];
const suites = ['Rehab studio', 'Consultation', 'Observation', 'PT office'];
const site = 'Harbor Clinic';
export async function seed(owner: string) {
  const d = db();
  if (
    await d
      .prepare('SELECT 1 FROM monitor_sites WHERE owner=? LIMIT 1')
      .bind(owner)
      .first()
  )
    return;
  const commands = [
    d
      .prepare('INSERT OR IGNORE INTO monitor_sites VALUES (?,?,?,?)')
      .bind(owner, 'harbor', site, 'America/New_York'),
  ];
  const now = new Date().toISOString();
  for (const [i, p] of catalog.entries()) {
    const room = i < 4 ? 101 + i : null;
    if (room) {
      commands.push(
        d
          .prepare('INSERT OR IGNORE INTO monitor_rooms VALUES (?,?,?,?)')
          .bind(owner, 'harbor', room, suites[i]),
      );
      commands.push(
        d
          .prepare(
            'INSERT OR IGNORE INTO monitor_equipment VALUES (?,?,?,?,?,?,?)',
          )
          .bind(
            owner,
            'camera-' + room,
            'Camera',
            null,
            room,
            ['PoE', 'Wi-Fi', 'ESP32 bench', 'Wired'][i],
            1,
          ),
      );
    }
    commands.push(
      d
        .prepare('INSERT OR IGNORE INTO monitor_assignments VALUES (?,?,?,1,?)')
        .bind(owner, p.id, room, now),
    );
    for (const [j, kind] of devices.entries()) {
      commands.push(
        d
          .prepare(
            'INSERT OR IGNORE INTO monitor_equipment VALUES (?,?,?,?,?,?,?)',
          )
          .bind(
            owner,
            p.id + '-' + j,
            kind,
            p.id,
            null,
            j === 2 ? 'RR simulator' : 'Tenovi simulator',
            1,
          ),
      );
    }
  }
  await d.batch(commands);
}
type State = {
  patient: string;
  room: number | null;
  version: number;
  revision: number | null;
  record: string | null;
};
type Chart = ReturnType<typeof emptyIntake> & {
  sampleDevices?: ReturnType<typeof sampleDevices>;
};
export async function board(g: Grant): Promise<Board> {
  await seed(g.owner);
  const d = db(),
    clinic = ['clinic', 'assistant', 'desk'].includes(g.role),
    bill = g.role === 'billing',
    owner = g.owner;
  const scope = clinic
    ? ' AND a.room IN (' + g.rooms.map(() => '?').join(',') + ')'
    : '';
  const scoped = (sql: string) =>
    d.prepare(sql + scope).bind(owner, ...(clinic ? g.rooms : []));
  const [rooms, rows, equipment, readings, events] = await d.batch<
    Record<string, unknown>
  >([
    d
      .prepare(
        'SELECT r.room,r.label,e.transport,s.label site FROM monitor_rooms r JOIN monitor_equipment e ON r.owner=e.owner AND r.room=e.room JOIN monitor_sites s ON r.owner=s.owner AND r.site=s.site WHERE r.owner=? ORDER BY r.room',
      )
      .bind(owner),
    scoped(
      "SELECT a.patient,a.room,a.version,coalesce(c.revision,l.revision,0) revision,coalesce(c.record,l.record) record FROM monitor_assignments a LEFT JOIN test_patient_cases c ON c.owner_id=a.owner AND c.patient_id=a.patient LEFT JOIN test_cases l ON l.owner_id=a.owner AND a.patient='demo-jordan' WHERE a.owner=?",
    ),
    d
      .prepare(
        'SELECT * FROM monitor_equipment WHERE owner=? AND patient IS NOT NULL',
      )
      .bind(clinic || bill ? '' : owner),
    d
      .prepare(
        'SELECT * FROM monitor_observations WHERE owner=? ORDER BY observed DESC',
      )
      .bind(clinic || bill ? '' : owner),
    d
      .prepare(
        'SELECT patient,kind,at,event,actor,payload,revision FROM monitor_events WHERE owner=? ORDER BY at DESC,rowid DESC',
      )
      .bind(clinic ? '' : owner),
  ]);
  const assignments = rows.results as unknown as State[];
  const visibleRooms = (
    rooms.results as unknown as {
      room: number;
      label: string;
      site: string;
      transport: string;
    }[]
  )
    .filter((r) => !bill && (!clinic || g.rooms.includes(r.room)))
    .map((r) => {
      const a = assignments.find((x) => x.room === r.room);
      const allowed =
        g.rooms.includes(r.room) && ['clinic', 'doctor'].includes(g.role);
      return {
        ...r,
        allowed,
        configured: !!(
          allowed &&
          a &&
          cameraSource(r.room, a.patient, a.version)
        ),
      };
    });
  const people: Person[] = (rows.results as unknown as State[]).map((a) => {
    const chart: Chart = a.record
      ? JSON.parse(a.record)
      : emptyIntake(a.patient);
    const history = chart.sessions;
    const prior: Reading[] =
      clinic || bill
        ? []
        : (chart.sampleDevices?.events ?? [])
            .filter((e) => e.synthetic && e.subject.patientId === a.patient)
            .map((e) => ({
              equipment: e.deviceId,
              metric:
                e.metric === 'blood_pressure'
                  ? 'Blood pressure'
                  : e.metric === 'weight'
                    ? 'Weight'
                    : 'Heart rate',
              value: e.values.map((v) => v.value).join('/'),
              unit:
                e.metric === 'blood_pressure'
                  ? 'mmHg'
                  : e.metric === 'weight'
                    ? 'lb'
                    : 'bpm',
              observed: e.sourceObservedAt,
              received: e.receivedAt,
              quality: 'Simulated · evaluation kit · unverified',
            }));
    const list: Activity[] = events.results
      .filter(
        (e) =>
          e.patient === a.patient &&
          (!bill ||
            ['policy', 'handoff', 'return', 'transfer'].includes(
              String(e.kind),
            )),
      )
      .map(
        (e) => ({ ...e, payload: JSON.parse(String(e.payload)) }) as Activity,
      );
    const moved = events.results.find(
      (e) =>
        e.patient === a.patient &&
        ['transfer', 'policy'].includes(String(e.kind)),
    );
    const policy =
      moved?.kind === 'policy'
        ? list.find((e) => e.kind === 'policy')?.payload.policy
        : undefined;
    return {
      patient: a.patient,
      room: a.room,
      canSync: g.role === 'doctor' && connections(owner, a).length > 0,
      name: chart.alias,
      version: a.version,
      revision: a.revision ?? 0,
      approved: !!chart.approved,
      consent: !clinic && !!chart.consent,
      pending: history.filter((s) => !s.status.startsWith('Reviewed')).length,
      held: history.some(
        (s) =>
          s.status === 'Needs review' ||
          s.status === 'Reviewed — hold for reassessment',
      ),
      icd: clinic ? undefined : chart.icd,
      followup: clinic || bill ? undefined : chart.followupDate,
      handoff: clinic ? undefined : chart.handoff?.status,
      policy,
      events: list,
      devices: equipment.results
        .filter((r) => r.patient === a.patient)
        .map(
          (r) =>
            ({
              equipment: r.equipment,
              kind: r.kind,
              transport: r.transport,
              assignment_version: r.assignment_version,
            }) as Device,
        ),
      readings: prior
        .concat(
          readings.results
            .filter((r) => r.patient === a.patient)
            .map(
              (r) =>
                ({
                  equipment: r.equipment,
                  metric: r.metric,
                  value: r.value,
                  unit: r.unit,
                  quality: r.quality,
                  observed: r.observed,
                  received: r.received,
                }) as Reading,
            ),
        )
        .sort((a, b) => b.observed.localeCompare(a.observed)),
      history:
        clinic || bill
          ? []
          : history
              .map(({ actor, receivedAt, status, cameraSummary }) => ({
                actor,
                receivedAt,
                status,
                cameraSummary,
              }))
              .reverse(),
    };
  });
  people.sort(
    (a, b) => (a.room ?? 999) - (b.room ?? 999) || a.name.localeCompare(b.name),
  );
  return {
    site: visibleRooms[0]?.site ?? site,
    rooms: ['assistant', 'desk'].includes(g.role) ? [] : visibleRooms,
    people: ['desk', 'assistant'].includes(g.role)
      ? people.map(
          (p) =>
            ({
              name: p.name,
              room: p.room,
              patient: p.patient,
              followup: (
                JSON.parse(
                  String(
                    assignments.find((x) => x.patient === p.patient)?.record ??
                      '{}',
                  ),
                ) as Chart
              ).followupDate,
              ...(g.role === 'assistant'
                ? { held: p.held, pending: p.pending, approved: p.approved }
                : {}),
            }) as Person,
        )
      : bill
        ? people
            .filter((p) => {
              const packet = p.events[0];
              return (
                packet?.kind === 'handoff' &&
                packet.revision === p.revision &&
                !!p.handoff &&
                !!p.policy &&
                !p.pending &&
                !p.held
              );
            })
            .map((p) => ({ ...p, events: p.events.slice(0, 1) }))
        : people,
    role: g.role,
  };
}
