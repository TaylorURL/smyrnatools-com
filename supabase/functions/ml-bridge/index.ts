// Keeps the Material Logistics artifact (claude.ai) and the desktop apps in step.
// POST with header x-ml-bridge-key and JSON {sites, links, settings, html?} = the artifact's current data
// (and page). For every item the newer "edited" wins, and the artifact on a dated tie: newer artifact items are saved here, and the reply's
// toArtifact holds the items the artifact must take. When html differs from the last release, it becomes
// the next release, so every desktop app loads it on its next check.
const URL_ = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const KEY = Deno.env.get("ML_BRIDGE_KEY") ?? "";
const H = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, "Content-Type": "application/json" };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
type Doc = Record<string, Record<string, unknown>>;
const ed = (x: unknown) => Number((x as { edited?: unknown } | null)?.edited) || 0;
// Key order differs between the artifact and the database, so compare with keys sorted.
const canon = (x: unknown) => JSON.stringify(x, (_k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : v);
const same = (a: unknown, b: unknown) => canon(a) === canon(b);
// The artifact's copy wins when its edit is newer, or the same dated edit (an undated item keeps the database's).
const artifactWins = (a: unknown, d: unknown) => ed(a) > ed(d) || (ed(a) === ed(d) && ed(a) > 0);

async function sha(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!KEY || req.headers.get("x-ml-bridge-key") !== KEY) return json({ error: "not allowed" }, 401);
  let body: { sites?: Doc; links?: Doc; settings?: Record<string, unknown>; html?: string };
  try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }

  const r = await fetch(`${URL_}/rest/v1/ml_items?select=doc,id,data`, { headers: H });
  if (!r.ok) return json({ error: "read failed" }, 502);
  const db: { sites: Doc; links: Doc; settings: Record<string, unknown> } = { sites: {}, links: {}, settings: {} };
  for (const row of await r.json()) {
    if (row.doc === "settings") { if (row.id === "_") db.settings = row.data; } else db[row.doc as "sites" | "links"][row.id] = row.data;
  }

  const up: { doc: string; id: string; data: unknown }[] = [];
  const toArtifact: { sites: Doc; links: Doc; settings?: Record<string, unknown> } = { sites: {}, links: {} };
  for (const doc of ["sites", "links"] as const) {
    const art = body[doc] ?? {};
    for (const id of new Set([...Object.keys(art), ...Object.keys(db[doc])])) {
      const a = art[id], d = db[doc][id];
      if (same(a, d)) continue;
      // An equal edit time is the same edit on both sides: the artifact's copy is saved here, so a field
      // only one side keeps (the artifact's "synced") cannot send the item back on every run.
      if (a && (!d || artifactWins(a, d))) up.push({ doc, id, data: a });
      else if (d) toArtifact[doc][id] = d as Record<string, unknown>;
    }
  }
  if (body.settings && !same(body.settings, db.settings)) {
    if (artifactWins(body.settings, db.settings)) up.push({ doc: "settings", id: "_", data: body.settings });
    else toArtifact.settings = db.settings;
  }
  if (up.length) {
    const w = await fetch(`${URL_}/rest/v1/ml_items?on_conflict=doc,id`, { method: "POST", headers: { ...H, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(up) });
    if (!w.ok) return json({ error: "write failed", detail: await w.text() }, 502);
  }

  // An item written three runs running with the same edit time never settles, so the run fails and the
  // Systems Index shows it: ml_rewrites holds each item this run wrote, its edit time and how many runs in a row.
  const written: { doc: string; id: string; edited: number }[] = up.map((u) => ({ doc: u.doc, id: u.id, edited: ed(u.data) }));
  for (const doc of ["sites", "links"] as const) for (const [id, d] of Object.entries(toArtifact[doc])) written.push({ doc, id, edited: ed(d) });
  if (toArtifact.settings) written.push({ doc: "settings", id: "_", edited: ed(toArtifact.settings) });
  // A failed read or write of ml_rewrites would switch the repeat stop off in silence, so the run fails
  // and names it. The new rows go in before the old ones go, so a failed insert loses no count.
  const recordErrors: string[] = [];
  const p = await fetch(`${URL_}/rest/v1/ml_rewrites?select=doc,id,edited,runs`, { headers: H });
  if (!p.ok) recordErrors.push(`ml_rewrites read failed: ${p.status} ${await p.text()}`);
  const before = new Map<string, { edited: number; runs: number }>((p.ok ? await p.json() : []).map((row: { doc: string; id: string; edited: number; runs: number }) => [`${row.doc}/${row.id}`, row]));
  const stamp = new Date().toISOString();
  const rows = written.map((w) => {
    const last = before.get(`${w.doc}/${w.id}`);
    return { ...w, runs: last && Number(last.edited) === w.edited ? last.runs + 1 : 1, updated_at: stamp };
  });
  if (p.ok) {
    const i = rows.length ? await fetch(`${URL_}/rest/v1/ml_rewrites`, { method: "POST", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify(rows) }) : null;
    if (i && !i.ok) recordErrors.push(`ml_rewrites insert failed: ${i.status} ${await i.text()}`);
    else {
      const x = await fetch(`${URL_}/rest/v1/ml_rewrites?updated_at=neq.${encodeURIComponent(stamp)}`, { method: "DELETE", headers: H });
      if (!x.ok) recordErrors.push(`ml_rewrites delete failed: ${x.status} ${await x.text()}`);
    }
  }
  const stuck = rows.filter((row) => row.runs >= 3).map((row) => `${row.doc}/${row.id}`);

  let released: number | null = null;
  if (body.html && body.html.length > 1000) {
    const hash = await sha(body.html);
    const c = await fetch(`${URL_}/rest/v1/ml_release?id=eq.current&select=version,src_hash`, { headers: H });
    const [cur] = c.ok ? await c.json() : [];
    if (!cur || cur.src_hash !== hash) {
      const version = (cur?.version ?? 0) + 1;
      let html = body.html.trim();
      if (!/^<!doctype/i.test(html)) html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${html}</html>`;
      html = html.replace(/<head>/i, `<head><meta name="ml-release" content="${version}">`);
      const w = await fetch(`${URL_}/rest/v1/ml_release?on_conflict=id`, { method: "POST", headers: { ...H, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify([{ id: "current", version, html, src_hash: hash, created_at: new Date().toISOString() }]) });
      if (w.ok) released = version;
    }
  }
  // A failed answer still carries every item the artifact must take, so one stuck item holds back no other.
  if (recordErrors.length) return json({ error: "the repeat record could not be kept", detail: recordErrors, stuck, savedHere: up.length, toArtifact, released }, 502);
  if (stuck.length) return json({ error: "written three runs running with the same edit time", stuck, savedHere: up.length, toArtifact, released }, 409);
  return json({ savedHere: up.length, toArtifact, released });
});
