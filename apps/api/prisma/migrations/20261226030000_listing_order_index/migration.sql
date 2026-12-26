-- Keeps listing pages fast as the directory grows.
CREATE INDEX `Listing_status_featuredUntil_publishedAt_idx` ON `Listing`(`status`, `featuredUntil`, `publishedAt`);
CREATE INDEX `Listing_categoryId_status_featuredUntil_publishedAt_idx` ON `Listing`(`categoryId`, `status`, `featuredUntil`, `publishedAt`);
