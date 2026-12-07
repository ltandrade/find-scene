/* Find-Scene — idiomas: português (PT), inglês (EN) e espanhol (ES).
   Textos da interface, nomes dos filtros e palavras que o usuário pode digitar em cada idioma. */
(function () {
  var FS = (window.FindScene = window.FindScene || {});

  FS.LANGS = [
    { id: 'pt', label: 'PT', name: 'Português' },
    { id: 'en', label: 'EN', name: 'English' },
    { id: 'es', label: 'ES', name: 'Español' }
  ];

  function detect() {
    try {
      var saved = localStorage.getItem('findscene.lang');
      if (saved && /^(pt|en|es)$/.test(saved)) return saved;
    } catch (e) { /* ignora */ }
    var nav = typeof navigator !== 'undefined' ? String(navigator.language || '').slice(0, 2).toLowerCase() : '';
    return /^(pt|en|es)$/.test(nav) ? nav : 'pt';
  }
  FS.lang = detect();
  FS.setLang = function (id) {
    if (!/^(pt|en|es)$/.test(id)) return;
    FS.lang = id;
    try { localStorage.setItem('findscene.lang', id); } catch (e) { /* ignora */ }
    if (typeof document !== 'undefined') document.documentElement.lang = id === 'pt' ? 'pt-BR' : id;
  };

  /* ---------- textos da interface: chave -> [pt, en, es] ---------- */
  var U = {
    'nav.search': ['Busca', 'Search', 'Búsqueda'],
    'nav.pins': ['Fixados', 'Pinned', 'Fijados'],
    'nav.sections': ['Seções', 'Sections', 'Secciones'],
    'nav.lang': ['Idioma', 'Language', 'Idioma'],
    'hero.lead': [
      'Planos, ângulos, movimentos de câmera e transições para o seu próximo storyboard. IAs públicas pesquisam por você em bancos gratuitos de fotos, GIFs e vídeos. Fixe as referências e baixe direto da fonte.',
      'Shots, angles, camera moves and transitions for your next storyboard. Public AIs search free photo, GIF and video banks for you. Pin your references and download straight from the source.',
      'Planos, ángulos, movimientos de cámara y transiciones para tu próximo storyboard. IAs públicas buscan por ti en bancos gratuitos de fotos, GIFs y vídeos. Fija las referencias y descarga directo de la fuente.'
    ],
    'band': ['Plano|Ângulo|Movimento|Corte|Tonalidade|Pessoas|Ação', 'Shot|Angle|Move|Cut|Tone|People|Action', 'Plano|Ángulo|Movimiento|Corte|Tonalidad|Personas|Acción'],
    'plan.run.cache': ['resposta guardada neste navegador, sem gastar o limite das IAs', 'answer saved in this browser, no AI quota used', 'respuesta guardada en este navegador, sin gastar el límite de las IAs'],
    'q.label': ['O que você quer ver?', 'What do you want to see?', '¿Qué quieres ver?'],
    'q.placeholder': [
      'ex.: close contra-plongée neon · whip pan na rua · plano geral deserto',
      'e.g. low angle close-up neon · whip pan on the street · wide shot desert',
      'ej.: primer plano contrapicado neón · whip pan en la calle · plano general desierto'
    ],
    'q.examples': ['Exemplos', 'Examples', 'Ejemplos'],
    'ex.1': ['close contra-plongée neon', 'low angle close-up neon', 'primer plano contrapicado neón'],
    'ex.2': ['whip pan rua à noite', 'whip pan night street', 'whip pan calle de noche'],
    'ex.3': ['grande plano geral deserto uma pessoa andando', 'extreme wide shot desert one person walking', 'gran plano general desierto una persona caminando'],
    'ex.4': ['rack focus duas pessoas conversando', 'rack focus two people talking', 'rack focus dos personas conversando'],
    'ex.5': ['plano zenital multidão', 'overhead shot crowd', 'plano cenital multitud'],
    'crop.name': ['Corte (proporção)', 'Crop (aspect ratio)', 'Corte (proporción)'],
    'crop.hint': ['Recorte das imagens na tela', 'How images are cropped on screen', 'Recorte de las imágenes en pantalla'],
    'crop.orig': ['Original', 'Original', 'Original'],
    'opt.name': ['Opções', 'Options', 'Opciones'],
    'opt.hint': ['Como a busca se comporta', 'How the search behaves', 'Cómo se comporta la búsqueda'],
    'opt.horizontal': ['Só horizontais', 'Horizontal only', 'Solo horizontales'],
    'opt.horizontal.t': ['Mostra só imagens mais largas que altas', 'Shows only images wider than tall', 'Muestra solo imágenes más anchas que altas'],
    'opt.cinematic': ['Estilo cinematográfico', 'Cinematic style', 'Estilo cinematográfico'],
    'opt.cinematic.t': ['Acrescenta a palavra cinematic nas buscas de fotos', 'Adds the word cinematic to photo searches', 'Añade la palabra cinematic a las búsquedas de fotos'],
    'opt.ai': ['Busca com IA', 'AI-assisted search', 'Búsqueda con IA'],
    'opt.ai.t': ['As IAs leem o pedido e escrevem os termos de busca', 'The AIs read the request and write the search terms', 'Las IAs leen el pedido y escriben los términos de búsqueda'],
    'ai.name': ['IAs públicas', 'Public AIs', 'IAs públicas'],
    'ai.hint': ['Só pesquisam, não geram imagens', 'They only search, they never generate images', 'Solo buscan, no generan imágenes'],
    'ai.sub.pollinations': ['sem chave · 1 consulta a cada 30 s', 'no key · 1 request every 30 s', 'sin clave · 1 consulta cada 30 s'],
    'ai.sub.llm7': ['sem chave', 'no key', 'sin clave'],
    'ai.sub.puter': ['GPT, Claude, Gemini · pede login grátis no Puter', 'GPT, Claude, Gemini · asks for a free Puter login', 'GPT, Claude, Gemini · pide registro gratis en Puter'],
    'ai.sub.claude': ['IA paga · chave da API da Anthropic', 'Paid AI · Anthropic API key', 'IA de pago · clave de la API de Anthropic'],
    'keys.paid.claude': [
      'Claude é pago: a Anthropic cobra por uso na API (cada busca usa poucos tokens). A assinatura do Claude.ai não serve como chave. Crie uma chave só para este site e defina um limite de gasto.',
      'Claude is paid: Anthropic bills API usage (each search uses few tokens). A Claude.ai subscription does not work as a key. Create a key just for this site and set a spending limit.',
      'Claude es de pago: Anthropic cobra por uso de la API (cada búsqueda usa pocos tokens). La suscripción de Claude.ai no sirve como clave. Crea una clave solo para este sitio y fija un límite de gasto.'
    ],
    'ai.sub.gemini': ['chave grátis do AI Studio', 'free AI Studio key', 'clave gratis de AI Studio'],
    'ai.sub.groq': ['chave grátis', 'free key', 'clave gratis'],
    'ai.sub.openrouter': ['chave grátis, modelos :free', 'free key, :free models', 'clave gratis, modelos :free'],
    'keynote': ['* precisa de chave (a maioria é grátis), veja “Chaves opcionais”', '* needs a key (most are free), see “Optional keys”', '* necesita clave (la mayoría es gratis), mira “Claves opcionales”'],
    'src.name': ['Fontes', 'Sources', 'Fuentes'],
    'src.hint': ['Todas gratuitas', 'All free', 'Todas gratuitas'],
    'src.photos': ['Fotos e frames', 'Photos and frames', 'Fotos y frames'],
    'src.motion': ['GIFs e vídeos', 'GIFs and videos', 'GIFs y vídeos'],
    'src.sub.openverse': ['fotos com licença aberta', 'openly licensed photos', 'fotos con licencia abierta'],
    'src.sub.commons': ['domínio público e CC', 'public domain and CC', 'dominio público y CC'],
    'src.sub.archive': ['quadros de filmes de domínio público', 'public domain film frames', 'cuadros de películas de dominio público'],
    'src.sub.pexels': ['chave grátis', 'free key', 'clave gratis'],
    'src.sub.pixabay': ['chave grátis', 'free key', 'clave gratis'],
    'src.sub.openversegif': ['GIFs com licença aberta', 'openly licensed GIFs', 'GIFs con licencia abierta'],
    'src.sub.commonsvideo': ['vídeos e loops abertos', 'open videos and loops', 'vídeos y loops abiertos'],
    'src.sub.pexelsvideo': ['usa a chave do Pexels', 'uses the Pexels key', 'usa la clave de Pexels'],
    'src.sub.pixabayvideo': ['usa a chave do Pixabay', 'uses the Pixabay key', 'usa la clave de Pixabay'],
    'src.sub.giphy': ['chave grátis', 'free key', 'clave gratis'],
    'src.sub.tenor': ['chave grátis', 'free key', 'clave gratis'],
    'src.label.commonsvideo': ['Commons vídeos', 'Commons videos', 'Commons vídeos'],
    'src.label.pexelsvideo': ['Pexels vídeos', 'Pexels videos', 'Pexels vídeos'],
    'src.label.pixabayvideo': ['Pixabay vídeos', 'Pixabay videos', 'Pixabay vídeos'],
    'keys.summary': ['Chaves opcionais (IAs e fontes)', 'Optional keys (AIs and sources)', 'Claves opcionales (IAs y fuentes)'],
    'keys.note': [
      'Quase todas têm plano grátis (o Claude é pago). A chave fica só no seu navegador e é enviada apenas ao próprio serviço. Os modelos padrão podem mudar; edite o campo se o serviço trocar o nome.',
      'Almost all have a free tier (Claude is paid). The key stays in your browser and is sent only to the service itself. Default models may change; edit the field if the service renames one.',
      'Casi todas tienen plan gratis (Claude es de pago). La clave se queda solo en tu navegador y se envía únicamente al propio servicio. Los modelos por defecto pueden cambiar; edita el campo si el servicio cambia el nombre.'
    ],
    'keys.get': ['pegar chave ↗', 'get a key ↗', 'obtener clave ↗'],
    'keys.model': ['Modelo', 'Model', 'Modelo'],
    'act.search': ['Buscar', 'Search', 'Buscar'],
    'act.clear': ['Limpar filtros', 'Clear filters', 'Limpiar filtros'],
    'res.title': ['Resultados', 'Results', 'Resultados'],
    'res.pins': ['Fixados', 'Pinned', 'Fijados'],
    'res.show': ['Mostrar', 'Show', 'Mostrar'],
    'res.all': ['Tudo', 'All', 'Todo'],
    'res.photos': ['Fotos', 'Photos', 'Fotos'],
    'res.motion': ['GIFs e vídeos', 'GIFs and videos', 'GIFs y vídeos'],
    'pins.export': ['Exportar lista (JSON) ↓', 'Export list (JSON) ↓', 'Exportar lista (JSON) ↓'],
    'pins.clear': ['Limpar fixados', 'Clear pinned', 'Limpiar fijados'],
    'pins.confirm': ['Clique de novo para confirmar', 'Click again to confirm', 'Haz clic otra vez para confirmar'],
    'plan.title': ['O que as IAs entenderam', 'What the AIs understood', 'Lo que entendieron las IAs'],
    'plan.asking': ['Perguntando às IAs…', 'Asking the AIs…', 'Preguntando a las IAs…'],
    'plan.none': ['Nenhuma IA respondeu. Busquei só com o seu texto e os filtros.', 'No AI answered. I searched with your text and filters only.', 'Ninguna IA respondió. Busqué solo con tu texto y los filtros.'],
    'plan.photos': ['Termos para fotos', 'Photo search terms', 'Términos para fotos'],
    'plan.motion': ['Termos para GIFs e vídeos', 'GIF and video search terms', 'Términos para GIFs y vídeos'],
    'plan.filters': ['Filtros que as IAs ligaram', 'Filters the AIs switched on', 'Filtros que activaron las IAs'],
    'plan.films': ['Filmes de referência (sugestão das IAs, confira)', 'Reference films (AI suggestions, double-check)', 'Películas de referencia (sugerencia de las IAs, verifica)'],
    'plan.run.ok': ['{n} termos', '{n} terms', '{n} términos'],
    'plan.run.wait': ['aguardando o limite', 'waiting for its rate limit', 'esperando su límite'],
    'plan.run.slow': ['demorou demais', 'took too long', 'tardó demasiado'],
    'plan.run.error': ['erro', 'error', 'error'],
    'plan.run.empty': ['resposta sem termos úteis', 'answer had no usable terms', 'respuesta sin términos útiles'],
    'status.loading': ['buscando…', 'searching…', 'buscando…'],
    'status.error': ['erro — {msg}', 'error — {msg}', 'error — {msg}'],
    'status.one': ['1 resultado', '1 result', '1 resultado'],
    'status.many': ['{n} resultados', '{n} results', '{n} resultados'],
    'ext.label': ['Procurar também em:', 'Also search on:', 'Buscar también en:'],
    'card.preview': ['▶ Prévia', '▶ Preview', '▶ Vista previa'],
    'card.stop': ['■ Parar', '■ Stop', '■ Detener'],
    'card.pin': ['✦ Fixar', '✦ Pin', '✦ Fijar'],
    'card.pinned': ['✦ Fixado', '✦ Pinned', '✦ Fijado'],
    'card.dl': ['↓ Baixar', '↓ Download', '↓ Descargar'],
    'card.src': ['Fonte ↗', 'Source ↗', 'Fuente ↗'],
    'card.loading': ['Carregando…', 'Loading…', 'Cargando…'],
    'card.unavailable': ['Arquivo indisponível.', 'File unavailable.', 'Archivo no disponible.'],
    'card.open': ['Ampliar: {t}', 'Enlarge: {t}', 'Ampliar: {t}'],
    'kind.gif': ['GIF', 'GIF', 'GIF'],
    'kind.video': ['VÍDEO', 'VIDEO', 'VÍDEO'],
    'kind.film': ['FILME', 'FILM', 'PELÍCULA'],
    'lb.close': ['Fechar ✕', 'Close ✕', 'Cerrar ✕'],
    'lb.prev': ['← Anterior', '← Previous', '← Anterior'],
    'lb.next': ['Próxima →', 'Next →', 'Siguiente →'],
    'toast.downloading': ['Baixando…', 'Downloading…', 'Descargando…'],
    'toast.done': ['Arquivo baixado ✦', 'File downloaded ✦', 'Archivo descargado ✦'],
    'toast.nodirect': [
      'Esse servidor não permite download direto. Abra o arquivo e salve com o botão direito.',
      'This server does not allow direct download. Open the file and save it with a right click.',
      'Este servidor no permite la descarga directa. Abre el archivo y guárdalo con clic derecho.'
    ],
    'toast.open': ['Abrir ↗', 'Open ↗', 'Abrir ↗'],
    'toast.fail': ['Não consegui baixar esse arquivo.', 'I could not download this file.', 'No pude descargar este archivo.'],
    'toast.pickSource': ['Escolha pelo menos uma fonte.', 'Pick at least one source.', 'Elige al menos una fuente.'],
    'toast.typeSomething': ['Digite algo ou escolha pelo menos um filtro.', 'Type something or pick at least one filter.', 'Escribe algo o elige al menos un filtro.'],
    'empty.pins': [
      'Nada fixado ainda. Use “✦ Fixar” nos resultados para montar o seu quadro de referências.',
      'Nothing pinned yet. Use “✦ Pin” on the results to build your reference board.',
      'Nada fijado todavía. Usa “✦ Fijar” en los resultados para armar tu tablero de referencias.'
    ],
    'empty.none': [
      'Nada encontrado. Tente menos filtros ou ligue mais fontes.',
      'Nothing found. Try fewer filters or turn on more sources.',
      'No se encontró nada. Prueba con menos filtros o activa más fuentes.'
    ],
    'empty.start': [
      'Escolha filtros ou escreva um pedido e clique em Buscar.',
      'Pick filters or write a request and click Search.',
      'Elige filtros o escribe un pedido y haz clic en Buscar.'
    ],
    'more.load': ['Carregar mais', 'Load more', 'Cargar más'],
    'err.rate': [
      'limite de uso do serviço gratuito atingido; tente mais tarde',
      'free service limit reached; try again later',
      'límite del servicio gratuito alcanzado; inténtalo más tarde'
    ],
    'err.key': ['chave recusada ou ausente', 'key refused or missing', 'clave rechazada o ausente'],
    'err.needkey': ['cole a chave grátis em “Chaves opcionais”', 'paste the free key in “Optional keys”', 'pega la clave gratis en “Claves opcionales”'],
    'err.http': ['o serviço respondeu com erro', 'the service answered with an error', 'el servicio respondió con un error'],
    'err.net': [
      'não consegui falar com o serviço (rede, bloqueio ou tempo esgotado)',
      'could not reach the service (network, block or timeout)',
      'no pude hablar con el servicio (red, bloqueo o tiempo agotado)'
    ],
    'foot.before': ['Referências, não ', 'References, not ', 'Referencias, no '],
    'foot.accent': ['decalques', 'tracings', 'calcos'],
    'foot.text': [
      'Tudo vem de serviços abertos e cada cartão mostra autor e licença. Confira a licença antes de usar em trabalho comercial e dê o crédito quando for exigido. As IAs só escrevem termos de busca: nenhuma imagem aqui é gerada por IA.',
      'Everything comes from open services and each card shows author and license. Check the license before commercial use and give credit when required. The AIs only write search terms: no image here is AI-generated.',
      'Todo viene de servicios abiertos y cada tarjeta muestra autor y licencia. Revisa la licencia antes de usarlo en trabajo comercial y da el crédito cuando se exija. Las IAs solo escriben términos de búsqueda: ninguna imagen aquí es generada por IA.'
    ],
    'lic.film': ['ver página do filme', 'see the film page', 'ver la página de la película'],
    'lic.film.pd': ['domínio público / ver página', 'public domain / see page', 'dominio público / ver página']
  };

  FS.t = function (key, vars) {
    var row = U[key];
    var idx = FS.lang === 'en' ? 1 : FS.lang === 'es' ? 2 : 0;
    var s = row ? (row[idx] || row[0]) : key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); });
    return s;
  };
  FS.UI = U;

  /* ---------- nomes dos filtros: 'grupo.item' -> [en, es] (o português fica em data.js) ---------- */
  var G = {
    shot: [['Shot', 'Plano'], ['Framing size', 'Tamaño del encuadre']],
    angle: [['Angle', 'Ángulo'], ['Camera position', 'Posición de la cámara']],
    move: [['Camera move / effect', 'Movimiento / efecto de cámara'], ['How the camera moves or what it does to the image', 'Cómo se mueve la cámara o qué le hace a la imagen']],
    cut: [['Cut / transition', 'Corte / transición'], ['How one shot turns into another', 'Cómo un plano pasa a otro']],
    tone: [['Tone', 'Tonalidad'], ['Color and mood', 'Color y atmósfera']],
    people: [['Number of people', 'Número de personas'], ['How many people appear', 'Cuántas personas aparecen']],
    action: [['Type of action', 'Tipo de acción'], ['What is happening', 'Qué está pasando']]
  };
  var L = {
    'shot.xws': ['Extreme wide shot', 'Gran plano general'], 'shot.ws': ['Wide shot', 'Plano general'], 'shot.fs': ['Full shot', 'Plano entero'],
    'shot.cs': ['Cowboy shot', 'Plano americano'], 'shot.ms': ['Medium shot', 'Plano medio'], 'shot.cu': ['Close-up', 'Primer plano'],
    'shot.ecu': ['Extreme close-up', 'Plano detalle'], 'shot.ots': ['Over the shoulder', 'Sobre el hombro'], 'shot.pov': ['Point of view (POV)', 'Cámara subjetiva (POV)'],
    'angle.eye': ['Eye level', 'Nivel de los ojos'], 'angle.low': ['Low angle', 'Contrapicado'], 'angle.high': ['High angle', 'Picado'],
    'angle.bird': ['Aerial / overhead', 'Aéreo / cenital'], 'angle.worm': ['Ground level (worm’s eye)', 'A ras del suelo'], 'angle.dutch': ['Dutch angle', 'Ángulo holandés'],
    'move.whip': ['Whip pan', 'Whip pan'], 'move.dzoom': ['Dolly zoom', 'Dolly zoom'], 'move.rack': ['Rack focus', 'Rack focus'],
    'move.dolly': ['Dolly in / out', 'Dolly in / out'], 'move.track': ['Tracking (following)', 'Tracking (siguiendo)'], 'move.crane': ['Crane', 'Grúa / crane'],
    'move.orbit': ['Orbit 360°', 'Órbita 360°'], 'move.hand': ['Handheld', 'Cámara en mano'], 'move.blur': ['Motion blur', 'Motion blur'],
    'move.flare': ['Lens flare / light leak', 'Lens flare / light leak'], 'move.bokeh': ['Bokeh', 'Bokeh'],
    'cut.match': ['Match cut', 'Match cut'], 'cut.jump': ['Jump cut', 'Jump cut'], 'cut.smash': ['Smash cut', 'Smash cut'],
    'cut.cross': ['Cross-cut (parallel)', 'Cross-cut (paralelo)'], 'cut.dissolve': ['Dissolve', 'Fundido encadenado / dissolve'], 'cut.fade': ['Fade to black', 'Fundido a negro'], 'cut.wipe': ['Wipe', 'Wipe (cortinilla)'],
    'tone.warm': ['Warm / golden', 'Cálida / dorada'], 'tone.cool': ['Cool / blue', 'Fría / azulada'], 'tone.teal': ['Teal & orange', 'Teal & orange'],
    'tone.bw': ['Black & white', 'Blanco y negro'], 'tone.noir': ['Noir / high contrast', 'Noir / alto contraste'], 'tone.neon': ['Neon', 'Neón'],
    'tone.pastel': ['Pastel', 'Pastel'], 'tone.vivid': ['Vivid', 'Vibrante'], 'tone.desat': ['Desaturated', 'Desaturado'], 'tone.vintage': ['Vintage / sepia', 'Vintage / sepia'],
    'people.p0': ['Nobody', 'Nadie'], 'people.p1': ['One person', 'Una persona'], 'people.p2': ['Two people', 'Dos personas'],
    'people.p3': ['Group (3–5)', 'Grupo (3–5)'], 'people.crowd': ['Crowd', 'Multitud'],
    'action.walk': ['Walking', 'Caminando'], 'action.run': ['Running', 'Corriendo'], 'action.chase': ['Chase', 'Persecución'], 'action.fight': ['Fight', 'Pelea'],
    'action.talk': ['Talking', 'Conversando'], 'action.drive': ['Driving', 'Conduciendo'], 'action.dance': ['Dancing', 'Bailando'], 'action.look': ['Contemplating', 'Contemplando'],
    'action.sit': ['Sitting / waiting', 'Sentado / esperando'], 'action.hug': ['Hug / kiss', 'Abrazo / beso'], 'action.jump': ['Jumping', 'Saltando'], 'action.work': ['Working', 'Trabajando']
  };
  function pick(pair, ptValue) { return FS.lang === 'en' ? pair[0] : FS.lang === 'es' ? pair[1] : ptValue; }
  FS.groupLabel = function (g) { return G[g.id] ? pick(G[g.id][0], g.label) : g.label; };
  FS.groupHint = function (g) { return G[g.id] ? pick(G[g.id][1], g.hint) : g.hint; };
  FS.itemLabel = function (groupId, it) { var p = L[groupId + '.' + it.id]; return p ? pick(p, it.label) : it.label; };
  FS.cropLabel = function (c) { return c.id === 'orig' ? FS.t('crop.orig') : c.label; };
  FS.SOURCE_LABELS = { commonsvideo: 1, pexelsvideo: 1, pixabayvideo: 1 };
  FS.sourceLabel = function (def) { return FS.SOURCE_LABELS[def.id] ? FS.t('src.label.' + def.id) : def.label; };

  /* ---------- palavras extras que preenchem os filtros (espanhol; inglês já está em kw) ---------- */
  FS.KW_EXTRA = {
    'shot.xws': ['gran plano general'], 'shot.ws': ['plano general', 'plano abierto'], 'shot.fs': ['plano entero', 'cuerpo entero'], 'shot.cs': ['plano americano'],
    'shot.ms': ['plano medio'], 'shot.cu': ['primer plano'], 'shot.ecu': ['plano detalle'], 'shot.ots': ['sobre el hombro'], 'shot.pov': ['camara subjetiva', 'punto de vista'],
    'angle.eye': ['nivel de los ojos'], 'angle.low': ['contrapicado', 'angulo bajo'], 'angle.high': ['picado', 'angulo alto'], 'angle.bird': ['cenital', 'aereo'],
    'angle.worm': ['a ras del suelo'], 'angle.dutch': ['angulo holandes', 'inclinado'],
    'move.whip': ['panoramica rapida'], 'move.rack': ['cambio de foco', 'foco selectivo'], 'move.track': ['siguiendo'], 'move.crane': ['grua'], 'move.orbit': ['orbita'],
    'move.hand': ['camara en mano', 'en mano'], 'move.blur': ['desenfoque de movimiento', 'larga exposicion'], 'move.flare': ['destello', 'fuga de luz'], 'move.bokeh': ['desenfoque'],
    'cut.match': ['corte por semejanza'], 'cut.jump': ['corte brusco'], 'cut.smash': ['corte abrupto'], 'cut.cross': ['montaje paralelo', 'pantalla dividida'],
    'cut.dissolve': ['fundido', 'fundido encadenado', 'doble exposicion'], 'cut.fade': ['fundido a negro'], 'cut.wipe': ['cortinilla'],
    'tone.warm': ['calida', 'calido', 'dorada', 'dorado'], 'tone.cool': ['fria', 'frio', 'azulada'], 'tone.teal': ['teal y naranja'], 'tone.bw': ['blanco y negro', 'monocromatico'],
    'tone.noir': ['alto contraste'], 'tone.neon': ['neon'], 'tone.vivid': ['vibrante', 'colorido', 'saturado'], 'tone.desat': ['desaturado', 'apagado'], 'tone.vintage': ['sepia', 'antiguo'],
    'people.p0': ['nadie', 'sin personas', 'vacio', 'vacia'], 'people.p1': ['una persona', 'solo', 'sola'], 'people.p2': ['dos personas', 'pareja'],
    'people.p3': ['grupo', 'tres personas', 'cuatro personas'], 'people.crowd': ['multitud', 'mucha gente'],
    'action.walk': ['caminando', 'andando'], 'action.run': ['corriendo'], 'action.chase': ['persecucion', 'huyendo'], 'action.fight': ['pelea', 'luchando', 'lucha'],
    'action.talk': ['conversando', 'conversacion', 'dialogo', 'hablando'], 'action.drive': ['conduciendo', 'manejando', 'coche'], 'action.dance': ['bailando', 'baile'],
    'action.look': ['contemplando', 'mirando', 'pensativo', 'pensativa'], 'action.sit': ['sentado', 'sentada', 'esperando'], 'action.hug': ['abrazo', 'beso', 'abrazando'],
    'action.jump': ['saltando', 'salto'], 'action.work': ['trabajando']
  };

  /* todas as palavras de um item, nos três idiomas */
  FS.keywords = function (groupId, it) {
    var out = (it.kw || []).slice();
    out.push(it.label, it.en);
    var p = L[groupId + '.' + it.id];
    if (p) out.push(p[0], p[1]);
    (FS.KW_EXTRA[groupId + '.' + it.id] || []).forEach(function (k) { out.push(k); });
    return out;
  };

  if (typeof document !== 'undefined') document.documentElement.lang = FS.lang === 'pt' ? 'pt-BR' : FS.lang;
})();
