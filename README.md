# Find-Scene

Busca de referências de **planos, ângulos, movimentos de câmera e transições** (cortes). IAs públicas entendem o seu pedido e pesquisam por você em bancos gratuitos de **fotos, GIFs e vídeos**. Fixe o que gostar e baixe direto da fonte.

Nenhuma imagem é gerada: a IA só interpreta o pedido e devolve termos de busca. As imagens vêm sempre dos bancos abertos, com autor e licença em cada cartão.

Site estático: HTML + CSS + JS, sem build e sem servidor próprio. Funciona no GitHub Pages e também abrindo o `index.html` direto no navegador.

## O que dá para fazer

- **Idiomas:** interface e busca por palavras-chave em **português, inglês e espanhol** (botões PT / EN / ES no topo). A escolha fica salva.
- **Filtros:** plano, ângulo, movimento/efeito de câmera (whip pan, dolly zoom, rack focus…), corte/transição (match cut, jump cut, dissolve…), tonalidade, número de pessoas e tipo de ação.
- **Texto livre:** escreva "close contra-plongée neon" (ou "close-up low angle neon", ou "primer plano contrapicado neón") e os filtros se ligam sozinhos.
- **Várias IAs públicas em paralelo:** cada uma lê o pedido e devolve filtros, termos de foto, termos de GIF/vídeo e filmes de referência. As respostas são combinadas (voto por maioria nos filtros, termos intercalados). O painel **"O que as IAs entenderam"** mostra o que cada IA devolveu e se falhou.
- **Fotos, GIFs e vídeos:** os resultados trazem selo GIF / VÍDEO / FILME. GIFs e vídeos têm **prévia** ao passar o mouse ou no botão "▶ Prévia".
- **Corte (proporção):** recorta as miniaturas na tela em Original, 16:9, 1.85:1, 2.39:1 ou 4:3. "Só horizontais" vem ligado por padrão.
- **Pin:** "✦ Fixar" guarda no seu navegador (aba *Fixados*), com exportação em JSON.
- **Baixar:** tenta o arquivo original do servidor da fonte; se bloquear, tenta a versão reduzida e, por fim, oferece o link para abrir e salvar.

## IAs públicas

| IA | Chave | Observações |
| --- | --- | --- |
| Pollinations (texto) | não | Ligada por padrão. Uma chamada a cada 30 s no máximo; entre uma e outra o app mostra "aguardando" e segue com as outras IAs. |
| LLM7 | não | Ligada por padrão. Acesso anônimo e nome do modelo **não foram verificados**. |
| Puter | não, pede login | Desligada por padrão. Carrega `js.puter.com` só se você ligar. |
| Claude (Anthropic) | **paga**, chave da API | Chave em console.anthropic.com/settings/keys. Cobra por uso (cada busca usa poucos tokens). A assinatura do Claude.ai **não** serve como chave. Crie uma chave só para este site e defina um limite de gasto. Modelo padrão `claude-haiku-5-5`, editável. Tem prioridade no desempate entre as IAs. |
| Google Gemini | chave gratuita | Chave em aistudio.google.com. Modelo editável. |
| Groq | chave gratuita | Chave em console.groq.com. Modelo editável. |
| OpenRouter | chave gratuita | Modelos `:free`. Modelo editável. |

Os nomes de modelo mudam com frequência: o campo "modelo" de cada IA é editável. Se uma IA falhar, a busca continua com as outras e com os filtros locais.

## Fontes de busca

| Fonte | Tipo | Chave |
| --- | --- | --- |
| Openverse | fotos | não |
| Wikimedia Commons | fotos | não |
| Internet Archive | quadros de filmes de domínio público | não |
| Openverse GIFs | GIFs | não |
| Commons vídeos | vídeos | não |
| Pexels, Pixabay | fotos | chave gratuita (opcional) |
| Pexels vídeos, Pixabay vídeos | vídeos | chave gratuita (opcional) |
| Giphy, Tenor | GIFs | chave gratuita (opcional) |

As chaves ficam só no `localStorage` do seu navegador e são enviadas apenas ao próprio serviço. Clicar numa IA ou fonte que precisa de chave abre o painel "Chaves opcionais".

> Bancos abertos quase não têm quadros de filmes recentes (direitos autorais). Para isso, o painel traz os filmes sugeridos pelas IAs com atalhos para Film-Grab e Google, e a barra "Procurar também em" abre Film-Grab, Giphy, Tenor, YouTube, Vimeo, Pinterest, Tumblr e Google já com a busca. Confira a licença antes de usar em trabalho comercial.

## Como a busca fica melhor com poucos resultados

Os bancos abertos casam palavras literalmente e têm poucas etiquetas. Por isso as IAs são instruídas a escrever termos curtos (1 a 3 palavras), do mais específico ao mais amplo. Se um termo rende menos de 3 resultados, a busca passa direto para o termo mais curto que sobrou, até juntar uns 8 resultados (no máximo 3 chamadas ao Openverse e 4 às demais fontes).

## Limites conhecidos

- As chamadas às APIs públicas dependem do navegador (CORS) e dos limites de uso de cada serviço anônimo. Os testes automáticos usam respostas simuladas; o comportamento ao vivo de cada serviço deve ser conferido ao usar.
- Os filmes sugeridos pelas IAs são sugestões e podem estar errados: confira.
- As IAs entendem melhor termos de cinema em inglês; por isso os termos de busca enviados aos bancos são sempre em inglês, mesmo que você escreva em PT ou ES.

## Rodar localmente

Dá para abrir o `index.html` com duplo clique. Ou:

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
js/data.js        taxonomia, fontes (SOURCES) e IAs (AIS)
js/i18n.js        textos PT/EN/ES, rótulos e palavras-chave por idioma
js/logic.js       interpretar texto, prompt do planejador, combinar planos das IAs, montar buscas
js/net.js         fetch com tempo limite, erros, armazenamento local
js/ai.js          provedores de IA, execução em paralelo, cache de planos
js/sources.js     adaptadores das fontes, download, links externos
js/app.js         interface (React 18 + htm, sem build)
ds/               design system "Portfólio" (tokens.css, bundle.css, bundle.js)
vendor/           React 18, ReactDOM 18 e htm (cópias locais, licença MIT)
test/             testes da lógica e dos adaptadores
```

## Design

Usa o design system **Portfólio**: Space Grotesk, Instrument Serif itálico, Inter e Roboto Mono (Google Fonts), off-white / preto / lima, blocos retos e componentes `Titulo`, `BotaoPill`, `Faixa` e `Selo`.

## Sites de frames e referências (para consultar à parte)

Film-Grab, ShotCafe, Stills Lab, Flim.ai, FrameSet, ShotDeck, Eyecannndy (GIFs de técnicas), Morphic (movimentos de câmera animados).
