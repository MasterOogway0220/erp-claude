import { glossary } from "./glossary";
import type { GlossaryEntry, ModuleDoc, ModuleGroup } from "./types";
import { doc as masters } from "./modules/masters";
import { doc as quotations } from "./modules/quotations";
import { doc as tenders } from "./modules/tenders";
import { doc as clientPo } from "./modules/client-po";
import { doc as poAcceptance } from "./modules/po-acceptance";
import { doc as orders } from "./modules/orders";
import { doc as orderTracking } from "./modules/order-tracking";
import { doc as purchase } from "./modules/purchase";
import { doc as inventory } from "./modules/inventory";
import { doc as quality } from "./modules/quality";
import { doc as mtc } from "./modules/mtc";
import { doc as ncr } from "./modules/ncr";
import { doc as lab } from "./modules/lab";
import { doc as dispatchFinance } from "./modules/dispatch-finance";
import { doc as reports } from "./modules/reports";
import { doc as alerts } from "./modules/alerts";
import { doc as adminAudit } from "./modules/admin-audit";
import { doc as superAdmin } from "./modules/super-admin";
import { doc as sandbox } from "./modules/sandbox";
import { doc as auth } from "./modules/auth";
import { doc as pdfs } from "./modules/pdfs";
import { doc as numbering } from "./modules/numbering";

/** Every module page, in reading order (follows the business flow). */
export const modules: ModuleDoc[] = [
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

export const moduleBySlug = new Map(modules.map((m) => [m.slug, m]));

export const GROUP_ORDER: ModuleGroup[] = ["Foundation", "Selling", "Buying and stock", "Quality", "Money and reporting", "Platform"];

export function modulesByGroup(): { group: ModuleGroup; items: ModuleDoc[] }[] {
  return GROUP_ORDER.map((group) => ({ group, items: modules.filter((m) => m.group === group) })).filter((g) => g.items.length);
}

export { glossary };
export const glossaryById = new Map<string, GlossaryEntry>(glossary.map((g) => [g.id, g]));
