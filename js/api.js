(function (g) {
  const C = g.TP_CONFIG || {};
  function bases() {
    const list = [];
    if (C.preferProxy && C.proxyBase) list.push(C.proxyBase.replace(/\/$/, ''));
    if (C.apiBase) list.push(String(C.apiBase).replace(/\/$/, ''));
    list.push('');
    return [...new Set(list)];
  }
  async function fetchJson(path, query) {
    const qs = query ? '?' + new URLSearchParams(query).toString() : '';
    let lastErr = 'Нет соединения';
    for (const b of bases()) {
      const url = (b ? b : '') + path + qs;
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 18000);
        const res = await fetch(url, {
          headers: { Accept: 'application/json', 'X-TP-Client': 'web-2.0' },
          credentials: 'omit',
          signal: ctrl.signal
        });
        clearTimeout(t);
        const text = await res.text();
        let data = null;
        try {
          data = JSON.parse(text);
        } catch (_) {
          const a = text.indexOf('{');
          const b2 = text.lastIndexOf('}');
          if (a >= 0 && b2 > a) {
            try {
              data = JSON.parse(text.slice(a, b2 + 1));
            } catch (__) {}
          }
        }
        if (!data) {
          lastErr = 'Ответ не JSON (' + res.status + ')';
          continue;
        }
        if (data.ok === false) {
          lastErr = data.error || 'Ошибка ' + res.status;
          continue;
        }
        return { ok: true, data, base: b || location.origin };
      } catch (e) {
        lastErr = e.name === 'AbortError' ? 'Таймаут' : String(e.message || e);
      }
    }
    return { ok: false, error: lastErr };
  }
  function abs(base, u) {
    if (!u) return '';
    u = String(u);
    if (/^(https?:|data:|blob:)/i.test(u)) return u;
    if (u.indexOf('//') === 0) return 'https:' + u;
    const b = (base || C.apiBase || '').replace(/\/$/, '');
    return b + (u[0] === '/' ? '' : '/') + u;
  }
  g.TP = g.TP || {};
  g.TP.api = {
    listChannels: function (typeFilter) {
      const q = { type: 'channels', limit: C.limit || 100 };
      if (typeFilter === 'tv' || typeFilter === 'radio') q.type_filter = typeFilter;
      return fetchJson('/api/native_home', q);
    },
    getChannel: function (slugOrId) {
      return fetchJson('/api/native_channel', { slug: String(slugOrId) });
    },
    ping: function () {
      return fetchJson('/api/native_home', { action: 'ping' });
    },
    abs: abs
  };
})(window);
