/* Find-Scene — fontes de cenas de filmes e download direto.
   Frames: Film-Grab e TMDB. GIFs: Giphy, Tenor e clipes curtos do Dailymotion. Vídeos de movimento: Dailymotion e YouTube.
   Cada fonte devolve itens no mesmo formato:
   { uid, source, kind: image|gif|video|embed, title, thumb, full, preview?, embed?, fallback, w, h, page,
     creator, creatorUrl, license, licenseUrl }
   thumb = miniatura; full = arquivo para baixar; preview = versão animada (GIF); embed = endereço do player (vídeos sem arquivo). */
(function () {
  var FS = (window.FindScene = window.FindScene || {});

  var TARGET_MIN = 8;      /* se as consultas até agora deram menos que isso, tenta a próxima */
  var FILMS_PER_PAGE = 6;  /* filmes por página no Film-Grab e no TMDB */
  var STRICT = { dailymotion: 1, dmclips: 1, youtube: 1 }; /* vídeos: o título precisa citar a técnica */
  var FG = 'https://film-grab.com/wp-json/wp/v2/';

  function num(v) { var n = Number(v); return isFinite(n) && n > 0 ? n : null; }
  function enc(s) { return encodeURIComponent(s); }

  /* ---------- lista de filmes do Film-Grab ---------- */
  var fgIds = {}; /* título -> id já descoberto nesta sessão */

  function fgPostList(url) {
    return FS.fgJson(url).then(function (j) {
      return (Array.isArray(j) ? j : []).map(function (p) {
        return { id: p.id, t: FS.stripHtml(p.title && p.title.rendered), link: p.link };
      });
    }).catch(function () { return []; });
  }

  /* Acha o filme no Film-Grab: primeiro na lista própria (já traz o id), depois pela busca do site (só título igual). */
  function fgResolve(film) {
    if (film.id) return Promise.resolve(film);
    var k = FS.filmKey(film.t);
    var known = (FS.FILMS || []).filter(function (f) { return FS.filmKey(f.t) === k; })[0];
    if (known) return Promise.resolve(Object.assign({}, film, { id: known.id, y: film.y || known.y }));
    if (fgIds[k]) return Promise.resolve(Object.assign({}, film, { id: fgIds[k] }));
    return fgPostList(FG + 'posts?per_page=8&_fields=id,title,link&search=' + enc(film.t)).then(function (list) {
      var hit = list.filter(function (p) { return FS.filmKey(p.t) === k; })[0];
      if (!hit) return null;
      fgIds[k] = hit.id;
      return Object.assign({}, film, { id: hit.id });
    });
  }

  function mixFilms(lists) {
    var out = [], seen = {}, i = 0, more = true;
    while (more) {
      more = false;
      lists.forEach(function (l) {
        if (!l || i >= l.length) return;
        more = true;
        var f = l[i], k = FS.filmKey(f.t);
        if (k && !seen[k]) { seen[k] = true; out.push(f); }
      });
      i++;
    }
    return out;
  }

  /* Filmes achados pelas etiquetas, pelos termos das IAs e pelo texto livre (só quando a lista própria não basta). */
  function fgDiscover(ctx) {
    var jobs = [];
    (ctx.tags || []).slice(0, 2).forEach(function (name) {
      var id = FS.FG_TAGS && FS.FG_TAGS[name];
      if (id) jobs.push(function () { return fgPostList(FG + 'posts?per_page=12&_fields=id,title,link&tags=' + id); });
    });
    var terms = (ctx.terms || []).concat(ctx.text ? [ctx.text] : []).slice(0, 3);
    terms.forEach(function (term) {
      jobs.push(function () { return fgPostList(FG + 'posts?per_page=10&_fields=id,title,link&search=' + enc(term)); });
      jobs.push(function () {
        return FS.fgJson(FG + 'categories?per_page=3&_fields=id,name,count&search=' + enc(term)).then(function (cats) {
          var k = FS.filmKey(term);
          var cat = (Array.isArray(cats) ? cats : []).filter(function (c) { var n = FS.filmKey(FS.stripHtml(c.name)); return c.count > 0 && (n === k || n.indexOf(k) !== -1 || k.indexOf(n) !== -1); })[0];
          return cat ? fgPostList(FG + 'posts?per_page=12&_fields=id,title,link&categories=' + cat.id) : [];
        }).catch(function () { return []; });
      });
    });
    var acc = [];
    return jobs.reduce(function (p, job) {
      return p.then(function () { return job().then(function (list) { acc.push(list.map(function (x) { return { t: x.t, id: x.id }; })); }); });
    }, Promise.resolve()).then(function () { return mixFilms(acc); });
  }

  /* a lista de filmes é montada uma vez por busca (ctx.st é compartilhado entre as páginas) */
  function fgFilmList(ctx) {
    var st = ctx.st = ctx.st || {};
    if (st.fgList) return st.fgList;
    var local = mixFilms([(ctx.films || []).map(function (t) { return { t: t }; }), ctx.catalog || []]);
    var p = local.length >= 12 ? Promise.resolve(local) : fgDiscover(ctx).then(function (found) { return mixFilms([local, found]); });
    st.fgList = p;
    return p;
  }

  function fgItems(post, K, round, fallbackTitle, fallbackYear) {
    var html = post.content && post.content.rendered;
    var frames = FS.fgParseFrames(html);
    if (!frames.length) return [];
    var meta = FS.fgParseMeta(html);
    var name = FS.stripHtml(post.title && post.title.rendered) || fallbackTitle;
    var year = meta.year || fallbackYear;
    var title = name + (year && name.indexOf(String(year)) === -1 ? ' (' + year + ')' : '');
    var creator = [meta.director, meta.dp].filter(Boolean).join(' · ');
    var order = FS.spreadOrder(frames.length, post.id);
    return order.slice(round * K, round * K + K).map(function (i) {
      var f = frames[i];
      return {
        uid: 'fg:' + post.id + ':' + i, source: 'filmgrab', kind: 'image', title: title,
        thumb: f.thumb, full: f.full, fallback: f.thumb === f.full ? null : f.thumb, w: null, h: null,
        page: post.link, creator: creator, creatorUrl: '', license: FS.t('lic.film'), licenseUrl: ''
      };
    });
  }

  var pipelines = {};

  pipelines.filmgrab = function (ctx, emit) {
    return fgFilmList(ctx).then(function (list) {
      if (!list.length) return { items: [], used: '' };
      var pages = Math.max(1, Math.ceil(list.length / FILMS_PER_PAGE));
      var pg = ctx.page - 1;
      var round = Math.floor(pg / pages);
      var slice = list.slice((pg % pages) * FILMS_PER_PAGE, (pg % pages) * FILMS_PER_PAGE + FILMS_PER_PAGE);
      var K = Math.min(10, Math.max(4, Math.ceil(24 / Math.max(1, slice.length))));
      var acc = [], names = [], failure = null;
      var groups = [];
      for (var i = 0; i < slice.length; i += 3) groups.push(slice.slice(i, i + 3));
      return groups.reduce(function (p, group) {
        return p.then(function () {
          return Promise.all(group.map(fgResolve)).then(function (resolved) {
            var films = resolved.filter(Boolean);
            if (!films.length) return null;
            var url = FG + 'posts?per_page=' + films.length + '&_fields=id,title,link,content&include=' + films.map(function (f) { return f.id; }).join(',');
            return FS.fgJson(url).then(function (posts) {
              var batch = [];
              (Array.isArray(posts) ? posts : []).forEach(function (post) {
                var f = films.filter(function (x) { return x.id === post.id; })[0] || {};
                var its = fgItems(post, K, round, f.t || '', f.y);
                if (its.length) names.push(FS.stripHtml(post.title && post.title.rendered));
                batch = batch.concat(its);
              });
              acc = FS.mergeItems(acc, batch);
              if (batch.length) emit(batch);
            });
          }).catch(function (e) { failure = failure || e; }); /* um lote que falha não derruba os outros */
        });
      }, Promise.resolve()).then(function () {
        if (!acc.length && failure) throw failure;
        return { items: acc, used: names.slice(0, 4).join(', ') };
      });
    });
  };

  /* ---------- TMDB (frames; chave grátis): "backdrops" são quadros e cartazes sem texto dos filmes ---------- */
  function tmdbGet(path, ctx, params) {
    var key = ctx.keys.tmdb;
    var u = new URL('https://api.themoviedb.org/3/' + path);
    Object.keys(params || {}).forEach(function (k) { u.searchParams.set(k, params[k]); });
    var opts = null;
    if (key.length > 40) opts = { headers: { Authorization: 'Bearer ' + key } }; /* token v4 */
    else u.searchParams.set('api_key', key);
    return FS.getJson(u.toString(), opts);
  }

  pipelines.tmdb = function (ctx, emit) {
    var titles = mixFilms([(ctx.films || []).map(function (t) { return { t: t }; }), ctx.catalog || []]).map(function (f) { return { t: f.t, y: f.y }; });
    if (!titles.length && ctx.text) titles = [{ t: ctx.text }];
    if (!titles.length) return Promise.resolve({ items: [], used: '' });
    var pages = Math.max(1, Math.ceil(titles.length / FILMS_PER_PAGE));
    var pg = ctx.page - 1;
    var round = Math.floor(pg / pages);
    var slice = titles.slice((pg % pages) * FILMS_PER_PAGE, (pg % pages) * FILMS_PER_PAGE + FILMS_PER_PAGE);
    var K = Math.min(10, Math.max(4, Math.ceil(24 / Math.max(1, slice.length))));
    var acc = [], names = [];
    return Promise.all(slice.map(function (f) {
      var p1 = { query: f.t, include_adult: 'false' };
      if (f.y) p1.year = String(f.y);
      return tmdbGet('search/movie', ctx, p1).then(function (s) {
        var k = FS.filmKey(f.t);
        var list = (s && s.results) || [];
        var m = list.filter(function (r) { return FS.filmKey(r.title) === k || FS.filmKey(r.original_title) === k; })[0] || (list.length && !f.y ? null : list[0]);
        if (!m) return [];
        return tmdbGet('movie/' + m.id + '/images', ctx, { include_image_language: 'null' }).then(function (im) {
          var back = ((im && im.backdrops) || []).filter(function (b) { return b.file_path; });
          if (!back.length) return [];
          names.push(m.title);
          var year = (m.release_date || '').slice(0, 4);
          var title = m.title + (year ? ' (' + year + ')' : '');
          var order = FS.spreadOrder(back.length, m.id);
          var its = order.slice(round * K, round * K + K).map(function (i) {
            var b = back[i];
            return {
              uid: 'tm:' + m.id + ':' + b.file_path, source: 'tmdb', kind: 'image', title: title,
              thumb: 'https://image.tmdb.org/t/p/w780' + b.file_path, full: 'https://image.tmdb.org/t/p/original' + b.file_path,
              fallback: 'https://image.tmdb.org/t/p/w1280' + b.file_path, w: num(b.width), h: num(b.height),
              page: 'https://www.themoviedb.org/movie/' + m.id, creator: '', creatorUrl: '', license: 'TMDB', licenseUrl: 'https://www.themoviedb.org/terms-of-use'
            };
          });
          acc = FS.mergeItems(acc, its);
          emit(its);
          return its;
        });
      }).catch(function (e) { if (e && (e.code === 'key' || e.code === 'rate')) throw e; return []; });
    })).then(function () { return { items: acc, used: names.slice(0, 4).join(', ') }; });
  };

  /* ---------- consultas por texto (GIFs e vídeos): cada adaptador devolve itens de UMA consulta ---------- */
  var adapters = {};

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

  /* Dailymotion: sem chave. Os vídeos abrem no player deles (não há arquivo para baixar). */
  function dailymotion(source, maxSeconds) {
    return function (q, ctx) {
      var u = new URL('https://api.dailymotion.com/videos');
      u.searchParams.set('search', q);
      u.searchParams.set('fields', 'id,title,thumbnail_360_url,duration,url,owner.screenname');
      u.searchParams.set('limit', '30');
      u.searchParams.set('page', String(ctx.page));
      u.searchParams.set('sort', 'relevance');
      u.searchParams.set('family_filter', 'true');
      return FS.getJson(u.toString()).then(function (j) {
        return (j.list || []).filter(function (v) {
          return v.thumbnail_360_url && (!maxSeconds || (v.duration > 0 && v.duration <= maxSeconds));
        }).map(function (v) {
          return {
            uid: 'dm:' + v.id, source: source, kind: 'embed', title: FS.stripHtml(v.title) || q,
            thumb: v.thumbnail_360_url, full: v.url, embed: 'https://www.dailymotion.com/embed/video/' + enc(v.id) + '?autoplay=1&mute=1', fallback: null,
            w: 640, h: 360, page: v.url, creator: v['owner.screenname'] || '', creatorUrl: '', license: 'Dailymotion', licenseUrl: 'https://www.dailymotion.com/legal/terms',
            seconds: v.duration
          };
        });
      });
    };
  }
  adapters.dailymotion = dailymotion('dailymotion', 0);
  adapters.dmclips = dailymotion('dmclips', 30);

  /* YouTube Data API (chave grátis). A paginação usa um código que a resposta anterior devolve. */
  adapters.youtube = function (q, ctx) {
    ctx.st = ctx.st || {};
    var tokens = ctx.st.ytTokens = ctx.st.ytTokens || {};
    if (ctx.page > 1 && !tokens[q]) return Promise.resolve([]);
    var u = new URL('https://www.googleapis.com/youtube/v3/search');
    u.searchParams.set('part', 'snippet');
    u.searchParams.set('type', 'video');
    u.searchParams.set('maxResults', '24');
    u.searchParams.set('videoEmbeddable', 'true');
    u.searchParams.set('safeSearch', 'moderate');
    u.searchParams.set('q', q);
    u.searchParams.set('key', ctx.keys.youtube);
    if (ctx.page > 1) u.searchParams.set('pageToken', tokens[q]);
    return FS.getJson(u.toString()).then(function (j) {
      tokens[q] = j.nextPageToken || '';
      return (j.items || []).filter(function (v) { return v.id && v.id.videoId && v.snippet; }).map(function (v) {
        var th = v.snippet.thumbnails || {};
        var img = (th.medium || th.high || th.default || {}).url;
        return {
          uid: 'yt:' + v.id.videoId, source: 'youtube', kind: 'embed', title: FS.stripHtml(v.snippet.title) || q,
          thumb: img, full: 'https://www.youtube.com/watch?v=' + enc(v.id.videoId), embed: 'https://www.youtube-nocookie.com/embed/' + enc(v.id.videoId) + '?autoplay=1&mute=1',
          fallback: null, w: 640, h: 360, page: 'https://www.youtube.com/watch?v=' + enc(v.id.videoId),
          creator: v.snippet.channelTitle || '', creatorUrl: v.snippet.channelId ? 'https://www.youtube.com/channel/' + v.snippet.channelId : '',
          license: 'YouTube', licenseUrl: 'https://www.youtube.com/t/terms'
        };
      }).filter(function (it) { return it.thumb; });
    });
  };

  function wordCount(q) { return String(q).trim().split(/\s+/).length; }

  /* Vídeos e GIFs: quem cita a técnica no título vai primeiro. Nos vídeos, só ficam os que citam: é melhor
     poucos resultados certos que muitos errados (a busca segue para a consulta seguinte e há os atalhos externos). */
  function rankByTitle(items, ctx, strict) {
    var lists = ctx.must || [];
    if (!lists.length) return items;
    var yes = items.filter(function (it) { return FS.titleHas(it.title, lists); });
    if (strict) return yes;
    return yes.concat(items.filter(function (it) { return yes.indexOf(it) === -1; }));
  }

  /* Busca numa fonte. Os termos das IAs vêm primeiro; se o resultado for pouco, tenta o próximo (o mais curto, se quase nada voltou).
     emit(itens) entrega resultados assim que chegam; a promessa traz o total. */
  FS.searchSource = function (sourceId, ctx, emit) {
    emit = emit || function () {};
    var def = FS.sourceDef(sourceId);
    if (!def) return Promise.reject(FS.err('http', 'fonte desconhecida'));
    if (def.needsKey && !(ctx.keys && ctx.keys[FS.keyOf(def)])) return Promise.reject(FS.err('needkey'));
    if (pipelines[sourceId]) return pipelines[sourceId](ctx, emit);
    var adapter = adapters[sourceId];
    if (!adapter) return Promise.reject(FS.err('http', 'fonte desconhecida'));
    var queries = ctx.queries || [];
    if (!queries.length) return Promise.resolve({ items: [], used: '' });
    var remaining = queries.slice();
    var acc = [], used = '', calls = 0, maxCalls = 4;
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
        var ranked = rankByTitle(items, ctx, !!STRICT[sourceId]);
        if (ranked.length && !used) used = q;
        var fresh = FS.mergeItems(acc, ranked).slice(acc.length);
        acc = acc.concat(fresh);
        if (fresh.length) emit(fresh);
        if (acc.length >= TARGET_MIN) return { items: acc, used: used };
        return next(ranked.length);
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
     Vídeos incorporados (Dailymotion, YouTube) não têm arquivo: devolve o link da página.
     Resolve { status: 'ok' } ou { status: 'link', url } ou { status: 'fail' }. */
  FS.download = function (item) {
    if (item.kind === 'embed') return Promise.resolve(item.page ? { status: 'link', url: item.page } : { status: 'fail' });
    var urls = [item.full, item.fallback].filter(function (u, i, a) { return u && a.indexOf(u) === i; });
    function tryAt(i) {
      if (i >= urls.length) {
        var target = urls[0] || item.page;
        return Promise.resolve(target ? { status: 'link', url: target } : { status: 'fail' });
      }
      return fetch(urls[i], { mode: 'cors', referrerPolicy: 'no-referrer' }).then(function (r) {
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

  /* ---------- "Procurar também em": sites sem API aberta, com a consulta já refinada ---------- */
  /* Endereço do Eyecandy (eyecannndy.com) para o filtro escolhido. O site não deixa outras páginas
     mostrarem os GIFs dele, então o Find-Scene só leva você até a técnica certa. */
  FS.eyeSlug = function (tab, sel) {
    sel = sel || {};
    var order = tab === 'moves' ? ['move', 'angle', 'shot'] : tab === 'gifs' ? ['cut'] : [];
    for (var i = 0; i < order.length; i++) {
      var it = FS.item(order[i], sel[order[i]]);
      if (it && it.ey) return it.ey;
    }
    return tab === 'gifs' ? 'transition' : '';
  };

  FS.externalLinks = function (tab, o) {
    var motion = (o && o.motion) || '';
    var film = (o && o.film) || motion;
    var m = enc(motion || film || 'film'), f = enc(film || 'film');
    var dash = String(motion || film || 'film').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    var slug = FS.eyeSlug(tab, o && o.sel);
    var eye = { label: 'Eyecandy', url: 'https://eyecannndy.com/' + (slug ? 'technique/' + slug : '') };
    if (tab === 'frames') {
      return [
        { label: 'Film-Grab', url: 'https://film-grab.com/?s=' + f },
        { label: 'Movie-Screencaps', url: 'https://movie-screencaps.com/?s=' + f },
        { label: 'Shot.Cafe', url: 'https://shot.cafe/' },
        { label: 'Pinterest', url: 'https://www.pinterest.com/search/pins/?q=' + f + '%20film%20still' },
        { label: 'Google', url: 'https://www.google.com/search?tbm=isch&q=' + f + '%20film%20still' }
      ];
    }
    if (tab === 'gifs') {
      return [
        eye,
        { label: 'Giphy', url: 'https://giphy.com/search/' + dash },
        { label: 'Tenor', url: 'https://tenor.com/search/' + dash + '-gifs' },
        { label: 'Motionographer', url: 'https://motionographer.com/?s=' + m },
        { label: 'Dribbble', url: 'https://dribbble.com/search/' + dash },
        { label: 'Behance', url: 'https://www.behance.net/search/projects?search=' + m },
        { label: 'Reddit r/transitions', url: 'https://www.reddit.com/r/transitions/search/?restrict_sr=1&q=' + m },
        { label: 'Google GIFs', url: 'https://www.google.com/search?tbm=isch&tbs=itp:animated&q=' + m + '%20movie%20scene' }
      ];
    }
    return [
      eye,
      { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=' + m + '%20movie%20scene' },
      { label: 'Vimeo', url: 'https://vimeo.com/search?q=' + m },
      { label: 'Motionographer', url: 'https://motionographer.com/?s=' + m },
      { label: 'Dailymotion', url: 'https://www.dailymotion.com/search/' + m + '/videos' },
      { label: 'Pinterest', url: 'https://www.pinterest.com/search/pins/?q=' + m + '%20film' },
      { label: 'Google', url: 'https://www.google.com/search?tbm=vid&q=' + m + '%20movie%20scene' }
    ];
  };

  FS.filmLinks = function (title) {
    var name = FS.filmTitle(title);
    return {
      grab: 'https://film-grab.com/?s=' + enc(name),
      google: 'https://www.google.com/search?tbm=isch&q=' + enc(title + ' film still')
    };
  };
})();
