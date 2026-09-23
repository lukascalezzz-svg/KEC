import { defineConfig, loadEnv, type Plugin } from 'vite';

/**
 * Content Security Policy: sajt učitava isključivo sopstvene fajlove.
 * Nema inline skripti, eval-a, spoljnih CDN-ova ni praćenja.
 * `style-src 'unsafe-inline'` je potreban zbog inline stilova u SVG ilustracijama i animacijama;
 * stilovi ne mogu da izvršavaju kod.
 */
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  "worker-src 'none'",
  'upgrade-insecure-requests',
].join('; ');

/** CSP i apsolutni URL-ovi za deljenje ubacuju se samo u produkcioni build (dev server koristi inline HMR). */
function productionHead(siteUrl: string): Plugin {
  const abs = (path: string) => (siteUrl ? `${siteUrl.replace(/\/$/, '')}/${path}` : `./${path}`);
  return {
    name: 'kec-production-head',
    apply: 'build',
    transformIndexHtml(html) {
      return html
        .replace('<!--CSP-->', `<meta http-equiv="Content-Security-Policy" content="${CSP}" />`)
        .replaceAll('%OG_IMAGE%', abs('og.png'))
        .replaceAll('%SITE_URL%', siteUrl ? siteUrl.replace(/\/$/, '') + '/' : './');
    },
    generateBundle() {
      const lines = ['User-agent: *', 'Allow: /'];
      if (siteUrl) {
        const base = siteUrl.replace(/\/$/, '');
        lines.push(`Sitemap: ${base}/sitemap.xml`);
        // rute su u hash-u (#/...), koji pretraživači ignorišu — u sitemap ide samo početna
        const pages = [''];
        const today = new Date().toISOString().slice(0, 10);
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source:
            '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
            pages.map((p) => `  <url><loc>${base}/${p}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
            '\n</urlset>\n',
        });
      }
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: lines.join('\n') + '\n' });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    base: './',
    plugins: [productionHead(env.VITE_SITE_URL ?? '')],
    build: {
      target: 'es2022',
      assetsInlineLimit: 0,
      sourcemap: false,
    },
  };
});
