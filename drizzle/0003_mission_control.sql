CREATE TABLE `monitor_assignments` (
	`owner` text NOT NULL,
	`patient` text NOT NULL,
	`room` integer,
	`version` integer NOT NULL,
	`updated` text NOT NULL,
	PRIMARY KEY(`owner`, `patient`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `single_room_occupant` ON `monitor_assignments` (`owner`,`room`);--> statement-breakpoint
CREATE TABLE `monitor_events` (
	`owner` text NOT NULL,
	`patient` text NOT NULL,
	`event` text NOT NULL,
	`kind` text NOT NULL,
	`payload` text NOT NULL,
	`actor` text NOT NULL,
	`at` text NOT NULL,
	`room` integer,
	`version` integer NOT NULL,
	`revision` integer NOT NULL,
	PRIMARY KEY(`owner`, `event`)
);
--> statement-breakpoint
CREATE INDEX `events_by_patient` ON `monitor_events` (`owner`,`patient`,`at`);--> statement-breakpoint
CREATE TABLE `monitor_equipment` (
	`owner` text NOT NULL,
	`equipment` text NOT NULL,
	`kind` text NOT NULL,
	`patient` text,
	`room` integer,
	`transport` text NOT NULL,
	`assignment_version` integer NOT NULL,
	PRIMARY KEY(`owner`, `equipment`)
);
--> statement-breakpoint
CREATE INDEX `patient_equipment` ON `monitor_equipment` (`owner`,`patient`);--> statement-breakpoint
CREATE TABLE `monitor_observations` (
	`owner` text NOT NULL,
	`patient` text NOT NULL,
	`equipment` text NOT NULL,
	`event` text NOT NULL,
	`source_key` text NOT NULL,
	`metric` text NOT NULL,
	`value` text NOT NULL,
	`unit` text NOT NULL,
	`observed` text NOT NULL,
	`received` text NOT NULL,
	`quality` text NOT NULL,
	PRIMARY KEY(`owner`, `source_key`)
);
--> statement-breakpoint
CREATE INDEX `patient_trends` ON `monitor_observations` (`owner`,`patient`,`observed`);--> statement-breakpoint
CREATE TABLE `monitor_rooms` (
	`owner` text NOT NULL,
	`site` text NOT NULL,
	`room` integer NOT NULL,
	`label` text NOT NULL,
	PRIMARY KEY(`owner`, `room`)
);
--> statement-breakpoint
CREATE TABLE `monitor_sites` (
	`owner` text NOT NULL,
	`site` text NOT NULL,
	`label` text NOT NULL,
	`zone` text NOT NULL,
	PRIMARY KEY(`owner`, `site`)
);
