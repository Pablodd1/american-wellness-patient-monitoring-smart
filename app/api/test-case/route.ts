import { env } from 'cloudflare:workers';
import {createCaseHandlers} from '@/lib/test-case-api.mjs';
export const dynamic='force-dynamic';
function db(){const binding=(env as unknown as {DB?:D1Database}).DB;if(!binding)throw new Error('Test storage is unavailable.');return binding;}
// Sites dispatch supplies authenticated identity; never use body/query claims as identity.
const handlers=createCaseHandlers(db,(request:Request)=>request.headers.get('oai-authenticated-user-id'));
export const GET=handlers.GET;
export const POST=handlers.POST;
