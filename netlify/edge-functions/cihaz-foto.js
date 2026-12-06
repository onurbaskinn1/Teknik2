// Link önizlemesinde gösterilecek resim: vitrin cihazının ilk fotoğrafı.
import { okId, device } from '../lib/vitrin.js';

export default async (req) => {
  const url = new URL(req.url), id = url.searchParams.get('id');
  try {
    if (okId(id)) {
      const d = await device(url.origin, id);
      const m = d && (d.photos || [])[0] && String(d.photos[0]).match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
      if (m) {
        const bin = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
        return new Response(bin, { headers: { 'content-type': m[1], 'cache-control': 'public, max-age=300' } });
      }
    }
  } catch (e) {}
  return Response.redirect(url.origin + '/icon.png', 302);
};

export const config = { path: '/cihaz-foto' };
