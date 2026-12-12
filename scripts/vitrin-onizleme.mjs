// Hazır link sayfaları: c/k/<numara>.html (her cihazın kalıcı link numarası) ve c/vitrin.html.
// WhatsApp önizlemesi JavaScript çalıştırmaz; sayfadaki etiketler okunur. Fotoğraf Supabase'deki
// vitrin-foto fonksiyonundan canlı gelir, cihaz bilgileri müşteri sayfasında canlı okunur. Bu yüzden
// sayfalar cihaz eklenince/silinince yeniden üretilmez; yalnızca havuz dolmaya yaklaşınca büyütülür.
// Çalıştırma: node scripts/vitrin-onizleme.mjs  (GitHub Actions saatlik ve her güncellemede çalıştırır)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'c');
const SITE = (process.env.SITE_URL || 'https://onurbaskinn1.github.io/Teknik2/').replace(/\/?$/, '/');

const cfgText = fs.readFileSync(path.join(ROOT, 'config.js'), 'utf8');
const URL_ = ((cfgText.match(/url:\s*['"]([^'"]+)['"]/) || [])[1] || '').replace(/\/+$/, '');
const KEY = (cfgText.match(/key:\s*['"]([^'"]+)['"]/) || [])[1];
if (!URL_ || !KEY) throw new Error('config.js içinde url/key bulunamadı');
const FOTO = URL_ + '/functions/v1/vitrin-foto';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function page({ title, desc, image, url, target, site }) {
  const meta = [['og:title', title], ['og:description', desc], ['og:image', image], ['og:image:secure_url', image], ['og:url', url], ['og:type', 'product'], ['og:site_name', site], ['og:locale', 'tr_TR']]
    .map(([p, c]) => `<meta property="${p}" content="${esc(c)}">`).join('\n');
  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
${meta}
<meta name="description" content="${esc(desc)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${esc(target.replace(/[^/]*$/, ''))}icon-192.png?v=2">
<script>location.replace(${JSON.stringify(target)});</script>
</head>
<body style="font-family:-apple-system,system-ui,sans-serif;background:#f1f1f5;text-align:center;padding:40px 20px">
<a href="${esc(target)}">Cihazı görüntüle</a>
</body>
</html>
`;
}

export function build(havuz) {
  const shop = String(havuz.shop || '').trim() || 'Vitrin';
  const max = Math.max(0, Number(havuz.max) || 0);
  const size = Math.max(1000, Math.ceil((max + 500) / 500) * 500);
  const files = new Map();
  for (let k = 1; k <= size; k++) {
    files.set('k/' + k + '.html', page({
      title: shop + ' · Vitrindeki cihaz', desc: 'Fotoğraflar, özellikler ve fiyat için dokunun.',
      image: FOTO + '?k=' + k, url: SITE + 'c/k/' + k + '.html', target: '../../cihaz.html?k=' + k, site: shop
    }));
  }
  files.set('vitrin.html', page({
    title: shop + ' · Vitrindeki cihazlar', desc: 'Satıştaki bütün cihazlarımızı görmek için dokunun.',
    image: FOTO + '?ilk=1', url: SITE + 'c/vitrin.html', target: '../cihaz.html?vitrin=1', site: shop
  }));
  return files;
}

// Kısa vitrin linki: <site>/vitrin
export function shortPage(havuz) {
  const shop = String(havuz.shop || '').trim() || 'Vitrin';
  return page({
    title: shop + ' · Vitrindeki cihazlar', desc: 'Satıştaki bütün cihazlarımızı görmek için dokunun.',
    image: FOTO + '?ilk=1', url: SITE + 'vitrin/', target: SITE + 'cihaz.html?vitrin=1', site: shop
  });
}

async function main() {
  const r = await fetch(URL_ + '/rest/v1/rpc/vitrin_havuz', {
    method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: '{}'
  });
  if (!r.ok) throw new Error('vitrin_havuz ' + r.status + ' ' + (await r.text()).slice(0, 200));
  const havuz = await r.json();
  if (!havuz || typeof havuz !== 'object') throw new Error('beklenmeyen yanıt');
  const files = build(havuz);
  fs.mkdirSync(path.join(OUT, 'k'), { recursive: true });
  let changed = 0;
  for (const [rel, html] of files) {
    const p = path.join(OUT, rel);
    if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== html) { fs.writeFileSync(p, html); changed++; }
  }
  const sp = path.join(ROOT, 'vitrin', 'index.html'), short = shortPage(havuz);
  fs.mkdirSync(path.dirname(sp), { recursive: true });
  if (!fs.existsSync(sp) || fs.readFileSync(sp, 'utf8') !== short) { fs.writeFileSync(sp, short); changed++; }
  // Eski biçimdeki dosyalar (c/<cihaz>.html, fotoğraflar, json) artık kullanılmıyor; eski linkler 404.html ile canlı sayfaya gider.
  for (const f of fs.readdirSync(OUT)) if (f !== 'k' && !files.has(f)) fs.rmSync(path.join(OUT, f), { recursive: true });
  console.log(files.size + ' sayfa hazır, ' + changed + ' değişti (en büyük numara ' + havuz.max + ').');
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main().catch((e) => { console.error(e.message || e); process.exit(1); });
}
