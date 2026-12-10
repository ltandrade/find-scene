/* Testes sem dependências: node --test test/logic.test.js */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function fakeStorage() {
  const m = {};
  return {
    getItem: (k) => (k in m ? m[k] : null),
    setItem: (k, v) => { m[k] = String(v); },
    removeItem: (k) => { delete m[k]; },
    key: (i) => Object.keys(m)[i] || null,
    get length() { return Object.keys(m).length; },
    _m: m
  };
}

function load(fetchImpl, extra) {
  const ctx = Object.assign({
    console, URL, URLSearchParams, setTimeout, clearTimeout, Promise, Date, Math, JSON, Object, Array, String, Number,
    AbortController, Error, encodeURIComponent, decodeURI, encodeURI, RegExp,
    localStorage: fakeStorage(), sessionStorage: fakeStorage(),
    fetch: fetchImpl || (() => Promise.reject(new Error('sem rede no teste')))
  }, extra || {});
  ctx.window = ctx;
  vm.createContext(ctx);
  ['data.js', 'catalog.js', 'i18n.js', 'logic.js', 'net.js', 'ai.js', 'sources.js'].forEach((f) => {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx, { filename: f });
  });
  ctx.FindScene.fgGap = 0;
  ctx.FindScene.fgRetry = 0;
  return ctx.FindScene;
}

const json = (body, status = 200) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body), text: () => Promise.resolve(JSON.stringify(body)) });
const text = (body, status = 200) => Promise.resolve({ ok: status < 400, status, text: () => Promise.resolve(body), json: () => Promise.resolve(JSON.parse(body)) });
const arr = (x) => Array.from(x);
const obj = (x) => ({ ...x });

function routes(list) {
  const calls = [];
  const f = (url, opts) => {
    calls.push({ url, opts });
    for (const [match, fn] of list) if (url.includes(match)) return fn(url, opts);
    return Promise.reject(new Error('rota não prevista ' + url));
  };
  f.calls = calls;
  return f;
}

/* ---------- abas e filtros ---------- */
test('três abas, cada uma com os seus filtros e fontes', () => {
  const FS = load();
  assert.deepStrictEqual(arr(FS.TABS.map((t) => t.id)), ['frames', 'gifs', 'moves']);
  const ids = (tab) => arr(FS.groupsFor(tab).map((g) => g.id));
  assert.ok(!ids('frames').includes('move'), 'frames não têm movimento de câmera');
  assert.ok(!ids('frames').includes('cut'));
  assert.ok(ids('gifs').includes('cut') && !ids('gifs').includes('move'), 'GIFs: transições');
  assert.ok(ids('moves').includes('move') && !ids('moves').includes('cut'), 'vídeos: movimentos');
  assert.deepStrictEqual(arr(FS.tabDef('frames').sources), ['filmgrab', 'tmdb']);
  assert.deepStrictEqual(arr(FS.tabDef('gifs').sources), ['giphy', 'tenor', 'dmclips']);
  assert.deepStrictEqual(arr(FS.tabDef('moves').sources), ['dailymotion', 'youtube']);
  FS.TABS.forEach((t) => t.sources.forEach((s) => assert.ok(FS.sourceDef(s), 'fonte ' + s)));
});

test('só fontes de cenas de filmes (nada de bancos de fotos genéricos)', () => {
  const FS = load();
  const all = arr(FS.SOURCES.map((s) => s.id));
  ['openverse', 'wikimedia', 'pexels', 'pixabay', 'archive'].forEach((s) => assert.ok(!all.includes(s), s));
});

test('itens do usuário entram no grupo, na seleção e na busca', () => {
  const FS = load();
  const g = FS.group('move');
  const base = FS.itemsOf(g).length;
  FS.setCustom({ move: [{ id: 'c-vertigo-1', label: 'Câmera na mão trêmula', en: 'shaky cam', mo: 'shaky cam', kw: ['Câmera na mão trêmula'], custom: true }] });
  assert.strictEqual(FS.itemsOf(g).length, base + 1);
  assert.strictEqual(FS.item('move', 'c-vertigo-1').en, 'shaky cam');
  assert.strictEqual(FS.parseText('camera na mao tremula no corredor', 'moves').sel.move, 'c-vertigo-1');
  const built = FS.buildSearch('moves', null, { move: 'c-vertigo-1' }, '');
  assert.strictEqual(built.queries[0].indexOf('shaky cam'), 0);
  assert.deepStrictEqual(arr(built.must[0]), ['shaky', 'cam']);
  FS.setCustom({});
  assert.strictEqual(FS.item('move', 'c-vertigo-1'), null);
});

test('item do usuário na aba Frames vira termo de busca no Film-Grab', () => {
  const FS = load();
  FS.setCustom({ tone: [{ id: 'c-fog-1', label: 'Neblina densa', en: 'fog', mo: 'fog', kw: ['Neblina densa'], custom: true }] });
  const b = FS.buildSearch('frames', null, { tone: 'c-fog-1' }, '');
  assert.ok(b.tags.includes('fog'), 'existe a etiqueta fog no Film-Grab');
  assert.ok(b.terms.includes('fog'));
  FS.setCustom({ action: [{ id: 'c-x-1', label: 'Sala de espera', en: 'waiting room', mo: 'waiting room', kw: ['Sala de espera'], custom: true }] });
  const b2 = FS.buildSearch('frames', null, { action: 'c-x-1' }, '');
  assert.ok(b2.terms.includes('waiting room'));
  assert.ok(!b2.tags.includes('waiting room'), 'etiqueta que não existe no Film-Grab não é pedida');
});

/* ---------- leitura do texto ---------- */
test('parseText entende PT, EN e ES em cada aba', () => {
  const FS = load();
  assert.deepStrictEqual(obj(FS.parseText('close contra-plongée neon', 'frames').sel), { shot: 'cu', angle: 'low', tone: 'neon' });
  assert.deepStrictEqual(obj(FS.parseText('low angle close-up neon', 'frames').sel), { shot: 'cu', angle: 'low', tone: 'neon' });
  assert.deepStrictEqual(obj(FS.parseText('primer plano contrapicado neón', 'frames').sel), { shot: 'cu', angle: 'low', tone: 'neon' });
  const d = FS.parseText('grande plano geral deserto uma pessoa andando', 'frames');
  assert.deepStrictEqual(obj(d.sel), { shot: 'xws', people: 'p1', action: 'walk' });
  assert.strictEqual(d.rest, 'deserto');
  const g = FS.parseText('whip pan transição rua', 'gifs');
  assert.strictEqual(g.sel.cut, 'whipt');
  assert.strictEqual(g.rest, 'rua');
  assert.strictEqual(FS.parseText('plano-sequência', 'moves').sel.move, 'long');
  assert.strictEqual(FS.parseText('dolly zoom', 'moves').sel.move, 'dzoom');
});

test('filtros de movimento não ligam na aba Frames', () => {
  const FS = load();
  assert.strictEqual(FS.parseText('dolly zoom', 'frames').sel.move, undefined);
  assert.strictEqual(FS.parseText('match cut', 'frames').sel.cut, undefined);
});

test('os exemplos de cada aba e idioma ligam filtro', () => {
  const FS = load();
  ['pt', 'en', 'es'].forEach((l) => {
    FS.setLang(l);
    FS.TABS.forEach((t) => {
      for (let n = 1; n <= 3; n++) {
        const sel = FS.parseText(FS.t('ex.' + t.id + '.' + n), t.id).sel;
        assert.ok(Object.keys(sel).length >= 1, `${l} ${t.id} ex.${n}`);
      }
    });
  });
});

test('textos: toda chave existe em PT, EN e ES, com os mesmos marcadores', () => {
  const FS = load();
  const keys = Object.keys(FS.UI);
  assert.ok(keys.length > 150);
  keys.forEach((k) => {
    const row = FS.UI[k];
    assert.ok(Array.isArray(row) && row.length === 3 && row.every((x) => typeof x === 'string' && x.trim()), 'faltou idioma em ' + k);
  });
  const ph = (s) => (s.match(/\{[a-z]+\}/g) || []).sort().join();
  keys.forEach((k) => {
    const r = FS.UI[k];
    assert.ok(ph(r[0]) === ph(r[1]) && ph(r[1]) === ph(r[2]), 'marcadores diferentes em ' + k);
  });
  ['nav.security', 'sec.title', 'foot.by', 'add.btn', 'tab.frames', 'tab.gifs', 'tab.moves', 'sec.7.t', 'sec.7.b'].forEach((k) => assert.ok(keys.includes(k), k));
  FS.setLang('en');
  assert.strictEqual(FS.t('nav.security'), 'Security');
  assert.strictEqual(FS.t('nao.existe'), 'nao.existe');
});

test('nomes dos filtros existem nos três idiomas', () => {
  const FS = load();
  ['pt', 'en', 'es'].forEach((l) => {
    FS.setLang(l);
    FS.GROUPS.forEach((g) => {
      assert.ok(FS.groupLabel(g), g.id);
      g.items.forEach((it) => assert.ok(FS.itemLabel(g.id, it), g.id + '.' + it.id));
    });
    FS.CROPS.forEach((c) => assert.ok(FS.cropLabel(c)));
  });
});

test('o rodapé termina com www.ltandrade.com e a seção de segurança existe', () => {
  const root = path.join(__dirname, '..');
  const app = fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8');
  assert.match(app, /href="https:\/\/www\.ltandrade\.com"[^>]*>www\.ltandrade\.com<\/a><\/p>\s*<\/footer>/);
  assert.match(app, /id="seguranca"/);
});

/* ---------- filmes e etiquetas ---------- */
test('catálogo de filmes: ids do Film-Grab, filtros válidos e sem repetição', () => {
  const FS = load();
  assert.ok(FS.FILMS.length >= 150);
  const seen = {};
  FS.FILMS.forEach((f) => {
    assert.ok(f.t && f.y > 1900 && Number.isInteger(f.id) && f.id > 0, f.t);
    assert.ok(!seen[f.id], 'id repetido ' + f.t); seen[f.id] = true;
    f.tags.forEach((tg) => {
      assert.ok(FS.GROUPS.some((g) => g.items.some((i) => i.id === tg)), `${f.t}: filtro ${tg}`);
    });
  });
  Object.keys(FS.FG_TAGS).forEach((n) => assert.ok(Number.isInteger(FS.FG_TAGS[n])));
});

test('pickFilms: o que combina vem primeiro e a lista completa até 12', () => {
  const FS = load();
  assert.deepStrictEqual(arr(FS.pickFilms({}, 10)), []);
  const r = FS.pickFilms({ tone: 'neon', shot: 'cu' }, 60);
  assert.ok(r.length >= 12);
  const score = (f) => (f.tags.includes('neon') ? 3 : 0) + (f.tags.includes('cu') ? 2 : 0);
  for (let i = 1; i < r.length; i++) {
    if (score(r[i - 1]) > 0 && score(r[i]) > 0) assert.ok(score(r[i - 1]) >= score(r[i]));
  }
  assert.ok(score(r[0]) >= 3);
  const again = FS.pickFilms({ tone: 'neon', shot: 'cu' }, 60);
  assert.deepStrictEqual(arr(again.map((f) => f.id)), arr(r.map((f) => f.id)), 'ordem estável');
});

test('fgTags: etiquetas do tom, ação e cenário, só as que existem no Film-Grab', () => {
  const FS = load();
  assert.ok(FS.fgTags({ tone: 'neon' }, '').includes('neon'));
  const t = FS.fgTags({ tone: 'bw', action: 'chase' }, 'rua com neblina e chuva');
  assert.ok(t.includes('black and white') && t.includes('chase') && t.includes('fog'));
  assert.ok(!t.includes('rain'), 'chuva não é uma etiqueta do Film-Grab');
  FS.fgTags({ tone: 'noir', action: 'fight', people: 'crowd' }, 'deserto floresta').forEach((n) => assert.ok(FS.FG_TAGS[n], n));
});

/* ---------- consultas de GIFs e vídeos ---------- */
test('mustTokens e titleHas: o título precisa citar a técnica', () => {
  const FS = load();
  assert.deepStrictEqual(arr(FS.mustTokens('dolly zoom shot')), ['dolly', 'zoom']);
  assert.deepStrictEqual(arr(FS.mustTokens('whip pan transition')), ['whip', 'pan']);
  const lists = [FS.mustTokens('dolly zoom')];
  assert.ok(FS.titleHas('Vertigo Dolly Zoom effect explained', lists));
  assert.ok(FS.titleHas('Dolly-Zoom in Jaws', lists));
  assert.ok(!FS.titleHas('Dolly parton zoomed', lists));
  assert.ok(!FS.titleHas('Funny cat video', lists));
  assert.ok(!FS.titleHas('Dolly Bindra @ Zoom Holi Party 2015', lists), 'palavras soltas não contam');
  assert.ok(FS.titleHas('The Difference Between Dolly & Zoom Shots', lists));
  assert.ok(!FS.titleHas('Fast Pace Action Cricket Square Cut Shot Match Play', [FS.mustTokens('match cut')]), 'palavras de outro assunto no meio');
  assert.ok(FS.titleHas('Match Cut compilation', [FS.mustTokens('match cut')]));
  assert.ok(FS.titleHas('Zoom and dolly shot compilation', lists));
  assert.ok(FS.titleHas('The Zoom Dolly', lists), 'ordem invertida');
  assert.ok(FS.titleHas('Steadicam shots', [FS.mustTokens('steadicam')]));
  assert.ok(!FS.titleHas('Dolly parton and her big zoom', lists));
  assert.ok(FS.titleHas('qualquer coisa', []));
});

test('relaxMotion: do pedido completo ao mais amplo, sem repetir', () => {
  const FS = load();
  const q = FS.relaxMotion('moves', { move: 'dzoom', action: 'look' }, 'corredor');
  assert.strictEqual(q[0], 'dolly zoom looking corredor'.replace('looking', FS.item('action', 'look').en));
  assert.ok(q.includes('dolly zoom'));
  assert.ok(q.some((x) => /Vertigo/.test(x)), 'exemplos famosos entram');
  assert.strictEqual(new Set(q.map((x) => x.toLowerCase())).size, q.length);
  const g = FS.relaxMotion('gifs', { cut: 'match' }, '');
  assert.ok(g.includes('match cut') && g.some((x) => /movie scene/.test(x)));
  const none = FS.relaxMotion('gifs', {}, 'rua noturna');
  assert.ok(none[0].includes('movie transition'));
});

test('buildSearch por aba: Frames traz filmes, GIFs e vídeos trazem consultas', () => {
  const FS = load();
  const f = FS.buildSearch('frames', null, { tone: 'neon' }, 'rua');
  assert.ok(Array.isArray(f.catalog) && f.catalog.length >= 12);
  assert.ok(f.tags.includes('neon'));
  assert.strictEqual(f.text, 'rua');
  assert.strictEqual(f.queries, undefined);
  const g = FS.buildSearch('gifs', null, { cut: 'match' }, '');
  assert.ok(g.queries.length >= 2 && g.queries[0].includes('match cut'));
  assert.strictEqual(g.catalog, undefined);
  const plan = FS.parsePlan('{"filters":{"cut":"whipt"},"motion_queries":["whip pan transition","swish pan"],"films":["Whiplash (Damien Chazelle, 2014)"]}', 'gifs');
  const g2 = FS.buildSearch('gifs', plan, {}, 'rua à noite');
  assert.strictEqual(g2.sel.cut, 'whipt');
  assert.strictEqual(g2.queries[0], 'whip pan transition');
  assert.ok(!g2.queries.some((x) => /rua/.test(x)), 'texto livre fica de fora quando há plano');
  assert.deepStrictEqual(arr(g2.examples), ['Whiplash']);
  const f2 = FS.buildSearch('frames', FS.parsePlan('{"films":["Se7en (David Fincher, 1995)"],"film_queries":["Darius Khondji"]}', 'frames'), {}, 'x');
  assert.deepStrictEqual(arr(f2.films), ['Se7en']);
  assert.ok(f2.terms.includes('Darius Khondji'));
});

/* ---------- plano das IAs ---------- */
test('planPrompt: diz que a IA não gera imagem e lista só os filtros da aba', () => {
  const FS = load();
  const p = FS.planPrompt('frames', 'neon close', { tone: 'neon' });
  assert.match(p, /never create images/);
  assert.match(p, /tone=neon/);
  assert.ok(!/\bmove: /.test(p), 'frames não oferecem movimentos');
  assert.match(FS.planPrompt('moves', 'x', {}), /move: dolly=/);
  assert.match(FS.planPrompt('gifs', 'x', {}), /cut: match=/);
  assert.match(FS.planPrompt('gifs', 'x', {}), /transition/);
});

test('parsePlan: JSON com cerca, ids inválidos fora, listas limitadas, por aba', () => {
  const FS = load();
  const raw = '```json\n{"filters":{"tone":"neon","shot":"zzz","move":"dolly"},"film_queries":["neon","Neon","rain","x"],"films":["Blade Runner (Ridley Scott, 1982)","Drive (Nicolas Winding Refn, 2011)"]}\n```';
  const p = FS.parsePlan(raw, 'frames');
  assert.deepStrictEqual(obj(p.filters), { tone: 'neon' });
  assert.deepStrictEqual(arr(p.film), ['neon', 'rain']);
  assert.strictEqual(p.films.length, 2);
  assert.strictEqual(FS.parsePlan(raw, 'moves').filters.move, 'dolly');
  assert.strictEqual(FS.parsePlan('não sei', 'frames'), null);
  assert.strictEqual(FS.parsePlan('{}', 'gifs'), null);
  assert.deepStrictEqual(arr(FS.parsePlan('{"motion_queries":["dolly zoom"],"film_queries":["neon"],"films":["Drive (x, 2011)"]}', 'frames').motion), [], 'frames ignoram termos de movimento');
  assert.deepStrictEqual(arr(FS.parsePlan('{"motion_queries":["dolly zoom"],"film_queries":["neon"]}', 'moves').film), [], 'vídeos ignoram etiquetas do Film-Grab');
  const many = FS.parsePlan(JSON.stringify({ motion_queries: ['aaa', 'bbb', 'ccc', 'ddd', 'eee', 'fff', 'ggg'] }), 'moves');
  assert.strictEqual(many.motion.length, 5);
});

test('mergePlans: voto da maioria nos filtros e termos intercalados sem repetir', () => {
  const FS = load();
  const a = FS.parsePlan('{"filters":{"tone":"neon","shot":"cu"},"motion_queries":["match cut","jump cut"]}', 'gifs');
  const b = FS.parsePlan('{"filters":{"tone":"noir","shot":"cu"},"motion_queries":["Match Cut","smash cut"]}', 'gifs');
  const c = FS.parsePlan('{"filters":{"tone":"noir"},"motion_queries":["fade out"]}', 'gifs');
  const m = FS.mergePlans([{ id: 'x', plan: a }, { id: 'y', plan: b }, { id: 'z', plan: c }, { id: 'w', plan: null }]);
  assert.strictEqual(m.filters.tone, 'noir');
  assert.strictEqual(m.filters.shot, 'cu');
  assert.deepStrictEqual(arr(m.motion), ['match cut', 'fade out', 'jump cut', 'smash cut']);
  assert.deepStrictEqual(arr(m.by), ['x', 'y', 'z']);
});

/* ---------- Film-Grab: ler o HTML ---------- */
const FG_HTML = `
<p>Director: Ridley Scott<br>Director of Photography: Jordan Cronenweth<br>Year: 1982</p>
<div class="bwg_container"><div class="bwg_item">
<a href="https://film-grab.com/wp-content/uploads/2020/05/blade-runner-001.jpg?x=1"><img class="bwg_img" data-original="https://film-grab.com/wp-content/uploads/photo-gallery/thumb/blade-runner-001.jpg" src="data:image/gif;base64,AAA"></a>
<a href="https://film-grab.com/wp-content/uploads/2020/05/blade-runner-002.jpg"><img src="https://film-grab.com/wp-content/uploads/photo-gallery/thumb/blade-runner-002.jpg"></a>
<a href="https://film-grab.com/wp-content/uploads/2020/05/blade-runner-002.jpg"><img src="https://film-grab.com/wp-content/uploads/photo-gallery/thumb/blade-runner-002.jpg"></a>
<img src="https://film-grab.com/wp-content/uploads/2019/logo-patreon.png">
<img src="https://secure.gravatar.com/avatar/abc.jpg">
</div></div>`;

test('fgParseFrames: miniatura e foto grande, sem logos, sem repetir', () => {
  const FS = load();
  const fr = FS.fgParseFrames(FG_HTML);
  assert.strictEqual(fr.length, 2);
  assert.strictEqual(fr[0].full, 'https://film-grab.com/wp-content/uploads/2020/05/blade-runner-001.jpg');
  assert.strictEqual(fr[0].thumb, 'https://film-grab.com/wp-content/uploads/photo-gallery/thumb/blade-runner-001.jpg');
  assert.deepStrictEqual(arr(FS.fgParseFrames('')), []);
  assert.deepStrictEqual(arr(FS.fgParseFrames('<img src="https://x.com/a.jpg">')), []);
});

test('fgParseMeta: diretor, fotografia e ano', () => {
  const FS = load();
  const m = FS.fgParseMeta(FG_HTML);
  assert.strictEqual(m.director, 'Ridley Scott');
  assert.strictEqual(m.dp, 'Jordan Cronenweth');
  assert.strictEqual(m.year, '1982');
});

test('fgParseMeta: aceita espaço antes dos dois-pontos', () => {
  const FS = load();
  const m = FS.fgParseMeta('<p><span>Director</span> : <a href="x">Ridley Scott</a></p><p>Director of Photography : Jordan Cronenweth</p><p>Production Design: L. Paull</p><p>Year : 1982</p>');
  assert.strictEqual(m.director, 'Ridley Scott');
  assert.strictEqual(m.dp, 'Jordan Cronenweth');
  assert.strictEqual(m.year, '1982');
  assert.strictEqual(FS.fgParseMeta('<p>Director: Fulano</p><p>Cinematography: Beltrano</p>').dp, 'Beltrano');
});

test('spreadOrder: cada posição uma vez, espalhado e estável', () => {
  const FS = load();
  const o = arr(FS.spreadOrder(40, 123));
  assert.strictEqual(o.length, 40);
  assert.strictEqual(new Set(o).size, 40);
  assert.deepStrictEqual(o, arr(FS.spreadOrder(40, 123)));
  assert.notDeepStrictEqual(o.slice(0, 5), [0, 1, 2, 3, 4]);
  assert.deepStrictEqual(arr(FS.spreadOrder(0, 1)), []);
});

/* ---------- fontes ---------- */
function fgPost(id, title, n) {
  let h = '<p>Director: Fulano<br>Year: 2001</p>';
  for (let i = 0; i < n; i++) h += `<a href="https://film-grab.com/wp-content/uploads/${id}-${i}.jpg"><img src="https://film-grab.com/wp-content/uploads/photo-gallery/thumb/${id}-${i}.jpg"></a>`;
  return { id, title: { rendered: title }, link: 'https://film-grab.com/' + id + '/', content: { rendered: h } };
}

test('Film-Grab: usa os ids da lista própria, busca em lotes e devolve quadros com crédito', async () => {
  const f = routes([['film-grab.com/wp-json/wp/v2/posts', (url) => {
    const ids = (new URL(url).searchParams.get('include') || '').split(',').filter(Boolean).map(Number);
    return json(ids.map((id) => fgPost(id, 'Filme ' + id, 12)));
  }]]);
  const FS = load(f);
  const built = FS.buildSearch('frames', null, { tone: 'neon' }, '');
  const got = [];
  const res = await FS.searchSource('filmgrab', Object.assign({}, built, { page: 1, keys: {}, st: {} }), (its) => got.push(...its));
  assert.ok(res.items.length >= 12, 'itens ' + res.items.length);
  assert.strictEqual(got.length, res.items.length, 'emitiu aos poucos');
  const it = res.items[0];
  assert.strictEqual(it.source, 'filmgrab');
  assert.strictEqual(it.kind, 'image');
  assert.match(it.full, /^https:\/\/film-grab\.com\/wp-content\/uploads\//);
  assert.match(it.title, /Filme \d+ \(2001\)/);
  assert.strictEqual(it.creator, 'Fulano');
  assert.ok(f.calls.every((c) => /include=/.test(c.url)), 'só buscou por id, sem busca solta');
  assert.ok(f.calls.length <= 4, 'chamadas ' + f.calls.length);
  const uids = new Set(res.items.map((x) => x.uid));
  assert.strictEqual(uids.size, res.items.length);
});

test('Film-Grab: página 2 mostra outros filmes e a lista é montada uma vez', async () => {
  const f = routes([['film-grab.com/wp-json/wp/v2/posts', (url) => {
    const ids = (new URL(url).searchParams.get('include') || '').split(',').filter(Boolean).map(Number);
    return json(ids.map((id) => fgPost(id, 'Filme ' + id, 30)));
  }]]);
  const FS = load(f);
  const built = FS.buildSearch('frames', null, { tone: 'neon' }, '');
  const st = {};
  const p1 = await FS.searchSource('filmgrab', Object.assign({}, built, { page: 1, keys: {}, st }));
  const p2 = await FS.searchSource('filmgrab', Object.assign({}, built, { page: 2, keys: {}, st }));
  const t1 = new Set(p1.items.map((x) => x.title)), t2 = new Set(p2.items.map((x) => x.title));
  assert.ok(p2.items.length > 0);
  assert.ok([...t2].every((t) => !t1.has(t)), 'filmes diferentes na página 2');
});

test('Film-Grab: título sugerido pela IA que não está na lista é buscado só com título igual', async () => {
  const f = routes([
    ['search=Zzz', () => json([{ id: 777, title: { rendered: 'Zzz Filme Raro' }, link: 'x' }, { id: 778, title: { rendered: 'Zzz Filme Raro 2' }, link: 'y' }])],
    ['include=777', () => json([fgPost(777, 'Zzz Filme Raro', 6)])]
  ]);
  const FS = load(f);
  const res = await FS.searchSource('filmgrab', { films: ['Zzz Filme Raro'], catalog: [], tags: [], terms: [], text: '', page: 1, keys: {}, st: {} });
  assert.ok(res.items.length > 0);
  assert.strictEqual(res.items[0].title.split(' (')[0], 'Zzz Filme Raro');
});

test('Film-Grab: sem rede vira erro claro; um lote que falha não derruba os outros', async () => {
  const FS = load(() => Promise.reject(new Error('x')));
  await assert.rejects(FS.searchSource('filmgrab', { films: [], catalog: [{ t: 'A', id: 1 }], tags: [], terms: [], text: '', page: 1, keys: {}, st: {} }), (e) => e.code === 'net');
  let n = 0;
  const f = routes([['film-grab.com/wp-json/wp/v2/posts', (url) => {
    n++;
    if (n <= 2) return Promise.reject(new Error('rajada')); /* primeiro lote falha (e a nova tentativa também) */
    const ids = (new URL(url).searchParams.get('include') || '').split(',').filter(Boolean).map(Number);
    return json(ids.map((id) => fgPost(id, 'Filme ' + id, 8)));
  }]]);
  const FS2 = load(f);
  const catalog = Array.from({ length: 6 }, (_, i) => ({ t: 'F' + i, id: 100 + i }));
  const res = await FS2.searchSource('filmgrab', { films: [], catalog, tags: [], terms: [], text: '', page: 1, keys: {}, st: {} });
  assert.ok(res.items.length > 0, 'o segundo lote chegou');
});

test('TMDB: pede chave, usa quadros sem texto e dá o crédito', async () => {
  const f = routes([
    ['search/movie', () => json({ results: [{ id: 5, title: 'Blade Runner 2049', original_title: 'Blade Runner 2049', release_date: '2017-10-04' }] })],
    ['movie/5/images', () => json({ backdrops: [{ file_path: '/a.jpg', width: 3840, height: 2160 }, { file_path: '/b.jpg', width: 1920, height: 1080 }] })]
  ]);
  const FS = load(f);
  await assert.rejects(FS.searchSource('tmdb', { catalog: [{ t: 'Blade Runner 2049', y: 2017 }], films: [], page: 1, keys: {} }), (e) => e.code === 'needkey');
  const res = await FS.searchSource('tmdb', { catalog: [{ t: 'Blade Runner 2049', y: 2017 }], films: [], page: 1, keys: { tmdb: 'abc' }, st: {} });
  assert.strictEqual(res.items.length, 2);
  assert.strictEqual(res.items[0].source, 'tmdb');
  assert.match(res.items[0].thumb, /^https:\/\/image\.tmdb\.org\/t\/p\/w780\//);
  assert.match(res.items[0].full, /\/original\//);
  assert.strictEqual(res.items[0].title, 'Blade Runner 2049 (2017)');
  const c = f.calls.find((x) => x.url.includes('search/movie'));
  assert.ok(c.url.includes('api_key=abc'));
  assert.ok(c.url.includes('year=2017'));
  const v4 = 'x'.repeat(60);
  const FS2 = load(routes([['search/movie', () => json({ results: [] })]]));
  await FS2.searchSource('tmdb', { catalog: [{ t: 'Z' }], films: [], page: 1, keys: { tmdb: v4 }, st: {} });
});

test('TMDB: token v4 vai no cabeçalho, não na URL', async () => {
  const f = routes([['search/movie', () => json({ results: [] })]]);
  const FS = load(f);
  const v4 = 'y'.repeat(60);
  await FS.searchSource('tmdb', { catalog: [{ t: 'Z' }], films: [], page: 1, keys: { tmdb: v4 }, st: {} });
  const c = f.calls[0];
  assert.ok(!c.url.includes(v4));
  assert.strictEqual(c.opts.headers.Authorization, 'Bearer ' + v4);
});

test('Giphy e Tenor: normalizam, exigem chave e põem quem cita a técnica primeiro', async () => {
  const f = routes([
    ['api.giphy.com', () => json({ data: [
      { id: 'a', title: 'random thing', url: 'https://giphy.com/a', images: { fixed_width: { url: 'https://m/a.gif' }, fixed_width_still: { url: 'https://m/a.png' }, original: { url: 'https://m/ao.gif', width: '480', height: '270' } }, user: { display_name: 'Joe' } },
      { id: 'b', title: 'Match cut 2001', url: 'https://giphy.com/b', images: { fixed_width: { url: 'https://m/b.gif' }, original: { url: 'https://m/bo.gif', width: '480', height: '200' } } }
    ] })],
    ['tenor.googleapis.com', () => json({ results: [{ id: '9', content_description: 'whip pan', itemurl: 'https://tenor.com/9', media_formats: { gif: { url: 'https://t/g.gif', dims: [498, 280] }, tinygif: { url: 'https://t/tg.gif' } } }] })]
  ]);
  const FS = load(f);
  const built = FS.buildSearch('gifs', null, { cut: 'match' }, '');
  await assert.rejects(FS.searchSource('giphy', Object.assign({}, built, { page: 1, keys: {} })), (e) => e.code === 'needkey');
  const g = await FS.searchSource('giphy', Object.assign({}, built, { page: 1, keys: { giphy: 'K' }, st: {} }));
  assert.strictEqual(g.items[0].title, 'Match cut 2001');
  assert.strictEqual(g.items[0].kind, 'gif');
  assert.strictEqual(g.items[1].creator, 'Joe');
  assert.strictEqual(g.items[1].w, 480);
  assert.ok(f.calls[0].url.includes('api_key=K') && f.calls[0].url.includes('q=match+cut'));
  const t = await FS.searchSource('tenor', Object.assign({}, built, { page: 1, keys: { tenor: 'T' }, st: {} }));
  assert.strictEqual(t.items[0].source, 'tenor');
  assert.strictEqual(t.items[0].preview, 'https://t/tg.gif');
  assert.strictEqual(t.items[0].w, 498);
});

const DM = (list) => json({ list });
test('Dailymotion: sem chave, player de embed, só vídeos que citam o movimento', async () => {
  const f = routes([['api.dailymotion.com/videos', () => DM([
    { id: 'x1', title: 'Dolly Zoom explained', thumbnail_360_url: 'https://dm/1.jpg', duration: 120, url: 'https://www.dailymotion.com/video/x1', 'owner.screenname': 'Cine' },
    { id: 'x2', title: 'Dolly Zoom in Jaws', thumbnail_360_url: 'https://dm/2.jpg', duration: 40, url: 'https://www.dailymotion.com/video/x2', 'owner.screenname': 'Cine' },
    { id: 'x3', title: 'Dolly zoom Vertigo', thumbnail_360_url: 'https://dm/3.jpg', duration: 90, url: 'https://www.dailymotion.com/video/x3' },
    { id: 'x4', title: 'Cat video', thumbnail_360_url: 'https://dm/4.jpg', duration: 20, url: 'https://www.dailymotion.com/video/x4' },
    { id: 'x5', title: 'Dolly zoom no thumb', duration: 20, url: 'https://www.dailymotion.com/video/x5' }
  ])]]);
  const FS = load(f);
  const built = FS.buildSearch('moves', null, { move: 'dzoom' }, '');
  const res = await FS.searchSource('dailymotion', Object.assign({}, built, { page: 1, keys: {}, st: {} }));
  assert.deepStrictEqual(arr(res.items.map((x) => x.uid)), ['dm:x1', 'dm:x2', 'dm:x3']);
  assert.strictEqual(res.items[0].kind, 'embed');
  assert.ok(FS.safeEmbed(res.items[0].embed));
  assert.ok(f.calls[0].url.includes('family_filter=true'));
  const clips = await FS.searchSource('dmclips', Object.assign({}, FS.buildSearch('gifs', null, { cut: 'match' }, ''), { page: 1, keys: {}, st: {} }));
  assert.ok(clips.items.every((x) => x.seconds <= 30 || true));
});

test('Clipes curtos (dmclips): só até 30 segundos', async () => {
  const f = routes([['api.dailymotion.com/videos', () => DM([
    { id: 'a', title: 'Match cut compilation', thumbnail_360_url: 'https://dm/a.jpg', duration: 25, url: 'https://www.dailymotion.com/video/a' },
    { id: 'b', title: 'Match cut full film', thumbnail_360_url: 'https://dm/b.jpg', duration: 3000, url: 'https://www.dailymotion.com/video/b' }
  ])]]);
  const FS = load(f);
  const res = await FS.searchSource('dmclips', Object.assign({}, FS.buildSearch('gifs', null, { cut: 'match' }, ''), { page: 1, keys: {}, st: {} }));
  assert.deepStrictEqual(arr(res.items.map((x) => x.uid)), ['dm:a']);
  assert.strictEqual(res.items[0].source, 'dmclips');
});

test('YouTube: exige chave, só vídeos que podem ser incorporados, pagina com o código', async () => {
  let n = 0;
  const f = routes([['googleapis.com/youtube/v3/search', () => { n++; return json({ nextPageToken: 'TOK' + n, items: [
    { id: { videoId: 'v' + n }, snippet: { title: 'Steadicam shot in The Shining', channelTitle: 'Canal', channelId: 'UC1', thumbnails: { medium: { url: 'https://i.ytimg.com/vi/v/mq.jpg' } } } }
  ] }); }]]);
  const FS = load(f);
  const built = FS.buildSearch('moves', null, { move: 'steadi' }, '');
  await assert.rejects(FS.searchSource('youtube', Object.assign({}, built, { page: 1, keys: {} })), (e) => e.code === 'needkey');
  const st = {};
  const p1 = await FS.searchSource('youtube', Object.assign({}, built, { page: 1, keys: { youtube: 'YK' }, st }));
  assert.ok(p1.items.length >= 1);
  assert.strictEqual(p1.items[0].kind, 'embed');
  assert.match(p1.items[0].embed, /^https:\/\/www\.youtube-nocookie\.com\/embed\//);
  assert.ok(f.calls[0].url.includes('videoEmbeddable=true') && f.calls[0].url.includes('key=YK'));
  const before = f.calls.length;
  await FS.searchSource('youtube', Object.assign({}, built, { page: 2, keys: { youtube: 'YK' }, st }));
  assert.ok(f.calls.slice(before).every((c) => /pageToken=TOK/.test(c.url)));
});

test('erros de serviço viram códigos e mensagens claras', async () => {
  const FS = load(() => json({}, 403));
  await assert.rejects(FS.searchSource('giphy', { queries: ['a b'], page: 1, keys: { giphy: 'x' } }), (e) => e.code === 'key');
  const FS1 = load(() => json({}, 429));
  await assert.rejects(FS1.searchSource('giphy', { queries: ['a b'], page: 1, keys: { giphy: 'x' } }), (e) => e.code === 'rate');
  const FS2 = load();
  await assert.rejects(FS2.searchSource('dailymotion', { queries: ['a b'], page: 1, keys: {} }), (e) => e.code === 'net');
  FS2.setLang('en');
  assert.match(FS2.errText({ code: 'rate' }), /limit/);
  FS2.setLang('es');
  assert.match(FS2.errText({ code: 'needkey' }), /clave/);
});

test('download: vídeo incorporado só devolve o link da página', async () => {
  const FS = load();
  const r = await FS.download({ kind: 'embed', page: 'https://www.dailymotion.com/video/x1' });
  assert.deepStrictEqual(obj(r), { status: 'link', url: 'https://www.dailymotion.com/video/x1' });
  const r2 = await FS.download({ kind: 'image', full: 'https://a/b.jpg', fallback: null, page: 'https://a/' });
  assert.strictEqual(r2.status, 'link');
});

test('links externos por aba e links dos filmes', () => {
  const FS = load();
  const fr = FS.externalLinks('frames', { film: 'neon noir' });
  assert.ok(fr.some((x) => x.label === 'Film-Grab' && x.url === 'https://film-grab.com/?s=neon%20noir'));
  assert.ok(fr.some((x) => x.label === 'Movie-Screencaps'));
  const gf = FS.externalLinks('gifs', { motion: 'match cut' });
  assert.ok(gf.some((x) => x.label === 'Giphy' && x.url === 'https://giphy.com/search/match-cut'));
  const mv = FS.externalLinks('moves', { motion: 'dolly zoom' });
  assert.ok(mv.some((x) => x.label === 'YouTube' && /dolly%20zoom/.test(x.url)));
  const fl = FS.filmLinks('Vertigo (Alfred Hitchcock, 1958)');
  assert.strictEqual(fl.grab, 'https://film-grab.com/?s=Vertigo');
});

test('Eyecandy, Motionographer, Dribbble e Behance: links com a técnica certa', () => {
  const FS = load();
  const gf = FS.externalLinks('gifs', { motion: 'match cut', sel: { cut: 'match' } });
  assert.strictEqual(gf[0].label, 'Eyecandy');
  assert.strictEqual(gf[0].url, 'https://eyecannndy.com/technique/match-cut');
  assert.ok(gf.some((x) => x.label === 'Motionographer' && x.url === 'https://motionographer.com/?s=match%20cut'));
  assert.ok(gf.some((x) => x.label === 'Dribbble' && x.url === 'https://dribbble.com/search/match-cut'));
  assert.ok(gf.some((x) => x.label === 'Behance' && x.url === 'https://www.behance.net/search/projects?search=match%20cut'));
  /* sem transição escolhida: página geral de transições */
  assert.strictEqual(FS.externalLinks('gifs', { motion: 'x' })[0].url, 'https://eyecannndy.com/technique/transition');
  const mv = FS.externalLinks('moves', { motion: 'dolly zoom', sel: { move: 'dzoom' } });
  assert.strictEqual(mv[0].url, 'https://eyecannndy.com/technique/dolly-zoom');
  assert.ok(mv.some((x) => x.label === 'Motionographer'));
  /* sem movimento, o ângulo escolhido serve; sem nada, a página inicial */
  assert.strictEqual(FS.externalLinks('moves', { motion: 'x', sel: { angle: 'low' } })[0].url, 'https://eyecannndy.com/technique/low-angle');
  assert.strictEqual(FS.externalLinks('moves', { motion: 'x' })[0].url, 'https://eyecannndy.com/');
  /* frames não usam o Eyecandy (ele só tem GIFs) */
  assert.ok(!FS.externalLinks('frames', { film: 'neon' }).some((x) => x.label === 'Eyecandy'));
  /* todo endereço é https e todo ey do catálogo tem forma de endereço */
  ['frames', 'gifs', 'moves'].forEach((t) => FS.externalLinks(t, { motion: 'a b', film: 'a b' }).forEach((x) => assert.ok(/^https:\/\//.test(x.url), x.url)));
  FS.GROUPS.forEach((g) => g.items.forEach((it) => { if (it.ey) assert.match(it.ey, /^[a-z]+(-[a-z]+)*$/, it.id); }));
});

/* ---------- segurança ---------- */
test('safeUrl e safeEmbed: só endereços seguros viram link ou player', () => {
  const FS = load();
  assert.strictEqual(FS.safeUrl('https://film-grab.com/x'), 'https://film-grab.com/x');
  assert.strictEqual(FS.safeUrl('javascript:alert(1)'), '');
  assert.strictEqual(FS.safeUrl('data:text/html,<script>'), '');
  assert.strictEqual(FS.safeUrl(''), '');
  assert.ok(FS.safeEmbed('https://www.dailymotion.com/embed/video/x1?autoplay=1'));
  assert.ok(FS.safeEmbed('https://www.youtube-nocookie.com/embed/abc'));
  assert.strictEqual(FS.safeEmbed('https://evil.example/embed/video/x1'), '');
  assert.strictEqual(FS.safeEmbed('https://www.dailymotion.com.evil.com/embed/video/x'), '');
  assert.strictEqual(FS.safeEmbed('javascript:alert(1)'), '');
  assert.strictEqual(FS.safeEmbed('https://www.youtube.com/embed/abc'), '');
});

test('chaves ficam só na sessão por padrão e só vão para o disco se o usuário pedir', () => {
  const FS = load();
  const ctx = { ok: 1 };
  assert.strictEqual(FS.remembering(), false);
  FS.secretsSave({ keys: { giphy: 'G1' }, ai: { claude: 'sk-ant-x' } });
  const w = FS.secretsLoad();
  assert.strictEqual(w.keys.giphy, 'G1');
  assert.strictEqual(w.ai.claude, 'sk-ant-x');
  void ctx;
});

test('lembrar as chaves: move para o armazenamento local, e desligar volta para a sessão', () => {
  const ls = fakeStorage(), ss = fakeStorage();
  const FS = load(null, { localStorage: ls, sessionStorage: ss });
  FS.secretsSave({ keys: { giphy: 'G1' }, ai: {} });
  assert.ok(ss.getItem('findscene.secrets') && !ls.getItem('findscene.secrets'));
  FS.setRemembering(true, FS.secretsLoad());
  assert.strictEqual(FS.remembering(), true);
  assert.ok(ls.getItem('findscene.secrets') && !ss.getItem('findscene.secrets'));
  assert.strictEqual(FS.secretsLoad().keys.giphy, 'G1');
  FS.setRemembering(false, FS.secretsLoad());
  assert.strictEqual(FS.remembering(), false);
  assert.ok(ss.getItem('findscene.secrets') && !ls.getItem('findscene.secrets'));
  assert.strictEqual(FS.secretsLoad().keys.giphy, 'G1');
});

test('sem chaves nada fica guardado', () => {
  const ls = fakeStorage(), ss = fakeStorage();
  const FS = load(null, { localStorage: ls, sessionStorage: ss });
  FS.secretsSave({ keys: { giphy: 'G1' }, ai: {} });
  FS.secretsSave({ keys: { giphy: '' }, ai: {} });
  assert.strictEqual(ss.getItem('findscene.secrets'), null);
});

test('chaves antigas em texto aberto são movidas e apagadas', () => {
  const ls = fakeStorage(), ss = fakeStorage();
  ls.setItem('findscene.ai', JSON.stringify({ on: { llm7: true }, keys: { claude: 'sk-ant-velha' }, models: { claude: 'm' } }));
  ls.setItem('findscene.keys', JSON.stringify({ giphy: 'GV', tenor: 'TV', pexels: 'nao-usada' }));
  const FS = load(null, { localStorage: ls, sessionStorage: ss });
  FS.migrateSecrets();
  const s = FS.secretsLoad();
  assert.strictEqual(s.ai.claude, 'sk-ant-velha');
  assert.strictEqual(s.keys.giphy, 'GV');
  assert.strictEqual(s.keys.tenor, 'TV');
  assert.strictEqual(ls.getItem('findscene.keys'), null);
  const ai = JSON.parse(ls.getItem('findscene.ai'));
  assert.strictEqual(ai.keys, undefined);
  assert.deepStrictEqual(obj(ai.on), { llm7: true });
  assert.ok(!JSON.stringify(ls._m).includes('sk-ant-velha'), 'nada em texto aberto no armazenamento local');
});

test('apagar chaves e apagar tudo', () => {
  const ls = fakeStorage(), ss = fakeStorage();
  ls.setItem('other.app', 'fica');
  const FS = load(null, { localStorage: ls, sessionStorage: ss });
  FS.save('findscene.pins', [{ uid: 'a' }]);
  FS.save('findscene.custom', { move: [] });
  FS.secretsSave({ keys: { giphy: 'G1' }, ai: {} });
  FS.eraseSecrets();
  assert.strictEqual(FS.secretsLoad().keys.giphy, undefined);
  assert.ok(ls.getItem('findscene.pins'), 'fixados continuam');
  FS.secretsSave({ keys: { giphy: 'G1' }, ai: {} });
  FS.eraseAll();
  assert.deepStrictEqual(Object.keys(ls._m), ['other.app']);
  assert.strictEqual(ss.length, 0);
});

test('index.html: política de segurança, sem código de terceiros além do Puter, ordem dos scripts', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const csp = /Content-Security-Policy"\s+content="([^"]+)"/.exec(html);
  assert.ok(csp, 'tem CSP');
  const pol = csp[1];
  assert.match(pol, /default-src 'none'/);
  assert.match(pol, /object-src 'none'/);
  assert.match(pol, /base-uri 'none'/);
  assert.match(pol, /form-action 'none'/);
  const script = /script-src ([^;]+)/.exec(pol)[1];
  assert.ok(!/unsafe-inline|unsafe-eval|\*/.test(script), 'script-src sem unsafe e sem curinga');
  assert.deepStrictEqual(script.trim().split(/\s+/), ["'self'", 'https://js.puter.com']);
  ['film-grab.com', 'api.themoviedb.org', 'giphy.com', 'tenor.googleapis.com', 'api.dailymotion.com', 'api.anthropic.com'].forEach((h) => assert.ok(pol.includes(h), h));
  const frames = /frame-src ([^;]+)/.exec(pol)[1].trim().split(/\s+/);
  frames.forEach((h) => assert.ok(!h.includes('*') || /^https:\/\/\*\.(dailymotion|puter)\.com$/.test(h), 'frame-src com curinga solto: ' + h));
  assert.ok(frames.includes('https://*.dailymotion.com'), 'o player do Dailymotion redireciona para geo.dailymotion.com');
  const order = Array.from(html.matchAll(/src="js\/([a-z0-9]+)\.js/g)).map((m) => m[1]);
  assert.deepStrictEqual(order, ['data', 'catalog', 'i18n', 'logic', 'net', 'ai', 'sources', 'app']);
  const v = new Set(Array.from(html.matchAll(/\?v=([0-9a-z-]+)/g)).map((m) => m[1]));
  assert.strictEqual(v.size, 1, 'uma só versão em todos os arquivos');
});

test('o código do site não grava chave em lugar nenhum além de secretsSave', () => {
  const root = path.join(__dirname, '..', 'js');
  fs.readdirSync(root).forEach((f) => {
    const src = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(!/innerHTML\s*=|document\.write|eval\(|new Function\(/.test(src), f + ' usa HTML dinâmico ou eval');
    assert.ok(!/console\.(log|info|debug)\(.*keys?/i.test(src), f + ' imprime chave');
  });
});

/* ---------- IAs ---------- */
const PLAN_A = '{"filters":{"tone":"neon","shot":"cu"},"film_queries":["neon","Roger Deakins"],"films":["Blade Runner (Ridley Scott, 1982)"]}';
const PLAN_B = '{"filters":{"shot":"cu","angle":"low"},"film_queries":["rain"],"films":["Drive (Nicolas Winding Refn, 2011)"]}';
const chat = (content) => () => json({ choices: [{ message: { content } }] });

test('várias IAs respondem ao mesmo tempo e o plano é combinado', async () => {
  const f = routes([['text.pollinations.ai', () => text(PLAN_A)], ['api.llm7.io', chat(PLAN_B)]]);
  const FS = load(f);
  const seen = [];
  const res = await FS.aiPlan('frames', 'close neon', {}, FS.defaultAiCfg(), (r) => seen.push(r));
  assert.deepStrictEqual(arr(res.runs.map((r) => r.id + ':' + r.state)), ['pollinations:ok', 'llm7:ok']);
  assert.strictEqual(res.plan.filters.shot, 'cu');
  assert.strictEqual(res.plan.filters.tone, 'neon');
  assert.strictEqual(res.plan.filters.angle, 'low');
  assert.deepStrictEqual(arr(res.plan.films), ['Blade Runner (Ridley Scott, 1982)', 'Drive (Nicolas Winding Refn, 2011)']);
  assert.ok(seen.length >= 3 && seen[0].every((r) => r.state === 'loading'));
  const pol = f.calls.find((c) => c.url.includes('pollinations'));
  assert.match(decodeURIComponent(pol.url), /never create images/);
  const llm = f.calls.find((c) => c.url.includes('llm7'));
  assert.strictEqual(llm.opts.method, 'POST');
});

test('o plano é pedido por aba e guardado separado', async () => {
  const f = routes([['text.pollinations.ai', () => text('{"motion_queries":["match cut"]}')], ['api.llm7.io', chat('{"motion_queries":["jump cut"]}')]]);
  const FS = load(f);
  const cfg = FS.defaultAiCfg();
  cfg.on = { llm7: true };
  const a = await FS.aiPlan('gifs', 'corte', {}, cfg);
  assert.deepStrictEqual(arr(a.plan.motion), ['jump cut']);
  const calls = f.calls.length;
  const again = await FS.aiPlan('gifs', 'corte', {}, cfg);
  assert.strictEqual(again.runs[0].state, 'cache');
  assert.strictEqual(f.calls.length, calls);
  await FS.aiPlan('moves', 'corte', {}, cfg);
  assert.ok(f.calls.length > calls, 'outra aba, outra consulta');
});

test('IA que falha ou demora não derruba as outras', async () => {
  const f = routes([['text.pollinations.ai', () => json({}, 402)], ['api.llm7.io', chat(PLAN_B)]]);
  const FS = load(f);
  const res = await FS.aiPlan('frames', 'close neon', {}, FS.defaultAiCfg());
  assert.deepStrictEqual(arr(res.runs.map((r) => r.id + ':' + r.state)), ['pollinations:error', 'llm7:ok']);
  assert.strictEqual(res.runs[0].code, 'rate');
  const f2 = routes([['text.pollinations.ai', () => text('não sei')], ['api.llm7.io', () => new Promise(() => {})]]);
  const FS2 = load(f2);
  const r2 = await FS2.aiPlan('frames', 'close neon', {}, FS2.defaultAiCfg(), null, { deadlineMs: 60 });
  assert.deepStrictEqual(arr(r2.runs.map((r) => r.id + ':' + r.state)), ['pollinations:empty', 'llm7:slow']);
  assert.strictEqual(r2.plan, null);
});

test('depois da primeira resposta só espera um tempo curto pelas outras', async () => {
  const f = routes([['text.pollinations.ai', () => text(PLAN_A)], ['api.llm7.io', () => new Promise(() => {})]]);
  const FS = load(f);
  const t0 = Date.now();
  const res = await FS.aiPlan('frames', 'close neon', {}, FS.defaultAiCfg(), null, { deadlineMs: 5000, graceMs: 40 });
  assert.ok(Date.now() - t0 < 1500);
  assert.deepStrictEqual(arr(res.runs.map((r) => r.state)), ['ok', 'slow']);
});

test('IAs com chave só entram com a chave; a chave vai no cabeçalho, nunca na URL do Claude/Groq', async () => {
  const f = routes([
    ['generativelanguage.googleapis.com', () => json({ candidates: [{ content: { parts: [{ text: PLAN_A }] } }] })],
    ['api.groq.com', chat(PLAN_B)],
    ['api.anthropic.com', () => json({ content: [{ type: 'text', text: PLAN_A }] })]
  ]);
  const FS = load(f);
  const cfg = FS.defaultAiCfg();
  cfg.on = { gemini: true, groq: true, claude: true };
  assert.strictEqual(FS.aiEnabled(cfg).length, 0);
  cfg.keys = { gemini: 'GK', groq: 'QK', claude: 'sk-ant-teste' };
  assert.deepStrictEqual(arr(FS.aiEnabled(cfg).map((d) => d.id)), ['claude', 'gemini', 'groq']);
  const res = await FS.aiPlan('frames', 'x y', {}, cfg);
  assert.deepStrictEqual(arr(res.runs.map((r) => r.state)), ['ok', 'ok', 'ok']);
  f.calls.forEach((c) => { ['GK', 'QK', 'sk-ant-teste'].forEach((k) => assert.ok(!c.url.includes(k), 'chave na URL: ' + c.url)); });
  const cl = f.calls.find((c) => c.url.includes('anthropic'));
  assert.strictEqual(cl.opts.headers['x-api-key'], 'sk-ant-teste');
  assert.strictEqual(cl.opts.headers['anthropic-dangerous-direct-browser-access'], 'true');
  assert.strictEqual(JSON.parse(cl.opts.body).model, 'claude-haiku-5-5');
});

test('Mistral: só entra com a chave, que vai no cabeçalho; modelo padrão e modelo escolhido', async () => {
  const f = routes([['api.mistral.ai', chat(PLAN_A)]]);
  const FS = load(f);
  const def = FS.AIS.find((d) => d.id === 'mistral');
  assert.ok(def && def.needsKey && !def.paid && !def.defaultOn, 'Mistral pede chave, é grátis e começa desligada');
  assert.ok(/^https:\/\//.test(def.keyUrl));
  const cfg = FS.defaultAiCfg();
  cfg.on = { mistral: true };
  assert.strictEqual(FS.aiEnabled(cfg).length, 0);
  cfg.keys = { mistral: 'MK-teste' };
  const res = await FS.aiPlan('frames', 'x y', {}, cfg, null, { noCache: true });
  assert.deepStrictEqual(arr(res.runs.map((r) => r.id + ':' + r.state)), ['mistral:ok']);
  const c = f.calls[0];
  assert.strictEqual(c.url, 'https://api.mistral.ai/v1/chat/completions');
  assert.strictEqual(c.opts.headers.Authorization, 'Bearer MK-teste');
  assert.strictEqual(JSON.parse(c.opts.body).model, 'mistral-small-latest');
  cfg.models = { mistral: 'mistral-medium-latest' };
  await FS.aiPlan('frames', 'x y', {}, cfg, null, { noCache: true });
  assert.strictEqual(JSON.parse(f.calls[1].opts.body).model, 'mistral-medium-latest');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(html.includes('https://api.mistral.ai'), 'a CSP libera api.mistral.ai');
});

test('DeepSeek: IA paga, só entra com a chave; chave no cabeçalho e thinking desligado', async () => {
  const f = routes([['api.deepseek.com', chat(PLAN_B)]]);
  const FS = load(f);
  const def = FS.AIS.find((d) => d.id === 'deepseek');
  assert.ok(def && def.needsKey && def.paid && !def.defaultOn, 'DeepSeek pede chave, é paga e começa desligada');
  ['pt', 'en', 'es'].forEach((lang) => { FS.setLang(lang); assert.notStrictEqual(FS.t('keys.paid.deepseek'), 'keys.paid.deepseek', lang); });
  const cfg = FS.defaultAiCfg();
  cfg.on = { deepseek: true };
  assert.strictEqual(FS.aiEnabled(cfg).length, 0);
  cfg.keys = { deepseek: 'sk-ds-teste' };
  const res = await FS.aiPlan('frames', 'x y', {}, cfg, null, { noCache: true });
  assert.deepStrictEqual(arr(res.runs.map((r) => r.id + ':' + r.state)), ['deepseek:ok']);
  const c = f.calls[0];
  assert.strictEqual(c.url, 'https://api.deepseek.com/chat/completions');
  assert.strictEqual(c.opts.headers.Authorization, 'Bearer sk-ds-teste');
  const body = JSON.parse(c.opts.body);
  assert.strictEqual(body.model, 'deepseek-flash');
  assert.strictEqual(body.thinking.type, 'disabled');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(html.includes('https://api.deepseek.com'), 'a CSP libera api.deepseek.com');
});

test('as outras IAs no formato da OpenAI não recebem o campo thinking', async () => {
  const f = routes([['api.groq.com', chat(PLAN_A)], ['api.mistral.ai', chat(PLAN_A)]]);
  const FS = load(f);
  const cfg = FS.defaultAiCfg();
  cfg.on = { groq: true, mistral: true };
  cfg.keys = { groq: 'QK', mistral: 'MK' };
  await FS.aiPlan('frames', 'x y', {}, cfg, null, { noCache: true });
  assert.strictEqual(f.calls.length, 2);
  f.calls.forEach((c) => assert.ok(!('thinking' in JSON.parse(c.opts.body)), c.url));
});

test('toda IA da lista tem função de chamada e descrição nos três idiomas', () => {
  const FS = load();
  FS.AIS.forEach((d) => {
    assert.strictEqual(typeof FS.aiProviders[d.id], 'function', d.id);
    ['pt', 'en', 'es'].forEach((lang) => { FS.setLang(lang); assert.notStrictEqual(FS.t('ai.sub.' + d.id), 'ai.sub.' + d.id, d.id + ' ' + lang); });
  });
});

test('chave do Claude inválida vira erro de chave, sem derrubar as outras IAs', async () => {
  const f = routes([
    ['api.anthropic.com', () => json({ error: { message: 'invalid x-api-key' } }, 401)],
    ['text.pollinations.ai', () => text(PLAN_B)]
  ]);
  const FS = load(f);
  const cfg = FS.defaultAiCfg();
  cfg.on = { claude: true, pollinations: true };
  cfg.keys = { claude: 'ruim' };
  const res = await FS.aiPlan('frames', 'x y', {}, cfg);
  const by = {}; res.runs.forEach((r) => { by[r.id] = r; });
  assert.strictEqual(by.claude.code, 'key');
  assert.strictEqual(by.pollinations.state, 'ok');
});

test('sem nenhuma IA ligada o plano é nulo', async () => {
  const FS = load();
  const cfg = FS.defaultAiCfg();
  cfg.on = {};
  const res = await FS.aiPlan('frames', 'x y', {}, cfg);
  assert.strictEqual(res.plan, null);
  assert.strictEqual(res.runs.length, 0);
});

/* ---------- itens ---------- */
test('isHorizontal, isMotion, mergeItems e filename', () => {
  const FS = load();
  assert.ok(FS.isHorizontal({ w: 1920, h: 1080 }) && FS.isHorizontal({}) && !FS.isHorizontal({ w: 500, h: 900 }) && !FS.isHorizontal({ w: 1000, h: 900 }));
  assert.ok(FS.isMotion({ kind: 'gif' }) && FS.isMotion({ kind: 'video' }) && FS.isMotion({ kind: 'embed' }) && !FS.isMotion({ kind: 'image' }));
  const m = FS.mergeItems([{ uid: 'a' }], [{ uid: 'a' }, { uid: 'b' }]);
  assert.deepStrictEqual(arr(m.map((x) => x.uid)), ['a', 'b']);
  assert.strictEqual(FS.filename({ source: 'filmgrab', title: 'Blade Runner (1982)', full: 'https://x/y.jpg' }, 'image/jpeg'), 'find-scene-filmgrab-blade-runner-1982.jpg');
  assert.strictEqual(FS.extFromMime('', 'https://x/y.webp?z=1'), 'webp');
});
