import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
export const testCases=sqliteTable('test_cases',{
 ownerId:text('owner_id').primaryKey(),
 record:text('record').notNull(),
 revision:integer('revision').notNull(),
 updatedAt:text('updated_at').notNull(),
});
