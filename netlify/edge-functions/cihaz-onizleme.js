// WhatsApp/Telegram gibi uygulamalar link önizlemesi için sayfadaki meta etiketlerini okur ve JavaScript çalıştırmaz.
// Bu fonksiyon cihaz.html'i gönderirken başlığa cihazın adını, fiyatını ve ilk fotoğrafını yazar.
import { okId, device } from '../lib/vitrin.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tl = (n) => Number(n || 0).toLocaleString('tr-TR') + ' ₺';

export default async (req, context) => {
  const res = await context.next();
  try {
    const url = new URL(req.url), id = url.searchParams.get('id');
    if (!okId(id) || !(res.headers.get('content-type') || '').includes('text/html')) return res;
    const d = await device(url.origin, id);
    if (!d) return res;
    const title = [d.name, d.storage].filter(Boolean).join(' ') + (d.sold ? ' · Satıldı' : d.price ? ' · ' + tl(d.price) : '');
    const desc = [d.color, d.state, d.pil ? 'Pil %' + d.pil : '', d.garanti ? 'Garanti ' + d.garanti + ' ay' : '', d.note].filter(Boolean).join(' · ') + (d.shop && d.shop.name ? ' — ' + d.shop.name : '');
    const img = (d.photos || []).length ? url.origin + '/cihaz-foto?id=' + id : url.origin + '/icon.png';
    const tags = [
      ['og:title', title], ['og:description', desc], ['og:image', img], ['og:url', url.href], ['og:type', 'product'],
      ['og:site_name', (d.shop && d.shop.name) || 'Vitrin']
    ].map(([p, c]) => '<meta property="' + p + '" content="' + esc(c) + '">').join('\n') + '\n<meta name="twitter:card" content="summary_large_image">';
    let html = await res.text();
    html = html.replace(/<meta property="og:[^>]*>\n?/g, '').replace(/<title>[^<]*<\/title>/, '<title>' + esc(title) + '</title>\n' + tags);
    const headers = new Headers(res.headers); headers.delete('content-length'); headers.set('cache-control', 'public, max-age=0, must-revalidate');
    return new Response(html, { status: res.status, headers });
  } catch (e) {
    return res;
  }
};

export const config = { path: '/cihaz.html' };
