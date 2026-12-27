import { access } from '../../../access';
import { db } from '../../monitor/storage';
export const dynamic = 'force-dynamic';
const respond = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
async function handle(req: Request) {
  const g = access(req.headers.get('oai-authenticated-user-id'));
  if (!g || !['demo', 'doctor', 'clinic'].includes(g.role))
    return respond(null, 403);
  const allowed = (room: number) =>
    [101, 102, 103, 104].includes(room) &&
    (g.role === 'demo' || g.rooms.includes(room));
  if (req.method === 'GET') {
    const { results } = await db()
      .prepare(
        `SELECT r.id,r.patient,r.room,r.version,r.source,r.reason,r.opened,r.accepted,r.closed FROM room_reviews r JOIN monitor_assignments a ON a.patient=r.patient AND a.room=r.room AND a.owner=r.owner AND a.version=r.version WHERE r.owner=? ORDER BY r.closed IS NULL DESC,r.opened DESC LIMIT 64`,
      )
      .bind(g.owner)
      .all<{ room: number }>();
    return respond(results.filter((r) => allowed(r.room)));
  }
  if (
    req.headers.get('origin') !== new URL(req.url).origin ||
    !req.headers.get('content-type')?.startsWith('application/json')
  )
    return respond(null, 403);
  const { room, version, id, action, patient } = ((await req
    .json()
    .catch(() => null)) ?? {}) as {
    patient: string;
    room: number;
    version: number;
    action: string;
    id: string;
  };
  if (
    typeof patient !== 'string' ||
    !allowed(room) ||
    !Number.isSafeInteger(version)
  )
    return respond(null, 403);
  const now = new Date().toISOString();
  let stmt;
  if (action === 'replay') {
    stmt = db()
      .prepare(
        `INSERT OR IGNORE INTO room_reviews(id,patient,owner,room,version,source,reason,opened,created_by) SELECT ?,patient,owner,room,version,'Replay','Multiple detections',?,? FROM monitor_assignments WHERE owner=? AND room=? AND version=? AND patient=?`,
      )
      .bind(
        crypto.randomUUID(),
        now,
        g.subject,
        g.owner,
        room,
        version,
        patient,
      );
  } else {
    if (typeof id !== 'string' || !['accept', 'close'].includes(action))
      return respond(null, 400);
    const accept = action === 'accept';
    stmt = db()
      .prepare(
        `UPDATE room_reviews SET ${accept ? 'accepted=?,responder=?' : 'closed=?,closer=?'} WHERE id=? AND owner=? AND room=? AND version=? AND closed IS NULL AND accepted IS ${accept ? '' : 'NOT '}NULL AND EXISTS(SELECT 1 FROM monitor_assignments a WHERE a.patient=room_reviews.patient AND a.owner=room_reviews.owner AND a.room=room_reviews.room AND a.version=room_reviews.version)`,
      )
      .bind(now, g.subject, id, g.owner, room, version);
  }
  const result = await stmt.run();
  return respond(null, result.meta.changes === 1 ? 200 : 409);
}
export { handle as GET, handle as POST };
