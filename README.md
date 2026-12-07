# Find-Scene

Busca de referências de **planos, ângulos, movimentos de câmera e transições** (cortes) usando IA pública e bancos de imagens gratuitos. Fixe as imagens que gostar e baixe direto da fonte.

Site estático: HTML + CSS + JS, sem build e sem servidor próprio. Funciona no GitHub Pages.

## O que dá para fazer

- **Filtros:** plano (geral, médio, close…), ângulo (contra-plongée, zenital, holandês…), movimento/efeito de câmera (whip pan, dolly zoom, rack focus, lens flare…), corte/transição (match cut, jump cut, dissolve…), tonalidade, número de pessoas e tipo de ação.
- **Corte (proporção):** recorta as imagens na tela em Original, 16:9, 1.85:1, 2.39:1 ou 4:3. A IA gera já na proporção escolhida.
- **Horizontais primeiro:** "Só horizontais" vem ligado por padrão.
- **Texto livre:** escreva "close contra-plongée neon" e os filtros se ligam sozinhos. Com "IA entende o pedido", uma IA de texto pública traduz o assunto para inglês e completa os filtros.
- **Pin:** "✦ Fixar" guarda a imagem no seu navegador (aba *Fixados*). Dá para exportar a lista em JSON.
- **Baixar:** "↓ Baixar" tenta baixar o arquivo original do próprio servidor. Se o servidor bloquear o download direto, tenta a versão reduzida e, por fim, oferece o link para abrir e salvar.
- **GIFs e loops:** atalhos para buscar a mesma ideia no Giphy, Tenor, Tumblr, Google Imagens e YouTube.

## Fontes de imagem (todas gratuitas)

| Fonte | Chave | Observações |
| --- | --- | --- |
| IA pública (Pollinations) | não | Gera 1 imagem por vez, com intervalo de 45 s entre imagens (limite do serviço gratuito anônimo). Serve bem para transições e cortes, que quase não existem como foto. |
| Openverse | não | Fotos com licença Creative Commons. O serviço anônimo tem limite de uso. |
| Wikimedia Commons | não | Domínio público e CC, inclusive quadros de filmes antigos. |
| Pexels | opcional | Chave gratuita em pexels.com/api. |
| Pixabay | opcional | Chave gratuita em pixabay.com/api/docs. |

As chaves ficam só no `localStorage` do seu navegador e são enviadas apenas ao próprio serviço.

> Os bancos abertos quase não têm quadros de filmes recentes (são protegidos por direitos autorais). Para isso, use os atalhos de GIF/loop e os sites de frames citados abaixo. Cada cartão mostra autor e licença: confira antes de usar em trabalho comercial.

## Rodar localmente

```bash
python3 -m http.server 8000   # ou qualquer servidor estático
# abra http://localhost:8000
```

Testes (sem dependências): `node --test test/logic.test.js`

## Publicar no GitHub Pages

Settings → Pages → *Deploy from a branch* → `main` / `/ (root)`.

## Estrutura

```
index.html        página
css/app.css       estilos do app (só tokens do design system)
js/data.js        taxonomia: planos, ângulos, movimentos, cortes, tons, pessoas, ações, proporções, fontes
js/logic.js       interpretar texto, montar consultas, prompts da IA, tamanhos
js/sources.js     adaptadores das fontes, IA pública, download, armazenamento local
js/app.js         interface (React 18 + htm, sem build)
ds/               design system "Portfólio" (tokens.css, bundle.css, bundle.js)
vendor/           React 18, ReactDOM 18 e htm (cópias locais, licença MIT)
test/             testes da lógica e dos adaptadores
```

## Design

Usa o design system **Portfólio**: Space Grotesk, Instrument Serif itálico, Inter e Roboto Mono (Google Fonts), off-white / preto / lima, blocos retos e componentes `Titulo`, `BotaoPill`, `Faixa` e `Selo`.

## Sites de frames e referências (para consultar à parte)

Film-Grab, ShotCafe, Stills Lab, Flim.ai, FrameSet, ShotDeck, Eyecannndy (GIFs de técnicas), Morphic (movimentos de câmera animados).
