/** Skeleton shown while a docs page renders on the server. */
export default function Loading() {
  return (
    <div className="max-w-3xl animate-pulse space-y-4" aria-label="Loading">
      <div className="h-4 w-32 rounded bg-[#e4e2da]" />
      <div className="h-9 w-2/3 rounded bg-[#e4e2da]" />
      <div className="h-4 w-full rounded bg-[#e4e2da]" />
      <div className="h-4 w-5/6 rounded bg-[#e4e2da]" />
      <div className="mt-8 h-40 w-full rounded bg-[#e4e2da]" />
    </div>
  );
}
