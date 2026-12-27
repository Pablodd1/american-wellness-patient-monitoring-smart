import { env } from 'cloudflare:workers';
import { createCaseHandlers } from '@/lib/test-case-api.mjs';
export const dynamic = 'force-dynamic';
function db() {
  const binding = (env as unknown as { DB?: D1Database }).DB;
  if (!binding) throw new Error('Test storage is unavailable.');
  return binding;
}
// Sites dispatch supplies authenticated identity; never use body/query claims as identity.

import { access } from '../../access';
import { emptyIntake } from '@/lib/clinical-intake.mjs';
const deny = () =>
  Response.json(
    { error: 'Access denied.' },
    { status: 403, headers: { 'Cache-Control': 'no-store' } },
  );
async function handle(request: Request) {
  const id = request.headers.get('oai-authenticated-user-id');
  if (!id)
    return Response.json({ error: 'Sign in required.' }, { status: 401 });
  const grant = access(id);
  if (!grant || ['desk','assistant'].includes(grant.role) || grant.role==='billing' || grant.role==='clinic') return deny();
  const handlers = createCaseHandlers(
    db,
    () => grant.owner,
    () => grant.subject,
  );
  const post = request.method === 'POST';
  const home = grant.role === 'patient' || grant.role === 'caregiver';
  if (post && grant.role !== 'demo') {
    const raw = await request.clone().text();
    if (raw.length > 120000) return deny();
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return deny();
    }
    if (!body || typeof body !== 'object') return deny();
    if (home) {
      if (
        body.patientId !== grant.patient ||
        body.action !== 'session' ||
        body.session?.actor !==
          (grant.role === 'patient' ? 'Patient' : 'Caregiver')
      )
        return deny();
    } else if (body.action === 'session') return deny();
  }
  if (
    !post &&
    home &&
    new URL(request.url).searchParams.get('patientId') !== grant.patient
  )
    return deny();
  const response = await (post
    ? handlers.POST(request)
    : handlers.GET(request));
  if (!response.ok || grant.role === 'demo') return response;
  const { record: r, revision } = (await response.json()) as {
    record: ReturnType<typeof emptyIntake>;
    revision: number;
  };
  if (home && r.patientId !== grant.patient) return deny();
  if (
    !post &&
    grant.role === 'doctor' &&
    new URL(request.url).searchParams.get('watch') === '1'
  ) {
    return Response.json(
      {
        revision,
        concern: r.sessions.some((s) => s.status === 'Needs review'),
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  }
  const record =
    grant.role === 'doctor'
      ? r
      : {
          patientId: r.patientId,
          alias: r.alias,
          testOnly: true,
          approved: r.approved && {
            digest: r.approved.digest,
            at: r.approved.at,
            reviewer: 'Clinic',
          },
          tasks: r.approved ? r.tasks : [],
          sessions: r.sessions.map((s) => ({
            status: s.status,
            receivedAt: s.receivedAt,
            planVersion: s.planVersion,
          })),
          ...(home && r.approved
            ? {
                consent: r.consent,
                frequency: r.frequency,
                instructions: r.instructions,
                goals: r.goals,
                followupDate: r.followupDate,
                clinicalPlan: r.clinicalPlan,
              }
            : {}),
        };
  return Response.json(
    { record, revision, access: grant.role },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
export const GET = handle;
export const POST = handle;
