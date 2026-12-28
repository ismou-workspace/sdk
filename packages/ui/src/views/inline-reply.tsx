import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowBendUpLeftIcon } from '@phosphor-icons/react';
import * as React from 'react';
import { Button } from '../act/button.tsx';
import { cn } from '../lib/cn.ts';

export interface InlineReplyProps {
  value: string;
  onValueChange: (value: string) => void;
  onSend: () => void;
  /** Opens the writing page: "Bigger" here, "Reply" on a phone, where nothing is written here. */
  onExpand: () => void;
  sending?: boolean;
  className?: string;
}

/** A line to answer under what is read: it grows once written in. `Ctrl Enter` sends. */
export function InlineReply({
  value,
  onValueChange,
  onSend,
  onExpand,
  sending = false,
  className,
}: InlineReplyProps) {
  const t = useSharedMessages().ui.inlineReply;
  const [writing, setWriting] = React.useState(false);
  const open = writing || value !== '';
  const send = () => {
    if (value.trim() && !sending) onSend();
  };
  return (
    <div className={className}>
      <Button icon={ArrowBendUpLeftIcon} onClick={onExpand} className="hidden w-full phone:flex">
        {t.reply}
      </Button>
      <fieldset
        aria-label={t.reply}
        className="grid min-w-0 gap-2 phone:hidden"
        onFocus={() => setWriting(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setWriting(false);
        }}
      >
        <textarea
          aria-label={t.reply}
          placeholder={t.reply}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              send();
            }
          }}
          rows={1}
          className={cn(
            'field-border field-sizing-content block w-full resize-none rounded-control border-edge bg-white px-[18px] py-[9.5px] outline-none placeholder:text-placeholder focus:border-ink focus:shadow-halo',
            open ? 'min-h-23' : 'h-11',
          )}
        />
        {open && (
          <div className="flex gap-2">
            <Button variant="tint" busy={sending} disabled={!value.trim()} onClick={send}>
              {t.send}
            </Button>
            <Button variant="bare" onClick={onExpand}>
              {t.bigger}
            </Button>
          </div>
        )}
      </fieldset>
    </div>
  );
}
