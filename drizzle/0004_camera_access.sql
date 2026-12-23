CREATE TABLE `monitor_camera_access` (
	`owner` text NOT NULL,
	`actor` text NOT NULL,
	`patient` text NOT NULL,
	`room` integer NOT NULL,
	`version` integer NOT NULL,
	`at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `camera_by_room` ON `monitor_camera_access` (`owner`,`room`,`at`);