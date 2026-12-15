(function () {
  const $ = function (s, r) {
    return (r || document).querySelector(s);
  };
  const $$ = function (s, r) {
    return [].slice.call((r || document).querySelectorAll(s));
  };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function logo(ch, base) {
    const u = TP.api.abs(base, ch.logo_url || '');
    if (!u) return '<div class="logo ph">📺</div>';
    return (
      '<img class="logo" src="' +
      esc(u) +
      '" alt="" loading="lazy" onerror="this.outerHTML=\'<div class=\\\'logo ph\\\'>📺</div>\'">'
    );
  }

  const state = { filter: 'all', q: '', channels: [], base: '', current: null };

  function filterList() {
    let list = state.channels.slice();
    if (state.filter === 'tv') list = list.filter(function (c) { return (c.type || 'tv') !== 'radio'; });
    if (state.filter === 'radio') list = list.filter(function (c) { return (c.type || '') === 'radio'; });
    if (state.filter === 'fav') {
      const ids = {};
      TP.fav.read().forEach(function (x) {
        ids[String(x.id || x.slug)] = 1;
      });
      list = list.filter(function (c) {
        return ids[String(c.id || c.slug)];
      });
    }
    const q = state.q.trim().toLowerCase();
    if (q) {
      list = list.filter(function (c) {
        return ((c.title || c.name || '') + ' ' + (c.description || '') + ' ' + (c.slug || ''))
          .toLowerCase()
          .indexOf(q) >= 0;
      });
    }
    return list;
  }

  function renderGrid() {
    const grid = $('#grid');
    if (!grid) return;
    const list = filterList();
    if ($('#count')) $('#count').textContent = String(list.length);
    if (!list.length) {
      grid.innerHTML =
        '<div class="empty">Ничего не найдено. <button type="button" class="btn" id="retry">Обновить</button></div>';
      if ($('#retry')) $('#retry').onclick = load;
      return;
    }
    grid.innerHTML = list
      .map(function (ch) {
        const on = TP.fav.has(ch) ? 'on' : '';
        const t = (ch.type || 'tv') === 'radio' ? 'Радио' : 'ТВ';
        return (
          '<article class="card" data-slug="' +
          esc(ch.slug || ch.id) +
          '" data-id="' +
          esc(ch.id) +
          '">' +
          logo(ch, state.base) +
          '<div class="meta"><b>' +
          esc(ch.title || ch.name || 'Канал') +
          '</b><span class="tag">' +
          t +
          '</span></div>' +
          '<button type="button" class="star ' +
          on +
          '" data-fav title="Избранное">★</button></article>'
        );
      })
      .join('');
    grid.onclick = function (e) {
      const star = e.target.closest('[data-fav]');
      const card = e.target.closest('.card');
      if (!card) return;
      const ch = state.channels.find(function (c) {
        return String(c.slug || c.id) === card.dataset.slug || String(c.id) === card.dataset.id;
      });
      if (!ch) return;
      if (star) {
        e.stopPropagation();
        const on = TP.fav.toggle(ch);
        star.classList.toggle('on', on);
        if (state.filter === 'fav') renderGrid();
        return;
      }
      openChannel(ch);
    };
  }

  async function openChannel(ch) {
    state.current = ch;
    const panel = $('#player-panel');
    const title = $('#player-title');
    const status = $('#player-status');
    const video = $('#player-video');
    const audio = $('#player-audio');
    if (panel) panel.classList.add('open');
    if (title) title.textContent = ch.title || ch.name || 'Канал';
    if (status) status.textContent = 'Загрузка источника…';
    try {
      const path =
        ((ch.type || 'tv') === 'radio' ? '/radio/' : '/tv/') + encodeURIComponent(ch.slug || ch.id);
      history.replaceState({ slug: ch.slug }, '', path);
    } catch (_) {}
    document.title =
      (ch.title || 'Канал') + ' — ' + ((window.TP_CONFIG && TP_CONFIG.siteName) || 'Платформа');

    const r = await TP.api.getChannel(ch.slug || ch.id);
    if (!r.ok) {
      if (status) status.textContent = r.error || 'Канал недоступен';
      return;
    }
    state.base = r.base || state.base;
    const src = (r.data.source && r.data.source.url) || '';
    const url = TP.api.abs(state.base, src);
    const isRadio =
      ch.type === 'radio' || (r.data.channel && r.data.channel.type === 'radio');
    if (isRadio) {
      if (video) video.style.display = 'none';
      if (audio) {
        audio.style.display = 'block';
        TP.player.destroy(video);
        audio.src = url;
        audio.play().catch(function () {});
        if (status) status.textContent = url ? 'Радио' : 'Нет потока';
      }
      return;
    }
    if (audio) {
      audio.style.display = 'none';
      audio.pause();
    }
    if (video) video.style.display = 'block';
    if (!url) {
      if (status) status.textContent = 'API не отдал URL потока';
      return;
    }
    await TP.player.playIn(video, url, function (st, msg) {
      if (status) status.textContent = msg;
    });
  }

  async function load() {
    const grid = $('#grid');
    if (grid) grid.innerHTML = '<div class="empty">Загрузка каналов…</div>';
    const type =
      state.filter === 'tv' || state.filter === 'radio' ? state.filter : undefined;
    const r = await TP.api.listChannels(type);
    if (!r.ok) {
      if (grid) {
        grid.innerHTML =
          '<div class="empty">' +
          esc(r.error || 'Ошибка API') +
          '<br><button type="button" class="btn" id="retry">Повторить</button></div>';
      }
      if ($('#retry')) $('#retry').onclick = load;
      return;
    }
    state.base = r.base;
    const rows = r.data.channels || r.data.data || r.data.items || [];
    state.channels = rows.map(function (c) {
      return {
        id: c.id,
        slug: c.slug,
        title: c.title || c.name,
        description: c.description || '',
        logo_url: c.logo_url || c.logo || '',
        type: c.type || 'tv',
        views: c.views || 0
      };
    });
    renderGrid();
  }

  function bindUI() {
    $$('[data-filter]').forEach(function (b) {
      b.onclick = function () {
        $$('[data-filter]').forEach(function (x) {
          x.classList.remove('active');
        });
        b.classList.add('active');
        state.filter = b.dataset.filter;
        renderGrid();
      };
    });
    const search = $('#search');
    if (search) {
      let t;
      search.addEventListener('input', function () {
        clearTimeout(t);
        t = setTimeout(function () {
          state.q = search.value;
          renderGrid();
        }, 120);
      });
    }
    if ($('#close-player')) {
      $('#close-player').onclick = function () {
        if ($('#player-panel')) $('#player-panel').classList.remove('open');
        TP.player.destroy($('#player-video'));
        const a = $('#player-audio');
        if (a) {
          a.pause();
          a.removeAttribute('src');
        }
      };
    }
    if ($('#retry-play')) {
      $('#retry-play').onclick = function () {
        if (state.current) openChannel(state.current);
      };
    }
  }

  function bootFromPath() {
    const m = location.pathname.match(/\/(tv|radio)\/([^\/\#\?]+)/i);
    if (!m) return;
    const slug = decodeURIComponent(m[2]);
    state.filter = m[1] === 'radio' ? 'radio' : 'tv';
    const wait = setInterval(function () {
      if (!state.channels.length) return;
      clearInterval(wait);
      const ch = state.channels.find(function (c) {
        return String(c.slug) === slug || String(c.id) === slug;
      });
      if (ch) openChannel(ch);
    }, 200);
    setTimeout(function () {
      clearInterval(wait);
    }, 8000);
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindUI();
    load().then(bootFromPath);
  });
})();
