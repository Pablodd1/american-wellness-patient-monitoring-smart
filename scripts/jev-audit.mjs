import {pathToFileURL} from 'node:url';
import {writeFile, mkdir} from 'node:fs/promises';
export const DEFAULT_JEV_MODEL='jev-1.13.0';
export const ROUTES = [
 {path:'/api/health',kind:'health'}, {path:'/',kind:'page'}, {path:'/testing',kind:'page'},
 {path:'/api/test-case',kind:'auth-guard'}, {path:'/vision/manifest.json',kind:'asset'},
 ...['/categories','/products','/contact','/sitemap.xml','/robots.txt'].map(path=>({path,kind:'not-configured'})),
];
export function classify({status,kind,redirected=false,login=false,valid=true}) {
 if(redirected || (kind!=='auth-guard' && ([401,403].includes(status)||login))) return {state:'blocked',is_operational:false,severity:'warning',should_alert:true,reason:'Authentication prevents application verification'};
 if(kind==='not-configured' && status===404) return {state:'skipped',is_operational:null,severity:'none',should_alert:false,reason:'Not configured for this private clinical app'};
 if(kind==='auth-guard' && status===401) return {state:'pass',is_operational:true,severity:'none',should_alert:false,reason:'Unauthenticated access rejected; not a clinical workflow check'};
 const ok=kind!=='auth-guard' && status===200 && valid;
 return {state:ok?'pass':'error',is_operational:ok,severity:ok?'none':'critical',should_alert:!ok,reason:ok?'HTTP contract verified':'Unexpected response or unavailable route'};
}
export async function probe(base,route,fetcher=fetch,headers={}) {
 const start=performance.now();
 try {
  const r=await fetcher(new URL(route.path,base),{headers,redirect:'manual',signal:AbortSignal.timeout(10000)});
  // Never record or send response bodies, cookies, identity or query strings.
  let login=false, valid=true;
  if(r.status===200 && route.kind==='health') {
   const body=await r.json();valid=body.schemaVersion===1&&body.status==='ok'&&body.checks?.api==='ok'&&body.checks?.database==='ok';
  } else if(r.status===200 && route.kind==='page') {
   const reader=r.body?.getReader();let text='';let bytes=0;
   if(reader)try {while(bytes<131072){const part=await reader.read();if(part.done)break;bytes+=part.value.length;text+=new TextDecoder().decode(part.value);}}finally{await reader.cancel();}
   login=/Sign in to your connected test record|Sign in with ChatGPT|auth\.openai\.com/i.test(text);
   valid=(r.headers.get('content-type')??'').includes('text/html') && /<html|<main/i.test(text);
  } else {valid=route.kind!=='asset'||(r.headers.get('content-type')??'').includes('json');await r.body?.cancel();}
  return {path:route.path,status:r.status,durationMs:Math.round(performance.now()-start),...classify({status:r.status,kind:route.kind,redirected:r.status>=300&&r.status<400,login,valid})};
 } catch {return {path:route.path,status:0,durationMs:Math.round(performance.now()-start),state:'error',is_operational:false,severity:'critical',should_alert:true,reason:'Network failure or timeout'};}
}
export async function enrich(rows,env=process.env,clientFactory) {
 if(env.JEV_ENABLED!=='true')return {mode:'heuristic',reason:'TypeSafe enrichment disabled; deterministic HTTP checks are authoritative',rows};
 if(!env.TYPESAFE_API_KEY)return {mode:'heuristic-fallback',reason:'TypeSafe enrichment requested but TYPESAFE_API_KEY not configured',rows};
 try {
  const {TypeSafeClient,choice,noul}=await import('@typesafe-ai/sdk');
  const config={apiKey:env.TYPESAFE_API_KEY,baseURL:'https://api.typesafe.ai',timeout:5000,logLevel:'off'};
  const client=clientFactory?clientFactory(config):new TypeSafeClient(config);
  const result=await client.systemOne({model:env.JEV_MODEL||DEFAULT_JEV_MODEL,state:{checks:rows},questions:{
   is_operational:noul('Are all required HTTP checks passing? Blocked checks mean unverified, not operational.'),
   severity:choice('Classify operational severity.',{none:'All checks passed or explicitly not applicable',warning:'Checks blocked',critical:'Failed required HTTP check'}),
   should_alert:noul('Should an operator investigate a failed or blocked required check?'),
  }});
  const a=result.answers;
  if(!Number.isFinite(a.is_operational.noul)||!Number.isFinite(a.should_alert.noul)||!['none','warning','critical'].includes(a.severity.choice))throw new Error('Invalid classification');
  return {mode:'jev',model:result.model,classification:{is_operational:a.is_operational.noul>=0.5,severity:a.severity.choice,should_alert:a.should_alert.noul>=0.5},rows};
 }catch{return {mode:'heuristic-fallback',reason:'Jev unavailable or invalid model/response; deterministic failures remain authoritative',rows};}
}
export async function notify(report,env=process.env,fetcher=fetch) {
 if(!report.rows.some(r=>r.should_alert))return 'not-needed';
 if(env.JEV_NOTIFY!=='true')return 'disabled';
 const payload={service:'American Wellness HTTP monitor',checkedAt:report.checkedAt,errors:report.errors,blocked:report.blocked,checks:report.rows};
 let url,options;
 if(env.NOTIFICATION_WEBHOOK){url=new URL(env.NOTIFICATION_WEBHOOK);if(url.protocol!=='https:'||url.username||url.password)throw new Error('Invalid webhook');options={body:JSON.stringify(payload),headers:{'Content-Type':'application/json'}};}
 else if(env.RESEND_API_KEY&&env.NOTIFICATION_EMAIL&&env.NOTIFICATION_FROM){url=new URL('https://api.resend.com/emails');options={headers:{'Content-Type':'application/json',Authorization:`Bearer ${env.RESEND_API_KEY}`},body:JSON.stringify({from:env.NOTIFICATION_FROM,to:[env.NOTIFICATION_EMAIL],subject:'American Wellness monitoring needs attention',text:JSON.stringify(payload,null,2)})};}
 else return 'not-configured';
 const r=await fetcher(url,{method:'POST',...options,redirect:'error',signal:AbortSignal.timeout(10000)});await r.body?.cancel();if(!r.ok)throw new Error('Notification failed');return 'sent';
}
// Credentials travel only to the validated origin, never across redirects.
// The guard probe deliberately omits the user session to verify application rejection.
export function monitorAccess(env={},origin='https://remote-wellness-monitoring.jasssss.chatgpt.site') {
 const allowed=new URL(env.MONITOR_AUTH_ORIGIN||'https://remote-wellness-monitoring.jasssss.chatgpt.site');
 if((env.SITES_SERVICE_TOKEN||env.MONITOR_SESSION_COOKIE) && origin!==allowed.origin)throw new Error('Monitoring credentials are restricted to MONITOR_AUTH_ORIGIN');
 const guardHeaders={};
 if(env.SITES_SERVICE_TOKEN)guardHeaders['OAI-Sites-Authorization']=`Bearer ${env.SITES_SERVICE_TOKEN}`;
 return {guardHeaders,headers:{...guardHeaders,...(env.MONITOR_SESSION_COOKIE?{Cookie:env.MONITOR_SESSION_COOKIE}:{})}};
}
export function verifyGuardCoverage(rows) {
 const reachedApplication=rows.some(row=>row.path!=='/api/test-case'&&row.state==='pass');
 return rows.map(row=>row.path==='/api/test-case'&&row.state==='pass'&&!reachedApplication
  ? {...row,state:'blocked',is_operational:false,severity:'warning',should_alert:true,reason:'Platform access is unverified; its 401 cannot verify the application auth guard'} : row);
}
export function exitCodeFor(report) {
 return report.errors||report.notification==='failed'?1:report.blocked||report.mode==='heuristic-fallback'?2:0;
}
export async function main(env=process.env) {
 const base=new URL(env.BASE_URL||'https://remote-wellness-monitoring.jasssss.chatgpt.site/');
 if(base.username||base.password||base.search||base.hash||base.pathname!=='/'||!(base.protocol==='https:'||(base.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(base.hostname))))throw new Error('BASE_URL must be an HTTPS origin or local HTTP origin');
 const access=monitorAccess(env,base.origin);
 const rows=verifyGuardCoverage(await Promise.all(ROUTES.map(route=>probe(base,route,fetch,route.kind==='auth-guard'?access.guardHeaders:access.headers))));
 const report={checkedAt:new Date().toISOString(),scope:'HTTP smoke checks only; no browser, clinical or Core Web Vitals validation',access:{platformCredentialConfigured:!!env.SITES_SERVICE_TOKEN,sessionConfigured:!!env.MONITOR_SESSION_COOKIE},...await enrich(rows,env),errors:rows.filter(r=>r.state==='error').length,blocked:rows.filter(r=>r.state==='blocked').length};
 try{report.notification=await notify(report,env);}catch{report.notification='failed';}
 await mkdir('artifacts',{recursive:true});await writeFile('artifacts/jev-audit.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
 return exitCodeFor(report);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().then(code=>{process.exitCode=code;}).catch(()=>{console.error('Monitor configuration or execution failed; details suppressed to protect secrets.');process.exitCode=1;});

