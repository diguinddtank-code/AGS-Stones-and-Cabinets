# AGS Stones and Cabinets — Identificação do Projeto

**Leia antes de qualquer ação.**

Este repositório é o **"AGS Stones and Cabinets"** (site agsstonefabricators.com).

Remote esperado: `https://github.com/diguinddtank-code/AGS-Stones-and-Cabinets.git`

Antes de fazer **QUALQUER** commit, push ou alteração: rode `git remote -v` e `pwd`
e confirme que o remote bate com o esperado acima. Se for outro repo
(ex: BISA, Hendrick, ou qualquer outro projeto do Rodrigo), **PARE e avise** —
não faça push em hipótese nenhuma até confirmação explícita.


## Stack

- Next.js 14 (App Router) + TypeScript + Tailwind
- Cores: primary `#0f172a` (navy), secondary `#ca8a04` (dourado)
- Fontes: sans = Inter, serif (títulos) = Playfair Display
- Ícones: `lucide-react`. Animações: `framer-motion`
- `next.config.js` já libera `i.imgur.com` (e outros hosts) em `remotePatterns`

## Padrões do projeto

- Páginas em `app/**/page.tsx` costumam ser Server Components magros: só
  `metadata` + JSON-LD (`Script`) + render do client component correspondente.
- A UI de fato mora em `components/*Client.tsx` (ex.: `FaqClient.tsx`,
  `AboutClient.tsx`), que importam `Header` e `Footer` diretamente e montam
  `<div className="min-h-screen flex flex-col font-sans"><Header/><main>...</main><Footer/></div>`.
- Links de navegação: array `navLinks` em `components/Header.tsx` e lista
  "Navigation" em `components/Footer.tsx`.
- `app/sitemap.ts` mantém `staticPages` com as rotas estáticas do site.

## Direção visual

- O dono pediu para manter o visual original: navy `primary`, dourado `secondary`, cantos arredondados, cartões brancos com sombra leve, rótulos em caixa alta dourada e hero com vídeo e formulário. Melhore pontos específicos; não redesenhe o site.
- Sem emoji. Render nunca passa por obra real: rotule como "Concept render".

## Estúdio 3D (`/kitchen-design`)

- Opções e código da URL: `lib/kitchenDesign/catalog.ts`. Geometria: `three/kitchen.ts` e `three/builder.ts`. Materiais: `three/look.ts`. Luz e câmera: `three/KitchenScene.tsx`.
- `KitchenScene` compila os shaders antes do primeiro quadro, com um ambiente preto do mesmo tamanho do final. Mudar o tamanho de um exige mudar o do outro, senão tudo compila duas vezes.
- Se o visual do estúdio mudar, exporte de novo `public/images/kitchen-design/studio-*.webp`: eles aparecem na home e seguram a tela enquanto o 3D carrega.
- Seção do estúdio na home (`DesignStudioTeaser.tsx`): filme feito no Blender, com fundo azul `#0f172a` embutido. Se a cor `primary` ou a cozinha "Buckhead" mudar, renderize de novo (passos em `docs/assets.md`).
- Origem e licença de cada arquivo: `docs/assets.md`.

## Velocidade e SEO

- Os `<script>0</script>` em `app/layout.tsx` e depois do `<Hero />` em `HomeClient.tsx` são de propósito: fazem o navegador pintar o topo antes de montar o resto. Não remova.
- GSAP só entra por `lib/useMotion.ts` (carrega depois da página). Não importe `gsap` direto em seções da home nem no layout.
- Nunca chame `useSearchParams` em um componente de página: o Next envia a página inteira vazia. Use `useUrlParams` de `components/UrlParams.tsx`.
- JSON-LD vai em `<script>` comum, não em `next/script` (que só o insere via JavaScript). A empresa é uma entidade só: aponte para `ORG_ID` de `lib/seo.ts`.
- Os títulos já trazem a marca; o template do layout não acrescenta nada. Cartão de compartilhamento: `og()` de `lib/seo.ts`.
- Rota nova: atualize `app/sitemap.ts` e `app/llms.txt/route.ts`.
- Endereço, horário, pino, preços e links do Google vêm só de `lib/business.ts` e têm que bater com a ficha do Google. Não publique número de avaliações nem `aggregateRating`.
- Medição e plano para IAs: `docs/visibilidade-ia.md`. Depois de publicar: `node scripts/indexnow.mjs`.
