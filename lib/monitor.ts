import type { Policy } from './fl-review';
export type Room = {
  room: number;
  label: string;
  transport: string;
  allowed: boolean;
  configured: boolean;
};
export type Device = {
  equipment: string;
  kind: string;
  transport: string;
  assignment_version: number;
};
export type Reading = {
  metric: string;
  equipment: string;
  value: string;
  unit: string;
  observed: string;
  received: string;
  quality: string;
};
export type Activity = {
  revision: number;
  kind: string;
  at: string;
  event: string;
  actor: string;
  payload: {
    summary: string;
    policy?: Policy;
    rules?: unknown;
    due?: string;
    target?: string;
    channel?: string;
    note?: string;
    plan?: string;
    mode?: string;
    minutes?: number;
  };
};
export type Person = {
  patient: string;
  name: string;
  room: number | null;
  version: number;
  revision: number;
  pending: number;
  held: boolean;
  approved: boolean;
  consent: boolean;
  icd?: string;
  followup?: string;
  devices: Device[];
  canSync?:boolean;
  readings: Reading[];
  events: Activity[];
  policy?: Policy;
  history: {
    actor: string;
    receivedAt: string;
    status: string;
    cameraSummary: string;
  }[];
  handoff?: string;
};
export type Board = {
  people: Person[];
  rooms: Room[];
  site: string;
  role: string;
};
export const devices = ['Cuff', 'Scale', 'Interval sensor'];
export const reminderKinds = [
  'Follow-up visit',
  'Daily check-in',
  'Device reading',
  'Exercise',
];
export const channels = ['App', 'Text', 'Email'];
export const visitTypes = [
  'Video visit',
  'Phone',
  'Office visit',
  'Facility round',
  'Home visit',
];
export function isOpen(p: Person, e: Activity) {
  return (
    e.kind === 'reminder' &&
    !p.events.some(
      (other) => other.kind === 'cancel' && other.payload.target === e.event,
    )
  );
}
export function currentDate() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/New_York',
  }).format(new Date());
}
export function rmssd(ms: number[]) {
  if (ms.length < 3 || ms.some((v) => !Number.isFinite(v) || v <= 0))
    return null;
  return (
    Math.round(
      Math.sqrt(
        ms.slice(1).reduce((s, v, i) => s + (v - ms[i]) ** 2, 0) /
          (ms.length - 1),
      ) * 10,
    ) / 10
  );
}
