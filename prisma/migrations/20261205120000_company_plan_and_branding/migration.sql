-- 2026-12-05 SaaS platform: per-company plan (status, trial, user cap,
-- enabled modules) set by the super admin, and the company's own brand colour.
-- Additive. Existing rows become ACTIVE with every limit NULL (= no limit),
-- so NPipe and the other existing companies behave exactly as before.
-- Hand-written: this host blocks the shadow DB that `prisma migrate dev`
-- needs, so migrations are authored then `migrate deploy`d.
-- Rollback: ALTER TABLE `CompanyMaster` DROP COLUMN `status`, DROP COLUMN `trialEndsAt`,
--   DROP COLUMN `maxUsers`, DROP COLUMN `enabledModules`, DROP COLUMN `brandColor`;

ALTER TABLE `CompanyMaster`
  ADD COLUMN `status` ENUM('TRIAL', 'ACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN `trialEndsAt` DATETIME(3) NULL,
  ADD COLUMN `maxUsers` INTEGER NULL,
  ADD COLUMN `enabledModules` LONGTEXT NULL,
  ADD COLUMN `brandColor` VARCHAR(7) NULL;
