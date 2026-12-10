/* Find-Scene — interface. React 18 + htm (sem build) + componentes do design system "Portfólio". */
(function () {
  var FS = window.FindScene;
  var P = window.Portfolio;
  var React = window.React;
  var html = window.htm.bind(React.createElement);
  var useState = React.useState, useEffect = React.useEffect, useRef = React.useRef, useMemo = React.useMemo;

  var DEFAULT_SRC = { filmgrab: true, dmclips: true, dailymotion: true };
  var MAX_CUSTOM = 20;
  var LINKS = [
    ['Film-Grab', 'https://film-grab.com'], ['TMDB', 'https://www.themoviedb.org'], ['Giphy', 'https://giphy.com'], ['Tenor', 'https://tenor.com'],
    ['Dailymotion', 'https://www.dailymotion.com'], ['YouTube', 'https://www.youtube.com'],
    ['Pollinations', 'https://pollinations.ai'], ['LLM7', 'https://llm7.io'], ['Puter', 'https://puter.com'],
    ['Claude', 'https://www.anthropic.com/claude'], ['DeepSeek', 'https://www.deepseek.com'], ['Google Gemini', 'https://aistudio.google.com'], ['Groq', 'https://groq.com'], ['OpenRouter', 'https://openrouter.ai'], ['Mistral', 'https://mistral.ai']
  ];
  /* serviços que a política de segurança (CSP em index.html) deixa o site contatar */
  var HOSTS = [
    'film-grab.com', 'api.themoviedb.org', 'image.tmdb.org', 'api.giphy.com', 'media.giphy.com', 'tenor.googleapis.com', 'media.tenor.com',
    'api.dailymotion.com', 'dailymotion.com', 'googleapis.com (YouTube)', 'youtube-nocookie.com', 'api.anthropic.com', 'api.deepseek.com', 'generativelanguage.googleapis.com',
    'api.groq.com', 'openrouter.ai', 'api.mistral.ai', 'text.pollinations.ai', 'api.llm7.io', 'puter.com', 'fonts.googleapis.com'
  ];

  function srcLabel(id) { var d = FS.sourceDef(id); return d ? FS.sourceLabel(d) : id; }
  function emptyTab() { return { sel: {}, text: '', items: [], status: {}, page: 1, planInfo: null, searched: false, ext: [] }; }
  function pinTab(it) { return it.kind === 'gif' ? 'gifs' : (it.kind === 'video' || it.kind === 'embed') ? 'moves' : 'frames'; }

  /* itens do usuário guardados no navegador: confere o formato antes de usar */
  function cleanCustom(raw) {
    var out = {};
    if (!raw || typeof raw !== 'object') return out;
    FS.GROUPS.forEach(function (g) {
      var list = Array.isArray(raw[g.id]) ? raw[g.id] : [];
      var ok = list.filter(function (it) { return it && typeof it.id === 'string' && typeof it.label === 'string' && it.label.trim(); }).slice(0, MAX_CUSTOM).map(function (it) {
        var en = typeof it.en === 'string' && it.en.trim() ? it.en.trim().slice(0, 60) : it.label.trim().slice(0, 40);
        return { id: String(it.id).slice(0, 60), label: it.label.trim().slice(0, 40), en: en, mo: en, kw: [it.label.trim().slice(0, 40)], custom: true };
      });
      if (ok.length) out[g.id] = ok;
    });
    return out;
  }

  /* ---------- peças pequenas ---------- */
  function Chip(props) {
    return html`<button type="button" className="fs-chip label-s" aria-pressed=${props.on ? 'true' : 'false'} onClick=${props.onClick} title=${props.title || ''}>${props.children}</button>`;
  }

  /* um grupo de filtros, com “+ Adicionar” para o usuário criar o seu */
  function Grupo(props) {
    var g = props.group;
    var o = useState(false), open = o[0], setOpen = o[1];
    var n = useState(''), name = n[0], setName = n[1];
    var tm = useState(''), term = tm[0], setTerm = tm[1];
    var er = useState(''), err = er[0], setErr = er[1];
    var items = FS.itemsOf(g);
    var full = (FS.custom[g.id] || []).length >= MAX_CUSTOM;

    function submit(ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      var res = props.onAdd(g.id, name, term);
      if (res) { setErr(res); return; }
      setName(''); setTerm(''); setErr(''); setOpen(false);
    }
    function close() { setOpen(false); setErr(''); }

    return html`<div className="fs-group" role="group" aria-label=${FS.groupLabel(g)}>
      <div className="fs-group__nome label-m">${FS.groupLabel(g)}<span className="fs-group__dica label-s">${FS.groupHint(g)}</span></div>
      <div className="fs-group__corpo">
        <div className="fs-chips">
          ${items.map(function (it) {
            var chip = html`<${Chip} key=${it.id} on=${props.value === it.id} onClick=${function () { props.onPick(g.id, props.value === it.id ? null : it.id); }}>${FS.itemLabel(g.id, it)}<//>`;
            if (!it.custom) return chip;
            return html`<span key=${it.id} className="fs-chipwrap">${chip}<button type="button" className="fs-chipwrap__x label-s" aria-label=${FS.t('add.remove', { t: it.label })} title=${FS.t('add.remove', { t: it.label })} onClick=${function () { props.onRemove(g.id, it.id); }}>×</button></span>`;
          })}
          ${!full ? html`<button type="button" className="fs-chip fs-chip--add label-s" aria-expanded=${open ? 'true' : 'false'} onClick=${function () { setOpen(!open); }}>${FS.t('add.btn')}</button>` : null}
        </div>
        ${open ? html`<div className="fs-add" role="group" aria-label=${FS.t('add.title', { g: FS.groupLabel(g) })} onKeyDown=${function (ev) { if (ev.key === 'Escape') close(); if (ev.key === 'Enter') submit(ev); }}>
          <p className="label-m">${FS.t('add.title', { g: FS.groupLabel(g) })}</p>
          <label className="fs-add__campo">
            <span className="label-s">${FS.t('add.name')}</span>
            <input className="fs-input fs-input--pequeno" type="text" maxLength="40" autoComplete="off" autoFocus=${true} value=${name} onChange=${function (ev) { setName(ev.target.value); setErr(''); }} />
          </label>
          <label className="fs-add__campo">
            <span className="label-s">${FS.t('add.term')}</span>
            <input className="fs-input fs-input--pequeno" type="text" maxLength="60" autoComplete="off" spellCheck="false" value=${term} onChange=${function (ev) { setTerm(ev.target.value); }} />
          </label>
          <p className="label-s fs-add__dica">${FS.t('add.hint')}</p>
          ${err ? html`<p className="label-s fs-add__erro" role="alert">${FS.t(err)}</p>` : null}
          <div className="fs-add__acoes">
            <${P.BotaoPill} variante="solido" onClick=${submit}>${FS.t('add.save')}<//>
            <button type="button" className="fs-link link-m" onClick=${close}>${FS.t('add.cancel')}</button>
          </div>
        </div>` : null}
      </div>
    </div>`;
  }

  function Card(props) {
    var it = props.item;
    var s = useState(it.thumb), src = s[0], setSrc = s[1];
    var st = useState('loading'), state = st[0], setState = st[1];
    var pl = useState(false), playing = pl[0], setPlaying = pl[1];
    var nt = useState(null), nat = nt[0], setNat = nt[1];
    var embed = it.kind === 'embed';
    var preview = it.kind === 'gif' || it.kind === 'video';
    var ratio = props.ratio || (it.w && it.h ? it.w / it.h : nat ? nat.w / nat.h : 16 / 9);
    var meta = [srcLabel(it.source), it.license].filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(' · ');
    var shownSrc = playing && it.kind === 'gif' ? (it.preview || it.full) : src;
    var page = FS.safeUrl(it.page), who = FS.safeUrl(it.creatorUrl);

    function onError() {
      if (it.fallback && src !== it.fallback) { setSrc(it.fallback); return; }
      setState('error');
    }
    function onLoad(ev) {
      setState('ok');
      var im = ev.target;
      if (im && im.naturalWidth && im.naturalHeight) setNat({ w: im.naturalWidth, h: im.naturalHeight });
    }

    return html`<article className="fs-card">
      <div className="fs-card__media" style=${{ aspectRatio: String(ratio) }}
        onMouseEnter=${preview ? function () { setPlaying(true); } : null} onMouseLeave=${preview ? function () { setPlaying(false); } : null}>
        ${state !== 'error' ? html`<button type="button" className="fs-card__abrir" aria-label=${FS.t('card.open', { t: it.title })} onClick=${function () { props.onOpen(it); }}>
          ${playing && it.kind === 'video'
            ? html`<video src=${it.full} poster=${it.thumb} muted=${true} loop=${true} autoPlay=${true} playsInline=${true} onError=${function () { setPlaying(false); }}></video>`
            : html`<img src=${shownSrc} alt=${it.title} loading="lazy" referrerPolicy="no-referrer" onLoad=${onLoad} onError=${onError} />`}
        </button>` : null}
        ${it.kind && it.kind !== 'image' ? html`<span className="fs-badge label-s">${FS.t('kind.' + it.kind)}</span>` : null}
        ${embed && state === 'ok' ? html`<span className="fs-play" aria-hidden="true">▶</span>` : null}
        ${state === 'loading' && !playing ? html`<span className="fs-card__estado label-m">${FS.t('card.loading')}</span>` : null}
        ${state === 'error' ? html`<div className="fs-card__estado fs-card__estado--erro label-s"><span>${FS.t('card.unavailable')}</span></div>` : null}
      </div>
      <p className="fs-card__meta label-s">${meta}</p>
      <p className="fs-card__titulo texto-s" title=${it.title}>${it.title}</p>
      ${it.creator ? html`<p className="fs-card__autor texto-s">${who ? html`<a href=${who} target="_blank" rel="noopener noreferrer">${it.creator} ↗</a>` : it.creator}</p>` : null}
      <div className="fs-card__acoes">
        ${preview ? html`<button type="button" className="fs-link link-m" aria-pressed=${playing ? 'true' : 'false'} onClick=${function () { setPlaying(!playing); }}>${playing ? FS.t('card.stop') : FS.t('card.preview')}</button>` : null}
        ${embed ? html`<button type="button" className="fs-link link-m" onClick=${function () { props.onOpen(it); }}>${FS.t('card.play')}</button>` : null}
        <button type="button" className=${'fs-link link-m' + (props.pinned ? ' fs-link--on' : '')} aria-pressed=${props.pinned ? 'true' : 'false'} onClick=${function () { props.onPin(it); }}>${props.pinned ? FS.t('card.pinned') : FS.t('card.pin')}</button>
        ${!embed ? html`<button type="button" className="fs-link link-m" onClick=${function () { props.onDownload(it); }}>${FS.t('card.dl')}</button>` : null}
        ${page ? html`<a className="fs-link link-m" href=${page} target="_blank" rel="noopener noreferrer">${FS.t('card.src')}</a>` : null}
      </div>
    </article>`;
  }

  function Lightbox(props) {
    var it = props.item;
    var s = useState(it.full), src = s[0], setSrc = s[1];
    useEffect(function () { setSrc(it.full); }, [it.uid]);
    useEffect(function () {
      function key(e) {
        if (e.key === 'Escape') props.onClose();
        if (e.key === 'ArrowRight') props.onStep(1);
        if (e.key === 'ArrowLeft') props.onStep(-1);
      }
      window.addEventListener('keydown', key);
      return function () { window.removeEventListener('keydown', key); };
    });
    var page = FS.safeUrl(it.page);
    var embed = it.kind === 'embed' ? FS.safeEmbed(it.embed) : '';
    var media;
    if (it.kind === 'embed') {
      media = embed
        ? html`<iframe key=${it.uid} className="fs-lightbox__frame" src=${embed} title=${FS.t('lb.player') + ': ' + it.title} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin"></iframe>`
        : html`<img src=${it.thumb} alt=${it.title} referrerPolicy="no-referrer" />`;
    } else if (it.kind === 'video') {
      media = html`<video key=${it.uid} src=${it.full} poster=${it.thumb} controls=${true} loop=${true} autoPlay=${true} muted=${true} playsInline=${true}></video>`;
    } else {
      media = html`<img src=${src} alt=${it.title} referrerPolicy="no-referrer" onError=${function () { if (it.fallback && src !== it.fallback) setSrc(it.fallback); }} />`;
    }
    return html`<div className="fs-lightbox" role="dialog" aria-modal="true" aria-label=${it.title}>
      <div className="fs-lightbox__topo label-m">
        <span>${[srcLabel(it.source), it.license].filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(' ✦ ')}</span>
        <button type="button" className="fs-lightbox__fechar link-m" onClick=${props.onClose}>${FS.t('lb.close')}</button>
      </div>
      <div className="fs-lightbox__img">${media}</div>
      <div className="fs-lightbox__base">
        <p className="texto-s fs-lightbox__titulo">${it.title}${it.creator ? ' — ' + it.creator : ''}</p>
        <div className="fs-lightbox__acoes">
          <${P.BotaoPill} variante="solido" onClick=${function () { props.onPin(it); }}>${props.pinned ? FS.t('card.pinned') : FS.t('card.pin')}<//>
          ${it.kind !== 'embed' ? html`<${P.BotaoPill} variante="contorno" onClick=${function () { props.onDownload(it); }}>${FS.t('card.dl')}<//>` : null}
          ${page ? html`<${P.BotaoPill} variante="contorno" href=${page} externo=${true}>${FS.t('card.src')}<//>` : null}
          <button type="button" className="fs-link link-m fs-lightbox__nav" onClick=${function () { props.onStep(-1); }}>${FS.t('lb.prev')}</button>
          <button type="button" className="fs-link link-m fs-lightbox__nav" onClick=${function () { props.onStep(1); }}>${FS.t('lb.next')}</button>
        </div>
      </div>
    </div>`;
  }

  function runText(r) {
    if (r.state === 'ok') return FS.t('plan.run.ok', { n: r.n });
    if (r.state === 'loading') return '…';
    if (r.state === 'error' && r.code) return FS.errText({ code: r.code });
    return FS.t('plan.run.' + r.state);
  }

  /* o que as IAs entenderam: quem respondeu, filtros que ligaram, termos de busca e filmes sugeridos */
  function PlanPanel(props) {
    var info = props.info;
    if (!info) return null;
    var plan = info.plan;
    var groups = FS.groupsFor(props.tab);
    return html`<section className="fs-plano" aria-label=${FS.t('plan.title')}>
      <h3 className="label-m fs-plano__titulo">${FS.t('plan.title')}</h3>
      <ul className="fs-plano__ias label-s">
        ${info.asking ? html`<li>${FS.t('plan.asking')}</li>` : null}
        ${info.runs.map(function (r) {
          return html`<li key=${r.id} className=${'fs-plano__run fs-plano__run--' + r.state}>${r.state === 'cache' ? FS.t('plan.run.cache') : r.label + ': ' + runText(r)}</li>`;
        })}
      </ul>
      ${!info.asking && !plan ? html`<p className="texto-s">${FS.t('plan.none')}</p>` : null}
      ${plan ? html`<div className="fs-plano__corpo">
        ${Object.keys(plan.filters).length ? html`<div className="fs-plano__bloco"><span className="label-s">${FS.t('plan.filters')}</span>
          <span className="fs-termos">${groups.filter(function (g) { return plan.filters[g.id]; }).map(function (g) {
            return html`<span key=${g.id} className="fs-termo label-s">${FS.itemLabel(g.id, FS.item(g.id, plan.filters[g.id]))}</span>`;
          })}</span></div>` : null}
        ${plan.motion.length ? html`<div className="fs-plano__bloco"><span className="label-s">${FS.t('plan.motion')}</span>
          <span className="fs-termos">${plan.motion.map(function (q) { return html`<span key=${q} className="fs-termo label-s">${q}</span>`; })}</span></div>` : null}
        ${plan.film.length ? html`<div className="fs-plano__bloco"><span className="label-s">${FS.t('plan.film')}</span>
          <span className="fs-termos">${plan.film.map(function (q) { return html`<span key=${q} className="fs-termo label-s">${q}</span>`; })}</span></div>` : null}
        ${plan.films.length ? html`<div className="fs-plano__bloco"><span className="label-s">${FS.t('plan.films')}</span>
          <ul className="fs-filmes">${plan.films.map(function (f) {
            var lk = FS.filmLinks(f);
            return html`<li key=${f} className="texto-s">${f} <a className="link-m" href=${lk.grab} target="_blank" rel="noopener noreferrer">Film-Grab ↗</a> <a className="link-m" href=${lk.google} target="_blank" rel="noopener noreferrer">Google ↗</a></li>`;
          })}</ul></div>` : null}
      </div>` : null}
    </section>`;
  }

  /* ---------- app ---------- */
  function initAi() {
    var base = FS.defaultAiCfg();
    var saved = FS.load('findscene.ai', {}) || {};
    return { on: Object.assign({}, base.on, saved.on), models: Object.assign({}, saved.models) };
  }
  function initSecrets() { FS.migrateSecrets(); return FS.secretsLoad(); }
  function hasKeys(sec) {
    return Object.keys(sec.keys).some(function (k) { return sec.keys[k]; }) || Object.keys(sec.ai).some(function (k) { return sec.ai[k]; });
  }

  function App() {
    var lg = useState(FS.lang), lang = lg[0], setLangState = lg[1];
    var tb = useState('frames'), tab = tb[0], setTab = tb[1];
    var ts = useState(function () { return { frames: emptyTab(), gifs: emptyTab(), moves: emptyTab() }; }), tabs = ts[0], setTabs = ts[1];
    var c = useState('16-9'), cropId = c[0], setCropId = c[1];
    var d = useState(true), horizontal = d[0], setHorizontal = d[1];
    var f = useState(true), useAI = f[0], setUseAI = f[1];
    var g = useState(function () { return Object.assign({}, DEFAULT_SRC, FS.load('findscene.src', {})); }), srcOn = g[0], setSrcOn = g[1];
    var h = useState(initSecrets), secrets = h[0], setSecrets = h[1];
    var l = useState(function () { return FS.load('findscene.pins', []); }), pins = l[0], setPins = l[1];
    var m = useState('busca'), view = m[0], setView = m[1];
    var n = useState(null), lightbox = n[0], setLightbox = n[1];
    var o = useState(null), toast = o[0], setToast = o[1];
    var t = useState(false), confirmClear = t[0], setConfirmClear = t[1];
    var u = useState(initAi), aiCfg = u[0], setAiCfg = u[1];
    var w = useState('all'), pinFilter = w[0], setPinFilter = w[1];
    var cu = useState(function () { return cleanCustom(FS.load('findscene.custom', {})); }), custom = cu[0], setCustom = cu[1];
    var rm = useState(function () { return FS.remembering(); }), remember = rm[0], setRemember = rm[1];
    var ce = useState(''), confirmErase = ce[0], setConfirmErase = ce[1];

    FS.setCustom(custom);

    var tokenRef = useRef({ frames: 0, gifs: 0, moves: 0 });
    var lastRef = useRef({});
    var autoRef = useRef({ frames: {}, gifs: {}, moves: {} }); /* filtros ligados sozinhos (texto ou IAs): a próxima busca troca; os que o usuário clicou ficam */
    var toastTimer = useRef(null);
    var keysRef = useRef(null);
    function openKeys() { var el = keysRef.current; if (el) { el.open = true; try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { el.scrollIntoView(); } } }

    useEffect(function () { FS.save('findscene.pins', pins); }, [pins]);
    useEffect(function () { FS.save('findscene.src', srcOn); }, [srcOn]);
    useEffect(function () { FS.save('findscene.ai', { on: aiCfg.on, models: aiCfg.models }); }, [aiCfg]);
    useEffect(function () { FS.save('findscene.custom', custom); }, [custom]);
    useEffect(function () { FS.secretsSave(secrets); }, [secrets]);

    function changeLang(id) { FS.setLang(id); setLangState(id); }

    function say(key, vars, href) {
      setToast({ key: key, vars: vars, href: href || '' });
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(function () { setToast(null); }, href ? 12000 : 5000);
    }

    function setTabState(id, fn) {
      setTabs(function (prev) { var nx = Object.assign({}, prev); nx[id] = fn(prev[id]); return nx; });
    }
    var T = tabs[tab];
    var tabDef = FS.tabDef(tab);
    var groups = FS.groupsFor(tab);
    var crop = FS.crop(cropId);
    var aiFull = { on: aiCfg.on, models: aiCfg.models, keys: secrets.ai };

    var pinned = useMemo(function () { var m2 = {}; pins.forEach(function (x) { m2[x.uid] = true; }); return m2; }, [pins]);
    var visible = useMemo(function () {
      return T.items.filter(function (x) { return !(horizontal && !FS.isHorizontal(x)); });
    }, [T.items, horizontal]);
    var pinList = useMemo(function () {
      return pins.filter(function (x) {
        if (pinFilter === 'all') return true;
        var k = pinTab(x);
        return pinFilter === 'frames' ? k === 'frames' : pinFilter === 'gifs' ? k === 'gifs' : k === 'moves';
      });
    }, [pins, pinFilter]);
    var shown = view === 'pins' ? pinList : visible;

    function pick(group, id) {
      delete autoRef.current[tab][group];
      setTabState(tab, function (x) { var sel = Object.assign({}, x.sel); if (id) sel[group] = id; else delete sel[group]; return Object.assign({}, x, { sel: sel }); });
    }

    function togglePin(it) {
      setPins(function (prev) {
        if (prev.some(function (x) { return x.uid === it.uid; })) return prev.filter(function (x) { return x.uid !== it.uid; });
        return [Object.assign({}, it, { pinnedAt: Date.now() })].concat(prev);
      });
    }

    function download(it) {
      say('toast.downloading');
      FS.download(it).then(function (res) {
        if (res.status === 'ok') say('toast.done');
        else if (res.status === 'link') say('toast.nodirect', null, FS.safeUrl(res.url));
        else say('toast.fail');
      });
    }

    /* itens do usuário (movimento, situação, plano, tom...) */
    function addCustom(gid, rawName, rawTerm) {
      var name = String(rawName || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      var term = String(rawTerm || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      if (!name) return 'add.empty';
      var gr = FS.group(gid);
      var dup = FS.itemsOf(gr).some(function (it) { return FS.norm(FS.itemLabel(gid, it)) === FS.norm(name); });
      if (dup) return 'add.dup';
      var it = { id: 'c-' + FS.slug(name).slice(0, 20) + '-' + Date.now().toString(36).slice(-4), label: name, en: term || name, mo: term || name, kw: [name], custom: true };
      var nx = Object.assign({}, custom);
      nx[gid] = (nx[gid] || []).concat([it]);
      FS.setCustom(nx);
      setCustom(nx);
      pick(gid, it.id);
      return '';
    }
    function removeCustom(gid, id) {
      var nx = Object.assign({}, custom);
      nx[gid] = (nx[gid] || []).filter(function (it) { return it.id !== id; });
      if (!nx[gid].length) delete nx[gid];
      FS.setCustom(nx);
      setCustom(nx);
      setTabs(function (prev) {
        var out = {};
        Object.keys(prev).forEach(function (k) {
          var x = prev[k];
          if (x.sel[gid] === id) { var sel = Object.assign({}, x.sel); delete sel[gid]; x = Object.assign({}, x, { sel: sel }); }
          out[k] = x;
        });
        return out;
      });
    }

    function srcReady(sc) { return !sc.needsKey || !!secrets.keys[FS.keyOf(sc)]; }
    function enabledFor(id) {
      return FS.tabDef(id).sources.map(FS.sourceDef).filter(function (sc) { return sc && srcOn[sc.id] && srcReady(sc); });
    }

    /* pedido atual da aba (filtros + texto): o texto liga filtros sozinho, o resto vira texto livre */
    function currentQuery(id) {
      var x = tabs[id];
      var parsed = FS.parseText(x.text, id);
      var manual = {};
      Object.keys(x.sel).forEach(function (gId) { if (autoRef.current[id][gId] !== x.sel[gId]) manual[gId] = x.sel[gId]; });
      var curSel = Object.assign({}, manual);
      Object.keys(parsed.sel).forEach(function (gId) { if (!curSel[gId]) curSel[gId] = parsed.sel[gId]; });
      var free = Object.keys(parsed.sel).length ? parsed.rest : x.text.trim();
      return { sel: curSel, manual: manual, free: free, original: x.text.trim() };
    }

    function runSources(id, ctx, pg, token, append) {
      var list = enabledFor(id);
      setTabState(id, function (x) {
        var st = append ? Object.assign({}, x.status) : {};
        list.forEach(function (sc) { st[sc.id] = { state: 'loading' }; });
        return Object.assign({}, x, { status: st });
      });
      list.forEach(function (sc) {
        FS.searchSource(sc.id, Object.assign({}, ctx, { page: pg }), function (items) {
          if (token !== tokenRef.current[id]) return;
          setTabState(id, function (x) { return Object.assign({}, x, { items: FS.mergeItems(x.items, items) }); });
        }).then(function (res) {
          if (token !== tokenRef.current[id]) return;
          setTabState(id, function (x) {
            var st = Object.assign({}, x.status); st[sc.id] = { state: 'ok', n: res.items.length, used: res.used };
            return Object.assign({}, x, { items: FS.mergeItems(x.items, res.items), status: st });
          });
        }).catch(function (er) {
          if (token !== tokenRef.current[id]) return;
          setTabState(id, function (x) {
            var st = Object.assign({}, x.status); st[sc.id] = { state: 'error', code: (er && er.code) || 'net' };
            return Object.assign({}, x, { status: st });
          });
        });
      });
    }

    function search(append) {
      var id = tab;
      var token = ++tokenRef.current[id];
      setView('busca');
      if (append) {
        var last = lastRef.current[id];
        if (!last) return;
        var np = tabs[id].page + 1;
        setTabState(id, function (x) { return Object.assign({}, x, { page: np }); });
        runSources(id, last, np, token, true);
        return;
      }
      var qq = currentQuery(id);
      if (!qq.original && !Object.keys(qq.sel).length) { say('toast.typeSomething'); return; }
      if (!enabledFor(id).length) { say('toast.pickSource'); return; }
      setTabState(id, function (x) { return Object.assign({}, x, { searched: true, items: [], status: {}, page: 1 }); });

      var aiOn = useAI && FS.aiEnabled(aiFull).length > 0;
      var ready;
      if (aiOn) {
        setTabState(id, function (x) { return Object.assign({}, x, { planInfo: { asking: true, runs: [], plan: null } }); });
        ready = FS.aiPlan(id, qq.original, qq.sel, aiFull, function (runs) {
          if (token === tokenRef.current[id]) setTabState(id, function (x) { return Object.assign({}, x, { planInfo: Object.assign({}, x.planInfo, { runs: runs }) }); });
        });
      } else {
        setTabState(id, function (x) { return Object.assign({}, x, { planInfo: null }); });
        ready = Promise.resolve({ plan: null, runs: [] });
      }
      ready.then(function (res) {
        if (token !== tokenRef.current[id]) return;
        var built = FS.buildSearch(id, res.plan, qq.sel, qq.free);
        if (aiOn) setTabState(id, function (x) { return Object.assign({}, x, { planInfo: { asking: false, runs: res.runs, plan: res.plan } }); });
        var nothing = id === 'frames'
          ? !built.films.length && !built.catalog.length && !built.tags.length && !built.terms.length && !built.text
          : !built.queries.length;
        if (nothing) { say('toast.typeSomething'); return; }
        var auto = {};
        Object.keys(built.sel).forEach(function (gId) { if (!qq.manual[gId]) auto[gId] = built.sel[gId]; });
        autoRef.current[id] = auto;
        var ext = id === 'frames'
          ? FS.externalLinks(id, { film: built.text || (res.plan && res.plan.film[0]) || built.tags[0] || (built.films[0]) || (built.catalog[0] && built.catalog[0].t) })
          : FS.externalLinks(id, { motion: built.queries[0], sel: built.sel });
        setTabState(id, function (x) { return Object.assign({}, x, { sel: built.sel, ext: ext }); });
        var ctx = Object.assign({}, built, { horizontal: horizontal, keys: secrets.keys, st: {} });
        lastRef.current[id] = ctx;
        runSources(id, ctx, 1, token, false);
      });
    }

    function onSubmit(ev) { ev.preventDefault(); search(false); }

    function exportPins() {
      var blob = new Blob([JSON.stringify(pins, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var el = document.createElement('a');
      el.href = url; el.download = 'find-scene-pins.json';
      document.body.appendChild(el); el.click(); el.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    }

    function clearPins() {
      if (!confirmClear) { setConfirmClear(true); setTimeout(function () { setConfirmClear(false); }, 4000); return; }
      setPins([]); setConfirmClear(false);
    }

    function step(dir) {
      if (!lightbox) return;
      var idx = shown.findIndex(function (x) { return x.uid === lightbox.uid; });
      if (idx < 0) return;
      var nx = shown[(idx + dir + shown.length) % shown.length];
      if (nx) setLightbox(nx);
    }

    function clearAll() {
      autoRef.current[tab] = {};
      setTabState(tab, function (x) { return Object.assign({}, x, { sel: {}, text: '' }); });
    }

    function toggleSrc(id) {
      var def = FS.sourceDef(id);
      if (def && !srcReady(def)) { openKeys(); return; }
      setSrcOn(function (prev) { var nx = Object.assign({}, prev); nx[id] = !prev[id]; return nx; });
    }
    function toggleAi(id) {
      var def = FS.AIS.filter(function (a) { return a.id === id; })[0];
      if (def && def.needsKey && !secrets.ai[id]) { openKeys(); return; }
      setAiCfg(function (prev) { var nx = Object.assign({}, prev, { on: Object.assign({}, prev.on) }); nx.on[id] = !prev.on[id]; return nx; });
    }
    function setSourceKey(name, value) {
      setSecrets(function (prev) { return { keys: Object.assign({}, prev.keys, (function () { var o2 = {}; o2[name] = value; return o2; })()), ai: prev.ai }; });
      if (value) setSrcOn(function (prev) {
        var nx = Object.assign({}, prev);
        FS.SOURCES.forEach(function (sc) { if (sc.needsKey && FS.keyOf(sc) === name) nx[sc.id] = true; });
        return nx;
      });
    }
    function setAiKey(id, value) {
      setSecrets(function (prev) { var ai = Object.assign({}, prev.ai); ai[id] = value; return { keys: prev.keys, ai: ai }; });
      if (value) setAiCfg(function (prev) { var nx = Object.assign({}, prev, { on: Object.assign({}, prev.on) }); nx.on[id] = true; return nx; });
    }
    function setAiModel(id, value) {
      setAiCfg(function (prev) { var nx = Object.assign({}, prev, { models: Object.assign({}, prev.models) }); nx.models[id] = value; return nx; });
    }

    /* segurança */
    function toggleRemember() {
      var on = !remember;
      FS.setRemembering(on, secrets);
      setRemember(on);
    }
    function eraseKeys() {
      if (confirmErase !== 'keys') { setConfirmErase('keys'); setTimeout(function () { setConfirmErase(''); }, 4000); return; }
      FS.eraseSecrets();
      setSecrets({ keys: {}, ai: {} });
      setConfirmErase('');
      say('toast.erased');
    }
    function eraseAll() {
      if (confirmErase !== 'all') { setConfirmErase('all'); setTimeout(function () { setConfirmErase(''); }, 4000); return; }
      FS.eraseAll();
      window.location.reload();
    }

    var activeCount = Object.keys(T.sel).length;
    var enabledSrc = enabledFor(tab);
    var loading = enabledSrc.some(function (sc) { return T.status[sc.id] && T.status[sc.id].state === 'loading'; });
    var asking = !!(T.planInfo && T.planInfo.asking);
    var examples = [1, 2, 3].map(function (x) { return FS.t('ex.' + tab + '.' + x); });
    var tabSources = tabDef.sources.map(FS.sourceDef);
    var anyKeyMissing = tabSources.some(function (sc) { return sc.needsKey && !secrets.keys[FS.keyOf(sc)]; }) || FS.AIS.some(function (ai) { return ai.needsKey && !secrets.ai[ai.id]; });
    function needsKeyMark(def, hasKey) { return def.needsKey && !hasKey ? ' *' : ''; }
    var stored = !hasKeys(secrets) ? FS.t('sec.stored.none') : remember ? FS.t('sec.stored.local') : FS.t('sec.stored.session');

    /* ---------- render ---------- */
    return html`<div className="fs-app" data-lang=${lang}>
      <header className="fs-nav label-m">
        <span>Find-Scene</span>
        <nav className="fs-nav__abas" aria-label=${FS.t('nav.sections')}>
          <button type="button" className=${'fs-aba link-m' + (view === 'busca' ? ' fs-aba--on' : '')} onClick=${function () { setView('busca'); }}>${FS.t('nav.search')}</button>
          <button type="button" className=${'fs-aba link-m' + (view === 'pins' ? ' fs-aba--on' : '')} onClick=${function () { setView('pins'); }}>${FS.t('nav.pins')} (${pins.length})</button>
          <a className="fs-aba link-m" href="#seguranca">${FS.t('nav.security')}</a>
          <span className="fs-lang" role="group" aria-label=${FS.t('nav.lang')}>
            ${FS.LANGS.map(function (lg2) {
              return html`<button key=${lg2.id} type="button" lang=${lg2.id} className=${'fs-aba link-m' + (lang === lg2.id ? ' fs-aba--on' : '')} aria-pressed=${lang === lg2.id ? 'true' : 'false'} title=${lg2.name} onClick=${function () { changeLang(lg2.id); }}>${lg2.label}</button>`;
            })}
          </span>
        </nav>
      </header>

      <section className="fs-hero">
        <${P.Titulo} tamanho="xl" antes="Find-" acento="Scene" />
        <p className="fs-hero__lead texto-l">${FS.t('hero.lead')}</p>
      </section>

      <${P.Faixa} itens=${FS.t('band').split('|')} />

      <div className="fs-abas" role="tablist" aria-label=${FS.t('tab.name')}>
        ${FS.TABS.map(function (tdef) {
          var on = tab === tdef.id;
          return html`<button key=${tdef.id} type="button" role="tab" id=${'fs-tab-' + tdef.id} aria-selected=${on ? 'true' : 'false'} aria-controls="fs-painel" className=${'fs-tab' + (on ? ' fs-tab--on' : '')} onClick=${function () { setTab(tdef.id); setView('busca'); }}>
            <span className="display-s fs-tab__nome">${FS.t('tab.' + tdef.id)}</span>
            <span className="label-s fs-tab__sub">${FS.t('tab.' + tdef.id + '.sub')}</span>
          </button>`;
        })}
      </div>

      <div id="fs-painel" role="tabpanel" aria-labelledby=${'fs-tab-' + tab}>
      <form className="fs-busca" onSubmit=${onSubmit}>
        <label className="label-m fs-busca__rotulo" htmlFor="fs-texto">${FS.t('q.label')}</label>
        <input id="fs-texto" className="fs-input" type="search" value=${T.text} autoComplete="off"
          placeholder=${FS.t('q.placeholder.' + tab)}
          onChange=${function (ev) { var v = ev.target.value; setTabState(tab, function (x) { return Object.assign({}, x, { text: v }); }); }} />
        <div className="fs-exemplos">
          <span className="label-s">${FS.t('q.examples')}</span>
          ${examples.map(function (ex) { return html`<button key=${ex} type="button" className="fs-link link-m" onClick=${function () { setTabState(tab, function (x) { return Object.assign({}, x, { text: ex }); }); }}>${ex}</button>`; })}
        </div>
        <p className="label-s fs-nota">${FS.t('note.' + tab)}</p>

        <div className="fs-grupos">
          ${groups.map(function (gr) { return html`<${Grupo} key=${tab + gr.id} group=${gr} value=${T.sel[gr.id]} onPick=${pick} onAdd=${addCustom} onRemove=${removeCustom} lang=${lang} custom=${custom} />`; })}

          <div className="fs-group" role="group" aria-label=${FS.t('crop.name')}>
            <div className="fs-group__nome label-m">${FS.t('crop.name')}<span className="fs-group__dica label-s">${FS.t('crop.hint')}</span></div>
            <div className="fs-chips">
              ${FS.CROPS.map(function (cr) { return html`<${Chip} key=${cr.id} on=${cropId === cr.id} onClick=${function () { setCropId(cr.id); }}>${FS.cropLabel(cr)}<//>`; })}
            </div>
          </div>

          <div className="fs-group" role="group" aria-label=${FS.t('opt.name')}>
            <div className="fs-group__nome label-m">${FS.t('opt.name')}<span className="fs-group__dica label-s">${FS.t('opt.hint')}</span></div>
            <div className="fs-chips">
              <${Chip} on=${horizontal} onClick=${function () { setHorizontal(!horizontal); }} title=${FS.t('opt.horizontal.t')}>${FS.t('opt.horizontal')}<//>
              <${Chip} on=${useAI} onClick=${function () { setUseAI(!useAI); }} title=${FS.t('opt.ai.t')}>${FS.t('opt.ai')}<//>
            </div>
          </div>

          <div className="fs-group" role="group" aria-label=${FS.t('ai.name')}>
            <div className="fs-group__nome label-m">${FS.t('ai.name')}<span className="fs-group__dica label-s">${FS.t('ai.hint')}</span></div>
            <div className="fs-chips">
              ${FS.AIS.map(function (ai) {
                return html`<${Chip} key=${ai.id} on=${!!aiCfg.on[ai.id] && (!ai.needsKey || !!secrets.ai[ai.id])} title=${FS.t('ai.sub.' + ai.id)} onClick=${function () { toggleAi(ai.id); }}>${ai.label}${needsKeyMark(ai, secrets.ai[ai.id])}<//>`;
              })}
            </div>
          </div>

          <div className="fs-group" role="group" aria-label=${FS.t('src.name')}>
            <div className="fs-group__nome label-m">${FS.t('src.name')}<span className="fs-group__dica label-s">${FS.t('src.hint')}</span></div>
            <div className="fs-fontes">
              <div className="fs-chips">
                ${tabSources.map(function (sc) {
                  return html`<${Chip} key=${sc.id} on=${!!srcOn[sc.id] && srcReady(sc)} title=${FS.t('src.sub.' + sc.id)} onClick=${function () { toggleSrc(sc.id); }}>${FS.sourceLabel(sc)}${needsKeyMark(sc, secrets.keys[FS.keyOf(sc)])}<//>`;
                })}
              </div>
              ${anyKeyMissing ? html`<p className="label-s fs-fontes__nota">${FS.t('keynote')}</p>` : null}
            </div>
            <details className="fs-chaves" ref=${keysRef}>
              <summary className="link-m">${FS.t('keys.summary')}</summary>
              <p className="texto-s">${FS.t('keys.note')} <a href="#seguranca">${FS.t('sec.title')}</a></p>
              ${FS.KEY_NAMES.map(function (name) {
                var def = FS.sourceDef(name);
                return html`<label key=${name} className="fs-chaves__linha">
                  <span className="label-s">${def.label} <a href=${def.keyUrl} target="_blank" rel="noopener noreferrer">${FS.t('keys.get')}</a></span>
                  <input className="fs-input fs-input--pequeno" type="password" autoComplete="off" spellCheck="false" data-1p-ignore="true" data-lpignore="true" value=${secrets.keys[name] || ''}
                    onChange=${function (ev) { setSourceKey(name, ev.target.value.trim()); }} />
                </label>`;
              })}
              ${FS.AIS.filter(function (ai) { return ai.needsKey; }).map(function (ai) {
                return html`<div key=${ai.id} className="fs-chaves__linha">
                  <span className="label-s">${ai.label} <a href=${ai.keyUrl} target="_blank" rel="noopener noreferrer">${FS.t('keys.get')}</a></span>
                  <input className="fs-input fs-input--pequeno" type="password" autoComplete="off" spellCheck="false" data-1p-ignore="true" data-lpignore="true" aria-label=${ai.label} value=${secrets.ai[ai.id] || ''}
                    onChange=${function (ev) { setAiKey(ai.id, ev.target.value.trim()); }} />
                  <input className="fs-input fs-input--pequeno" type="text" autoComplete="off" spellCheck="false" aria-label=${FS.t('keys.model') + ' ' + ai.label} placeholder=${FS.t('keys.model') + ': ' + ai.model} value=${aiCfg.models[ai.id] || ''}
                    onChange=${function (ev) { setAiModel(ai.id, ev.target.value.trim()); }} />
                  ${ai.paid ? html`<p className="label-s fs-chaves__aviso">${FS.t('keys.paid.' + ai.id)}</p>` : null}
                </div>`;
              })}
            </details>
          </div>
        </div>

        <div className="fs-acoes">
          <${P.BotaoPill} variante="solido" onClick=${function () { search(false); }}>${FS.t('act.search')}<//>
          ${(activeCount > 0 || T.text) ? html`<button type="button" className="fs-link link-m" onClick=${clearAll}>${FS.t('act.clear')}</button>` : null}
          <input type="submit" hidden />
        </div>
      </form>

      <section className="fs-resultados" aria-live="polite">
        <div className="fs-resultados__topo">
          <h2 className="display-s fs-resultados__titulo">${view === 'pins' ? FS.t('res.pins') : FS.t('res.title')}<span className="fs-resultados__n label-m"> ✦ ${shown.length}</span></h2>
          ${view === 'pins' ? html`<div className="fs-tipos" role="group" aria-label=${FS.t('res.show')}>
            <span className="label-s">${FS.t('res.show')}</span>
            <${Chip} on=${pinFilter === 'all'} onClick=${function () { setPinFilter('all'); }}>${FS.t('res.all')}<//>
            <${Chip} on=${pinFilter === 'frames'} onClick=${function () { setPinFilter('frames'); }}>${FS.t('res.frames')}<//>
            <${Chip} on=${pinFilter === 'gifs'} onClick=${function () { setPinFilter('gifs'); }}>${FS.t('res.gifs')}<//>
            <${Chip} on=${pinFilter === 'moves'} onClick=${function () { setPinFilter('moves'); }}>${FS.t('res.videos')}<//>
          </div>` : null}
          ${view === 'pins' && pins.length ? html`<div className="fs-resultados__acoes">
            <button type="button" className="fs-link link-m" onClick=${exportPins}>${FS.t('pins.export')}</button>
            <button type="button" className="fs-link link-m" onClick=${clearPins}>${confirmClear ? FS.t('pins.confirm') : FS.t('pins.clear')}</button>
          </div>` : null}
        </div>

        ${view === 'busca' && T.planInfo ? html`<${PlanPanel} info=${T.planInfo} tab=${tab} lang=${lang} />` : null}

        ${view === 'busca' && T.searched ? html`<ul className="fs-status label-s">
          ${enabledSrc.filter(function (sc) { return T.status[sc.id]; }).map(function (sc) {
            var s2 = T.status[sc.id];
            var txt = s2.state === 'loading' ? FS.t('status.loading')
              : s2.state === 'error' ? FS.t('status.error', { msg: FS.errText({ code: s2.code }) })
              : (s2.n === 1 ? FS.t('status.one') : FS.t('status.many', { n: s2.n })) + (s2.used ? ' (“' + s2.used + '”)' : '');
            return html`<li key=${sc.id} className=${s2.state === 'error' ? 'fs-status--erro' : ''}>${srcLabel(sc.id)}: ${txt}</li>`;
          })}
        </ul>` : null}

        ${view === 'busca' && T.searched && T.ext.length ? html`<p className="fs-ext label-s">${FS.t('ext.label')} ${T.ext.map(function (x) { return html`<a key=${x.label} className="link-m" href=${x.url} target="_blank" rel="noopener noreferrer">${x.label} ↗</a>`; })}</p>` : null}

        ${shown.length ? html`<div className="fs-grid">
          ${shown.map(function (it) {
            return html`<${Card} key=${it.uid} item=${it} ratio=${crop.ratio} pinned=${!!pinned[it.uid]} onPin=${togglePin} onOpen=${setLightbox} onDownload=${download} lang=${lang} />`;
          })}
        </div>` : html`<p className="fs-vazio texto-l">${view === 'pins' ? FS.t('empty.pins') : T.searched && !loading && !asking ? FS.t('empty.none') : FS.t('empty.start')}</p>`}

        ${view === 'busca' && T.searched && enabledSrc.length && !loading && !asking ? html`<div className="fs-mais">
          <${P.BotaoPill} variante="contorno-escuro" onClick=${function () { search(true); }}>${FS.t('more.load')}<//>
        </div>` : null}
      </section>
      </div>

      <section className="fs-seg" id="seguranca" aria-labelledby="fs-seg-h">
        <h2 className="display-s" id="fs-seg-h">${FS.t('sec.title')}</h2>
        <p className="texto-l fs-seg__lead">${FS.t('sec.lead')}</p>
        <ol className="fs-seg__lista">
          ${[1, 2, 3, 4, 5, 6, 7].map(function (i) {
            return html`<li key=${i} className="fs-seg__item"><h3 className="label-m">${FS.t('sec.' + i + '.t')}</h3><p className="texto-m">${FS.t('sec.' + i + '.b')}</p></li>`;
          })}
        </ol>
        <div className="fs-seg__controles">
          <p className="label-m">${FS.t('sec.status')}: <strong>${stored}</strong></p>
          <div className="fs-chips">
            <${Chip} on=${remember} onClick=${toggleRemember} title=${FS.t('sec.remember.t')}>${FS.t('sec.remember')}<//>
          </div>
          <div className="fs-seg__botoes">
            <button type="button" className="fs-link link-m" onClick=${eraseKeys}>${confirmErase === 'keys' ? FS.t('sec.confirm') : FS.t('sec.erase.keys')}</button>
            <button type="button" className="fs-link link-m" onClick=${eraseAll}>${confirmErase === 'all' ? FS.t('sec.confirm') : FS.t('sec.erase.all')}</button>
          </div>
        </div>
        <p className="label-s fs-seg__hosts">${FS.t('sec.hosts')} ${HOSTS.join(' · ')}</p>
      </section>

      <footer className="fs-rodape">
        <${P.Titulo} tamanho="s" as="p" antes=${FS.t('foot.before')} acento=${FS.t('foot.accent')} />
        <p className="texto-m">${FS.t('foot.text')}</p>
        <p className="label-s fs-rodape__links">${LINKS.map(function (lk) { return html`<a key=${lk[0]} href=${lk[1]} target="_blank" rel="noopener noreferrer">${lk[0]} ↗</a>`; })}</p>
        <p className="label-s fs-rodape__tmdb">${FS.t('foot.tmdb')}</p>
        <p className="label-m fs-rodape__autor">${FS.t('foot.by')} <a href="https://www.ltandrade.com" target="_blank" rel="noopener noreferrer">www.ltandrade.com</a></p>
      </footer>

      ${lightbox ? html`<${Lightbox} item=${lightbox} pinned=${!!pinned[lightbox.uid]} onClose=${function () { setLightbox(null); }} onStep=${step} onPin=${togglePin} onDownload=${download} lang=${lang} />` : null}
      ${toast ? html`<div className="fs-toast label-m" role="status">${FS.t(toast.key, toast.vars)}${toast.href ? html` <a href=${toast.href} target="_blank" rel="noopener noreferrer">${FS.t('toast.open')}</a>` : null}</div>` : null}
    </div>`;
  }

  ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`);
})();
