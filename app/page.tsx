import CareWorkspace from './care-workspace';
import {isTestPatient} from '@/lib/clinical-intake.mjs';
import {getChatGPTUser,chatGPTSignInPath,chatGPTSignOutPath} from './chatgpt-auth';
export const dynamic='force-dynamic';

export default async function Home({searchParams}:{searchParams:Promise<{workspace?:string;patient?:string}>}) {
  const params=await searchParams;
  const initialView=params.workspace==='patient'?'patient':'provider';
  const initialPatientId=isTestPatient(params.patient)?params.patient:'demo-jordan';
  const user=await getChatGPTUser();
  if(!user)return <main style={{maxWidth:620,margin:'12vh auto',padding:32,fontFamily:'system-ui',lineHeight:1.6,color:'#173347'}}><p>AMERICAN WELLNESS · PRIVATE TEST WORKSPACE</p><h1 style={{fontSize:32,fontWeight:700}}>Sign in to your connected test record</h1><p>Use your ChatGPT account to save a fictional evaluation, approve its monitoring plan and reopen assessment summaries on another device.</p><a href={chatGPTSignInPath('/')} target="_top" style={{display:'inline-block',padding:'14px 22px',borderRadius:10,background:'#176d7b',color:'white',fontWeight:600,margin:'18px 0'}}>Sign in with ChatGPT</a><p>This private demo uses one owner account across physician, patient and billing workspace views. It is not configured for separate clinical users or real patient information.</p></main>;
  return <><div style={{padding:'8px 20px',textAlign:'right',fontSize:14}}>Private test account · <a href={chatGPTSignOutPath('/')} target="_top" style={{textDecoration:'underline'}}>Sign out</a></div><CareWorkspace initialView={initialView} initialMission={params.workspace==='mission'} initialPatientId={initialPatientId} /></>;
}
