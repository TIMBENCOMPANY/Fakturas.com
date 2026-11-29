import { requireWorkspace } from "@/lib/db/server";
export async function GET() {
  const { db, workspace, role } = await requireWorkspace();
  if (role !== "owner")
    return new Response("Owner access required", { status: 403 });
  const { data, error } = await db.rpc("workspace_export", { w: workspace.id });
  if (error)
    return new Response("Could not export the workspace.", { status: 503 });
  return Response.json(data, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": 'attachment; filename="fakturas-workspace.json"',
      "X-Content-Type-Options": "nosniff",
    },
  });
}
