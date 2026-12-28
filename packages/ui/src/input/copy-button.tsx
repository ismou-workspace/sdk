import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CheckIcon, CopyIcon } from '@phosphor-icons/react';
import { IconButton } from '../act/icon-button.tsx';
import { useCopy } from '../lib/use-copy.ts';

/** Copies a value and says so for a moment. */
export function CopyButton({
  value,
  label,
  className,
  size,
  variant,
  onCopied,
}: {
  value: string;
  label: string;
  className?: string;
  size?: 'default' | 'small';
  variant?: 'bare' | 'white';
  onCopied?: () => void;
}) {
  const t = useSharedMessages().ui.copyRecord;
  const { copied, copy } = useCopy();
  return (
    <>
      <IconButton
        icon={copied ? CheckIcon : CopyIcon}
        label={label}
        onClick={() => void copy(value).then(onCopied)}
        {...(size && { size })}
        {...(variant && { variant })}
        {...(className !== undefined && { className })}
      />
      <span role="status" className="sr-only">
        {copied ? t.copied : ''}
      </span>
    </>
  );
}
