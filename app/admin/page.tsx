import { access } from '../access';
import { getChatGPTUser, chatGPTSignInPath } from '../chatgpt-auth';
import Clinic from './clinic';
export const dynamic = 'force-dynamic';
export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ patient?: string }>;
}) {
  const owner = await getChatGPTUser();
  if (!owner)
    return (
      <main style={{ padding: '10vw' }}>
        <h1>Private clinic demonstration</h1>
        <a href={chatGPTSignInPath('/admin')}>Sign in with ChatGPT</a>
      </main>
    );
  const grant = access(owner.userId);
  if (!grant || !['assistant','desk','demo', 'clinic', 'doctor', 'billing'].includes(grant.role))
    return <main>Clinic access required.</main>;
  const { patient } = await searchParams;
  return (
    <Clinic
      role={grant.role}
      initial={
        ['doctor', 'demo'].includes(grant.role) && typeof patient === 'string'
          ? patient
          : ''
      }
    />
  );
}
