// Vitrin fotoğrafı: WhatsApp önizlemesi ve müşteri sayfasındaki liste için cihazın ilk fotoğrafını canlı verir.
// ?k=<link numarası> | ?id=<cihaz> | ?ilk=1 (vitrindeki ilk fotoğraflı cihaz). Yalnızca satıştaki cihazlar.
const SITE = 'https://onurbaskinn1.github.io/Teknik2/';
const URL_ = Deno.env.get('SUPABASE_URL') ?? 'https://jkypoahnwjccitsczyga.supabase.co';
const pubKey = (): string => {
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  if (anon) return anon;
  try { const m = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') ?? '{}'); const v = m.default ?? Object.values(m)[0]; if (v) return String(v); } catch (_) { /* yok */ }
  return 'sb_publishable_BjpNVBt0HoNWzwLXOl7o9w_3P6o1SPQ';
};
const KEY = pubKey();

Deno.serve(async (req) => {
  const u = new URL(req.url);
  const id = u.searchParams.get('id'), k = u.searchParams.get('k'), ilk = u.searchParams.has('ilk');
  const body: Record<string, unknown> = {};
  if (ilk) body.p_ilk = true;
  else if (k && /^\d{1,7}$/.test(k)) body.p_kod = Number(k);
  else if (id && /^[a-z0-9]{4,24}$/.test(id)) body.p_id = id;
  else return Response.redirect(SITE + 'icon.png', 302);
  try {
    const r = await fetch(URL_ + '/rest/v1/rpc/vitrin_foto', {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (r.ok) {
      const v = await r.json();
      const m = typeof v === 'string' && v.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
      if (m) {
        const bin = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
        return new Response(bin, { headers: { 'content-type': m[1] === 'image/jpg' ? 'image/jpeg' : m[1], 'cache-control': 'public, max-age=60', 'access-control-allow-origin': '*' } });
      }
    }
  } catch (_) { /* aşağıda simgeye yönlendir */ }
  return Response.redirect(SITE + 'icon.png', 302);
});
