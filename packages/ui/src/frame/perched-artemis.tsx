import { useSharedMessages } from '@ismou-workspace/translations/react';
import { Artemis, type ArtemisProps } from '../artemis/artemis.tsx';
import { cn } from '../lib/cn.ts';

export type PerchedArtemisProps = Pick<ArtemisProps, 'state' | 'typed' | 'follows'> & {
  /** Speaks to her: the bar opens, and `Enter` is hers. */
  onSpeak: () => void;
  className?: string;
};

/** Artemis standing on the bar, the size of its buttons: a real button. */
export function PerchedArtemis({ onSpeak, className, ...her }: PerchedArtemisProps) {
  const t = useSharedMessages().ui.artemis;
  return (
    <button
      type="button"
      aria-label={t.speak}
      onClick={onSpeak}
      className={cn(
        'block size-11 origin-[50%_88%] rounded-full transition-[translate,scale] duration-move ease-bounce hoverable:-translate-y-1 active:translate-y-0 active:scale-x-105 active:scale-y-[0.92]',
        className,
      )}
    >
      <Artemis {...her} size={44} />
    </button>
  );
}
