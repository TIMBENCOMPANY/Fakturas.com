import { requireWorkspace } from "@/lib/db/server";
import { renderPdf } from "@/lib/documents/pdf";
export const dynamic = "force-dynamic";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { workspace, db } = await requireWorkspace(),
    { id } = await params;
  const { data } = await db
    .from("documents")
    .select("number,payload")
    .eq("workspace_id", workspace.id)
    .eq("id", id)
    .maybeSingle();
  if (!data) return new Response("Unavailable", { status: 404 });
  return new Response(
    new Uint8Array(await renderPdf(data.payload, data.number)),
    {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="' + data.number + '.pdf"',
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    },
  );
}
