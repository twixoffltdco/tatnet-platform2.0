(function (g) {
  const KEY = 'tp2.favorites';
  function read() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || '[]') || [];
    } catch (_) {
      return [];
    }
  }
  function write(list) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list.slice(0, 200)));
    } catch (_) {}
  }
  function idOf(ch) {
    return String(ch.id || ch.slug || '');
  }
  function has(ch) {
    return read().some(function (x) {
      return idOf(x) === idOf(ch);
    });
  }
  function toggle(ch) {
    const list = read();
    const id = idOf(ch);
    const i = list.findIndex(function (x) {
      return idOf(x) === id;
    });
    if (i >= 0) {
      list.splice(i, 1);
      write(list);
      return false;
    }
    list.unshift({
      id: ch.id,
      slug: ch.slug,
      title: ch.title || ch.name,
      logo_url: ch.logo_url,
      type: ch.type || 'tv',
      description: ch.description || ''
    });
    write(list);
    return true;
  }
  g.TP = g.TP || {};
  g.TP.fav = { read: read, has: has, toggle: toggle };
})(window);
