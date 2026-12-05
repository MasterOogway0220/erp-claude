import { NextResponse } from "next/server";
import { docsAccess } from "@/lib/document/gate";
import { findCommit } from "@/lib/document/history-data";

/**
 * GET /api/document/commits/:sha. Body and file list for one commit of the
 * history snapshot, loaded on demand by the history page. Docs cookie required.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ sha: string }> }) {
  if ((await docsAccess()) !== "ok") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { sha } = await params;
  if (!/^[0-9a-f]{40}$/.test(sha)) {
    return NextResponse.json({ error: "Bad commit id" }, { status: 400 });
  }
  const commit = findCommit(sha);
  if (!commit) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(
    { body: commit.body, files: commit.files, fileCount: commit.fileCount },
    { headers: { "Cache-Control": "private, max-age=3600" } },
  );
}
