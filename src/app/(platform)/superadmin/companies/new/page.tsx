"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useInvalidate } from "@/hooks/use-api-query";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ModulePicker } from "@/components/platform/plan-controls";
import { ALL_MODULE_KEYS, TRIAL_MONTHS } from "@/lib/platform/modules";

const MIN_PASSWORD = 12;

const EMPTY_COMPANY = {
  companyName: "",
  companyType: "Trading",
  regAddressLine1: "",
  regCity: "",
  regState: "",
  regPincode: "",
  gstNo: "",
  email: "",
  telephoneNo: "",
};

function Field({
  id,
  label,
  children,
  className,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-1 ${className ?? ""}`}>
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

export default function NewCompanyPage() {
  const router = useRouter();
  const invalidate = useInvalidate();
  const [company, setCompany] = useState(EMPTY_COMPANY);
  const [admin, setAdmin] = useState({ name: "", email: "", password: "" });
  const [maxUsers, setMaxUsers] = useState("5");
  const [modules, setModules] = useState<string[]>(ALL_MODULE_KEYS);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const setC = (key: keyof typeof EMPTY_COMPANY) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setCompany({ ...company, [key]: key === "gstNo" ? e.target.value.toUpperCase() : e.target.value });
  const setA = (key: keyof typeof admin) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setAdmin({ ...admin, [key]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (admin.password.length < MIN_PASSWORD) {
      setError(`Admin password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }
    const userLimit = Number(maxUsers);
    if (!Number.isInteger(userLimit) || userLimit < 1) {
      setError("User limit must be a whole number of at least 1.");
      return;
    }
    if (modules.length === 0) {
      setError("Pick at least one module.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/superadmin/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company, admin, plan: { maxUsers: userLimit, modules } }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Could not create the company.");
        return;
      }
      invalidate(["superadmin"]);
      toast.success(`${body.company.companyName} created`);
      router.push(`/superadmin/companies/${body.company.id}`);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-6">
      <PageHeader title="Add company" description="Creates the customer, their plan and their first admin login in one step." />

      <section className="space-y-4 rounded-md border p-4">
        <h3 className="text-sm font-semibold">Company details</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="companyName" label="Company name *">
            <Input id="companyName" required value={company.companyName} onChange={setC("companyName")} />
          </Field>
          <Field id="companyType" label="Business type">
            <Input id="companyType" value={company.companyType} onChange={setC("companyType")} placeholder="Trading, Manufacturing" />
          </Field>
          <Field id="regAddressLine1" label="Address" className="sm:col-span-2">
            <Input id="regAddressLine1" value={company.regAddressLine1} onChange={setC("regAddressLine1")} />
          </Field>
          <Field id="regCity" label="City">
            <Input id="regCity" value={company.regCity} onChange={setC("regCity")} />
          </Field>
          <Field id="regState" label="State">
            <Input id="regState" value={company.regState} onChange={setC("regState")} />
          </Field>
          <Field id="regPincode" label="Pincode">
            <Input id="regPincode" value={company.regPincode} onChange={setC("regPincode")} inputMode="numeric" />
          </Field>
          <Field id="gstNo" label="GST number">
            <Input id="gstNo" value={company.gstNo} onChange={setC("gstNo")} className="font-mono" placeholder="27AAAAA0000A1Z5" />
          </Field>
          <Field id="companyEmail" label="Company email">
            <Input id="companyEmail" type="email" value={company.email} onChange={setC("email")} />
          </Field>
          <Field id="telephoneNo" label="Phone">
            <Input id="telephoneNo" value={company.telephoneNo} onChange={setC("telephoneNo")} />
          </Field>
        </div>
      </section>

      <section className="space-y-4 rounded-md border p-4">
        <div>
          <h3 className="text-sm font-semibold">Plan</h3>
          <p className="text-xs text-muted-foreground">
            Starts as a {TRIAL_MONTHS}-month free trial. You can change the limit, modules and status any time
            from the company page.
          </p>
        </div>
        <Field id="maxUsers" label="User limit *" className="max-w-[12rem]">
          <Input
            id="maxUsers"
            type="number"
            min={1}
            required
            value={maxUsers}
            onChange={(e) => setMaxUsers(e.target.value)}
          />
        </Field>
        <div className="space-y-2">
          <Label>Modules *</Label>
          <ModulePicker idPrefix="new-module" value={modules} onChange={setModules} />
          <p className="text-xs text-muted-foreground">Dashboard, Masters, Alerts and Admin are always included.</p>
        </div>
      </section>

      <section className="space-y-4 rounded-md border p-4">
        <div>
          <h3 className="text-sm font-semibold">First admin login</h3>
          <p className="text-xs text-muted-foreground">
            This person signs in first and adds the rest of their team from their own admin panel.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="adminName" label="Full name *">
            <Input id="adminName" required value={admin.name} onChange={setA("name")} />
          </Field>
          <Field id="adminEmail" label="Login email *">
            <Input id="adminEmail" type="email" required value={admin.email} onChange={setA("email")} />
          </Field>
          <Field id="adminPassword" label={`Password * (at least ${MIN_PASSWORD} characters)`} className="sm:col-span-2">
            <div className="relative">
              <Input
                id="adminPassword"
                type={showPassword ? "text" : "password"}
                required
                minLength={MIN_PASSWORD}
                value={admin.password}
                onChange={setA("password")}
                className="pr-10"
                autoComplete="new-password"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>
        </div>
      </section>

      {error && (
        <p role="alert" className="rounded-md border border-destructive/40 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? "Creating..." : "Create company"}
        </Button>
        <Button asChild type="button" variant="outline">
          <Link href="/superadmin/companies">Cancel</Link>
        </Button>
      </div>
    </form>
  );
}
