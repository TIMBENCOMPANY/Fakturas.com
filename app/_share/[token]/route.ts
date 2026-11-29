import { createClient } from "@supabase/supabase-js";
import { renderPdf } from "@/lib/documents/pdf";
export const dynamic = "force-dynamic";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const headers = {
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex, nofollow",
  };
  if (
    !/^[a-f0-9]{64}$/.test(token) ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  )
    return new Response("Unavailable", { status: 404, headers });
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false } },
  );
  const { data } = await db
    .rpc("read_shared_document", { p_token: token })
    .maybeSingle<{
      payload: Parameters<typeof renderPdf>[0];
      number: string;
    }>();
  if (!data)
    return new Response("This link is unavailable.", { status: 404, headers });
  return new Response(
    new Uint8Array(await renderPdf(data.payload, data.number)),
    {
      headers: {
        ...headers,
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="' + data.number + '.pdf"',
      },
    },
  );
}
