import { env } from 'cloudflare:workers';
import { isTestPatient } from '@/lib/clinical-intake.mjs';
export type Role =
  | 'assistant'
  | 'desk'
  | 'clinic'
  | 'doctor'
  | 'patient'
  | 'caregiver'
  | 'demo'
  | 'billing';
type Grant = {
  role: Role;
  subject: string;
  owner: string;
  patient?: string;
  rooms: number[];
};
export function access(id: string | null): Grant | null {
  if (!id) return null;
  const raw = (env as unknown as { AW_ROSTER?: string }).AW_ROSTER;
  // Unconfigured accounts retain only their own isolated fictional sandbox.
  if (raw === undefined)
    return { role: 'demo', subject: id, owner: id, rooms: [] };
  try {
    const roster = JSON.parse(raw);
    const matches = roster.accounts.filter((a: { id: string }) => a.id === id);
    const a = matches[0];
    if (
      matches.length !== 1 ||
      ![
        'assistant',
        'desk',
        'clinic',
        'doctor',
        'patient',
        'caregiver',
        'billing',
      ].includes(a.role) ||
      typeof roster.owner !== 'string' ||
      !roster.owner.trim()
    )
      return null;
    if (
      (a.role === 'caregiver' || a.role === 'patient') &&
      !isTestPatient(a.patient)
    )
      return null;
    if (a.role === 'caregiver' && a.authorityVerified !== true) return null;
    if (
      (a.role === 'caregiver' || a.expires !== undefined) &&
      !(Date.parse(a.expires) > Date.now())
    )
      return null;
    return {
      role: a.role,
      subject: id,
      owner: roster.owner,
      patient: a.patient,
      rooms: Array.isArray(a.rooms) ? a.rooms : [],
    };
  } catch {
    return null;
  }
}
