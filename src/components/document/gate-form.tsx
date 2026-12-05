"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";

const MESSAGES: Record<string, string> = {
  wrong: "That password is not right. Try again.",
  disabled: "The documentation is switched off on this server. Ask the administrator to set DOCS_PASSWORD.",
};

/**
 * The password form. Posts as a plain HTML form so it works before
 * JavaScript loads; the route answers with a redirect.
 */
export function GateForm({ disabled }: { disabled: boolean }) {
  const params = useSearchParams();
  const pathname = usePathname();
  const [pending, setPending] = useState(false);
  const error = disabled ? "disabled" : params.get("error");
  const message = error ? MESSAGES[error] : null;

  return (
    <form method="post" action="/api/document/login" onSubmit={() => setPending(true)} className="space-y-4">
      <input type="hidden" name="next" value={pathname} />
      <div className="space-y-1.5">
        <label htmlFor="docs-password" className="block text-sm font-medium">
          Password
        </label>
        <input
          id="docs-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          disabled={disabled}
          aria-invalid={error === "wrong"}
          aria-describedby={message ? "docs-password-error" : undefined}
          className="block w-full rounded border border-[#c9c7bf] bg-[#fbfaf7] px-3 py-2 text-base outline-none focus-visible:border-[#4e6cad] focus-visible:ring-2 focus-visible:ring-[#4e6cad]/30 disabled:opacity-60"
        />
      </div>
      {message && (
        <p id="docs-password-error" role="alert" className="text-sm text-[#a3262a]">
          {message}
        </p>
      )}
      <button
        type="submit"
        disabled={disabled || pending}
        className="w-full rounded bg-[#4e6cad] px-4 py-2 text-sm font-semibold text-[#fbfaf7] hover:bg-[#3f5a95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4e6cad] disabled:opacity-60"
      >
        {pending ? "Checking" : "Open the documentation"}
      </button>
    </form>
  );
}
