/* Find-Scene — taxonomia de planos, ângulos, movimentos, cortes, tons, pessoas e ações.
 *  label : texto mostrado (PT-BR)
 *  en    : termo usado nas buscas dos bancos de imagens (inglês rende mais resultados)
 *  ai    : descrição mais rica, usada só no prompt da IA (opcional)
 *  kw    : palavras que o usuário pode digitar (PT/EN) para preencher o filtro sozinho
 */
(function () {
  var FS = (window.FindScene = window.FindScene || {});

  FS.GROUPS = [
    { id: 'shot', label: 'Plano', hint: 'Tamanho do enquadramento', items: [
      { id: 'xws', label: 'Grande plano geral', en: 'extreme wide shot', ai: 'extreme wide establishing shot, tiny figures in a vast landscape', kw: ['grande plano geral', 'extreme wide', 'establishing shot', 'plano de estabelecimento'] },
      { id: 'ws', label: 'Plano geral', en: 'wide shot', ai: 'wide shot showing the whole scene and the subject within it', kw: ['plano geral', 'wide shot', 'plano aberto'] },
      { id: 'fs', label: 'Plano inteiro', en: 'full body shot', ai: 'full shot, subject visible from head to toe', kw: ['plano inteiro', 'corpo inteiro', 'full shot', 'full body'] },
      { id: 'cs', label: 'Plano americano', en: 'cowboy shot', ai: 'cowboy shot, medium wide, framed from mid-thigh up', kw: ['plano americano', 'cowboy shot'] },
      { id: 'ms', label: 'Plano médio', en: 'medium shot', ai: 'medium shot, framed from the waist up', kw: ['plano medio', 'medium shot'] },
      { id: 'cu', label: 'Primeiro plano', en: 'close-up', ai: 'close-up shot of the face', kw: ['primeiro plano', 'close up', 'closeup', 'close-up', 'close'] },
      { id: 'ecu', label: 'Plano detalhe', en: 'extreme close-up', ai: 'extreme close-up on a small detail', kw: ['plano detalhe', 'detalhe', 'extreme close', 'macro'] },
      { id: 'ots', label: 'Sobre o ombro', en: 'over the shoulder', ai: 'over-the-shoulder shot, a blurred shoulder in the foreground', kw: ['sobre o ombro', 'over the shoulder', 'ots'] },
      { id: 'pov', label: 'Câmera subjetiva (POV)', en: 'point of view first person', ai: 'point-of-view shot, first person perspective', kw: ['camera subjetiva', 'subjetiva', 'pov', 'ponto de vista'] }
    ] },
    { id: 'angle', label: 'Ângulo', hint: 'Posição da câmera', items: [
      { id: 'eye', label: 'Nível dos olhos', en: 'eye level', ai: 'eye-level camera angle', kw: ['nivel dos olhos', 'eye level'] },
      { id: 'low', label: 'Contra-plongée (de baixo)', en: 'low angle', ai: 'low angle shot looking up at the subject, heroic', kw: ['contra plongee', 'contraplongee', 'de baixo', 'low angle', 'angulo baixo'] },
      { id: 'high', label: 'Plongée (de cima)', en: 'high angle', ai: 'high angle shot looking down at the subject', kw: ['plongee', 'de cima', 'high angle', 'angulo alto'] },
      { id: 'bird', label: 'Aéreo / zenital', en: 'aerial overhead view', ai: "bird's eye view, directly overhead top-down shot", kw: ['zenital', 'aereo', 'bird eye', 'birds eye', 'top down', 'overhead', 'drone'] },
      { id: 'worm', label: 'Rente ao chão', en: 'ground level view', ai: "worm's eye view, camera on the ground looking up", kw: ['rente ao chao', 'worm', 'ao nivel do chao'] },
      { id: 'dutch', label: 'Ângulo holandês', en: 'dutch angle tilted', ai: 'dutch angle, tilted horizon, canted camera', kw: ['holandes', 'dutch', 'inclinado', 'torto'] }
    ] },
    { id: 'move', label: 'Movimento / efeito de câmera', hint: 'Como a câmera se move ou o que ela faz com a imagem', items: [
      { id: 'whip', label: 'Whip pan', en: 'motion blur panning', ai: 'whip pan, heavy horizontal motion blur streaks', kw: ['whip pan', 'whip', 'panoramica rapida', 'swish pan'] },
      { id: 'dzoom', label: 'Dolly zoom', en: 'vertigo effect corridor', ai: 'dolly zoom vertigo effect, background stretching while the subject stays the same size', kw: ['dolly zoom', 'vertigo', 'zolly'] },
      { id: 'rack', label: 'Rack focus', en: 'shallow depth of field foreground blur', ai: 'rack focus, sharp subject with strongly blurred foreground element', kw: ['rack focus', 'troca de foco', 'foco seletivo'] },
      { id: 'dolly', label: 'Dolly in / out', en: 'dolly shot', ai: 'dolly shot, slight perspective compression and depth', kw: ['dolly in', 'dolly out', 'dolly', 'travelling', 'travelling in'] },
      { id: 'track', label: 'Tracking (seguindo)', en: 'tracking shot following', ai: 'tracking shot following the subject from the side, background streaming past', kw: ['tracking', 'seguindo', 'travelling lateral'] },
      { id: 'crane', label: 'Grua / crane', en: 'crane shot', ai: 'crane shot rising over the scene', kw: ['grua', 'crane', 'jib'] },
      { id: 'orbit', label: 'Órbita 360°', en: 'orbit around subject', ai: 'orbit shot circling around the subject, background rotating', kw: ['orbita', 'orbit', '360', 'circular'] },
      { id: 'hand', label: 'Câmera na mão', en: 'handheld camera', ai: 'handheld camera, slightly shaky documentary feel', kw: ['camera na mao', 'handheld', 'na mao'] },
      { id: 'blur', label: 'Motion blur', en: 'motion blur', ai: 'strong motion blur, long exposure feel', kw: ['motion blur', 'borrado', 'longa exposicao'] },
      { id: 'flare', label: 'Lens flare / light leak', en: 'lens flare light leak', ai: 'anamorphic lens flare and warm light leaks across the frame', kw: ['lens flare', 'flare', 'light leak', 'vazamento de luz'] },
      { id: 'bokeh', label: 'Bokeh', en: 'bokeh', ai: 'creamy bokeh, out-of-focus lights in the background', kw: ['bokeh', 'desfoque'] }
    ] },
    { id: 'cut', label: 'Corte / transição', hint: 'Como um plano passa para o outro', items: [
      { id: 'match', label: 'Match cut', en: 'match cut', ai: 'split frame diptych illustrating a match cut: two different scenes sharing the same shape and position in frame', kw: ['match cut', 'corte por semelhanca', 'graphic match'] },
      { id: 'jump', label: 'Jump cut', en: 'jump cut', ai: 'jump cut sequence, same subject repeated in a slightly different position within one frame', kw: ['jump cut', 'corte seco rapido'] },
      { id: 'smash', label: 'Smash cut', en: 'smash cut contrast', ai: 'smash cut, abrupt contrast between a calm scene and a chaotic one split in the same frame', kw: ['smash cut', 'corte abrupto'] },
      { id: 'cross', label: 'Cross-cut (paralela)', en: 'parallel scenes split screen', ai: 'cross-cutting, two simultaneous scenes shown side by side in one frame', kw: ['cross cut', 'cross-cut', 'montagem paralela', 'split screen', 'tela dividida'] },
      { id: 'dissolve', label: 'Fusão / dissolve', en: 'double exposure', ai: 'dissolve transition, double exposure of two scenes blended together', kw: ['fusao', 'dissolve', 'dupla exposicao', 'double exposure', 'crossfade'] },
      { id: 'fade', label: 'Fade to black', en: 'fade to black dark silhouette', ai: 'fade to black, the scene dissolving into darkness', kw: ['fade', 'fade to black', 'escurecer'] },
      { id: 'wipe', label: 'Wipe', en: 'wipe transition', ai: 'wipe transition, a hard edge dividing two scenes in the frame', kw: ['wipe', 'cortina'] }
    ] },
    { id: 'tone', label: 'Tonalidade', hint: 'Cor e atmosfera', items: [
      { id: 'warm', label: 'Quente / dourada', en: 'warm golden hour', ai: 'warm golden tones, golden hour light', kw: ['quente', 'dourada', 'dourado', 'golden hour', 'warm'] },
      { id: 'cool', label: 'Fria / azulada', en: 'cool blue', ai: 'cold blue tones, cool moonlight', kw: ['fria', 'azulada', 'azul', 'cool', 'cold'] },
      { id: 'teal', label: 'Teal & orange', en: 'teal and orange', ai: 'teal and orange cinematic color grade', kw: ['teal and orange', 'teal orange', 'teal & orange', 'teal e laranja'] },
      { id: 'bw', label: 'Preto e branco', en: 'black and white', ai: 'black and white monochrome', kw: ['preto e branco', 'p&b', 'black and white', 'monocromatico'] },
      { id: 'noir', label: 'Noir / alto contraste', en: 'film noir', ai: 'film noir, hard shadows, low key lighting, high contrast', kw: ['noir', 'alto contraste', 'low key'] },
      { id: 'neon', label: 'Neon', en: 'neon night', ai: 'neon lights, night city, magenta and cyan glow', kw: ['neon', 'cyberpunk'] },
      { id: 'pastel', label: 'Pastel', en: 'pastel colors', ai: 'soft pastel color palette', kw: ['pastel'] },
      { id: 'vivid', label: 'Vibrante', en: 'vibrant colorful', ai: 'vibrant saturated colors', kw: ['vibrante', 'colorido', 'saturado', 'vivid'] },
      { id: 'desat', label: 'Dessaturado', en: 'muted desaturated', ai: 'muted desaturated color palette, grey tones', kw: ['dessaturado', 'desbotado', 'muted', 'desaturated'] },
      { id: 'vintage', label: 'Vintage / sépia', en: 'vintage sepia', ai: 'vintage sepia tones, aged film look', kw: ['vintage', 'sepia', 'antigo', 'retro'] }
    ] },
    { id: 'people', label: 'Número de pessoas', hint: 'Quantas pessoas aparecem', items: [
      { id: 'p0', label: 'Ninguém', en: 'empty scene', ai: 'no people, empty scene', kw: ['ninguem', 'sem pessoas', 'vazio', 'vazia', 'no people'] },
      { id: 'p1', label: 'Uma pessoa', en: 'single person', ai: 'one person alone in the frame', kw: ['uma pessoa', 'sozinho', 'sozinha', 'solo', 'one person'] },
      { id: 'p2', label: 'Duas pessoas', en: 'two people', ai: 'two people in the frame', kw: ['duas pessoas', 'casal', 'dupla', 'two people', 'couple'] },
      { id: 'p3', label: 'Grupo (3–5)', en: 'group of people', ai: 'a small group of four people', kw: ['grupo', 'tres pessoas', 'quatro pessoas', 'group'] },
      { id: 'crowd', label: 'Multidão', en: 'crowd', ai: 'a large crowd of people', kw: ['multidao', 'crowd', 'muita gente'] }
    ] },
    { id: 'action', label: 'Tipo de ação', hint: 'O que está acontecendo', items: [
      { id: 'walk', label: 'Andando', en: 'walking', ai: 'a person walking', kw: ['andando', 'caminhando', 'walking'] },
      { id: 'run', label: 'Correndo', en: 'running', ai: 'a person running', kw: ['correndo', 'running'] },
      { id: 'chase', label: 'Perseguição', en: 'chase', ai: 'a chase scene, someone fleeing', kw: ['perseguicao', 'fugindo', 'chase'] },
      { id: 'fight', label: 'Luta', en: 'fighting martial arts', ai: 'a fight scene', kw: ['luta', 'briga', 'lutando', 'fight', 'fighting'] },
      { id: 'talk', label: 'Conversando', en: 'talking conversation', ai: 'two people talking, dialogue scene', kw: ['conversando', 'conversa', 'dialogo', 'talking'] },
      { id: 'drive', label: 'Dirigindo', en: 'driving car', ai: 'a person driving a car', kw: ['dirigindo', 'carro', 'driving'] },
      { id: 'dance', label: 'Dançando', en: 'dancing', ai: 'a person dancing', kw: ['dancando', 'danca', 'dancing'] },
      { id: 'look', label: 'Contemplando', en: 'looking into the distance', ai: 'a person gazing into the distance, contemplative', kw: ['contemplando', 'olhando', 'pensativo', 'pensativa', 'contemplative'] },
      { id: 'sit', label: 'Sentado / esperando', en: 'sitting waiting', ai: 'a person sitting and waiting', kw: ['sentado', 'sentada', 'esperando', 'sitting', 'waiting'] },
      { id: 'hug', label: 'Abraço / beijo', en: 'embrace hug kiss', ai: 'an embrace between two people', kw: ['abraco', 'beijo', 'abracando', 'hug', 'kiss'] },
      { id: 'jump', label: 'Pulando / salto', en: 'jumping', ai: 'a person jumping in mid-air', kw: ['pulando', 'salto', 'jumping'] },
      { id: 'work', label: 'Trabalhando', en: 'working', ai: 'a person working with their hands', kw: ['trabalhando', 'working'] }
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
    { id: 'ia', label: 'IA pública', sub: 'Pollinations · gera 1 imagem por vez', needsKey: false },
    { id: 'openverse', label: 'Openverse', sub: 'fotos com licença aberta', needsKey: false },
    { id: 'commons', label: 'Wikimedia Commons', sub: 'domínio público e CC', needsKey: false },
    { id: 'pexels', label: 'Pexels', sub: 'precisa de chave grátis', needsKey: true, keyUrl: 'https://www.pexels.com/api/' },
    { id: 'pixabay', label: 'Pixabay', sub: 'precisa de chave grátis', needsKey: true, keyUrl: 'https://pixabay.com/api/docs/' }
  ];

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
