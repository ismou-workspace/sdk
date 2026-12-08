import type * as React from 'react';
import { cn } from '../lib/cn.ts';
import type { EntityMenuAction } from './entity-menu.tsx';
import { IconButton, MenuButton } from './icon-button.tsx';
import { Separator } from './separator.tsx';
import { TooltipProvider } from './tooltip.tsx';

export interface ButtonGroupProps extends React.ComponentProps<'div'> {
  /** What the buttons are about together: "Reply and forward". */
  'aria-label': string;
}

/**
 * A few `IconButton`s that go together (reply, reply all, forward), held in one quiet pill:
 * their icons muted until hovered, their tooltips following one another as the pointer moves.
 */
export function ButtonGroup({ className, children, ...props }: ButtonGroupProps) {
  return (
    <TooltipProvider>
      {/* biome-ignore lint/a11y/useSemanticElements: a group of buttons, not of a form's fields. */}
      <div
        role="group"
        data-slot="button-group"
        className={cn(
          'inline-flex items-center gap-0.5 rounded-md border bg-card p-0.5 text-muted-foreground shadow-xs',
          className,
        )}
        {...props}
      >
        {children}
      </div>
    </TooltipProvider>
  );
}

function actionLabel(action: EntityMenuAction): string {
  return typeof action.label === 'string' ? action.label : action.id;
}

function ActionButton({ action }: { action: EntityMenuAction }) {
  if (action.choices) {
    return (
      <MenuButton
        label={actionLabel(action)}
        icon={action.icon}
        items={action.choices}
        align="start"
        disabled={action.disabled}
      />
    );
  }
  return (
    <IconButton
      label={actionLabel(action)}
      icon={action.icon}
      disabled={action.disabled}
      onClick={action.onSelect}
      className={cn(action.destructive && 'hover:bg-danger-soft hover:text-danger-foreground')}
    />
  );
}

export interface EntityActionGroupProps {
  /** Accessible name of the group: "Actions for Quarterly report". */
  label: string;
  /** The actions of the entity's `EntityMenu`: each with its icon, which shows alone. */
  actions: EntityMenuAction[];
}

/**
 * An entity's actions laid out as icon buttons in a `ButtonGroup`, where there is room for them
 * all (the head of its detail panel) rather than behind its menu: in the menu's order, what puts
 * it aside or destroys it last, after a divider; an action with choices opens them under it.
 */
export function EntityActionGroup({ label, actions }: EntityActionGroupProps) {
  if (actions.length === 0) return null;
  const regular = actions.filter((action) => !action.destructive && !action.aside);
  const last = [
    ...actions.filter((action) => action.aside && !action.destructive),
    ...actions.filter((action) => action.destructive),
  ];
  return (
    <ButtonGroup aria-label={label}>
      {regular.map((action) => (
        <ActionButton key={action.id} action={action} />
      ))}
      {regular.length > 0 && last.length > 0 && (
        <Separator orientation="vertical" className="mx-0.5 data-[orientation=vertical]:h-5" />
      )}
      {last.map((action) => (
        <ActionButton key={action.id} action={action} />
      ))}
    </ButtonGroup>
  );
}
