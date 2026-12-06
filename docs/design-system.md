# Design system

Every web client is built from `@ismou-workspace/ui` (`packages/ui`). This document is the reference for how screens are put together; the rules are binding like the conventions (`docs/conventions/`).

## Principles

- **Apps assemble, the design system draws.** An app component only puts `@ismou-workspace/ui` components together: no colors, radii, fonts, text styles or hand-styled controls in apps. A raw `<button>` styled like `Button`, or a list styled like menu items, is a bug.
- **A pattern used twice is a component.** Before writing a control, look for it in `packages/ui/src/index.ts`. When a component lacks a feature that is general enough (a size, a variant, a `loading` state), add it to the component instead of working around it in the app.
- **One design per thing.** The same kind of thing looks the same everywhere: one entity list, one select, one menu, one panel surface. Never fork a variant for one screen.
- **Tailwind's scale only.** `text-xl`, `size-9`, `gap-4`: never arbitrary values (`text-[19px]`, `size-[34px]`). No workaround styling (oversized or swapped icons, magic offsets) to fix a design issue: fix the component.

## Frame

`AppFrame` is every app's shell. The page **canvas** (`bg-background`) holds, with no borders and no surface of their own, the brand (top-left), the sidebar (`SidebarNav`) and the topbar (search, app switcher, account). Content sits in **panels** (`Panel`: `bg-panel`, `rounded-2xl`):

- `layout="panel"` (default): the page is in one full-width panel, padded by the frame gutter, scrolling inside it.
- `layout="panels"`: the page lays out its own panels side by side (a list, then the open item's detail with `appear`, each taking half of the width; on small screens, the detail alone). Each panel owns its scrolling and its padding (text starts at `px-(--frame-gutter)`).

The search bar shares the panel surface (`PANEL_SURFACE_CLASS_NAME`) and lines up with the first panel. Floating actions (`Fab`) sit inside their panel, against its corner. `AppFrame` also mounts the toaster and the drag-and-drop provider.

A page given whole to an interface an outside script draws (an editor of documents) is a `FullPageSurface`: the script mounts in it, hidden under its `cover` (a loading `FullPageMessage`) until ready.

## Tokens and scales

Colors are tokens in `styles.css` (`--background` canvas, `--panel` panels, `--card`/`--popover` floating surfaces, `--primary` per app brand…). Apps never use raw colors.

**Radius**: one base, `--radius` (0.625rem); every step derives from it, so the whole scale moves as one.

| Step          | Value       | For                                        |
| ------------- | ----------- | ------------------------------------------ |
| `rounded-sm`  | base − 4px  | checkbox, inline links, tiny controls      |
| `rounded-md`  | base − 2px  | buttons, inputs, menu items, sidebar items |
| `rounded-lg`  | base        | list rows, alerts, code blocks             |
| `rounded-xl`  | base + 4px  | menus, popovers, dialogs, toasts, the FAB  |
| `rounded-2xl` | base + 8px  | panels, the search bar, the chat composer  |
| `rounded-3xl` | base + 12px | (unused)                                   |

Nested surfaces keep concentric corners: inner radius = outer radius − padding (a menu at `rounded-xl` with `p-1.5` holds `rounded-md` items).

**Spacing**: components never set margins around themselves. The layout holding them spaces them with `Stack` (vertical) or `Inline` (horizontal) and one gap scale; padding inside a component is its own.

| Gap  | Value | Between                                         |
| ---- | ----- | ----------------------------------------------- |
| `xs` | 4px   | a title and its subtitle                        |
| `sm` | 8px   | controls of one group, lines of one block       |
| `md` | 16px  | the blocks of a section, form fields            |
| `lg` | 24px  | the sections of a panel or a sheet              |
| `xl` | 32px  | the regions of a page (its header, its content) |

**Focus**: every control shows keyboard focus with the `focus-ring` utility.

**Icons**: Phosphor only, `regular` at rest, `fill` when active (the sidebar's current item); the app switcher's dots are `bold`.

## Text

`PageHeader` (a page's title, description and actions; the same size beside a detail panel; its title also names the browser tab, `Projects | Drive · Ismou`, through the `AppFrame`), `TabNav` (under a `PageHeader`, the parts of one page, each at its own address: `TabNavItem` links, the one shown `active`; a settings page puts what administrators set in a part of its own), `EntityHeader` (an entity's picture with its name and what goes under it), `SectionLabel` (small uppercase heading of a group), `Text` (body paragraph; `muted`, `strong`, `icon`), `Caption` (small quiet line), `TextLink` (`external` for other sites), `Code` / `CodeBlock`. Interface text is English, sentence case, with no ellipsis in labels ("Rename", not "Rename…").

## Lists of entities

Every list of entities in every app is a `RowList`: rounded rows, no lines, the same tint on hover, when selected and while the row's menu is open. A `RowListItem` holds its content, then its actions, side by side:

- `RowColumns` (+ `RowCell`, `size="identity"` for the first column) for a row of information (accounts, apps);
- `RowTarget` (`asChild` on a router `Link` or a button) for a row that opens something (contacts, log events), with `RowMeta` for a short trailing value;
- `RowAction` for the buttons, taking no room until the row is hovered, focused or its menu is open (always shown on small screens). `TileAction` does the same over a tile: the name gives it room only then.

Long lists group their rows with `RowListGroup` (sticky headings); loading lists use `RowListSkeleton`. Rows picked for a common action show a `RowSelect` checkbox before their content (taking no room until rows are picked, then shown on every row), and the actions on all of them float in a `SelectionBar` at the bottom of the panel. A row that takes drops (a folder) gets the `dropState` of `useDropTarget`. A row or tile on its way elsewhere (cut, waiting to be pasted) is `dimmed`. Lists that pick many items let people draw a band over them with `useAreaSelection` (on the scrolling element; each item carries `SELECTABLE_ATTRIBUTE` with its id): it starts beside the items, adds with Ctrl/⌘ or Shift, and scrolls near the edges. A list people put in order is a `SortableRowList` of `SortableRowListItem`s: each row starts with a drag handle, which also moves it with Space and the arrow keys; disable it while the list is filtered.

The same entities can show as cards: a `TileGrid` of `Tile`s, each a `TileTarget` holding a `TileMedia` (a thumbnail, whole in the tile's 4:3 field, or a mark on a quiet field; `natural` lets a picture take its own ratio, as in a detail panel) and an `Identity` on one line (`p-1`, its `TileAction` at its end); without a picture (a folder) the tile is compact, its line alone. Tiles have no checkbox: they are picked by clicks (Ctrl/⌘, Shift) or a band. A mark about the entity (a person: shared with you) is a `CornerMark`: just past an icon's corner (`FileTypeIcon` `badge`), or centred on a picture's, half over it (`TileMedia` `badge`). Different sorts of entities (folders, files) go in grids of their own, each under a `SectionLabel`; its columns follow the panel's width (container queries). `SegmentedControl` switches between the list and the cards. Who or what a row is: `Identity` (media, title, badge, description); inside a sentence, `InlineIdentity`. Avatars (`EntityAvatar`) are seeded by the entity's id, never its name; something gone shows a `PlaceholderAvatar`; enrolled apps show an `AppLogo`; files and folders show a `FileTypeIcon` (their thumbnail, filling its square as `TileMedia` does with `fit` (around the middle for pictures and videos, from the top for the rest), or the icon of their kind an app serves (`iconUrl`), or the icon of their category). Every file icon has one look, like the platform's own app marks (Office and the Google bridge show their product's logo instead): a rounded tile of its colour under a quiet grain with a white glyph of what it holds, drawn by `fileIconSvg` (`@ismou-workspace/ui/brand/kind-icons`). The kinds of files apps handle (document, spreadsheet, presentation, form, PDF, Markdown, diagram) are served by the app supporting the kind (`kindIconSvg`); the categories `FileTypeIcon` draws by itself (image, video, audio, archive, code, text, other, and the four kinds it knows: document, spreadsheet, presentation, PDF) are shipped as generated files in `src/brand/file-icons/`, pictures rather than markup, so a glyph never drifts off-centre. A folder is no file: it shows the Drive app's own mark (`src/brand/favicons/drive.svg`). A test keeps those files in sync with `fileIconSvg`; after changing a glyph or a colour, `pnpm --filter @ismou-workspace/ui test -u` writes them again. A page standing for one thing (a document open in an editor) shows its icon in the browser tab with `useFavicon`.

Where something sits: `Breadcrumbs` of `BreadcrumbItem`s (links back, each may take drops).

## Actions and menus

- **Entity menu**: an entity shown in a list or the sidebar has an `EntityMenu` (right-click) and an `EntityMenuButton` (three dots) opening the same menu. It lists only what the account may do; destructive actions come last, after a divider. An action with `choices` opens a submenu on the side ("Move to", "New"); choices may carry icons and start groups (`startsGroup`, after a divider). A picture served by another app standing for an icon (a kind of file it handles) is an `IconImage`.
- **Toggles in a menu**: options switched on and off independently (the labels a contact carries) are `DropdownMenuCheckboxItem`s of a `DropdownMenu`; the menu stays open while they change. Never checkboxes in a `Popover`.
- **Selects**: `SelectButton` (ghost; `label` + `active` for a filter) in a `DropdownMenuTrigger`, with `SelectOptions` (grouped, an `emptyOption` for "none"/"all", a `hint` saying what a choice is for); too many choices: `SearchableOptions` in a `Popover`.
- **Buttons**: `Button` variants and sizes (`icon-sm`, `icon-xs` for compact icon buttons); `loading` shows a spinner and disables the button.
- **Forms**: `FormField` (label, hint, error) around an `Input` (`size` `sm`/`lg`; `suffix` for text that always follows the value, a new file's extension), `CheckboxField`, `DateRangeField`, `FormGrid` for two-column forms, `SettingsSection` for a titled group of settings. Values edited in place use `InlineField` (`icon`, `readOnly`, `multiline` for a note).
- **Overlays**: `Dialog` for a decision, `Sheet` (`SheetHeader`, `SheetBody`, `SheetFooter`) for a detail or a review over a page, `ViewerDialog` (`ViewerImage`, `ViewerVideo`, `ViewerAction`) for one picture or video over the whole page, `DescriptionList` for an entity's properties. Dialogs are controlled by their parent (`open`, `onOpenChange`).
- **Files from the computer**: `FileDropZone` takes files and folders dropped on its region (an overlay says where they go), `useFilePicker` opens the system picker (files or a folder); both give `PickedFile`s, with the folders each file sat in.

## Conversations

An assistant's conversation fills its panel (`layout="panels"`, one `Panel`) with a `ChatThread`: the messages in a readable column, following the end while text arrives (unless people scrolled up: a button brings them back), the `ChatComposer` under them; before the first message, its `intro` (the assistant's `Mascot`, and what it offers to start with) and the composer stand together a third of the way down the panel, where the eye finds them centered, its `introFooter` under them (a project's conversations and files). The composer's text grows as it is typed; Enter sends, Shift+Enter starts a line; its attachments (`AttachmentChip`s) sit above the text, its tools (attach, the choices for the answer) beside the send button, which becomes a stop button while an answer is written. A `ChatMessage` is a person's (a `ChatBubble` on the end side) or the assistant's (the page itself, across the column, with its `avatar` in a gutter on the start side: the `Mascot` on the latest answer, thinking while it is written); under it, its `ChatMessageActions` (`ChatMessageAction` icon buttons, shown on hover except on the latest message) and its `BranchPicker` (the versions of an edited message or of an answer written again). What the assistant did on its way (its reasoning, the tools it ran) folds into a `ChatActivity` of `ChatActivityStep`s; a source it cites is a `SourceBadge` inline. `useCopy` copies a text and says so for a moment.

What an assistant writes is Markdown, drawn by `Markdown` (`@ismou-workspace/ui/markdown`): GitHub's flavour, raw HTML shown as text, unsafe links dropped, code blocks as `HighlightedCode` (coloured by a highlighter loaded on first use). The app draws the fenced blocks of its own languages (`blocks`, told whether the closing fence has arrived yet) and some links (`renderLink`). Figures over time are a `TrendChart` (`@ismou-workspace/ui/charts`), Mermaid sources a `Diagram` (`@ismou-workspace/ui/diagram`): entry points of their own, so only the screens drawing them load their libraries.

## Feedback

- Results and errors show where the action was made (`ErrorAlert`, the updated row or field).
- A `toast` only confirms what has no visible place of its own: a drop (drag and drop), with `Undo`.
- Drag and drop goes through `useDragSource` / `useDropTarget` (the target decides what it accepts and handles the drop); `SidebarNavItem` takes `dropState`.
- Empty and missing states use `EmptyState`.
- Calendars: `MonthGrid` (weeks of days, each with its `EventChip`s and a "more"), `TimeGrid` (days as columns of hours, all-day row on top, overlapping events side by side), `MiniMonth` (a small month to pick a day), `ColorDot` (a palette colour: a calendar, a label).
- Running tasks: `Progress` (a bar), `ProgressRing` (around a small mark, fits an icon button), `ProgressList` of `ProgressListItem`s (each task, where it stands, its bar).
