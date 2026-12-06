// Ortak yardımcılar: vitrin cihazının müşteriye açık bilgilerini Supabase'den alır.
// Ayarları sitedeki config.js dosyasından okur (yalnızca herkese açık "publishable" anahtar).
let cfg = null;
export const config_ = async (origin) => {
  if (cfg) return cfg;
  const t = await (await fetch(origin + '/config.js')).text();
  const url = (t.match(/url:\s*['"]([^'"]+)['"]/) || [])[1], key = (t.match(/key:\s*['"]([^'"]+)['"]/) || [])[1];
  if (!url || !key) throw new Error('config');
  return (cfg = { url: url.replace(/\/+$/, ''), key });
};
export const okId = (id) => /^[a-z0-9]{4,24}$/.test(id || '');
export const device = async (origin, id) => {
  const c = await config_(origin);
  const r = await fetch(c.url + '/rest/v1/rpc/vitrin_cihaz', { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_id: id }) });
  if (!r.ok) throw new Error('rpc ' + r.status);
  return r.json();
};
