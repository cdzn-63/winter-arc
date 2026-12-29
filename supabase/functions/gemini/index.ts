// Relais IA de GoPeck : appelle Gemini avec la clé du propriétaire, gardée en secret dans Supabase.
// Seules les personnes connectées à un compte GoPeck peuvent l'utiliser,
// avec une limite par personne et par jour (voir supabase/limite-ia.sql).
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Expose-Headers": "x-ia-reste",
};
const MODELS = ["gemini-flash-latest", "gemini-2.5-flash", "gemini-flash-lite-latest"];
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

// compteur du jour, dans la base ; null si limite-ia.sql n'a pas encore été collé
const compteur = async (nom: string, qui: string, photo: boolean): Promise<number | null> => {
  const cle = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  try {
    const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/${nom}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: cle, Authorization: `Bearer ${cle}` },
      body: JSON.stringify({ qui, photo }),
    });
    const t = await r.text();
    if (!r.ok) { console.error(nom, r.status, t.slice(0, 200)); return null; }
    return t && t !== "null" ? Number(t) : null;
  } catch (e) { console.error(nom, String(e)); return null; }
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  // vérifie que c'est bien un compte connecté (la clé publique seule ne suffit pas)
  const auth = req.headers.get("Authorization") ?? "";
  const who = await fetch(`${Deno.env.get("SUPABASE_URL")}/auth/v1/user`, {
    headers: { Authorization: auth, apikey: Deno.env.get("SUPABASE_ANON_KEY") ?? "" },
  });
  if (!who.ok) return json({ error: "login" }, 401);
  const qui: string = (await who.json()).id;

  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return json({ error: "nokey" }, 503);

  const raw = await req.text();
  if (raw.length > 8_000_000) return json({ error: "too_big" }, 413);
  let body: { contents?: unknown; generationConfig?: unknown; model?: string };
  try { body = JSON.parse(raw); } catch { return json({ error: "bad" }, 400); }

  // une photo compte comme une photo, tout le reste comme un texte
  const photo = JSON.stringify(body.contents ?? "").match(/"(inline_?data|file_?data)"\s*:/i) !== null;
  const reste = await compteur("ia_prendre", qui, photo);
  if (reste !== null && reste < 0) return json({ error: "limite", photo }, 429);

  let r: Response;
  try {
    r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODELS.includes(body.model ?? "") ? body.model : MODELS[0]}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: body.contents, generationConfig: body.generationConfig }),
    },
    );
  } catch (e) {
    console.error("gemini", String(e));
    if (reste !== null) await compteur("ia_rendre", qui, photo);
    return json({ error: "reseau" }, 502);
  }
  // l'IA n'a pas répondu : cet essai ne compte pas
  if (!r.ok && reste !== null) await compteur("ia_rendre", qui, photo);
  return new Response(await r.text(), {
    status: r.status,
    headers: { ...CORS, "Content-Type": "application/json", ...(reste === null ? {} : { "x-ia-reste": String(reste) }) },
  });
});
