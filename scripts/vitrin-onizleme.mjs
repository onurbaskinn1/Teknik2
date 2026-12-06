// Vitrindeki her cihaz için c/<id>.html sayfası ve önizleme fotoğrafı üretir.
// WhatsApp link önizlemesi JavaScript çalıştırmaz; bu yüzden fotoğraf, ad ve fiyat sayfanın içine yazılır.
// Çalıştırma: node scripts/vitrin-onizleme.mjs  (GitHub Actions her birkaç dakikada bir çalıştırır)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'c');
const SITE = (process.env.SITE_URL || 'https://onurbaskinn1.github.io/Teknik2/').replace(/\/?$/, '/');

const cfgText = fs.readFileSync(path.join(ROOT, 'config.js'), 'utf8');
const URL_ = (cfgText.match(/url:\s*['"]([^'"]+)['"]/) || [])[1];
const KEY = (cfgText.match(/key:\s*['"]([^'"]+)['"]/) || [])[1];
if (!URL_ || !KEY) throw new Error('config.js içinde url/key bulunamadı');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tl = (n) => Number(n || 0).toLocaleString('tr-TR') + ' ₺';
const okId = (id) => /^[a-z0-9]{4,24}$/.test(id || '');

export function pageFor(template, d, imgName) {
  const all = d.id === 'vitrin';
  const title = all ? d.title : [d.name, d.storage].filter(Boolean).join(' ') + (d.sold ? ' · Satıldı' : d.price ? ' · ' + tl(d.price) : '');
  const desc = all ? d.desc : [d.color, d.state, d.pil ? 'Pil %' + d.pil : '', d.garanti ? 'Garanti ' + d.garanti + ' ay' : '', d.note].filter(Boolean).join(' · ') + (d.shop ? ' — ' + d.shop : '');
  const pageUrl = SITE + 'c/' + d.id + '.html';
  const img = imgName ? SITE + 'c/' + imgName : SITE + 'icon.png';
  const meta = [
    ['og:title', title], ['og:description', desc || 'Fotoğrafları ve detayları görmek için dokunun.'], ['og:image', img], ['og:image:secure_url', img],
    ['og:image:type', imgName ? 'image/jpeg' : 'image/png'], ['og:url', pageUrl], ['og:type', 'product'], ['og:site_name', d.shop || 'Vitrin'], ['og:locale', 'tr_TR']
  ].map(([p, c]) => `<meta property="${p}" content="${esc(c)}">`).concat([
    `<meta name="description" content="${esc(desc)}">`, '<meta name="twitter:card" content="summary_large_image">', `<link rel="canonical" href="${esc(pageUrl)}">`,
    all ? '<script>window.VITRIN_ALL=true;window.CIHAZ_ROOT="../";</script>' : `<script>window.CIHAZ_ID=${JSON.stringify(d.id)};window.CIHAZ_ROOT="../";</script>`
  ]).join('\n');
  let html = template
    .replace(/<meta (property="og:[^"]*"|name="description")[^>]*>\n?/g, '')
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>\n${meta}`)
    .replace('src="config.js"', 'src="../config.js"')
    .replace(/href="icon\.png"/g, 'href="../icon.png"');
  if (!/window\.(CIHAZ_ID=|VITRIN_ALL=true)/.test(html) || !html.includes('../config.js')) throw new Error('şablon beklenen biçimde değil');
  return html;
}

async function main() {
  const r = await fetch(URL_.replace(/\/+$/, '') + '/rest/v1/rpc/vitrin_liste', {
    method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: '{}'
  });
  if (!r.ok) throw new Error('vitrin_liste ' + r.status + ' ' + (await r.text()).slice(0, 200));
  const list = await r.json();
  if (!Array.isArray(list)) throw new Error('beklenmeyen yanıt');
  const template = fs.readFileSync(path.join(ROOT, 'cihaz.html'), 'utf8');
  fs.mkdirSync(OUT, { recursive: true });
  const keep = new Set(['liste.json', 'vitrin.json', 'vitrin.html']), ids = [], onSale = [];
  let shop = '';
  for (const d of list) {
    if (!d || !okId(d.id) || d.id === 'vitrin') continue;
    let imgName = null;
    const m = typeof d.photo === 'string' && d.photo.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (m) {
      const buf = Buffer.from(m[2], 'base64');
      const ext = m[1] === 'png' ? 'png' : m[1] === 'webp' ? 'webp' : 'jpg';
      imgName = d.id + '-' + crypto.createHash('sha1').update(buf).digest('hex').slice(0, 10) + '.' + ext;
      const p = path.join(OUT, imgName);
      if (!fs.existsSync(p)) fs.writeFileSync(p, buf);
      keep.add(imgName);
    }
    const html = pageFor(template, d, imgName);
    const hp = path.join(OUT, d.id + '.html');
    if (!fs.existsSync(hp) || fs.readFileSync(hp, 'utf8') !== html) fs.writeFileSync(hp, html);
    keep.add(d.id + '.html'); ids.push(d.id);
    if (!shop && d.shop) shop = d.shop;
    if (!d.sold) onSale.push({ id: d.id, pos: Number(d.pos) || 0, name: d.name || '', storage: d.storage || '', color: d.color || '', state: d.state || '', pil: d.pil || null, price: d.price || null, img: imgName });
  }
  for (const f of fs.readdirSync(OUT)) if (!keep.has(f)) fs.rmSync(path.join(OUT, f));
  fs.writeFileSync(path.join(OUT, 'liste.json'), JSON.stringify({ ids: ids.sort() }) + '\n');
  // Müşteri sayfasındaki "Diğer cihazlarımız" ve vitrin.html için satıştaki cihazlar (uygulamadaki vitrin sırasıyla).
  onSale.sort((a, b) => b.pos - a.pos || a.id.localeCompare(b.id));
  const first = onSale.find((x) => x.img);
  fs.writeFileSync(path.join(OUT, 'vitrin.html'), pageFor(template, { id: 'vitrin', title: (shop || 'Vitrin') + ' · Vitrindeki cihazlar', desc: onSale.length ? onSale.length + ' cihaz satışta: ' + onSale.slice(0, 4).map((x) => x.name).filter(Boolean).join(', ') + (onSale.length > 4 ? '…' : '') : 'Vitrindeki cihazlar', shop }, first ? first.img : null));
  fs.writeFileSync(path.join(OUT, 'vitrin.json'), JSON.stringify({ shop, devices: onSale.map(({ pos, ...x }) => x) }) + '\n');
  console.log(ids.length + ' cihaz sayfası hazır.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main().catch((e) => { console.error(e.message || e); process.exit(1); });
}
