import { PersonTiles, Piece } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';

export default defineEntry({
  id: 'person-tiles',
  name: 'PersonTiles',
  group: 'views',
  text: 'The events, emails and files of a person: tiles at 180 wide at least, two a row on a phone, 8 apart, 4 on a phone.',
  states: [
    {
      id: 'tiles',
      name: 'Three tiles',
      render: () => (
        <PersonTiles>
          <Piece>Lunch on Thursday</Piece>
          <Piece>Quote for the roof.pdf</Piece>
          <Piece>Mail of 12 August</Piece>
        </PersonTiles>
      ),
    },
  ],
});
