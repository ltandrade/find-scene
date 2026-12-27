# Find-Scene

Busca de **cenas de filmes** para referência de storyboard e direção, em três abas:

- **Frames**: quadros de filmes (Film-Grab e TMDB). Filtros: plano, ângulo, lente e foco, tonalidade, número de pessoas e situação. Sem movimento de câmera, porque o quadro é parado.
- **GIFs**: efeitos de **transição** (match cut, whip pan, fade, iris, wipe…) em GIFs do Giphy e Tenor e em clipes de até 30 s do Dailymotion.
- **Movimentos de câmera**: **vídeos** de cenas com dolly zoom, plano-sequência, steadicam, grua, órbita… (Dailymotion e YouTube).

IAs públicas só **leem o pedido e escrevem termos de busca e nomes de filmes**; nenhuma imagem é gerada. Cada cartão mostra a fonte, o crédito e a licença. Fixe o que gostar e baixe direto da fonte.

Site estático: HTML + CSS + JS, sem build e sem servidor próprio. Funciona no GitHub Pages e abrindo o `index.html` direto no navegador.

## O que dá para fazer

- **Idiomas:** interface e palavras-chave em **português, inglês e espanhol** (PT / EN / ES no topo).
- **Filtros por aba** e **texto livre**: "close contra-plongée neon" liga os filtros sozinho.
- **+ Adicionar:** em cada grupo (movimento de câmera, transição, plano, tom, situação…) você cria o seu item com um nome e, se quiser, o termo em inglês usado na busca. Fica salvo no navegador e pode ser removido pelo ×.
- **Várias IAs em paralelo**, com o painel "O que as IAs entenderam".
- **Corte (proporção)** das miniaturas: Original, 16:9, 1.85:1, 2.39:1, 4:3. "Só horizontais" vem ligado.
- **Fixar** (aba *Fixados*, com filtro Frames / GIFs / Vídeos e exportação em JSON) e **baixar** direto da fonte.
- **Vídeos do Dailymotion e do YouTube** abrem no player deles (dentro do site). Esses vídeos **não têm download**: o botão "Fonte" leva à página.

## Fontes

| Aba | Fonte | Chave |
| --- | --- | --- |
| Frames | Film-Grab (lista própria de 216 filmes + busca do site) | não |
| Frames | TMDB (quadros e cartazes sem texto) | chave grátis |
| GIFs | Giphy, Tenor | chave grátis |
| GIFs | Dailymotion, clipes de até 30 s | não |
| Movimentos | Dailymotion | não |
| Movimentos | YouTube | chave grátis |

Nos vídeos, o título precisa citar a técnica ("dolly zoom"), para não vir vídeo qualquer. Os atalhos "Procurar também em" abrem sites sem API aberta já com a busca: Movie-Screencaps, Shot.Cafe, Pinterest, Google, Reddit, Vimeo e, nas abas GIFs e Movimentos, **Eyecandy**, **Motionographer**, **Dribbble** e **Behance**. Só entram serviços gratuitos.

**Eyecandy** (eyecannndy.com, mais de 5.000 GIFs de técnicas de cinema, de Jacobi) é o primeiro atalho das abas GIFs e Movimentos e abre a página da técnica escolhida (match cut, whip pan, dolly zoom, ângulo baixo...). Ele não está embutido nos resultados porque o site não libera os GIFs para outras páginas, e o Find-Scene respeita isso. Motionographer tem uma API aberta, mas os títulos dos artigos quase nunca citam a técnica e a busca traria resultado errado; Dribbble e Behance não têm API gratuita. Por isso os três também entram como atalho.

> O Film-Grab não descreve cada quadro. Tonalidade, situação e número de pessoas escolhem **quais filmes** mostrar (lista própria e etiquetas do site); plano e ângulo ajudam a escolher o filme, mas não filtram quadro a quadro.
>
> Quadros, GIFs e vídeos pertencem aos estúdios e autores: use como estudo e referência. Para uso comercial, procure a licença.

## IAs públicas

| IA | Chave | Observações |
| --- | --- | --- |
| Pollinations | não | Ligada. Uma chamada a cada 30 s no máximo. |
| LLM7 | não | Ligada. |
| Puter | pede login | Desligada. Carrega `js.puter.com` só se ligar. |
| Claude (Anthropic) | **paga** | Chave em console.anthropic.com. Defina um limite de gasto. Modelo padrão `claude-haiku-5-5`, editável. |
| DeepSeek | **paga** | Chave em platform.deepseek.com, com saldo pré-pago. Modelo padrão `deepseek-flash`, editável. O modo "thinking" fica desligado. |
| Google Gemini, Groq, OpenRouter | grátis | Modelo editável. |
| Mistral | grátis | Chave em console.mistral.ai (modo gratuito, sem cartão). Modelo padrão `mistral-small-latest`, editável. No modo gratuito a Mistral pode usar os pedidos para treinar os modelos. |

## Segurança e privacidade

A página do site tem uma seção "Segurança e privacidade" com o mesmo conteúdo, nos três idiomas. Em resumo:

- **Sem servidor nosso.** As chaves vão só do seu navegador para o serviço a que pertencem, por HTTPS.
- **Chaves só na aba** (`sessionStorage`) por padrão: somem ao fechar a aba. "Lembrar as chaves neste navegador" move para o `localStorage`. As chaves guardadas por versões antigas, em texto aberto, são movidas e apagadas na primeira visita.
- **"Apagar chaves"** e **"Apagar tudo e recarregar"** (chaves, fixados, itens seus, preferências).
- **Política de segurança (CSP)** no `index.html`: scripts só do próprio site (e `js.puter.com`, se o Puter for ligado), sem `unsafe-inline` nem `eval`, e conexões só com os serviços listados. Sem anúncios, rastreadores ou estatísticas.
- Links e players só aceitam `https`; o player só abre endereços do Dailymotion e do YouTube (modo `nocookie`).
- Limites: qualquer chave no navegador pode ser lida por extensões e por quem usa o computador. Use chaves só deste site, com limite de gasto, e restrinja a chave do YouTube ao site (`ltandrade.github.io`).

Os testes (`test/logic.test.js`) conferem a CSP, o armazenamento das chaves, a migração, a limpeza e que a chave nunca vai na URL das IAs.

## Limites conhecidos

- As APIs públicas dependem do navegador (CORS) e dos limites de cada serviço. Os testes usam respostas simuladas; confira ao vivo.
- O Film-Grab recusa rajadas: o site faz um pedido por vez, com pausa. A primeira busca de Frames leva alguns segundos.
- Filmes sugeridos pelas IAs podem estar errados: confira.
- Os termos de busca vão em inglês, mesmo que você escreva em PT ou ES.

## Rodar localmente

```bash
python3 -m http.server 8000   # ou abra o index.html
node --test test/logic.test.js
```

## Publicar no GitHub Pages

Settings → Pages → *Deploy from a branch* → `main` / `/ (root)`. Ao mudar arquivos, troque o `?v=` em `index.html`.

## Design

O visual segue o design system **Portfólio**, o sistema do portfólio de direção de arte & motion. Princípios: blocos retos e cor chapada, sem sombra nem gradiente; pílula só no botão; lima marca a ação; títulos em Space Grotesk com uma palavra de destaque em Instrument Serif itálico; mono em caixa-alta para informação.

| O que | Onde |
| --- | --- |
| **Tokens**: cores, fontes, tamanhos de texto, margem, gutter, raio | `ds/tokens.css`. Variáveis CSS (`--base-preto`, `--acento-lima`, `--font-display`, `--margem`…) e classes de texto (`.display-l`, `.texto-m`, `.label-m`…) |
| **Componentes**: `Titulo`, `BotaoPill`, `ClienteLogo`, `Selo`, `Faixa`, `ProjetoItem` | `ds/bundle.js` (expõe `window.Portfolio`) e `ds/bundle.css` |
| **Estilos do app** (prefixo `fs-`) | `css/app.css`, escrito com as variáveis do sistema (`var(--…)`) |
| **Fontes** | Google Fonts (Space Grotesk, Instrument Serif, Inter, Roboto Mono), carregadas por `ds/bundle.css` |
| **Design original** | Arquivo `Portfolio_Wireframe_Site_e_Slides_v2`, de onde o sistema foi extraído |

Paleta: preto `#1f1d1e`, off-white `#f4f2ed`, lima `#d7df22`, laranja `#f15831`, roxo `#665faa`; `#dad8d4` e `#b4b2af` para placeholder e linhas.

Ordem no `index.html`: `ds/tokens.css` → `ds/bundle.css` → `css/app.css`. Os arquivos de `ds/` são cópias dos arquivos do sistema (`tokens.css`, `components/bundle.css`, `components/bundle.js`). Para mudar cor, fonte ou espaçamento, mude no sistema e copie de novo para `ds/`; o `css/app.css` só usa as variáveis.

### Visual "Mesa"

Por cima do sistema Portfólio entra a folha `css/mesa.css`, carregada por último: um desktop retrô em duas cores (`#1F1D1E` e `#F4F2ED`), com fundo pontilhado, janelas de borda de 2 px e sombra dura, barra de título invertida, Pixelify Sans nos rótulos e Archivo nos textos. Ela só muda a aparência; tirar o `<link>` do `index.html` devolve o visual anterior. As duas fontes vêm do Google Fonts, já permitido pela política de segurança.

## Estrutura

```
index.html        página e política de segurança (CSP)
css/app.css       estilos do app (usam as variáveis do design system)
js/data.js        abas, filtros, fontes e IAs
js/catalog.js     216 filmes com id do Film-Grab e etiquetas
js/i18n.js        textos PT/EN/ES
js/logic.js       texto -> filtros, escolha de filmes, plano das IAs, leitura do HTML do Film-Grab
js/net.js         fetch com limite de tempo, fila do Film-Grab, armazenamento e chaves
js/ai.js          IAs em paralelo, cache de planos
js/sources.js     fontes, download, links externos
js/app.js         interface (React 18 + htm, sem build)
ds/               design system "Portfólio": tokens.css, bundle.css, bundle.js
vendor/           bibliotecas locais (React, ReactDOM, htm)
test/             testes (node:test, sem dependências)
```

Criado por [www.ltandrade.com](https://www.ltandrade.com).
