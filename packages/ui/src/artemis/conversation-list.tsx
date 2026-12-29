import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ChatCircleIcon, DotsThreeIcon, MagnifyingGlassIcon } from '@phosphor-icons/react';
import { Button } from '../act/button.tsx';
import { IconButton } from '../act/icon-button.tsx';
import { Menu } from '../act/menu.tsx';
import { Dialog } from '../feedback/dialog.tsx';
import { cn } from '../lib/cn.ts';
import type { MenuItem } from '../lib/types.ts';
import { Dot } from '../show/dot.tsx';
import { Artemis } from './artemis.tsx';

export interface Conversation {
  id: string;
  title: string;
  /** A day, or what happened last. */
  detail: string;
  /** The one with her that never ends: first. */
  main?: boolean;
  /** An answer waits to be read: a pink dot. */
  waiting?: boolean;
  actions?: MenuItem[];
}

export interface ConversationListProps {
  open: boolean;
  onClose: () => void;
  conversations: readonly Conversation[];
  current: string;
  onSelect: (id: string) => void;
  onNew: () => void;
  search: string;
  onSearchChange: (search: string) => void;
}

/** The conversations beside the main one: a dialog, never a column. */
export function ConversationList({
  open,
  onClose,
  conversations,
  current,
  onSelect,
  onNew,
  search,
  onSearchChange,
}: ConversationListProps) {
  const messages = useSharedMessages();
  const t = messages.ui.conversations;
  const ordered = [...conversations].sort((a, b) => Number(b.main ?? 0) - Number(a.main ?? 0));
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t.title}
      actions={
        <>
          <Button onClick={onClose}>{messages.common.close}</Button>
          <Button variant="ink" onClick={onNew}>
            {t.new}
          </Button>
        </>
      }
    >
      <label className="field-border flex h-11 items-center gap-2 rounded-control border-edge px-[18px] focus-within:border-ink focus-within:shadow-halo">
        <MagnifyingGlassIcon aria-hidden className="size-5 shrink-0" />
        <input
          type="search"
          aria-label={t.search}
          placeholder={t.search}
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          className="-my-[1.5px] h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-placeholder"
        />
      </label>
      <ul className="-mx-5 grid gap-1">
        {ordered.map((conversation) => (
          <li
            key={conversation.id}
            className={cn(
              'relative flex min-h-14 items-center gap-3 rounded-inner p-2 transition-[background-color] duration-quick hoverable:bg-veil',
              conversation.id === current && 'bg-pink-soft hoverable:bg-pink-soft',
            )}
          >
            {conversation.main ? (
              <Artemis size={44} follows={false} />
            ) : (
              <span className="grid size-10 shrink-0 place-items-center rounded-inner bg-mist">
                <ChatCircleIcon aria-hidden className="size-5" />
              </span>
            )}
            <button
              type="button"
              aria-current={conversation.id === current || undefined}
              onClick={() => onSelect(conversation.id)}
              className="flex min-h-11 min-w-0 flex-1 flex-col justify-center text-left after:absolute after:inset-0 after:rounded-inner"
            >
              <b className="block w-full truncate font-medium">{conversation.title}</b>
              <small className="block w-full truncate text-grey text-small group-aria-[current]:text-ink">
                {conversation.detail}
              </small>
            </button>
            {conversation.waiting && <Dot tint="pink" size={8} label={t.waiting} />}
            {conversation.actions && (
              <span className="relative z-local-1">
                <Menu
                  items={conversation.actions}
                  align="end"
                  trigger={
                    <IconButton
                      icon={DotsThreeIcon}
                      label={messages.common.actionsFor(conversation.title)}
                      weight="bold"
                    />
                  }
                />
              </span>
            )}
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
