# Tatnet Platform 2.0

Production frontend for Tatnet TV/Radio (continuation of platforma.tatnet.app).

## Features
- Dynamic catalog from StreamLive native API
- TV / Radio filters, search
- HLS player (hls.js) + native Safari + progressive
- Favorites in localStorage (no account)
- Responsive dark UI
- SEO: titles, descriptions, canonical, robots, sitemap, Schema.org

## API (existing backend)
- `GET /api/native_home?type=channels&limit=100&type_filter=tv|radio`
- `GET /api/native_home?action=ping`
- `GET /api/native_channel?slug=SLUG` → `{ channel, source: { url, type } }`

Configure `js/config.js`: `apiBase`, `proxyBase` (`/st-api` recommended).

## Deploy
1. Upload folder to site root.
2. Proxy `/st-api/` → API host (nginx example / IIS ARR).
3. Update sitemap/robots host if domain differs.
4. Submit sitemap in Google Search Console and Yandex Webmaster.

## Forum
Optional separate PHP modules exist in older StreamLive uploads. This build does not invent a fake forum.

## Excluded by design
Admin, registration, profiles, hardcoded demo channels.
