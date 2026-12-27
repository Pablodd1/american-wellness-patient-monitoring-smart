import { fetchBench } from './tenovi';
import { access } from '../../access';
import { board, db } from './storage';
import { programs, payers, settings, floridaReview } from '@/lib/fl-review';
import {
  reminderKinds,
  channels,
  visitTypes,
  isOpen,
  rmssd,
} from '@/lib/monitor';
import { decodeTenoviSandbox } from '@/lib/tenovi-measurements.mjs';
export const dynamic = 'force-dynamic';
const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
const fail = (error: string, status = 422) => reply({ error }, status);
const denied = () => fail('Assigned staff access required.', 403);
function identity(request: Request) {
  const g = access(request.headers.get('oai-authenticated-user-id'));
  return g &&
    ['desk', 'assistant', 'clinic', 'doctor', 'demo', 'billing'].includes(
      g.role,
    )
    ? g
    : null;
}
export async function GET(request: Request) {
  const g = identity(request);
  if (!g) return denied();
  try {
    const packet = new URL(request.url).searchParams.get('packet');
    const state = await board(g);
    if (packet === null) return reply(state);
    if (['clinic', 'assistant', 'desk'].includes(g.role) || !packet)
      return denied();
    const p = state.people.find(
      (person) =>
        person.events.find((e) =>
          ['handoff', 'return', 'transfer', 'policy'].includes(e.kind),
        )?.event === packet,
    );
    const event = p?.events.find((e) => e.event === packet);
    if (
      !p ||
      !p.policy ||
      !p.handoff ||
      event?.kind !== 'handoff' ||
      event.revision !== p.revision ||
      p.pending ||
      p.held
    )
      return denied();
    return new Response(
      JSON.stringify(
        {
          type: 'Fictional documentation review only',
          patient: p.patient,
          revision: p.revision,
          packet,
          routedAt: event.at,
          icd: p.icd,
          profile: p.policy,
          checks: event.payload.rules ?? floridaReview(p.policy),
          verifiedDeviceDays: 0,
          eligibleMinutes: 0,
          claimEnabled: false,
        },
        null,
        2,
      ),
      {
        headers: {
          'Content-Disposition': 'attachment; filename="fictional-review.json"',
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
          'Cross-Origin-Resource-Policy': 'same-origin',
        },
      },
    );
  } catch {
    return fail(
      'Cannot load monitoring records. Check the database migration.',
      503,
    );
  }
}
export async function POST(request: Request) {
  const g = identity(request);
  if (
    !g ||
    ['clinic', 'assistant', 'desk'].includes(g.role) ||
    request.headers.get('origin') !== new URL(request.url).origin
  )
    return denied();
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return fail('Use JSON.', 415);
  const raw = await request.text();
  if (raw.length > 8192) return fail('Request too large.', 413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail('Invalid request.', 400);
  }
  if (!body || typeof body.patient !== 'string')
    return fail('Select a fictional chart.');
  try {
    const state = await board(g);
    const p = state.people.find((v) => v.patient === body.patient);
    if (!p) return denied();
    const { kind } = body;
    const billing = g.role === 'billing';
    if (billing && kind !== 'return') return denied();
    const conflict = () =>
      fail('Chart or assignment changed. Refresh before retrying.', 409);
    if (
      body.version !== p.version ||
      body.revision !== p.revision ||
      body.lastEvent !== (p.events[0]?.event ?? '')
    )
      return conflict();
    const owner = g.owner,
      patient = p.patient,
      now = new Date().toISOString(),
      id = crypto.randomUUID(),
      d = db();
    const later: D1PreparedStatement[] = [];
    const guard =
      ' EXISTS (SELECT 1 FROM monitor_events WHERE owner=? AND event=?)';
    const data: Record<string, unknown> = {};
    const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
    if (kind === 'sync') {
      if (
        g.role !== 'doctor' ||
        !p.consent ||
        !p.approved ||
        p.devices.length !== 3 ||
        p.devices.some((x) => x.assignment_version !== p.version)
      )
        return denied();
      let measurements;
      try {
        measurements = await fetchBench(owner, p, now);
      } catch {
        return fail(
          'Device sync unavailable. Check bench assignment, credentials, data format and date range.',
          502,
        );
      }
      const fresh: typeof measurements = [];
      for (const row of measurements) {
        if (fresh.some((x) => x.source === row.source))
          return fail('Ambiguous duplicate. Review source data.');
        const seen = await d
          .prepare(
            'SELECT patient,value FROM monitor_observations WHERE owner=? AND source_key=?',
          )
          .bind(owner, row.source)
          .first<{ patient: string; value: string }>();
        if (seen) {
          if (seen.patient !== patient || seen.value !== row.value)
            return conflict();
          continue;
        }
        fresh.push(row);
        later.push(
          d
            .prepare(
              'INSERT INTO monitor_observations(owner,patient,equipment,event,source_key,metric,value,unit,observed,received,quality) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE' +
                guard,
            )
            .bind(
              owner,
              patient,
              row.device,
              id,
              row.source,
              row.metric,
              row.value,
              row.unit,
              row.observed,
              now,
              'Tenovi bench · unverified',
              owner,
              id,
            ),
        );
      }
      if (!fresh.length)
        return fail('No new eligible test readings. History unchanged.');
      data.summary =
        fresh.length + ' new Tenovi bench readings · excluded from billing';
      data.claimEnabled = false;
    } else if (kind === 'transfer') {
      const room = body.room;
      if (
        room === p.room ||
        (room !== null &&
          (!state.rooms.some((r) => r.room === room) ||
            state.people.some((v) => v.room === room)))
      )
        return fail('Choose an available room or home.');
      data.summary =
        (p.room ? 'Room ' + p.room : 'Home') +
        ' → ' +
        (room ? 'Room ' + room : 'Home') +
        ' · equipment verification reset';
      data.destination = room;
      later.push(
        d
          .prepare(
            'UPDATE monitor_assignments SET room=?,version=version+1,updated=? WHERE owner=? AND patient=? AND' +
              guard,
          )
          .bind(room, now, owner, patient, owner, id),
      );
    } else if (kind === 'verify') {
      if (
        !p.devices.length ||
        p.devices.every((v) => v.assignment_version === p.version)
      )
        return fail('No unconfirmed equipment.');
      data.summary =
        'Fictional kit reassigned · cuff, scale and interval sensor';
      later.push(
        d
          .prepare(
            'UPDATE monitor_equipment SET assignment_version=? WHERE owner=? AND patient=? AND' +
              guard,
          )
          .bind(p.version, owner, patient, owner, id),
      );
    } else if (kind === 'samples') {
      if (
        !p.approved ||
        !p.consent ||
        p.devices.length !== 3 ||
        p.devices.some((v) => v.assignment_version !== p.version)
      )
        return fail(
          'Confirm test equipment and a consented approved plan first.',
        );
      const sampleCount = p.readings.filter((r) => r.metric === 'HRV').length;
      if (sampleCount >= 30)
        return fail('The fictional rehearsal is limited to 30 sample sets.');
      const i = sampleCount % 5,
        stamp = now;
      const rr = [820, 850, 842, 803, 830, 826, 815, 811 + i * 5];
      const interval = p.devices.find((v) => v.kind === 'Interval sensor')!;
      const values: {
        metric: string;
        value: string;
        unit: string;
        key: string;
        device: string;
      }[] = [
        {
          metric: 'HRV',
          value: String(rmssd(rr)),
          unit: 'ms RMSSD',
          key: interval.equipment + stamp,
          device: interval.equipment,
        },
      ];
      for (const [metric, val, second] of [
        ['blood_pressure', 123 + i * 2, 76 + i],
        ['pulse', 72 + i, 0],
        ['weight', 156.4 + i / 10, 0],
      ] as const) {
        const scale = metric === 'weight';
        const device = p.devices.find(
          (v) => v.kind === (scale ? 'Scale' : 'Cuff'),
        )!;
        const [r] = decodeTenoviSandbox(
          {
            patient_id: patient,
            hwi_device_id: device.equipment,
            metric,
            value_1: String(val),
            value_2: second ? String(second) : undefined,
            timestamp: stamp,
            created: stamp,
            estimated_timestamp: false,
            timezone_offset: 0,
          },
          {
            synthetic: true,
            kind: scale ? 'scale' : 'cuff',
            organizationId: owner,
            patientId: patient,
            externalPatientId: patient,
            hwiDeviceId: device.equipment,
          },
          now,
        );
        values.push({
          metric: scale ? 'Weight' : second ? 'Blood pressure' : 'Heart rate',
          value: r.values.map((v) => v.value).join('/'),
          unit: scale ? 'lb' : second ? 'mmHg' : 'bpm',
          key: r.eventKey,
          device: device.equipment,
        });
        data.adapter = r.adapterVersion;
      }
      data.summary =
        'Simulated cuff, scale and RR samples · excluded from billing';
      data.intervalsMs = rr;
      for (const v of values)
        later.push(
          d
            .prepare(
              'INSERT INTO monitor_observations (owner,patient,equipment,event,source_key,metric,value,unit,observed,received,quality) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE' +
                guard,
            )
            .bind(
              owner,
              patient,
              v.device,
              id,
              v.key,
              v.metric,
              v.value,
              v.unit,
              stamp,
              now,
              'Simulated · unverified',
              owner,
              id,
            ),
        );
    } else if (kind === 'reminder') {
      if (
        !channels.includes(body.channel) ||
        !reminderKinds.includes(body.target) ||
        !p.consent ||
        !p.approved ||
        body.confirm !== true
      )
        return fail('Check plan, test contact permission and channel.');
      if (p.held && body.target === 'Exercise')
        return fail('Practice is paused.');
      const due = text(body.due);
      if (
        !Number.isFinite(Date.parse(due)) ||
        new Date(due).toISOString() !== due ||
        Date.parse(due) <= Date.now()
      )
        return fail('Choose a future time.');
      if (
        p.events.some(
          (e) =>
            isOpen(p, e) &&
            e.payload.target === body.target &&
            e.payload.due === due,
        )
      )
        return fail('This reminder already exists.');
      Object.assign(data, {
        due,
        target: body.target,
        channel: body.channel,
        summary: body.target + ' · ' + body.channel + ' draft',
        destination: 'Fictional contact only',
        consent: 'Test channel confirmed',
        message: 'Please open your care app for your next step.',
        delivery: 'Disabled',
        minutes: 0,
      });
    } else if (kind === 'cancel') {
      const r = p.events.find((e) => e.event === body.target && isOpen(p, e));
      if (!r) return fail('Reminder is no longer pending.');
      data.summary = 'Canceled ' + r.payload.summary;
      data.target = r.event;
    } else if (kind === 'visit') {
      const note = text(body.note);
      if (
        !p.consent ||
        !visitTypes.includes(body.mode) ||
        body.confirm !== true ||
        !note ||
        note.length > 1500 ||
        !Number.isInteger(body.minutes) ||
        body.minutes < 0 ||
        body.minutes > 240
      )
        return fail(
          'Confirm test consent, location, encounter type, minutes and reviewed note.',
        );
      Object.assign(data, {
        mode: body.mode,
        note,
        summary: body.mode + ' · reviewed fictional encounter',
        minutes: body.minutes,
        eligibleMinutes: 0,
      });
    } else if (kind === 'policy') {
      const { program, payer, setting, date } = body;
      if (
        !programs.some((x) => x === program) ||
        !payers.some((x) => x === payer) ||
        !settings.some((x) => x === setting) ||
        typeof date !== 'string' ||
        !/^202[67]-\d\d-\d\d$/.test(date) ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date
      )
        return fail(
          'Select a valid 2026 or 2027 service date and review profile.',
        );
      const plan = text(body.plan).slice(0, 90);
      const policy = { program, payer, setting, date, plan };
      Object.assign(data, {
        policy,
        summary: payer + ' · ' + program + ' · ' + setting + ' · ' + date,
        rules: floridaReview(policy),
        claimEnabled: false,
      });
    } else if (kind === 'handoff') {
      if (
        !p.policy ||
        !p.handoff ||
        p.held ||
        p.pending ||
        !p.approved ||
        !p.icd ||
        !p.consent ||
        !p.history.length
      )
        return fail(
          'Complete clinical review, resolve holds and prepare the internal packet first.',
        );
      const previous = p.events.find((e) =>
        ['handoff', 'return', 'policy', 'transfer'].includes(e.kind),
      );
      if (previous?.revision === p.revision && previous.kind === 'handoff')
        return fail('Already routed for review.');
      if (previous?.revision === p.revision && previous.kind === 'return')
        return fail(
          'Review the evidence and update the profile or clinical record before rerouting.',
        );
      Object.assign(data, {
        summary: 'Sent to internal coding review · claim locked',
        policy: p.policy,
        claimEnabled: false,
        verifiedDays: 0,
        eligibleMinutes: 0,
        icd: p.icd,
        rules: floridaReview(p.policy),
      });
    } else if (kind === 'return') {
      if (
        !billing ||
        p.events.find((e) => ['handoff', 'return', 'policy'].includes(e.kind))
          ?.kind !== 'handoff' ||
        !p.policy
      )
        return denied();
      data.summary =
        'Coding review returned · verify payer, service and device evidence';
    } else return fail('Unknown workflow.');
    // The event and all dependent writes share one D1 transaction. A stale assignment,
    // assessment, or competing chart action makes the entire operation a no-op.
    const stamp = d
      .prepare(`INSERT INTO monitor_events(owner,patient,event,kind,payload,actor,at,room,version,revision)
 SELECT a.owner,a.patient,?,?,?,?,?,a.room,a.version,? FROM monitor_assignments a
 LEFT JOIN test_patient_cases c ON c.owner_id=a.owner AND c.patient_id=a.patient
 LEFT JOIN test_cases l ON l.owner_id=a.owner AND a.patient='demo-jordan'
 WHERE a.owner=? AND a.patient=? AND a.version=? AND coalesce(c.revision,l.revision,0)=?
 AND coalesce((SELECT event FROM monitor_events WHERE owner=a.owner AND patient=a.patient ${billing ? "AND kind IN ('policy','handoff','return','transfer')" : ''} ORDER BY at DESC,rowid DESC LIMIT 1),'')=?`)
      .bind(
        id,
        kind,
        JSON.stringify(data),
        g.subject,
        now,
        p.revision,
        owner,
        patient,
        p.version,
        p.revision,
        p.events[0]?.event ?? '',
      );
    const [write] = await d.batch([stamp, ...later]);
    if (!write.meta.changes) return conflict();
    return reply({ saved: true });
  } catch (e) {
    if (e instanceof Error && e.message.includes('UNIQUE constraint'))
      return fail(
        'A newer assignment or reading already exists. Refresh.',
        409,
      );
    return fail(
      'Unable to complete the action. Refresh the chart before retrying.',
      503,
    );
  }
}
