# Views

How a type's entities look, declared once in its type package, as data. `ui` draws it the same in the bar, in Artemis's answers, in pickers and in proposals. An app picks a shape and fills it: it never sends HTML, code or colours.

```ts
view: {
  shape: 'event',
  title: { field: 'title' },
  start: { field: 'start' },
  end: { field: 'end' },
  allDay: { field: 'allDay' },
  place: { field: 'location' },
},
```

| Shape     | Slots (`*` required of a type's view)                                                                              | For           |
| --------- | ------------------------------------------------------------------------------------------------------------------ | ------------- |
| `record`  | `title`, `subtitle`, `icon` (a name), `image`, `tint`, `status`, `facts[]` (6 at most: `label`, `value`, `format`) | anything else |
| `event`   | `title`, `start`_, `end`_, `allDay`, `timeZone`, `place`, `tint`                                                   | a moment      |
| `message` | `from`_, `to`, `subject`, `excerpt`, `date`_, `unread`, `attachments`                                              | a mail        |
| `person`  | `name`, `photo`, `email`, `phone`                                                                                  | a contact     |
| `file`    | `name`, `contentType`, `size`, `preview`                                                                           | a file        |
| `note`    | `title`, `excerpt`, `tint`                                                                                         | a note        |

- A slot's source is `{ field: 'a.b' }` (a path in the data, four steps at most), `{ operation: 'photo' }` (a picture the entity serves), `{ message: 'key' }` (a text of the type's `texts`), or a list of them, the first that isn't empty winning. No expression, no template.
- Without `title`, `name` or `subject`, the title is the entity's (`titleFields`). A fact's `format` is `text`, `number`, `bytes`, `date` or `datetime`.
- `defineEntityType` refuses a view reading a field its schema lacks, an operation the type lacks, or a text its English messages lack.
- `resolveView(definition, entity, locale, provider?)` answers an `EntityCard`; missing data empties a slot and never throws. A type with no view shows its title and its type's name. The core never resolves one: the bar, Artemis and the web and native clients do.
- A new shape is drawn in the design system first, then named here.
