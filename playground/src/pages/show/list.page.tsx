import {
  Badge,
  Counter,
  GroupTitle,
  List,
  Row,
  Surface,
  useRowSelection,
} from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';

const rows = () => (
  <Surface padding="rows" className="mx-auto w-[min(520px,100%)]">
    <List>
      <Row
        media={{ person: { name: 'Odile' } }}
        title="Grandma Odile"
        detail="The hens are doing well"
        end="8:12"
        onOpen={() => undefined}
      />
      <Row
        media={{ person: { name: 'Camille' } }}
        title="Camille"
        detail="The cat came back"
        end={<Counter value={2} />}
        onOpen={() => undefined}
      />
      <Row
        media={{ kind: 'pdf' }}
        title="Vaccination record"
        detail="Animals, 1.1 MB"
        end="25 June"
      />
      <Row
        media={{ image: SAMPLES.dune }}
        title="Morning dune"
        detail="August in Pornic"
        current
        onOpen={() => undefined}
      />
      <Row
        title="A line with no picture"
        chevron
        onOpen={() => undefined}
        end={<Badge>New</Badge>}
      />
    </List>
  </Surface>
);

function Picking() {
  const ids = ['a', 'b', 'c'];
  const selection = useRowSelection(ids);
  return (
    <Surface padding="rows" className="mx-auto w-[min(520px,100%)]">
      <List>
        {ids.map((id, index) => (
          <Row
            key={id}
            media={{ kind: 'document' }}
            title={`Note ${index + 1}`}
            detail="Hover its picture, or press X"
            onOpen={() => undefined}
            selection={selection.rowPick(id)}
          />
        ))}
      </List>
    </Surface>
  );
}

export default defineEntry({
  id: 'list',
  name: 'List, Row, GroupTitle',
  group: 'show',
  text: 'A thing in a list: a picture, a name, a detail, something at the right. 56 at least, a margin of 8, radius 20, no rule between rows, 4 apart. The picture is 44 on two lines, 40 else.\nOn a phone, the detail goes under the name; a long press picks.',
  states: [
    { id: 'rows', name: 'Rows', render: rows },
    { id: 'picking', name: 'Picking', render: () => <Picking /> },
    {
      id: 'titles',
      name: 'Titles',
      render: () => (
        <div className="mx-auto w-[min(520px,100%)]">
          <GroupTitle>Today</GroupTitle>
          <Surface padding="rows">
            <List>
              <Row media={{ kind: 'markdown' }} title="Blackberry pie" detail="Yesterday, 12 KB" />
            </List>
          </Surface>
          <GroupTitle>Earlier</GroupTitle>
        </div>
      ),
    },
  ],
});
