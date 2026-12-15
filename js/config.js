/* Tatnet Platform 2.0 — configure API base for your server */
window.TP_CONFIG = {
  siteName: 'Платформа Tatnet',
  siteUrl: '', // e.g. https://platforma.yourdomain.ru (empty = current origin)
  // Primary API (StreamLive / DOM TV native API). Change to your domain.
  apiBase: 'https://domtv.blyz.ru',
  // Optional same-origin proxy path (recommended for CORS/SSL):
  // nginx: location /st-api/ { proxy_pass https://domtv.blyz.ru/; ... }
  proxyBase: '/st-api',
  preferProxy: true,
  limit: 100,
  hlsCdn: 'https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js'
};
