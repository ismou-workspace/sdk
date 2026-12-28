import { IconButton, IconButtonGroup } from '@ismou-workspace/ui';
import {
  ArrowBendDoubleUpLeftIcon,
  ArrowBendUpLeftIcon,
  ArrowBendUpRightIcon,
  BellIcon,
  BookmarkSimpleIcon,
  DotsThreeIcon,
  PlusIcon,
  PushPinIcon,
  SlidersHorizontalIcon,
  StarIcon,
  TextBIcon,
  XIcon,
} from '@phosphor-icons/react';
import { defineEntry } from '../../catalogue/entry.ts';

const row = 'flex flex-wrap items-center gap-3';

export default defineEntry({
  id: 'icon-button',
  name: 'IconButton, IconButtonGroup',
  group: 'act',
  text: 'For the gestures everyone knows: close, back, more. 44, icon 20; 32 on a picture, 4 from its edge. On, its icon fills, the others stay outlined. Its name appears after 350 ms.\nOn a phone, always 44 to touch, no tooltip.',
  states: [
    {
      id: 'variants',
      name: 'Variants',
      render: () => (
        <div className={row}>
          <IconButton icon={XIcon} weight="bold" label="Close" />
          <IconButton icon={DotsThreeIcon} weight="bold" label="More actions" />
          <IconButton icon={StarIcon} label="Follow" />
          <IconButton icon={PlusIcon} weight="bold" label="Add" variant="ink" />
          <IconButton icon={StarIcon} label="Follow" variant="mist" />
          <IconButton icon={StarIcon} label="Follow" variant="white" className="shadow-rest" />
          <IconButton
            icon={DotsThreeIcon}
            weight="bold"
            label="Actions"
            size="small"
            variant="mist"
          />
          <IconButton icon={XIcon} weight="bold" label="Close" disabled />
        </div>
      ),
    },
    {
      id: 'group',
      name: 'A group, and what is on',
      render: () => (
        <div className={row}>
          <IconButtonGroup label="Answer">
            <IconButton icon={ArrowBendUpLeftIcon} label="Reply" />
            <IconButton icon={ArrowBendDoubleUpLeftIcon} label="Reply to all" />
            <IconButton icon={ArrowBendUpRightIcon} label="Forward" />
          </IconButtonGroup>
          <IconButtonGroup label="Marks">
            <IconButton icon={TextBIcon} label="Bold" aria-pressed={false} />
            <IconButton icon={StarIcon} label="Follow" aria-pressed />
            <IconButton icon={BellIcon} label="Notify" aria-pressed={false} />
            <IconButton icon={PushPinIcon} label="Pin" aria-pressed={false} />
            <IconButton icon={BookmarkSimpleIcon} label="Keep" aria-pressed />
          </IconButtonGroup>
        </div>
      ),
    },
    {
      id: 'tooltip',
      name: 'Its name',
      render: () => (
        <div className="flex justify-center pt-14">
          <IconButton
            icon={SlidersHorizontalIcon}
            label="Display"
            variant="white"
            className="shadow-rest"
            shortcut="D"
            tooltipOpen
          />
        </div>
      ),
    },
  ],
});
