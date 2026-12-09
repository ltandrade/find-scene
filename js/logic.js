/* Find-Scene — lógica pura (sem DOM): ler o texto, escolher filmes, montar consultas e o plano das IAs, juntar respostas. */
(function () {
  var FS = (window.FindScene = window.FindScene || {});

  /* minúsculas, sem acento, sem pontuação (hífen vira espaço; mantém & para "p&b") */
  FS.norm = function (s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/-/g, ' ')
      .replace(/[^a-z0-9&\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  };

  /* Lê o texto livre (PT, EN ou ES) e liga os filtros da aba sozinho ("close contra-plongée neon").
     Devolve { sel: {grupo: id}, rest: texto que sobrou }. */
  FS.parseText = function (text, tabId) {
    var n = ' ' + FS.norm(text) + ' ';
    var sel = {};
    FS.groupsFor(tabId || 'frames').forEach(function (g) {
      var best = null;
      FS.itemsOf(g).forEach(function (it) {
        FS.keywords(g.id, it).forEach(function (kw) {
          var k = FS.norm(kw);
          if (!k) return;
          if (n.indexOf(' ' + k + ' ') !== -1 && (!best || k.length > best.k.length)) best = { id: it.id, k: k };
        });
      });
      if (best) {
        sel[g.id] = best.id;
        n = n.split(' ' + best.k + ' ').join('  ');
      }
    });
    return { sel: sel, rest: n.replace(/\s+/g, ' ').trim() };
  };

  /* ---------- cenas de filmes: lista própria de filmes por filtro (funciona sem IA) ---------- */

  /* peso de cada tipo de filtro ao escolher filmes da lista */
  var WEIGHT = { tone: 3, action: 3, people: 2, shot: 2, angle: 2, lens: 2 };

  /* Filmes da lista (FS.FILMS) que combinam com os filtros, do que mais combina ao que menos combina.
     Cada filme: { t: título, y: ano, tags: [ids de filtros], id: id do post no Film-Grab }. */
  function hash(s) {
    var h = 7;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000003;
    return h;
  }

  FS.pickFilms = function (sel, limit) {
    var films = FS.FILMS || [];
    var want = [];
    Object.keys(WEIGHT).forEach(function (g) { if (sel && sel[g]) want.push({ id: sel[g], w: WEIGHT[g] }); });
    if (!want.length) return [];
    var scored = [], rest = [];
    films.forEach(function (f, i) {
      var s = 0;
      want.forEach(function (w) { if (f.tags.indexOf(w.id) !== -1) s += w.w; });
      if (s > 0) scored.push({ f: f, s: s, i: i }); else rest.push(f);
    });
    scored.sort(function (a, b) { return b.s - a.s || a.i - b.i; });
    var out = scored.map(function (x) { return x.f; });
    /* poucos filmes combinam (o Film-Grab não descreve o plano de cada quadro): completa com filmes variados, em ordem que muda com o pedido */
    if (out.length < 12) {
      var key = want.map(function (w) { return w.id; }).join('+');
      rest.sort(function (a, b) { return hash(a.t + key) - hash(b.t + key); });
      out = out.concat(rest.slice(0, 12 - out.length));
    }
    return out.slice(0, limit || 60);
  };

  /* Palavras de cenário que viram etiquetas (tags) do Film-Grab. Só entram as que existem lá (FS.FG_TAGS). */
  FS.SCENE_WORDS = {
    rain: ['rain', 'chuva', 'chovendo', 'lluvia'], snow: ['snow', 'neve', 'nieve'], desert: ['desert', 'deserto', 'desierto'],
    forest: ['forest', 'floresta', 'bosque', 'mata'], night: ['night', 'noite', 'noche', 'noturno'], city: ['city', 'cidade', 'ciudad'],
    train: ['train', 'trem', 'tren'], beach: ['beach', 'praia', 'playa'], ocean: ['ocean', 'oceano', 'mar', 'sea'], mountain: ['mountain', 'montanha', 'montana'],
    party: ['party', 'festa', 'fiesta'], mirror: ['mirror', 'espelho', 'espejo'], window: ['window', 'janela', 'ventana'], dream: ['dream', 'sonho', 'sueno'],
    fire: ['fire', 'fogo', 'fuego'], fog: ['fog', 'neblina', 'nevoa', 'niebla'], storm: ['storm', 'tempestade', 'tormenta'], motorcycle: ['motorcycle', 'moto', 'motocicleta'],
    nightclub: ['nightclub', 'balada', 'boate', 'discoteca'], wedding: ['wedding', 'casamento', 'boda'], funeral: ['funeral', 'enterro', 'entierro'],
    rooftop: ['rooftop', 'telhado', 'terraco', 'azotea'], hospital: ['hospital'], church: ['church', 'igreja', 'iglesia'], prison: ['prison', 'prisao', 'carcel'],
    bridge: ['bridge', 'ponte', 'puente'], river: ['river', 'rio'], lake: ['lake', 'lago'], cemetery: ['cemetery', 'cemiterio', 'cementerio'], war: ['war', 'guerra'],
    space: ['space', 'espaco', 'espacio'], umbrella: ['umbrella', 'guarda chuva', 'paraguas'], bar: ['bar'], sunset: ['sunset', 'por do sol', 'atardecer']
  };

  function hasTag(name) { return !FS.FG_TAGS || !!FS.FG_TAGS[name]; }

  /* Etiquetas do Film-Grab para o pedido: as dos filtros ligados + palavras de cenário do texto livre. */
  FS.fgTags = function (sel, free) {
    var out = [];
    function add(t) { if (t && out.indexOf(t) === -1 && hasTag(t)) out.push(t); }
    ['tone', 'action', 'people', 'lens'].forEach(function (g) {
      var it = FS.item(g, sel && sel[g]);
      if (it && it.fg) it.fg.forEach(add);
      if (it && it.custom && it.en) add(String(it.en).toLowerCase().trim());
    });
    var n = ' ' + FS.norm(free) + ' ';
    Object.keys(FS.SCENE_WORDS).forEach(function (tag) {
      FS.SCENE_WORDS[tag].forEach(function (w) { if (n.indexOf(' ' + FS.norm(w) + ' ') !== -1) add(tag); });
    });
    return out;
  };

  /* ---------- GIFs e vídeos: consultas pela técnica ---------- */

  var STOP = { shot: 1, camera: 1, movie: 1, film: 1, scene: 1, transition: 1, the: 1, a: 1, of: 1, in: 1, to: 1, and: 1, effect: 1 };

  /* palavras que o título do vídeo precisa ter ("dolly zoom" -> dolly + zoom) */
  FS.mustTokens = function (term) {
    var toks = FS.norm(term).split(' ').filter(function (w) { return w && !STOP[w]; });
    return toks.length ? toks : FS.norm(term).split(' ').filter(Boolean);
  };

  var CONNECT = { and: 1, in: 1, the: 1, a: 1, of: 1, to: 1, n: 1, with: 1, shot: 1, effect: 1 };

  /* O título cita a técnica: as palavras de uma das listas aparecem juntas (em qualquer ordem, com no máximo
     uma palavra de ligação no meio). "Dolly Bindra @ Zoom Holi" não conta como "dolly zoom". Aceita plural com s. */
  FS.titleHas = function (title, lists) {
    if (!lists || !lists.length) return true;
    var words = FS.norm(title).split(' ').filter(Boolean);
    function isTok(w, t) { return w === t || w === t + 's'; }
    return lists.some(function (toks) {
      if (!toks.length) return false;
      if (toks.length === 1) return words.some(function (w) { return isTok(w, toks[0]); });
      for (var i = 0; i < words.length; i++) {
        for (var len = toks.length; len <= toks.length + 1 && i + len <= words.length; len++) {
          var win = words.slice(i, i + len), used = {}, hit = 0;
          toks.forEach(function (t) {
            for (var k = 0; k < win.length; k++) if (!used[k] && isTok(win[k], t)) { used[k] = true; hit++; break; }
          });
          if (hit !== toks.length) continue;
          var extra = win.filter(function (w, k) { return !used[k]; });
          if (extra.every(function (w) { return CONNECT[w]; })) return true;
        }
      }
      return false;
    });
  };

  function uniq(list, max) {
    var seen = {}, out = [];
    list.forEach(function (q) {
      q = String(q || '').replace(/\s+/g, ' ').trim();
      var k = FS.norm(q);
      if (k && !seen[k] && out.length < (max || 99)) { seen[k] = true; out.push(q); }
    });
    return out;
  }

  /* A palavra mais longa do texto (4 letras ou mais): costuma ser o assunto. */
  function keyWord(text) {
    var best = '';
    String(text || '').split(/\s+/).forEach(function (w) { if (w.length >= 4 && w.length > best.length) best = w; });
    return best;
  }

  /* Consultas para GIFs (transição) e vídeos (movimento): da mais específica à mais ampla. */
  FS.relaxMotion = function (tabId, sel, free) {
    var gid = tabId === 'gifs' ? 'cut' : 'move';
    var it = FS.item(gid, sel && sel[gid]);
    var term = it ? (it.mo || it.en) : '';
    var t = String(free || '').trim();
    var act = FS.item('action', sel && sel.action);
    var tone = FS.item('tone', sel && sel.tone);
    var shot = FS.item('shot', sel && sel.shot);
    var levels = [];
    function j() { return Array.prototype.slice.call(arguments).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim(); }
    if (term) {
      if (act || t) levels.push(j(term, act && act.en, t));
      levels.push(j(term, 'movie scene'));
      if (tabId === 'moves') {
        (FS.MOVE_EXAMPLES[sel && sel[gid]] || []).slice(0, 3).forEach(function (f) { levels.push(j(f, term)); });
      }
      levels.push(j(term, 'film'));
      levels.push(term);
      if (tone) levels.push(j(term, tone.en));
    } else {
      levels.push(j(t, act && act.en, shot && shot.en, tabId === 'gifs' ? 'movie transition' : 'movie camera'));
      levels.push(j(t, tabId === 'gifs' ? 'film transition' : 'camera movement'));
      levels.push(t);
      levels.push(keyWord(t));
    }
    return uniq(levels, 8);
  };

  /* ---------- plano das IAs ---------- */
  var PLAN_LIMIT = { motion: 5, film: 5, films: 8 };

  function allowedIds(tabId) {
    return FS.groupsFor(tabId).map(function (g) {
      return g.id + ': ' + FS.itemsOf(g).map(function (i) { return i.id + '=' + (i.en || i.label); }).join('; ');
    }).join('\n');
  }

  /* O pedido que vai para as IAs. Elas só escrevem termos e nomes de filmes; nenhuma gera imagem. */
  FS.planPrompt = function (tabId, text, sel) {
    var groups = FS.groupsFor(tabId);
    var chosen = groups.map(function (g) { var it = FS.item(g.id, sel && sel[g.id]); return it ? g.id + '=' + it.id : ''; }).filter(Boolean).join(', ');
    var req = String(text || '').replace(/["\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 240);
    var head = {
      frames: 'You are a search planner for a film-frame finder. It shows still frames from real films, found on Film-Grab and TMDB. You never create images. You only name films and write search terms. Answer with ONE JSON object and nothing else.',
      gifs: 'You are a search planner for a GIF finder focused on film transitions and editing effects (cuts, wipes, fades, match cuts). You never create images. You only write search terms and name films. Answer with ONE JSON object and nothing else.',
      moves: 'You are a search planner for a finder of film clips that show camera movements. You never create images or videos. You only write search terms and name films. Answer with ONE JSON object and nothing else.'
    }[tabId] || '';
    var keys = {
      frames: [
        '"films": 6 to 8 real, well-known films whose frames best match the request (look, mood, shot, situation), each as "Title (Director, year)", using the original or English title as listed on IMDb. This is the most important key.',
        '"film_queries": 2 to 5 short English words or names that film-frame archives use as tags or crew names, for example "neon", "rain", "noir", "Roger Deakins".'
      ],
      gifs: [
        '"motion_queries": 3 to 5 English terms of 1 to 3 words to search GIF sites for movie scenes with this transition or effect (for example "match cut", "whip pan transition", "iris out"). Order from specific to broad; the last term must be broad.',
        '"films": up to 4 well-known films famous for it, each as "Title (Director, year)"; use [] if unsure.'
      ],
      moves: [
        '"motion_queries": 3 to 5 English terms of 1 to 3 words to search video sites for movie scenes with this camera movement (for example "dolly zoom", "long take", "steadicam shot"). Order from specific to broad; the last term must be broad.',
        '"films": up to 4 well-known films famous for this camera movement, each as "Title (Director, year)"; use [] if unsure.'
      ]
    }[tabId] || [];
    return [head,
      'Request (Portuguese, English or Spanish): "' + (req || '(none)') + '"',
      'Filters already chosen by the user: ' + (chosen || 'none'),
      'Allowed filter ids (id=meaning; labels may be in any language):',
      allowedIds(tabId),
      'JSON keys:',
      '"filters": object with keys among ' + groups.map(function (g) { return g.id; }).join(', ') + '; each value must be one allowed id; include only what the request clearly implies.'
    ].concat(keys).join('\n');
  };

  function cleanTerm(s, max) {
    return String(s == null ? '' : s).replace(/["“”`]/g, '').replace(/\s+/g, ' ').trim().slice(0, max || 80);
  }
  function cleanList(a, limit, max) {
    if (typeof a === 'string') a = [a];
    if (!Array.isArray(a)) return [];
    var seen = {}, out = [];
    a.forEach(function (x) {
      if (typeof x !== 'string' || out.length >= limit) return;
      var t = cleanTerm(x, max);
      var k = FS.norm(t);
      if (t.length < 3 || !k || seen[k]) return;
      seen[k] = true; out.push(t);
    });
    return out;
  }

  /* Lê a resposta de uma IA (texto com JSON, com ou sem cerca ```). Só aceita ids dos filtros da aba. */
  FS.parsePlan = function (raw, tabId) {
    tabId = tabId || 'frames';
    var obj = raw;
    if (typeof raw === 'string') {
      var m = /\{[\s\S]*\}/.exec(raw);
      if (!m) return null;
      try { obj = JSON.parse(m[0]); } catch (e) { return null; }
    }
    if (!obj || typeof obj !== 'object') return null;
    var plan = { filters: {}, motion: [], film: [], films: [] };
    var f = obj.filters && typeof obj.filters === 'object' ? obj.filters : obj;
    FS.groupsFor(tabId).forEach(function (g) {
      var id = f[g.id];
      if (typeof id === 'string' && FS.item(g.id, id)) plan.filters[g.id] = id;
    });
    var motion = obj.motion_queries || obj.motion || (tabId !== 'frames' ? obj.queries : null);
    var film = obj.film_queries || obj.film || (tabId === 'frames' ? obj.queries : null);
    plan.motion = cleanList(motion, PLAN_LIMIT.motion, 80);
    plan.film = cleanList(film, PLAN_LIMIT.film, 80);
    plan.films = cleanList(obj.films, PLAN_LIMIT.films, 90);
    if (tabId === 'frames') plan.motion = []; else plan.film = []; /* cada aba usa só os termos dela */
    if (!plan.motion.length && !plan.film.length && !plan.films.length && !Object.keys(plan.filters).length) return null;
    return plan;
  };

  function interleave(lists, limit) {
    var out = [], seen = {}, i = 0, more = true;
    while (more && out.length < limit) {
      more = false;
      for (var a = 0; a < lists.length && out.length < limit; a++) {
        var v = lists[a] && lists[a][i];
        if (v === undefined) continue;
        more = true;
        var k = FS.norm(v);
        if (k && !seen[k]) { seen[k] = true; out.push(v); }
      }
      i++;
    }
    return out;
  }

  /* Junta as respostas de várias IAs. entries: [{ id, plan }] na ordem de prioridade.
     Filtros: voto da maioria (empate fica com a IA de maior prioridade). Termos e filmes: intercalados, sem repetir. */
  FS.mergePlans = function (entries) {
    var list = (entries || []).filter(function (e) { return e && e.plan; });
    var out = { filters: {}, motion: [], film: [], films: [], by: list.map(function (e) { return e.id; }) };
    FS.GROUPS.forEach(function (g) {
      var votes = {}, order = [];
      list.forEach(function (e) {
        var id = e.plan.filters[g.id];
        if (!id) return;
        if (!votes[id]) { votes[id] = 0; order.push(id); }
        votes[id]++;
      });
      var best = null;
      order.forEach(function (id) { if (best === null || votes[id] > votes[best]) best = id; });
      if (best) out.filters[g.id] = best;
    });
    out.motion = interleave(list.map(function (e) { return e.plan.motion; }), 7);
    out.film = interleave(list.map(function (e) { return e.plan.film; }), 6);
    out.films = interleave(list.map(function (e) { return e.plan.films; }), 10);
    return out;
  };

  /* Consultas finais da aba. Os termos e filmes das IAs vêm primeiro; os filtros e a lista própria ficam de reserva.
     Com plano das IAs, o texto livre (pode estar em português) não entra nas consultas. */
  FS.buildSearch = function (tabId, plan, sel, free) {
    var selAll = Object.assign({}, sel || {});
    if (plan) Object.keys(plan.filters).forEach(function (g) { if (!selAll[g]) selAll[g] = plan.filters[g]; });
    var usePlan = !!(plan && (plan.motion.length || plan.film.length || plan.films.length));
    var f = usePlan ? '' : String(free || '').trim();
    var out = { tab: tabId, sel: selAll, free: f };
    if (tabId === 'frames') {
      var ai = ((plan && plan.films) || []).map(FS.filmTitle);
      var catalog = FS.pickFilms(selAll, 60);
      out.films = ai;                                   /* títulos sugeridos pelas IAs (o id no Film-Grab é buscado) */
      out.catalog = catalog;                            /* filmes da lista própria que combinam com os filtros */
      out.tags = FS.fgTags(selAll, usePlan ? '' : free);
      var mine = [];
      FS.groupsFor(tabId).forEach(function (g) { var it = FS.item(g.id, selAll[g.id]); if (it && it.custom && it.en) mine.push(it.en); });
      out.terms = uniq(((plan && plan.film) || []).concat(mine), 5); /* etiquetas, diretores e fotógrafos (IAs) e termos dos itens do usuário */
      out.text = f;                                     /* texto livre: tenta como título, diretor ou fotógrafo */
    } else {
      out.queries = uniq(((plan && plan.motion) || []).concat(FS.relaxMotion(tabId, selAll, f)), 9);
      var lists = [];
      var gid = tabId === 'gifs' ? 'cut' : 'move';
      var it = FS.item(gid, selAll[gid]);
      if (it) {
        [it.mo, it.en].concat(it.al || []).forEach(function (t) { if (t) lists.push(FS.mustTokens(t)); });
        ((plan && plan.motion) || []).slice(0, 3).forEach(function (t) { lists.push(FS.mustTokens(t)); });
      }
      out.must = lists;
      out.examples = ((plan && plan.films) || []).map(FS.filmTitle);
    }
    return out;
  };

  /* ---------- Film-Grab: ler o HTML de um filme ---------- */

  function decodeEnt(s) {
    return String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&#038;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  }
  function attr(tag, name) {
    var m = new RegExp('\\b' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')', 'i').exec(tag);
    return m ? decodeEnt(m[1] != null ? m[1] : m[2]) : '';
  }
  function cleanUrl(u) {
    u = String(u || '').split('#')[0].split('?')[0].trim();
    if (!u) return '';
    try { u = encodeURI(decodeURI(u)); } catch (e) { u = encodeURI(u); }
    return u.replace(/^http:\/\//i, 'https://').replace(/^\/\//, 'https://');
  }
  var IMG_EXT = /\.(jpe?g|png|webp)$/i;
  var NOT_FRAME = /(logo|banner|patreon|avatar|icon|button|sprite|emoji|gravatar|\/ads?\/)/i; /* "uploads/" tem "ads/" dentro: por isso a barra antes */

  /* Frames de um filme: o link da foto grande (a) e a miniatura (img) de cada quadro, na ordem do filme. */
  FS.fgParseFrames = function (html) {
    var out = [], seen = {}, href = '';
    var re = /<(\/?)a\b([^>]*)>|<img\b([^>]*)>/gi, m;
    html = String(html || '');
    while ((m = re.exec(html))) {
      if (m[3] === undefined) {
        href = m[1] ? '' : cleanUrl(attr('<a ' + m[2] + '>', 'href'));
        continue;
      }
      var tag = '<img ' + m[3] + '>';
      var thumb = cleanUrl(attr(tag, 'data-original') || attr(tag, 'src') || attr(tag, 'data-src'));
      if (!thumb || !/\/wp-content\/uploads\//i.test(thumb) || !IMG_EXT.test(thumb) || NOT_FRAME.test(thumb)) continue;
      var full = href && IMG_EXT.test(href) && /\/wp-content\/uploads\//i.test(href) ? href : thumb.replace('/thumb/', '/').replace(/-\d{2,4}x\d{2,4}(\.[a-z]+)$/i, '$1');
      if (seen[full]) continue;
      seen[full] = true;
      out.push({ thumb: thumb, full: full });
    }
    return out;
  };

  /* Diretor, fotografia e ano do texto do filme. */
  FS.fgParseMeta = function (html) {
    var head = String(html || '').slice(0, 4000);
    var text = FS.stripHtml(head.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' '));
    /* aceita "Director: X" e "Director : X" (o Film-Grab escreve dos dois jeitos) */
    function grab(label, stops) {
      var m = new RegExp(label + '\\s*:\\s*(.+?)\\s*(?:' + stops.map(function (x) { return x + '\\s*:'; }).join('|') + '|$)', 'i').exec(text);
      return m ? m[1].replace(/\s+/g, ' ').trim().slice(0, 80) : '';
    }
    var stops = ['Director of Photography', 'Director', 'Production Design', 'Costume Design', 'Cinematography', 'Year', 'Editor', 'Music'];
    var year = /Year\s*:\s*((?:19|20)\d\d)/i.exec(text) || /\/category\/((?:19|20)\d\d)\//.exec(head);
    return {
      director: grab('Director', stops.filter(function (s) { return s !== 'Director'; })),
      dp: grab('Director of Photography', stops.filter(function (s) { return s !== 'Director of Photography'; })) || grab('Cinematography', stops.filter(function (s) { return s !== 'Cinematography'; })),
      year: year ? year[1] : ''
    };
  };

  /* ordem espalhada dos quadros (para mostrar cenas variadas do começo ao fim do filme): sequência de proporção áurea */
  FS.spreadOrder = function (n, seed) {
    var out = [], seen = {}, x = ((seed || 0) % 997) / 997, g = 0.6180339887;
    for (var k = 0; k < n * 4 && out.length < n; k++) {
      x = (x + g) % 1;
      var i = Math.floor(x * n);
      if (!seen[i]) { seen[i] = true; out.push(i); }
    }
    for (var j = 0; j < n; j++) if (!seen[j]) out.push(j);
    return out;
  };

  /* ---------- arquivos e itens ---------- */
  FS.slug = function (s) {
    return FS.norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'arquivo';
  };

  FS.extFromMime = function (mime, url) {
    var m = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/ogg': 'ogv' };
    if (m[mime]) return m[mime];
    var mm = /\.(jpe?g|png|webp|gif|avif|mp4|webm|ogv)(?:\?|#|$)/i.exec(url || '');
    return mm ? mm[1].toLowerCase().replace('jpeg', 'jpg') : 'jpg';
  };

  FS.filename = function (item, mime) {
    return 'find-scene-' + item.source + '-' + FS.slug(item.title) + '.' + FS.extFromMime(mime, item.full);
  };

  /* Horizontal = largura bem maior que altura. Sem medidas, deixa passar. */
  FS.isHorizontal = function (item) {
    if (!item.w || !item.h) return true;
    return item.w / item.h >= 1.2;
  };

  FS.isMotion = function (item) { return item.kind === 'gif' || item.kind === 'video' || item.kind === 'embed'; };

  /* só endereços https (ou http) viram link ou player: ignora javascript: e outros */
  FS.safeUrl = function (u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''; };
  var EMBED_OK = /^https:\/\/(www\.dailymotion\.com\/embed\/video|www\.youtube-nocookie\.com\/embed)\//;
  FS.safeEmbed = function (u) { return EMBED_OK.test(String(u || '')) ? String(u) : ''; };

  FS.mergeItems = function (prev, next) {
    var seen = {};
    prev.forEach(function (i) { seen[i.uid] = true; });
    var add = next.filter(function (i) { if (seen[i.uid]) return false; seen[i.uid] = true; return true; });
    return prev.concat(add);
  };

  FS.stripHtml = function (s) {
    return String(s || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&#8217;/g, '’').replace(/&#038;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
  };

  /* "Título (Diretor, ano)" -> "Título" */
  FS.filmTitle = function (s) { return String(s || '').replace(/\s*\(.*$/, '').trim(); };

  /* título para comparar: sem acento, sem "the", & vira and */
  FS.filmKey = function (s) {
    return FS.norm(String(s || '').replace(/&/g, ' and ')).replace(/^(the|a|an|le|la|el) /, '').trim();
  };
})();
