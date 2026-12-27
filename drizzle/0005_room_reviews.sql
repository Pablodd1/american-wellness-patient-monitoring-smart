CREATE TABLE room_reviews(
 id TEXT PRIMARY KEY, patient TEXT NOT NULL, owner TEXT NOT NULL, room INTEGER NOT NULL, version INTEGER NOT NULL,
 source TEXT NOT NULL, reason TEXT NOT NULL, opened TEXT NOT NULL, created_by TEXT NOT NULL,
 accepted TEXT, responder TEXT, closed TEXT, closer TEXT
);
--> statement-breakpoint
CREATE UNIQUE INDEX one_open_room_review ON room_reviews(owner,patient,room,version,source,reason) WHERE closed IS NULL;
