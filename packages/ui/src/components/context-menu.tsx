import { CaretRightIcon, CheckIcon } from '@phosphor-icons/react';
import { ContextMenu as ContextMenuPrimitive } from 'radix-ui';
import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import {
  MENU_CHECKABLE_ITEM_CLASS_NAME,
  MENU_CONTENT_CLASS_NAME,
  MENU_ITEM_CLASS_NAME,
} from './dropdown-menu.tsx';

/** One choice of a `ContextMenuAction`'s submenu: a version, a colour. */
export interface ContextMenuChoice {
  id: string;
  label: React.ReactNode;
  /** The current choice: shown with a check mark. */
  checked?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

/** One entry of a `ContextMenu`. */
export interface ContextMenuAction {
  id: string;
  label: React.ReactNode;
  /** A Phosphor icon, drawn before the label. */
  icon?: React.ReactNode;
  disabled?: boolean;
  /** What the action does. Leave it out when `choices` opens a submenu instead. */
  onSelect?: () => void;
  /** Opens a submenu of choices instead of acting. An empty list disables the action. */
  choices?: readonly ContextMenuChoice[];
}

export interface ContextMenuProps {
  /** Accessible name of the menu, e.g. "Actions for this answer". */
  label: string;
  /**
   * The entries, in order. Only what can be done now is listed: an empty list leaves the element
   * without a menu, its children as they are.
   */
  actions: readonly ContextMenuAction[];
  /**
   * The element the menu belongs to: a right-click on it, or the context-menu key (Shift+F10)
   * while it is focused, opens the menu. It must accept a ref and event handlers, and be focusable
   * for the keyboard.
   */
  children: React.ReactElement;
  /** Runs as the menu opens, before it shows: e.g. to select the element it acts on. */
  onOpen?: () => void;
}

function Action({ action }: { action: ContextMenuAction }) {
  if (!action.choices) {
    return (
      <ContextMenuPrimitive.Item
        disabled={action.disabled}
        onSelect={action.onSelect}
        className={MENU_ITEM_CLASS_NAME}
      >
        {action.icon}
        {action.label}
      </ContextMenuPrimitive.Item>
    );
  }
  return (
    <ContextMenuPrimitive.Sub>
      <ContextMenuPrimitive.SubTrigger
        disabled={action.disabled || action.choices.length === 0}
        className={MENU_ITEM_CLASS_NAME}
      >
        {action.icon}
        {action.label}
        <CaretRightIcon className="ml-auto size-3.5" />
      </ContextMenuPrimitive.SubTrigger>
      <ContextMenuPrimitive.Portal>
        <ContextMenuPrimitive.SubContent
          sideOffset={6}
          className={cn(
            MENU_CONTENT_CLASS_NAME,
            'max-h-(--radix-context-menu-content-available-height) w-56 origin-(--radix-context-menu-content-transform-origin)',
          )}
        >
          {action.choices.map((choice) => (
            <ContextMenuPrimitive.Item
              key={choice.id}
              disabled={choice.disabled}
              onSelect={choice.onSelect}
              className={MENU_CHECKABLE_ITEM_CLASS_NAME}
            >
              {choice.checked && (
                <span className="pointer-events-none absolute left-2 flex size-4 items-center justify-center">
                  <CheckIcon />
                </span>
              )}
              <span className="truncate">{choice.label}</span>
            </ContextMenuPrimitive.Item>
          ))}
        </ContextMenuPrimitive.SubContent>
      </ContextMenuPrimitive.Portal>
    </ContextMenuPrimitive.Sub>
  );
}

/**
 * A menu of one element, opened by a right-click on it or the context-menu key, in the look of
 * the other menus. With nothing to offer, its element keeps its place in the tree and no menu opens.
 *
 * ```tsx
 * <ContextMenu label="Actions for this answer" actions={actions}>
 *   <ChatReply tabIndex={0}>…</ChatReply>
 * </ContextMenu>
 * ```
 */
export function ContextMenu({ label, actions, children, onOpen }: ContextMenuProps) {
  // The same tree whether there is something to offer or not: an element that gains its first action
  // (an answer, once it has steps) must not be remounted, its entrance replayed.
  const none = actions.length === 0;
  return (
    <ContextMenuPrimitive.Root
      onOpenChange={(open) => {
        if (open) onOpen?.();
      }}
    >
      <ContextMenuPrimitive.Trigger asChild disabled={none}>
        {children}
      </ContextMenuPrimitive.Trigger>
      {!none && (
        <ContextMenuPrimitive.Portal>
          <ContextMenuPrimitive.Content
            aria-label={label}
            className={cn(
              MENU_CONTENT_CLASS_NAME,
              'max-h-(--radix-context-menu-content-available-height) w-56 origin-(--radix-context-menu-content-transform-origin)',
            )}
          >
            {actions.map((action) => (
              <Action key={action.id} action={action} />
            ))}
          </ContextMenuPrimitive.Content>
        </ContextMenuPrimitive.Portal>
      )}
    </ContextMenuPrimitive.Root>
  );
}
