"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { requestLoginOtp } from "@/lib/auth/otp-client";
import { DB_DOWN_MESSAGE, databaseIsDown } from "@/lib/auth/db-down";
import { COMPANY_BLOCK_MESSAGE } from "@/lib/platform/modules";
import { brandCssVars } from "@/lib/platform/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LogIn, Loader2, Eye, EyeOff } from "lucide-react";

// Same switch as the shared /login page: the server (OTP_ENABLED) decides,
// this only decides whether the browser runs the code step.
const TWO_FACTOR_UI = process.env.NEXT_PUBLIC_OTP_ENABLED === "true";

export interface CompanyLoginProps {
  slug: string;
  companyName: string;
  /** Public logo URL, or null to show initials. */
  logoSrc: string | null;
  brandColor: string | null;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/**
 * The sign-in form on a company's own login page. It follows the same flow as
 * the shared /login page (password, optional emailed code), but every request
 * carries the company's slug, and the server refuses anyone who is not one of
 * that company's users. The shared /login page is deliberately not reused or
 * edited: it is NPipe's page and stays exactly as it is.
 */
export function CompanyLoginForm({ slug, companyName, logoSrc, brandColor }: CompanyLoginProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpStep, setOtpStep] = useState(false);
  const [notice, setNotice] = useState("");
  const [logoBroken, setLogoBroken] = useState(false);

  const finishSignIn = async (code: string) => {
    const result = await signIn("credentials", {
      email,
      password,
      otp: code,
      companySlug: slug,
      redirect: false,
    });
    if (result?.error) {
      if (COMPANY_BLOCK_MESSAGE[result.error]) {
        setError(COMPANY_BLOCK_MESSAGE[result.error]);
      } else {
        setError(
          (await databaseIsDown())
            ? DB_DOWN_MESSAGE
            : code
              ? "That code was not accepted. Check it, or request a new one."
              : "Invalid email or password"
        );
      }
      setLoading(false);
      return;
    }
    router.push("/");
    router.refresh();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    if (otpStep) {
      await finishSignIn(otp.trim());
      return;
    }
    if (!TWO_FACTOR_UI) {
      await finishSignIn("");
      return;
    }
    // A failure here must never fall through to signIn: that would skip the
    // second factor.
    const step1 = await requestLoginOtp(email, password, slug);
    if (!step1.ok) {
      setError(step1.error);
      setLoading(false);
      return;
    }
    if (!step1.otpRequired) {
      await finishSignIn("");
      return;
    }
    setOtpStep(true);
    setNotice(
      step1.sent
        ? `We sent a 6-digit code to ${email}. It expires in 10 minutes.`
        : `A code was already sent to ${email}. Check your inbox before requesting another.`
    );
    setLoading(false);
  };

  const resendCode = async () => {
    setError("");
    setNotice("");
    setLoading(true);
    const again = await requestLoginOtp(email, password, slug);
    if (!again.ok) setError(again.error);
    else setNotice(again.sent ? "A new code is on its way." : "Please wait a minute before requesting another code.");
    setLoading(false);
  };

  return (
    <div
      className="flex min-h-screen items-center justify-center bg-background p-6"
      style={(brandCssVars(brandColor) ?? undefined) as React.CSSProperties | undefined}
    >
      <div className="w-full max-w-[400px] space-y-8">
        <div className="flex flex-col items-center gap-3 text-center">
          {logoSrc && !logoBroken ? (
            // eslint-disable-next-line @next/next/no-img-element -- served by our own route, size unknown
            <img
              src={logoSrc}
              alt={companyName}
              className="max-h-16 max-w-[220px] object-contain"
              onError={() => setLogoBroken(true)}
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-md bg-primary text-lg font-semibold text-primary-foreground">
              {initials(companyName)}
            </div>
          )}
          <h1 className="text-xl font-semibold text-foreground">{companyName}</h1>
        </div>

        <div className="rounded-md border bg-card p-6">
          <div className="mb-5 space-y-1">
            <h2 className="text-lg font-semibold">{otpStep ? "Enter your login code" : "Sign in"}</h2>
            <p className="text-sm text-muted-foreground">
              {otpStep ? "We emailed a 6-digit code to your registered address" : `Sign in to ${companyName}`}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {otpStep ? (
              <div className="space-y-2">
                <Label htmlFor="otp">6-digit code</Label>
                <Input
                  id="otp"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  placeholder="000000"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                  autoFocus
                  autoComplete="one-time-code"
                  className="h-10 text-center font-mono text-lg tracking-[0.5em]"
                />
                <button
                  type="button"
                  onClick={resendCode}
                  disabled={loading}
                  className="text-xs text-muted-foreground hover:text-foreground hover:underline disabled:opacity-50"
                >
                  Didn&apos;t get it? Send another code
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    className="h-10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      className="h-10 pr-10"
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </>
            )}

            {notice && (
              <div className="rounded-md border bg-muted px-3 py-2">
                <p className="text-sm text-muted-foreground">{notice}</p>
              </div>
            )}
            {error && (
              <div role="alert" className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2">
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            <Button type="submit" className="h-10 w-full font-medium" disabled={loading || (otpStep && otp.length !== 6)}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LogIn className="mr-2 h-4 w-4" />}
              {otpStep ? "Verify and sign in" : "Sign in"}
            </Button>

            {otpStep && (
              <button
                type="button"
                onClick={() => {
                  setOtpStep(false);
                  setOtp("");
                  setError("");
                  setNotice("");
                }}
                className="w-full text-xs text-muted-foreground hover:text-foreground hover:underline"
              >
                Use a different account
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
