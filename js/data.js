/* Find-Scene — taxonomia de planos, ângulos, movimentos, cortes, tons, pessoas e ações.
 *  label : texto em português (os outros idiomas ficam em js/i18n.js)
 *  en    : termo usado nas buscas dos bancos de imagens (inglês rende mais resultados)
 *  mo    : termo para buscar GIFs e vídeos curtos da técnica (opcional; senão usa en)
 *  kw    : palavras que o usuário pode digitar (PT) para preencher o filtro sozinho
 */
(function () {
  var FS = (window.FindScene = window.FindScene || {});

  FS.GROUPS = [
    { id: 'shot', label: 'Plano', hint: 'Tamanho do enquadramento', items: [
      { id: 'xws', label: 'Grande plano geral', en: 'extreme wide shot', kw: ['grande plano geral', 'extreme wide', 'establishing shot', 'plano de estabelecimento'] },
      { id: 'ws', label: 'Plano geral', en: 'wide shot', kw: ['plano geral', 'wide shot', 'plano aberto'] },
      { id: 'fs', label: 'Plano inteiro', en: 'full body shot', kw: ['plano inteiro', 'corpo inteiro', 'full shot', 'full body'] },
      { id: 'cs', label: 'Plano americano', en: 'cowboy shot', kw: ['plano americano', 'cowboy shot'] },
      { id: 'ms', label: 'Plano médio', en: 'medium shot', kw: ['plano medio', 'medium shot'] },
      { id: 'cu', label: 'Primeiro plano', en: 'close-up', kw: ['primeiro plano', 'close up', 'closeup', 'close-up', 'close'] },
      { id: 'ecu', label: 'Plano detalhe', en: 'extreme close-up', kw: ['plano detalhe', 'detalhe', 'extreme close', 'macro'] },
      { id: 'ots', label: 'Sobre o ombro', en: 'over the shoulder', kw: ['sobre o ombro', 'over the shoulder', 'ots'] },
      { id: 'pov', label: 'Câmera subjetiva (POV)', en: 'point of view first person', kw: ['camera subjetiva', 'subjetiva', 'pov', 'ponto de vista'] }
    ] },
    { id: 'angle', label: 'Ângulo', hint: 'Posição da câmera', items: [
      { id: 'eye', label: 'Nível dos olhos', en: 'eye level', kw: ['nivel dos olhos', 'eye level'] },
      { id: 'low', label: 'Contra-plongée (de baixo)', en: 'low angle', kw: ['contra plongee', 'contraplongee', 'de baixo', 'low angle', 'angulo baixo'] },
      { id: 'high', label: 'Plongée (de cima)', en: 'high angle', kw: ['plongee', 'de cima', 'high angle', 'angulo alto'] },
      { id: 'bird', label: 'Aéreo / zenital', en: 'aerial overhead view', kw: ['zenital', 'aereo', 'bird eye', 'birds eye', 'top down', 'overhead', 'drone'] },
      { id: 'worm', label: 'Rente ao chão', en: 'ground level view', kw: ['rente ao chao', 'worm', 'ao nivel do chao'] },
      { id: 'dutch', label: 'Ângulo holandês', en: 'dutch angle tilted', kw: ['holandes', 'dutch', 'inclinado', 'torto'] }
    ] },
    { id: 'move', label: 'Movimento / efeito de câmera', hint: 'Como a câmera se move ou o que ela faz com a imagem', items: [
      { id: 'whip', label: 'Whip pan', en: 'motion blur panning', mo: 'whip pan', kw: ['whip pan', 'whip', 'panoramica rapida', 'swish pan'] },
      { id: 'dzoom', label: 'Dolly zoom', en: 'vertigo effect corridor', mo: 'dolly zoom', kw: ['dolly zoom', 'vertigo', 'zolly'] },
      { id: 'rack', label: 'Rack focus', en: 'shallow depth of field foreground blur', mo: 'rack focus', kw: ['rack focus', 'troca de foco', 'foco seletivo'] },
      { id: 'dolly', label: 'Dolly in / out', en: 'dolly shot', mo: 'dolly shot', kw: ['dolly in', 'dolly out', 'dolly', 'travelling', 'travelling in'] },
      { id: 'track', label: 'Tracking (seguindo)', en: 'tracking shot following', mo: 'tracking shot', kw: ['tracking', 'seguindo', 'travelling lateral'] },
      { id: 'crane', label: 'Grua / crane', en: 'crane shot', mo: 'crane shot', kw: ['grua', 'crane', 'jib'] },
      { id: 'orbit', label: 'Órbita 360°', en: 'orbit around subject', mo: 'orbit camera 360', kw: ['orbita', 'orbit', '360', 'circular'] },
      { id: 'hand', label: 'Câmera na mão', en: 'handheld camera', mo: 'handheld camera', kw: ['camera na mao', 'handheld', 'na mao'] },
      { id: 'blur', label: 'Motion blur', en: 'motion blur', mo: 'motion blur', kw: ['motion blur', 'borrado', 'longa exposicao'] },
      { id: 'flare', label: 'Lens flare / light leak', en: 'lens flare light leak', mo: 'lens flare', kw: ['lens flare', 'flare', 'light leak', 'vazamento de luz'] },
      { id: 'bokeh', label: 'Bokeh', en: 'bokeh', mo: 'bokeh', kw: ['bokeh', 'desfoque'] }
    ] },
    { id: 'cut', label: 'Corte / transição', hint: 'Como um plano passa para o outro', items: [
      { id: 'match', label: 'Match cut', en: 'match cut', mo: 'match cut', kw: ['match cut', 'corte por semelhanca', 'graphic match'] },
      { id: 'jump', label: 'Jump cut', en: 'jump cut', mo: 'jump cut', kw: ['jump cut', 'corte seco rapido'] },
      { id: 'smash', label: 'Smash cut', en: 'smash cut contrast', mo: 'smash cut', kw: ['smash cut', 'corte abrupto'] },
      { id: 'cross', label: 'Cross-cut (paralela)', en: 'parallel scenes split screen', mo: 'cross cutting', kw: ['cross cut', 'cross-cut', 'montagem paralela', 'split screen', 'tela dividida'] },
      { id: 'dissolve', label: 'Fusão / dissolve', en: 'double exposure', mo: 'dissolve transition', kw: ['fusao', 'dissolve', 'dupla exposicao', 'double exposure', 'crossfade'] },
      { id: 'fade', label: 'Fade to black', en: 'fade to black dark silhouette', mo: 'fade to black', kw: ['fade', 'fade to black', 'escurecer'] },
      { id: 'wipe', label: 'Wipe', en: 'wipe transition', mo: 'wipe transition', kw: ['wipe', 'cortina'] }
    ] },
    { id: 'tone', label: 'Tonalidade', hint: 'Cor e atmosfera', items: [
      { id: 'warm', label: 'Quente / dourada', en: 'warm golden hour', kw: ['quente', 'dourada', 'dourado', 'golden hour', 'warm'] },
      { id: 'cool', label: 'Fria / azulada', en: 'cool blue', kw: ['fria', 'azulada', 'azul', 'cool', 'cold'] },
      { id: 'teal', label: 'Teal & orange', en: 'teal and orange', kw: ['teal and orange', 'teal orange', 'teal & orange', 'teal e laranja'] },
      { id: 'bw', label: 'Preto e branco', en: 'black and white', kw: ['preto e branco', 'p&b', 'black and white', 'monocromatico'] },
      { id: 'noir', label: 'Noir / alto contraste', en: 'film noir', kw: ['noir', 'alto contraste', 'low key'] },
      { id: 'neon', label: 'Neon', en: 'neon night', kw: ['neon', 'cyberpunk'] },
      { id: 'pastel', label: 'Pastel', en: 'pastel colors', kw: ['pastel'] },
      { id: 'vivid', label: 'Vibrante', en: 'vibrant colorful', kw: ['vibrante', 'colorido', 'saturado', 'vivid'] },
      { id: 'desat', label: 'Dessaturado', en: 'muted desaturated', kw: ['dessaturado', 'desbotado', 'muted', 'desaturated'] },
      { id: 'vintage', label: 'Vintage / sépia', en: 'vintage sepia', kw: ['vintage', 'sepia', 'antigo', 'retro'] }
    ] },
    { id: 'people', label: 'Número de pessoas', hint: 'Quantas pessoas aparecem', items: [
      { id: 'p0', label: 'Ninguém', en: 'empty scene', kw: ['ninguem', 'sem pessoas', 'vazio', 'vazia', 'no people'] },
      { id: 'p1', label: 'Uma pessoa', en: 'single person', kw: ['uma pessoa', 'sozinho', 'sozinha', 'solo', 'one person'] },
      { id: 'p2', label: 'Duas pessoas', en: 'two people', kw: ['duas pessoas', 'casal', 'dupla', 'two people', 'couple'] },
      { id: 'p3', label: 'Grupo (3–5)', en: 'group of people', kw: ['grupo', 'tres pessoas', 'quatro pessoas', 'group'] },
      { id: 'crowd', label: 'Multidão', en: 'crowd', kw: ['multidao', 'crowd', 'muita gente'] }
    ] },
    { id: 'action', label: 'Tipo de ação', hint: 'O que está acontecendo', items: [
      { id: 'walk', label: 'Andando', en: 'walking', kw: ['andando', 'caminhando', 'walking'] },
      { id: 'run', label: 'Correndo', en: 'running', kw: ['correndo', 'running'] },
      { id: 'chase', label: 'Perseguição', en: 'chase', kw: ['perseguicao', 'fugindo', 'chase'] },
      { id: 'fight', label: 'Luta', en: 'fighting martial arts', kw: ['luta', 'briga', 'lutando', 'fight', 'fighting'] },
      { id: 'talk', label: 'Conversando', en: 'talking conversation', kw: ['conversando', 'conversa', 'dialogo', 'talking'] },
      { id: 'drive', label: 'Dirigindo', en: 'driving car', kw: ['dirigindo', 'carro', 'driving'] },
      { id: 'dance', label: 'Dançando', en: 'dancing', kw: ['dancando', 'danca', 'dancing'] },
      { id: 'look', label: 'Contemplando', en: 'looking into the distance', kw: ['contemplando', 'olhando', 'pensativo', 'pensativa', 'contemplative'] },
      { id: 'sit', label: 'Sentado / esperando', en: 'sitting waiting', kw: ['sentado', 'sentada', 'esperando', 'sitting', 'waiting'] },
      { id: 'hug', label: 'Abraço / beijo', en: 'embrace hug kiss', kw: ['abraco', 'beijo', 'abracando', 'hug', 'kiss'] },
      { id: 'jump', label: 'Pulando / salto', en: 'jumping', kw: ['pulando', 'salto', 'jumping'] },
      { id: 'work', label: 'Trabalhando', en: 'working', kw: ['trabalhando', 'working'] }
    ] }
  ];

  /* Corte = recorte/proporção da imagem (horizontais). ratio null = proporção original. */
  FS.CROPS = [
    { id: 'orig', label: 'Original', ratio: null },
    { id: '16-9', label: '16:9', ratio: 16 / 9 },
    { id: '185', label: '1.85:1', ratio: 1.85 },
    { id: '239', label: '2.39:1 scope', ratio: 2.39 },
    { id: '4-3', label: '4:3', ratio: 4 / 3 }
  ];

  FS.SOURCES = [
    { id: 'openverse', kind: 'image', label: 'Openverse', sub: 'fotos com licença aberta' },
    { id: 'commons', kind: 'image', label: 'Wikimedia Commons', sub: 'domínio público e CC' },
    { id: 'archive', kind: 'image', label: 'Internet Archive', sub: 'quadros de filmes de domínio público' },
    { id: 'pexels', kind: 'image', label: 'Pexels', sub: 'chave grátis', needsKey: true, keyUrl: 'https://www.pexels.com/api/' },
    { id: 'pixabay', kind: 'image', label: 'Pixabay', sub: 'chave grátis', needsKey: true, keyUrl: 'https://pixabay.com/api/docs/' },
    { id: 'openversegif', kind: 'motion', label: 'Openverse GIFs', sub: 'GIFs com licença aberta' },
    { id: 'commonsvideo', kind: 'motion', label: 'Commons vídeos', sub: 'vídeos e loops abertos' },
    { id: 'pexelsvideo', kind: 'motion', label: 'Pexels vídeos', sub: 'usa a chave do Pexels', needsKey: 'pexels' },
    { id: 'pixabayvideo', kind: 'motion', label: 'Pixabay vídeos', sub: 'usa a chave do Pixabay', needsKey: 'pixabay' },
    { id: 'giphy', kind: 'motion', label: 'Giphy', sub: 'chave grátis', needsKey: true, keyUrl: 'https://developers.giphy.com/' },
    { id: 'tenor', kind: 'motion', label: 'Tenor', sub: 'chave grátis', needsKey: true, keyUrl: 'https://developers.google.com/tenor/guides/quickstart' }
  ];

  /* IAs públicas de texto. Elas NÃO geram imagem: só leem o pedido e escrevem os termos de busca. */
  FS.AIS = [
    { id: 'claude', label: 'Claude', sub: 'IA paga · chave da API da Anthropic', needsKey: true, paid: true, keyUrl: 'https://console.anthropic.com/settings/keys', model: 'claude-haiku-5-5' },
    { id: 'pollinations', label: 'Pollinations', sub: 'sem chave · 1 consulta a cada 30 s', defaultOn: true },
    { id: 'llm7', label: 'LLM7', sub: 'sem chave', defaultOn: true },
    { id: 'puter', label: 'Puter', sub: 'GPT, Claude, Gemini · pede login grátis no Puter', defaultOn: false },
    { id: 'gemini', label: 'Google Gemini', sub: 'chave grátis do AI Studio', needsKey: true, keyUrl: 'https://aistudio.google.com/apikey', model: 'gemini-2.5-flash' },
    { id: 'groq', label: 'Groq', sub: 'chave grátis', needsKey: true, keyUrl: 'https://console.groq.com/keys', model: 'llama-3.3-70b-versatile' },
    { id: 'openrouter', label: 'OpenRouter', sub: 'chave grátis, modelos :free', needsKey: true, keyUrl: 'https://openrouter.ai/keys', model: 'openrouter/free' }
  ];

  FS.sourceDef = function (id) {
    for (var i = 0; i < FS.SOURCES.length; i++) if (FS.SOURCES[i].id === id) return FS.SOURCES[i];
    return null;
  };
  /* nome da chave usada por uma fonte (Pexels vídeos usa a chave do Pexels) */
  FS.keyOf = function (def) { return typeof def.needsKey === 'string' ? def.needsKey : def.id; };

  FS.item = function (groupId, itemId) {
    if (!itemId) return null;
    for (var i = 0; i < FS.GROUPS.length; i++) {
      if (FS.GROUPS[i].id !== groupId) continue;
      for (var j = 0; j < FS.GROUPS[i].items.length; j++) {
        if (FS.GROUPS[i].items[j].id === itemId) return FS.GROUPS[i].items[j];
      }
    }
    return null;
  };

  FS.crop = function (id) {
    for (var i = 0; i < FS.CROPS.length; i++) if (FS.CROPS[i].id === id) return FS.CROPS[i];
    return FS.CROPS[1];
  };
})();
