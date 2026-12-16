import { createClient } from "npm:@supabase/supabase-js@2.120.1";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};

export function serve(handler) {
  Deno.serve(async (request) => {
    const reply = (body, status = 200) =>
      Response.json(body, { status, headers });
    if (request.method === "OPTIONS") return new Response(null, { headers });
    if (request.method !== "POST") return reply({ error: "method" }, 405);
    const token = request.headers
      .get("authorization")
      ?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) return reply({ error: "login" }, 401);
    try {
      const pepper = Deno.env.get("FLAG_PEPPER");
      if (!pepper) throw Error("missing pepper");
      const db = createClient(
        Deno.env.get("SUPABASE_URL"),
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),
        {
          auth: { persistSession: false, autoRefreshToken: false },
        },
      );
      const { data, error } = await db.auth.getUser(token);
      if (error || !data.user) return reply({ error: "login" }, 401);
      const body = await request.json().catch(() => null);
      return await handler({ db, user: data.user.id, pepper, body, reply });
    } catch {
      return reply({ error: "backend_unavailable" }, 500);
    }
  });
}
