import {
  List,
  OriginRows,
  ProviderSource,
  ReadOnlyNotice,
  Row,
  Source,
  Surface,
} from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'source',
  name: 'Source, OriginRows, ReadOnlyNotice',
  group: 'show',
  text: 'What is at home bears nothing, what is elsewhere a small grey mark, 16 in 20. At the foot of a thing, two lines: where it is, what one may do. Read only is said once, with both ways out; what changes is absent, not greyed.\nOn a phone, the same; the notice takes the width.',
  states: [
    {
      id: 'mark',
      name: 'Mark',
      render: () => (
        <Surface padding="rows" className="mx-auto w-[min(520px,100%)]">
          <List>
            <Row media={{ kind: 'markdown' }} title="Blackberry pie" detail="Yesterday, 12 KB" />
            <Row
              media={{ kind: 'spreadsheet' }}
              title={
                <>
                  Club accounts <Source icon="google-logo" label="At Google" />
                </>
              }
              detail="Monday, 38 KB"
            />
          </List>
        </Surface>
      ),
    },
    {
      id: 'rows',
      name: 'Origin',
      render: () => (
        <div className="mx-auto w-[min(520px,100%)]">
          <OriginRows
            where="Nextcloud, added 5 months ago"
            place="Nextcloud"
            onOpen={() => undefined}
            access="You may change and share it"
          />
        </div>
      ),
    },
    {
      id: 'provider',
      name: 'Provider marks',
      render: () => (
        <Surface padding="rows" className="mx-auto w-[min(520px,100%)]">
          <List>
            <Row
              media={{ kind: 'document' }}
              title="Quote"
              detail="Yesterday"
              end={<ProviderSource provider="google" label="At Google" />}
            />
            <Row
              media={{ kind: 'document' }}
              title="Plans"
              detail="Monday"
              end={<ProviderSource provider="nextcloud" label="On Nextcloud" />}
            />
            <Row
              media={{ kind: 'document' }}
              title="Notes"
              detail="Friday"
              end={<ProviderSource provider="icloud" label="On iCloud" />}
            />
          </List>
        </Surface>
      ),
    },
    {
      id: 'read-only',
      name: 'Read only',
      render: () => (
        <div className="mx-auto w-[min(520px,100%)]">
          <ReadOnlyNotice source="iCloud" onGrant={() => undefined} />
        </div>
      ),
    },
  ],
});
