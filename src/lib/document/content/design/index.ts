import type { ModuleDesign } from "../types";
import { design as masters } from "./masters";
import { design as quotations } from "./quotations";
import { design as tenders } from "./tenders";
import { design as clientPo } from "./client-po";
import { design as poAcceptance } from "./po-acceptance";
import { design as orders } from "./orders";
import { design as orderTracking } from "./order-tracking";
import { design as purchase } from "./purchase";
import { design as inventory } from "./inventory";
import { design as quality } from "./quality";
import { design as mtc } from "./mtc";
import { design as ncr } from "./ncr";
import { design as lab } from "./lab";
import { design as dispatchFinance } from "./dispatch-finance";
import { design as reports } from "./reports";
import { design as alerts } from "./alerts";
import { design as adminAudit } from "./admin-audit";
import { design as superAdmin } from "./super-admin";
import { design as auth } from "./auth";
import { design as sandbox } from "./sandbox";
import { design as pdfs } from "./pdfs";
import { design as numbering } from "./numbering";

/**
 * Diagrams and change themes per module, one file per module slug, in the
 * same order as content/index.ts. design.test.ts fails if a file here is not registered.
 */
export const designs: ModuleDesign[] = [
  masters,
  quotations,
  tenders,
  clientPo,
  poAcceptance,
  orders,
  orderTracking,
  purchase,
  inventory,
  quality,
  mtc,
  ncr,
  lab,
  dispatchFinance,
  reports,
  alerts,
  adminAudit,
  superAdmin,
  auth,
  sandbox,
  pdfs,
  numbering,
];

export const designBySlug = new Map(designs.map((d) => [d.slug, d]));
