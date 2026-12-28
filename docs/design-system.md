# Design system

Every web client is built from `@ismou-workspace/ui` (`packages/ui`). This document says how screens are put together; its rules bind like the conventions (`docs/conventions/`). Each component, its states and its measures are in the [playground](../playground) (`pnpm --filter @ismou-workspace/playground dev`); how to add one is in the package's [README](../packages/ui/README.md).

## Principles

- **Apps assemble, the design system draws.** An app's component only puts `ui` components together: no colour, radius, shadow, type size or hand-styled control of its own.
- **A thing used twice is a component.** Look in `packages/ui/src/index.ts` first. What is missing and general goes into `ui`, not around it.
- **One design per thing.** The same kind of thing looks the same everywhere. No variant for one screen.
- **What can be undone is done at once**, with a toast that offers Undo. What can't asks first, in a `Dialog`, with its verb on the button.
- **Words are in English and French**, sentence case. The components' own come from `useSharedMessages().ui`.
- **One light palette.** No dark theme.

## The frame of a page

`AppPage` is the one page frame: the app's tint as light falling from the top, the places (`Words`, 2 to 5) or the thing's name (`PageHead`), what filters and displays (`Display`, `Filter`), the account's photo (`Account`), one's things, and the bar at the bottom. There is no sidebar.

The bar (`Bar` in `BarZone`, drawn by `AppBar` of `@ismou-workspace/app-react`, see [the bar](architecture/bar.md)) holds the `Launcher`, the field and the add button: what the app is for, one thing or a `CreateMenu`. `SelectionBar` and `DropBar` take its place while things are selected or held. `PerchedArtemis` sits on it, and `Toasts` above it.

A window frames it with `ismouPage(id)` in `vite.config.ts` (icon, tint, viewport, theme colour, font), and `styles.css` is the only CSS an app imports.

## Measures

The tokens are `packages/ui/src/styles/theme.css`; Tailwind's own scales are removed, so a class outside the system doesn't exist.

- **Radius: outside = inside + margin.** 56 (`scene`) holds 28 at 28; 28 (`box`) holds 20 at 8; 20 (`inner`) holds 12 (`image`) at 8. A pill is free once past the curve.
- **One ink action per screen**; a dialog brings its own. A pressed button is never ink: its icon fills.
- **Never grey on a tint.** On a page's light, details are in ink.
- **A bold tint is never the colour of a text** and never the only sign: a word or a drawing says it too.
- **Nothing under 14 px**, but for three 12 px texts the audits name.
- **A target is 44 px at least.**
- **Width** is the width of `body`: `phone:` (700 and less), `narrow:`, `mid:`, `desk:`. No `sm:`, no `md:`.
- **Compact rows** and **reduced motion** are the person's choice, set on `<html>` by `setDisplayPreferences` (`PlatformProvider` calls it).
- **Icons** are Phosphor's, `regular` at rest, `fill` when on.

## Motion

Motion explains a change: where a thing came from or went. `duration-quick` for colour, press and opacity, `duration-move` for place and size; `ease-move`, and `ease-bounce` for a rare arrival; the animations are those of `styles/motion.css`, never an app's own. Only transform and opacity move. Under reduced motion everything is immediate. Going from one app to another is a real navigation, made quiet by view transitions on the words, the account's photo and the bar.

## Which component

| For                                          | Use                                                                                                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A verb                                       | `Button`; with `href`, a link that looks like one                                                                                                       |
| A gesture everyone knows (close, more, back) | `IconButton`, `IconButtonGroup`                                                                                                                         |
| A thing's actions                            | `Menu` and `ContextMenu`, the same list of `MenuItem`s: by three dots and by a right click. It lists only what the account may do, the destructive last |
| One choice among two or three                | `Segments`; more, `Select`                                                                                                                              |
| On or off, applied at once                   | `Switch`; a choice confirmed later, `Check`, `Radio`                                                                                                    |
| Writing                                      | `Field`, `TextArea`, `TypedField`, `FieldPair`, `CodeField`, `Slider`, `Stepper`, `Swatches`                                                            |
| Changing a value where it is read            | `EditInPlace`; a line of a list of values, `EditLine`                                                                                                   |
| Dates                                        | `DatePicker`, `PeriodNav`                                                                                                                               |
| Fields few people fill                       | `More`                                                                                                                                                  |
| A list of things                             | `List` of `Row`s under `GroupTitle`s; `useRowSelection` with `SelectionBar`                                                                             |
| Picking by a frame, moving by hand           | `useMarquee`; `DragArea` and `useDrag` onto a `DropBar`; `Reorder`                                                                                      |
| Files from the computer                      | `Drop`, `WindowDrop`, `useFilePicker`, `PhotoPicker`                                                                                                    |
| A picture of a thing                         | `Media`, `KindIcon`, `AppIcon`, `Avatar`, `AvatarStack`: a person without a photo has a generated face, never letters                                   |
| A state in a word                            | `Badge`, `Counter`, `Dot`                                                                                                                               |
| What lives elsewhere, or can't be changed    | `Source`, `OriginRows`, `ReadOnlyNotice`; buttons that change are absent, not greyed                                                                    |
| Settings                                     | `SettingGroup` of `SettingRow`s; the core draws the pages apps describe                                                                                 |
| Numbers to compare, facts, figures           | `Table`, `Facts`, `Chart`                                                                                                                               |
| Files, photos, people, notes                 | `FileList`, `Folder` in `FolderGrid`, `Wall`, `Faces`, `Directory`, `PersonPage`, `NoteCard` in `NoteGrid`                                              |
| Time                                         | `MonthGrid`, `TimeGrid`, `DayStrip`, `Event`, `MultiDayEvent`; `GuestChip` for an event's guests                                                        |
| Reading beside a list                        | `Split`, `Reader`, `InlineReply`, `Viewer`, `Player`                                                                                                    |
| One decision                                 | `Dialog`, a sheet on a phone (`full`: the screen)                                                                                                       |
| Sharing                                      | `ShareDialog` (`app-react`'s `EntityShareDialog` fills it)                                                                                              |
| Another app's thing                          | `EntityCard`, drawn from its [view](architecture/entities/views.md)                                                                                     |
| An app asks for permissions                  | `Consent`, `PermissionRow`, `AppWarnings`, `UpdateReview`                                                                                               |
| Passwords                                    | `SecretRow`, `ExpiringCode`, `copySecret`, `RescueKey`, `Strength`                                                                                      |

## Saying what happens

- A result shows where the action was made. A `Toast` says what has no place of its own, one at a time, with Undo when it can be: apps show them with `useUndoable` of `app-react`.
- `Notice` is a sentence to know, with at most one action. `PartialFailure` says what of several things failed.
- A page or a part with nothing is `Empty`; one that can't be shown is `PageState`, always with a way out.
- Waiting: `Skeleton` in the shape of what comes, `Spinner` or a button's `busy`; a task, `Progress`, `Ring`, `Upload`, `ImportTracker`, `Steps`.

## Artemis, rich answers, editors

- `Artemis` is her body: only her eyes move. `Thread` and `Bubble` are a conversation; `Composer` and `Dictation` (with `useAudioRecorder`) what one writes to her; `Answer`, `Proposal`, `Confirmation`, `ActionTrace` and `Trace` what she does.
- What she writes is drawn by `@ismou-workspace/ui/rich`: `RichText`, `SourceChip`, and the blocks (code, table, facts, chart, pictures, products, diagrams). Code and diagrams load on first use.
- `@ismou-workspace/ui/editor` is what surrounds a text editor, and a note's page: the app passes its own editor (Tiptap) in slots.
- `@ismou-workspace/ui/pdf` shows a PDF's pages; `@ismou-workspace/ui/showcase` is the public face (wordmark, posters, sections).

## What is checked

The playground opens every state of every component at 1,280 and 360 wide and runs the audits of `@ismou-workspace/ui/testing`: radii, contrast, text size, targets, one ink action. An app's screens pass the same.
