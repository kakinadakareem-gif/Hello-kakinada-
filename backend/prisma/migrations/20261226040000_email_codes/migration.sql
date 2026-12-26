-- Codes can go to an email address until SMS is ready
ALTER TABLE `OtpChallenge` ADD COLUMN `email` VARCHAR(191) NULL,
    ADD COLUMN `userId` VARCHAR(191) NULL;
