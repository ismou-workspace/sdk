import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CheckIcon, CopyIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { copySecret } from './clipboard.ts';

export interface CopySecretButtonProps {
  value: string;
  label: string;
  /** How it is copied, when not by this page: an app that says so, an extension's background. */
  onCopy?: ((value: string) => unknown) | undefined;
}

/** Copies without showing. */
export function CopySecretButton({ value, label, onCopy = copySecret }: CopySecretButtonProps) {
  const t = useSharedMessages().ui.copyRecord;
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <>
      <IconButton
        icon={copied ? CheckIcon : CopyIcon}
        label={label}
        onClick={() =>
          void Promise.resolve(onCopy(value)).then(
            () => setCopied(true),
            () => undefined,
          )
        }
      />
      <span role="status" className="sr-only">
        {copied ? t.copied : ''}
      </span>
    </>
  );
}
