import {access} from '../access';
import { getChatGPTUser, chatGPTSignInPath } from '../chatgpt-auth';
import Clinic from './clinic';
export const dynamic = 'force-dynamic';
export default async function AdminPage() {
  const owner = await getChatGPTUser();
  if (!owner)
    return (
      <main style={{ padding: '10vw' }}>
        <h1>Private clinic demonstration</h1>
        <a href={chatGPTSignInPath('/admin')}>Sign in with ChatGPT</a>
      </main>
    );
  const grant=access(owner.userId);
  if(!grant||!['demo','clinic','doctor'].includes(grant.role))return <main>Clinic access required.</main>;
  return <Clinic role={grant.role} roomsAllowed={grant.rooms}/>;
}
