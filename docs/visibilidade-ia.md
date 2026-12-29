# AGS nas buscas por IA: medição e plano

Medido em 29/12/2026. Repetir as mesmas perguntas 30 e 60 dias depois de publicar.

## Como estamos hoje

| Pergunta (Google AI Mode, em inglês, EUA) | AGS aparece? | Quem ganha e por quê |
|---|---|---|
| best quartz countertop fabricator in Duluth GA | Sim, 5º, "smaller review count" | Quartz Depot (643 avaliações), Legacy (485) |
| who should I hire for granite countertops and custom cabinets in Johns Creek GA | Sim, 4º, "third comparison" | Georgia Cabinet Co (70) |
| best countertop fabricator Suwanee GA fast turnaround | **Sim, 2º**, citando nossa página de Suwanee e o prazo de 5 dias | Top Tops (29) |
| quartz countertops near me Alpharetta factory direct installed price | **Não** | Quem publica preço: 29.95 Quartz, Prime Cabinet Store |
| Is AGS Stones and Cabinets a good company? | "Early signs are positive", "only 7 reviews", "flat rates aren't available" | |

ChatGPT e Perplexity exigiram login e o Gemini não mostrou a resposta. Rode as mesmas perguntas logado nas suas contas.

O que isso ensina:
1. Fato específico na página da cidade vence empresa com mais avaliações (Suwanee).
2. Sem preço publicado, a AGS não entra nas perguntas de preço.
3. O limite de hoje são as 7 avaliações. Site nenhum resolve isso sozinho.

## O que só você ou o dono pode fazer, em ordem de efeito

### 1. Avaliações no Google
Mande `https://www.agsstonefabricators.com/review` (depois de publicar) a cada cliente, no dia da instalação. O link abre direto a tela de avaliação.

> Hi [name], thank you for choosing AGS for your [kitchen countertops]. If you have a minute, would you share how it went on Google? It helps to mention what we made, the city and how the timing worked out. https://www.agsstonefabricators.com/review

- Peça a todos, não só a quem gostou. Não ofereça desconto em troca. As duas coisas violam regras do Google.
- Funcionário, dono, parente ou quem faz o marketing não pode avaliar. Se alguma das 7 for assim, retire.
- Responda todas citando serviço e cidade.
- Ritmo constante vale mais que 30 em um dia. Meta: passar de 25 em 60 dias.

### 2. Ficha do Google
- Categoria principal hoje: Countertop contractor. Acrescente: Countertop store, Cabinet maker, Kitchen remodeler, Bathroom remodeler, Granite supplier, se corresponderem ao que a loja faz.
- Em Serviços, cadastre cada pedra com a faixa de `/countertop-prices`.
- Confira o sábado: a ficha diz fechado, e o site agora diz o mesmo. Se vocês abrem, mude na ficha e em `lib/business.ts`.
- Marque o horário de feriado (31/12 e 01/01).
- Poste duas fotos de obra por semana, com serviço e cidade no texto.

### 3. Bing Places e Bing Webmaster Tools
A busca do ChatGPT e o Copilot usam o Bing. Importe a ficha do Google em bingplaces.com e envie o sitemap em bing.com/webmasters. Depois de cada publicação, rode `node scripts/indexnow.mjs`.

### 4. Yelp e Apple
O Yelp é a fonte mais citada pelo ChatGPT em busca local, segundo a BrightLocal. Hoje a busca só acha "AGS Renovations", no mesmo endereço, com outro telefone.
- Crie ou reivindique "AGS Stones & Cabinets" no Yelp.
- Crie a ficha em businessconnect.apple.com.

### 5. Limpar identidades misturadas
As IAs encontram quatro nomes no mesmo lugar: AGS Stones & Cabinets LLC, AGS LLC, AGS Renovations e AGS Stones & Pavers (este no número 4569).
- Una ou apague as páginas duplicadas do Nextdoor (AGS LLC tem o mesmo telefone).
- Se Pavers e Renovations forem empresas separadas, cada uma precisa de telefone e descrição próprios.

### 6. Listas que as IAs citam
Cadastre com nome, endereço e telefone idênticos: BBB, Houzz, Angi, Thumbtack, Expertise.com (lista de Atlanta), Johns Creek e Gwinnett Chamber. Peça para entrar no localizador de fabricantes das marcas de quartzo que vocês compram.

Texto para todos os cadastros:

> AGS Stones & Cabinets is a countertop fabricator and custom cabinet installer in Duluth, GA. We template, cut and install granite, quartz and quartzite with our own shop and crew, about 5 days from laser measure to installation. Quartz runs $55 to $115 per sq ft installed. Free estimates across Metro Atlanta.

## Confirmar: o site afirma e não achei prova
- Anos de empresa: 2009, "20+" e "25+" aparecem em páginas diferentes. O Nextdoor diz 17 anos, o que bate com 2009.
- "State-licensed", "$2M insured", "Gold-Certified Cambria & Silestone", "Best of Houzz".
- Depoimentos do site (Sarah J., Michael R. e outros): não batem com os que vi no Google. Troque por avaliações reais.
- Preços: vieram do guia de custo do blog. O dono precisa aprovar `lib/business.ts`.

## Fontes
- https://www.brightlocal.com/resources/ai-directory-sources/
- https://www.brightlocal.com/learn/local-seo/uncovering-chatgpt-search-sources/
- https://developers.google.com/search/blog/2019/09/making-review-rich-results-more-helpful
- https://andrewryanmarketing.com/answer-gap-index/ e https://ciclicko.com.br/en/ai-local-business-recommendations-study/ (estudos pequenos, de agências)
