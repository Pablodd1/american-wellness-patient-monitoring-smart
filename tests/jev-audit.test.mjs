import test from 'node:test';
import assert from 'node:assert/strict';
import {classify,probe,enrich,notify,monitorAccess,exitCodeFor,verifyGuardCoverage} from '../scripts/jev-audit.mjs';
test('auth redirects and sign-in shells never become a healthy app result',()=>{
 for(const input of [{status:302,redirected:true},{status:200,login:true},{status:403}]) assert.equal(classify({...input,kind:'page'}).state,'blocked');
});
test('unexpected errors remain failures; optional absent storefront routes are explicit skips',()=>{
 assert.equal(classify({status:500,kind:'page'}).should_alert,true);
 assert.equal(classify({status:404,kind:'not-configured'}).state,'skipped');
 assert.equal(classify({status:500,kind:'not-configured'}).state,'error');
 assert.equal(classify({status:200,kind:'auth-guard'}).state,'error');
 assert.equal(classify({status:401,kind:'auth-guard'}).state,'pass');
});
test('missing API key uses local rules without a vendor request',async()=>{assert.equal((await enrich([] ,{})).mode,'heuristic');});
test('HTTP inspection never returns page content',async()=>{
 const row=await probe('https://example.com/',{path:'/',kind:'page'},async()=>new Response('<html><main>Sign in with ChatGPT PRIVATE DATA</main></html>',{headers:{'content-type':'text/html'}}));
 assert.equal(row.state,'blocked');assert.equal(JSON.stringify(row).includes('PRIVATE DATA'),false);
});
test('network failures alert and notifications require explicit enablement',async()=>{
 const row=await probe('https://example.com/',{path:'/',kind:'page'},async()=>{throw new Error('secret');});
 assert.equal(row.state,'error');assert.equal(await notify({rows:[row]},{}),'disabled');
});
test('webhook failure propagates without hiding an outage',async()=>{
 await assert.rejects(()=>notify({rows:[{should_alert:true}]},{JEV_NOTIFY:'true',NOTIFICATION_WEBHOOK:'https://example.com/hook'},async()=>new Response('',{status:500})));
});

test('Jev receives sanitized checks with requested model; outage facts remain authoritative',async()=>{
 const rows=[{path:'/',status:500,state:'error',should_alert:true}];
 const result=await enrich(rows,{JEV_ENABLED:'true',TYPESAFE_API_KEY:'synthetic-test-only'},()=>({systemOne:async request=>{
 assert.equal(request.model,'jev-1.13.0'); assert.deepEqual(request.state,{checks:rows});
 return {model:'test-model',answers:{is_operational:{noul:1},severity:{choice:'none'},should_alert:{noul:0}}};
 }}));
 assert.equal(result.mode,'jev');assert.equal(result.rows[0].should_alert,true);
});
test('Jev failures remain explicit and fall back without exposing exception details',async()=>{
 const result=await enrich([],{JEV_ENABLED:'true',TYPESAFE_API_KEY:'synthetic-test-only'},()=>({systemOne:async()=>{throw new Error('secret');}}));
 assert.equal(result.mode,'heuristic-fallback'); assert.equal(JSON.stringify(result).includes('secret'),false);
});


test('TypeSafe stays disabled even with a key until explicitly enabled',async()=>{
 let called=false;
 const result=await enrich([],{TYPESAFE_API_KEY:'synthetic-only'},()=>{called=true;throw Error('must not call');});
 assert.equal(result.mode,'heuristic');assert.equal(called,false);
 assert.equal((await enrich([],{JEV_ENABLED:'true'})).mode,'heuristic-fallback');
});
test('platform access and user session remain distinct; guard omits session',()=>{
 const access=monitorAccess({SITES_SERVICE_TOKEN:'synthetic-platform',MONITOR_SESSION_COOKIE:'synthetic-session'});
 assert.equal(access.headers['OAI-Sites-Authorization'],'Bearer synthetic-platform');
 assert.equal(access.headers.Cookie,'synthetic-session');assert.equal(access.guardHeaders.Cookie,undefined);
 assert.deepEqual(monitorAccess({}),{headers:{},guardHeaders:{}});
});
test('authenticated probes never follow redirects or expose supplied credentials',async()=>{
 const headers=monitorAccess({SITES_SERVICE_TOKEN:'synthetic-secret',MONITOR_SESSION_COOKIE:'synthetic-cookie'}).headers;
 const row=await probe('https://example.com/',{path:'/api/health',kind:'health'},async(url,options)=>{
  assert.equal(url.origin,'https://example.com');assert.equal(options.redirect,'manual');assert.deepEqual(options.headers,headers);
  return Response.json({schemaVersion:1,status:'ok',checks:{api:'ok',database:'ok'}});
 },headers);
 assert.equal(row.state,'pass');assert.equal(JSON.stringify(row).includes('synthetic-'),false);
});
test('auth barriers remain blocked; database outages and exposed guards remain failures',()=>{
 assert.equal(classify({status:401,kind:'health'}).state,'blocked');
 assert.equal(classify({status:503,kind:'health'}).state,'error');
 assert.equal(classify({status:200,kind:'auth-guard'}).state,'error');
 assert.equal(exitCodeFor({errors:0,blocked:9,mode:'heuristic'}),2);
 assert.equal(exitCodeFor({errors:1,blocked:9,mode:'heuristic'}),1);
 assert.equal(exitCodeFor({errors:0,blocked:0,mode:'heuristic'}),0);
});
test('credentials cannot be sent to an alternate monitoring origin',()=>{
 assert.throws(()=>monitorAccess({SITES_SERVICE_TOKEN:'synthetic-only'},'https://unexpected.example'));
 assert.throws(()=>monitorAccess({MONITOR_SESSION_COOKIE:'synthetic-only'},'https://unexpected.example'));
});
test('a platform-wide 401 never masquerades as an application auth guard pass',()=>{
 const wall=[{path:'/',state:'blocked'},{path:'/api/test-case',state:'pass',status:401}];
 assert.equal(verifyGuardCoverage(wall)[1].state,'blocked');
 assert.equal(verifyGuardCoverage([...wall,{path:'/vision/manifest.json',state:'pass'}])[1].state,'pass');
});
