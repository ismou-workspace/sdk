import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowsOutSimpleIcon, EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { IconButton } from '../act/icon-button.tsx';
import { CopySecretButton } from './copy-secret-button.tsx';
import { PassLine } from './line.tsx';

export interface SecretRowProps {
  label: string;
  value: string;
  /** Shows it large, to be typed elsewhere. */
  onEnlarge?: () => void;
  /** Said from outside when one value at a time shows. */
  shown?: boolean | undefined;
  onShownChange?: ((shown: boolean) => void) | undefined;
  onCopy?: ((value: string) => unknown) | undefined;
  className?: string;
}

/** A password: hidden, shown by its eye, copied without being shown, gone from the clipboard. */
export function SecretRow({
  label,
  value,
  onEnlarge,
  shown: said,
  onShownChange,
  onCopy,
  className,
}: SecretRowProps) {
  const t = useSharedMessages().ui.secretRow;
  const [own, setOwn] = React.useState(false);
  const shown = said ?? own;
  const setShown = (next: boolean) => {
    setOwn(next);
    onShownChange?.(next);
  };
  return (
    <PassLine
      label={label}
      value={shown ? value : '••••••••••••'}
      {...(className !== undefined && { className })}
    >
      <IconButton
        icon={shown ? EyeSlashIcon : EyeIcon}
        label={shown ? t.hide(label) : t.show(label)}
        onClick={() => setShown(!shown)}
      />
      {onEnlarge && (
        <IconButton icon={ArrowsOutSimpleIcon} label={t.enlarge(label)} onClick={onEnlarge} />
      )}
      <CopySecretButton value={value} label={t.copy(label)} onCopy={onCopy} />
    </PassLine>
  );
}
