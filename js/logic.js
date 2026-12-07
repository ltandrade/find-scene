/* Find-Scene — lógica pura (sem DOM): ler o texto, montar consultas e o plano das IAs, juntar respostas. */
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

  /* Lê o texto livre (PT, EN ou ES) e liga filtros sozinho ("close contra-plongée neon").
     Devolve { sel: {grupo: id}, rest: texto que sobrou }. */
  FS.parseText = function (text) {
    var n = ' ' + FS.norm(text) + ' ';
    var sel = {};
    FS.GROUPS.forEach(function (g) {
      var best = null;
      g.items.forEach(function (it) {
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

  var ORDER = ['shot', 'action', 'angle', 'people', 'move', 'cut', 'tone'];

  /* Partes da consulta na ordem de importância. */
  FS.buildParts = function (sel, free) {
    var parts = [];
    var t = String(free || '').trim();
    if (t) parts.push({ k: 'text', v: t });
    ORDER.forEach(function (g) {
      var it = FS.item(g, sel && sel[g]);
      if (it) parts.push({ k: g, v: it.en });
    });
    return parts;
  };

  /* Do pedido completo até o mais simples: bancos de imagens usam AND, então
     relaxamos aos poucos até haver resultados. */
  /* A palavra mais longa do texto (com 4 letras ou mais): costuma ser o assunto e é a consulta mais ampla. */
  function keyWord(text) {
    var best = '';
    String(text || '').split(/\s+/).forEach(function (w) { if (w.length >= 4 && w.length > best.length) best = w; });
    return best;
  }

  FS.relax = function (parts, cinematic) {
    if (!parts.length) return [];
    function join(list) { return list.map(function (p) { return p.v; }).join(' ').replace(/\s+/g, ' ').trim(); }
    function without(keys) { return parts.filter(function (p) { return keys.indexOf(p.k) === -1; }); }
    var core = parts.filter(function (p) { return p.k === 'text' || p.k === 'shot' || p.k === 'action' || p.k === 'angle'; }).slice(0, 2);
    var tone = parts.filter(function (p) { return p.k === 'tone'; });
    var txt = parts.filter(function (p) { return p.k === 'text'; })[0];
    var words = txt ? txt.v.split(' ').filter(Boolean).slice(0, 2).join(' ') : ''; /* os 2 primeiros termos do texto livre */
    var levels = [
      join(parts) + (cinematic ? ' cinematic' : ''),
      join(parts),
      join(without(['tone', 'cut'])),
      join(without(['tone', 'cut', 'people', 'move'])),
      join(core),
      (join(tone) + ' ' + words).trim(),
      words,
      join(tone),
      keyWord(txt ? txt.v : '')
    ];
    var out = [];
    levels.forEach(function (q) {
      q = q.trim();
      if (q && out.indexOf(q) === -1) out.push(q);
    });
    return out;
  };

  /* Consultas para GIFs e vídeos: o foco é a técnica (movimento e corte), não o assunto. */
  FS.relaxMotion = function (sel, free) {
    function term(g) { var it = FS.item(g, sel && sel[g]); return it ? (it.mo || it.en) : ''; }
    function join(list) { return list.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim(); }
    var mv = term('move'), ct = term('cut'), t = String(free || '').trim();
    var levels = [
      join([mv, ct, t]),
      join([mv || ct, t]),
      join([mv, ct]),
      mv || ct
    ];
    var extra = [t, (FS.item('shot', sel && sel.shot) || {}).en, (FS.item('angle', sel && sel.angle) || {}).en].filter(Boolean);
    if (!mv && !ct && extra.length) levels.push(join(extra.concat('camera shot')));
    /* no fim, consultas curtas pelo assunto e pelo tom: os bancos abertos têm poucos GIFs e vídeos de técnica */
    var toneItem = FS.item('tone', sel && sel.tone);
    levels.push(t.split(/\s+/).slice(0, 2).join(' '), keyWord(t), toneItem ? toneItem.en : '');
    var out = [];
    levels.forEach(function (q) { q = q.trim(); if (q && out.indexOf(q) === -1) out.push(q); });
    return out;
  };

  /* ---------- plano das IAs ---------- */
  var PLAN_LIMIT = { queries: 6, motion: 4, film: 2, films: 4 };

  /* O pedido que vai para as IAs. Elas só escrevem termos de busca; nenhuma gera imagem. */
  FS.planPrompt = function (text, sel) {
    var ids = FS.GROUPS.map(function (g) {
      return g.id + ': ' + g.items.map(function (i) { return i.id + '=' + i.en; }).join('; ');
    }).join('\n');
    var chosen = FS.GROUPS.map(function (g) { var it = FS.item(g.id, sel && sel[g.id]); return it ? g.id + '=' + it.id : ''; }).filter(Boolean).join(', ');
    var req = String(text || '').replace(/["\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 240);
    return [
      'You are a search planner for a film-reference finder. You never create images. You only write search terms that people type into stock-photo, GIF, video and film-still sites. Answer with ONE JSON object and nothing else.',
      'Request (Portuguese, English or Spanish): "' + (req || '(none)') + '"',
      'Filters already chosen by the user: ' + (chosen || 'none'),
      'Allowed filter ids (id=meaning):',
      ids,
      'JSON keys:',
      '"filters": object with keys among ' + FS.GROUPS.map(function (g) { return g.id; }).join(', ') + '; each value must be one allowed id; include only what the request clearly implies.',
      '"queries": 4 to 6 English search terms for open photo banks. These banks match keywords literally and have few tags, so each term must be 1 to 3 common words (for example "neon sign", "night street", "neon portrait"). Order from most specific to broadest; the last two terms must be one or two broad words. No film titles.',
      '"motion_queries": 2 to 4 English terms of 1 to 3 words for GIF and video sites that show the camera technique or the transition (for example "dolly zoom", "whip pan", "match cut"); the last one must be broad.',
      '"film_queries": 1 to 2 short English terms for film-still archives.',
      '"films": up to 4 well-known films that show this look, as "Title (Director, year)"; use [] if unsure.'
    ].join('\n');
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

  /* Lê a resposta de uma IA (texto com JSON, com ou sem cerca ```). Só aceita ids da taxonomia. */
  FS.parsePlan = function (raw) {
    var obj = raw;
    if (typeof raw === 'string') {
      var m = /\{[\s\S]*\}/.exec(raw);
      if (!m) return null;
      try { obj = JSON.parse(m[0]); } catch (e) { return null; }
    }
    if (!obj || typeof obj !== 'object') return null;
    var plan = { filters: {}, queries: [], motion: [], film: [], films: [] };
    var f = obj.filters && typeof obj.filters === 'object' ? obj.filters : obj;
    FS.GROUPS.forEach(function (g) {
      var id = f[g.id];
      if (typeof id === 'string' && FS.item(g.id, id)) plan.filters[g.id] = id;
    });
    plan.queries = cleanList(obj.queries || obj.query_en, PLAN_LIMIT.queries, 80);
    plan.motion = cleanList(obj.motion_queries || obj.motion, PLAN_LIMIT.motion, 80);
    plan.film = cleanList(obj.film_queries || obj.film, PLAN_LIMIT.film, 80);
    plan.films = cleanList(obj.films, PLAN_LIMIT.films, 90);
    if (!plan.queries.length && !plan.motion.length && !Object.keys(plan.filters).length) return null;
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
     Filtros: voto da maioria (empate fica com a IA de maior prioridade). Termos: intercalados, sem repetir. */
  FS.mergePlans = function (entries) {
    var list = (entries || []).filter(function (e) { return e && e.plan; });
    var out = { filters: {}, queries: [], motion: [], film: [], films: [], by: list.map(function (e) { return e.id; }) };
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
    out.queries = interleave(list.map(function (e) { return e.plan.queries; }), 8);
    out.motion = interleave(list.map(function (e) { return e.plan.motion; }), 6);
    out.film = interleave(list.map(function (e) { return e.plan.film; }), 3);
    out.films = interleave(list.map(function (e) { return e.plan.films; }), 6);
    return out;
  };

  /* Consultas finais por tipo de fonte. Os termos das IAs vêm primeiro; os filtros ficam de reserva.
     Com plano das IAs o texto livre (pode estar em português) não entra nos termos de reserva. */
  FS.buildSearch = function (plan, sel, free, cinematic) {
    var selAll = Object.assign({}, sel || {});
    if (plan) Object.keys(plan.filters).forEach(function (g) { if (!selAll[g]) selAll[g] = plan.filters[g]; });
    var useFree = !plan || !plan.queries.length;
    var f = useFree ? free : '';
    function uniq(list, max) {
      var seen = {}, out = [];
      list.forEach(function (q) { var k = FS.norm(q); if (k && !seen[k] && out.length < max) { seen[k] = true; out.push(q); } });
      return out;
    }
    return {
      sel: selAll,
      queries: uniq(((plan && plan.queries) || []).concat(FS.relax(FS.buildParts(selAll, f), cinematic)), 9),
      motionQueries: uniq(((plan && plan.motion) || []).concat(FS.relaxMotion(selAll, f)), 6)
    };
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

  FS.isMotion = function (item) { return item.kind === 'gif' || item.kind === 'video'; };

  FS.mergeItems = function (prev, next) {
    var seen = {};
    prev.forEach(function (i) { seen[i.uid] = true; });
    var add = next.filter(function (i) { if (seen[i.uid]) return false; seen[i.uid] = true; return true; });
    return prev.concat(add);
  };

  FS.stripHtml = function (s) {
    return String(s || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
  };

  /* "Título (Diretor, ano)" -> "Título" */
  FS.filmTitle = function (s) { return String(s || '').replace(/\s*\(.*$/, '').trim(); };
})();
