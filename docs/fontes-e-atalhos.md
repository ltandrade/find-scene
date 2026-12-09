# Find-Scene: fontes e atalhos externos

Atualizado em 2026-12-09 (versão 2026-12-09e).

## O que há na linha "Procurar também em"
Abas GIFs e Movimentos de câmera:
- **Eyecandy** (eyecannndy.com): abre a página da técnica escolhida. Ex.: Match cut leva a `/technique/match-cut`. Sem técnica escolhida, a aba GIFs abre `/technique/transition` e a aba Movimentos abre a home.
- **Motionographer**: busca por texto (as duas abas). A API é aberta e os posts trazem Vimeo, mas a busca por título é ruidosa, por isso só link.
- **Dribbble** e **Behance**: só aba GIFs. Sem API gratuita e com bloqueio contra robôs, então só link.
- A aba Frames não tem Eyecandy (ele só tem GIFs).

## Decisões
- Só serviços gratuitos. ShotDeck e STASH ficaram de fora por serem pagos.
- Os GIFs do Eyecandy não são exibidos dentro do Find-Scene: o site bloqueia o uso das imagens por outras páginas (hotlink), e isso é respeitado.
- Os slugs do Eyecandy ficam no campo `ey` de cada item em `js/data.js`; os 31 usados foram verificados (HTTP 200).
- Ordem para escolher a página do Eyecandy: na aba Movimentos usa movimento, depois ângulo, depois plano; na aba GIFs usa o tipo de corte.

## Mapa de técnicas (item do catálogo para página do Eyecandy)
- **Movimento:** dolly e push para dolly-shot; dolly zoom para dolly-zoom; track para tracking; pan; tilt; whip para whip-pan; zoom para zoom-in; rack para focal-shift; hand para shaky-cam; aerial; orbit para arc-movement.
- **Corte:** match para match-cut; jump para jump-cut; smash para crash-transition; whip e zoom de transição reaproveitam whip-pan e zoom-in; dissolve para double-exposure; wipe para masking; split para split-screen; flash para flash-cut; glitch para datamosh; spin para camera-roll; hidden para pass-through.
- **Ângulo:** low para low-angle; high para high-angle; bird para overhead; worm para worms-eye; dutch para dutch-angle.
- **Plano:** cu para close-up; ots para over-the-shoulder; ws para wide-shot; pov para first-person-pov.

## Testes e publicação
- `node --test test/logic.test.js`: 53 testes (inclui o dos links externos).
- A cada deploy, trocar a versão `?v=` em todos os arquivos (um teste exige versão única).
- Publicar com `git -c push.negotiate=true push origin main`; o Pages leva de 30 a 60 s.
