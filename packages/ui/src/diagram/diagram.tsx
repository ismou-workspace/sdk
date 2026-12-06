import { useSharedMessages } from '@ismou-workspace/translations/react';
import type { Mermaid } from 'mermaid';
import * as React from 'react';
import { Caption } from '../components/caption.tsx';
import { CodeBlock } from '../components/code.tsx';
import { Skeleton } from '../components/skeleton.tsx';
import { cn } from '../lib/cn.ts';

export interface DiagramProps {
  /** The diagram, in Mermaid's language (`flowchart LR; A --> B`). */
  source: string;
  /** Its source is still arriving: a placeholder shows until it is whole. */
  pending?: boolean;
  className?: string;
}

let mermaidLoader: Promise<Mermaid> | undefined;

/**
 * Mermaid, loaded the first time a diagram is drawn (it is large), and set up once: strict
 * security (no scripts, no outside links in the drawing), our font, a quiet theme.
 */
function loadMermaid(): Promise<Mermaid> {
  mermaidLoader ??= import('mermaid').then(({ default: mermaid }) => {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'neutral',
      fontFamily: 'inherit',
      suppressErrorRendering: true,
    });
    return mermaid;
  });
  return mermaidLoader;
}

type DrawState = { status: 'drawing' } | { status: 'drawn'; svg: string } | { status: 'failed' };

/**
 * A diagram written in Mermaid (a flowchart, a sequence, a timeline…), drawn on a card. A
 * source that doesn't parse shows as it is, with a word saying it couldn't be drawn.
 */
export function Diagram({ source, pending = false, className }: DiagramProps) {
  const t = useSharedMessages().ui.diagram;
  // Mermaid draws into an element of this id: plain characters only.
  const id = `diagram-${React.useId().replace(/[^\w-]/g, '')}`;
  const [state, setState] = React.useState<DrawState>({ status: 'drawing' });

  React.useEffect(() => {
    if (pending) return;
    let cancelled = false;
    setState({ status: 'drawing' });
    loadMermaid()
      .then((mermaid) => mermaid.render(id, source))
      .then(({ svg }) => {
        if (!cancelled) setState({ status: 'drawn', svg });
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'failed' });
      });
    return () => {
      cancelled = true;
    };
  }, [id, source, pending]);

  if (pending || state.status === 'drawing') {
    return <Skeleton data-slot="diagram" className={cn('h-48 rounded-xl', className)} />;
  }
  if (state.status === 'failed') {
    return (
      <div data-slot="diagram" className={cn('flex flex-col gap-2', className)}>
        <CodeBlock>{source}</CodeBlock>
        <Caption>{t.failed}</Caption>
      </div>
    );
  }
  return (
    <div
      data-slot="diagram"
      className={cn(
        'flex justify-center overflow-x-auto rounded-xl border bg-card p-4 [&_svg]:h-auto [&_svg]:max-w-full',
        className,
      )}
      // Drawn by Mermaid under its strict security level: sanitized, without scripts.
      dangerouslySetInnerHTML={{ __html: state.svg }}
    />
  );
}
