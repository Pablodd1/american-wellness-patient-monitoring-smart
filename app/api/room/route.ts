import { env } from 'cloudflare:workers';
import { access } from '../../access';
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
    const source = JSON.parse(
      (env as unknown as { AW_CAMERAS: string }).AW_CAMERAS,
    )[room];
    const url = new URL(source.url);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      !source.token ||
      source.enabled !== true ||
      !(Date.parse(source.until) > Date.now())
    )
      return error(403);
    const res = await fetch(url, {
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
    return new Response(bytes.slice(0, length), {
      headers: { ...headers, 'Content-Type': 'image/jpeg' },
    });
  } catch {
    return error(503);
  }
}
