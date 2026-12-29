# Assets and licences

## Downloaded
| Asset | Source | Licence | Used in |
| --- | --- | --- | --- |
| white_oak_veneer, american_walnut_veneer (recoloured) | Poly Haven, polyhaven.com | CC0 | `public/textures/wood` |
| oak_wood_planks | Poly Haven | CC0 | `public/textures/room/floor*.webp` |
| suburban_garden | Poly Haven | CC0 | `public/textures/room/garden.webp` |

## Made for this site
- 15 stone slabs in `public/textures/stones/*.webp`, and the hero crops in `public/images/hero/slab-*.webp`: generated with Codex. They are digital renditions, not photos of stock.
- 3D parts in `public/models/kitchen-parts.glb`: modelled by `scripts/blender/kitchen_parts.py` (Blender), packed by `scripts/pack-models.mjs`.
- `public/videos/kitchen-build-*.mp4` and `public/images/kitchen-design/build/*.webp` (home, 3D studio section): the studio's own kitchen, written out by `scripts/blender/export-kitchen.mjs` and animated and rendered by `scripts/blender/assembly_render.py`. The frames are laid over the section navy `#0f172a`; `scrub` has a keyframe every 4 frames because the scroll seeks through it. Concept renders, not finished jobs.
- `public/images/kitchen-design/studio-*.webp`: renders exported from the studio. Label them as concept renders wherever they appear. Never present them as finished jobs.

## No longer referenced by the code
`public/textures/**/*.jpg`, `public/images/kitchen-design/*.jpg` and `scripts/generate-textures.mjs` belong to the previous studio. They are kept because their public URLs may still be linked.
