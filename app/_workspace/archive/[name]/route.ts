import { requireWorkspace } from "@/lib/db/server";
import { decryptArchive } from "@/lib/trust/archive-privacy";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  if (!/^[0-9a-f-]{36}\.pdf$/.test(name))
    return new Response("Invalid file", { status: 400 });
  const { db, workspace } = await requireWorkspace();
  const { data, error } = await db.storage
    .from("fakturas-documents")
    .download(workspace.id + "/" + name, { cacheNonce: crypto.randomUUID() });
  const unavailable = () => new Response("File unavailable", { status: 404, headers: { "Cache-Control": "private, no-store" } });
  if (error || !data) return unavailable();
  try {
    const body = process.env.FAKTURAS_TRUST_ENABLED === "true"
      ? new Uint8Array(decryptArchive(new Uint8Array(await data.arrayBuffer()), workspace.id + "/" + name)) : data;
    return new Response(body, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": "attachment; filename=archive.pdf",
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
  } catch { return unavailable(); }
}
