export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type,X-Edit-Key"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    const url = new URL(request.url);
    if (url.pathname !== "/prices") {
      return new Response(JSON.stringify({ error: "not found" }), { status: 404, headers: { ...cors, "Content-Type": "application/json" } });
    }
    if (request.method === "GET") {
      const stored = await env.PRICES.get("prices");
      return new Response(stored || '{"prices":{}}', { headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
    }
    if (request.method === "POST") {
      if (request.headers.get("X-Edit-Key") !== env.EDIT_KEY) {
        return new Response(JSON.stringify({ error: "bad key" }), { status: 401, headers: { ...cors, "Content-Type": "application/json" } });
      }
      let data = null;
      try { data = await request.json(); } catch (e) { data = null; }
      if (!data || typeof data.prices !== "object" || data.prices === null) {
        return new Response(JSON.stringify({ error: "bad payload" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
      }
      const clean = { prices: {}, updated: new Date().toISOString() };
      for (const key of Object.keys(data.prices)) {
        const n = Number(data.prices[key]);
        if (isFinite(n) && n >= 0) clean.prices[String(key)] = Math.round(n);
      }
      await env.PRICES.put("prices", JSON.stringify(clean));
      return new Response(JSON.stringify({ ok: true, count: Object.keys(clean.prices).length }), { headers: { ...cors, "Content-Type": "application/json" } });
    }
    return new Response(JSON.stringify({ error: "method" }), { status: 405, headers: { ...cors, "Content-Type": "application/json" } });
  }
};
