/* Find-Scene — taxonomia: abas, filtros (plano, ângulo, lente, movimento, transição, tom, pessoas, ação), fontes e IAs.
 *  label : texto em português (os outros idiomas ficam em js/i18n.js)
 *  en    : termo em inglês usado pelas IAs e nas buscas
 *  mo    : termo para buscar GIFs e vídeos (opcional; senão usa en)
 *  kw    : palavras que o usuário pode digitar (PT) para preencher o filtro sozinho
 *  fg    : etiquetas (tags) do Film-Grab que combinam com o filtro (opcional)
 *  ey    : página da técnica no Eyecandy (eyecannndy.com/technique/<ey>), usada só como link (opcional)
 */
(function () {
  var FS = (window.FindScene = window.FindScene || {});

  FS.GROUPS = [
    { id: 'shot', label: 'Plano', hint: 'Tamanho do enquadramento', items: [
      { id: 'xws', label: 'Grande plano geral', en: 'extreme wide shot', kw: ['grande plano geral', 'extreme wide', 'establishing shot', 'plano de estabelecimento'] },
      { id: 'ws', label: 'Plano geral', en: 'wide shot', ey: 'wide-shot', kw: ['plano geral', 'wide shot', 'plano aberto'] },
      { id: 'fs', label: 'Plano inteiro', en: 'full body shot', kw: ['plano inteiro', 'corpo inteiro', 'full shot', 'full body'] },
      { id: 'cs', label: 'Plano americano', en: 'cowboy shot', kw: ['plano americano', 'cowboy shot'] },
      { id: 'ms', label: 'Plano médio', en: 'medium shot', kw: ['plano medio', 'medium shot'] },
      { id: 'cu', label: 'Primeiro plano', en: 'close-up', ey: 'close-up', kw: ['primeiro plano', 'close up', 'closeup', 'close-up', 'close'] },
      { id: 'ecu', label: 'Plano detalhe', en: 'extreme close-up', kw: ['plano detalhe', 'detalhe', 'extreme close', 'macro'] },
      { id: 'ots', label: 'Sobre o ombro', en: 'over the shoulder', ey: 'over-the-shoulder', kw: ['sobre o ombro', 'over the shoulder', 'ots'] },
      { id: 'pov', label: 'Câmera subjetiva (POV)', en: 'point of view shot', ey: 'first-person-pov', kw: ['camera subjetiva', 'subjetiva', 'pov', 'ponto de vista'] }
    ] },
    { id: 'angle', label: 'Ângulo', hint: 'Posição da câmera', items: [
      { id: 'eye', label: 'Nível dos olhos', en: 'eye level', kw: ['nivel dos olhos', 'eye level'] },
      { id: 'low', label: 'Contra-plongée (de baixo)', en: 'low angle', ey: 'low-angle', kw: ['contra plongee', 'contraplongee', 'de baixo', 'low angle', 'angulo baixo'] },
      { id: 'high', label: 'Plongée (de cima)', en: 'high angle', ey: 'high-angle', kw: ['plongee', 'de cima', 'high angle', 'angulo alto'] },
      { id: 'bird', label: 'Aéreo / zenital', en: 'aerial overhead view', ey: 'overhead', kw: ['zenital', 'aereo', 'bird eye', 'birds eye', 'top down', 'overhead', 'drone'] },
      { id: 'worm', label: 'Rente ao chão', en: 'ground level view', ey: 'worms-eye', kw: ['rente ao chao', 'worm', 'ao nivel do chao'] },
      { id: 'dutch', label: 'Ângulo holandês', en: 'dutch angle', ey: 'dutch-angle', kw: ['holandes', 'dutch', 'inclinado', 'torto'] }
    ] },
    { id: 'lens', label: 'Lente e foco', hint: 'Efeitos de lente que ficam na imagem parada', items: [
      { id: 'bokeh', label: 'Bokeh / foco raso', en: 'shallow focus bokeh', kw: ['bokeh', 'foco raso', 'desfoque', 'shallow focus'] },
      { id: 'deep', label: 'Foco profundo', en: 'deep focus', kw: ['foco profundo', 'deep focus'] },
      { id: 'flare', label: 'Lens flare', en: 'lens flare', kw: ['lens flare', 'flare', 'vazamento de luz', 'light leak'] },
      { id: 'silh', label: 'Silhueta / contraluz', en: 'silhouette backlight', kw: ['silhueta', 'contraluz', 'silhouette', 'backlit'], fg: ['silhouette'] },
      { id: 'soft', label: 'Foco suave / névoa', en: 'soft focus haze fog', kw: ['foco suave', 'nevoa', 'neblina', 'fog', 'haze', 'fumaca', 'smoke'], fg: ['fog'] }
    ] },
    { id: 'move', label: 'Movimento de câmera', hint: 'Como a câmera se move', items: [
      { id: 'dolly', label: 'Dolly in / out', en: 'dolly shot', mo: 'dolly shot', ey: 'dolly-shot', kw: ['dolly in', 'dolly out', 'dolly', 'travelling', 'travelling in'] },
      { id: 'push', label: 'Push-in (aproximação)', en: 'push in', mo: 'push in shot', ey: 'dolly-shot', kw: ['push in', 'push-in', 'aproximacao', 'aproximando'] },
      { id: 'dzoom', label: 'Dolly zoom', en: 'dolly zoom', mo: 'dolly zoom', ey: 'dolly-zoom', kw: ['dolly zoom', 'vertigo', 'zolly', 'efeito vertigo'] },
      { id: 'track', label: 'Tracking (seguindo)', en: 'tracking shot', mo: 'tracking shot', ey: 'tracking', kw: ['tracking', 'seguindo', 'travelling lateral'] },
      { id: 'steadi', label: 'Steadicam', en: 'steadicam shot', mo: 'steadicam shot', kw: ['steadicam', 'estabilizador'] },
      { id: 'long', label: 'Plano-sequência', en: 'long take one shot', mo: 'long take one shot', kw: ['plano sequencia', 'plano-sequencia', 'long take', 'one shot', 'oner', 'sem cortes'] },
      { id: 'crane', label: 'Grua / crane', en: 'crane shot', mo: 'crane shot', kw: ['grua', 'crane', 'jib'] },
      { id: 'orbit', label: 'Órbita 360°', en: 'orbit around subject', mo: 'orbit camera 360', ey: 'arc-movement', kw: ['orbita', 'orbit', '360', 'circular'] },
      { id: 'pan', label: 'Pan (panorâmica)', en: 'pan shot', mo: 'pan shot', ey: 'pan', kw: ['pan', 'panoramica', 'panoramica horizontal'] },
      { id: 'tilt', label: 'Tilt (vertical)', en: 'tilt shot', mo: 'tilt shot', ey: 'tilt', kw: ['tilt', 'panoramica vertical'] },
      { id: 'whip', label: 'Whip pan', en: 'whip pan', mo: 'whip pan', ey: 'whip-pan', kw: ['whip pan', 'whip', 'panoramica rapida', 'swish pan'] },
      { id: 'zoom', label: 'Zoom / crash zoom', en: 'crash zoom', mo: 'crash zoom', ey: 'zoom-in', kw: ['zoom', 'crash zoom', 'zoom rapido'] },
      { id: 'rack', label: 'Rack focus', en: 'rack focus', mo: 'rack focus', ey: 'focal-shift', kw: ['rack focus', 'troca de foco', 'foco seletivo'] },
      { id: 'hand', label: 'Câmera na mão', en: 'handheld camera', mo: 'handheld camera', ey: 'shaky-cam', kw: ['camera na mao', 'handheld', 'na mao'] },
      { id: 'aerial', label: 'Aéreo / drone', en: 'aerial drone shot', mo: 'aerial drone shot', ey: 'aerial', kw: ['drone', 'aereo em movimento', 'helicoptero'] }
    ] },
    { id: 'cut', label: 'Efeito de transição', hint: 'Como um plano passa para o outro', items: [
      { id: 'match', label: 'Match cut', en: 'match cut', mo: 'match cut', ey: 'match-cut', kw: ['match cut', 'corte por semelhanca', 'graphic match'] },
      { id: 'jump', label: 'Jump cut', en: 'jump cut', mo: 'jump cut', ey: 'jump-cut', kw: ['jump cut', 'corte seco rapido'] },
      { id: 'smash', label: 'Smash cut', en: 'smash cut', mo: 'smash cut', ey: 'crash-transition', kw: ['smash cut', 'corte abrupto'] },
      { id: 'whipt', label: 'Whip pan transition', en: 'whip pan transition', mo: 'whip pan transition', ey: 'whip-pan', kw: ['whip pan transition', 'whip pan', 'whip transition', 'transicao whip', 'whip pan transicao', 'whip pan transicion', 'swish transition'] },
      { id: 'zoomt', label: 'Zoom transition', en: 'zoom transition', mo: 'zoom transition', ey: 'zoom-in', kw: ['zoom transition', 'transicao de zoom'] },
      { id: 'dissolve', label: 'Fusão / dissolve', en: 'cross dissolve', mo: 'cross dissolve', ey: 'double-exposure', kw: ['fusao', 'dissolve', 'dupla exposicao', 'double exposure', 'crossfade'] },
      { id: 'fade', label: 'Fade to black', en: 'fade to black', mo: 'fade to black', kw: ['fade', 'fade to black', 'escurecer', 'fade out'] },
      { id: 'iris', label: 'Iris (abre e fecha)', en: 'iris out', mo: 'iris out', kw: ['iris', 'iris out', 'iris in'] },
      { id: 'wipe', label: 'Wipe (cortina)', en: 'wipe transition', mo: 'wipe transition', ey: 'masking', kw: ['wipe', 'cortina'] },
      { id: 'split', label: 'Tela dividida', en: 'split screen', mo: 'split screen', ey: 'split-screen', kw: ['split screen', 'tela dividida'] },
      { id: 'cross', label: 'Montagem paralela', en: 'parallel editing', mo: 'parallel editing', kw: ['cross cut', 'cross-cut', 'montagem paralela'] },
      { id: 'flash', label: 'Flash / flash frame', en: 'flash transition', mo: 'flash transition', ey: 'flash-cut', kw: ['flash', 'flash frame', 'quadro branco'] },
      { id: 'glitch', label: 'Glitch', en: 'glitch transition', mo: 'glitch transition', ey: 'datamosh', kw: ['glitch', 'falha digital'] },
      { id: 'leak', label: 'Light leak', en: 'light leak transition', mo: 'light leak transition', kw: ['light leak', 'vazamento de luz'] },
      { id: 'spin', label: 'Giro / spin', en: 'spin transition', mo: 'spin transition', ey: 'camera-roll', kw: ['giro', 'spin', 'rotacao'] },
      { id: 'hidden', label: 'Corte escondido', en: 'invisible cut', mo: 'invisible cut', ey: 'pass-through', kw: ['corte escondido', 'corte invisivel', 'hidden cut', 'invisible cut'] }
    ] },
    { id: 'tone', label: 'Tonalidade', hint: 'Cor e atmosfera', items: [
      { id: 'warm', label: 'Quente / dourada', en: 'warm golden hour', kw: ['quente', 'dourada', 'dourado', 'golden hour', 'warm'] },
      { id: 'cool', label: 'Fria / azulada', en: 'cool blue', kw: ['fria', 'azulada', 'azul', 'cool', 'cold'] },
      { id: 'teal', label: 'Teal & orange', en: 'teal and orange', kw: ['teal and orange', 'teal orange', 'teal & orange', 'teal e laranja'] },
      { id: 'bw', label: 'Preto e branco', en: 'black and white', kw: ['preto e branco', 'p&b', 'black and white', 'monocromatico'], fg: ['black and white'] },
      { id: 'noir', label: 'Noir / alto contraste', en: 'film noir', kw: ['noir', 'alto contraste', 'low key'], fg: ['noir', 'neo-noir'] },
      { id: 'neon', label: 'Neon', en: 'neon night', kw: ['neon', 'cyberpunk'], fg: ['neon'] },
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
      { id: 'crowd', label: 'Multidão', en: 'crowd', kw: ['multidao', 'crowd', 'muita gente'], fg: ['crowd'] }
    ] },
    { id: 'action', label: 'Situação / ação', hint: 'O que está acontecendo', items: [
      { id: 'walk', label: 'Andando', en: 'walking', kw: ['andando', 'caminhando', 'walking'] },
      { id: 'run', label: 'Correndo', en: 'running', kw: ['correndo', 'running'], fg: ['foot chase'] },
      { id: 'chase', label: 'Perseguição', en: 'chase', kw: ['perseguicao', 'fugindo', 'chase'], fg: ['chase', 'car chase', 'foot chase'] },
      { id: 'fight', label: 'Luta', en: 'fight', kw: ['luta', 'briga', 'lutando', 'fight', 'fighting'], fg: ['fight', 'fistfight', 'gunfight'] },
      { id: 'talk', label: 'Conversando', en: 'talking conversation', kw: ['conversando', 'conversa', 'dialogo', 'talking'] },
      { id: 'drive', label: 'Dirigindo', en: 'driving car', kw: ['dirigindo', 'carro', 'driving'], fg: ['car'] },
      { id: 'dance', label: 'Dançando', en: 'dancing', kw: ['dancando', 'danca', 'dancing'], fg: ['dance', 'dancer'] },
      { id: 'look', label: 'Contemplando', en: 'looking into the distance', kw: ['contemplando', 'olhando', 'pensativo', 'pensativa', 'contemplative'] },
      { id: 'sit', label: 'Sentado / esperando', en: 'sitting waiting', kw: ['sentado', 'sentada', 'esperando', 'sitting', 'waiting'] },
      { id: 'hug', label: 'Abraço / beijo', en: 'embrace hug kiss', kw: ['abraco', 'beijo', 'abracando', 'hug', 'kiss'], fg: ['kiss'] },
      { id: 'jump', label: 'Pulando / salto', en: 'jumping', kw: ['pulando', 'salto', 'jumping'] },
      { id: 'work', label: 'Trabalhando', en: 'working', kw: ['trabalhando', 'working'] }
    ] }
  ];

  /* ---------- abas: cada uma tem os seus filtros e as suas fontes ---------- */
  FS.TABS = [
    { id: 'frames', label: 'Frames', groups: ['shot', 'angle', 'lens', 'tone', 'people', 'action'], sources: ['filmgrab', 'tmdb'] },
    { id: 'gifs', label: 'GIFs de transição', groups: ['cut', 'shot', 'tone', 'people', 'action'], sources: ['giphy', 'tenor', 'dmclips'] },
    { id: 'moves', label: 'Movimentos de câmera', groups: ['move', 'shot', 'angle', 'tone', 'people', 'action'], sources: ['dailymotion', 'youtube'] }
  ];

  FS.tabDef = function (id) {
    for (var i = 0; i < FS.TABS.length; i++) if (FS.TABS[i].id === id) return FS.TABS[i];
    return FS.TABS[0];
  };

  /* grupos da aba, na ordem da aba */
  FS.groupsFor = function (tabId) {
    return FS.tabDef(tabId).groups.map(function (gid) { return FS.group(gid); }).filter(Boolean);
  };

  FS.group = function (gid) {
    for (var i = 0; i < FS.GROUPS.length; i++) if (FS.GROUPS[i].id === gid) return FS.GROUPS[i];
    return null;
  };

  /* Corte = recorte/proporção da imagem (horizontais). ratio null = proporção original. */
  FS.CROPS = [
    { id: 'orig', label: 'Original', ratio: null },
    { id: '16-9', label: '16:9', ratio: 16 / 9 },
    { id: '185', label: '1.85:1', ratio: 1.85 },
    { id: '239', label: '2.39:1 scope', ratio: 2.39 },
    { id: '4-3', label: '4:3', ratio: 4 / 3 }
  ];

  /* Fontes. Só cenas de filmes: frames (Film-Grab, TMDB), GIFs de transição (Giphy, Tenor) e vídeos.
     kind: image | gif | video. needsKey: precisa de chave grátis. */
  FS.SOURCES = [
    { id: 'filmgrab', tab: 'frames', kind: 'image', label: 'Film-Grab', sub: 'frames de mais de 2.000 filmes' },
    { id: 'tmdb', tab: 'frames', kind: 'image', label: 'TMDB', sub: 'chave grátis', needsKey: true, keyUrl: 'https://www.themoviedb.org/settings/api' },
    { id: 'giphy', tab: 'gifs', kind: 'gif', label: 'Giphy', sub: 'chave grátis', needsKey: true, keyUrl: 'https://developers.giphy.com/' },
    { id: 'tenor', tab: 'gifs', kind: 'gif', label: 'Tenor', sub: 'chave grátis', needsKey: true, keyUrl: 'https://developers.google.com/tenor/guides/quickstart' },
    { id: 'dmclips', tab: 'gifs', kind: 'video', label: 'Dailymotion · clipes', sub: 'clipes de até 30 s' },
    { id: 'dailymotion', tab: 'moves', kind: 'video', label: 'Dailymotion', sub: 'sem chave' },
    { id: 'youtube', tab: 'moves', kind: 'video', label: 'YouTube', sub: 'chave grátis', needsKey: true, keyUrl: 'https://console.cloud.google.com/apis/library/youtube.googleapis.com' }
  ];

  /* nomes das chaves guardadas (uma por serviço) */
  FS.KEY_NAMES = ['tmdb', 'giphy', 'tenor', 'youtube'];

  /* IAs públicas de texto. Elas NÃO geram imagem: só leem o pedido e escrevem termos e nomes de filmes. */
  FS.AIS = [
    { id: 'claude', label: 'Claude', sub: 'IA paga · chave da API da Anthropic', needsKey: true, paid: true, keyUrl: 'https://console.anthropic.com/settings/keys', model: 'claude-haiku-5-5' },
    { id: 'deepseek', label: 'DeepSeek', sub: 'IA paga · chave da API do DeepSeek', needsKey: true, paid: true, keyUrl: 'https://platform.deepseek.com/api_keys', model: 'deepseek-flash' },
    { id: 'pollinations', label: 'Pollinations', sub: 'sem chave · 1 consulta a cada 30 s', defaultOn: true },
    { id: 'llm7', label: 'LLM7', sub: 'sem chave', defaultOn: true },
    { id: 'puter', label: 'Puter', sub: 'GPT, Claude, Gemini · pede login grátis no Puter', defaultOn: false },
    { id: 'gemini', label: 'Google Gemini', sub: 'chave grátis do AI Studio', needsKey: true, keyUrl: 'https://aistudio.google.com/apikey', model: 'gemini-2.5-flash' },
    { id: 'groq', label: 'Groq', sub: 'chave grátis', needsKey: true, keyUrl: 'https://console.groq.com/keys', model: 'llama-3.3-70b-versatile' },
    { id: 'openrouter', label: 'OpenRouter', sub: 'chave grátis, modelos :free', needsKey: true, keyUrl: 'https://openrouter.ai/keys', model: 'openrouter/free' },
    { id: 'mistral', label: 'Mistral', sub: 'chave grátis · no modo gratuito os pedidos podem treinar os modelos', needsKey: true, keyUrl: 'https://console.mistral.ai/', model: 'mistral-small-latest' }
  ];

  FS.sourceDef = function (id) {
    for (var i = 0; i < FS.SOURCES.length; i++) if (FS.SOURCES[i].id === id) return FS.SOURCES[i];
    return null;
  };
  /* nome da chave usada por uma fonte */
  FS.keyOf = function (def) { return typeof def.needsKey === 'string' ? def.needsKey : def.id; };

  /* ---------- itens que o usuário adiciona (movimento, situação, plano, tom...) ---------- */
  FS.custom = {};
  FS.setCustom = function (c) { FS.custom = c && typeof c === 'object' ? c : {}; };

  /* todos os itens de um grupo: os da taxonomia e os do usuário */
  FS.itemsOf = function (g) { return g.items.concat((FS.custom && FS.custom[g.id]) || []); };

  FS.item = function (groupId, itemId) {
    if (!itemId) return null;
    var g = FS.group(groupId);
    if (!g) return null;
    var all = FS.itemsOf(g);
    for (var j = 0; j < all.length; j++) if (all[j].id === itemId) return all[j];
    return null;
  };

  FS.crop = function (id) {
    for (var i = 0; i < FS.CROPS.length; i++) if (FS.CROPS[i].id === id) return FS.CROPS[i];
    return FS.CROPS[1];
  };

  /* Exemplos famosos de cada movimento de câmera: viram consultas de vídeo ("Vertigo dolly zoom"). */
  FS.MOVE_EXAMPLES = {
    dzoom: ['Vertigo', 'Jaws', 'Goodfellas'],
    long: ['Children of Men', 'Birdman', '1917', 'Touch of Evil'],
    steadi: ['The Shining', 'Goodfellas', 'Rocky'],
    track: ['Goodfellas', 'The Shining', 'Children of Men'],
    crane: ['Touch of Evil', 'Citizen Kane', 'Gone with the Wind'],
    orbit: ['The Matrix', 'Vertigo'],
    hand: ['Saving Private Ryan', 'The Bourne Ultimatum', 'Children of Men'],
    whip: ['Whiplash', 'Hot Fuzz'],
    zoom: ['Kill Bill', 'Boogie Nights'],
    push: ['Goodfellas', 'The Shining']
  };
})();
