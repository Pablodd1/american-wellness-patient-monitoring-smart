import {TECHNICAL_EVENTS} from '@/lib/technical-events.mjs';
const reported=new Map<string,{state:string;at:number}>();
let queue:Promise<unknown>=Promise.resolve();
export function reportTechnical(code:keyof typeof TECHNICAL_EVENTS,state:'open'|'resolved'){
 const last=reported.get(code),now=Date.now();
 if(last?.state===state&&(state==='resolved'||now-last.at<60000))return;
 reported.set(code,{state,at:now});
 // Serialize reports so a recovery cannot overtake the failure. Never retry clinical writes here.
 queue=queue.then(async()=>{try{const response=await fetch('/api/system-events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,state,simulation:false}),signal:AbortSignal.timeout(5000)});if(!response.ok)throw Error();}catch{if(reported.get(code)?.at===now)reported.delete(code);}});
}
