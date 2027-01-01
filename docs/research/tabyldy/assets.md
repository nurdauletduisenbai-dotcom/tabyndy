# tabyldy.com: assets

Downloaded from the source and served from `public/sites/tabyldy/`. They belong to the site's owner.

| Folder | Source path | Used by |
| --- | --- | --- |
| `brand/` | `/brand/` | Footer wordmark, `logo-512.png` |
| `fonts/` | Font files in the source's build | Geologica (Latin, Cyrillic), Ysabeau Office 800 for the engraving |
| `gora/room.webp`, `gora/stol.webp` | `/gora/` | Room photo and its close-up behind the 3D mountain |
| `gora/<peak>.webp` | `/gora/` | Height maps of six peaks, loaded by id in `gora/relief.ts` |
| `img/gen/`, `img/gift/`, `img/route/` | `/img/` | Product photos, hero scenes, the city-run map |
| `img/brelki/`, `brelki/` | `/img/brelki/`, `/brelki/` | Keyrings and the hero goat |
| `og-default.png` | `/og-default.png` | Social preview |

`src/app/icon.svg` is the source's icon and replaces the template's `favicon.ico`. The header logo is drawn from
the outlines in `data/logo-glyphs.ts`.
