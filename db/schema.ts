import { sql } from 'drizzle-orm';
import {
  sqliteTable,
  text,
  integer,
  primaryKey,
  uniqueIndex,
  index,
} from 'drizzle-orm/sqlite-core';
export const sites = sqliteTable(
  'monitor_sites',
  {
    owner: text('owner').notNull(),
    site: text('site').notNull(),
    label: text('label').notNull(),
    zone: text('zone').notNull(),
  },
  (t) => [primaryKey({ columns: [t.owner, t.site] })],
);
export const rooms = sqliteTable(
  'monitor_rooms',
  {
    owner: text('owner').notNull(),
    site: text('site').notNull(),
    room: integer('room').notNull(),
    label: text('label').notNull(),
  },
  (t) => [primaryKey({ columns: [t.owner, t.room] })],
);
export const assignments = sqliteTable(
  'monitor_assignments',
  {
    owner: text('owner').notNull(),
    patient: text('patient').notNull(),
    room: integer('room'),
    version: integer('version').notNull(),
    updated: text('updated').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.owner, t.patient] }),
    uniqueIndex('single_room_occupant').on(t.owner, t.room),
  ],
);
export const equipment = sqliteTable(
  'monitor_equipment',
  {
    owner: text('owner').notNull(),
    equipment: text('equipment').notNull(),
    kind: text('kind').notNull(),
    patient: text('patient'),
    room: integer('room'),
    transport: text('transport').notNull(),
    assignmentVersion: integer('assignment_version').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.owner, t.equipment] }),
    index('patient_equipment').on(t.owner, t.patient),
  ],
);
export const chartEvents = sqliteTable(
  'monitor_events',
  {
    owner: text('owner').notNull(),
    patient: text('patient').notNull(),
    event: text('event').notNull(),
    kind: text('kind').notNull(),
    payload: text('payload').notNull(),
    actor: text('actor').notNull(),
    at: text('at').notNull(),
    room: integer('room'),
    version: integer('version').notNull(),
    revision: integer('revision').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.owner, t.event] }),
    index('events_by_patient').on(t.owner, t.patient, t.at),
  ],
);
export const observations = sqliteTable(
  'monitor_observations',
  {
    owner: text('owner').notNull(),
    patient: text('patient').notNull(),
    equipment: text('equipment').notNull(),
    event: text('event').notNull(),
    sourceKey: text('source_key').notNull(),
    metric: text('metric').notNull(),
    value: text('value').notNull(),
    unit: text('unit').notNull(),
    observed: text('observed').notNull(),
    received: text('received').notNull(),
    quality: text('quality').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.owner, t.sourceKey] }),
    index('patient_trends').on(t.owner, t.patient, t.observed),
  ],
);
// Access metadata only. No frames, credentials or network addresses.
export const cameraAccess = sqliteTable(
  'monitor_camera_access',
  {
    owner: text('owner').notNull(),
    actor: text('actor').notNull(),
    patient: text('patient').notNull(),
    room: integer('room').notNull(),
    version: integer('version').notNull(),
    at: text('at').notNull(),
  },
  (t) => [index('camera_by_room').on(t.owner, t.room, t.at)],
);
export const testCases = sqliteTable('test_cases', {
  ownerId: text('owner_id').primaryKey(),
  record: text('record').notNull(),
  revision: integer('revision').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const testPatientCases = sqliteTable(
  'test_patient_cases',
  {
    ownerId: text('owner_id').notNull(),
    patientId: text('patient_id').notNull(),
    record: text('record').notNull(),
    revision: integer('revision').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.ownerId, table.patientId] })],
);

export const technicalIncidents = sqliteTable(
  'technical_incidents',
  {
    ownerId: text('owner_id').notNull(),
    code: text('code').notNull(),
    state: text('state').notNull(),
    occurrences: integer('occurrences').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.ownerId, table.code] })],
);
export const roomReviews = sqliteTable(
  'room_reviews',
  {
    patient: text('patient').notNull(),
    id: text('id').primaryKey(),
    owner: text('owner').notNull(),
    room: integer('room').notNull(),
    version: integer('version').notNull(),
    source: text('source').notNull(),
    reason: text('reason').notNull(),
    opened: text('opened').notNull(),
    createdBy: text('created_by').notNull(),
    accepted: text('accepted'),
    responder: text('responder'),
    closed: text('closed'),
    closer: text('closer'),
  },
  (t) => [
    uniqueIndex('one_open_room_review')
      .on(t.owner, t.patient, t.room, t.version, t.source, t.reason)
      .where(sql`${t.closed} IS NULL`),
  ],
);
