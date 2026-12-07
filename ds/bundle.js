/* @ds-bundle: {"format":4,"namespace":"Portfolio","components":[{"name":"Titulo"},{"name":"BotaoPill"},{"name":"ClienteLogo"},{"name":"Selo"},{"name":"Faixa"},{"name":"ProjetoItem"}]} */
(function () {
  var React = window.React;
  var h = React.createElement;
  function cx() { return Array.prototype.filter.call(arguments, Boolean).join(' '); }

  /* Título Display com palavra de destaque em serif itálico. */
  function Titulo(p) {
    var tamanho = p.tamanho || 'l';
    var tag = p.as || (tamanho === 'xl' ? 'h1' : 'h2');
    return h(tag, { className: cx('pf-titulo', 'display-' + tamanho, p.className), style: p.style },
      p.antes || null, p.acento ? h('em', null, p.acento) : null, p.depois || null, p.children);
  }

  /* Botão/Pill: ação principal em lima ou contorno sobre fundos escuros/claros. */
  function BotaoPill(p) {
    var variante = p.variante || 'solido';
    var cls = cx('pf-pill', 'label-m', variante === 'contorno' && 'pf-pill--contorno', variante === 'contorno-escuro' && 'pf-pill--contorno-escuro', p.className);
    var kids = [p.rotulo || p.children];
    if (p.href) return h('a', { className: cls, href: p.href, target: p.externo ? '_blank' : undefined, rel: p.externo ? 'noopener' : undefined }, kids);
    return h('button', { type: 'button', className: cls, onClick: p.onClick }, kids);
  }

  /* Cliente/Logo: célula 2 colunas × módulo com contorno wire-linha. */
  function ClienteLogo(p) {
    return h('div', { className: cx('pf-logo', p.fluido && 'pf-logo--fluido', p.className), title: p.nome },
      p.src ? h('img', { src: p.src, alt: p.nome || '' }) : h('span', { className: 'label-s' }, p.nome || 'Logo cliente'));
  }

  /* Selo: disco lima girado 12°, com Label M. */
  function Selo(p) {
    var t = p.tamanho || 190;
    return h('div', { className: cx('pf-selo', 'label-m', p.className), style: Object.assign({ width: t + 'px', height: t + 'px' }, p.style), role: 'note' }, p.texto || p.children);
  }

  /* Faixa: tira lima de 80px com itens separados por ✦, em marquee. */
  function Faixa(p) {
    var itens = p.itens || ['Projetos selecionados', 'Motion', 'Branding', 'Campanhas', 'Direção de arte'];
    var seq = [];
    for (var r = 0; r < 4; r++) itens.forEach(function (it, i) { seq.push(h('span', { key: r + '-' + i, 'aria-hidden': r > 0 ? 'true' : undefined }, it + ' ✦')); });
    return h('div', { className: cx('pf-faixa', 'label-m', p.parada && 'pf-faixa--parada', p.className), 'aria-label': itens.join(', ') },
      h('div', { className: 'pf-faixa__trilho' }, seq));
  }

  var QTD = { padrao: 1, full: 1, grid34: 4, grid43: 3, mosaico: 3, social: 2, invertido: 1 };

  function Midia(p) {
    return h('div', { className: 'pf-midia' },
      p.src ? h('img', { src: p.src, alt: p.alt || '' }) : h('span', { className: 'label-m' }, p.legenda || ''));
  }

  /* Projeto/Item: bloco de projeto do site, 7 layouts no grid de 12 colunas. */
  function ProjetoItem(p) {
    var layout = p.layout || 'padrao';
    var n = QTD[layout] || 1;
    var midias = (p.midias || []).slice(0, n);
    while (midias.length < n) midias.push({});
    var legendaPadrao = layout === 'social' ? '▶ Vídeo 9:16' : '▶ Vídeo 16:9 · loop';
    var mids = h('div', { className: 'pf-midias' }, midias.map(function (m, i) {
      return h(Midia, { key: i, src: m.src, alt: m.alt, legenda: m.legenda || (i === 0 ? legendaPadrao : '') });
    }));
    var num = h('span', { className: 'pf-projeto__num label-m' }, p.numero || '01');
    var titulo = h('h3', { className: 'pf-projeto__titulo display-m' }, p.titulo || 'Filme de marca para Nome do Cliente');
    function meta(rot, val) { return h('p', { className: 'pf-meta label-s' }, h('span', null, rot), h('span', null, val)); }
    var metas = h('div', { className: 'pf-projeto__metas' },
      meta('Ano', p.ano || '2026'), meta('Disciplina', p.disciplina || 'Motion & sound design'), meta('Cliente', p.cliente || 'Nome do cliente'));
    var desc = h('p', { className: 'texto-m' }, p.descricao || 'Breve descrição do projeto: desafio, ideia e resultado em duas ou três linhas.');
    var mais = h('a', { className: 'pf-mais link-m', href: p.maisHref || '#', onClick: p.onMaisInfo }, '+ Mais info');
    var acao = p.acao || (n > 1 && layout !== 'social' ? 'Ver galeria ↗' : 'Clique para som ↗');
    var som = h('p', { className: 'pf-projeto__som label-s' }, acao);
    var cls = cx('pf-projeto', 'pf-projeto--' + layout, p.className);

    if (layout === 'padrao' || layout === 'invertido') {
      return h('article', { className: cls }, num, titulo, metas,
        h('div', { className: 'pf-projeto__texto' }, desc, mais),
        h('div', { className: 'pf-projeto__corpo' }, mids, som));
    }
    if (layout === 'social') {
      return h('article', { className: cls }, num,
        h('div', { className: 'pf-projeto__esq' }, titulo, metas, desc, mais),
        h('div', { className: 'pf-projeto__corpo' }, mids, som));
    }
    return h('article', { className: cls }, num, titulo, metas, mids,
      h('div', { className: 'pf-projeto__rodape' }, desc, mais, som));
  }

  window.Portfolio = { Titulo: Titulo, BotaoPill: BotaoPill, ClienteLogo: ClienteLogo, Selo: Selo, Faixa: Faixa, ProjetoItem: ProjetoItem };
})();
