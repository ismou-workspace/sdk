import { useSharedMessages } from '@ismou-workspace/translations/react';
import { ArrowDownIcon } from '@phosphor-icons/react';
import type * as React from 'react';
import { Button } from '../components/button.tsx';
import { cn } from '../lib/cn.ts';
import { Stack } from './stack.tsx';
import { useStickToBottom } from './use-stick-to-bottom.ts';

export interface ChatThreadProps {
  /** The messages, oldest first. */
  children?: React.ReactNode;
  /**
   * Floating at the top of the messages, which slide under it, fading out at the panel's edge (a
   * conversation's header: who answers). It lets the pointer through to the messages: it is there
   * to be read, and what it draws over them brings its own background. Not shown before the first
   * message, where the `intro` stands.
   */
  header?: React.ReactNode;
  /** Under the messages, always in view: the `ChatComposer`. */
  composer: React.ReactNode;
  /**
   * Changing it glides to the end and follows it again, even if people had scrolled up: pass the
   * id of the message the person just sent.
   */
  followKey?: string;
  /**
   * Changing it tells that new content arrived (a new bubble of the assistant): a person who
   * scrolled up is not moved, but the button that brings them back pulses once for it.
   */
  arrivalKey?: string | number;
  /**
   * A conversation not started yet: what welcomes people (the assistant's mascot), shown in place
   * of the messages with the composer right under it, both a third of the way down the panel,
   * where the eye finds them centered. Leave it out once there are messages.
   */
  intro?: React.ReactNode;
  /**
   * With the `intro`: what goes on under the composer (a project's conversations and files), the
   * panel scrolling when it is long.
   */
  introFooter?: React.ReactNode;
  /**
   * Once there are messages: a quiet note under the composer, about the conversation (an
   * `InlineNote`: that it grew long).
   */
  note?: React.ReactNode;
  className?: string;
}

/**
 * A conversation filling its panel: the messages in a readable column, scrolling, and the
 * composer under them. The thread stays at its end while text arrives, gliding with it, unless
 * people scrolled up to read: it then holds still, and a soft button (a dot on it, pulsing once for
 * each thing that arrives meanwhile) brings them back to the latest message. Before the first message,
 * its `intro` and the composer stand together a little above the middle of the panel.
 */
export function ChatThread({
  children,
  header,
  composer,
  followKey,
  arrivalKey,
  intro,
  introFooter,
  note,
  className,
}: ChatThreadProps) {
  if (intro !== undefined) {
    return (
      <div
        data-slot="chat-thread"
        data-empty=""
        className={cn('scrollbar-quiet flex h-full min-h-0 flex-col overflow-y-auto', className)}
      >
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-(--frame-gutter) py-8">
          {/* Twice the room below as above: what sits at the exact middle looks low. */}
          <div className="grow" />
          <div className="flex flex-col gap-6">
            <div className="flex flex-col items-center gap-4 text-center">{intro}</div>
            {composer}
            {introFooter}
          </div>
          <div className="grow-2" />
        </div>
      </div>
    );
  }
  return (
    <ChatConversation
      composer={composer}
      header={header}
      followKey={followKey}
      arrivalKey={arrivalKey}
      note={note}
      className={className}
    >
      {children}
    </ChatConversation>
  );
}

/** The thread once it has messages: they scroll, the composer stays under them. */
function ChatConversation({
  children,
  header,
  composer,
  followKey,
  arrivalKey,
  note,
  className,
}: Omit<ChatThreadProps, 'intro' | 'introFooter'>) {
  const t = useSharedMessages().ui.chatThread;
  const { scrollRef, contentRef, atEnd, hasNew, onScroll, scrollToLatest } =
    useStickToBottom(followKey);

  return (
    <div data-slot="chat-thread" className={cn('flex h-full min-h-0 flex-col', className)}>
      <div
        ref={scrollRef}
        data-slot="chat-thread-scroller"
        onScroll={onScroll}
        className="scrollbar-quiet min-h-0 flex-1 overflow-y-auto"
      >
        {/*
          One thread: its header sticks to the top, its composer to the bottom, and the messages
          slide under both, fading out in panel-coloured gradients. Growing (a composer taller
          as text is typed, a streaming answer), it is not followed: `useStickToBottom` glides to the end once, for a sent message.
        */}
        <div ref={contentRef} className="flex min-h-full flex-col">
          {header && (
            <div data-slot="chat-thread-header" className="pointer-events-none sticky top-0 z-10">
              <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-panel to-transparent" />
              <div className="relative mx-auto w-full max-w-3xl px-(--frame-gutter) pt-3">
                {header}
              </div>
            </div>
          )}
          <div className="mx-auto flex w-full max-w-3xl grow flex-col gap-8 px-(--frame-gutter) pt-4 pb-8">
            {children}
          </div>
          <div
            data-slot="chat-thread-composer"
            className="sticky bottom-0 z-10 bg-gradient-to-t from-panel from-60% to-transparent"
          >
            <div className="relative mx-auto w-full max-w-3xl px-(--frame-gutter) pt-10 pb-4">
              {!atEnd && (
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={hasNew ? t.newContent : t.scrollToLatest}
                  title={hasNew ? t.newContent : t.scrollToLatest}
                  onClick={scrollToLatest}
                  // Just above the composer, and opaque when hovered: messages slide under it.
                  className="-translate-x-1/2 absolute top-0 left-1/2 rounded-full hover:bg-muted motion-safe:animate-soft-in"
                >
                  <ArrowDownIcon />
                  {hasNew && (
                    <span
                      key={arrivalKey}
                      data-slot="chat-thread-new"
                      aria-hidden
                      className="-top-0.5 -right-0.5 absolute size-2.5 rounded-full bg-primary ring-2 ring-panel motion-safe:animate-arrival-pulse"
                    />
                  )}
                </Button>
              )}
              <Stack gap="xs">
                {composer}
                {note}
              </Stack>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
