"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { useReferenceQuery } from "@/hooks/use-api-query";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/shared/page-header";
import { CatalogImport } from "@/components/masters/catalog-import";
import { useActiveCompany } from "@/hooks/use-active-company";
import type { CatalogKind } from "@/lib/masters/catalog-templates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable, Column } from "@/components/shared/data-table";
import { SmartCombobox } from "@/components/shared/smart-combobox";
import { invalidateProductCache } from "@/components/shared/product-material-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Pencil, Trash2, Search, Download } from "lucide-react";
import { toast } from "sonner";

// ─── Top-level tabs ──────────────────────────────────────────────────────────
type MainTab = "pipes" | "sizes" | "lengths" | "units" | "additional-specs";

const VALID_TABS: readonly MainTab[] = [
  "pipes", "sizes", "lengths", "units", "additional-specs",
];

export default function ProductMasterPage() {
  return (
    <Suspense fallback={<div className="p-6 text-muted-foreground">Loading...</div>}>
      <ProductMasterContent />
    </Suspense>
  );
}

const IMPORT_KINDS: Record<MainTab, CatalogKind[]> = {
  pipes: ["products", "dimensional-standards"],
  sizes: ["sizes"],
  lengths: ["lengths"],
  units: ["units"],
  "additional-specs": ["additional-specs"],
};

function ProductMasterContent() {
  // Excel upload only for companies with their own catalog; NPipe's page renders exactly as before.
  const ownCatalog = useActiveCompany().company?.ownCatalog === true;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const initialTab: MainTab = VALID_TABS.includes(tabParam as MainTab) ? (tabParam as MainTab) : "pipes";
  const [activeTab, setActiveTab] = useState<MainTab>(initialTab);

  useEffect(() => {
    if (VALID_TABS.includes(tabParam as MainTab) && tabParam !== activeTab) {
      setActiveTab(tabParam as MainTab);
    }
    // Only react to URL changes, not local state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabParam]);

  const handleTabChange = (v: string) => {
    const next = v as MainTab;
    setActiveTab(next);
    const params = new URLSearchParams(searchParams.toString());
    if (next === "pipes") params.delete("tab");
    else params.set("tab", next);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const tabLabel: Record<MainTab, string> = {
    pipes: "Product Specifications",
    sizes: "Size Master",
    lengths: "Length Master",
    units: "Unit Master (UOM)",
    "additional-specs": "Additional Specifications",
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Product Master"
        description={tabLabel[activeTab]}
      >
        {ownCatalog ? <CatalogImport key={activeTab} kinds={IMPORT_KINDS[activeTab]} /> : null}
      </PageHeader>

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="pipes">Pipes</TabsTrigger>
          <TabsTrigger value="sizes">Sizes</TabsTrigger>
          <TabsTrigger value="lengths">Lengths</TabsTrigger>
          <TabsTrigger value="units">Units (UOM)</TabsTrigger>
          <TabsTrigger value="additional-specs">Additional Specs</TabsTrigger>
        </TabsList>

        <TabsContent value="pipes" className="mt-4">
          <PipesPanel />
        </TabsContent>
        <TabsContent value="sizes" className="mt-4">
          <SizesPanel />
        </TabsContent>
        <TabsContent value="lengths" className="mt-4">
          <LengthsPanel />
        </TabsContent>
        <TabsContent value="units" className="mt-4">
          <UnitsPanel />
        </TabsContent>
        <TabsContent value="additional-specs" className="mt-4">
          <AdditionalSpecsPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ─── PIPES (Product Specifications) ─────────────────────────────────────────

// Maps product category to applicable dimensional standard code/name keywords.
// Used to filter the dimensional standard combobox in the product spec dialog.
const CATEGORY_STD_KEYWORDS: Partial<Record<string, string[]>> = {
  PIPES:    ["B36", "API 5L", "IS 3589", "IS 4923", "IS 1239", "EN 10216", "DIN 2448"],
  FITTINGS: ["B16.9", "B16.11", "B16.28", "SP-75", "SP-79", "SP-43", "MSS SP-75", "MSS SP-79", "MSS SP-43", "BS 1640"],
  FLANGES:  ["B16.5", "B16.47", "SP-44", "EN 1092", "AWWA C207", "DIN 2573", "MSS SP-44"],
  VALVES:   ["API 6D", "API 600", "BS 1414", "BS 5351", "API 607", "API 598"],
  NUT_BOLT: ["B18", "A193", "A194", "F436", "F593"],
  GASKETS:  ["B16.20", "B16.21"],
};

const PRODUCT_CATEGORIES = [
  { value: "PIPES", label: "Pipes" },
  { value: "FITTINGS", label: "Fittings" },
  { value: "FLANGES", label: "Flanges" },
  { value: "VALVES", label: "Valves" },
  { value: "NUT_BOLT", label: "Nut Bolt" },
  { value: "GASKETS", label: "Gaskets" },
  { value: "PLATES", label: "Plates" },
];

interface ProductSpec {
  id: string;
  product: string;
  category: string | null;
  specification: string | null;
  grade: string | null;
  material: string | null;
  additionalSpec: string | null;
  ends: string | null;
  size: string | null;
  length: string | null;
  dimensionalStandardId: string | null;
  dimensionalStandard: { id: string; name: string; code: string } | null;
}

// Mirrors the master Excel structure:
// Category | Product | Specification | Dimension | Size | Ends
// ("material" is the DB column that stores the specification string;
//  "ends" is the end-connection type — BW/SW/NPT, BE/PE…)
interface ProductFormData {
  product: string;
  category: string;
  material: string;
  dimensionalStandardId: string;
  size: string;
  ends: string;
}

const emptyProductForm: ProductFormData = {
  product: "", category: "", material: "",
  dimensionalStandardId: "", size: "", ends: "",
};

// End-connection options per category
const END_OPTIONS: Record<string, string[]> = {
  PIPES: ["BE", "PE", "NPTM", "BSPT"],
  FITTINGS: ["BW", "SW", "NPT"],
  FLANGES: ["RF", "FF", "RTJ"],
  PLATES: [], // no end connection: keeps the select from offering pipe ends
};

function PipesPanel() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductSpec | null>(null);
  const [formData, setFormData] = useState<ProductFormData>(emptyProductForm);
  const [dimStdSearch, setDimStdSearch] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["products", search, categoryFilter, page],
    queryFn: async () => {
      const params = new URLSearchParams({ search, page: page.toString(), limit: "50" });
      if (categoryFilter) params.set("category", categoryFilter);
      const res = await fetch(`/api/masters/products?${params}`);
      if (!res.ok) throw new Error("Failed to fetch products");
      return res.json();
    },
  });

  const { data: dimStdData } = useReferenceQuery<Record<string, any>>(["dimensional-standards"], "/api/masters/dimensional-standards");

  const dimensionalStandards = dimStdData?.dimensionalStandards || [];

  const filteredDimStds = useMemo(() => {
    const keywords = CATEGORY_STD_KEYWORDS[formData.category];
    if (!keywords || !dimensionalStandards.length) return dimensionalStandards;
    const filtered = dimensionalStandards.filter((s: { code: string; name: string }) => {
      const haystack = (s.name + " " + s.code).toUpperCase();
      return keywords.some((kw) => haystack.includes(kw.toUpperCase()));
    });
    // Fall back to all standards if the mapping produces no results (e.g. new standards not yet in mapping)
    return filtered.length > 0 ? filtered : dimensionalStandards;
  }, [formData.category, dimensionalStandards]);

  const createMutation = useMutation({
    mutationFn: async (data: ProductFormData) => {
      const res = await fetch("/api/masters/products", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to create"); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["products"] }); invalidateProductCache(); toast.success("Product specification created"); closeDialog(); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ProductFormData }) => {
      const res = await fetch(`/api/masters/products/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to update"); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["products"] }); invalidateProductCache(); toast.success("Product specification updated"); closeDialog(); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/masters/products/${id}`, { method: "DELETE" });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to delete"); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["products"] }); invalidateProductCache(); toast.success("Product specification deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const openDialog = (product?: ProductSpec) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        product: product.product, category: product.category || "",
        material: product.material || "",
        dimensionalStandardId: product.dimensionalStandardId || "",
        size: product.size || "", ends: product.ends || "",
      });
      setDimStdSearch(product.dimensionalStandard?.name || "");
    } else {
      setEditingProduct(null);
      setFormData(emptyProductForm);
      setDimStdSearch("");
    }
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingProduct(null);
    setFormData(emptyProductForm);
    setDimStdSearch("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingProduct) updateMutation.mutate({ id: editingProduct.id, data: formData });
    else createMutation.mutate(formData);
  };

  const getCategoryLabel = (val: string | null) =>
    PRODUCT_CATEGORIES.find((c) => c.value === val)?.label || val || "-";

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by product or specification..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-10"
          />
        </div>
        <Select value={categoryFilter || "ALL"} onValueChange={(v) => { setCategoryFilter(v === "ALL" ? "" : v); setPage(1); }}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Categories</SelectItem>
            {PRODUCT_CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="ml-auto flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              const products: ProductSpec[] = data?.products || [];
              if (!products.length) { toast.error("No products to export"); return; }
              const headers = ["Category", "Product", "Specification", "Dimension", "Size", "Ends"];
              const rows = products.map((p) => [
                p.category || "", p.product, p.material || "",
                p.dimensionalStandard?.name || "", p.size || "", p.ends || "",
              ]);
              const csv = [headers.join(","), ...rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))].join("\n");
              const blob = new Blob([csv], { type: "text/csv" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "pipe-product-spec-chart.csv";
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            <Download className="h-4 w-4 mr-2" />
            Download CSV
          </Button>
          <Button onClick={() => openDialog()}>
            <Plus className="h-4 w-4 mr-2" />
            Add Product Spec
          </Button>
        </div>
      </div>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Category</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Specification</TableHead>
              <TableHead>Dimension</TableHead>
              <TableHead>Size</TableHead>
              <TableHead>Ends</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Loading products...</TableCell></TableRow>
            ) : data?.products?.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No products found</TableCell></TableRow>
            ) : (
              data?.products?.map((p: ProductSpec) => (
                <TableRow key={p.id}>
                  <TableCell>
                    {p.category ? <Badge variant="secondary" className="text-xs">{getCategoryLabel(p.category)}</Badge> : "-"}
                  </TableCell>
                  <TableCell className="font-medium">{p.product}</TableCell>
                  <TableCell className="max-w-[200px] truncate">{p.material || "-"}</TableCell>
                  <TableCell>{p.dimensionalStandard?.name || "-"}</TableCell>
                  <TableCell>{p.size || "-"}</TableCell>
                  <TableCell>{p.ends || "-"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" aria-label="Edit" onClick={() => openDialog(p)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => { if (confirm("Delete this product specification?")) deleteMutation.mutate(p.id); }}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {data?.pagination && (
          <div className="flex items-center justify-between border-t px-4 py-3">
            <div className="text-sm text-muted-foreground">
              Showing {Math.min((page - 1) * 50 + 1, data.pagination.total)} to {Math.min(page * 50, data.pagination.total)} of {data.pagination.total} products
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>Previous</Button>
              <Button variant="outline" size="sm" onClick={() => setPage((p) => p + 1)} disabled={page >= data.pagination.pages}>Next</Button>
            </div>
          </div>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{editingProduct ? "Edit" : "Add"} Product Specification</DialogTitle>
              <DialogDescription>{editingProduct ? "Update" : "Create"} a product specification entry</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>Category</Label>
                <Select value={formData.category || "NONE"} onValueChange={(v) => setFormData({ ...formData, category: v === "NONE" ? "" : v })}>
                  <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">- None -</SelectItem>
                    {PRODUCT_CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Product *</Label>
                <Input
                  value={formData.product}
                  onChange={(e) => setFormData({ ...formData, product: e.target.value })}
                  placeholder={
                    formData.category === "FITTINGS" ? "e.g., C.S. 90° ELBOW, LR, SMLS"
                    : formData.category === "FLANGES" ? "e.g., C.S. FLANGE, WNRF"
                    : "e.g., C.S. SEAMLESS PIPE"
                  }
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label>Specification</Label>
                <Input
                  value={formData.material}
                  onChange={(e) => setFormData({ ...formData, material: e.target.value })}
                  placeholder={formData.category === "FITTINGS" ? "e.g., ASTM A234 GR. WPB" : "e.g., ASTM A106 GR.B"}
                />
              </div>
              <div className="grid gap-2">
                <Label>Dimension</Label>
                <SmartCombobox<{ id: string; name: string; code: string }>
                  options={filteredDimStds}
                  value={dimStdSearch}
                  onSelect={(std) => { setFormData({ ...formData, dimensionalStandardId: std.id }); setDimStdSearch(std.name); }}
                  onChange={(text) => { setDimStdSearch(text); if (!text) setFormData({ ...formData, dimensionalStandardId: "" }); }}
                  displayFn={(std) => `${std.name} (${std.code})`}
                  filterFn={(std, query) => { const q = query.toLowerCase(); return std.name.toLowerCase().includes(q) || std.code.toLowerCase().includes(q); }}
                  placeholder="Search dimensional standard..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Size</Label>
                  <Input
                    value={formData.size}
                    onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                    placeholder={
                      formData.category === "FITTINGS" ? 'e.g., 1"NB X 3000#'
                      : formData.category === "FLANGES" ? 'e.g., 2"NB X 150#'
                      : 'e.g., 0.5"NB X SCH 40'
                    }
                  />
                </div>
                <div className="grid gap-2">
                  <Label>End</Label>
                  <Select value={formData.ends || "NONE"} onValueChange={(v) => setFormData({ ...formData, ends: v === "NONE" ? "" : v })}>
                    <SelectTrigger><SelectValue placeholder="End connection type" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NONE">- None -</SelectItem>
                      {(END_OPTIONS[formData.category] ?? [...END_OPTIONS.PIPES, ...END_OPTIONS.FITTINGS, ...END_OPTIONS.FLANGES]).map((e) => (
                        <SelectItem key={e} value={e}>{e}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                {createMutation.isPending || updateMutation.isPending ? "Saving..." : editingProduct ? "Update" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── SIZES ───────────────────────────────────────────────────────────────────

type PipeType = "CS_AS" | "SS_DS";

interface SizeEntry {
  id: string;
  sizeLabel: string;
  od: number;
  wt: number;
  weight: number;
  pipeType: PipeType;
}

function SizesPanel() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [sizeTab, setSizeTab] = useState<PipeType>("CS_AS");
  const [search, setSearch] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["sizes", sizeTab, search],
    queryFn: async () => {
      const params = new URLSearchParams({ pipeType: sizeTab, search });
      const res = await fetch(`/api/masters/sizes?${params}`);
      if (!res.ok) throw new Error("Failed to fetch sizes");
      return res.json();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/masters/sizes/${id}`, { method: "DELETE" });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to delete size"); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["sizes"] }); toast.success("Size deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="space-y-4">
      <Tabs value={sizeTab} onValueChange={(v) => setSizeTab(v as PipeType)}>
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="CS_AS">CS &amp; AS Pipes</TabsTrigger>
            <TabsTrigger value="SS_DS">SS &amp; DS Pipes</TabsTrigger>
          </TabsList>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                const sizes: SizeEntry[] = data?.sizes || [];
                if (!sizes.length) { toast.error("No sizes to export"); return; }
                const headers = ["Size Label", "OD (mm)", "WT (mm)", "Weight (kg/m)", "Pipe Type"];
                const rows = sizes.map((s) => [s.sizeLabel, s.od, s.wt, s.weight, sizeTab]);
                const csv = [headers.join(","), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n");
                const blob = new Blob([csv], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `size-master-${sizeTab}.csv`;
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              <Download className="h-4 w-4 mr-2" />Download CSV
            </Button>
            <Button onClick={() => router.push("/masters/sizes/create")}>
              <Plus className="h-4 w-4 mr-2" />Add Size
            </Button>
          </div>
        </div>

        <div className="my-4 relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search by size, OD, WT, weight..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
        </div>

        {(["CS_AS", "SS_DS"] as PipeType[]).map((tab) => (
          <TabsContent key={tab} value={tab}>
            <div className="rounded-lg border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Size</TableHead>
                    <TableHead className="text-right">OD (mm)</TableHead>
                    <TableHead className="text-right">WT (mm)</TableHead>
                    <TableHead className="text-right">Weight (kg/m)</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Loading sizes...</TableCell></TableRow>
                  ) : (data?.sizes || []).length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No sizes found</TableCell></TableRow>
                  ) : (
                    (data?.sizes || []).map((s: SizeEntry) => (
                      <TableRow key={s.id}>
                        <TableCell className="font-medium">{s.sizeLabel}</TableCell>
                        <TableCell className="text-right">{s.od}</TableCell>
                        <TableCell className="text-right">{s.wt}</TableCell>
                        <TableCell className="text-right">{s.weight}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="icon" aria-label="Edit" onClick={() => router.push(`/masters/sizes/${s.id}/edit`)}><Pencil className="h-4 w-4" /></Button>
                            <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => { if (confirm("Delete this size?")) deleteMutation.mutate(s.id); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

// ─── LENGTHS ─────────────────────────────────────────────────────────────────

interface LengthEntry {
  id: string;
  label: string;
}

function LengthsPanel() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["lengths", search],
    queryFn: async () => {
      const params = new URLSearchParams({ search });
      const res = await fetch(`/api/masters/lengths?${params}`);
      if (!res.ok) throw new Error("Failed to fetch lengths");
      return res.json();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/masters/lengths/${id}`, { method: "DELETE" });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed to delete length"); }
      return res.json();
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["lengths"] }); toast.success("Length deleted"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const lengths: LengthEntry[] = data?.lengths || [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search lengths..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
        </div>
        <Button onClick={() => router.push("/masters/lengths/create")}>
          <Plus className="h-4 w-4 mr-2" />Add Length
        </Button>
      </div>
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Label</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={2} className="text-center py-8 text-muted-foreground">Loading lengths...</TableCell></TableRow>
            ) : lengths.length === 0 ? (
              <TableRow><TableCell colSpan={2} className="text-center py-8 text-muted-foreground">No lengths found</TableCell></TableRow>
            ) : (
              lengths.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="font-medium">{l.label}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" aria-label="Edit" onClick={() => router.push(`/masters/lengths/${l.id}/edit`)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => { if (confirm("Delete this length?")) deleteMutation.mutate(l.id); }}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

// ─── FITTINGS ────────────────────────────────────────────────────────────────

interface Unit {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
}

function UnitsPanel() {
  const router = useRouter();
  // Same list the Unit Master screen and the quotation forms' useUnits read.
  const { data: unitData, isLoading: loading } = useReferenceQuery<{ units: Unit[] }>(
    ["units-master"],
    "/api/masters/units"
  );
  const units = unitData?.units ?? [];

  const columns: Column<Unit>[] = [
    { key: "code", header: "Code", sortable: true, cell: (row) => <span className="font-medium">{row.code}</span> },
    { key: "name", header: "Name", sortable: true },
    { key: "isActive", header: "Status", cell: (row) => <Badge variant={row.isActive ? "default" : "secondary"}>{row.isActive ? "Active" : "Inactive"}</Badge> },
    { key: "actions", header: "Actions", cell: (row) => (
      <Button variant="ghost" size="icon" aria-label="Edit" onClick={() => router.push(`/masters/units/${row.id}/edit`)}><Pencil className="h-4 w-4" /></Button>
    )},
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => router.push("/masters/units/create")}>
          <Plus className="h-4 w-4 mr-2" />Add Unit
        </Button>
      </div>
      {loading ? (
        <div className="rounded-lg border p-8 text-center text-muted-foreground">Loading units...</div>
      ) : (
        <DataTable<Unit> columns={columns} data={units} searchKey="code" searchPlaceholder="Search by code..." pageSize={15} />
      )}
      <div className="rounded-lg border bg-muted/50 p-4">
        <h3 className="font-semibold mb-2">Pre-seeded Units</h3>
        <div className="flex flex-wrap gap-2">
          {[
            { code: "Kg", name: "Kilogram" }, { code: "Pcs", name: "Pieces" }, { code: "Nos", name: "Numbers" },
            { code: "Mtr", name: "Meter" }, { code: "Ft", name: "Feet" }, { code: "MM", name: "Millimeter" },
            { code: "In", name: "Inch" }, { code: "MT", name: "Metric Ton" }, { code: "Set", name: "Set" },
            { code: "Lot", name: "Lot" }, { code: "Bundle", name: "Bundle" },
          ].map((u) => (
            <Badge key={u.code} variant="outline">{u.code} - {u.name}</Badge>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── ADDITIONAL SPECS ─────────────────────────────────────────────────────────

interface AdditionalSpec {
  id: string;
  product: string;
  specName: string;
}

function AdditionalSpecsPanel() {
  const queryClient = useQueryClient();
  const [productFilter, setProductFilter] = useState("");
  const [newSpecName, setNewSpecName] = useState("");
  const [adding, setAdding] = useState(false);
  // The add row has no product picker — a new spec lands on whatever the
  // filter is showing, or on "ALL" (quotation dropdowns list every spec
  // regardless of product, so "ALL" is the sensible catch-all).
  const targetProduct = productFilter || "ALL";

  const { data, isLoading } = useQuery({
    queryKey: ["additional-specs", productFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (productFilter) params.set("product", productFilter);
      const res = await fetch(`/api/masters/additional-specs?${params}`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const { data: productsData } = useReferenceQuery<Record<string, any>>(["products-list-for-specs"], "/api/masters/products?limit=500");

  const uniqueProducts = Array.from(
    new Set((productsData?.products || []).map((p: any) => p.product))
  ).sort() as string[];

  const specs: AdditionalSpec[] = data?.specs || [];

  // Group by product
  const grouped = specs.reduce((acc: Record<string, AdditionalSpec[]>, s) => {
    if (!acc[s.product]) acc[s.product] = [];
    acc[s.product].push(s);
    return acc;
  }, {});

  const handleAdd = async () => {
    if (!newSpecName.trim()) {
      toast.error("Spec name is required");
      return;
    }
    setAdding(true);
    try {
      const res = await fetch("/api/masters/additional-specs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product: targetProduct, specName: newSpecName.trim() }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed");
      }
      toast.success("Additional spec added");
      setNewSpecName("");
      queryClient.invalidateQueries({ queryKey: ["additional-specs"] });
      // Quotation/PO spec dropdowns read a module-level cache — drop it or the
      // new spec stays invisible until a full page reload.
      invalidateProductCache();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 flex-wrap">
        <Select value={productFilter || "ALL"} onValueChange={(v) => setProductFilter(v === "ALL" ? "" : v)}>
          <SelectTrigger className="w-[250px]">
            <SelectValue placeholder="Filter by product" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Products</SelectItem>
            {uniqueProducts.map((p) => (
              <SelectItem key={p} value={p}>{p}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {specs.length === 0 && !productFilter && (
          <Button
            variant="outline"
            onClick={async () => {
              if (!confirm("Seed standard additional specs from Excel data?")) return;
              try {
                const res = await fetch("/api/masters/additional-specs/seed", { method: "POST" });
                if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Failed"); }
                const d = await res.json();
                toast.success(d.message);
                queryClient.invalidateQueries({ queryKey: ["additional-specs"] });
              } catch (err: any) {
                toast.error(err.message);
              }
            }}
          >
            Seed from Excel
          </Button>
        )}
      </div>

      {/* Add new spec */}
      <div className="flex gap-3 items-end border rounded-lg p-3 bg-muted/30">
        <div className="grid gap-1 flex-1">
          <Label className="text-xs">
            Additional Spec Name{" "}
            <span className="text-muted-foreground font-normal">- adds under {targetProduct}</span>
          </Label>
          <Input
            value={newSpecName}
            onChange={(e) => setNewSpecName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAdd(); } }}
            placeholder="e.g., NACE MR0175"
          />
        </div>
        <Button onClick={handleAdd} disabled={adding}>
          <Plus className="h-4 w-4 mr-1" />{adding ? "Adding..." : "Add"}
        </Button>
      </div>

      {/* Grouped display */}
      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground">Loading...</div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">No additional specs found. Seed from Excel or add manually.</div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b)).map(([product, specsList]) => (
            <div key={product} className="rounded-lg border p-4">
              <h3 className="font-semibold text-sm mb-2">{product} <span className="text-muted-foreground font-normal">({specsList.length} specs)</span></h3>
              <div className="flex flex-wrap gap-2">
                {specsList.map((s) => (
                  <Badge key={s.id} variant="secondary" className="text-xs">
                    {s.specName}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
