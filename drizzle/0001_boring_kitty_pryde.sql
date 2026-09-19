CREATE TABLE `test_patient_cases` (
	`owner_id` text NOT NULL,
	`patient_id` text NOT NULL,
	`record` text NOT NULL,
	`revision` integer NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`owner_id`, `patient_id`)
);
