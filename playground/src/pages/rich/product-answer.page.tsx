import { ProductAnswer } from '@ismou-workspace/ui/rich';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';

export default defineEntry({
  id: 'product-answer',
  name: 'ProductAnswer',
  group: 'rich',
  text: 'A picture, a price, a rating, a site. Three or four sliding, 200 wide, none put forward.\nOn a phone, the next one peeks.',
  states: [
    {
      id: 'three',
      name: 'Three products',
      render: () => (
        <ProductAnswer
          products={[
            {
              id: 'wood',
              name: 'Wood wool, 10 cm',
              site: 'materiaux.example',
              price: '€14 per m²',
              rating: '4.6',
              href: '#wood',
              image: SAMPLES.field,
            },
            {
              id: 'hemp',
              name: 'Hemp and flax',
              site: 'eco-roof.example',
              price: '€17 per m²',
              rating: '4.4',
              href: '#hemp',
              image: SAMPLES.dune,
            },
            {
              id: 'cork',
              name: 'Cork panel',
              site: 'cork.example',
              price: '€23 per m²',
              rating: '4.8',
              href: '#cork',
            },
          ]}
        />
      ),
    },
  ],
});
