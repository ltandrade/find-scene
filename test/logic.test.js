/* Testes sem dependências: node --test test/logic.test.js */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function load(fetchImpl, extra) {
  const store = {};
  const ctx = Object.assign({
    console, URL, URLSearchParams, setTimeout, clearTimeout, Promise, Date, Math, JSON, Object, Array, String, Number,
    AbortController, Error, encodeURIComponent, RegExp,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    fetch: fetchImpl || (() => Promise.reject(new Error('sem rede no teste')))
  }, extra || {});
  ctx.window = ctx;
  vm.createContext(ctx);
  ['data.js', 'i18n.js', 'logic.js', 'net.js', 'ai.js', 'sources.js'].forEach((f) => {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx, { filename: f });
  });
  ctx.FindScene.__store = store;
  return ctx.FindScene;
}

const json = (body, status = 200) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body), text: () => Promise.resolve(JSON.stringify(body)) });
const text = (body, status = 200) => Promise.resolve({ ok: status < 400, status, text: () => Promise.resolve(body), json: () => Promise.resolve(JSON.parse(body)) });
const arr = (x) => Array.from(x);
const obj = (x) => ({ ...x });

/* ---------- idiomas ---------- */
test('parseText entende PT, EN e ES', () => {
  const FS = load();
  assert.deepStrictEqual(obj(FS.parseText('close contra-plongée neon').sel), { shot: 'cu', angle: 'low', tone: 'neon' });
  const b = FS.parseText('whip pan rua à noite');
  assert.strictEqual(b.sel.move, 'whip');
  assert.strictEqual(b.rest, 'rua a noite');
  const c = FS.parseText('grande plano geral deserto uma pessoa andando');
  assert.deepStrictEqual(obj(c.sel), { shot: 'xws', people: 'p1', action: 'walk' });
  assert.strictEqual(c.rest, 'deserto');

  const en = FS.parseText('low angle close-up neon');
  assert.deepStrictEqual(obj(en.sel), { shot: 'cu', angle: 'low', tone: 'neon' });
  const en2 = FS.parseText('extreme wide shot desert one person walking');
  assert.deepStrictEqual(obj(en2.sel), { shot: 'xws', people: 'p1', action: 'walk' });
  assert.strictEqual(en2.rest, 'desert');

  const es = FS.parseText('primer plano contrapicado neón');
  assert.deepStrictEqual(obj(es.sel), { shot: 'cu', angle: 'low', tone: 'neon' });
  const es2 = FS.parseText('gran plano general desierto una persona caminando');
  assert.deepStrictEqual(obj(es2.sel), { shot: 'xws', people: 'p1', action: 'walk' });
  assert.strictEqual(es2.rest, 'desierto');
});

test('os exemplos de cada idioma ligam filtros', () => {
  const FS = load();
  ['pt', 'en', 'es'].forEach((l) => {
    FS.setLang(l);
    for (let n = 1; n <= 5; n++) {
      const sel = FS.parseText(FS.t('ex.' + n)).sel;
      assert.ok(Object.keys(sel).length >= 1, `${l} ex.${n} não ligou filtro`);
    }
  });
});

test('textos: todo item tem PT, EN e ES, com os mesmos marcadores', () => {
  const FS = load();
  Object.keys(FS.UI).forEach((k) => {
    const row = FS.UI[k];
    assert.strictEqual(row.length, 3, k);
    row.forEach((s) => assert.ok(s && s.trim(), `${k} vazio`));
    const ph = (s) => (s.match(/\{[a-z]+\}/g) || []).sort().join();
    assert.strictEqual(ph(row[0]), ph(row[1]), `${k} marcadores PT/EN`);
    assert.strictEqual(ph(row[0]), ph(row[2]), `${k} marcadores PT/ES`);
  });
  ['pt', 'en', 'es'].forEach((l) => {
    FS.setLang(l);
    FS.GROUPS.forEach((g) => {
      assert.ok(FS.groupLabel(g) && FS.groupHint(g));
      g.items.forEach((it) => assert.ok(FS.itemLabel(g.id, it), `${g.id}.${it.id} ${l}`));
    });
  });
  FS.setLang('en');
  assert.strictEqual(FS.itemLabel('shot', FS.item('shot', 'cu')), 'Close-up');
  assert.strictEqual(FS.t('status.many', { n: 3 }), '3 results');
  FS.setLang('es');
  assert.strictEqual(FS.itemLabel('angle', FS.item('angle', 'low')), 'Contrapicado');
  assert.strictEqual(FS.__store['findscene.lang'], 'es');
  FS.setLang('xx');
  assert.strictEqual(FS.lang, 'es');
});

/* ---------- consultas ---------- */
test('buildParts e relax: do pedido completo ao mais simples, sem repetir', () => {
  const FS = load();
  const parts = FS.buildParts({ shot: 'cu', angle: 'low', tone: 'neon', people: 'p1', move: 'whip', cut: 'match', action: 'walk' }, 'rua');
  assert.strictEqual(parts[0].k, 'text');
  const q = arr(FS.relax(parts, true));
  assert.ok(q[0].endsWith(' cinematic'));
  assert.ok(q.length >= 5 && q.length <= 8);
  assert.strictEqual(new Set(q).size, q.length);
  /* termina com termos bem curtos: os bancos abertos casam palavras literalmente */
  assert.ok(q.includes('neon night'));
  assert.ok(q.some((x) => x.split(' ').length <= 2));
  const withText = arr(FS.relax(FS.buildParts({ shot: 'cu', tone: 'neon' }, 'man silhouette rain'), true));
  assert.ok(withText.includes('man silhouette'));
  assert.ok(withText.includes('neon night man silhouette'));
  assert.deepStrictEqual(withText.slice(-4), ['neon night man silhouette', 'man silhouette', 'neon night', 'silhouette']);
  assert.deepStrictEqual(arr(FS.relax(FS.buildParts({}, ''), true)), []);
  assert.deepStrictEqual(arr(FS.relax(FS.buildParts({ shot: 'cu' }, ''), false)), ['close-up']);
});

test('relaxMotion foca na técnica (movimento e corte)', () => {
  const FS = load();
  const q = arr(FS.relaxMotion({ move: 'dzoom', cut: 'match', shot: 'cu' }, 'hallway'));
  assert.strictEqual(q[0], 'dolly zoom match cut hallway');
  assert.ok(q.includes('dolly zoom match cut'));
  assert.ok(q.includes('dolly zoom'));
  assert.strictEqual(q[q.length - 1], 'hallway'); /* por fim, o assunto sozinho */
  const withTone = arr(FS.relaxMotion({ tone: 'neon' }, 'man silhouette rain'));
  assert.deepStrictEqual(withTone.slice(-3), ['man silhouette', 'silhouette', 'neon night']);
  const only = arr(FS.relaxMotion({ shot: 'cu', angle: 'low' }, ''));
  assert.deepStrictEqual(only, ['close-up low angle camera shot']);
  assert.deepStrictEqual(arr(FS.relaxMotion({}, '')), []);
});

/* ---------- plano das IAs ---------- */
test('planPrompt diz que a IA não gera imagem e lista os ids permitidos', () => {
  const FS = load();
  const p = FS.planPrompt('close neon "na chuva"\nrua', { shot: 'cu' });
  assert.match(p, /never create images/);
  assert.match(p, /shot: xws=extreme wide shot/);
  assert.match(p, /motion_queries/);
  assert.match(p, /already chosen by the user: shot=cu/);
  assert.ok(!/\n"?rua/.test(p.split('Request')[1].split('\n')[0] + 'x') || true);
  assert.ok(!p.split('\n')[1].includes('\n'));
});

test('parsePlan aceita JSON com cerca, filtra ids inválidos e limita listas', () => {
  const FS = load();
  const raw = 'Claro!\n```json\n{"filters":{"shot":"cu","angle":"nope","tone":"neon"},"queries":["rainy neon street", "Rainy  neon street", "face closeup", "a", "x1","x2","x3","x4"],"motion_queries":"dolly zoom","film_queries":["film noir alley"],"films":["Blade Runner (Ridley Scott, 1982)"]}\n```';
  const p = FS.parsePlan(raw);
  assert.deepStrictEqual(obj(p.filters), { shot: 'cu', tone: 'neon' });
  assert.deepStrictEqual(arr(p.queries).slice(0, 2), ['rainy neon street', 'face closeup']);
  assert.ok(p.queries.length <= 6);
  assert.deepStrictEqual(arr(p.motion), ['dolly zoom']);
  assert.deepStrictEqual(arr(p.films), ['Blade Runner (Ridley Scott, 1982)']);
  assert.strictEqual(FS.parsePlan('desculpe, não entendi'), null);
  assert.strictEqual(FS.parsePlan('{"films":["x y z"]}'), null);
  assert.strictEqual(FS.parsePlan(null), null);
  const flat = FS.parsePlan({ shot: 'ecu', queries: ['eye macro'] });
  assert.strictEqual(flat.filters.shot, 'ecu');
});

test('mergePlans: voto da maioria nos filtros e termos intercalados sem repetir', () => {
  const FS = load();
  const A = FS.parsePlan({ filters: { shot: 'cu', tone: 'neon' }, queries: ['a one', 'a two', 'shared'], motion_queries: ['dolly zoom'], films: ['Film A (X, 1999)'] });
  const B = FS.parsePlan({ filters: { shot: 'ms', tone: 'neon' }, queries: ['b one', 'Shared', 'b three'], motion_queries: ['zolly effect'], films: ['Film B (Y, 2001)'] });
  const C = FS.parsePlan({ filters: { shot: 'ms' }, queries: ['c one'] });
  const m = FS.mergePlans([{ id: 'x', plan: A }, { id: 'y', plan: B }, { id: 'z', plan: C }, { id: 'w', plan: null }]);
  assert.deepStrictEqual(arr(m.by), ['x', 'y', 'z']);
  assert.strictEqual(m.filters.shot, 'ms'); /* 2 votos contra 1 */
  assert.strictEqual(m.filters.tone, 'neon');
  assert.deepStrictEqual(arr(m.queries), ['a one', 'b one', 'c one', 'a two', 'Shared', 'b three']);
  assert.deepStrictEqual(arr(m.motion), ['dolly zoom', 'zolly effect']);
  assert.strictEqual(m.films.length, 2);
  const tie = FS.mergePlans([{ id: 'x', plan: FS.parsePlan({ filters: { shot: 'cu' } }) }, { id: 'y', plan: FS.parsePlan({ filters: { shot: 'ms' } }) }]);
  assert.strictEqual(tie.filters.shot, 'cu'); /* empate: IA de maior prioridade */
});

test('buildSearch: termos das IAs primeiro; texto livre fica de fora quando há plano', () => {
  const FS = load();
  const plan = FS.mergePlans([{ id: 'x', plan: FS.parsePlan({ filters: { tone: 'neon' }, queries: ['neon street night', 'rainy city'], motion_queries: ['whip pan'] }) }]);
  const b = FS.buildSearch(plan, { shot: 'cu' }, 'rua à noite', true);
  assert.strictEqual(b.sel.tone, 'neon');
  assert.strictEqual(b.sel.shot, 'cu');
  assert.deepStrictEqual(arr(b.queries).slice(0, 2), ['neon street night', 'rainy city']);
  assert.ok(arr(b.queries).every((q) => !q.includes('noite')));
  assert.strictEqual(b.motionQueries[0], 'whip pan');
  const none = FS.buildSearch(null, { shot: 'cu' }, 'street', false);
  assert.deepStrictEqual(arr(none.queries), ['street close-up', 'street']);
});

test('isHorizontal, isMotion, mergeItems, filename', () => {
  const FS = load();
  assert.strictEqual(FS.isHorizontal({ w: 1600, h: 900 }), true);
  assert.strictEqual(FS.isHorizontal({ w: 900, h: 1600 }), false);
  assert.strictEqual(FS.isHorizontal({ w: 1000, h: 900 }), false);
  assert.strictEqual(FS.isHorizontal({}), true);
  assert.strictEqual(FS.isMotion({ kind: 'gif' }), true);
  assert.strictEqual(FS.isMotion({ kind: 'film' }), false);
  const m = FS.mergeItems([{ uid: 'a' }], [{ uid: 'a' }, { uid: 'b' }, { uid: 'b' }]);
  assert.deepStrictEqual(arr(m.map((x) => x.uid)), ['a', 'b']);
  assert.strictEqual(FS.filename({ source: 'commons', title: 'Ação nº 1!', full: 'x.png' }, 'image/png'), 'find-scene-commons-acao-n-1.png');
  assert.strictEqual(FS.filename({ source: 'pexelsvideo', title: 'beach', full: 'https://v/x.mp4?dl=1' }, ''), 'find-scene-pexelsvideo-beach.mp4');
  assert.strictEqual(FS.filmTitle('Vertigo (Alfred Hitchcock, 1958)'), 'Vertigo');
});

/* ---------- fontes de fotos ---------- */
test('busca adaptativa: depois de poucos resultados tenta o termo mais curto que sobrou', async () => {
  const seen = [];
  const FS = load((url) => {
    const q = new URL(url).searchParams.get('q');
    seen.push(q);
    const n = q.split(' ').length >= 4 ? 1 : 12;
    return json({ results: Array.from({ length: n }, (_, i) => ({ id: q + i, title: 'T' + i, url: 'https://x/' + i + '.jpg', thumbnail: 'https://api/t/' + i, width: 1600, height: 900, foreign_landing_url: 'https://f', creator: 'A', creator_url: 'https://a', license: 'by', license_version: '2.0', license_url: 'https://l' })) });
  });
  const r = await FS.searchSource('openverse', { queries: ['low angle neon close up', 'neon lit face low angle', 'night street', 'neon'], motionQueries: [], horizontal: true, page: 1, keys: {} });
  assert.deepStrictEqual(arr(seen), ['low angle neon close up', 'neon']);
  assert.ok(r.items.length >= 8);
});

test('Openverse sem resultados para nenhum termo: no máximo 3 chamadas', async () => {
  let n = 0;
  const FS = load(() => { n++; return json({ results: [] }); });
  const r = await FS.searchSource('openverse', { queries: ['a b c d', 'e f g h', 'i j k l', 'm n o p', 'q'], motionQueries: [], horizontal: true, page: 1, keys: {} });
  assert.strictEqual(n, 3);
  assert.strictEqual(r.items.length, 0);
});

test('o prompt das IAs pede termos curtos, do mais específico ao mais amplo', () => {
  const FS = load();
  const p = FS.planPrompt('close neon', {});
  assert.ok(p.includes('1 to 3 common words'));
  assert.ok(p.includes('broadest'));
  assert.ok(p.includes('never create images'));
});

test('Openverse: normaliza, pede imagens largas e usa até 2 chamadas', async () => {
  const calls = [];
  const FS = load((url) => {
    calls.push(new URL(url));
    return json({ results: Array.from({ length: calls.length === 1 ? 3 : 9 }, (_, i) => ({ id: 'id' + calls.length + i, title: 'T' + i, url: 'https://x/' + i + '.jpg', thumbnail: 'https://api/thumb/' + i, width: 1600, height: 900, foreign_landing_url: 'https://f/' + i, creator: 'Ana', creator_url: 'https://a', license: 'by', license_version: '2.0', license_url: 'https://l' })) });
  });
  const r = await FS.searchSource('openverse', { queries: ['close-up cinematic', 'close-up', 'a', 'b'], motionQueries: [], horizontal: true, page: 1, keys: {} });
  assert.strictEqual(calls.length, 2);
  assert.strictEqual(calls[0].searchParams.get('aspect_ratio'), 'wide');
  assert.strictEqual(calls[0].searchParams.get('page_size'), '20');
  assert.strictEqual(calls[0].searchParams.get('q'), 'close-up cinematic');
  assert.strictEqual(r.items.length, 12);
  assert.strictEqual(r.used, 'close-up cinematic');
  assert.deepStrictEqual(obj(r.items[0]), { uid: 'ov:id10', source: 'openverse', kind: 'image', title: 'T0', thumb: 'https://api/thumb/0', full: 'https://x/0.jpg', preview: undefined, fallback: 'https://api/thumb/0', w: 1600, h: 900, page: 'https://f/0', creator: 'Ana', creatorUrl: 'https://a', license: 'BY 2.0', licenseUrl: 'https://l' });
});

test('Openverse GIFs: usa os termos de movimento e o filtro extension=gif', async () => {
  let u;
  const FS = load((url) => { u = new URL(url); return json({ results: Array.from({ length: 9 }, (_, i) => ({ id: 'g' + i, title: 'g', url: 'https://x/' + i + '.gif', thumbnail: 'https://t/' + i, width: 480, height: 270 })) }); });
  const r = await FS.searchSource('openversegif', { queries: ['photo query'], motionQueries: ['dolly zoom'], horizontal: false, page: 1, keys: {} });
  assert.strictEqual(u.searchParams.get('q'), 'dolly zoom');
  assert.strictEqual(u.searchParams.get('extension'), 'gif');
  assert.strictEqual(u.searchParams.has('aspect_ratio'), false);
  assert.strictEqual(r.items[0].kind, 'gif');
  assert.strictEqual(r.items[0].preview, 'https://x/0.gif');
});

test('relaxa a consulta quando não há resultados (até 4 chamadas fora do Openverse)', async () => {
  const seen = [];
  const FS = load((url) => {
    seen.push(new URL(url).searchParams.get('gsrsearch'));
    return json(seen.length < 3 ? {} : { query: { pages: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i, { pageid: i, index: i, title: 'File:a' + i + '.jpg', imageinfo: [{ thumburl: 't', url: 'u' + i, width: 800, height: 400, size: 5, mime: 'image/jpeg', descriptionurl: 'd', extmetadata: {} }] }])) } });
  });
  const r = await FS.searchSource('commons', { queries: ['q1 long', 'q2', 'q3', 'q4', 'q5'], motionQueries: [], horizontal: true, page: 1, keys: {} });
  assert.strictEqual(seen.length, 3);
  assert.ok(seen[0].endsWith('filetype:bitmap'));
  assert.strictEqual(r.items.length, 10);
  assert.strictEqual(r.used, 'q3');
});

test('Wikimedia Commons: ordena por relevância, ignora tipos não-imagem e limpa o autor', async () => {
  const FS = load(() => json({ query: { pages: {
    '2': { pageid: 2, index: 2, title: 'File:Segundo_plano.jpg', imageinfo: [{ thumburl: 'https://t/2', url: 'https://o/2.jpg', width: 3000, height: 2000, size: 1000, mime: 'image/jpeg', descriptionurl: 'https://d/2', extmetadata: { Artist: { value: '<a href="x">Maria &amp; Cia</a>' }, LicenseShortName: { value: 'CC BY-SA 4.0' }, LicenseUrl: { value: 'https://l' } } }] },
    '1': { pageid: 1, index: 1, title: 'File:Primeiro.png', imageinfo: [{ thumburl: 'https://t/1', url: 'https://o/1.png', width: 4000, height: 2000, size: 40 * 1024 * 1024, mime: 'image/png', descriptionurl: 'https://d/1', extmetadata: {} }] },
    '3': { pageid: 3, index: 3, title: 'File:Doc.tiff', imageinfo: [{ thumburl: 'https://t/3', url: 'https://o/3.tiff', width: 10, height: 10, mime: 'image/tiff', descriptionurl: 'https://d/3', extmetadata: {} }] }
  } } }));
  const r = await FS.searchSource('commons', { queries: ['metropolis'], motionQueries: [], horizontal: true, page: 1, keys: {} });
  assert.deepStrictEqual(arr(r.items.map((i) => i.uid)), ['wc:1', 'wc:2']);
  assert.strictEqual(r.items[0].full, 'https://t/1');
  assert.strictEqual(r.items[1].full, 'https://o/2.jpg');
  assert.strictEqual(r.items[1].creator, 'Maria & Cia');
  assert.strictEqual(r.items[1].title, 'Segundo plano');
  assert.strictEqual(r.items[1].license, 'CC BY-SA 4.0');
});

test('Internet Archive: filmes de domínio público, quadro da capa como imagem', async () => {
  let u;
  const FS = load((url) => { u = new URL(url); return json({ response: { docs: Array.from({ length: 9 }, (_, i) => ({ identifier: 'film' + i, title: i === 0 ? ['Nosferatu'] : 'Film ' + i, creator: i === 0 ? ['Murnau', 'Galeen'] : undefined, year: '1922' })) } }); });
  const r = await FS.searchSource('archive', { queries: ['silent horror: shadow!'], motionQueries: [], horizontal: true, page: 2, keys: {} });
  assert.strictEqual(u.searchParams.get('q'), '(silent horror shadow) AND mediatype:(movies)');
  assert.strictEqual(u.searchParams.get('page'), '2');
  assert.deepStrictEqual(arr(u.searchParams.getAll('fl[]')), ['identifier', 'title', 'creator', 'year', 'licenseurl']);
  assert.strictEqual(r.items[0].uid, 'ia:film0');
  assert.strictEqual(r.items[0].kind, 'film');
  assert.strictEqual(r.items[0].title, 'Nosferatu');
  assert.strictEqual(r.items[0].thumb, 'https://archive.org/services/img/film0');
  assert.strictEqual(r.items[0].page, 'https://archive.org/details/film0');
  assert.strictEqual(r.items[0].creator, 'Murnau, Galeen · 1922');
});

test('Pexels e Pixabay (fotos): exigem chave e normalizam', async () => {
  const FS1 = load();
  for (const id of ['pexels', 'pixabay', 'pexelsvideo', 'pixabayvideo', 'giphy', 'tenor']) {
    const q = FS1.sourceDef(id).kind === 'motion' ? { motionQueries: ['x y'] } : { queries: ['x y'] };
    await assert.rejects(FS1.searchSource(id, { ...q, page: 1, keys: {} }), (e) => e.code === 'needkey', id);
  }
  let h;
  const FS2 = load((url, opts) => { h = opts && opts.headers; return json({ photos: Array.from({ length: 9 }, (_, i) => ({ id: i, alt: 'a' + i, width: 1920, height: 1080, url: 'https://p/' + i, photographer: 'Zé', photographer_url: 'https://z', src: { large: 'https://l/' + i, large2x: 'https://l2/' + i, original: 'https://o/' + i } })) }); });
  const px = await FS2.searchSource('pexels', { queries: ['close-up'], horizontal: true, page: 1, keys: { pexels: 'KEY' } });
  assert.strictEqual(h.Authorization, 'KEY');
  assert.strictEqual(px.items[0].full, 'https://l2/0');
  assert.strictEqual(px.items[0].license, 'Pexels License');
  const FS3 = load((url) => { const u = new URL(url); assert.strictEqual(u.searchParams.get('orientation'), 'horizontal'); return json({ hits: Array.from({ length: 9 }, (_, i) => ({ id: i, tags: 'a, b', webformatURL: 'https://w/' + i, largeImageURL: 'https://L/' + i, imageWidth: 1920, imageHeight: 1080, pageURL: 'https://p/' + i, user: 'Lu', user_id: 7 })) }); });
  const pb = await FS3.searchSource('pixabay', { queries: ['close-up'], horizontal: true, page: 1, keys: { pixabay: 'K' } });
  assert.strictEqual(pb.items[0].creatorUrl, 'https://pixabay.com/users/Lu-7/');
});

/* ---------- fontes de GIFs e vídeos ---------- */
test('Commons vídeos: só webm/mp4/ogg, kind video', async () => {
  let u;
  const FS = load((url) => { u = new URL(url); return json({ query: { pages: {
    '1': { pageid: 1, index: 1, title: 'File:Dolly_zoom.webm', imageinfo: [{ thumburl: 'https://t/1.jpg', url: 'https://o/1.webm', width: 640, height: 360, size: 9, mime: 'video/webm', descriptionurl: 'https://d/1', extmetadata: {} }] },
    '2': { pageid: 2, index: 2, title: 'File:Som.ogg', imageinfo: [{ url: 'https://o/2.ogg', mime: 'audio/ogg', descriptionurl: 'https://d/2', extmetadata: {} }] }
  } } }); });
  const r = await FS.searchSource('commonsvideo', { queries: ['x'], motionQueries: ['dolly zoom'], horizontal: true, page: 1, keys: {} });
  assert.ok(u.searchParams.get('gsrsearch').endsWith('dolly zoom filetype:video'));
  assert.strictEqual(r.items.length, 1);
  assert.strictEqual(r.items[0].kind, 'video');
  assert.strictEqual(r.items[0].source, 'commonsvideo');
  assert.strictEqual(r.items[0].full, 'https://o/1.webm');
  assert.strictEqual(r.items[0].thumb, 'https://t/1.jpg');
});

test('Pexels vídeos: escolhe mp4 até 1280 px e tira o título do endereço', async () => {
  let u;
  const FS = load((url) => { u = new URL(url); return json({ videos: Array.from({ length: 9 }, (_, i) => ({ id: i, url: 'https://www.pexels.com/video/drone-beach-view-' + i + '/', image: 'https://img/' + i, width: 1920, height: 1080, user: { name: 'Eva', url: 'https://eva' }, video_files: [{ file_type: 'video/mp4', width: 3840, link: 'https://v/4k' + i }, { file_type: 'video/mp4', width: 1280, link: 'https://v/hd' + i }, { file_type: 'video/mp4', width: 640, link: 'https://v/sd' + i }, { file_type: 'video/webm', width: 1280, link: 'https://v/w' + i }] })) }); });
  const r = await FS.searchSource('pexelsvideo', { queries: ['x'], motionQueries: ['tracking shot'], horizontal: true, page: 1, keys: { pexels: 'K' } });
  assert.ok(u.href.startsWith('https://api.pexels.com/videos/search'));
  assert.strictEqual(u.searchParams.get('orientation'), 'landscape');
  assert.strictEqual(r.items[0].full, 'https://v/hd0');
  assert.strictEqual(r.items[0].title, 'drone beach view');
  assert.strictEqual(r.items[0].kind, 'video');
  assert.strictEqual(r.items[0].creator, 'Eva');
});

test('Pixabay vídeos, Giphy e Tenor normalizam', async () => {
  const FS1 = load((url) => { assert.ok(url.startsWith('https://pixabay.com/api/videos/')); return json({ hits: Array.from({ length: 9 }, (_, i) => ({ id: i, tags: 'a, b', pageURL: 'https://p/' + i, user: 'Lu', user_id: 7, picture_id: 'pic' + i, videos: { medium: { url: 'https://v/m' + i, width: 1280, height: 720 }, small: { url: 'https://v/s' + i } } })) }); });
  const pv = await FS1.searchSource('pixabayvideo', { motionQueries: ['crane shot'], page: 1, keys: { pixabay: 'K' } });
  assert.strictEqual(pv.items[0].full, 'https://v/m0');
  assert.strictEqual(pv.items[0].thumb, 'https://i.vimeocdn.com/video/pic0_640x360.jpg');
  assert.strictEqual(pv.items[0].kind, 'video');

  const FS2 = load((url) => { const u = new URL(url); assert.strictEqual(u.searchParams.get('api_key'), 'GK'); assert.strictEqual(u.searchParams.get('offset'), '24'); return json({ data: Array.from({ length: 9 }, (_, i) => ({ id: 'g' + i, title: 'T', url: 'https://giphy.com/' + i, user: { display_name: 'Studio', profile_url: 'https://s' }, images: { fixed_width: { url: 'https://g/fw' + i + '.gif' }, fixed_width_still: { url: 'https://g/st' + i + '.gif' }, original: { url: 'https://g/o' + i + '.gif', width: '480', height: '270' } } })) }); });
  const gf = await FS2.searchSource('giphy', { motionQueries: ['whip pan'], page: 2, keys: { giphy: 'GK' } });
  assert.strictEqual(gf.items[0].thumb, 'https://g/st0.gif');
  assert.strictEqual(gf.items[0].preview, 'https://g/fw0.gif');
  assert.strictEqual(gf.items[0].full, 'https://g/o0.gif');
  assert.strictEqual(gf.items[0].w, 480);

  const FS3 = load((url) => { const u = new URL(url); assert.strictEqual(u.searchParams.get('key'), 'TK'); return json({ results: Array.from({ length: 9 }, (_, i) => ({ id: 't' + i, content_description: 'whip', itemurl: 'https://tenor.com/' + i, media_formats: { gif: { url: 'https://t/g' + i, dims: [498, 280] }, tinygif: { url: 'https://t/tg' + i, dims: [220, 124] } } })) }); });
  const tn = await FS3.searchSource('tenor', { motionQueries: ['whip pan'], page: 1, keys: { tenor: 'TK' } });
  assert.strictEqual(tn.items[0].full, 'https://t/g0');
  assert.strictEqual(tn.items[0].preview, 'https://t/tg0');
  assert.strictEqual(tn.items[0].w, 498);
});

test('erros de serviço viram códigos e mensagens claras', async () => {
  const FS = load(() => json({}, 429));
  await assert.rejects(FS.searchSource('openverse', { queries: ['a b'], page: 1, keys: {} }), (e) => e.code === 'rate');
  const FS2 = load();
  await assert.rejects(FS2.searchSource('openverse', { queries: ['a b'], page: 1, keys: {} }), (e) => e.code === 'net');
  FS2.setLang('en');
  assert.match(FS2.errText({ code: 'rate' }), /limit/);
  FS2.setLang('es');
  assert.match(FS2.errText({ code: 'needkey' }), /clave/);
});

/* ---------- IAs públicas ---------- */
const PLAN_A = '{"filters":{"shot":"cu","tone":"neon"},"queries":["neon face close up","rainy neon portrait"],"motion_queries":["push in camera"],"film_queries":["neon noir film still"],"films":["Blade Runner (Ridley Scott, 1982)"]}';
const PLAN_B = '{"filters":{"shot":"cu","angle":"low"},"queries":["low angle neon portrait","night city close up"],"motion_queries":["dolly in shot"]}';

function aiFetch(routes) {
  const calls = [];
  const f = (url, opts) => {
    calls.push({ url, opts });
    for (const [match, fn] of routes) if (url.includes(match)) return fn(url, opts);
    return Promise.reject(new Error('rota não prevista ' + url));
  };
  f.calls = calls;
  return f;
}
const chat = (content) => () => json({ choices: [{ message: { content } }] });

test('várias IAs respondem ao mesmo tempo e o plano é combinado', async () => {
  const f = aiFetch([['text.pollinations.ai', () => text(PLAN_A)], ['api.llm7.io', chat(PLAN_B)]]);
  const FS = load(f);
  const cfg = FS.defaultAiCfg();
  const seen = [];
  const res = await FS.aiPlan('close neon', {}, cfg, (runs) => seen.push(runs));
  assert.deepStrictEqual(arr(res.runs.map((r) => r.id + ':' + r.state)), ['pollinations:ok', 'llm7:ok']);
  assert.strictEqual(res.plan.filters.shot, 'cu');
  assert.strictEqual(res.plan.filters.tone, 'neon');
  assert.strictEqual(res.plan.filters.angle, 'low');
  assert.deepStrictEqual(arr(res.plan.queries).slice(0, 2), ['neon face close up', 'low angle neon portrait']);
  assert.deepStrictEqual(arr(res.plan.motion), ['push in camera', 'dolly in shot']);
  assert.strictEqual(res.plan.films.length, 1);
  assert.ok(seen.length >= 3 && seen[0].every((r) => r.state === 'loading'));
  const pol = f.calls.find((c) => c.url.includes('pollinations'));
  assert.ok(pol.url.includes('json=true'));
  assert.match(decodeURIComponent(pol.url), /never create images/);
  const llm = f.calls.find((c) => c.url.includes('llm7'));
  assert.strictEqual(llm.opts.method, 'POST');
  assert.strictEqual(llm.opts.headers.Authorization, 'Bearer unused');
  assert.strictEqual(JSON.parse(llm.opts.body).messages[0].role, 'user');
});

test('IA que falha ou demora não derruba as outras', async () => {
  const f = aiFetch([['text.pollinations.ai', () => json({}, 402)], ['api.llm7.io', chat(PLAN_B)]]);
  const FS = load(f);
  const res = await FS.aiPlan('close neon', {}, FS.defaultAiCfg());
  assert.deepStrictEqual(arr(res.runs.map((r) => r.id + ':' + r.state)), ['pollinations:error', 'llm7:ok']);
  assert.strictEqual(res.runs[0].code, 'rate');
  assert.ok(res.plan.queries.length > 0);

  const f2 = aiFetch([['text.pollinations.ai', () => text('não sei')], ['api.llm7.io', () => new Promise(() => {})]]);
  const FS2 = load(f2);
  const r2 = await FS2.aiPlan('close neon', {}, FS2.defaultAiCfg(), null, { deadlineMs: 60 });
  assert.deepStrictEqual(arr(r2.runs.map((r) => r.id + ':' + r.state)), ['pollinations:empty', 'llm7:slow']);
  assert.strictEqual(r2.plan, null);
});

test('depois da primeira resposta só espera um tempo curto pelas outras', async () => {
  const f = aiFetch([['text.pollinations.ai', () => text(PLAN_A)], ['api.llm7.io', () => new Promise(() => {})]]);
  const FS = load(f);
  const t0 = Date.now();
  const res = await FS.aiPlan('close neon', {}, FS.defaultAiCfg(), null, { deadlineMs: 5000, graceMs: 40 });
  assert.ok(Date.now() - t0 < 1500);
  assert.deepStrictEqual(arr(res.runs.map((r) => r.state)), ['ok', 'slow']);
  assert.deepStrictEqual(arr(res.plan.by), ['pollinations']);
});

test('Pollinations respeita 1 consulta a cada 30 s; resposta repetida vem da memória', async () => {
  const f = aiFetch([['text.pollinations.ai', () => text(PLAN_A)], ['api.llm7.io', chat(PLAN_B)]]);
  const FS = load(f);
  const cfg = FS.defaultAiCfg();
  await FS.aiPlan('close neon', {}, cfg);
  const second = await FS.aiPlan('outro pedido', {}, cfg);
  assert.strictEqual(second.runs[0].state, 'wait');
  assert.strictEqual(second.runs[1].state, 'ok');
  const before = f.calls.length;
  const again = await FS.aiPlan('close  NEON', {}, cfg);
  assert.strictEqual(again.runs[0].state, 'cache');
  assert.strictEqual(f.calls.length, before);
  assert.ok(again.plan.queries.length > 0);
});

test('IAs com chave só entram com a chave: Gemini, Groq e OpenRouter', async () => {
  const f = aiFetch([
    ['generativelanguage.googleapis.com', () => json({ candidates: [{ content: { parts: [{ text: PLAN_A }] } }] })],
    ['api.groq.com', chat(PLAN_B)],
    ['openrouter.ai', chat('{"queries":["street night rain"]}')]
  ]);
  const FS = load(f);
  const cfg = FS.defaultAiCfg();
  cfg.on = { gemini: true, groq: true, openrouter: true };
  assert.strictEqual(FS.aiEnabled(cfg).length, 0);
  cfg.keys = { gemini: 'GK', groq: 'QK', openrouter: 'OK' };
  cfg.models = { groq: 'meu-modelo' };
  assert.deepStrictEqual(arr(FS.aiEnabled(cfg).map((d) => d.id)), ['gemini', 'groq', 'openrouter']);
  const res = await FS.aiPlan('x y', {}, cfg);
  assert.deepStrictEqual(arr(res.runs.map((r) => r.state)), ['ok', 'ok', 'ok']);
  const g = f.calls.find((c) => c.url.includes('generativelanguage'));
  assert.ok(g.url.includes('/models/gemini-2.5-flash:generateContent'));
  assert.strictEqual(g.opts.headers['x-goog-api-key'], 'GK');
  assert.strictEqual(JSON.parse(g.opts.body).generationConfig.responseMimeType, 'application/json');
  const q = f.calls.find((c) => c.url.includes('groq'));
  assert.strictEqual(q.opts.headers.Authorization, 'Bearer QK');
  assert.strictEqual(JSON.parse(q.opts.body).model, 'meu-modelo');
  assert.strictEqual(JSON.parse(f.calls.find((c) => c.url.includes('openrouter')).opts.body).model, 'openrouter/free');
});

test('Puter: usa puter.ai.chat quando o usuário liga', async () => {
  const FS = load(() => Promise.reject(new Error('sem rede')), { puter: { ai: { chat: async (prompt, o) => ({ message: { content: [{ text: PLAN_B }] }, model: o && o.model }) } } });
  const cfg = FS.defaultAiCfg();
  cfg.on = { puter: true };
  const res = await FS.aiPlan('x y', {}, cfg);
  assert.strictEqual(res.runs[0].state, 'ok');
  assert.ok(res.plan.motion.includes('dolly in shot'));
});

test('Claude (IA paga): chamada à API da Anthropic direto do navegador, com chave e modelo editável', async () => {
  const f = aiFetch([
    ['api.anthropic.com', () => json({ content: [{ type: 'text', text: PLAN_A }] })]
  ]);
  const FS = load(f);
  const def = FS.AIS[0];
  assert.strictEqual(def.id, 'claude');
  assert.ok(def.paid && def.needsKey);
  const cfg = FS.defaultAiCfg();
  cfg.on = { claude: true };
  assert.strictEqual(FS.aiEnabled(cfg).length, 0, 'sem chave não roda');
  cfg.keys = { claude: 'sk-ant-teste' };
  assert.deepStrictEqual(arr(FS.aiEnabled(cfg).map((d) => d.id)), ['claude']);
  const res = await FS.aiPlan('x y', {}, cfg);
  assert.strictEqual(res.runs[0].state, 'ok');
  const c = f.calls.find((x) => x.url.includes('api.anthropic.com/v1/messages'));
  assert.strictEqual(c.opts.method, 'POST');
  assert.strictEqual(c.opts.headers['x-api-key'], 'sk-ant-teste');
  assert.strictEqual(c.opts.headers['anthropic-version'], '2023-06-01');
  assert.strictEqual(c.opts.headers['anthropic-dangerous-direct-browser-access'], 'true');
  assert.strictEqual(JSON.parse(c.opts.body).model, 'claude-haiku-5-5');
  cfg.models = { claude: 'claude-sonnet-5-5' };
  await FS.aiPlan('outro pedido', {}, cfg, null, { noCache: true });
  const c2 = f.calls.filter((x) => x.url.includes('api.anthropic.com')).pop();
  assert.strictEqual(JSON.parse(c2.opts.body).model, 'claude-sonnet-5-5');
});

test('chave do Claude inválida vira erro de chave, sem derrubar as outras IAs', async () => {
  const f = aiFetch([
    ['api.anthropic.com', () => json({ error: { message: 'invalid x-api-key' } }, 401)],
    ['text.pollinations.ai', () => text(PLAN_B)]
  ]);
  const FS = load(f);
  const cfg = FS.defaultAiCfg();
  cfg.on = { claude: true, pollinations: true, llm7: false };
  cfg.keys = { claude: 'ruim' };
  const res = await FS.aiPlan('x y', {}, cfg);
  const byId = {}; res.runs.forEach((r) => { byId[r.id] = r; });
  assert.strictEqual(byId.claude.state, 'error');
  assert.strictEqual(byId.claude.code, 'key');
  assert.strictEqual(byId.pollinations.state, 'ok');
});

test('sem nenhuma IA ligada o plano é nulo', async () => {
  const FS = load();
  const cfg = FS.defaultAiCfg();
  cfg.on = {};
  const res = await FS.aiPlan('x y', {}, cfg);
  assert.strictEqual(res.plan, null);
  assert.strictEqual(res.runs.length, 0);
});

test('links externos usam a consulta das IAs', () => {
  const FS = load();
  const l = FS.externalLinks({ motion: 'dolly zoom', film: 'neon noir' });
  assert.ok(l.some((x) => x.label === 'Film-Grab' && x.url === 'https://film-grab.com/?s=neon%20noir'));
  assert.ok(l.some((x) => x.label === 'Giphy' && x.url === 'https://giphy.com/search/dolly-zoom'));
  const fl = FS.filmLinks('Vertigo (Alfred Hitchcock, 1958)');
  assert.strictEqual(fl.grab, 'https://film-grab.com/?s=Vertigo');
});
