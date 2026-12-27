import { access } from './access';
import { redirect } from 'next/navigation';
import CareWorkspace from './care-workspace';
import { isTestPatient } from '@/lib/clinical-intake.mjs';
import {
  getChatGPTUser,
  chatGPTSignInPath,
  chatGPTSignOutPath,
} from './chatgpt-auth';
export const dynamic = 'force-dynamic';

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ workspace?: string; patient?: string }>;
}) {
  const params = await searchParams;
  const initialView = params.workspace === 'patient' ? 'patient' : 'provider';
  const initialPatientId = isTestPatient(params.patient)
    ? params.patient
    : 'demo-jordan';
  const user = await getChatGPTUser();
  if (!user)
    return (
      <main
        style={{
          maxWidth: 620,
          margin: '12vh auto',
          padding: 32,
          fontFamily: 'system-ui',
          lineHeight: 1.6,
          color: '#173347',
        }}
      >
        <p>AMERICAN WELLNESS · PRIVATE TEST WORKSPACE</p>
        <h1 style={{ fontSize: 32, fontWeight: 700 }}>
          Sign in to your connected test record
        </h1>
        <p>
          Use your ChatGPT account to save a fictional evaluation, approve its
          monitoring plan and reopen assessment summaries on another device.
        </p>
        <a
          href={chatGPTSignInPath('/')}
          target="_top"
          style={{
            display: 'inline-block',
            padding: '14px 22px',
            borderRadius: 10,
            background: '#176d7b',
            color: 'white',
            fontWeight: 600,
            margin: '18px 0',
          }}
        >
          Sign in with ChatGPT
        </a>
        <p>Use your own assigned account. Fictional records only.</p>
      </main>
    );
  const grant = access(user.userId);
  if (!grant)
    return (
      <main>
        Access unavailable. Ask your clinic administrator to check the account
        assignment. <a href={chatGPTSignOutPath()}>Sign out</a>
      </main>
    );
  if (['desk','assistant'].includes(grant.role)||grant.role === 'clinic'||grant.role==='billing') redirect('/admin');
  const home = grant.role === 'patient' || grant.role === 'caregiver';
  return (
    <>
      <div style={{ padding: '8px 20px', textAlign: 'right', fontSize: 14 }}>
        {grant.role} · fictional records ·{' '}
        <a
          href={chatGPTSignOutPath('/')}
          target="_top"
          style={{ textDecoration: 'underline' }}
        >
          Sign out
        </a>
      </div>
      <CareWorkspace
        role={grant.role}
        initialView={home ? 'patient' : initialView}
        initialMission={params.workspace === 'mission'}
        initialPatientId={home ? grant.patient : initialPatientId}
      />
    </>
  );
}
