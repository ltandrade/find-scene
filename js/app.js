/* Find-Scene — interface. React 18 + htm (sem build) + componentes do design system "Portfólio". */
(function () {
  var FS = window.FindScene;
  var P = window.Portfolio;
  var React = window.React;
  var html = window.htm.bind(React.createElement);
  var useState = React.useState, useEffect = React.useEffect, useRef = React.useRef, useMemo = React.useMemo;

  var SRC_LABEL = { ia: 'IA', openverse: 'Openverse', commons: 'Wikimedia Commons', pexels: 'Pexels', pixabay: 'Pixabay' };
  var EXEMPLOS = [
    'close contra-plongée neon',
    'whip pan rua à noite',
    'grande plano geral deserto uma pessoa andando',
    'rack focus duas pessoas conversando',
    'plano zenital multidão'
  ];

  /* ---------- peças pequenas ---------- */
  function Chip(props) {
    return html`<button type="button" className="fs-chip label-s" aria-pressed=${props.on ? 'true' : 'false'} onClick=${props.onClick} title=${props.title || ''}>${props.children}</button>`;
  }

  function Grupo(props) {
    var g = props.group;
    return html`<div className="fs-group" role="group" aria-label=${g.label}>
      <div className="fs-group__nome label-m">${g.label}<span className="fs-group__dica label-s">${g.hint}</span></div>
      <div className="fs-chips">
        ${g.items.map(function (it) {
          return html`<${Chip} key=${it.id} on=${props.value === it.id} onClick=${function () { props.onPick(g.id, props.value === it.id ? null : it.id); }}>${it.label}<//>`;
        })}
      </div>
    </div>`;
  }

  function Card(props) {
    var it = props.item;
    var s = useState(it.thumb), src = s[0], setSrc = s[1];
    var st = useState(it.ai ? 'loading' : 'ok'), state = st[0], setState = st[1];
    var tr = useState(0), tries = tr[0], setTries = tr[1];

    var ratio = props.ratio || (it.w && it.h ? it.w / it.h : 16 / 9);
    var meta = [SRC_LABEL[it.source] || it.source, it.license].filter(Boolean).join(' · ');

    function onError() {
      if (!it.ai && it.fallback && src !== it.fallback) { setSrc(it.fallback); return; }
      setState('error');
    }
    function retry() {
      setState('loading'); setTries(tries + 1);
      setSrc(it.thumb + '&r=' + (tries + 1));
    }

    return html`<article className="fs-card">
      <div className="fs-card__media" style=${{ aspectRatio: String(ratio) }}>
        ${state !== 'error' ? html`<button type="button" className="fs-card__abrir" aria-label=${'Ampliar: ' + it.title} onClick=${function () { props.onOpen(it); }}>
          <img src=${src} alt=${it.title} loading="lazy" referrerPolicy="no-referrer" onLoad=${function () { setState('ok'); }} onError=${onError} />
        </button>` : null}
        ${state === 'loading' ? html`<span className="fs-card__estado label-m">${it.ai ? 'IA gerando… até 1 min' : 'Carregando…'}</span>` : null}
        ${state === 'error' ? html`<div className="fs-card__estado fs-card__estado--erro label-s">
          <span>${it.ai ? 'A IA gratuita está ocupada ou no limite.' : 'Imagem indisponível.'}</span>
          ${it.ai ? html`<button type="button" className="fs-link link-m" onClick=${retry}>Tentar de novo</button>` : null}
        </div>` : null}
      </div>
      <p className="fs-card__meta label-s">${meta}</p>
      ${it.creator ? html`<p className="fs-card__autor texto-s">${it.creatorUrl ? html`<a href=${it.creatorUrl} target="_blank" rel="noopener">${it.creator} ↗</a>` : it.creator}</p>` : null}
      <div className="fs-card__acoes">
        <button type="button" className=${'fs-link link-m' + (props.pinned ? ' fs-link--on' : '')} aria-pressed=${props.pinned ? 'true' : 'false'} onClick=${function () { props.onPin(it); }}>${props.pinned ? '✦ Fixado' : '✦ Fixar'}</button>
        <button type="button" className="fs-link link-m" onClick=${function () { props.onDownload(it); }}>↓ Baixar</button>
        ${it.page ? html`<a className="fs-link link-m" href=${it.page} target="_blank" rel="noopener">Fonte ↗</a>` : null}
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
    return html`<div className="fs-lightbox" role="dialog" aria-modal="true" aria-label=${'Imagem: ' + it.title}>
      <div className="fs-lightbox__topo label-m">
        <span>${SRC_LABEL[it.source] || it.source} ✦ ${it.license}</span>
        <button type="button" className="fs-lightbox__fechar link-m" onClick=${props.onClose}>Fechar ✕</button>
      </div>
      <div className="fs-lightbox__img">
        <img src=${src} alt=${it.title} referrerPolicy="no-referrer" onError=${function () { if (it.fallback && src !== it.fallback) setSrc(it.fallback); }} />
      </div>
      <div className="fs-lightbox__base">
        <p className="texto-s fs-lightbox__titulo">${it.title}${it.creator ? ' — ' + it.creator : ''}</p>
        ${it.prompt ? html`<p className="texto-s fs-lightbox__prompt">Prompt: ${it.prompt}</p>` : null}
        <div className="fs-lightbox__acoes">
          <${P.BotaoPill} variante="solido" onClick=${function () { props.onPin(it); }}>${props.pinned ? '✦ Fixado' : '✦ Fixar'}<//>
          <${P.BotaoPill} variante="contorno" onClick=${function () { props.onDownload(it); }}>↓ Baixar<//>
          ${it.page ? html`<${P.BotaoPill} variante="contorno" href=${it.page} externo=${true}>Fonte ↗<//>` : null}
          <button type="button" className="fs-link link-m fs-lightbox__nav" onClick=${function () { props.onStep(-1); }}>← Anterior</button>
          <button type="button" className="fs-link link-m fs-lightbox__nav" onClick=${function () { props.onStep(1); }}>Próxima →</button>
        </div>
      </div>
    </div>`;
  }

  /* ---------- app ---------- */
  function App() {
    var a = useState({}), sel = a[0], setSel = a[1];
    var b = useState(''), text = b[0], setText = b[1];
    var c = useState('16-9'), cropId = c[0], setCropId = c[1];
    var d = useState(true), horizontal = d[0], setHorizontal = d[1];
    var e = useState(true), cinematic = e[0], setCinematic = e[1];
    var f = useState(true), useAI = f[0], setUseAI = f[1];
    var g = useState(FS.load('findscene.src', { ia: true, openverse: true, commons: true, pexels: false, pixabay: false })), srcOn = g[0], setSrcOn = g[1];
    var h = useState(FS.load('findscene.keys', { pexels: '', pixabay: '' })), keys = h[0], setKeys = h[1];
    var i = useState([]), items = i[0], setItems = i[1];
    var j = useState({}), status = j[0], setStatus = j[1];
    var k = useState(1), page = k[0], setPage = k[1];
    var l = useState(FS.load('findscene.pins', [])), pins = l[0], setPins = l[1];
    var m = useState('busca'), view = m[0], setView = m[1];
    var n = useState(null), lightbox = n[0], setLightbox = n[1];
    var o = useState(null), toast = o[0], setToast = o[1];
    var p = useState(''), busy = p[0], setBusy = p[1];
    var q = useState(false), searched = q[0], setSearched = q[1];
    var r = useState(0), aiWait = r[0], setAiWait = r[1];
    var s = useState([]), ext = s[0], setExt = s[1];
    var t = useState(false), confirmClear = t[0], setConfirmClear = t[1];

    var tokenRef = useRef(0);
    var lastRef = useRef(null);
    var toastTimer = useRef(null);

    useEffect(function () { FS.save('findscene.pins', pins); }, [pins]);
    useEffect(function () { FS.save('findscene.src', srcOn); }, [srcOn]);
    useEffect(function () { FS.save('findscene.keys', keys); }, [keys]);

    /* contagem regressiva do limite da IA gratuita */
    useEffect(function () {
      var id = setInterval(function () { setAiWait(Math.ceil(FS.aiWaitMs() / 1000)); }, 1000);
      return function () { clearInterval(id); };
    }, []);

    function say(msg, href) {
      setToast({ msg: msg, href: href || '' });
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(function () { setToast(null); }, href ? 12000 : 5000);
    }

    var crop = FS.crop(cropId);
    var pinned = useMemo(function () { var m2 = {}; pins.forEach(function (x) { m2[x.uid] = true; }); return m2; }, [pins]);
    var visible = useMemo(function () { return horizontal ? items.filter(FS.isHorizontal) : items; }, [items, horizontal]);
    var shown = view === 'pins' ? pins : visible;

    function pick(group, id) { setSel(function (prev) { var nx = Object.assign({}, prev); if (id) nx[group] = id; else delete nx[group]; return nx; }); }

    function togglePin(it) {
      setPins(function (prev) {
        if (prev.some(function (x) { return x.uid === it.uid; })) return prev.filter(function (x) { return x.uid !== it.uid; });
        return [Object.assign({}, it, { pinnedAt: Date.now() })].concat(prev);
      });
    }

    function download(it) {
      say('Baixando…');
      FS.download(it).then(function (res) {
        if (res.status === 'ok') say('Imagem baixada ✦');
        else if (res.status === 'link') say('Esse servidor não permite download direto. Abra a imagem e salve com o botão direito.', res.url);
        else say('Não consegui baixar essa imagem.');
      });
    }

    function extQueryFrom(qq) {
      var bits = [];
      ['move', 'cut', 'shot', 'angle'].forEach(function (gId) { var it = FS.item(gId, qq.sel[gId]); if (it) bits.push(it.en); });
      if (qq.free) bits.unshift(qq.free);
      return bits.join(' ').trim() || 'camera movement';
    }

    function generateAi(qq) {
      var wait = FS.aiWaitMs();
      if (wait > 0) { say('A IA gratuita só gera 1 imagem a cada 45 s. Falta ' + Math.ceil(wait / 1000) + ' s.'); return; }
      FS.aiMarkImage();
      setAiWait(45);
      var it = FS.aiItem(qq.sel, qq.free, crop.ratio);
      setItems(function (prev) { return [it].concat(prev); });
    }

    /* pedido atual (filtros + texto) sem chamar a IA de texto */
    function currentQuery() {
      var parsed = FS.parseText(text);
      var curSel = Object.assign({}, sel);
      Object.keys(parsed.sel).forEach(function (gId) { if (!curSel[gId]) curSel[gId] = parsed.sel[gId]; });
      var free = Object.keys(parsed.sel).length ? parsed.rest : text.trim();
      return { sel: curSel, free: free, horizontal: horizontal, cinematic: cinematic, keys: keys };
    }

    function search(append) {
      var token = ++tokenRef.current;
      setView('busca');
      var base = Promise.resolve(null);
      var qq;
      var pg;
      if (append) {
        qq = lastRef.current; if (!qq) return;
        pg = page + 1;
      } else {
        qq = currentQuery();
        pg = 1;
        var original = text.trim();
        if (useAI && original && qq.free && FS.aiTextWaitMs() === 0) {
          setBusy('A IA está lendo o seu pedido…');
          base = FS.aiInterpret(original);
        }
      }
      return base.then(function (ai) {
        if (token !== tokenRef.current) return;
        setBusy('');
        if (ai) {
          Object.keys(ai.sel).forEach(function (gId) { if (!qq.sel[gId]) qq.sel[gId] = ai.sel[gId]; });
          if (ai.queryEn) qq.free = ai.queryEn;
        }
        if (!append) {
          setSel(qq.sel);
          setItems([]);
          setStatus({});
          setExt(FS.externalLinks(extQueryFrom(qq)));
        }
        lastRef.current = qq; setPage(pg); setSearched(true);

        var stock = FS.SOURCES.filter(function (sc) { return sc.id !== 'ia' && srcOn[sc.id]; });
        if (!stock.length && !srcOn.ia) { say('Escolha pelo menos uma fonte.'); return; }
        if (!FS.buildParts(qq.sel, qq.free).length) { say('Digite algo ou escolha pelo menos um filtro.'); return; }

        setStatus(function (prev) { var nx = Object.assign({}, prev); stock.forEach(function (sc) { nx[sc.id] = { state: 'loading' }; }); return nx; });
        stock.forEach(function (sc) {
          FS.searchSource(sc.id, Object.assign({}, qq, { page: pg })).then(function (res) {
            if (token !== tokenRef.current) return;
            setItems(function (prev) { return FS.mergeItems(prev, res.items); });
            setStatus(function (prev) { var nx = Object.assign({}, prev); nx[sc.id] = { state: 'ok', n: res.items.length, used: res.used }; return nx; });
          }).catch(function (er) {
            if (token !== tokenRef.current) return;
            setStatus(function (prev) { var nx = Object.assign({}, prev); nx[sc.id] = { state: 'error', msg: er.message }; return nx; });
          });
        });
        if (srcOn.ia && !append) generateAi(qq);
      });
    }

    function onSubmit(ev) { ev.preventDefault(); search(false); }

    function exportPins() {
      var blob = new Blob([JSON.stringify(pins, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var el = document.createElement('a');
      el.href = url; el.download = 'find-scene-fixados.json';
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

    function clearAll() { setSel({}); setText(''); }

    var activeCount = Object.keys(sel).length;
    var stockOn = FS.SOURCES.filter(function (sc) { return sc.id !== 'ia' && srcOn[sc.id]; });
    var loading = stockOn.some(function (sc) { return status[sc.id] && status[sc.id].state === 'loading'; });

    /* ---------- render ---------- */
    return html`<div className="fs-app">
      <header className="fs-nav label-m">
        <span>Find-Scene</span>
        <nav className="fs-nav__abas" aria-label="Seções">
          <button type="button" className=${'fs-aba link-m' + (view === 'busca' ? ' fs-aba--on' : '')} onClick=${function () { setView('busca'); }}>Busca</button>
          <button type="button" className=${'fs-aba link-m' + (view === 'pins' ? ' fs-aba--on' : '')} onClick=${function () { setView('pins'); }}>Fixados (${pins.length})</button>
        </nav>
      </header>

      <section className="fs-hero">
        <${P.Titulo} tamanho="xl" antes="Find-" acento="Scene" />
        <p className="fs-hero__lead texto-l">Planos, ângulos, movimentos de câmera e transições para o seu próximo storyboard. Busque com IA pública e bancos gratuitos, fixe as referências e baixe direto da fonte.</p>
        <div className="fs-hero__selo"><${P.Selo} texto="Grátis ✦ sem login" tamanho=${150} /></div>
      </section>

      <${P.Faixa} itens=${['Plano', 'Ângulo', 'Movimento', 'Corte', 'Tonalidade', 'Pessoas', 'Ação']} />

      <form className="fs-busca" onSubmit=${onSubmit}>
        <label className="label-m fs-busca__rotulo" htmlFor="fs-texto">O que você quer ver?</label>
        <input id="fs-texto" className="fs-input" type="search" value=${text} autoComplete="off"
          placeholder="ex.: close contra-plongée neon · whip pan na rua · plano geral deserto"
          onChange=${function (ev) { setText(ev.target.value); }} />
        <div className="fs-exemplos">
          <span className="label-s">Exemplos</span>
          ${EXEMPLOS.map(function (ex) { return html`<button key=${ex} type="button" className="fs-link link-m" onClick=${function () { setText(ex); }}>${ex}</button>`; })}
        </div>

        <div className="fs-grupos">
          ${FS.GROUPS.map(function (gr) { return html`<${Grupo} key=${gr.id} group=${gr} value=${sel[gr.id]} onPick=${pick} />`; })}

          <div className="fs-group" role="group" aria-label="Corte">
            <div className="fs-group__nome label-m">Corte (proporção)<span className="fs-group__dica label-s">Recorte das imagens na tela</span></div>
            <div className="fs-chips">
              ${FS.CROPS.map(function (cr) { return html`<${Chip} key=${cr.id} on=${cropId === cr.id} onClick=${function () { setCropId(cr.id); }}>${cr.label}<//>`; })}
            </div>
          </div>

          <div className="fs-group" role="group" aria-label="Opções">
            <div className="fs-group__nome label-m">Opções<span className="fs-group__dica label-s">Como a busca se comporta</span></div>
            <div className="fs-chips">
              <${Chip} on=${horizontal} onClick=${function () { setHorizontal(!horizontal); }} title="Mostra só imagens mais largas que altas">Só horizontais<//>
              <${Chip} on=${cinematic} onClick=${function () { setCinematic(!cinematic); }} title="Acrescenta a palavra cinematic nas buscas dos bancos">Estilo cinematográfico<//>
              <${Chip} on=${useAI} onClick=${function () { setUseAI(!useAI); }} title="A IA traduz o seu pedido e preenche os filtros">IA entende o pedido<//>
            </div>
          </div>

          <div className="fs-group" role="group" aria-label="Fontes">
            <div className="fs-group__nome label-m">Fontes<span className="fs-group__dica label-s">Todas gratuitas</span></div>
            <div className="fs-chips">
              ${FS.SOURCES.map(function (sc) {
                return html`<${Chip} key=${sc.id} on=${!!srcOn[sc.id]} title=${sc.sub} onClick=${function () { setSrcOn(function (prev) { var nx = Object.assign({}, prev); nx[sc.id] = !prev[sc.id]; return nx; }); }}>${sc.label}<//>`;
              })}
            </div>
            <details className="fs-chaves">
              <summary className="link-m">Chaves opcionais (Pexels, Pixabay)</summary>
              <p className="texto-s">As duas oferecem chave gratuita. Ela fica salva só no seu navegador e é enviada apenas para o próprio serviço.</p>
              ${FS.SOURCES.filter(function (sc) { return sc.needsKey; }).map(function (sc) {
                return html`<label key=${sc.id} className="fs-chaves__linha">
                  <span className="label-s">${sc.label} <a href=${sc.keyUrl} target="_blank" rel="noopener">pegar chave ↗</a></span>
                  <input className="fs-input fs-input--pequeno" type="password" autoComplete="off" spellCheck="false" value=${keys[sc.id] || ''}
                    onChange=${function (ev) { var v = ev.target.value.trim(); setKeys(function (prev) { var nx = Object.assign({}, prev); nx[sc.id] = v; return nx; }); if (v) setSrcOn(function (prev) { var nx2 = Object.assign({}, prev); nx2[sc.id] = true; return nx2; }); }} />
                </label>`;
              })}
            </details>
          </div>
        </div>

        <div className="fs-acoes">
          <${P.BotaoPill} variante="solido" onClick=${function () { search(false); }}>Buscar<//>
          <${P.BotaoPill} variante="contorno-escuro" onClick=${function () { generateAi(Object.assign(currentQuery(), {})); setView('busca'); }}>${aiWait > 0 ? 'Gerar com IA em ' + aiWait + ' s' : 'Gerar uma imagem com IA'}<//>
          ${(activeCount > 0 || text) ? html`<button type="button" className="fs-link link-m" onClick=${clearAll}>Limpar filtros</button>` : null}
          <input type="submit" hidden />
        </div>
      </form>

      <section className="fs-resultados" aria-live="polite">
        <div className="fs-resultados__topo">
          <h2 className="display-s fs-resultados__titulo">${view === 'pins' ? 'Fixados' : 'Resultados'}<span className="fs-resultados__n label-m"> ✦ ${shown.length}</span></h2>
          ${view === 'pins' && pins.length ? html`<div className="fs-resultados__acoes">
            <button type="button" className="fs-link link-m" onClick=${exportPins}>Exportar lista (JSON) ↓</button>
            <button type="button" className="fs-link link-m" onClick=${clearPins}>${confirmClear ? 'Clique de novo para confirmar' : 'Limpar fixados'}</button>
          </div>` : null}
        </div>

        ${view === 'busca' && (busy || searched) ? html`<ul className="fs-status label-s">
          ${busy ? html`<li>${busy}</li>` : null}
          ${FS.SOURCES.filter(function (sc) { return sc.id !== 'ia' && srcOn[sc.id] && status[sc.id]; }).map(function (sc) {
            var s2 = status[sc.id];
            return html`<li key=${sc.id} className=${s2.state === 'error' ? 'fs-status--erro' : ''}>${sc.label}: ${s2.state === 'loading' ? 'buscando…' : s2.state === 'error' ? 'erro — ' + s2.msg : s2.n + (s2.n === 1 ? ' imagem' : ' imagens') + (s2.used ? ' (“' + s2.used + '”)' : '')}</li>`;
          })}
          ${srcOn.ia && searched ? html`<li>IA: ${aiWait > 0 ? 'próxima imagem em ' + aiWait + ' s' : 'pronta para gerar outra'}</li>` : null}
        </ul>` : null}

        ${view === 'busca' && searched && ext.length ? html`<p className="fs-ext label-s">Procurar GIFs e loops em: ${ext.map(function (x) { return html`<a key=${x.label} className="link-m" href=${x.url} target="_blank" rel="noopener">${x.label} ↗</a>`; })}</p>` : null}

        ${shown.length ? html`<div className="fs-grid">
          ${shown.map(function (it) {
            return html`<${Card} key=${it.uid} item=${it} ratio=${crop.ratio} pinned=${!!pinned[it.uid]} onPin=${togglePin} onOpen=${setLightbox} onDownload=${download} />`;
          })}
        </div>` : html`<p className="fs-vazio texto-l">${view === 'pins' ? 'Nada fixado ainda. Use “✦ Fixar” nas imagens para montar o seu quadro de referências.' : searched && !loading && !busy ? 'Nenhuma imagem encontrada. Tente menos filtros ou termos em inglês.' : 'Escolha filtros ou escreva um pedido e clique em Buscar.'}</p>`}

        ${view === 'busca' && searched && stockOn.length && !loading ? html`<div className="fs-mais">
          <${P.BotaoPill} variante="contorno-escuro" onClick=${function () { search(true); }}>Carregar mais<//>
          ${srcOn.ia ? html`<${P.BotaoPill} variante="contorno-escuro" onClick=${function () { generateAi(lastRef.current || currentQuery()); }}>${aiWait > 0 ? 'Outra com IA em ' + aiWait + ' s' : '＋ Outra com IA'}<//>` : null}
        </div>` : null}
      </section>

      <footer className="fs-rodape">
        <${P.Titulo} tamanho="s" as="p" antes="Referências, não " acento="decalques" />
        <p className="texto-m">As imagens vêm de serviços abertos e cada cartão mostra autor e licença. Confira a licença antes de usar em trabalho comercial e dê o crédito quando for exigido. Imagens geradas por IA não têm autor humano.</p>
        <p className="label-s">
          <a href="https://pollinations.ai" target="_blank" rel="noopener">Pollinations ↗</a> ✦
          <a href="https://openverse.org" target="_blank" rel="noopener"> Openverse ↗</a> ✦
          <a href="https://commons.wikimedia.org" target="_blank" rel="noopener"> Wikimedia Commons ↗</a> ✦
          <a href="https://www.pexels.com" target="_blank" rel="noopener"> Pexels ↗</a> ✦
          <a href="https://pixabay.com" target="_blank" rel="noopener"> Pixabay ↗</a>
        </p>
      </footer>

      ${lightbox ? html`<${Lightbox} item=${lightbox} pinned=${!!pinned[lightbox.uid]} onClose=${function () { setLightbox(null); }} onStep=${step} onPin=${togglePin} onDownload=${download} />` : null}
      ${toast ? html`<div className="fs-toast label-m" role="status">${toast.msg}${toast.href ? html` <a href=${toast.href} target="_blank" rel="noopener">Abrir imagem ↗</a>` : null}</div>` : null}
    </div>`;
  }

  ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`);
})();
