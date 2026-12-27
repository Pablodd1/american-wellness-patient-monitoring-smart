import { access } from '../../access';
import { cameraSource, db } from '../monitor/storage';
export const dynamic = 'force-dynamic';
const headers = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin',
};
export async function POST(request: Request) {
  const g = access(request.headers.get('oai-authenticated-user-id'));
  const error = (status: number) => new Response(null, { status, headers });
  if (
    !g ||
    !['clinic', 'doctor'].includes(g.role) ||
    request.headers.get('origin') !== new URL(request.url).origin ||
    request.headers.get('x-aw-view') !== 'confirm'
  )
    return error(403);
  const room = Number(new URL(request.url).searchParams.get('room'));
  if (![101, 102, 103, 104].includes(room) || !g.rooms.includes(room))
    return error(403);
  try {
    const assignment = async () =>
      db()
        .prepare(
          'SELECT patient,version FROM monitor_assignments WHERE owner=? AND room=?',
        )
        .bind(g.owner, room)
        .first<{ patient: string; version: number }>();
    const current = await assignment();
    if (
      !current ||
      current.patient !== request.headers.get('x-aw-patient') ||
      String(current.version) !== request.headers.get('x-aw-version')
    )
      return error(403);
    const source = cameraSource(room, current.patient, current.version);
    if (!source) return error(403);
    const res = await fetch(source.url, {
      redirect: 'error',
      headers: {
        Authorization: 'Bearer ' + source.token,
        'Cache-Control': 'no-cache',
      },
      signal: AbortSignal.timeout(5000),
    });
    if (
      !res.ok ||
      res.headers.get('content-type')?.split(';')[0] !== 'image/jpeg' ||
      !res.body
    )
      return error(502);
    const stamp = Number(res.headers.get('x-aw-captured'));
    if (!Number.isSafeInteger(stamp) || Math.abs(Date.now() - stamp) > 7500)
      return error(502);
    const reader = res.body.getReader(),
      bytes = new Uint8Array(2000000);
    let length = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (length + chunk.value.length > bytes.length) {
        await reader.cancel();
        return error(502);
      }
      bytes.set(chunk.value, length);
      length += chunk.value.length;
    }
    if (
      bytes[0] !== 255 ||
      bytes[1] !== 216 ||
      bytes[length - 2] !== 255 ||
      bytes[length - 1] !== 217
    )
      return error(502);
    // Record each authorized frame release only while the assignment still matches.
    if (Date.parse(source.until) <= Date.now()) return error(403);
    const result = await db()
      .prepare(
        'INSERT INTO monitor_camera_access(owner,actor,patient,room,version,at) SELECT owner,?,patient,room,version,? FROM monitor_assignments WHERE owner=? AND room=? AND patient=? AND version=?',
      )
      .bind(
        g.subject,
        new Date().toISOString(),
        g.owner,
        room,
        current.patient,
        current.version,
      )
      .run();
    if (
      Math.abs(Date.now() - stamp) > 7500 ||
      result.meta.changes !== 1 ||
      Date.parse(source.until) <= Date.now()
    )
      return error(403);
    const count = res.headers.get('x-aw-people');
    if (!count || !['0', '1', '2'].includes(count)) return error(502);
    if (count !== '1') {
      await db()
        .prepare(
          `INSERT OR IGNORE INTO room_reviews(id,patient,owner,room,version,source,reason,opened,created_by) SELECT ?,patient,owner,room,version,'Gateway',?,?,? FROM monitor_assignments WHERE owner=? AND room=? AND version=? AND patient=?`,
        )
        .bind(
          crypto.randomUUID(),
          count === '0' ? 'No detection' : 'Multiple detections',
          new Date().toISOString(),
          g.subject,
          g.owner,
          room,
          current.version,
          current.patient,
        )
        .run();
    }
    if (
      Date.parse(source.until) <= Date.now() ||
      Math.abs(Date.now() - stamp) > 7500
    )
      return error(403);
    return new Response(bytes.slice(0, length), {
      headers: {
        ...headers,
        'Content-Type': 'image/jpeg',
        'X-AW-Captured': String(stamp),
        'X-AW-People': count,
      },
    });
  } catch {
    return error(503);
  }
}
