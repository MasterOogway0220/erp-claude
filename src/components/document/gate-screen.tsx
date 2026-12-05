import { Suspense } from "react";
import { GateForm } from "./gate-form";

/** Full-page password prompt shown in place of any /document page. */
export function GateScreen({ disabled }: { disabled: boolean }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f6f5f1] px-4 text-[#1c1d21]">
      <div className="w-full max-w-sm rounded border border-[#dcdad2] bg-[#fbfaf7] p-6 sm:p-8">
        <h1 className="text-xl font-semibold tracking-tight">ERP documentation</h1>
        <p className="mb-6 mt-1 text-sm text-[#5b5e66]">This area is private. Enter the documentation password to continue.</p>
        <Suspense fallback={<div className="h-[118px] animate-pulse rounded bg-[#ecebe5]" />}>
          <GateForm disabled={disabled} />
        </Suspense>
      </div>
    </main>
  );
}
