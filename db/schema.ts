import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core';
export const testCases=sqliteTable('test_cases',{
 ownerId:text('owner_id').primaryKey(),
 record:text('record').notNull(),
 revision:integer('revision').notNull(),
 updatedAt:text('updated_at').notNull(),
});

export const testPatientCases=sqliteTable('test_patient_cases',{
 ownerId:text('owner_id').notNull(),
 patientId:text('patient_id').notNull(),
 record:text('record').notNull(),
 revision:integer('revision').notNull(),
 updatedAt:text('updated_at').notNull(),
},table=>[primaryKey({columns:[table.ownerId,table.patientId]})]);

export const technicalIncidents=sqliteTable('technical_incidents',{
 ownerId:text('owner_id').notNull(),
 code:text('code').notNull(),
 state:text('state').notNull(),
 occurrences:integer('occurrences').notNull(),
 updatedAt:integer('updated_at').notNull(),
},table=>[primaryKey({columns:[table.ownerId,table.code]})]);
