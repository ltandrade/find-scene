/* Find-Scene — lógica pura (sem DOM): interpretar texto, montar consultas, prompts da IA, tamanhos. */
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

  /* Lê o texto livre e liga filtros sozinho ("close contra-plongée neon" -> plano, ângulo, tom).
     Devolve { sel: {grupo: id}, rest: texto que sobrou }. */
  FS.parseText = function (text) {
    var n = ' ' + FS.norm(text) + ' ';
    var sel = {};
    FS.GROUPS.forEach(function (g) {
      var best = null;
      g.items.forEach(function (it) {
        var kws = it.kw.concat([FS.norm(it.label)]);
        kws.forEach(function (kw) {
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
  FS.relax = function (parts, cinematic) {
    if (!parts.length) return [];
    function join(list) { return list.map(function (p) { return p.v; }).join(' ').replace(/\s+/g, ' ').trim(); }
    function without(keys) { return parts.filter(function (p) { return keys.indexOf(p.k) === -1; }); }
    var core = parts.filter(function (p) { return p.k === 'text' || p.k === 'shot' || p.k === 'action' || p.k === 'angle'; }).slice(0, 2);
    var levels = [
      join(parts) + (cinematic ? ' cinematic' : ''),
      join(parts),
      join(without(['tone', 'cut'])),
      join(without(['tone', 'cut', 'people', 'move'])),
      join(core)
    ];
    var out = [];
    levels.forEach(function (q) {
      q = q.trim();
      if (q && out.indexOf(q) === -1) out.push(q);
    });
    return out;
  };

  /* Prompt da IA geradora de imagens, em inglês. */
  FS.aiPrompt = function (sel, free) {
    var bits = ['cinematic film still, widescreen frame from a feature film'];
    ORDER.forEach(function (g) {
      var it = FS.item(g, sel && sel[g]);
      if (it) bits.push(it.ai || it.en);
    });
    var t = String(free || '').trim();
    if (t) bits.push(t);
    bits.push('shot on 35mm anamorphic lens, film grain, professional cinematography, highly detailed, no text, no watermark, no subtitles');
    return bits.join(', ');
  };

  /* Pollinations aceita no máximo ~768x768 de área (589.824 px). Mantém a proporção pedida. */
  FS.aiSize = function (ratio) {
    var area = 768 * 768;
    var r = ratio || 16 / 9;
    var w = Math.round(Math.sqrt(area * r) / 16) * 16;
    var h = Math.round(w / r / 16) * 16;
    while (w * h > area && w > 256) { w -= 16; h = Math.round(w / r / 16) * 16; }
    return { w: w, h: h };
  };

  FS.slug = function (s) {
    return FS.norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'imagem';
  };

  FS.extFromMime = function (mime, url) {
    var m = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' };
    if (m[mime]) return m[mime];
    var mm = /\.(jpe?g|png|webp|gif|avif)(?:\?|#|$)/i.exec(url || '');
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

  FS.mergeItems = function (prev, next) {
    var seen = {};
    prev.forEach(function (i) { seen[i.uid] = true; });
    var add = next.filter(function (i) { if (seen[i.uid]) return false; seen[i.uid] = true; return true; });
    return prev.concat(add);
  };

  /* Valida a resposta da IA de texto: só aceita ids que existem na taxonomia. */
  FS.cleanInterpretation = function (obj) {
    var out = { sel: {}, queryEn: '' };
    if (!obj || typeof obj !== 'object') return out;
    FS.GROUPS.forEach(function (g) {
      var id = obj[g.id];
      if (id && FS.item(g.id, id)) out.sel[g.id] = id;
    });
    var q = obj.query_en || obj.queryEn || '';
    if (typeof q === 'string') out.queryEn = q.replace(/\s+/g, ' ').trim().slice(0, 80);
    return out;
  };

  FS.stripHtml = function (s) {
    return String(s || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
  };
})();
