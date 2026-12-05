-- 2026-12-05 SaaS platform: document numbers unique per company.
--
-- Each company numbers its own documents from 1, so SO/2026-27/00001 may exist
-- once per company. The global unique index on every document-number column
-- becomes a (companyId, number) unique index. Existing numbers are already
-- globally unique, so the new indexes cannot fail on existing rows, and no
-- data changes: NPipe's documents and counters are untouched.
--
-- DocumentSequence.useStoredFormat (default false) marks counters created for
-- companies onboarded from the console. Every existing counter is false and
-- keeps numbering exactly as before.
--
-- DROP INDEX IF EXISTS: some of these tables were created outside the
-- migration history; Prisma's index name is deterministic, IF EXISTS keeps the
-- migration safe if one was never created.
-- Hand-written: this host blocks the shadow DB that `prisma migrate dev` needs.
-- Also apply to the sbx_* copies (or let the nightly sandbox refresh copy them).
-- Rollback: for each table DROP INDEX `<T>_companyId_<col>_key` and
--   CREATE UNIQUE INDEX `<T>_<col>_key` ON `<T>`(`<col>`) (fails if two companies
--   have since used the same number); Quotation back to (quotationNo, version);
--   ALTER TABLE `DocumentSequence` DROP COLUMN `useStoredFormat`.

ALTER TABLE `DocumentSequence` ADD COLUMN `useStoredFormat` BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE `Quotation` DROP INDEX IF EXISTS `Quotation_quotationNo_version_key`;
CREATE UNIQUE INDEX `Quotation_companyId_quotationNo_version_key` ON `Quotation`(`companyId`, `quotationNo`, `version`);

ALTER TABLE `SalesOrder` DROP INDEX IF EXISTS `SalesOrder_soNo_key`;
CREATE UNIQUE INDEX `SalesOrder_companyId_soNo_key` ON `SalesOrder`(`companyId`, `soNo`);
ALTER TABLE `ClientPurchaseOrder` DROP INDEX IF EXISTS `ClientPurchaseOrder_cpoNo_key`;
CREATE UNIQUE INDEX `ClientPurchaseOrder_companyId_cpoNo_key` ON `ClientPurchaseOrder`(`companyId`, `cpoNo`);
ALTER TABLE `PurchaseRequisition` DROP INDEX IF EXISTS `PurchaseRequisition_prNo_key`;
CREATE UNIQUE INDEX `PurchaseRequisition_companyId_prNo_key` ON `PurchaseRequisition`(`companyId`, `prNo`);
ALTER TABLE `PurchaseOrder` DROP INDEX IF EXISTS `PurchaseOrder_poNo_key`;
CREATE UNIQUE INDEX `PurchaseOrder_companyId_poNo_key` ON `PurchaseOrder`(`companyId`, `poNo`);
ALTER TABLE `RFQ` DROP INDEX IF EXISTS `RFQ_rfqNo_key`;
CREATE UNIQUE INDEX `RFQ_companyId_rfqNo_key` ON `RFQ`(`companyId`, `rfqNo`);
ALTER TABLE `ComparativeStatement` DROP INDEX IF EXISTS `ComparativeStatement_csNo_key`;
CREATE UNIQUE INDEX `ComparativeStatement_companyId_csNo_key` ON `ComparativeStatement`(`companyId`, `csNo`);
ALTER TABLE `GoodsReceiptNote` DROP INDEX IF EXISTS `GoodsReceiptNote_grnNo_key`;
CREATE UNIQUE INDEX `GoodsReceiptNote_companyId_grnNo_key` ON `GoodsReceiptNote`(`companyId`, `grnNo`);
ALTER TABLE `Inspection` DROP INDEX IF EXISTS `Inspection_inspectionNo_key`;
CREATE UNIQUE INDEX `Inspection_companyId_inspectionNo_key` ON `Inspection`(`companyId`, `inspectionNo`);
ALTER TABLE `InspectionOffer` DROP INDEX IF EXISTS `InspectionOffer_offerNo_key`;
CREATE UNIQUE INDEX `InspectionOffer_companyId_offerNo_key` ON `InspectionOffer`(`companyId`, `offerNo`);
ALTER TABLE `MTCCertificate` DROP INDEX IF EXISTS `MTCCertificate_certificateNo_key`;
CREATE UNIQUE INDEX `MTCCertificate_companyId_certificateNo_key` ON `MTCCertificate`(`companyId`, `certificateNo`);
ALTER TABLE `NCR` DROP INDEX IF EXISTS `NCR_ncrNo_key`;
CREATE UNIQUE INDEX `NCR_companyId_ncrNo_key` ON `NCR`(`companyId`, `ncrNo`);
ALTER TABLE `LabLetter` DROP INDEX IF EXISTS `LabLetter_letterNo_key`;
CREATE UNIQUE INDEX `LabLetter_companyId_letterNo_key` ON `LabLetter`(`companyId`, `letterNo`);
ALTER TABLE `StockIssue` DROP INDEX IF EXISTS `StockIssue_issueNo_key`;
CREATE UNIQUE INDEX `StockIssue_companyId_issueNo_key` ON `StockIssue`(`companyId`, `issueNo`);
ALTER TABLE `QCRelease` DROP INDEX IF EXISTS `QCRelease_releaseNo_key`;
CREATE UNIQUE INDEX `QCRelease_companyId_releaseNo_key` ON `QCRelease`(`companyId`, `releaseNo`);
ALTER TABLE `LabReport` DROP INDEX IF EXISTS `LabReport_reportNo_key`;
CREATE UNIQUE INDEX `LabReport_companyId_reportNo_key` ON `LabReport`(`companyId`, `reportNo`);
ALTER TABLE `PackingList` DROP INDEX IF EXISTS `PackingList_plNo_key`;
CREATE UNIQUE INDEX `PackingList_companyId_plNo_key` ON `PackingList`(`companyId`, `plNo`);
ALTER TABLE `DispatchNote` DROP INDEX IF EXISTS `DispatchNote_dnNo_key`;
CREATE UNIQUE INDEX `DispatchNote_companyId_dnNo_key` ON `DispatchNote`(`companyId`, `dnNo`);
ALTER TABLE `Invoice` DROP INDEX IF EXISTS `Invoice_invoiceNo_key`;
CREATE UNIQUE INDEX `Invoice_companyId_invoiceNo_key` ON `Invoice`(`companyId`, `invoiceNo`);
ALTER TABLE `PaymentReceipt` DROP INDEX IF EXISTS `PaymentReceipt_receiptNo_key`;
CREATE UNIQUE INDEX `PaymentReceipt_companyId_receiptNo_key` ON `PaymentReceipt`(`companyId`, `receiptNo`);
ALTER TABLE `POAcceptance` DROP INDEX IF EXISTS `POAcceptance_acceptanceNo_key`;
CREATE UNIQUE INDEX `POAcceptance_companyId_acceptanceNo_key` ON `POAcceptance`(`companyId`, `acceptanceNo`);
ALTER TABLE `WarehouseIntimation` DROP INDEX IF EXISTS `WarehouseIntimation_mprNo_key`;
CREATE UNIQUE INDEX `WarehouseIntimation_companyId_mprNo_key` ON `WarehouseIntimation`(`companyId`, `mprNo`);
ALTER TABLE `Tender` DROP INDEX IF EXISTS `Tender_tenderNo_key`;
CREATE UNIQUE INDEX `Tender_companyId_tenderNo_key` ON `Tender`(`companyId`, `tenderNo`);
ALTER TABLE `SupplierQuotation` DROP INDEX IF EXISTS `SupplierQuotation_sqNo_key`;
CREATE UNIQUE INDEX `SupplierQuotation_companyId_sqNo_key` ON `SupplierQuotation`(`companyId`, `sqNo`);
ALTER TABLE `InspectionPrep` DROP INDEX IF EXISTS `InspectionPrep_prepNo_key`;
CREATE UNIQUE INDEX `InspectionPrep_companyId_prepNo_key` ON `InspectionPrep`(`companyId`, `prepNo`);
