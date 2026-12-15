import { useSharedMessages } from '@ismou-workspace/translations/react';
import { CaretRightIcon, CheckIcon, DotsThreeVerticalIcon } from '@phosphor-icons/react';
import { ContextMenu as ContextMenuPrimitive } from 'radix-ui';
import * as React from 'react';
import { cn } from '../lib/cn.ts';
import { Button } from './button.tsx';
import {
  MENU_CHECKABLE_ITEM_CLASS_NAME,
  MENU_CONTENT_CLASS_NAME,
  MENU_ITEM_CLASS_NAME,
  MENU_SEPARATOR_CLASS_NAME,
} from './dropdown-menu.tsx';

/** One choice of an action's submenu, e.g. a book of "Move to", a kind of "New". */
export interface EntityMenuChoice {
  id: string;
  label: React.ReactNode;
  /**
   * Drawn before the label: a Phosphor icon, or an `IconImage`. Give every choice of a submenu
   * one, or none: a submenu with icons leaves no room for check marks.
   */
  icon?: React.ReactNode;
  /** The current choice: shown with a check mark. */
  checked?: boolean;
  disabled?: boolean;
  /** Starts a group of choices: a divider sets it apart from those before. */
  startsGroup?: boolean;
  onSelect: () => void;
}

/** One entry of an entity's menu. */
export interface EntityMenuAction {
  id: string;
  label: React.ReactNode;
  /** A Phosphor icon, drawn before the label. */
  icon?: React.ReactNode;
  /** An action that destroys or revokes: drawn in red, after the other ones and a divider. */
  destructive?: boolean;
  /**
   * An action that puts the entity aside without destroying it (archive): after the divider,
   * before the destructive ones, not in red.
   */
  aside?: boolean;
  disabled?: boolean;
  /** What the action does. Leave it out when `choices` opens a submenu instead. */
  onSelect?: () => void;
  /** Opens a submenu of choices instead of acting. An empty list disables the action. */
  choices?: EntityMenuChoice[];
}

interface EntityMenuContextValue {
  label: string;
  open: boolean;
  /** Opens the menu below `anchor`, as a right-click on the entity would. */
  openFrom: (anchor: HTMLElement) => void;
}

const EntityMenuContext = React.createContext<EntityMenuContextValue | undefined>(undefined);

export interface EntityMenuProps {
  /** Accessible name of the menu and of its `EntityMenuButton`, e.g. "Actions for Ada". */
  label: string;
  /** What the account may do with the entity; an empty list leaves the entity without a menu. */
  actions: readonly EntityMenuAction[];
  /**
   * The entity's element (a row, a sidebar item): right-clicking it, or pressing the context-menu
   * key while it is focused, opens the menu. It must accept a ref and event handlers.
   */
  children: React.ReactElement;
  /**
   * Runs as the menu opens, before it shows: e.g. to select the entity it acts on. What it
   * changes renders together with the menu, so `actions` can follow it.
   */
  onOpen?: () => void;
}

function ActionItem({ action }: { action: EntityMenuAction }) {
  const variant = action.destructive ? 'destructive' : 'default';
  if (!action.choices) {
    return (
      <ContextMenuPrimitive.Item
        data-variant={variant}
        disabled={action.disabled}
        onSelect={action.onSelect}
        className={MENU_ITEM_CLASS_NAME}
      >
        {action.icon}
        {action.label}
      </ContextMenuPrimitive.Item>
    );
  }
  const withIcons = action.choices.some((choice) => choice.icon !== undefined);
  return (
    <ContextMenuPrimitive.Sub>
      <ContextMenuPrimitive.SubTrigger
        data-variant={variant}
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
          {action.choices.map((choice, index) => (
            <React.Fragment key={choice.id}>
              {choice.startsGroup && index > 0 && (
                <ContextMenuPrimitive.Separator className={MENU_SEPARATOR_CLASS_NAME} />
              )}
              <ContextMenuPrimitive.Item
                disabled={choice.disabled}
                onSelect={choice.onSelect}
                className={withIcons ? MENU_ITEM_CLASS_NAME : MENU_CHECKABLE_ITEM_CLASS_NAME}
              >
                {withIcons
                  ? choice.icon
                  : choice.checked && (
                      <span className="pointer-events-none absolute left-2 flex size-4 items-center justify-center">
                        <CheckIcon />
                      </span>
                    )}
                <span className="truncate">{choice.label}</span>
              </ContextMenuPrimitive.Item>
            </React.Fragment>
          ))}
        </ContextMenuPrimitive.SubContent>
      </ContextMenuPrimitive.Portal>
    </ContextMenuPrimitive.Sub>
  );
}

/**
 * The menu of one entity (a contact, a book, an account, an app): it opens on a right-click of
 * the entity, and from an `EntityMenuButton` placed anywhere inside `EntityMenu`, so both show
 * the same actions. Actions that destroy come last, after a divider.
 *
 * ```tsx
 * <EntityMenu label={`Actions for ${name}`} actions={actions}>
 *   <li>… <EntityMenuButton /></li>
 * </EntityMenu>
 * ```
 */
export function EntityMenu({ label, actions, children, onOpen }: EntityMenuProps) {
  const [open, setOpen] = React.useState(false);
  const trigger = React.useRef<HTMLElement>(null);

  const openFrom = React.useCallback((anchor: HTMLElement) => {
    const target = trigger.current;
    if (!target) return;
    const { left, bottom } = anchor.getBoundingClientRect();
    // The same event as a right-click: the menu opens there, aligned under the anchor.
    target.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        button: 2,
        clientX: left,
        clientY: bottom + 4,
      }),
    );
  }, []);

  const context = React.useMemo(() => ({ label, open, openFrom }), [label, open, openFrom]);

  if (actions.length === 0) return children;

  const regular = actions.filter((action) => !action.destructive && !action.aside);
  // After the divider: what puts the entity aside, then what destroys it.
  const destructive = [
    ...actions.filter((action) => action.aside && !action.destructive),
    ...actions.filter((action) => action.destructive),
  ];

  return (
    <EntityMenuContext.Provider value={context}>
      <ContextMenuPrimitive.Root
        onOpenChange={(next) => {
          if (next) onOpen?.();
          setOpen(next);
        }}
      >
        <ContextMenuPrimitive.Trigger asChild ref={trigger}>
          {children}
        </ContextMenuPrimitive.Trigger>
        <ContextMenuPrimitive.Portal>
          <ContextMenuPrimitive.Content
            aria-label={label}
            className={cn(
              MENU_CONTENT_CLASS_NAME,
              'max-h-(--radix-context-menu-content-available-height) w-56 origin-(--radix-context-menu-content-transform-origin)',
            )}
          >
            {regular.map((action) => (
              <ActionItem key={action.id} action={action} />
            ))}
            {regular.length > 0 && destructive.length > 0 && (
              <ContextMenuPrimitive.Separator className={MENU_SEPARATOR_CLASS_NAME} />
            )}
            {destructive.map((action) => (
              <ActionItem key={action.id} action={action} />
            ))}
          </ContextMenuPrimitive.Content>
        </ContextMenuPrimitive.Portal>
      </ContextMenuPrimitive.Root>
    </EntityMenuContext.Provider>
  );
}

export interface EntityMenuButtonProps
  extends Omit<React.ComponentProps<typeof Button>, 'onClick' | 'children'> {}

/**
 * The "More" button (three dots) of an entity: opens its `EntityMenu`, just like a right-click.
 * Renders nothing when the entity has no action.
 */
export function EntityMenuButton({ className, size = 'icon-sm', ...props }: EntityMenuButtonProps) {
  const menu = React.useContext(EntityMenuContext);
  const t = useSharedMessages();
  if (!menu) return null;
  return (
    <Button
      type="button"
      variant="ghost"
      size={size}
      aria-label={menu.label}
      title={t.common.moreActions}
      aria-haspopup="menu"
      aria-expanded={menu.open}
      data-state={menu.open ? 'open' : 'closed'}
      className={cn(
        'text-muted-foreground data-[state=open]:bg-accent data-[state=open]:text-foreground',
        className,
      )}
      {...props}
      onClick={(event) => {
        // Inside a row link, the click must not also open the link.
        event.preventDefault();
        event.stopPropagation();
        menu.openFrom(event.currentTarget);
      }}
    >
      <DotsThreeVerticalIcon />
    </Button>
  );
}
