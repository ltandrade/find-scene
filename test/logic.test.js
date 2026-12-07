/* Testes sem dependências: node --test test/ */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function load(fetchImpl) {
  const store = {};
  const ctx = {
    console, URL, URLSearchParams, setTimeout, clearTimeout, Promise, Date, Math, JSON, Object, Array, String, Number,
    AbortController, Error, encodeURIComponent,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    fetch: fetchImpl || (() => Promise.reject(new Error('sem rede no teste')))
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  ['data.js', 'logic.js', 'sources.js'].forEach((f) => {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx, { filename: f });
  });
  return ctx.FindScene;
}

const json = (body, status = 200) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) });

test('parseText liga filtros a partir do texto livre', () => {
  const FS = load();
  const a = FS.parseText('close contra-plongée neon');
  assert.deepStrictEqual({ ...a.sel }, { shot: 'cu', angle: 'low', tone: 'neon' });
  assert.strictEqual(a.rest, '');
  const b = FS.parseText('whip pan rua à noite');
  assert.strictEqual(b.sel.move, 'whip');
  assert.strictEqual(b.rest, 'rua a noite');
  const c = FS.parseText('grande plano geral deserto uma pessoa andando');
  assert.strictEqual(c.sel.shot, 'xws'); /* o mais longo vence "plano geral" */
  assert.strictEqual(c.sel.people, 'p1');
  assert.strictEqual(c.sel.action, 'walk');
  assert.strictEqual(c.rest, 'deserto');
});

test('buildParts e relax: do pedido completo ao mais simples, sem repetir', () => {
  const FS = load();
  const parts = FS.buildParts({ shot: 'cu', angle: 'low', tone: 'neon', people: 'p1', move: 'whip', cut: 'match', action: 'walk' }, 'rua');
  assert.strictEqual(parts[0].k, 'text');
  const q = FS.relax(parts, true);
  assert.ok(q[0].endsWith(' cinematic'));
  assert.ok(q.length >= 4 && q.length <= 5);
  assert.strictEqual(new Set(q).size, q.length);
  assert.ok(!q[q.length - 1].includes('neon'));
  assert.deepStrictEqual(Array.from(FS.relax(FS.buildParts({}, ''), true)), []);
  assert.deepStrictEqual(Array.from(FS.relax(FS.buildParts({ shot: 'cu' }, ''), false)), ['close-up']);
});

test('aiSize respeita a área máxima do Pollinations e a proporção', () => {
  const FS = load();
  FS.CROPS.forEach((c) => {
    const { w, h } = FS.aiSize(c.ratio);
    assert.ok(w * h <= 768 * 768, `${c.id} passou da área: ${w}x${h}`);
    assert.strictEqual(w % 16, 0);
    assert.strictEqual(h % 16, 0);
    const r = c.ratio || 16 / 9;
    assert.ok(Math.abs(w / h - r) / r < 0.03, `${c.id} proporção ${w}x${h}`);
  });
  assert.deepStrictEqual({ ...FS.aiSize(16 / 9) }, { w: 1024, h: 576 });
});

test('aiPrompt junta os filtros em inglês e proíbe texto na imagem', () => {
  const FS = load();
  const p = FS.aiPrompt({ shot: 'ecu', tone: 'bw', move: 'rack' }, 'olho');
  assert.match(p, /extreme close-up/);
  assert.match(p, /black and white/);
  assert.match(p, /rack focus/);
  assert.match(p, /olho/);
  assert.match(p, /no text/);
});

test('cleanInterpretation só aceita ids da taxonomia', () => {
  const FS = load();
  const r = FS.cleanInterpretation({ shot: 'cu', angle: 'inexistente', tone: 'neon', query_en: '  rainy   street ' });
  assert.deepStrictEqual({ ...r.sel }, { shot: 'cu', tone: 'neon' });
  assert.strictEqual(r.queryEn, 'rainy street');
  assert.deepStrictEqual({ ...FS.cleanInterpretation(null).sel }, {});
});

test('isHorizontal, mergeItems, filename', () => {
  const FS = load();
  assert.strictEqual(FS.isHorizontal({ w: 1600, h: 900 }), true);
  assert.strictEqual(FS.isHorizontal({ w: 900, h: 1600 }), false);
  assert.strictEqual(FS.isHorizontal({ w: 1000, h: 900 }), false);
  assert.strictEqual(FS.isHorizontal({}), true);
  const m = FS.mergeItems([{ uid: 'a' }], [{ uid: 'a' }, { uid: 'b' }, { uid: 'b' }]);
  assert.deepStrictEqual(Array.from(m.map((x) => x.uid)), ['a', 'b']);
  assert.strictEqual(FS.filename({ source: 'commons', title: 'Ação nº 1!', full: 'x.png' }, 'image/png'), 'find-scene-commons-acao-n-1.png');
});

test('Openverse: normaliza resultados e pede imagens largas', async () => {
  let called;
  const FS = load((url) => {
    called = new URL(url);
    return json({ results: Array.from({ length: 9 }, (_, i) => ({ id: 'id' + i, title: 'T' + i, url: 'https://x/' + i + '.jpg', thumbnail: 'https://api/thumb/' + i, width: 1600, height: 900, foreign_landing_url: 'https://f/' + i, creator: 'Ana', creator_url: 'https://a', license: 'by', license_version: '2.0', license_url: 'https://l' })) });
  });
  const r = await FS.searchSource('openverse', { sel: { shot: 'cu' }, free: '', cinematic: true, horizontal: true, page: 1, keys: {} });
  assert.strictEqual(called.searchParams.get('aspect_ratio'), 'wide');
  assert.strictEqual(called.searchParams.get('q'), 'close-up cinematic');
  assert.strictEqual(r.items.length, 9);
  assert.deepStrictEqual({ ...r.items[0] }, { uid: 'ov:id0', source: 'openverse', title: 'T0', thumb: 'https://api/thumb/0', full: 'https://x/0.jpg', fallback: 'https://api/thumb/0', w: 1600, h: 900, page: 'https://f/0', creator: 'Ana', creatorUrl: 'https://a', license: 'BY 2.0', licenseUrl: 'https://l' });
});

test('relaxa a consulta quando não há resultados (máx. 3 chamadas)', async () => {
  const seen = [];
  const FS = load((url) => {
    const q = new URL(url).searchParams.get('q');
    seen.push(q);
    return json({ results: seen.length < 3 ? [] : Array.from({ length: 10 }, (_, i) => ({ id: 'r' + i, title: 't', url: 'u' + i, thumbnail: 't' + i, width: 800, height: 400 })) });
  });
  const r = await FS.searchSource('openverse', { sel: { shot: 'cu', tone: 'neon', action: 'run', people: 'p1' }, free: 'rua', cinematic: true, horizontal: true, page: 1, keys: {} });
  assert.strictEqual(seen.length, 3);
  assert.ok(seen[0].length > seen[2].length);
  assert.strictEqual(r.items.length, 10);
  assert.strictEqual(r.used, seen[2]);
});

test('Wikimedia Commons: ordena por relevância, ignora tipos não-imagem e limpa o autor', async () => {
  const FS = load(() => json({ query: { pages: {
    '2': { pageid: 2, index: 2, title: 'File:Segundo_plano.jpg', imageinfo: [{ thumburl: 'https://t/2', url: 'https://o/2.jpg', width: 3000, height: 2000, size: 1000, mime: 'image/jpeg', descriptionurl: 'https://d/2', extmetadata: { Artist: { value: '<a href="x">Maria &amp; Cia</a>' }, LicenseShortName: { value: 'CC BY-SA 4.0' }, LicenseUrl: { value: 'https://l' } } }] },
    '1': { pageid: 1, index: 1, title: 'File:Primeiro.png', imageinfo: [{ thumburl: 'https://t/1', url: 'https://o/1.png', width: 4000, height: 2000, size: 40 * 1024 * 1024, mime: 'image/png', descriptionurl: 'https://d/1', extmetadata: {} }] },
    '3': { pageid: 3, index: 3, title: 'File:Doc.tiff', imageinfo: [{ thumburl: 'https://t/3', url: 'https://o/3.tiff', width: 10, height: 10, mime: 'image/tiff', descriptionurl: 'https://d/3', extmetadata: {} }] }
  } } }));
  const r = await FS.searchSource('commons', { sel: {}, free: 'metropolis', cinematic: false, horizontal: true, page: 1, keys: {} });
  assert.deepStrictEqual(Array.from(r.items.map((i) => i.uid)), ['wc:1', 'wc:2']);
  assert.strictEqual(r.items[0].full, 'https://t/1'); /* original > 25 MB: usa a versão redimensionada */
  assert.strictEqual(r.items[1].full, 'https://o/2.jpg');
  assert.strictEqual(r.items[1].creator, 'Maria & Cia');
  assert.strictEqual(r.items[1].title, 'Segundo plano');
  assert.strictEqual(r.items[1].license, 'CC BY-SA 4.0');
});

test('Pexels e Pixabay exigem chave e normalizam', async () => {
  const FS1 = load();
  await assert.rejects(FS1.searchSource('pexels', { sel: { shot: 'cu' }, free: '', page: 1, keys: {} }), (e) => e.code === 'key');
  await assert.rejects(FS1.searchSource('pixabay', { sel: { shot: 'cu' }, free: '', page: 1, keys: {} }), (e) => e.code === 'key');

  let h;
  const FS2 = load((url, opts) => { h = opts && opts.headers; return json({ photos: Array.from({ length: 9 }, (_, i) => ({ id: i, alt: 'a' + i, width: 1920, height: 1080, url: 'https://p/' + i, photographer: 'Zé', photographer_url: 'https://z', src: { large: 'https://l/' + i, large2x: 'https://l2/' + i, original: 'https://o/' + i } })) }); });
  const px = await FS2.searchSource('pexels', { sel: { shot: 'cu' }, free: '', horizontal: true, page: 1, keys: { pexels: 'KEY' } });
  assert.strictEqual(h.Authorization, 'KEY');
  assert.strictEqual(px.items[0].full, 'https://l2/0');
  assert.strictEqual(px.items[0].license, 'Pexels License');

  const FS3 = load((url) => { const u = new URL(url); assert.strictEqual(u.searchParams.get('orientation'), 'horizontal'); return json({ hits: Array.from({ length: 9 }, (_, i) => ({ id: i, tags: 'a, b', webformatURL: 'https://w/' + i, largeImageURL: 'https://L/' + i, imageWidth: 1920, imageHeight: 1080, pageURL: 'https://p/' + i, user: 'Lu', user_id: 7 })) }); });
  const pb = await FS3.searchSource('pixabay', { sel: { shot: 'cu' }, free: '', horizontal: true, page: 1, keys: { pixabay: 'K' } });
  assert.strictEqual(pb.items[0].creatorUrl, 'https://pixabay.com/users/Lu-7/');
});

test('erros de serviço viram mensagens claras', async () => {
  const FS = load(() => json({}, 429));
  await assert.rejects(FS.searchSource('openverse', { sel: { shot: 'cu' }, free: '', page: 1, keys: {} }), (e) => e.code === 'rate');
  const FS2 = load();
  await assert.rejects(FS2.searchSource('openverse', { sel: { shot: 'cu' }, free: '', page: 1, keys: {} }), (e) => e.code === 'net');
});

test('IA: item gerado usa o tamanho da proporção e o limite de 45 s', () => {
  const FS = load();
  assert.strictEqual(FS.aiWaitMs(), 0);
  const it = FS.aiItem({ shot: 'cu' }, 'olho', 2.39);
  assert.match(it.thumb, /^https:\/\/image\.pollinations\.ai\/prompt\//);
  assert.match(it.thumb, /width=1184&height=496/);
  assert.strictEqual(it.ai, true);
  FS.aiMarkImage();
  assert.ok(FS.aiWaitMs() > 44000);
});

test('IA de texto: devolve null se a resposta não for JSON', async () => {
  const FS = load(() => Promise.resolve({ ok: true, text: () => Promise.resolve('desculpe, não entendi') }));
  assert.strictEqual(await FS.aiInterpret('close neon'), null);
  const FS2 = load(() => Promise.resolve({ ok: true, text: () => Promise.resolve('```json\n{"shot":"cu","tone":"neon","query_en":"rainy street"}\n```') }));
  const r = await FS2.aiInterpret('close neon');
  assert.deepStrictEqual({ ...r.sel }, { shot: 'cu', tone: 'neon' });
  assert.strictEqual(r.queryEn, 'rainy street');
});
