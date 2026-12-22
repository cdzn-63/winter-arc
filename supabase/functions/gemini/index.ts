// Relais IA de Winter Arc : appelle Gemini avec la clé du propriétaire, gardée en secret dans Supabase.
// Seules les personnes connectées à un compte Winter Arc peuvent l'utiliser.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const MODELS = ["gemini-flash-latest", "gemini-2.5-flash", "gemini-flash-lite-latest"];
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  // vérifie que c'est bien un compte connecté (la clé publique seule ne suffit pas)
  const auth = req.headers.get("Authorization") ?? "";
  const who = await fetch(`${Deno.env.get("SUPABASE_URL")}/auth/v1/user`, {
    headers: { Authorization: auth, apikey: Deno.env.get("SUPABASE_ANON_KEY") ?? "" },
  });
  if (!who.ok) return json({ error: "login" }, 401);

  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return json({ error: "nokey" }, 503);

  const raw = await req.text();
  if (raw.length > 8_000_000) return json({ error: "too_big" }, 413);
  let body: { contents?: unknown; generationConfig?: unknown; model?: string };
  try { body = JSON.parse(raw); } catch { return json({ error: "bad" }, 400); }

  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODELS.includes(body.model ?? "") ? body.model : MODELS[0]}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: body.contents, generationConfig: body.generationConfig }),
    },
  );
  return new Response(await r.text(), { status: r.status, headers: { ...CORS, "Content-Type": "application/json" } });
});
