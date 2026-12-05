"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { useCompaniesQuery } from "@/hooks/use-masters";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader } from "@/components/shared/page-header";
import { PageLoading } from "@/components/shared/page-loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Save,
  Building2,
  MapPin,
  FileText,
  Calendar,
  Upload,
  X,
  Image,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

const COMPANY_TYPES = [
  "Proprietorship",
  "Partnership",
  "LLP",
  "Limited",
  "Private Limited",
  "HUF",
];

const MONTHS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

interface CompanyFormData {
  companyName: string;
  companyType: string;
  email: string;
  telephoneNo: string;
  website: string;
  companyLogoUrl: string;
  brandColor: string;
  fyStartMonth: number;
  fyStartDate: string;
  fyEndDate: string;
  panNo: string;
  tanNo: string;
  gstNo: string;
  cinNo: string;
  regAddressLine1: string;
  regAddressLine2: string;
  regCity: string;
  regPincode: string;
  regState: string;
  regCountry: string;
  whAddressLine1: string;
  whAddressLine2: string;
  whCity: string;
  whPincode: string;
  whState: string;
  whCountry: string;
}

function toDateInput(val: string | null | undefined): string {
  if (!val) return "";
  return val.slice(0, 10);
}

export default function CompanyEditPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState<CompanyFormData | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fetchingPincode, setFetchingPincode] = useState<"reg" | "wh" | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Read from the shared ["companies"] entry rather than fetching the list
  // again to pick one row out of it.
  const {
    data: companiesData,
    isLoading: companiesLoading,
    isError,
  } = useCompaniesQuery<any>();

  useEffect(() => {
    if (companiesLoading) return;

    if (isError) {
      toast.error("Failed to load company");
      router.push("/masters/company");
      setLoading(false);
      return;
    }

    const companies: any[] = companiesData?.companies || [];
    const company = companies.find((c: any) => c.id === id);
    if (!company) {
      toast.error("Company not found");
      router.push("/masters/company");
      return;
    }
    setFormData({
      companyName: company.companyName || "",
      companyType: company.companyType || "",
      email: company.email || "",
      telephoneNo: company.telephoneNo || "",
      website: company.website || "",
      companyLogoUrl: company.companyLogoUrl || "",
      brandColor: company.brandColor || "",
      fyStartMonth: company.fyStartMonth ?? 4,
      fyStartDate: toDateInput(company.fyStartDate),
      fyEndDate: toDateInput(company.fyEndDate),
      panNo: company.panNo || "",
      tanNo: company.tanNo || "",
      gstNo: company.gstNo || "",
      cinNo: company.cinNo || "",
      regAddressLine1: company.regAddressLine1 || "",
      regAddressLine2: company.regAddressLine2 || "",
      regCity: company.regCity || "",
      regPincode: company.regPincode || "",
      regState: company.regState || "",
      regCountry: company.regCountry || "India",
      whAddressLine1: company.whAddressLine1 || "",
      whAddressLine2: company.whAddressLine2 || "",
      whCity: company.whCity || "",
      whPincode: company.whPincode || "",
      whState: company.whState || "",
      whCountry: company.whCountry || "India",
    });
    setLoading(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companiesData, companiesLoading, isError, id, router]);

  const queryClient = useQueryClient();

  const updateField = (field: keyof CompanyFormData, value: any) => {
    setFormData((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const handleGstinChange = useCallback(async (value: string) => {
    setFormData((prev) => prev ? { ...prev, gstNo: value.toUpperCase() } : prev);
    const gstin = value.toUpperCase();
    if (gstin.length !== 15) return;
    try {
      const res = await fetch(`/api/gst/search?gstin=${gstin}`);
      if (!res.ok) { toast.error("Invalid GSTIN"); return; }
      const data = await res.json();
      setFormData((prev) => prev ? ({
        ...prev,
        panNo: data.pan || prev.panNo,
        companyType: data.companyType && !prev.companyType ? data.companyType : prev.companyType,
        companyName: data.companyName && !prev.companyName ? data.companyName : prev.companyName,
        regAddressLine1: data.regAddressLine1 && !prev.regAddressLine1 ? data.regAddressLine1 : prev.regAddressLine1,
        regCity: data.regCity && !prev.regCity ? data.regCity : prev.regCity,
        regState: data.regState || data.state || prev.regState,
        regPincode: data.regPincode && !prev.regPincode ? data.regPincode : prev.regPincode,
        regCountry: data.country || prev.regCountry,
      }) : prev);
      toast.success(data.fromApi ? "Company details fetched from GSTIN" : "PAN and state auto-filled from GSTIN");
    } catch {
      toast.error("Failed to fetch GSTIN details");
    }
  }, []);

  const handlePincodeChange = useCallback(async (prefix: "reg" | "wh", value: string) => {
    setFormData((prev) => prev ? { ...prev, [`${prefix}Pincode`]: value } : prev);
    if (value.length !== 6 || !/^\d{6}$/.test(value)) return;
    setFetchingPincode(prefix);
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${value}`);
      const data = await res.json();
      if (data?.[0]?.Status === "Success" && data[0].PostOffice?.length > 0) {
        const po = data[0].PostOffice[0];
        setFormData((prev) => prev ? {
          ...prev,
          [`${prefix}City`]: po.District || prev[`${prefix}City` as keyof CompanyFormData],
          [`${prefix}State`]: po.State || prev[`${prefix}State` as keyof CompanyFormData],
          [`${prefix}Country`]: po.Country || "India",
        } : prev);
      } else {
        toast.error("Pincode not found");
      }
    } catch {
      toast.error("Failed to fetch address");
    } finally {
      setFetchingPincode(null);
    }
  }, []);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Logo must be less than 2 MB");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      updateField("companyLogoUrl", data.filePath);
      toast.success("Logo uploaded");
    } catch {
      toast.error("Failed to upload logo");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSave = async () => {
    if (!formData) return;
    if (!formData.companyName.trim()) {
      toast.error("Company name is required");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/masters/company/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to save");
      }
      // Logo and brand colour are read by the sidebar and layout through the
      // active-company query; refresh it so the change shows without a reload.
      queryClient.invalidateQueries({ queryKey: ["active-company"] });
      toast.success("Company updated successfully");
      router.push("/masters/company");
    } catch (error: any) {
      toast.error(error.message || "Failed to update company");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoading />;
  if (!formData) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit Company"
        description="Update company information"
      >
        <Button variant="outline" onClick={() => router.push("/masters/company")}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Button onClick={handleSave} disabled={saving}>
          <Save className="w-4 h-4 mr-2" />
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </PageHeader>

      {/* Row 1: Company Info (full width) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="w-4 h-4" />
            Company Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="space-y-1.5">
              <Label>Company Name *</Label>
              <Input
                value={formData.companyName}
                onChange={(e) => updateField("companyName", e.target.value)}
                placeholder="Enter company name"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Company Type</Label>
              <Select
                value={formData.companyType || "NONE"}
                onValueChange={(v) => updateField("companyType", v === "NONE" ? "" : v)}
              >
                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Select type</SelectItem>
                  {COMPANY_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" value={formData.email} onChange={(e) => updateField("email", e.target.value)} placeholder="company@email.com" />
            </div>
            <div className="space-y-1.5">
              <Label>Telephone</Label>
              <Input value={formData.telephoneNo} onChange={(e) => updateField("telephoneNo", e.target.value)} placeholder="+91 ..." />
            </div>
            <div className="space-y-1.5">
              <Label>Website</Label>
              <Input value={formData.website} onChange={(e) => updateField("website", e.target.value)} placeholder="https://..." />
            </div>
          </div>
          {/* Logo */}
          <div className="space-y-1.5">
            <Label>Company Logo</Label>
            {formData.companyLogoUrl ? (
              <div className="flex items-center gap-4">
                <div className="border rounded-md p-2 bg-muted/30">
                  <img src={formData.companyLogoUrl} alt="Logo" className="h-12 max-w-[160px] object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                    <Upload className="w-4 h-4 mr-1" /> Change
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => updateField("companyLogoUrl", "")}>
                    <X className="w-4 h-4 mr-1" /> Remove
                  </Button>
                </div>
              </div>
            ) : (
              <div className="border-2 border-dashed rounded-md p-4 text-center cursor-pointer hover:border-primary/50 transition-colors max-w-xs" onClick={() => fileInputRef.current?.click()}>
                <Image className="w-5 h-5 mx-auto mb-1 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">{uploading ? "Uploading..." : "Click to upload logo (max 2 MB)"}</p>
              </div>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
          </div>
          {/* Brand colour: the accent used across this company's workspace */}
          <div className="space-y-1.5">
            <Label htmlFor="brandColor">Brand Colour</Label>
            <div className="flex items-center gap-3">
              <input
                id="brandColor"
                type="color"
                value={formData.brandColor || "#4e6cad"}
                onChange={(e) => updateField("brandColor", e.target.value)}
                className="h-9 w-14 cursor-pointer rounded-md border bg-transparent p-1"
                aria-label="Pick brand colour"
              />
              <span className="font-mono text-sm text-muted-foreground">{formData.brandColor || "Default"}</span>
              {formData.brandColor && (
                <Button type="button" variant="outline" size="sm" onClick={() => updateField("brandColor", "")}>
                  <X className="w-4 h-4 mr-1" /> Use default
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Used for buttons, links and highlights for everyone in your company. Applies after saving.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Statutory Details — single row */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="w-4 h-4" />
            Statutory Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label>PAN No.</Label>
              <Input value={formData.panNo} onChange={(e) => updateField("panNo", e.target.value.toUpperCase())} placeholder="ABCDE1234F" className="font-mono" />
            </div>
            <div className="space-y-1.5">
              <Label>TAN No.</Label>
              <Input value={formData.tanNo} onChange={(e) => updateField("tanNo", e.target.value.toUpperCase())} className="font-mono" />
            </div>
            <div className="space-y-1.5">
              <Label>GST No.</Label>
              <Input value={formData.gstNo} onChange={(e) => handleGstinChange(e.target.value)} placeholder="15-char GST" className="font-mono" maxLength={15} />
            </div>
            <div className="space-y-1.5">
              <Label>CIN No.</Label>
              <Input value={formData.cinNo} onChange={(e) => updateField("cinNo", e.target.value.toUpperCase())} className="font-mono" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Financial Year — single row */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Calendar className="w-4 h-4" />
            Financial Year
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>FY Start Month</Label>
              <Select value={formData.fyStartMonth.toString()} onValueChange={(v) => updateField("fyStartMonth", parseInt(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MONTHS.map((m) => <SelectItem key={m.value} value={m.value.toString()}>{m.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>FY Start Date</Label>
              <Input type="date" value={formData.fyStartDate} onChange={(e) => updateField("fyStartDate", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>FY End Date</Label>
              <Input type="date" value={formData.fyEndDate} onChange={(e) => updateField("fyEndDate", e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Registered Address — single row */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MapPin className="w-4 h-4" />
            Registered Address
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="space-y-1.5">
              <Label>Address Line 1</Label>
              <Input value={formData.regAddressLine1} onChange={(e) => updateField("regAddressLine1", e.target.value)} placeholder="Street address" />
            </div>
            <div className="space-y-1.5">
              <Label>Address Line 2</Label>
              <Input value={formData.regAddressLine2} onChange={(e) => updateField("regAddressLine2", e.target.value)} placeholder="Area, landmark" />
            </div>
            <div className="space-y-1.5"><Label>City</Label><Input value={formData.regCity} onChange={(e) => updateField("regCity", e.target.value)} placeholder="Mumbai" /></div>
            <div className="space-y-1.5">
              <Label>Pincode</Label>
              <div className="relative">
                <Input value={formData.regPincode} onChange={(e) => handlePincodeChange("reg", e.target.value)} placeholder="400001" maxLength={6} />
                {fetchingPincode === "reg" && <Loader2 className="w-4 h-4 animate-spin absolute right-2.5 top-2.5 text-muted-foreground" />}
              </div>
            </div>
            <div className="space-y-1.5"><Label>State</Label><Input value={formData.regState} onChange={(e) => updateField("regState", e.target.value)} placeholder="Maharashtra" /></div>
            <div className="space-y-1.5"><Label>Country</Label><Input value={formData.regCountry} onChange={(e) => updateField("regCountry", e.target.value)} /></div>
          </div>
        </CardContent>
      </Card>

      {/* Warehouse Address — single row */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MapPin className="w-4 h-4" />
            Warehouse Address
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="space-y-1.5">
              <Label>Address Line 1</Label>
              <Input value={formData.whAddressLine1} onChange={(e) => updateField("whAddressLine1", e.target.value)} placeholder="Street address" />
            </div>
            <div className="space-y-1.5">
              <Label>Address Line 2</Label>
              <Input value={formData.whAddressLine2} onChange={(e) => updateField("whAddressLine2", e.target.value)} placeholder="Area, landmark" />
            </div>
            <div className="space-y-1.5"><Label>City</Label><Input value={formData.whCity} onChange={(e) => updateField("whCity", e.target.value)} placeholder="Mumbai" /></div>
            <div className="space-y-1.5">
              <Label>Pincode</Label>
              <div className="relative">
                <Input value={formData.whPincode} onChange={(e) => handlePincodeChange("wh", e.target.value)} placeholder="400001" maxLength={6} />
                {fetchingPincode === "wh" && <Loader2 className="w-4 h-4 animate-spin absolute right-2.5 top-2.5 text-muted-foreground" />}
              </div>
            </div>
            <div className="space-y-1.5"><Label>State</Label><Input value={formData.whState} onChange={(e) => updateField("whState", e.target.value)} placeholder="Maharashtra" /></div>
            <div className="space-y-1.5"><Label>Country</Label><Input value={formData.whCountry} onChange={(e) => updateField("whCountry", e.target.value)} /></div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      <div className="flex justify-end gap-3 pb-8">
        <Button variant="outline" onClick={() => router.push("/masters/company")}>Cancel</Button>
        <Button onClick={handleSave} disabled={saving}>
          <Save className="w-4 h-4 mr-2" />
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </div>
  );
}
