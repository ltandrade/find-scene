/* Find-Scene — interface. React 18 + htm (sem build) + componentes do design system "Portfólio". */
(function () {
  var FS = window.FindScene;
  var P = window.Portfolio;
  var React = window.React;
  var html = window.htm.bind(React.createElement);
  var useState = React.useState, useEffect = React.useEffect, useRef = React.useRef, useMemo = React.useMemo;

  var DEFAULT_SRC = { openverse: true, commons: true, archive: true, openversegif: true, commonsvideo: true };
  var KEY_NAMES = ['pexels', 'pixabay', 'giphy', 'tenor'];
  var LINKS = [
    ['Openverse', 'https://openverse.org'], ['Wikimedia Commons', 'https://commons.wikimedia.org'], ['Internet Archive', 'https://archive.org'],
    ['Pexels', 'https://www.pexels.com'], ['Pixabay', 'https://pixabay.com'], ['Giphy', 'https://giphy.com'], ['Tenor', 'https://tenor.com'],
    ['Pollinations', 'https://pollinations.ai'], ['LLM7', 'https://llm7.io'], ['Puter', 'https://puter.com'],
    ['Claude', 'https://www.anthropic.com/claude'], ['Google Gemini', 'https://aistudio.google.com'], ['Groq', 'https://groq.com'], ['OpenRouter', 'https://openrouter.ai']
  ];

  function srcLabel(id) { var d = FS.sourceDef(id); return d ? FS.sourceLabel(d) : id; }

  /* ---------- peças pequenas ---------- */
  function Chip(props) {
    return html`<button type="button" className="fs-chip label-s" aria-pressed=${props.on ? 'true' : 'false'} onClick=${props.onClick} title=${props.title || ''}>${props.children}</button>`;
  }

  function Grupo(props) {
    var g = props.group;
    return html`<div className="fs-group" role="group" aria-label=${FS.groupLabel(g)}>
      <div className="fs-group__nome label-m">${FS.groupLabel(g)}<span className="fs-group__dica label-s">${FS.groupHint(g)}</span></div>
      <div className="fs-chips">
        ${g.items.map(function (it) {
          return html`<${Chip} key=${it.id} on=${props.value === it.id} onClick=${function () { props.onPick(g.id, props.value === it.id ? null : it.id); }}>${FS.itemLabel(g.id, it)}<//>`;
        })}
      </div>
    </div>`;
  }

  function Card(props) {
    var it = props.item;
    var s = useState(it.thumb), src = s[0], setSrc = s[1];
    var st = useState('loading'), state = st[0], setState = st[1];
    var pl = useState(false), playing = pl[0], setPlaying = pl[1];
    var motion = FS.isMotion(it);
    var ratio = props.ratio || (it.w && it.h ? it.w / it.h : 16 / 9);
    var meta = [srcLabel(it.source), it.license].filter(Boolean).join(' · ');
    var shownSrc = playing && it.kind === 'gif' ? (it.preview || it.full) : src;

    function onError() {
      if (it.fallback && src !== it.fallback) { setSrc(it.fallback); return; }
      setState('error');
    }

    return html`<article className="fs-card">
      <div className="fs-card__media" style=${{ aspectRatio: String(ratio) }}
        onMouseEnter=${motion ? function () { setPlaying(true); } : null} onMouseLeave=${motion ? function () { setPlaying(false); } : null}>
        ${state !== 'error' ? html`<button type="button" className="fs-card__abrir" aria-label=${FS.t('card.open', { t: it.title })} onClick=${function () { props.onOpen(it); }}>
          ${playing && it.kind === 'video'
            ? html`<video src=${it.full} poster=${it.thumb} muted=${true} loop=${true} autoPlay=${true} playsInline=${true} onError=${function () { setPlaying(false); }}></video>`
            : html`<img src=${shownSrc} alt=${it.title} loading="lazy" referrerPolicy="no-referrer" onLoad=${function () { setState('ok'); }} onError=${onError} />`}
        </button>` : null}
        ${it.kind && it.kind !== 'image' ? html`<span className="fs-badge label-s">${FS.t('kind.' + it.kind)}</span>` : null}
        ${state === 'loading' && !playing ? html`<span className="fs-card__estado label-m">${FS.t('card.loading')}</span>` : null}
        ${state === 'error' ? html`<div className="fs-card__estado fs-card__estado--erro label-s"><span>${FS.t('card.unavailable')}</span></div>` : null}
      </div>
      <p className="fs-card__meta label-s">${meta}</p>
      <p className="fs-card__titulo texto-s">${it.title}</p>
      ${it.creator ? html`<p className="fs-card__autor texto-s">${it.creatorUrl ? html`<a href=${it.creatorUrl} target="_blank" rel="noopener">${it.creator} ↗</a>` : it.creator}</p>` : null}
      <div className="fs-card__acoes">
        ${motion ? html`<button type="button" className="fs-link link-m" aria-pressed=${playing ? 'true' : 'false'} onClick=${function () { setPlaying(!playing); }}>${playing ? FS.t('card.stop') : FS.t('card.preview')}</button>` : null}
        <button type="button" className=${'fs-link link-m' + (props.pinned ? ' fs-link--on' : '')} aria-pressed=${props.pinned ? 'true' : 'false'} onClick=${function () { props.onPin(it); }}>${props.pinned ? FS.t('card.pinned') : FS.t('card.pin')}</button>
        <button type="button" className="fs-link link-m" onClick=${function () { props.onDownload(it); }}>${FS.t('card.dl')}</button>
        ${it.page ? html`<a className="fs-link link-m" href=${it.page} target="_blank" rel="noopener">${FS.t('card.src')}</a>` : null}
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
    return html`<div className="fs-lightbox" role="dialog" aria-modal="true" aria-label=${it.title}>
      <div className="fs-lightbox__topo label-m">
        <span>${srcLabel(it.source)} ✦ ${it.license}</span>
        <button type="button" className="fs-lightbox__fechar link-m" onClick=${props.onClose}>${FS.t('lb.close')}</button>
      </div>
      <div className="fs-lightbox__img">
        ${it.kind === 'video'
          ? html`<video key=${it.uid} src=${it.full} poster=${it.thumb} controls=${true} loop=${true} autoPlay=${true} muted=${true} playsInline=${true}></video>`
          : html`<img src=${src} alt=${it.title} referrerPolicy="no-referrer" onError=${function () { if (it.fallback && src !== it.fallback) setSrc(it.fallback); }} />`}
      </div>
      <div className="fs-lightbox__base">
        <p className="texto-s fs-lightbox__titulo">${it.title}${it.creator ? ' — ' + it.creator : ''}</p>
        <div className="fs-lightbox__acoes">
          <${P.BotaoPill} variante="solido" onClick=${function () { props.onPin(it); }}>${props.pinned ? FS.t('card.pinned') : FS.t('card.pin')}<//>
          <${P.BotaoPill} variante="contorno" onClick=${function () { props.onDownload(it); }}>${FS.t('card.dl')}<//>
          ${it.page ? html`<${P.BotaoPill} variante="contorno" href=${it.page} externo=${true}>${FS.t('card.src')}<//>` : null}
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

  /* o que as IAs entenderam: quem respondeu, filtros que ligaram, termos de busca e filmes de referência */
  function PlanPanel(props) {
    var info = props.info;
    if (!info) return null;
    var plan = info.plan;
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
          <span className="fs-termos">${FS.GROUPS.filter(function (g) { return plan.filters[g.id]; }).map(function (g) {
            return html`<span key=${g.id} className="fs-termo label-s">${FS.itemLabel(g.id, FS.item(g.id, plan.filters[g.id]))}</span>`;
          })}</span></div>` : null}
        ${plan.queries.length ? html`<div className="fs-plano__bloco"><span className="label-s">${FS.t('plan.photos')}</span>
          <span className="fs-termos">${plan.queries.map(function (q) { return html`<span key=${q} className="fs-termo label-s">${q}</span>`; })}</span></div>` : null}
        ${plan.motion.length ? html`<div className="fs-plano__bloco"><span className="label-s">${FS.t('plan.motion')}</span>
          <span className="fs-termos">${plan.motion.map(function (q) { return html`<span key=${q} className="fs-termo label-s">${q}</span>`; })}</span></div>` : null}
        ${plan.films.length ? html`<div className="fs-plano__bloco"><span className="label-s">${FS.t('plan.films')}</span>
          <ul className="fs-filmes">${plan.films.map(function (f) {
            var lk = FS.filmLinks(f);
            return html`<li key=${f} className="texto-s">${f} <a className="link-m" href=${lk.grab} target="_blank" rel="noopener">Film-Grab ↗</a> <a className="link-m" href=${lk.google} target="_blank" rel="noopener">Google ↗</a></li>`;
          })}</ul></div>` : null}
      </div>` : null}
    </section>`;
  }

  /* ---------- app ---------- */
  function initAi() {
    var base = FS.defaultAiCfg();
    var saved = FS.load('findscene.ai', {}) || {};
    return { on: Object.assign({}, base.on, saved.on), keys: Object.assign({}, saved.keys), models: Object.assign({}, saved.models) };
  }

  function App() {
    var lg = useState(FS.lang), lang = lg[0], setLangState = lg[1];
    var a = useState({}), sel = a[0], setSel = a[1];
    var b = useState(''), text = b[0], setText = b[1];
    var c = useState('16-9'), cropId = c[0], setCropId = c[1];
    var d = useState(true), horizontal = d[0], setHorizontal = d[1];
    var e = useState(true), cinematic = e[0], setCinematic = e[1];
    var f = useState(true), useAI = f[0], setUseAI = f[1];
    var g = useState(Object.assign({}, DEFAULT_SRC, FS.load('findscene.src', {}))), srcOn = g[0], setSrcOn = g[1];
    var h = useState(Object.assign({ pexels: '', pixabay: '', giphy: '', tenor: '' }, FS.load('findscene.keys', {}))), keys = h[0], setKeys = h[1];
    var i = useState([]), items = i[0], setItems = i[1];
    var j = useState({}), status = j[0], setStatus = j[1];
    var k = useState(1), page = k[0], setPage = k[1];
    var l = useState(FS.load('findscene.pins', [])), pins = l[0], setPins = l[1];
    var m = useState('busca'), view = m[0], setView = m[1];
    var n = useState(null), lightbox = n[0], setLightbox = n[1];
    var o = useState(null), toast = o[0], setToast = o[1];
    var q = useState(false), searched = q[0], setSearched = q[1];
    var s = useState([]), ext = s[0], setExt = s[1];
    var t = useState(false), confirmClear = t[0], setConfirmClear = t[1];
    var u = useState(initAi), aiCfg = u[0], setAiCfg = u[1];
    var v = useState(null), planInfo = v[0], setPlanInfo = v[1];
    var w = useState('all'), kindFilter = w[0], setKindFilter = w[1];

    var tokenRef = useRef(0);
    var lastRef = useRef(null);
    var toastTimer = useRef(null);
    var keysRef = useRef(null);
    function openKeys() { var d = keysRef.current; if (d) { d.open = true; try { d.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { d.scrollIntoView(); } } }
    var autoRef = useRef({}); /* filtros ligados sozinhos (texto ou IAs): a próxima busca troca; os que o usuário clicou ficam */

    useEffect(function () { FS.save('findscene.pins', pins); }, [pins]);
    useEffect(function () { FS.save('findscene.src', srcOn); }, [srcOn]);
    useEffect(function () { FS.save('findscene.keys', keys); }, [keys]);
    useEffect(function () { FS.save('findscene.ai', aiCfg); }, [aiCfg]);

    function changeLang(id) { FS.setLang(id); setLangState(id); }

    function say(key, vars, href) {
      setToast({ key: key, vars: vars, href: href || '' });
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(function () { setToast(null); }, href ? 12000 : 5000);
    }

    var crop = FS.crop(cropId);
    var pinned = useMemo(function () { var m2 = {}; pins.forEach(function (x) { m2[x.uid] = true; }); return m2; }, [pins]);
    var visible = useMemo(function () {
      return items.filter(function (x) {
        if (horizontal && !FS.isHorizontal(x)) return false;
        if (kindFilter === 'image') return !FS.isMotion(x);
        if (kindFilter === 'motion') return FS.isMotion(x);
        return true;
      });
    }, [items, horizontal, kindFilter]);
    var shown = view === 'pins' ? pins : visible;

    function pick(group, id) { delete autoRef.current[group]; setSel(function (prev) { var nx = Object.assign({}, prev); if (id) nx[group] = id; else delete nx[group]; return nx; }); }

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
        else if (res.status === 'link') say('toast.nodirect', null, res.url);
        else say('toast.fail');
      });
    }

    /* pedido atual (filtros + texto): o texto liga filtros sozinho, o resto vira texto livre */
    function currentQuery() {
      var parsed = FS.parseText(text);
      var manual = {};
      Object.keys(sel).forEach(function (gId) { if (autoRef.current[gId] !== sel[gId]) manual[gId] = sel[gId]; });
      var curSel = Object.assign({}, manual);
      Object.keys(parsed.sel).forEach(function (gId) { if (!curSel[gId]) curSel[gId] = parsed.sel[gId]; });
      var free = Object.keys(parsed.sel).length ? parsed.rest : text.trim();
      return { sel: curSel, manual: manual, free: free, original: text.trim() };
    }

    function runSources(ctx, pg, token, append) {
      var list = FS.SOURCES.filter(function (sc) { return srcOn[sc.id] && srcReady(sc); });
      setStatus(function (prev) {
        var nx = append ? Object.assign({}, prev) : {};
        list.forEach(function (sc) { nx[sc.id] = { state: 'loading' }; });
        return nx;
      });
      list.forEach(function (sc) {
        FS.searchSource(sc.id, Object.assign({}, ctx, { page: pg })).then(function (res) {
          if (token !== tokenRef.current) return;
          setItems(function (prev) { return FS.mergeItems(prev, res.items); });
          setStatus(function (prev) { var nx = Object.assign({}, prev); nx[sc.id] = { state: 'ok', n: res.items.length, used: res.used }; return nx; });
        }).catch(function (er) {
          if (token !== tokenRef.current) return;
          setStatus(function (prev) { var nx = Object.assign({}, prev); nx[sc.id] = { state: 'error', code: (er && er.code) || 'net' }; return nx; });
        });
      });
    }

    function search(append) {
      var token = ++tokenRef.current;
      setView('busca');
      if (append) {
        if (!lastRef.current) return;
        setPage(page + 1);
        runSources(lastRef.current, page + 1, token, true);
        return;
      }
      var qq = currentQuery();
      if (!qq.original && !Object.keys(qq.sel).length) { say('toast.typeSomething'); return; }
      if (!FS.SOURCES.some(function (sc) { return srcOn[sc.id] && srcReady(sc); })) { say('toast.pickSource'); return; }
      setSearched(true); setItems([]); setStatus({}); setPage(1);

      var aiOn = useAI && FS.aiEnabled(aiCfg).length > 0;
      var ready;
      if (aiOn) {
        setPlanInfo({ asking: true, runs: [], plan: null });
        ready = FS.aiPlan(qq.original, qq.sel, aiCfg, function (runs) {
          if (token === tokenRef.current) setPlanInfo(function (p) { return Object.assign({}, p, { runs: runs }); });
        });
      } else {
        setPlanInfo(null);
        ready = Promise.resolve({ plan: null, runs: [] });
      }
      ready.then(function (res) {
        if (token !== tokenRef.current) return;
        var built = FS.buildSearch(res.plan, qq.sel, qq.free, cinematic);
        if (aiOn) setPlanInfo({ asking: false, runs: res.runs, plan: res.plan });
        if (!built.queries.length && !built.motionQueries.length) { say('toast.typeSomething'); return; }
        var auto = {};
        Object.keys(built.sel).forEach(function (gId) { if (!qq.manual[gId]) auto[gId] = built.sel[gId]; });
        autoRef.current = auto;
        setSel(built.sel);
        var ctx = Object.assign({}, built, { horizontal: horizontal, keys: keys });
        lastRef.current = ctx;
        setExt(FS.externalLinks({
          motion: (res.plan && res.plan.motion[0]) || built.motionQueries[0],
          film: (res.plan && res.plan.film[0]) || built.queries[0]
        }));
        runSources(ctx, 1, token, false);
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

    function clearAll() { autoRef.current = {}; setSel({}); setText(''); }

    function srcReady(sc) { return !sc.needsKey || !!keys[FS.keyOf(sc)]; }
    function toggleSrc(id) {
      var def = FS.sourceDef(id);
      if (def && !srcReady(def)) { openKeys(); return; }
      setSrcOn(function (prev) { var nx = Object.assign({}, prev); nx[id] = !prev[id]; return nx; });
    }
    function toggleAi(id) {
      var def = FS.AIS.filter(function (a) { return a.id === id; })[0];
      if (def && def.needsKey && !aiCfg.keys[id]) { openKeys(); return; }
      setAiCfg(function (prev) { var nx = Object.assign({}, prev, { on: Object.assign({}, prev.on) }); nx.on[id] = !prev.on[id]; return nx; });
    }

    function setSourceKey(name, value) {
      setKeys(function (prev) { var nx = Object.assign({}, prev); nx[name] = value; return nx; });
      if (value) setSrcOn(function (prev) {
        var nx = Object.assign({}, prev);
        FS.SOURCES.forEach(function (sc) { if (sc.needsKey && FS.keyOf(sc) === name) nx[sc.id] = true; });
        return nx;
      });
    }
    function setAiKey(id, value) {
      setAiCfg(function (prev) {
        var nx = Object.assign({}, prev, { keys: Object.assign({}, prev.keys), on: Object.assign({}, prev.on) });
        nx.keys[id] = value;
        if (value) nx.on[id] = true;
        return nx;
      });
    }
    function setAiModel(id, value) {
      setAiCfg(function (prev) { var nx = Object.assign({}, prev, { models: Object.assign({}, prev.models) }); nx.models[id] = value; return nx; });
    }

    var activeCount = Object.keys(sel).length;
    var enabledSrc = FS.SOURCES.filter(function (sc) { return srcOn[sc.id] && srcReady(sc); });
    var loading = enabledSrc.some(function (sc) { return status[sc.id] && status[sc.id].state === 'loading'; });
    var asking = !!(planInfo && planInfo.asking);
    var examples = [1, 2, 3, 4, 5].map(function (x) { return FS.t('ex.' + x); });
    function needsKeyMark(def, hasKey) { return def.needsKey && !hasKey ? ' *' : ''; }
    var anyKeyMissing = FS.SOURCES.some(function (sc) { return sc.needsKey && !keys[FS.keyOf(sc)]; }) || FS.AIS.some(function (ai) { return ai.needsKey && !aiCfg.keys[ai.id]; });

    /* ---------- render ---------- */
    return html`<div className="fs-app" data-lang=${lang}>
      <header className="fs-nav label-m">
        <span>Find-Scene</span>
        <nav className="fs-nav__abas" aria-label=${FS.t('nav.sections')}>
          <button type="button" className=${'fs-aba link-m' + (view === 'busca' ? ' fs-aba--on' : '')} onClick=${function () { setView('busca'); }}>${FS.t('nav.search')}</button>
          <button type="button" className=${'fs-aba link-m' + (view === 'pins' ? ' fs-aba--on' : '')} onClick=${function () { setView('pins'); }}>${FS.t('nav.pins')} (${pins.length})</button>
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

      <form className="fs-busca" onSubmit=${onSubmit}>
        <label className="label-m fs-busca__rotulo" htmlFor="fs-texto">${FS.t('q.label')}</label>
        <input id="fs-texto" className="fs-input" type="search" value=${text} autoComplete="off"
          placeholder=${FS.t('q.placeholder')}
          onChange=${function (ev) { setText(ev.target.value); }} />
        <div className="fs-exemplos">
          <span className="label-s">${FS.t('q.examples')}</span>
          ${examples.map(function (ex) { return html`<button key=${ex} type="button" className="fs-link link-m" onClick=${function () { setText(ex); }}>${ex}</button>`; })}
        </div>

        <div className="fs-grupos">
          ${FS.GROUPS.map(function (gr) { return html`<${Grupo} key=${gr.id} group=${gr} value=${sel[gr.id]} onPick=${pick} lang=${lang} />`; })}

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
              <${Chip} on=${cinematic} onClick=${function () { setCinematic(!cinematic); }} title=${FS.t('opt.cinematic.t')}>${FS.t('opt.cinematic')}<//>
              <${Chip} on=${useAI} onClick=${function () { setUseAI(!useAI); }} title=${FS.t('opt.ai.t')}>${FS.t('opt.ai')}<//>
            </div>
          </div>

          <div className="fs-group" role="group" aria-label=${FS.t('ai.name')}>
            <div className="fs-group__nome label-m">${FS.t('ai.name')}<span className="fs-group__dica label-s">${FS.t('ai.hint')}</span></div>
            <div className="fs-chips">
              ${FS.AIS.map(function (ai) {
                return html`<${Chip} key=${ai.id} on=${!!aiCfg.on[ai.id] && (!ai.needsKey || !!aiCfg.keys[ai.id])} title=${FS.t('ai.sub.' + ai.id)} onClick=${function () { toggleAi(ai.id); }}>${ai.label}${needsKeyMark(ai, aiCfg.keys[ai.id])}<//>`;
              })}
            </div>
          </div>

          <div className="fs-group" role="group" aria-label=${FS.t('src.name')}>
            <div className="fs-group__nome label-m">${FS.t('src.name')}<span className="fs-group__dica label-s">${FS.t('src.hint')}</span></div>
            <div className="fs-fontes">
              <span className="label-s fs-fontes__titulo">${FS.t('src.photos')}</span>
              <div className="fs-chips">
                ${FS.SOURCES.filter(function (sc) { return sc.kind === 'image'; }).map(function (sc) {
                  return html`<${Chip} key=${sc.id} on=${!!srcOn[sc.id] && srcReady(sc)} title=${FS.t('src.sub.' + sc.id)} onClick=${function () { toggleSrc(sc.id); }}>${FS.sourceLabel(sc)}${needsKeyMark(sc, keys[FS.keyOf(sc)])}<//>`;
                })}
              </div>
              <span className="label-s fs-fontes__titulo">${FS.t('src.motion')}</span>
              <div className="fs-chips">
                ${FS.SOURCES.filter(function (sc) { return sc.kind === 'motion'; }).map(function (sc) {
                  return html`<${Chip} key=${sc.id} on=${!!srcOn[sc.id] && srcReady(sc)} title=${FS.t('src.sub.' + sc.id)} onClick=${function () { toggleSrc(sc.id); }}>${FS.sourceLabel(sc)}${needsKeyMark(sc, keys[FS.keyOf(sc)])}<//>`;
                })}
              </div>
              ${anyKeyMissing ? html`<p className="label-s fs-fontes__nota">${FS.t('keynote')}</p>` : null}
            </div>
            <details className="fs-chaves" ref=${keysRef}>
              <summary className="link-m">${FS.t('keys.summary')}</summary>
              <p className="texto-s">${FS.t('keys.note')}</p>
              ${KEY_NAMES.map(function (name) {
                var def = FS.sourceDef(name);
                return html`<label key=${name} className="fs-chaves__linha">
                  <span className="label-s">${def.label} <a href=${def.keyUrl} target="_blank" rel="noopener">${FS.t('keys.get')}</a></span>
                  <input className="fs-input fs-input--pequeno" type="password" autoComplete="off" spellCheck="false" value=${keys[name] || ''}
                    onChange=${function (ev) { setSourceKey(name, ev.target.value.trim()); }} />
                </label>`;
              })}
              ${FS.AIS.filter(function (ai) { return ai.needsKey; }).map(function (ai) {
                return html`<div key=${ai.id} className="fs-chaves__linha">
                  <span className="label-s">${ai.label} <a href=${ai.keyUrl} target="_blank" rel="noopener">${FS.t('keys.get')}</a></span>
                  <input className="fs-input fs-input--pequeno" type="password" autoComplete="off" spellCheck="false" aria-label=${ai.label} value=${aiCfg.keys[ai.id] || ''}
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
          ${(activeCount > 0 || text) ? html`<button type="button" className="fs-link link-m" onClick=${clearAll}>${FS.t('act.clear')}</button>` : null}
          <input type="submit" hidden />
        </div>
      </form>

      <section className="fs-resultados" aria-live="polite">
        <div className="fs-resultados__topo">
          <h2 className="display-s fs-resultados__titulo">${view === 'pins' ? FS.t('res.pins') : FS.t('res.title')}<span className="fs-resultados__n label-m"> ✦ ${shown.length}</span></h2>
          ${view === 'pins' && pins.length ? html`<div className="fs-resultados__acoes">
            <button type="button" className="fs-link link-m" onClick=${exportPins}>${FS.t('pins.export')}</button>
            <button type="button" className="fs-link link-m" onClick=${clearPins}>${confirmClear ? FS.t('pins.confirm') : FS.t('pins.clear')}</button>
          </div>` : null}
          ${view === 'busca' && searched ? html`<div className="fs-tipos" role="group" aria-label=${FS.t('res.show')}>
            <span className="label-s">${FS.t('res.show')}</span>
            <${Chip} on=${kindFilter === 'all'} onClick=${function () { setKindFilter('all'); }}>${FS.t('res.all')}<//>
            <${Chip} on=${kindFilter === 'image'} onClick=${function () { setKindFilter('image'); }}>${FS.t('res.photos')}<//>
            <${Chip} on=${kindFilter === 'motion'} onClick=${function () { setKindFilter('motion'); }}>${FS.t('res.motion')}<//>
          </div>` : null}
        </div>

        ${view === 'busca' && planInfo ? html`<${PlanPanel} info=${planInfo} lang=${lang} />` : null}

        ${view === 'busca' && searched ? html`<ul className="fs-status label-s">
          ${enabledSrc.filter(function (sc) { return status[sc.id]; }).map(function (sc) {
            var s2 = status[sc.id];
            var txt = s2.state === 'loading' ? FS.t('status.loading')
              : s2.state === 'error' ? FS.t('status.error', { msg: FS.errText({ code: s2.code }) })
              : (s2.n === 1 ? FS.t('status.one') : FS.t('status.many', { n: s2.n })) + (s2.used ? ' (“' + s2.used + '”)' : '');
            return html`<li key=${sc.id} className=${s2.state === 'error' ? 'fs-status--erro' : ''}>${srcLabel(sc.id)}: ${txt}</li>`;
          })}
        </ul>` : null}

        ${view === 'busca' && searched && ext.length ? html`<p className="fs-ext label-s">${FS.t('ext.label')} ${ext.map(function (x) { return html`<a key=${x.label} className="link-m" href=${x.url} target="_blank" rel="noopener">${x.label} ↗</a>`; })}</p>` : null}

        ${shown.length ? html`<div className="fs-grid">
          ${shown.map(function (it) {
            return html`<${Card} key=${it.uid} item=${it} ratio=${crop.ratio} pinned=${!!pinned[it.uid]} onPin=${togglePin} onOpen=${setLightbox} onDownload=${download} lang=${lang} />`;
          })}
        </div>` : html`<p className="fs-vazio texto-l">${view === 'pins' ? FS.t('empty.pins') : searched && !loading && !asking ? FS.t('empty.none') : FS.t('empty.start')}</p>`}

        ${view === 'busca' && searched && enabledSrc.length && !loading && !asking ? html`<div className="fs-mais">
          <${P.BotaoPill} variante="contorno-escuro" onClick=${function () { search(true); }}>${FS.t('more.load')}<//>
        </div>` : null}
      </section>

      <footer className="fs-rodape">
        <${P.Titulo} tamanho="s" as="p" antes=${FS.t('foot.before')} acento=${FS.t('foot.accent')} />
        <p className="texto-m">${FS.t('foot.text')}</p>
        <p className="label-s fs-rodape__links">${LINKS.map(function (lk) { return html`<a key=${lk[0]} href=${lk[1]} target="_blank" rel="noopener">${lk[0]} ↗</a>`; })}</p>
      </footer>

      ${lightbox ? html`<${Lightbox} item=${lightbox} pinned=${!!pinned[lightbox.uid]} onClose=${function () { setLightbox(null); }} onStep=${step} onPin=${togglePin} onDownload=${download} lang=${lang} />` : null}
      ${toast ? html`<div className="fs-toast label-m" role="status">${FS.t(toast.key, toast.vars)}${toast.href ? html` <a href=${toast.href} target="_blank" rel="noopener">${FS.t('toast.open')}</a>` : null}</div>` : null}
    </div>`;
  }

  ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`);
})();
