(function (g) {
  let hlsLibPromise = null;
  function loadHls() {
    if (window.Hls) return Promise.resolve(window.Hls);
    if (hlsLibPromise) return hlsLibPromise;
    const src =
      (g.TP_CONFIG && g.TP_CONFIG.hlsCdn) ||
      'https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js';
    hlsLibPromise = new Promise(function (res, rej) {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = function () {
        res(window.Hls);
      };
      s.onerror = function () {
        rej(new Error('HLS.js не загрузился'));
      };
      document.head.appendChild(s);
    });
    return hlsLibPromise;
  }
  function destroy(state) {
    try {
      if (state.hls) {
        state.hls.destroy();
        state.hls = null;
      }
    } catch (_) {}
    try {
      if (state.video) {
        state.video.pause();
        state.video.removeAttribute('src');
        state.video.load();
      }
    } catch (_) {}
  }
  async function playIn(videoEl, url, onStatus) {
    destroy(videoEl._tp || (videoEl._tp = {}));
    const st = videoEl._tp;
    st.video = videoEl;
    if (!url) {
      onStatus && onStatus('error', 'Нет URL потока');
      return;
    }
    onStatus && onStatus('loading', 'Подключение…');
    const isHls = /\.m3u8(\?|#|$)/i.test(url) || /\/hls\//i.test(url);
    try {
      if (isHls) {
        if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
          videoEl.src = url;
          await videoEl.play().catch(function () {});
          onStatus && onStatus('ok', 'Воспроизведение');
          return;
        }
        const Hls = await loadHls();
        if (Hls && Hls.isSupported()) {
          const h = new Hls({ enableWorker: true, lowLatencyMode: false });
          st.hls = h;
          h.loadSource(url);
          h.attachMedia(videoEl);
          h.on(Hls.Events.MANIFEST_PARSED, function () {
            videoEl.play().catch(function () {});
            onStatus && onStatus('ok', 'HLS');
          });
          h.on(Hls.Events.ERROR, function (_, d) {
            if (!d.fatal) return;
            onStatus && onStatus('error', d.details || 'Ошибка HLS');
            try {
              h.destroy();
            } catch (_) {}
          });
          return;
        }
        onStatus && onStatus('error', 'HLS не поддерживается');
        return;
      }
      videoEl.src = url;
      await videoEl.play().catch(function () {});
      onStatus && onStatus('ok', 'Воспроизведение');
    } catch (e) {
      onStatus && onStatus('error', String(e.message || e));
    }
  }
  g.TP = g.TP || {};
  g.TP.player = {
    playIn: playIn,
    destroy: function (v) {
      destroy((v && v._tp) || {});
    }
  };
})(window);
