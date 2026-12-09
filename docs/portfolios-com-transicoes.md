# Auditoria de portfólios: sites com transição/efeito de imagem

Data: 2026-12-09. Origem: bookmarks do autor (200 links; 77 portfólios abertos, 58 analisados na home).
Método: detecção estática na página inicial (bibliotecas de slider/animação, elementos "slide/carousel", imagens com transition/animation CSS, vídeos autoplay). É um indício, não prova: confirme olhando o site.

## Prioridade alta (biblioteca de slider/animação + muitos slides)
- clementpascal.com: Swiper, 239 elementos de slide
- florian-schueppel.com: Swiper, 237 elementos de slide
- carolinetompkins.com: Swiper + fullPage, 77
- nunocorreiaphotography.com: Slick, 201
- chrisandcory.com: Owl Carousel, 168
- zombiestudio.tv: Flickity + 5 vídeos autoplay
- gabrielwickbold.com.br: Flickity + Swiper + Lottie
- vetorzero.com.br: fullPage, 62
- morph-retouch.co.uk: GSAP, 13
- chantalanderson.com: Slick + 6 vídeos autoplay

## Biblioteca presente, poucos slides na home
davehillphoto.com (Slick), bertapfirsich.com (Swiper), timothy-hogan.com (Lenis + vídeo autoplay), artstreiber.com (Slick + GSAP), davidgriffen.com (GSAP + Swiper), manipula.art.br (GreenSock), happyfinish.com (Splide + 2 vídeos autoplay), adhemas.com (Slick), richardfoster.com (Slick), themarmalade.com (Slick), bobwolfenson.com.br (Swiper), technoimage.com.br (Swiper)

## Sem biblioteca, mas imagens animadas por CSS (hover/fade)
constance-victoria.co.uk (60), raulromo.com (59), reneeparkhurst.com (54), firatkara.com (33 + 5 vídeos autoplay), lizmerinoillustration.com (21), themarcus.com (18 + vídeo autoplay), timtadder.com (19), pollyhanrahan.com (13), teaganwhite.com (10), chrispiascik.com, px-group.de

## Só lightbox ou nada detectado
- Só lightbox: shinnoguchiphotography.com, 1quintal.weebly.com
- Nada detectado (23 sites): jimmymarble, manonouimet, oliviabee, ira.earth, lassefloede, caitoppermann, chloenour, linneastephan, belaborsodi, brosmind, hilarymoorephoto, simonsmithphotography, timhillfoodphotographer, kitchenghosts, staudinger-franke, wschupfer, al-murphy, stevesimpson, animared.myportfolio, kaorihf.myportfolio, ricardomacia.co, harbinharrison, jimgoldenstudio (parte pode usar efeitos que só aparecem após interação)

## Não analisados (19)
- Fora do ar ou sem resposta (14): jillmead.co.uk, jrduran.com.br, tommunro.com, marcintyszka.com, juliakuzmenko.com, mirofotografo.com.br, paulovainer.com.br, mauricionahas.com.br, olafhajek.com, becha.me, handsomefrank.com, photoflow.com.br, nutslocomotyva.com, saddingtonbaynes.com
- Hospedagem suspensa ou página parada: vitorugo.com, guipaganini.com.br
- Páginas que carregam tudo por JS (0 imagens na leitura): carlosserrao.com, fedelestudio.com, lightfarm.com.br (vale abrir à mão)

## Fora da lista
Sites que não são portfólios foram retirados: evermotion.org e cgaxis.com (lojas de modelos 3D), greyscalegorilla.com (ferramentas e cursos) e fecohamburger.com.br (site de um restaurante).

## Limites
- Só a home de cada site; efeitos em páginas internas não entram.
- Squarespace sempre acusa "barba" (falso positivo, ignorado) e conta muitos elementos "slide" de layout.
