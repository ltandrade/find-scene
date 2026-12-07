/* Find-Scene — fontes gratuitas de fotos, frames, GIFs e vídeos, e download direto.
   Cada adaptador devolve itens no mesmo formato:
   { uid, source, kind: image|gif|video|film, title, thumb, full, preview?, fallback, w, h, page,
     creator, creatorUrl, license, licenseUrl }
   thumb = miniatura; full = arquivo para baixar; preview = versão animada para a prévia (GIF). */
(function () {
  var FS = (window.FindScene = window.FindScene || {});

  var TARGET_MIN = 8; /* se as consultas até agora deram menos que isso, tenta a próxima */

  function lic(name, version) {
    if (!name) return '';
    var s = String(name).toUpperCase();
    return version ? s + ' ' + version : s;
  }
  function num(v) { var n = Number(v); return isFinite(n) && n > 0 ? n : null; }

  var adapters = {};

  /* ---------- Openverse (fotos e GIFs) ---------- */
  function openverse(extension) {
    return function (q, ctx) {
      var u = new URL('https://api.openverse.org/v1/images/');
      u.searchParams.set('q', q);
      u.searchParams.set('page', String(ctx.page));
      u.searchParams.set('page_size', '20');
      if (ctx.horizontal) u.searchParams.set('aspect_ratio', 'wide');
      if (extension) u.searchParams.set('extension', extension);
      return FS.getJson(u.toString()).then(function (j) {
        return (j.results || []).map(function (r) {
          return {
            uid: 'ov:' + r.id, source: extension ? 'openversegif' : 'openverse', kind: extension ? 'gif' : 'image',
            title: r.title || q, thumb: r.thumbnail || r.url, full: r.url, preview: extension ? r.url : undefined, fallback: r.thumbnail || null,
            w: num(r.width), h: num(r.height),
            page: r.foreign_landing_url || r.detail_url, creator: r.creator || '', creatorUrl: r.creator_url || '',
            license: lic(r.license, r.license_version), licenseUrl: r.license_url || ''
          };
        });
      });
    };
  }
  adapters.openverse = openverse(null);
  adapters.openversegif = openverse('gif');

  /* ---------- Wikimedia Commons (fotos e vídeos) ---------- */
  function commons(filetype, kind, mimeRe) {
    return function (q, ctx) {
      var u = new URL('https://commons.wikimedia.org/w/api.php');
      var p = {
        action: 'query', format: 'json', origin: '*', generator: 'search', gsrnamespace: '6',
        gsrlimit: '24', gsroffset: String((ctx.page - 1) * 24),
        gsrsearch: q + ' filetype:' + filetype, prop: 'imageinfo',
        iiprop: 'url|size|mime|extmetadata', iiurlwidth: '960',
        iiextmetadatafilter: 'LicenseShortName|Artist|LicenseUrl'
      };
      Object.keys(p).forEach(function (k) { u.searchParams.set(k, p[k]); });
      return FS.getJson(u.toString()).then(function (j) {
        var pages = (j.query && j.query.pages) ? Object.keys(j.query.pages).map(function (k) { return j.query.pages[k]; }) : [];
        pages.sort(function (a, b) { return (a.index || 0) - (b.index || 0); });
        return pages.map(function (pg) {
          var info = pg.imageinfo && pg.imageinfo[0];
          if (!info || !mimeRe.test(info.mime || '')) return null;
          var md = info.extmetadata || {};
          var big = kind === 'image' && info.size && info.size > 25 * 1024 * 1024; /* originais enormes: baixa a versão grande reduzida */
          return {
            uid: 'wc:' + pg.pageid, source: kind === 'image' ? 'commons' : 'commonsvideo', kind: kind,
            title: String(pg.title || '').replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' '),
            thumb: info.thumburl || info.url, full: big ? (info.thumburl || info.url) : info.url, fallback: info.thumburl || null,
            w: num(info.width), h: num(info.height),
            page: info.descriptionurl, creator: FS.stripHtml(md.Artist && md.Artist.value), creatorUrl: '',
            license: (md.LicenseShortName && md.LicenseShortName.value) || '', licenseUrl: (md.LicenseUrl && md.LicenseUrl.value) || ''
          };
        }).filter(Boolean);
      });
    };
  }
  adapters.commons = commons('bitmap', 'image', /^image\/(jpeg|png|webp)$/);
  adapters.commonsvideo = commons('video', 'video', /^video\/(webm|mp4|ogg)$/);

  /* ---------- Internet Archive (filmes de domínio público; o quadro é a capa do filme) ---------- */
  adapters.archive = function (q, ctx) {
    var u = new URL('https://archive.org/advancedsearch.php');
    var clean = q.replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
    u.searchParams.set('q', '(' + clean + ') AND mediatype:(movies)');
    ['identifier', 'title', 'creator', 'year', 'licenseurl'].forEach(function (f) { u.searchParams.append('fl[]', f); });
    u.searchParams.append('sort[]', 'downloads desc');
    u.searchParams.set('rows', '24');
    u.searchParams.set('page', String(ctx.page));
    u.searchParams.set('output', 'json');
    return FS.getJson(u.toString()).then(function (j) {
      var docs = (j.response && j.response.docs) || [];
      return docs.map(function (d) {
        var img = 'https://archive.org/services/img/' + encodeURIComponent(d.identifier);
        var creator = Array.isArray(d.creator) ? d.creator.join(', ') : (d.creator || '');
        return {
          uid: 'ia:' + d.identifier, source: 'archive', kind: 'film',
          title: (Array.isArray(d.title) ? d.title[0] : d.title) || d.identifier,
          thumb: img, full: img, fallback: null, w: null, h: null,
          page: 'https://archive.org/details/' + encodeURIComponent(d.identifier),
          creator: creator + (d.year ? (creator ? ' · ' : '') + d.year : ''), creatorUrl: '',
          license: d.licenseurl ? 'CC' : FS.t('lic.film.pd'), licenseUrl: d.licenseurl || ''
        };
      });
    });
  };

  /* ---------- Pexels (fotos e vídeos; chave grátis) ---------- */
  adapters.pexels = function (q, ctx) {
    var u = new URL('https://api.pexels.com/v1/search');
    u.searchParams.set('query', q);
    u.searchParams.set('per_page', '24');
    u.searchParams.set('page', String(ctx.page));
    if (ctx.horizontal) u.searchParams.set('orientation', 'landscape');
    return FS.getJson(u.toString(), { headers: { Authorization: ctx.keys.pexels } }).then(function (j) {
      return (j.photos || []).map(function (p) {
        return {
          uid: 'px:' + p.id, source: 'pexels', kind: 'image', title: p.alt || q,
          thumb: p.src.large, full: p.src.large2x || p.src.original, fallback: p.src.large,
          w: p.width, h: p.height, page: p.url, creator: p.photographer || '', creatorUrl: p.photographer_url || '',
          license: 'Pexels License', licenseUrl: 'https://www.pexels.com/license/'
        };
      });
    });
  };

  /* o Pexels não manda título dos vídeos; o endereço da página traz um (…/video/titulo-do-video-123/) */
  function titleFromSlug(url) {
    var m = /\/video\/([^/]+?)-\d+\/?$/.exec(url || '');
    return m ? m[1].replace(/-/g, ' ') : '';
  }

  function pickPexelsFile(files) {
    var mp4 = (files || []).filter(function (f) { return f.file_type === 'video/mp4' && f.link; });
    if (!mp4.length) return null;
    var ok = mp4.filter(function (f) { return (f.width || 0) <= 1280; }).sort(function (a, b) { return (b.width || 0) - (a.width || 0); });
    return ok[0] || mp4.sort(function (a, b) { return (a.width || 0) - (b.width || 0); })[0];
  }

  adapters.pexelsvideo = function (q, ctx) {
    var u = new URL('https://api.pexels.com/videos/search');
    u.searchParams.set('query', q);
    u.searchParams.set('per_page', '24');
    u.searchParams.set('page', String(ctx.page));
    if (ctx.horizontal) u.searchParams.set('orientation', 'landscape');
    return FS.getJson(u.toString(), { headers: { Authorization: ctx.keys.pexels } }).then(function (j) {
      return (j.videos || []).map(function (v) {
        var f = pickPexelsFile(v.video_files);
        if (!f) return null;
        return {
          uid: 'pxv:' + v.id, source: 'pexelsvideo', kind: 'video', title: titleFromSlug(v.url) || q,
          thumb: v.image, full: f.link, fallback: v.image, w: v.width, h: v.height,
          page: v.url, creator: (v.user && v.user.name) || '', creatorUrl: (v.user && v.user.url) || '',
          license: 'Pexels License', licenseUrl: 'https://www.pexels.com/license/'
        };
      }).filter(Boolean);
    });
  };

  /* ---------- Pixabay (fotos e vídeos; chave grátis) ---------- */
  adapters.pixabay = function (q, ctx) {
    var u = new URL('https://pixabay.com/api/');
    u.searchParams.set('key', ctx.keys.pixabay);
    u.searchParams.set('q', q.slice(0, 100));
    u.searchParams.set('image_type', 'photo');
    u.searchParams.set('per_page', '24');
    u.searchParams.set('page', String(ctx.page));
    u.searchParams.set('safesearch', 'true');
    if (ctx.horizontal) u.searchParams.set('orientation', 'horizontal');
    return FS.getJson(u.toString()).then(function (j) {
      return (j.hits || []).map(function (p) {
        return {
          uid: 'pb:' + p.id, source: 'pixabay', kind: 'image', title: p.tags || q,
          thumb: p.webformatURL, full: p.largeImageURL || p.webformatURL, fallback: p.webformatURL,
          w: p.imageWidth, h: p.imageHeight, page: p.pageURL, creator: p.user || '',
          creatorUrl: p.user ? 'https://pixabay.com/users/' + encodeURIComponent(p.user) + '-' + p.user_id + '/' : '',
          license: 'Pixabay License', licenseUrl: 'https://pixabay.com/service/license-summary/'
        };
      });
    });
  };

  adapters.pixabayvideo = function (q, ctx) {
    var u = new URL('https://pixabay.com/api/videos/');
    u.searchParams.set('key', ctx.keys.pixabay);
    u.searchParams.set('q', q.slice(0, 100));
    u.searchParams.set('per_page', '24');
    u.searchParams.set('page', String(ctx.page));
    u.searchParams.set('safesearch', 'true');
    return FS.getJson(u.toString()).then(function (j) {
      return (j.hits || []).map(function (p) {
        var v = p.videos || {};
        var f = v.medium || v.large || v.small || v.tiny;
        if (!f || !f.url) return null;
        var thumb = f.thumbnail || (p.picture_id ? 'https://i.vimeocdn.com/video/' + p.picture_id + '_640x360.jpg' : '');
        return {
          uid: 'pbv:' + p.id, source: 'pixabayvideo', kind: 'video', title: p.tags || q,
          thumb: thumb, full: f.url, fallback: thumb || null, w: num(f.width), h: num(f.height),
          page: p.pageURL, creator: p.user || '',
          creatorUrl: p.user ? 'https://pixabay.com/users/' + encodeURIComponent(p.user) + '-' + p.user_id + '/' : '',
          license: 'Pixabay License', licenseUrl: 'https://pixabay.com/service/license-summary/'
        };
      }).filter(Boolean);
    });
  };

  /* ---------- Giphy e Tenor (GIFs; chave grátis) ---------- */
  adapters.giphy = function (q, ctx) {
    var u = new URL('https://api.giphy.com/v1/gifs/search');
    u.searchParams.set('api_key', ctx.keys.giphy);
    u.searchParams.set('q', q);
    u.searchParams.set('limit', '24');
    u.searchParams.set('offset', String((ctx.page - 1) * 24));
    u.searchParams.set('rating', 'pg-13');
    return FS.getJson(u.toString()).then(function (j) {
      return (j.data || []).map(function (g) {
        var im = g.images || {};
        var fw = im.fixed_width || {}, og = im.original || {};
        if (!og.url && !fw.url) return null;
        return {
          uid: 'gf:' + g.id, source: 'giphy', kind: 'gif', title: g.title || q,
          thumb: (im.fixed_width_still && im.fixed_width_still.url) || fw.url, preview: fw.url, full: og.url || fw.url, fallback: fw.url || null,
          w: num(og.width), h: num(og.height), page: g.url,
          creator: (g.user && (g.user.display_name || g.user.username)) || g.username || '', creatorUrl: (g.user && g.user.profile_url) || '',
          license: 'Giphy', licenseUrl: 'https://giphy.com/terms'
        };
      }).filter(Boolean);
    });
  };

  adapters.tenor = function (q, ctx) {
    var u = new URL('https://tenor.googleapis.com/v2/search');
    u.searchParams.set('q', q);
    u.searchParams.set('key', ctx.keys.tenor);
    u.searchParams.set('client_key', 'find-scene');
    u.searchParams.set('limit', '24');
    u.searchParams.set('pos', String((ctx.page - 1) * 24));
    u.searchParams.set('media_filter', 'gif,tinygif');
    u.searchParams.set('contentfilter', 'medium');
    return FS.getJson(u.toString()).then(function (j) {
      return (j.results || []).map(function (t) {
        var mf = t.media_formats || {};
        var gif = mf.gif || {}, tiny = mf.tinygif || {};
        if (!gif.url && !tiny.url) return null;
        var dims = gif.dims || tiny.dims || [];
        return {
          uid: 'tn:' + t.id, source: 'tenor', kind: 'gif', title: t.content_description || t.title || q,
          thumb: tiny.url || gif.url, preview: tiny.url || gif.url, full: gif.url || tiny.url, fallback: tiny.url || null,
          w: num(dims[0]), h: num(dims[1]), page: t.itemurl || '', creator: '', creatorUrl: '',
          license: 'Tenor', licenseUrl: 'https://tenor.com/legal-terms'
        };
      }).filter(Boolean);
    });
  };

  function wordCount(q) { return String(q).trim().split(/\s+/).length; }

  /* Busca numa fonte tentando as consultas até juntar resultados suficientes (termos das IAs primeiro).
     Se a consulta rendeu quase nada (menos de 3), a próxima é a mais curta que sobrou: os bancos abertos
     casam palavras literalmente e têm poucas etiquetas, então termos curtos acham mais.
     O Openverse anônimo tem limite de uso, então usa no máximo 3 chamadas por busca. */
  FS.searchSource = function (sourceId, ctx) {
    var def = FS.sourceDef(sourceId);
    var adapter = adapters[sourceId];
    if (!def || !adapter) return Promise.reject(FS.err('http', 'fonte desconhecida'));
    var queries = (def.kind === 'motion' ? ctx.motionQueries : ctx.queries) || [];
    if (!queries.length) return Promise.resolve({ items: [], used: '' });
    if (def.needsKey && !(ctx.keys && ctx.keys[FS.keyOf(def)])) return Promise.reject(FS.err('needkey'));
    var maxCalls = /^openverse/.test(sourceId) ? 3 : 4;
    var remaining = queries.slice();
    var acc = [];
    var used = '';
    var calls = 0;
    function pick(lastCount) {
      if (!remaining.length) return null;
      var k = 0;
      if (lastCount !== null && lastCount < 3) {
        remaining.forEach(function (q, j) { if (wordCount(q) < wordCount(remaining[k])) k = j; });
      }
      return remaining.splice(k, 1)[0];
    }
    function next(lastCount) {
      var q = calls < maxCalls ? pick(lastCount) : null;
      if (q === null) return Promise.resolve({ items: acc, used: used });
      calls++;
      return adapter(q, ctx).then(function (items) {
        if (items.length && !used) used = q;
        acc = FS.mergeItems(acc, items);
        if (acc.length >= TARGET_MIN) return { items: acc, used: used };
        return next(items.length);
      });
    }
    return next(null);
  };

  /* ---------- download direto ---------- */
  function saveBlob(blob, name) {
    var a = document.createElement('a');
    var href = URL.createObjectURL(blob);
    a.href = href; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(href); }, 30000);
  }

  /* Tenta baixar o arquivo original; se o servidor bloquear (CORS), tenta a versão reduzida;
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

  /* ---------- links para outros sites (sem API aberta): consulta refinada pelas IAs ---------- */
  FS.externalLinks = function (o) {
    var motion = (o && o.motion) || 'camera movement';
    var film = (o && o.film) || motion;
    var m = encodeURIComponent(motion), f = encodeURIComponent(film);
    var dash = motion.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return [
      { label: 'Film-Grab', url: 'https://film-grab.com/?s=' + f },
      { label: 'Giphy', url: 'https://giphy.com/search/' + dash },
      { label: 'Tenor', url: 'https://tenor.com/search/' + dash + '-gifs' },
      { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=' + m },
      { label: 'Vimeo', url: 'https://vimeo.com/search?q=' + m },
      { label: 'Pinterest', url: 'https://www.pinterest.com/search/pins/?q=' + f },
      { label: 'Tumblr', url: 'https://www.tumblr.com/tagged/' + m },
      { label: 'Google', url: 'https://www.google.com/search?tbm=isch&q=' + f }
    ];
  };

  FS.filmLinks = function (title) {
    var name = FS.filmTitle(title);
    return {
      grab: 'https://film-grab.com/?s=' + encodeURIComponent(name),
      google: 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(title + ' film still')
    };
  };
})();
