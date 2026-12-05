-- 2026-12-05 SaaS platform: each company's own login link and optional
-- custom domain, set from the super admin console.
-- Additive and nullable: existing rows (NPipe included) get NULL, so /login
-- and every existing sign-in behave exactly as before.
-- Hand-written: this host blocks the shadow DB that `prisma migrate dev`
-- needs, so migrations are authored then `migrate deploy`d.
-- Also apply to `sbx_CompanyMaster` (or let the nightly sandbox refresh copy it).
-- Rollback: ALTER TABLE `CompanyMaster` DROP INDEX `CompanyMaster_loginSlug_key`,
--   DROP INDEX `CompanyMaster_customDomain_key`, DROP COLUMN `loginSlug`, DROP COLUMN `customDomain`;

ALTER TABLE `CompanyMaster`
  ADD COLUMN `loginSlug` VARCHAR(60) NULL,
  ADD COLUMN `customDomain` VARCHAR(253) NULL;

CREATE UNIQUE INDEX `CompanyMaster_loginSlug_key` ON `CompanyMaster`(`loginSlug`);
CREATE UNIQUE INDEX `CompanyMaster_customDomain_key` ON `CompanyMaster`(`customDomain`);
