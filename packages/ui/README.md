# @ismou-workspace/ui

Ismou's design system: React components, styles, the brand (app icons, kinds, faces), a Vite
plugin and the audits that measure a page. Apps assemble it and own no colour, radius, shadow or
type size.

Part of the [Ismou SDK](https://github.com/ismou-workspace/sdk).

## Entries

| Entry                   | Holds                                                                       |
| ----------------------- | --------------------------------------------------------------------------- |
| `.`                     | the components                                                              |
| `./styles.css`          | the font, the tokens, the base, motion, prose                               |
| `./brand`               | `appIconSvg`, `appFaviconSvg`, `appIconLayers`, `TINTS`, `TOKENS`. No React |
| `./brand/kind-icons`    | `KINDS`, `kindOf`, `kindIconSvg`, `kindFaviconSvg`. No React                |
| `./face`                | `faceSvg`. No React                                                         |
| `./icons/<id>.svg`      | each app's icon as a file                                                   |
| `./vite`                | `ismouPage(id)`                                                             |
| `./vite/phosphor-icons` | Phosphor's icons, only those a client draws                                 |
| `./testing`             | the five audits                                                             |
| `./editor`              | what surrounds a text editor, and a note's page                             |
| `./rich`                | what Artemis writes: text, code, tables, charts, diagrams                   |
| `./pdf`                 | `PdfPages`, loaded by whoever shows a PDF                                   |
| `./showcase`            | `Wordmark`, `Poster`, `Hero`, `SectionHead`, `Mockup`                       |

## Three examples

```ts
// web/vite.config.ts: icon, tint, viewport, theme colour and font preload. index.html has none.
plugins: [react(), tailwindcss(), ismouPage('mail')];
```

```ts
// A server draws an icon or a face, without React.
import { appIconSvg } from '@ismou-workspace/ui/brand';
import { faceSvg } from '@ismou-workspace/ui/face';

appIconSvg('mail', { size: 64, title: 'Mail' });
faceSvg(avatar.seed, { size: 128 });
```

```ts
// In a browser: what a page does against the rules.
import { auditContrast, auditRadii } from '@ismou-workspace/ui/testing';

const faults = [...auditRadii(), ...auditContrast()];
```

## Building a component

### Where it goes

`src/<group>/<component>.tsx`, one component per file, named after it in kebab-case. The groups:
`frame`, `act`, `input`, `show`, `views`, `pass`, `front`, `feedback`, `artemis`, `rich`, `entity`,
`pdf`, `showcase`, `editor`; then `brand`, `lib` (hooks, shared types in `lib/types.ts`),
`styles`, `vite`, `testing`. Export it from `src/index.ts` (or its group's own entry) under its
group. Relative imports carry their extension.

### Its shape

- Props take data and callbacks, never a request or a router. Name them after what the component
  shows.
- Words come from `useSharedMessages().ui.<component>` (`@ismou-workspace/translations/react`), in
  English and French, added with the component.
- Variants with `cva`, classes joined with `cn`, a `className` for where the component is put.
- Semantic elements and the keyboard first (`Dialog` is the browser's `<dialog>`); Radix only for
  `DropdownMenu`, `ContextMenu` and `Tooltip`.

### Its look

The tokens are `src/styles/theme.css`; Tailwind's own scales are removed, and
`test/styles/classes.test.ts` refuses a class the system doesn't have, or a colour, size, radius
or shadow written in brackets. So write whole class names, never pieces put together.

| For            | Use                                                                                                                                                                                            |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Type           | `text-display`, `-title`, `-subtitle`, `-reading`, `-body`, `-small`, `-code`; weights `font-normal`, `-medium`, `-bold` (wordmark, bold in a note, unread mail)                               |
| Colour         | `ink`, `ink-soft`, `grey`, `edge`, `line`, `mist`, `mist-deep`, `white`, `veil`; `<tint>`, `<tint>-soft`, `<tint>-ink`                                                                         |
| A tinted thing | `data-tint="mint"` on it, then `bg-tint-soft`, `text-tint-ink`, `bg-tint`                                                                                                                      |
| Radius         | outside = inside + margin: `scene` 56 holds `box` 28 at 28; `box` holds `inner` 20 at 8; `inner` holds `image` 12 at 8. A pill (`rounded-full`) is free                                        |
| Shadow         | `rest`, `float`, `front`, `lift`; `halo` (a field being written in), `picked`                                                                                                                  |
| Depth          | `z-local-1` to `-9` inside a component; `z-bar`, `z-viewer`, `z-tooltip`, `z-window-drop`, `z-menu`, `z-door`                                                                                  |
| Motion         | `duration-quick` (colour, press, opacity), `-move` (place, size), `-words`; `ease-move`, `ease-bounce`; `animate-rise`, `-arrive`, `-bone`, `-turn`, `-voice`. Only transform and opacity move |
| Width          | `phone:`, `desk:`, `narrow:`, `mid:` (the width of `body`, the only query container). No `sm:`, no `md:`                                                                                       |
| Pointer, rows  | `hoverable:`; `compact:` (someone chose compact rows)                                                                                                                                          |
| Light          | `light-page` (an app's page), `light-scene`                                                                                                                                                    |
| Touch          | a control under 44 px has `hit`, which adds 6 px around it                                                                                                                                     |
| Spacing        | 4 px a step; the ones in use are 1, 2, 4, 7, 14                                                                                                                                                |
| Icons          | Phosphor, `className="size-5"`                                                                                                                                                                 |

Never `grey` text on a tint, never a bold tint as the colour of a text. One ink action per screen.

### What the audits read

| Mark                   | Says                                                                          |
| ---------------------- | ----------------------------------------------------------------------------- |
| `data-screen`          | one screen (a page, a dialog): one `data-ink` at most                         |
| `data-ink`             | an ink action                                                                 |
| `data-boundary`        | the drawn box of a field, check or switch: 3 of contrast. Put it on every one |
| `data-free-corners`    | follows no radius formula: an icon, a face, a dot, a spinner                  |
| `data-bubble`          | a bubble: free past the curve                                                 |
| `data-page`            | the page's scrolling area, which holds nothing as a surface does              |
| `data-tiny`            | one of the three 12 px texts                                                  |
| `data-counter-example` | wrong on purpose                                                              |

### Its page and its tests

Each component has a page in the [playground](../../playground), one state per state it can be in:

```tsx
// playground/src/pages/act/button.page.tsx
import { Button } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'button',
  name: 'Button',
  group: 'act',
  text: 'Its rule and its measures. On a phone: what differs.',
  states: [{ id: 'primary', name: 'The action', render: () => <Button>Save</Button> }],
});
```

`pnpm --filter @ismou-workspace/playground dev` shows it at http://localhost:5199.
`pnpm --filter @ismou-workspace/playground test` opens every state in Chromium, at 1,280 × 800 and
360 × 740, and expects the five audits empty and the console silent (once:
`pnpm --filter @ismou-workspace/playground exec playwright install chromium`).

Behaviour (keyboard, callbacks, words) is tested here, in `test/<group>/<component>.test.tsx`,
under jsdom. What needs a real layout goes in `playground/test/`.

## License

[MIT](LICENSE)
