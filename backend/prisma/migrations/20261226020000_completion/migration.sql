-- Adds what the requirement check found missing. Nothing is dropped.

-- Lead forwarding: earlier builds wrote FORWARDED without sending anything anywhere. Those rows are put right here.
ALTER TABLE `Lead` ADD COLUMN `forwardAttempts` INTEGER NOT NULL DEFAULT 0, ADD COLUMN `forwardError` TEXT NULL;
UPDATE `Lead` SET `forwardState` = 'NOT_CONFIGURED', `forwardedAt` = NULL WHERE `forwardState` = 'FORWARDED';
CREATE INDEX `Lead_forwardState_createdAt_idx` ON `Lead`(`forwardState`, `createdAt`);
ALTER TABLE `OtpChallenge` ADD COLUMN `providerRef` VARCHAR(80) NULL, ADD COLUMN `deliveryStatus` VARCHAR(40) NULL, ADD COLUMN `deliveredAt` DATETIME(3) NULL;
CREATE INDEX `OtpChallenge_providerRef_idx` ON `OtpChallenge`(`providerRef`);
ALTER TABLE `Review` ADD COLUMN `reply` TEXT NULL, ADD COLUMN `repliedAt` DATETIME(3) NULL;
ALTER TABLE `Payment` ADD COLUMN `checkedAt` DATETIME(3) NULL;

CREATE TABLE `OtpEvent` (
    `id` VARCHAR(191) NOT NULL,
    `challengeId` VARCHAR(191) NULL,
    `mobile` VARCHAR(20) NOT NULL,
    `event` VARCHAR(30) NOT NULL,
    `detail` TEXT NULL,
    `ip` VARCHAR(64) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `OtpEvent_createdAt_idx`(`createdAt`),
    INDEX `OtpEvent_mobile_createdAt_idx`(`mobile`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ListingDaily` (
    `listingId` VARCHAR(191) NOT NULL,
    `day` DATE NOT NULL,
    `views` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`listingId`, `day`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Message` (
    `id` VARCHAR(191) NOT NULL,
    `senderId` VARCHAR(191) NOT NULL,
    `recipientId` VARCHAR(191) NOT NULL,
    `listingId` VARCHAR(191) NULL,
    `body` TEXT NOT NULL,
    `readAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Message_recipientId_readAt_idx`(`recipientId`, `readAt`),
    INDEX `Message_senderId_recipientId_createdAt_idx`(`senderId`, `recipientId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `SavedSearch` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `params` JSON NOT NULL,
    `alert` BOOLEAN NOT NULL DEFAULT true,
    `checkedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `SavedSearch_alert_checkedAt_idx`(`alert`, `checkedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `PlanCredit` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `planId` VARCHAR(191) NOT NULL,
    `remaining` INTEGER NOT NULL,
    `durationDays` INTEGER NOT NULL,
    `source` VARCHAR(40) NOT NULL,
    `note` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PlanCredit_userId_idx`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `LegacyRecord` (
    `entity` VARCHAR(30) NOT NULL,
    `legacyId` VARCHAR(60) NOT NULL,
    `data` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`entity`, `legacyId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `ListingDaily` ADD CONSTRAINT `ListingDaily_listingId_fkey` FOREIGN KEY (`listingId`) REFERENCES `Listing`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `Message` ADD CONSTRAINT `Message_senderId_fkey` FOREIGN KEY (`senderId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `Message` ADD CONSTRAINT `Message_recipientId_fkey` FOREIGN KEY (`recipientId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `Message` ADD CONSTRAINT `Message_listingId_fkey` FOREIGN KEY (`listingId`) REFERENCES `Listing`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `SavedSearch` ADD CONSTRAINT `SavedSearch_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `PlanCredit` ADD CONSTRAINT `PlanCredit_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `PlanCredit` ADD CONSTRAINT `PlanCredit_planId_fkey` FOREIGN KEY (`planId`) REFERENCES `SubscriptionPlan`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
