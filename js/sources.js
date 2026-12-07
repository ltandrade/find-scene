/* Find-Scene — fontes de imagem (todas gratuitas), IA pública e download.
   Tudo roda no navegador: nenhum servidor próprio, nenhuma chave embutida. */
(function () {
  var FS = (window.FindScene = window.FindScene || {});

  var PER_PAGE = 24;
  var TARGET_MIN = 8; /* se uma consulta der menos que isso, relaxa os termos */
  var AI_IMAGE_GAP_MS = 45000; /* limite anônimo do Pollinations: 1 imagem a cada 45 s */
  var AI_TEXT_GAP_MS = 30000; /* e 1 texto a cada 30 s */

  /* ---------- utilidades ---------- */
  function err(code, message) { var e = new Error(message); e.code = code; return e; }

  var memo = {};
  function getJson(url, opts, ms) {
    var key = url + (opts && opts.headers ? '|k' : '');
    if (memo[key]) return Promise.resolve(memo[key]);
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, ms || 15000) : null;
    var o = Object.assign({}, opts || {});
    if (ctl) o.signal = ctl.signal;
    return fetch(url, o).then(function (r) {
      if (timer) clearTimeout(timer);
      if (r.status === 429) throw err('rate', 'limite de uso do serviço gratuito atingido; tente de novo em alguns minutos');
      if (r.status === 401 || r.status === 403) throw err('key', 'chave recusada pelo serviço');
      if (!r.ok) throw err('http', 'o serviço respondeu com erro ' + r.status);
      return r.json();
    }).then(function (j) { memo[key] = j; return j; }, function (e) {
      if (timer) clearTimeout(timer);
      if (e && e.code) throw e;
      throw err('net', 'não consegui falar com o serviço (rede, bloqueio ou tempo esgotado)');
    });
  }

  function lic(name, version) {
    if (!name) return '';
    var s = String(name).toUpperCase();
    return version ? s + ' ' + version : s;
  }

  /* ---------- adaptadores ---------- */
  var adapters = {};

  adapters.openverse = function (q, ctx) {
    var u = new URL('https://api.openverse.org/v1/images/');
    u.searchParams.set('q', q);
    u.searchParams.set('page', String(ctx.page));
    u.searchParams.set('page_size', String(PER_PAGE));
    if (ctx.horizontal) u.searchParams.set('aspect_ratio', 'wide');
    return getJson(u.toString()).then(function (j) {
      return (j.results || []).map(function (r) {
        return {
          uid: 'ov:' + r.id, source: 'openverse', title: r.title || q,
          thumb: r.thumbnail || r.url, full: r.url, fallback: r.thumbnail || null,
          w: r.width || null, h: r.height || null,
          page: r.foreign_landing_url || r.detail_url, creator: r.creator || '', creatorUrl: r.creator_url || '',
          license: lic(r.license, r.license_version), licenseUrl: r.license_url || ''
        };
      });
    });
  };

  adapters.commons = function (q, ctx) {
    var u = new URL('https://commons.wikimedia.org/w/api.php');
    var p = {
      action: 'query', format: 'json', origin: '*', generator: 'search', gsrnamespace: '6',
      gsrlimit: String(PER_PAGE), gsroffset: String((ctx.page - 1) * PER_PAGE),
      gsrsearch: q + ' filetype:bitmap', prop: 'imageinfo',
      iiprop: 'url|size|mime|extmetadata', iiurlwidth: '960',
      iiextmetadatafilter: 'LicenseShortName|Artist|LicenseUrl'
    };
    Object.keys(p).forEach(function (k) { u.searchParams.set(k, p[k]); });
    return getJson(u.toString()).then(function (j) {
      var pages = (j.query && j.query.pages) ? Object.keys(j.query.pages).map(function (k) { return j.query.pages[k]; }) : [];
      pages.sort(function (a, b) { return (a.index || 0) - (b.index || 0); });
      return pages.map(function (pg) {
        var info = pg.imageinfo && pg.imageinfo[0];
        if (!info || !/^image\/(jpeg|png|webp)$/.test(info.mime || '')) return null;
        var md = info.extmetadata || {};
        var big = info.size && info.size > 25 * 1024 * 1024; /* originais enormes: baixa a versão grande redimensionada */
        return {
          uid: 'wc:' + pg.pageid, source: 'commons',
          title: String(pg.title || '').replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' '),
          thumb: info.thumburl || info.url, full: big ? (info.thumburl || info.url) : info.url, fallback: info.thumburl || null,
          w: info.width || null, h: info.height || null,
          page: info.descriptionurl, creator: FS.stripHtml(md.Artist && md.Artist.value), creatorUrl: '',
          license: (md.LicenseShortName && md.LicenseShortName.value) || '', licenseUrl: (md.LicenseUrl && md.LicenseUrl.value) || ''
        };
      }).filter(Boolean);
    });
  };

  adapters.pexels = function (q, ctx) {
    if (!ctx.keys.pexels) return Promise.reject(err('key', 'cole sua chave grátis do Pexels em "Chaves opcionais"'));
    var u = new URL('https://api.pexels.com/v1/search');
    u.searchParams.set('query', q);
    u.searchParams.set('per_page', String(PER_PAGE));
    u.searchParams.set('page', String(ctx.page));
    if (ctx.horizontal) u.searchParams.set('orientation', 'landscape');
    return getJson(u.toString(), { headers: { Authorization: ctx.keys.pexels } }).then(function (j) {
      return (j.photos || []).map(function (p) {
        return {
          uid: 'px:' + p.id, source: 'pexels', title: p.alt || q,
          thumb: p.src.large, full: p.src.large2x || p.src.original, fallback: p.src.large,
          w: p.width, h: p.height, page: p.url, creator: p.photographer || '', creatorUrl: p.photographer_url || '',
          license: 'Pexels License', licenseUrl: 'https://www.pexels.com/license/'
        };
      });
    });
  };

  adapters.pixabay = function (q, ctx) {
    if (!ctx.keys.pixabay) return Promise.reject(err('key', 'cole sua chave grátis do Pixabay em "Chaves opcionais"'));
    var u = new URL('https://pixabay.com/api/');
    u.searchParams.set('key', ctx.keys.pixabay);
    u.searchParams.set('q', q.slice(0, 100));
    u.searchParams.set('image_type', 'photo');
    u.searchParams.set('per_page', String(PER_PAGE));
    u.searchParams.set('page', String(ctx.page));
    u.searchParams.set('safesearch', 'true');
    if (ctx.horizontal) u.searchParams.set('orientation', 'horizontal');
    return getJson(u.toString()).then(function (j) {
      return (j.hits || []).map(function (p) {
        return {
          uid: 'pb:' + p.id, source: 'pixabay', title: p.tags || q,
          thumb: p.webformatURL, full: p.largeImageURL || p.webformatURL, fallback: p.webformatURL,
          w: p.imageWidth, h: p.imageHeight, page: p.pageURL, creator: p.user || '',
          creatorUrl: p.user ? 'https://pixabay.com/users/' + encodeURIComponent(p.user) + '-' + p.user_id + '/' : '',
          license: 'Pixabay License', licenseUrl: 'https://pixabay.com/service/license-summary/'
        };
      });
    });
  };

  /* Busca numa fonte relaxando a consulta até ter resultados suficientes (no máx. 3 chamadas). */
  FS.searchSource = function (sourceId, ctx) {
    var queries = FS.relax(FS.buildParts(ctx.sel, ctx.free), ctx.cinematic);
    if (!queries.length) return Promise.resolve({ items: [], used: '' });
    var adapter = adapters[sourceId];
    if (!adapter) return Promise.reject(err('http', 'fonte desconhecida'));
    var acc = [];
    var used = '';
    var i = 0;
    function next() {
      if (i >= queries.length || i >= 3) return Promise.resolve({ items: acc, used: used });
      var q = queries[i++];
      return adapter(q, ctx).then(function (items) {
        if (items.length) used = q;
        acc = FS.mergeItems(acc, items);
        if (acc.length >= TARGET_MIN) return { items: acc, used: used };
        return next();
      });
    }
    return next();
  };

  /* ---------- IA pública (Pollinations) ---------- */
  function lsGet(k) { try { return Number(localStorage.getItem(k)) || 0; } catch (e) { return 0; } }
  function lsSet(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* ignora */ } }

  FS.aiWaitMs = function () { return Math.max(0, lsGet('findscene.ai.img') + AI_IMAGE_GAP_MS - Date.now()); };
  FS.aiMarkImage = function () { lsSet('findscene.ai.img', Date.now()); };
  FS.aiTextWaitMs = function () { return Math.max(0, lsGet('findscene.ai.txt') + AI_TEXT_GAP_MS - Date.now()); };

  FS.aiImageUrl = function (prompt, size, seed) {
    return 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) +
      '?width=' + size.w + '&height=' + size.h + '&seed=' + seed + '&nologo=true&safe=true';
  };

  FS.aiItem = function (sel, free, ratio) {
    var size = FS.aiSize(ratio);
    var seed = Math.floor(Math.random() * 1e9);
    var prompt = FS.aiPrompt(sel, free);
    var url = FS.aiImageUrl(prompt, size, seed);
    return {
      uid: 'ai:' + seed, source: 'ia', title: free || 'Imagem gerada por IA',
      thumb: url, full: url, fallback: null, w: size.w, h: size.h, page: '', creator: 'Pollinations',
      creatorUrl: 'https://pollinations.ai', license: 'Gerada por IA', licenseUrl: '', prompt: prompt, ai: true
    };
  };

  /* IA de texto: entende o pedido em português, traduz e escolhe filtros. Se falhar, devolve null. */
  FS.aiInterpret = function (text) {
    if (FS.aiTextWaitMs() > 0) return Promise.resolve(null);
    lsSet('findscene.ai.txt', Date.now());
    var ids = FS.GROUPS.map(function (g) { return g.id + ': ' + g.items.map(function (i) { return i.id; }).join('|'); }).join('; ');
    var prompt = 'You help search film stills. Convert this request into JSON only, no explanation. ' +
      'Keys: query_en (short English search phrase of the subject, max 6 words, empty if none), and optionally ' + ids + '. ' +
      'Use only the listed ids, omit keys that do not apply. Request: ' + text;
    var url = 'https://text.pollinations.ai/' + encodeURIComponent(prompt);
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 12000) : null;
    return fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) return null;
      return r.text();
    }).then(function (t) {
      if (!t) return null;
      var m = /\{[\s\S]*\}/.exec(t);
      if (!m) return null;
      try { return FS.cleanInterpretation(JSON.parse(m[0])); } catch (e) { return null; }
    }).catch(function () { if (timer) clearTimeout(timer); return null; });
  };

  /* ---------- download direto ---------- */
  function saveBlob(blob, name) {
    var a = document.createElement('a');
    var href = URL.createObjectURL(blob);
    a.href = href; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(href); }, 30000);
  }

  /* Tenta baixar a imagem original; se o servidor bloquear (CORS), tenta a versão reduzida;
     se também falhar, devolve o link para o usuário abrir (um clique dele evita bloqueio de pop-up).
     Resolve { status: 'ok' } ou { status: 'link', url } ou { status: 'fail' }. */
  FS.download = function (item) {
    var urls = [item.full, item.fallback].filter(function (u, i, a) { return u && a.indexOf(u) === i; });
    function tryAt(i) {
      if (i >= urls.length) {
        var target = urls[0] || item.page;
        return Promise.resolve(target ? { status: 'link', url: target } : { status: 'fail' });
      }
      return fetch(urls[i], { mode: 'cors' }).then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        return r.blob();
      }).then(function (b) {
        if (!b || !b.size) throw new Error('vazio');
        saveBlob(b, FS.filename(item, b.type));
        return { status: 'ok' };
      }).catch(function () { return tryAt(i + 1); });
    }
    return tryAt(0);
  };

  /* ---------- armazenamento local ---------- */
  FS.load = function (key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  };
  FS.save = function (key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; }
  };

  /* Links para procurar GIFs/loops e referências de transição em sites gratuitos. */
  FS.externalLinks = function (q) {
    var s = encodeURIComponent((q || 'camera movement').trim());
    var dash = (q || 'camera movement').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return [
      { label: 'Giphy', url: 'https://giphy.com/search/' + dash },
      { label: 'Tenor', url: 'https://tenor.com/search/' + dash + '-gifs' },
      { label: 'Tumblr', url: 'https://www.tumblr.com/tagged/' + s },
      { label: 'Google Imagens', url: 'https://www.google.com/search?tbm=isch&q=' + s },
      { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=' + s }
    ];
  };
})();
