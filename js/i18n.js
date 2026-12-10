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
    'nav.security': ['Segurança', 'Security', 'Seguridad'],
    'nav.lang': ['Idioma', 'Language', 'Idioma'],
    'hero.lead': [
      'Cenas de filmes para o seu próximo storyboard: frames de sites como o Film-Grab, GIFs de transição e vídeos de movimentos de câmera. IAs públicas pesquisam por você. Fixe as referências e baixe direto da fonte.',
      'Film scenes for your next storyboard: frames from sites like Film-Grab, transition GIFs and camera-movement videos. Public AIs search for you. Pin your references and download straight from the source.',
      'Escenas de películas para tu próximo storyboard: frames de sitios como Film-Grab, GIFs de transición y vídeos de movimientos de cámara. IAs públicas buscan por ti. Fija las referencias y descarga directo de la fuente.'
    ],
    'band': ['Frames|GIFs|Movimentos de câmera|Planos|Ângulos|Transições|Tom|Situação', 'Frames|GIFs|Camera movements|Shots|Angles|Transitions|Tone|Situation', 'Frames|GIFs|Movimientos de cámara|Planos|Ángulos|Transiciones|Tono|Situación'],

    'tab.name': ['Tipo de busca', 'Search type', 'Tipo de búsqueda'],
    'tab.frames': ['Frames', 'Frames', 'Frames'],
    'tab.gifs': ['GIFs', 'GIFs', 'GIFs'],
    'tab.moves': ['Movimentos de câmera', 'Camera movements', 'Movimientos de cámara'],
    'tab.frames.sub': ['imagens paradas de filmes', 'still images from films', 'imágenes fijas de películas'],
    'tab.gifs.sub': ['efeitos de transição', 'transition effects', 'efectos de transición'],
    'tab.moves.sub': ['vídeos de cenas', 'scene videos', 'vídeos de escenas'],

    'q.label': ['O que você quer ver?', 'What do you want to see?', '¿Qué quieres ver?'],
    'q.placeholder.frames': [
      'ex.: close neon à noite · plano geral deserto · casal sob a chuva',
      'e.g. neon close-up at night · wide shot desert · couple in the rain',
      'ej.: primer plano neón de noche · plano general desierto · pareja bajo la lluvia'
    ],
    'q.placeholder.gifs': [
      'ex.: match cut · whip pan rua à noite · fade to black',
      'e.g. match cut · whip pan night street · fade to black',
      'ej.: match cut · whip pan calle de noche · fundido a negro'
    ],
    'q.placeholder.moves': [
      'ex.: dolly zoom · plano-sequência · steadicam corredor',
      'e.g. dolly zoom · long take · steadicam hallway',
      'ej.: dolly zoom · plano secuencia · steadicam pasillo'
    ],
    'q.examples': ['Exemplos', 'Examples', 'Ejemplos'],
    'ex.frames.1': ['close neon à noite', 'neon close-up at night', 'primer plano neón de noche'],
    'ex.frames.2': ['grande plano geral deserto uma pessoa', 'extreme wide shot desert one person', 'gran plano general desierto una persona'],
    'ex.frames.3': ['preto e branco noir perseguição', 'black and white noir chase', 'blanco y negro noir persecución'],
    'ex.gifs.1': ['match cut', 'match cut', 'match cut'],
    'ex.gifs.2': ['whip pan transição rua', 'whip pan transition street', 'whip pan transición calle'],
    'ex.gifs.3': ['fade to black', 'fade to black', 'fundido a negro'],
    'ex.moves.1': ['dolly zoom', 'dolly zoom', 'dolly zoom'],
    'ex.moves.2': ['plano-sequência', 'long take', 'plano secuencia'],
    'ex.moves.3': ['steadicam', 'steadicam', 'steadicam'],

    'note.frames': [
      'O Film-Grab não descreve cada quadro. Tom, ação e pessoas escolhem filmes que combinam (a lista é conferida no site); plano e ângulo ajudam as IAs a sugerir filmes. Veja o resultado como ponto de partida.',
      'Film-Grab does not describe each frame. Tone, action and people pick films that fit (the list is checked against the site); shot and angle help the AIs suggest films. Treat the result as a starting point.',
      'Film-Grab no describe cada cuadro. Tono, acción y personas eligen películas que encajan (la lista está comprobada en el sitio); plano y ángulo ayudan a las IAs a sugerir películas. Toma el resultado como punto de partida.'
    ],
    'note.gifs': [
      'GIFs de verdade vêm do Giphy e do Tenor (chave grátis, veja “Chaves opcionais”). Sem chave, a aba mostra clipes curtos do Dailymotion.',
      'Real GIFs come from Giphy and Tenor (free key, see “Optional keys”). Without a key, this tab shows short Dailymotion clips.',
      'Los GIFs de verdad vienen de Giphy y Tenor (clave gratis, mira “Claves opcionales”). Sin clave, la pestaña muestra clips cortos de Dailymotion.'
    ],
    'note.moves': [
      'Os vídeos abrem no player da fonte (Dailymotion, YouTube) e não podem ser baixados aqui. Use “Fonte ↗” para ir à página.',
      'Videos open in the source player (Dailymotion, YouTube) and cannot be downloaded here. Use “Source ↗” to go to the page.',
      'Los vídeos se abren en el reproductor de la fuente (Dailymotion, YouTube) y no se pueden descargar aquí. Usa “Fuente ↗” para ir a la página.'
    ],

    'add.btn': ['+ Adicionar', '+ Add', '+ Añadir'],
    'add.title': ['Adicionar em “{g}”', 'Add to “{g}”', 'Añadir en “{g}”'],
    'add.name': ['Nome', 'Name', 'Nombre'],
    'add.term': ['Termo em inglês para a busca (opcional)', 'English search term (optional)', 'Término en inglés para la búsqueda (opcional)'],
    'add.hint': [
      'Fica salvo só neste navegador. Sem termo em inglês, usamos o nome. As IAs entendem o seu item e usam o termo para sugerir filmes.',
      'Saved only in this browser. Without an English term we use the name. The AIs understand your item and use the term to suggest films.',
      'Se guarda solo en este navegador. Sin término en inglés usamos el nombre. Las IAs entienden tu ítem y usan el término para sugerir películas.'
    ],
    'add.save': ['Salvar', 'Save', 'Guardar'],
    'add.cancel': ['Cancelar', 'Cancel', 'Cancelar'],
    'add.remove': ['Remover “{t}”', 'Remove “{t}”', 'Quitar “{t}”'],
    'add.dup': ['Esse nome já existe aqui.', 'That name already exists here.', 'Ese nombre ya existe aquí.'],
    'add.empty': ['Escreva um nome.', 'Write a name.', 'Escribe un nombre.'],

    'crop.name': ['Corte (proporção)', 'Crop (aspect ratio)', 'Corte (proporción)'],
    'crop.hint': ['Recorte das imagens na tela', 'How images are cropped on screen', 'Recorte de las imágenes en pantalla'],
    'crop.orig': ['Original', 'Original', 'Original'],
    'opt.name': ['Opções', 'Options', 'Opciones'],
    'opt.hint': ['Como a busca se comporta', 'How the search behaves', 'Cómo se comporta la búsqueda'],
    'opt.horizontal': ['Só horizontais', 'Horizontal only', 'Solo horizontales'],
    'opt.horizontal.t': ['Mostra só imagens mais largas que altas', 'Shows only images wider than tall', 'Muestra solo imágenes más anchas que altas'],
    'opt.ai': ['Busca com IA', 'AI-assisted search', 'Búsqueda con IA'],
    'opt.ai.t': ['As IAs leem o pedido, escolhem filmes e escrevem os termos de busca', 'The AIs read the request, pick films and write the search terms', 'Las IAs leen el pedido, eligen películas y escriben los términos de búsqueda'],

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
    'ai.sub.deepseek': ['IA paga · chave da API do DeepSeek', 'Paid AI · DeepSeek API key', 'IA de pago · clave de la API de DeepSeek'],
    'keys.paid.deepseek': [
      'DeepSeek é pago: a API cobra por uso, descontando de um saldo que você carrega antes (cada busca usa poucos tokens). Crie uma chave só para este site.',
      'DeepSeek is paid: the API bills usage against a balance you top up first (each search uses few tokens). Create a key just for this site.',
      'DeepSeek es de pago: la API cobra por uso, descontando de un saldo que recargas antes (cada búsqueda usa pocos tokens). Crea una clave solo para este sitio.'
    ],
    'ai.sub.gemini': ['chave grátis do AI Studio', 'free AI Studio key', 'clave gratis de AI Studio'],
    'ai.sub.groq': ['chave grátis', 'free key', 'clave gratis'],
    'ai.sub.openrouter': ['chave grátis, modelos :free', 'free key, :free models', 'clave gratis, modelos :free'],
    'ai.sub.mistral': ['chave grátis · no modo gratuito os pedidos podem treinar os modelos', 'free key · in free mode requests may be used to train the models', 'clave gratis · en el modo gratuito las consultas pueden entrenar los modelos'],
    'keynote': ['* precisa de chave (a maioria é grátis), veja “Chaves opcionais”', '* needs a key (most are free), see “Optional keys”', '* necesita clave (la mayoría es gratis), mira “Claves opcionales”'],

    'src.name': ['Fontes desta aba', 'Sources for this tab', 'Fuentes de esta pestaña'],
    'src.hint': ['Só cenas de filmes', 'Film scenes only', 'Solo escenas de películas'],
    'src.sub.filmgrab': ['frames de mais de 2.000 filmes · sem chave', 'frames from 2,000+ films · no key', 'frames de más de 2.000 películas · sin clave'],
    'src.sub.tmdb': ['quadros dos filmes · chave grátis', 'film stills · free key', 'fotogramas de películas · clave gratis'],
    'src.sub.giphy': ['GIFs · chave grátis', 'GIFs · free key', 'GIFs · clave gratis'],
    'src.sub.tenor': ['GIFs · chave grátis', 'GIFs · free key', 'GIFs · clave gratis'],
    'src.sub.dmclips': ['clipes de até 30 s · sem chave', 'clips up to 30 s · no key', 'clips de hasta 30 s · sin clave'],
    'src.sub.dailymotion': ['vídeos · sem chave', 'videos · no key', 'vídeos · sin clave'],
    'src.sub.youtube': ['vídeos · chave grátis', 'videos · free key', 'vídeos · clave gratis'],
    'keys.summary': ['Chaves opcionais (IAs e fontes)', 'Optional keys (AIs and sources)', 'Claves opcionales (IAs y fuentes)'],
    'keys.note': [
      'Quase todas têm plano grátis (o Claude é pago). A chave fica só neste navegador e é enviada apenas ao próprio serviço. Veja “Segurança e privacidade” abaixo. Os modelos padrão podem mudar; edite o campo se o serviço trocar o nome.',
      'Almost all have a free tier (Claude is paid). The key stays in this browser and is sent only to the service itself. See “Security and privacy” below. Default models may change; edit the field if the service renames one.',
      'Casi todas tienen plan gratis (Claude es de pago). La clave se queda solo en este navegador y se envía únicamente al propio servicio. Mira “Seguridad y privacidad” abajo. Los modelos por defecto pueden cambiar; edita el campo si el servicio cambia el nombre.'
    ],
    'keys.get': ['pegar chave ↗', 'get a key ↗', 'obtener clave ↗'],
    'keys.model': ['Modelo', 'Model', 'Modelo'],

    'act.search': ['Buscar', 'Search', 'Buscar'],
    'act.clear': ['Limpar filtros', 'Clear filters', 'Limpiar filtros'],
    'res.title': ['Resultados', 'Results', 'Resultados'],
    'res.pins': ['Fixados', 'Pinned', 'Fijados'],
    'res.show': ['Mostrar', 'Show', 'Mostrar'],
    'res.all': ['Tudo', 'All', 'Todo'],
    'res.frames': ['Frames', 'Frames', 'Frames'],
    'res.gifs': ['GIFs', 'GIFs', 'GIFs'],
    'res.videos': ['Vídeos', 'Videos', 'Vídeos'],
    'pins.export': ['Exportar lista (JSON) ↓', 'Export list (JSON) ↓', 'Exportar lista (JSON) ↓'],
    'pins.clear': ['Limpar fixados', 'Clear pinned', 'Limpiar fijados'],
    'pins.confirm': ['Clique de novo para confirmar', 'Click again to confirm', 'Haz clic otra vez para confirmar'],

    'plan.title': ['O que as IAs entenderam', 'What the AIs understood', 'Lo que entendieron las IAs'],
    'plan.asking': ['Perguntando às IAs…', 'Asking the AIs…', 'Preguntando a las IAs…'],
    'plan.none': ['Nenhuma IA respondeu. Busquei só com o seu texto e os filtros.', 'No AI answered. I searched with your text and filters only.', 'Ninguna IA respondió. Busqué solo con tu texto y los filtros.'],
    'plan.motion': ['Termos de busca', 'Search terms', 'Términos de búsqueda'],
    'plan.film': ['Etiquetas e nomes para o Film-Grab', 'Tags and names for Film-Grab', 'Etiquetas y nombres para Film-Grab'],
    'plan.filters': ['Filtros que as IAs ligaram', 'Filters the AIs switched on', 'Filtros que activaron las IAs'],
    'plan.films': ['Filmes sugeridos (confira)', 'Suggested films (double-check)', 'Películas sugeridas (verifica)'],
    'plan.run.cache': ['resposta guardada neste navegador, sem gastar o limite das IAs', 'answer saved in this browser, no AI quota used', 'respuesta guardada en este navegador, sin gastar el límite de las IAs'],
    'plan.run.ok': ['{n} itens', '{n} items', '{n} ítems'],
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
    'card.play': ['▶ Assistir', '▶ Watch', '▶ Ver'],
    'card.src': ['Fonte ↗', 'Source ↗', 'Fuente ↗'],
    'card.loading': ['Carregando…', 'Loading…', 'Cargando…'],
    'card.unavailable': ['Arquivo indisponível.', 'File unavailable.', 'Archivo no disponible.'],
    'card.open': ['Ampliar: {t}', 'Enlarge: {t}', 'Ampliar: {t}'],
    'kind.gif': ['GIF', 'GIF', 'GIF'],
    'kind.video': ['VÍDEO', 'VIDEO', 'VÍDEO'],
    'kind.embed': ['VÍDEO', 'VIDEO', 'VÍDEO'],
    'kind.film': ['FILME', 'FILM', 'PELÍCULA'],
    'lb.close': ['Fechar ✕', 'Close ✕', 'Cerrar ✕'],
    'lb.prev': ['← Anterior', '← Previous', '← Anterior'],
    'lb.next': ['Próxima →', 'Next →', 'Siguiente →'],
    'lb.player': ['Player de vídeo', 'Video player', 'Reproductor de vídeo'],

    'toast.downloading': ['Baixando…', 'Downloading…', 'Descargando…'],
    'toast.done': ['Arquivo baixado ✦', 'File downloaded ✦', 'Archivo descargado ✦'],
    'toast.nodirect': [
      'Esse servidor não permite download direto. Abra o arquivo e salve com o botão direito.',
      'This server does not allow direct download. Open the file and save it with a right click.',
      'Este servidor no permite la descarga directa. Abre el archivo y guárdalo con clic derecho.'
    ],
    'toast.open': ['Abrir ↗', 'Open ↗', 'Abrir ↗'],
    'toast.fail': ['Não consegui baixar esse arquivo.', 'I could not download this file.', 'No pude descargar este archivo.'],
    'toast.pickSource': ['Escolha pelo menos uma fonte desta aba (algumas pedem chave grátis).', 'Pick at least one source for this tab (some need a free key).', 'Elige al menos una fuente de esta pestaña (algunas piden clave gratis).'],
    'toast.typeSomething': ['Digite algo ou escolha pelo menos um filtro.', 'Type something or pick at least one filter.', 'Escribe algo o elige al menos un filtro.'],
    'toast.erased': ['Chaves apagadas.', 'Keys erased.', 'Claves borradas.'],

    'empty.pins': [
      'Nada fixado ainda. Use “✦ Fixar” nos resultados para montar o seu quadro de referências.',
      'Nothing pinned yet. Use “✦ Pin” on the results to build your reference board.',
      'Nada fijado todavía. Usa “✦ Fijar” en los resultados para armar tu tablero de referencias.'
    ],
    'empty.none': [
      'Nada encontrado. Tente menos filtros, ligue a busca com IA ou use os links “Procurar também em”.',
      'Nothing found. Try fewer filters, turn on AI search or use the “Also search on” links.',
      'No se encontró nada. Prueba con menos filtros, activa la búsqueda con IA o usa los enlaces “Buscar también en”.'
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

    /* segurança e privacidade */
    'sec.title': ['Segurança e privacidade', 'Security and privacy', 'Seguridad y privacidad'],
    'sec.lead': [
      'O Find-Scene é um site estático: não tem servidor, conta nem banco de dados nosso. Tudo acontece no seu navegador. Veja o que isso significa para as suas chaves e dados.',
      'Find-Scene is a static site: no server, account or database of ours. Everything happens in your browser. Here is what that means for your keys and data.',
      'Find-Scene es un sitio estático: no tiene servidor, cuenta ni base de datos nuestros. Todo ocurre en tu navegador. Esto es lo que significa para tus claves y datos.'
    ],
    'sec.1.t': ['Suas chaves ficam com você', 'Your keys stay with you', 'Tus claves se quedan contigo'],
    'sec.1.b': [
      'As chaves que você cola (TMDB, Giphy, Tenor, YouTube e as das IAs) ficam só neste navegador e só viajam, por HTTPS, para o serviço a que pertencem. Elas nunca passam por nós.',
      'The keys you paste (TMDB, Giphy, Tenor, YouTube and the AI ones) stay in this browser and travel, over HTTPS, only to the service they belong to. They never go through us.',
      'Las claves que pegas (TMDB, Giphy, Tenor, YouTube y las de las IAs) se quedan solo en este navegador y viajan, por HTTPS, únicamente al servicio al que pertenecen. Nunca pasan por nosotros.'
    ],
    'sec.2.t': ['Por padrão, só nesta aba', 'By default, this tab only', 'Por defecto, solo en esta pestaña'],
    'sec.2.b': [
      'As chaves ficam na memória da aba e somem quando você a fecha. Ligue “Lembrar as chaves neste navegador” apenas em um computador seu, que mais ninguém use.',
      'Keys are kept in the tab’s memory and vanish when you close it. Turn on “Remember keys in this browser” only on your own computer that nobody else uses.',
      'Las claves se guardan en la memoria de la pestaña y desaparecen al cerrarla. Activa “Recordar las claves en este navegador” solo en un ordenador tuyo que nadie más use.'
    ],
    'sec.3.t': ['Proteções do site', 'Site protections', 'Protecciones del sitio'],
    'sec.3.b': [
      'Uma política de segurança (CSP) limita de onde o site carrega código e para quais serviços ele pode enviar dados: só os listados abaixo. Não há anúncios, rastreadores nem estatísticas, e as bibliotecas ficam dentro do próprio site. Só as fontes de letra vêm do Google Fonts.',
      'A security policy (CSP) limits where the site loads code from and which services it can send data to: only those listed below. There are no ads, trackers or analytics, and the libraries live inside the site. Only the typefaces come from Google Fonts.',
      'Una política de seguridad (CSP) limita de dónde carga código el sitio y a qué servicios puede enviar datos: solo los listados abajo. No hay anuncios, rastreadores ni estadísticas, y las bibliotecas están dentro del propio sitio. Solo las tipografías vienen de Google Fonts.'
    ],
    'sec.4.t': ['Como criar chaves mais seguras', 'How to create safer keys', 'Cómo crear claves más seguras'],
    'sec.4.b': [
      'Crie uma chave só para este site e nunca reaproveite a de outro projeto. No Claude (Anthropic), defina um limite de gasto mensal. Na chave do YouTube (Google), restrinja a “Referenciadores HTTP” com ltandrade.github.io e só à API do YouTube. Se desconfiar de vazamento, apague a chave no painel do serviço e crie outra.',
      'Create a key just for this site and never reuse one from another project. On Claude (Anthropic), set a monthly spending limit. On the YouTube (Google) key, restrict it to “HTTP referrers” with ltandrade.github.io and to the YouTube API only. If you suspect a leak, delete the key in the service’s dashboard and create another.',
      'Crea una clave solo para este sitio y nunca reutilices la de otro proyecto. En Claude (Anthropic), fija un límite de gasto mensual. En la clave de YouTube (Google), restríngela a “Referentes HTTP” con ltandrade.github.io y solo a la API de YouTube. Si sospechas una fuga, borra la clave en el panel del servicio y crea otra.'
    ],
    'sec.5.t': ['Quem recebe o quê', 'Who gets what', 'Quién recibe qué'],
    'sec.5.b': [
      'O que você digita vai para as IAs ligadas (para escreverem os termos de busca). Os termos de busca vão para Film-Grab, TMDB, Giphy, Tenor, Dailymotion e YouTube, conforme a aba. Nenhuma imagem sua é enviada. Fixados, itens que você adiciona e preferências ficam só neste navegador.',
      'What you type goes to the AIs you turned on (to write the search terms). Search terms go to Film-Grab, TMDB, Giphy, Tenor, Dailymotion and YouTube, depending on the tab. None of your images is sent. Pins, items you add and preferences stay in this browser only.',
      'Lo que escribes va a las IAs activadas (para escribir los términos de búsqueda). Los términos de búsqueda van a Film-Grab, TMDB, Giphy, Tenor, Dailymotion y YouTube, según la pestaña. No se envía ninguna imagen tuya. Fijados, ítems que añades y preferencias se quedan solo en este navegador.'
    ],
    'sec.6.t': ['Limites que você deve conhecer', 'Limits you should know', 'Límites que debes conocer'],
    'sec.6.b': [
      'Qualquer chave guardada por um site no navegador pode ser lida por quem usa o seu computador e por extensões instaladas nele. Não use chaves pagas em computadores públicos ou compartilhados e apague as chaves ao terminar.',
      'Any key a website keeps in the browser can be read by whoever uses your computer and by extensions installed on it. Do not use paid keys on public or shared computers, and erase the keys when you finish.',
      'Cualquier clave que un sitio guarda en el navegador puede ser leída por quien use tu ordenador y por las extensiones instaladas. No uses claves de pago en ordenadores públicos o compartidos y borra las claves al terminar.'
    ],
    'sec.7.t': ['Direitos autorais', 'Copyright', 'Derechos de autor'],
    'sec.7.b': [
      'Frames, GIFs e vídeos pertencem aos estúdios e autores. Use como estudo e referência; para uso comercial, procure a licença. As IAs só escrevem termos de busca e nomes de filmes: nenhuma imagem aqui é gerada por IA.',
      'Frames, GIFs and videos belong to the studios and authors. Use them for study and reference; for commercial use, look for the license. The AIs only write search terms and film names: no image here is AI-generated.',
      'Los frames, GIFs y vídeos pertenecen a los estudios y autores. Úsalos para estudio y referencia; para uso comercial, busca la licencia. Las IAs solo escriben términos de búsqueda y nombres de películas: ninguna imagen aquí es generada por IA.'
    ],
    'sec.hosts': ['Serviços permitidos pela política de segurança:', 'Services allowed by the security policy:', 'Servicios permitidos por la política de seguridad:'],
    'sec.status': ['Estado das chaves', 'Key status', 'Estado de las claves'],
    'sec.stored.session': ['guardadas só nesta aba', 'kept in this tab only', 'guardadas solo en esta pestaña'],
    'sec.stored.local': ['guardadas neste navegador', 'kept in this browser', 'guardadas en este navegador'],
    'sec.stored.none': ['nenhuma chave guardada', 'no key stored', 'ninguna clave guardada'],
    'sec.remember': ['Lembrar as chaves neste navegador', 'Remember keys in this browser', 'Recordar las claves en este navegador'],
    'sec.remember.t': ['Desligado: as chaves somem ao fechar a aba', 'Off: keys vanish when you close the tab', 'Desactivado: las claves desaparecen al cerrar la pestaña'],
    'sec.erase.keys': ['Apagar chaves', 'Erase keys', 'Borrar claves'],
    'sec.erase.all': ['Apagar tudo e recarregar', 'Erase everything and reload', 'Borrar todo y recargar'],
    'sec.confirm': ['Clique de novo para confirmar', 'Click again to confirm', 'Haz clic otra vez para confirmar'],

    'foot.before': ['Referências, não ', 'References, not ', 'Referencias, no '],
    'foot.accent': ['decalques', 'tracings', 'calcos'],
    'foot.text': [
      'Cenas de filmes vêm de serviços abertos e cada cartão mostra a fonte e a licença. As imagens pertencem aos estúdios: use como referência e estudo. As IAs só escrevem termos de busca e nomes de filmes: nenhuma imagem aqui é gerada por IA.',
      'Film scenes come from open services and each card shows the source and license. The images belong to the studios: use them for reference and study. The AIs only write search terms and film names: no image here is AI-generated.',
      'Las escenas de películas vienen de servicios abiertos y cada tarjeta muestra la fuente y la licencia. Las imágenes pertenecen a los estudios: úsalas como referencia y estudio. Las IAs solo escriben términos de búsqueda y nombres de películas: ninguna imagen aquí es generada por IA.'
    ],
    'foot.tmdb': [
      'Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.',
      'This product uses the TMDB API but is not endorsed or certified by TMDB.',
      'Este producto usa la API de TMDB, pero no está respaldado ni certificado por TMDB.'
    ],
    'foot.by': ['Criado por', 'Created by', 'Creado por'],
    'lic.film': ['frame de filme · direitos do estúdio', 'film frame · studio rights', 'frame de película · derechos del estudio']
  };

  FS.t = function (key, vars) {
    var row = U[key];
    var idx = FS.lang === 'en' ? 1 : FS.lang === 'es' ? 2 : 0;
    var s = row ? (row[idx] || row[0]) : key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); });
    return s;
  };
  FS.UI = U;

  /* ---------- nomes dos filtros: 'grupo' -> [[en nome, es nome], [en dica, es dica]] (o português fica em data.js) ---------- */
  var G = {
    shot: [['Shot', 'Plano'], ['Framing size', 'Tamaño del encuadre']],
    angle: [['Angle', 'Ángulo'], ['Camera position', 'Posición de la cámara']],
    lens: [['Lens and focus', 'Lente y foco'], ['Lens effects that stay in a still image', 'Efectos de lente que se quedan en la imagen fija']],
    move: [['Camera movement', 'Movimiento de cámara'], ['How the camera moves', 'Cómo se mueve la cámara']],
    cut: [['Transition effect', 'Efecto de transición'], ['How one shot turns into another', 'Cómo un plano pasa a otro']],
    tone: [['Tone', 'Tonalidad'], ['Color and mood', 'Color y atmósfera']],
    people: [['Number of people', 'Número de personas'], ['How many people appear', 'Cuántas personas aparecen']],
    action: [['Situation / action', 'Situación / acción'], ['What is happening', 'Qué está pasando']]
  };
  var L = {
    'shot.xws': ['Extreme wide shot', 'Gran plano general'], 'shot.ws': ['Wide shot', 'Plano general'], 'shot.fs': ['Full shot', 'Plano entero'],
    'shot.cs': ['Cowboy shot', 'Plano americano'], 'shot.ms': ['Medium shot', 'Plano medio'], 'shot.cu': ['Close-up', 'Primer plano'],
    'shot.ecu': ['Extreme close-up', 'Plano detalle'], 'shot.ots': ['Over the shoulder', 'Sobre el hombro'], 'shot.pov': ['Point of view (POV)', 'Cámara subjetiva (POV)'],
    'angle.eye': ['Eye level', 'Nivel de los ojos'], 'angle.low': ['Low angle', 'Contrapicado'], 'angle.high': ['High angle', 'Picado'],
    'angle.bird': ['Aerial / overhead', 'Aéreo / cenital'], 'angle.worm': ['Ground level (worm’s eye)', 'A ras del suelo'], 'angle.dutch': ['Dutch angle', 'Ángulo holandés'],
    'lens.bokeh': ['Bokeh / shallow focus', 'Bokeh / foco corto'], 'lens.deep': ['Deep focus', 'Foco profundo'], 'lens.flare': ['Lens flare', 'Lens flare'],
    'lens.silh': ['Silhouette / backlight', 'Silueta / contraluz'], 'lens.soft': ['Soft focus / haze', 'Foco suave / bruma'],
    'move.dolly': ['Dolly in / out', 'Dolly in / out'], 'move.push': ['Push-in', 'Push-in (acercamiento)'], 'move.dzoom': ['Dolly zoom', 'Dolly zoom'],
    'move.track': ['Tracking (following)', 'Tracking (siguiendo)'], 'move.steadi': ['Steadicam', 'Steadicam'], 'move.long': ['Long take (one shot)', 'Plano secuencia'],
    'move.crane': ['Crane', 'Grúa / crane'], 'move.orbit': ['Orbit 360°', 'Órbita 360°'], 'move.pan': ['Pan', 'Pan (panorámica)'], 'move.tilt': ['Tilt', 'Tilt (vertical)'],
    'move.whip': ['Whip pan', 'Whip pan'], 'move.zoom': ['Zoom / crash zoom', 'Zoom / crash zoom'], 'move.rack': ['Rack focus', 'Rack focus'],
    'move.hand': ['Handheld', 'Cámara en mano'], 'move.aerial': ['Aerial / drone', 'Aéreo / dron'],
    'cut.match': ['Match cut', 'Match cut'], 'cut.jump': ['Jump cut', 'Jump cut'], 'cut.smash': ['Smash cut', 'Smash cut'],
    'cut.whipt': ['Whip pan transition', 'Transición whip pan'], 'cut.zoomt': ['Zoom transition', 'Transición de zoom'],
    'cut.dissolve': ['Dissolve / double exposure', 'Fundido encadenado'], 'cut.fade': ['Fade to black', 'Fundido a negro'], 'cut.iris': ['Iris (opens and closes)', 'Iris (abre y cierra)'],
    'cut.wipe': ['Wipe', 'Wipe (cortinilla)'], 'cut.split': ['Split screen', 'Pantalla dividida'], 'cut.cross': ['Parallel editing', 'Montaje paralelo'],
    'cut.flash': ['Flash / flash frame', 'Flash / flash frame'], 'cut.glitch': ['Glitch', 'Glitch'], 'cut.leak': ['Light leak', 'Light leak'],
    'cut.spin': ['Spin', 'Giro / spin'], 'cut.hidden': ['Hidden (invisible) cut', 'Corte oculto'],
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
  FS.itemLabel = function (groupId, it) { var p = !it.custom && L[groupId + '.' + it.id]; return p ? pick(p, it.label) : it.label; };
  FS.cropLabel = function (c) { return c.id === 'orig' ? FS.t('crop.orig') : c.label; };
  FS.sourceLabel = function (def) { return def.label; };

  /* ---------- palavras extras que preenchem os filtros (espanhol; inglês já está em kw) ---------- */
  FS.KW_EXTRA = {
    'shot.xws': ['gran plano general'], 'shot.ws': ['plano general', 'plano abierto'], 'shot.fs': ['plano entero', 'cuerpo entero'], 'shot.cs': ['plano americano'],
    'shot.ms': ['plano medio'], 'shot.cu': ['primer plano'], 'shot.ecu': ['plano detalle'], 'shot.ots': ['sobre el hombro'], 'shot.pov': ['camara subjetiva', 'punto de vista'],
    'angle.eye': ['nivel de los ojos'], 'angle.low': ['contrapicado', 'angulo bajo'], 'angle.high': ['picado', 'angulo alto'], 'angle.bird': ['cenital', 'aereo'],
    'angle.worm': ['a ras del suelo'], 'angle.dutch': ['angulo holandes', 'inclinado'],
    'lens.bokeh': ['foco corto', 'desenfoque'], 'lens.deep': ['foco profundo'], 'lens.flare': ['destello'], 'lens.silh': ['silueta', 'contraluz'], 'lens.soft': ['foco suave', 'niebla', 'bruma', 'humo'],
    'move.dolly': ['travelling'], 'move.push': ['acercamiento', 'acercandose'], 'move.track': ['siguiendo'], 'move.steadi': ['estabilizador'],
    'move.long': ['plano secuencia', 'sin cortes'], 'move.crane': ['grua'], 'move.orbit': ['orbita'], 'move.pan': ['panoramica', 'panoramica horizontal'], 'move.tilt': ['panoramica vertical'],
    'move.whip': ['panoramica rapida'], 'move.zoom': ['zoom rapido'], 'move.rack': ['cambio de foco', 'foco selectivo'], 'move.hand': ['camara en mano', 'en mano'],
    'move.aerial': ['dron', 'helicoptero'],
    'cut.match': ['corte por semejanza'], 'cut.jump': ['corte brusco'], 'cut.smash': ['corte abrupto'], 'cut.whipt': ['transicion whip'], 'cut.zoomt': ['transicion de zoom'],
    'cut.dissolve': ['fundido', 'fundido encadenado', 'doble exposicion'], 'cut.fade': ['fundido a negro'], 'cut.iris': ['iris'], 'cut.wipe': ['cortinilla'],
    'cut.split': ['pantalla dividida'], 'cut.cross': ['montaje paralelo'], 'cut.flash': ['flash'], 'cut.glitch': ['falla digital'], 'cut.leak': ['fuga de luz'],
    'cut.spin': ['giro', 'rotacion'], 'cut.hidden': ['corte oculto', 'corte invisible'],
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
    out.push(it.label);
    if (it.en) out.push(it.en);
    if (!it.custom) {
      var p = L[groupId + '.' + it.id];
      if (p) out.push(p[0], p[1]);
      (FS.KW_EXTRA[groupId + '.' + it.id] || []).forEach(function (k) { out.push(k); });
    }
    return out;
  };

  if (typeof document !== 'undefined') document.documentElement.lang = FS.lang === 'pt' ? 'pt-BR' : FS.lang;
})();
