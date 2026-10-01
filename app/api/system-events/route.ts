import {env} from 'cloudflare:workers';
import {createTechnicalHandlers} from '@/lib/technical-events.mjs';
export const dynamic='force-dynamic';
const handlers=createTechnicalHandlers(()=> (env as unknown as {DB:D1Database}).DB,(r:Request)=>r.headers.get('oai-authenticated-user-id'));
export const GET=(request:Request)=>handlers.GET(request);
export const POST=(request:Request)=>handlers.POST(request);
