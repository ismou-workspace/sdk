import { DeliveryStatus, DeliveryWord, List, Row } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { nothing } from '../../samples-views.tsx';

export default defineEntry({
  id: 'delivery-status',
  name: 'DeliveryStatus, DeliveryWord',
  group: 'views',
  text: 'In the list, a word before the subject. In the mail, a sentence: what blocks and what happens next. Late is yellow, still trying; given up after 5 days, coral, and the hand is yours.\nOn a phone, the action goes under the sentence.',
  states: [
    {
      id: 'list',
      name: 'In the list',
      render: () => (
        <List>
          <Row
            title="office@valley.example"
            detail={
              <>
                <DeliveryWord state="late" />
                Book the hall
              </>
            }
            end="3:40"
            onOpen={nothing}
          />
          <Row
            title="jean@old.example"
            detail={
              <>
                <DeliveryWord state="failed" />
                Summer photos
              </>
            }
            end="Tuesday"
            onOpen={nothing}
          />
        </List>
      ),
    },
    {
      id: 'late',
      name: 'Late, in the mail',
      render: () => (
        <DeliveryStatus state="late" action={{ label: 'Try now', onAct: nothing }}>
          valley.example has refused this mail for 5 hours. Ismou tries until Saturday.
        </DeliveryStatus>
      ),
    },
    {
      id: 'failed',
      name: 'Given up',
      render: () => (
        <DeliveryStatus state="failed" action={{ label: 'Write again', onAct: nothing }}>
          old.example no longer answers. Check the address.
        </DeliveryStatus>
      ),
    },
  ],
});
