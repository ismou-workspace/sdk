import { useSharedMessages } from '@ismou-workspace/translations/react';
import type { Mermaid } from 'mermaid';
import * as React from 'react';
import { TINTS, TOKENS } from '../brand/tints.ts';
import { cn } from '../lib/cn.ts';
import { RichBlock } from './rich-block.tsx';

let loader: Promise<Mermaid> | undefined;

/** The boxes take the pastels in turn, in the order they are declared. */
const NODE_PASTELS = (['blue', 'mint', 'peach', 'lilac'] as const)
  .map(
    (tint, index) =>
      `.nodes>.node:nth-child(4n+${index + 1}) :is(rect,polygon,circle,path){fill:${TINTS[tint].soft}!important}`,
  )
  .join('');

/** Mermaid's arrow head, and the dot the system ends a link with. */
const ARROW = 'M 0 0 L 10 5 L 0 10 z';
const DOT = 'M 5 1 a 4 4 0 1 0 0.01 0 z';

/** Mermaid is large: loaded the first time a drawing is asked, and dressed once as the system. */
function loadMermaid(): Promise<Mermaid> {
  loader ??= import('mermaid').then(({ default: mermaid }) => {
    const { ink, grey, edge, white } = TOKENS.colors;
    mermaid.initialize({
      startOnLoad: false,
      // No scripts and no outside links in the drawing.
      securityLevel: 'strict',
      suppressErrorRendering: true,
      theme: 'base',
      look: 'classic',
      // The layered layouts route on tracks with square turns; dagre draws the curves.
      layout: 'dagre',
      fontFamily: 'inherit',
      flowchart: { curve: 'basis', padding: 16 },
      themeVariables: {
        primaryTextColor: ink,
        lineColor: edge,
        textColor: ink,
        edgeLabelBackground: white,
        fontSize: '14px',
      },
      themeCSS: `.node rect{rx:24px;ry:24px}.node :is(rect,polygon,circle,path){stroke:none!important;filter:none!important}.node .nodeLabel{font-weight:500}.edgeLabel{color:${grey}}.edgePaths path{stroke-width:1.8px}.marker{fill:${ink}!important;stroke:none!important}${NODE_PASTELS}`,
    });
    return mermaid;
  });
  return loader;
}

/** A drawing redrawn with the system's pills and pastels, whatever wrote it. It slides. */
export function DiagramAnswer({
  source,
  pending = false,
  flat = false,
  className,
}: {
  /** In Mermaid's language. */
  source: string;
  /** Still arriving. */
  pending?: boolean;
  /** Inside a bubble: no card of its own. */
  flat?: boolean;
  className?: string;
}) {
  const t = useSharedMessages().ui.richBlock;
  const id = `diagram-${React.useId().replace(/[^\w-]/g, '')}`;
  const [drawn, setDrawn] = React.useState<{ source: string; svg?: string }>();

  React.useEffect(() => {
    if (pending) return;
    let cancelled = false;
    loadMermaid()
      .then((mermaid) => mermaid.render(id, source))
      .then(({ svg }) => {
        if (!cancelled) setDrawn({ source, svg: svg.replaceAll(ARROW, DOT) });
      })
      .catch(() => {
        if (!cancelled) setDrawn({ source });
      });
    return () => {
      cancelled = true;
    };
  }, [id, source, pending]);

  const done = !pending && drawn?.source === source ? drawn : undefined;
  return (
    <RichBlock
      coming={done ? undefined : t.drawing}
      failed={done && done.svg === undefined ? source : undefined}
      {...(className !== undefined && { className })}
    >
      <div
        {...(!flat && { 'data-surface': '' })}
        role="img"
        aria-label={t.diagram}
        className={cn('overflow-x-auto *:mx-auto', !flat && 'rounded-box bg-white p-5 shadow-rest')}
        // Mermaid's own drawing, in strict security: nothing from the source runs.
        dangerouslySetInnerHTML={{ __html: done?.svg ?? '' }}
      />
    </RichBlock>
  );
}
