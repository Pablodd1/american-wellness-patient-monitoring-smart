CREATE TABLE `technical_incidents` (
	`owner_id` text NOT NULL,
	`code` text NOT NULL,
	`state` text NOT NULL,
	`occurrences` integer NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`owner_id`, `code`)
);
