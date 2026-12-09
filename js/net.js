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

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  FS.sleep = sleep;

  /* Film-Grab: um pedido de cada vez, com pausa entre eles (o site recusa rajadas). Tenta de novo uma vez se falhar. */
  FS.fgGap = 900;
  FS.fgRetry = 1800;
  var fgChain = Promise.resolve();
  var fgLast = 0;
  FS.fgJson = function (url) {
    function once() {
      var wait = Math.max(0, fgLast + FS.fgGap - Date.now());
      return sleep(wait).then(function () { fgLast = Date.now(); return FS.getJson(url, null, 20000); });
    }
    function run() {
      return once().catch(function (e) {
        if (e && (e.code === 'net' || e.code === 'slow')) return sleep(FS.fgRetry).then(once);
        throw e;
      });
    }
    var p = fgChain.then(run, run);
    fgChain = p.catch(function () { /* a fila segue */ });
    return p;
  };

  /* ---------- armazenamento local (preferências, fixados, itens do usuário) ---------- */
  FS.load = function (key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  };
  FS.save = function (key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  };
  FS.lsNum = function (k) { try { return Number(localStorage.getItem(k)) || 0; } catch (e) { return 0; } };
  FS.lsSetNum = function (k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* ignora */ } };

  /* ---------- chaves: ficam só na aba (sessionStorage) a menos que o usuário peça para lembrar ---------- */
  var SECRETS = 'findscene.secrets';
  var REMEMBER = 'findscene.remember';
  function area(name) { try { return window[name]; } catch (e) { return null; } }

  /* o usuário escolheu guardar as chaves neste navegador? */
  FS.remembering = function () {
    var ls = area('localStorage');
    try { return !!ls && ls.getItem(REMEMBER) === '1'; } catch (e) { return false; }
  };

  function readFrom(st) {
    try { var v = st && st.getItem(SECRETS); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }

  /* { keys: {tmdb, giphy, tenor, youtube}, ai: {claude, gemini, ...} } */
  FS.secretsLoad = function () {
    var st = area(FS.remembering() ? 'localStorage' : 'sessionStorage');
    var s = readFrom(st) || {};
    return { keys: Object.assign({}, s.keys), ai: Object.assign({}, s.ai) };
  };

  function hasAny(s) {
    return Object.keys(s.keys || {}).some(function (k) { return s.keys[k]; }) || Object.keys(s.ai || {}).some(function (k) { return s.ai[k]; });
  }

  /* grava as chaves no lugar escolhido e apaga a cópia do outro lugar */
  FS.secretsSave = function (secrets) {
    var keep = FS.remembering();
    var use = area(keep ? 'localStorage' : 'sessionStorage');
    var other = area(keep ? 'sessionStorage' : 'localStorage');
    try { if (other) other.removeItem(SECRETS); } catch (e) { /* ignora */ }
    try {
      if (!use) return false;
      if (hasAny(secrets)) use.setItem(SECRETS, JSON.stringify({ keys: secrets.keys, ai: secrets.ai }));
      else use.removeItem(SECRETS);
      return true;
    } catch (e) { return false; }
  };

  FS.setRemembering = function (on, secrets) {
    var ls = area('localStorage');
    try { if (ls) { if (on) ls.setItem(REMEMBER, '1'); else ls.removeItem(REMEMBER); } } catch (e) { /* ignora */ }
    FS.secretsSave(secrets || FS.secretsLoad());
  };

  /* versões antigas guardavam as chaves em claro no localStorage; move para o novo lugar e apaga as antigas */
  FS.migrateSecrets = function () {
    var ls = area('localStorage');
    if (!ls) return;
    try {
      var old = JSON.parse(ls.getItem('findscene.ai') || 'null');
      var oldKeys = JSON.parse(ls.getItem('findscene.keys') || 'null');
      var moved = { keys: {}, ai: {} };
      var found = false;
      if (old && old.keys) Object.keys(old.keys).forEach(function (k) { if (old.keys[k]) { moved.ai[k] = old.keys[k]; found = true; } });
      if (oldKeys) ['giphy', 'tenor'].forEach(function (k) { if (oldKeys[k]) { moved.keys[k] = oldKeys[k]; found = true; } });
      if (old && old.keys) { delete old.keys; ls.setItem('findscene.ai', JSON.stringify(old)); }
      ls.removeItem('findscene.keys');
      if (found) {
        var cur = FS.secretsLoad();
        FS.secretsSave({ keys: Object.assign({}, moved.keys, cur.keys), ai: Object.assign({}, moved.ai, cur.ai) });
      }
    } catch (e) { /* ignora */ }
  };

  FS.eraseSecrets = function () {
    ['localStorage', 'sessionStorage'].forEach(function (n) { try { var s = area(n); if (s) s.removeItem(SECRETS); } catch (e) { /* ignora */ } });
    FS.clearMemo();
  };

  /* apaga tudo que o Find-Scene guardou neste navegador (chaves, fixados, itens, preferências, idioma) */
  FS.eraseAll = function () {
    ['localStorage', 'sessionStorage'].forEach(function (n) {
      var s = area(n);
      if (!s) return;
      try {
        var del = [];
        for (var i = 0; i < s.length; i++) { var k = s.key(i); if (k && k.indexOf('findscene.') === 0) del.push(k); }
        del.forEach(function (k) { s.removeItem(k); });
      } catch (e) { /* ignora */ }
    });
    FS.clearMemo();
  };
})();
