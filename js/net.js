/* Find-Scene — rede e armazenamento local. Tudo roda no navegador, sem servidor próprio. */
(function () {
  var FS = (window.FindScene = window.FindScene || {});

  /* códigos: rate (limite), key (chave), needkey (falta chave), http, net, slow (demorou), wait (limite local) */
  FS.err = function (code, message) { var e = new Error(message || code); e.code = code; return e; };

  /* texto do erro no idioma atual */
  FS.errText = function (e) {
    var code = (e && e.code) || 'net';
    if (code === 'slow') code = 'net';
    if (code === 'wait') code = 'rate';
    return FS.t('err.' + code);
  };

  FS.fetchTimeout = function (url, opts, ms) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, ms || 15000) : null;
    var o = Object.assign({}, opts || {});
    if (ctl) o.signal = ctl.signal;
    return fetch(url, o).then(function (r) {
      if (timer) clearTimeout(timer);
      if (r.status === 429 || r.status === 402) throw FS.err('rate');
      if (r.status === 401 || r.status === 403) throw FS.err('key');
      if (!r.ok) throw FS.err('http', 'HTTP ' + r.status);
      return r;
    }, function (e) {
      if (timer) clearTimeout(timer);
      if (e && e.code) throw e;
      throw FS.err(e && e.name === 'AbortError' ? 'slow' : 'net');
    });
  };

  var memo = {};
  FS.getJson = function (url, opts, ms) {
    var key = url + (opts && opts.headers ? '|k' + JSON.stringify(opts.headers) : '');
    if (memo[key]) return Promise.resolve(memo[key]);
    return FS.fetchTimeout(url, opts, ms).then(function (r) { return r.json(); }).then(function (j) { memo[key] = j; return j; });
  };
  FS.clearMemo = function () { memo = {}; };

  FS.load = function (key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  };
  FS.save = function (key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  };
  FS.lsNum = function (k) { try { return Number(localStorage.getItem(k)) || 0; } catch (e) { return 0; } };
  FS.lsSetNum = function (k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* ignora */ } };
})();
