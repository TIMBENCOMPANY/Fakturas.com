import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { localAccountConfig } from "./local-config";

export async function localAccountClient() {
  const config = localAccountConfig((await headers()).get("host"));
  if (!config) notFound();
  const jar = await cookies();
  const client = createServerClient(config.auth, config.key, {
    cookieOptions: { name: "fakturas-local-account", httpOnly: true, sameSite: "lax", path: "/account", secure: false },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: values => {
        for (const { name, value, options } of values) jar.set(name, value, options);
      },
    },
  });
  return { client, origin: config.origin };
}
