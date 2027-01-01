# tabyldy.com: homepage

Source: https://tabyldy.com/ (captured 1 January 2027). Scope: this one page.
Code: `src/components/sites/tabyldy/`, starting at `home-page.tsx`.

## Page map

| Section | Component | What it does |
| --- | --- | --- |
| New Year bar | `new-year-bar.tsx`, `new-year-clock.tsx` | Countdown; reads "С Новым годом!" in January |
| Header | `site-header.tsx`, `header-logo.tsx` | Sticky; the logo folds into "Т." on scroll |
| Hero | `hero/` | Five scenes, typed name appears on the object, the route line is drawn to it |
| По какому поводу и кому? | `finder/finder.tsx` | Occasion and person chips, date field, live count of gifts |
| Так это выглядит | `sections/gift-wall.tsx` | Six products, second photo on hover |
| Как заказать | `sections/how-to-order.tsx` | Three steps |
| Ваша гора | `sections/gora-band.tsx`, `gora/` | 3D mountain: drag, zoom, six peaks |
| Брелоки | `sections/keyrings.tsx` | Link to the keyrings page |
| Ещё | `sections/more-ways.tsx` | Custom orders, companies, coming soon |
| Footer | `site-footer.tsx`, `clear-answers.tsx` | Pages, contacts, "Стереть мои ответы" |
| Order dialog | `order/` | Three steps, bottom sheet on phones, `?order=<slug>` opens it |

Catalogue, occasions, holidays and peaks are plain data in `data/`; dates and matching rules are in `lib/`.

## Routes

| Source | Here |
| --- | --- |
| `/` | `/` |
| `/api/order` (live shop) | `/api/order`: checks the request, stores nothing, answers with a trial number |
| Every other page | Links to `https://tabyldy.com/...` through `live()` in `lib/links.ts` |

## Measured against the source

Section positions, section heights and total page height, in CSS pixels:

| Viewport | Total height, source | Total height, clone | Sections |
| --- | --- | --- | --- |
| 375 × 812 | 6918 | 6918 | same |
| 820 × 1180 | 5465 | 5465 | same |
| 1440 × 900 | 5789 | 5789 | same |
| 1920 × 1080 | 5971 | 5971 | same |

Screenshots: `docs/design-references/tabyldy/` (`source-*` and `clone-*`).

## Known differences

- **3D mountain.** Own three.js geometry and canvas textures, from the source's height maps, camera and light
  values. The source uses a custom shader, so grain and specks differ up close.
- **Orders go nowhere.** Connect a real destination in `src/app/api/order/route.ts`. Attached files stay in the
  browser; only their names are listed.
- **Left out.** Online payment, analytics (Yandex, Meta) and the source's film/test modes.
- **Small additions.** Tab cannot leave the open dialog even after a control disappears.

Copied as they are on the source: on phones the "Подарить сертификат" pill runs past the right edge; at tablet
width the route line crosses the price in the two photo scenes.

## Not compared on screen

Dialog steps 2 to 4 were built from the source's code and never opened on the live site, so that nothing could be
sent to the shop. Reduced-motion mode was built from the code and not viewed.
