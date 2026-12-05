-- 2026-12-05 SaaS platform: per-company catalog masters.
--
-- Companies onboarded from the super admin console keep their own catalog
-- (products, sizes, lengths, dimensional standards, additional specs, units,
-- tax rates), starting empty and filled by hand or by Excel upload.
-- Companies that already exist (NPipe and its test company) keep sharing the
-- original catalog exactly as before: CompanyMaster.ownCatalog defaults to
-- false, and NO existing catalog row is changed.
--
-- 1. CompanyMaster.ownCatalog flag.
-- 2. UomMaster and TaxMaster gain a nullable companyId (existing rows NULL =
--    shared catalog).
-- 3. Uniqueness that was global becomes per company, so a new company can
--    have its own "6 MTR" or "NOS". Existing values are already globally
--    unique, so the new indexes cannot fail on existing rows. The API still
--    refuses duplicates within the shared catalog, so shared-catalog
--    companies see the same behaviour as before.
--
-- DROP INDEX IF EXISTS: some tables predate the migration history; Prisma's
-- index names are deterministic.
-- Hand-written: this host blocks the shadow DB that `prisma migrate dev` needs.
-- Also apply to the sbx_* copies (or let the nightly sandbox refresh copy them).
-- Rollback: drop the new indexes and columns, recreate the old unique indexes
--   (fails if two companies have since used the same value).

ALTER TABLE `CompanyMaster` ADD COLUMN `ownCatalog` BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE `UomMaster` ADD COLUMN `companyId` VARCHAR(191) NULL;
ALTER TABLE `UomMaster` DROP INDEX IF EXISTS `UomMaster_code_key`;
CREATE UNIQUE INDEX `UomMaster_companyId_code_key` ON `UomMaster`(`companyId`, `code`);
CREATE INDEX `UomMaster_companyId_idx` ON `UomMaster`(`companyId`);

ALTER TABLE `TaxMaster` ADD COLUMN `companyId` VARCHAR(191) NULL;
CREATE INDEX `TaxMaster_companyId_idx` ON `TaxMaster`(`companyId`);

ALTER TABLE `LengthMaster` DROP INDEX IF EXISTS `LengthMaster_label_key`;
CREATE UNIQUE INDEX `LengthMaster_companyId_label_key` ON `LengthMaster`(`companyId`, `label`);

ALTER TABLE `DimensionalStandardMaster` DROP INDEX IF EXISTS `DimensionalStandardMaster_code_key`;
CREATE UNIQUE INDEX `DimensionalStandardMaster_companyId_code_key` ON `DimensionalStandardMaster`(`companyId`, `code`);

ALTER TABLE `AdditionalSpecOption` DROP INDEX IF EXISTS `AdditionalSpecOption_product_specName_key`;
CREATE UNIQUE INDEX `AdditionalSpecOption_companyId_product_specName_key` ON `AdditionalSpecOption`(`companyId`, `product`, `specName`);
