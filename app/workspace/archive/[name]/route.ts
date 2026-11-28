import { requireWorkspace } from "@/lib/db/server";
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
    .download(workspace.id + "/" + name);
  return error
    ? new Response("File unavailable", { status: 404 })
    : new Response(data, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": "attachment; filename=archive.pdf",
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
}
