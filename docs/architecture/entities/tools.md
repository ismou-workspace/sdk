# Tools

What Artemis can do with a type. Each tool a type declares is one tool of the model, named `<namespace>_<tool>` (`calendar_schedule`, `modelToolName`); Artemis has no generic create, update or delete.

## Declaring

```ts
tools: {
  schedule: {
    description: 'Add an event to a calendar.', // for the model, in English
    input: ScheduleSchema,                      // only what makes sense to say
    permission: 'write',
    target: 'parent',                           // 'entity' | 'parent' | 'none'
    effect: 'change',
    preview: { shape: 'event', title: { field: 'title' } }, // a view over the input
  },
},
messages: { en: { tools: { schedule: { name: 'Add events', done: 'Added “{title}”' } } }, … },
```

- `effect` is `change` (add, organise, rename), `trash`, `send`, `invite`, `share` or `destroy`.
- `name` reads as a permission, `done` as a trace (`{title}` the thing's title); `fields` in the messages label the inputs for a person. Twenty tools a type at most.
- `input` takes no field named `ref`, `parent`, `provider` or `files`: the core adds those for the model.
- `files: { min, max }`: it takes files, sent as multipart. `editWith`: the tool keeping the same input as a draft, run by the Edit button.

## Running

A provider implements them in `createPlatform({ providers })`, beside its operations (`TypeProvider.tools`). The core calls `POST /api/platform/entities/:type/tools/:tool` with a provider token holding the tool's permission: a `ToolCall` (`entity` or `parent` by the target, `input`, `confirmed`). The handler gets the parsed call, checks `input` with its own schema (a `ZodError` answers `422`, and the model corrects it) and answers a `ToolResult`:

- `entity`: what it made or changed;
- `undo`: another tool call of the same type that reverses this one;
- `message`: what the model should know besides, in English.

A call that turns out to do more than declared (moving an event that has guests) answers `409` with `needs: <effect>` (`NeedsError` of `server-kit`): the core asks the person, then calls again with `confirmed: true`.

## Who decides

The core decides by effect, from the account's own table (Settings › Artemis › Permissions). Only for what others receive, the model says whether the person asked for it. By default `send`, `invite` and `share` are left to Artemis: she runs one without asking only when the model sets `personAsked` because the person's own messages asked for it, otherwise the person is asked. `change` and `trash` are allowed, `destroy` always asks. A confirmation is drawn from `preview` (`resolveToolPreview`); what was done shows with Undo.
