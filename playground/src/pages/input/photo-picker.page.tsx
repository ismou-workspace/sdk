import { PhotoPicker } from '@ismou-workspace/ui';
import { defineEntry } from '../../catalogue/entry.ts';
import { SAMPLES } from '../../samples.ts';

const picker = (photo?: string) => (
  <div className="mx-auto w-[min(540px,100%)]">
    <PhotoPicker
      name="Odile"
      photo={photo}
      onUpload={() => undefined}
      onFace={() => undefined}
      onRemove={() => undefined}
    />
  </div>
);

export default defineEntry({
  id: 'photo-picker',
  name: 'PhotoPicker',
  group: 'input',
  text: 'What one has, round as it will be seen, 160; where to drop another beside, 16 apart. The formats and the weight are written first, not after a refusal.\nOn a phone, one under the other; the button opens the camera or the photos.',
  states: [
    { id: 'photo', name: 'With a photo', render: () => picker(SAMPLES.meadow) },
    { id: 'face', name: 'With a drawn face', render: () => picker() },
  ],
});
