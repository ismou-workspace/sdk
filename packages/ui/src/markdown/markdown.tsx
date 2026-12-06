import type { Element, ElementContent } from 'hast';
import * as React from 'react';
import ReactMarkdown, { type Components, defaultUrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Code } from '../components/code.tsx';
import { Separator } from '../components/separator.tsx';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/table.tsx';
import { cn } from '../lib/cn.ts';
import { HighlightedCode } from './highlighted-code.tsx';

/** A fenced block of the text, handed to the renderer of its language. */
export interface MarkdownBlock {
  /** What the fence holds. */
  code: string;
  /** Whether its closing fence has arrived: a block still arriving holds part of its code. */
  complete: boolean;
}

export interface MarkdownLink {
  href: string;
  /** The link's text, as rendered. */
  children: React.ReactNode;
}

export interface MarkdownProps {
  /** The Markdown source (GitHub's flavour: tables, task lists, strikethrough, autolinks). */
  children: string;
  /**
   * Draws the fenced blocks of some languages itself (a chart, a diagram), by language:
   * `{ mermaid: ({ code, complete }) => <Diagram … /> }`. Other blocks show as code.
   */
  blocks?: Readonly<Record<string, (block: MarkdownBlock) => React.ReactNode>>;
  /** Draws some links itself (a citation as a `SourceBadge`); `undefined` keeps a plain link. */
  renderLink?: (link: MarkdownLink) => React.ReactNode | undefined;
  /**
   * Rewrites the address of each link and picture (`href`, `src`) as written, e.g. a scheme of
   * the app's own into one of its URLs. What it returns must be a web address: other schemes
   * (`javascript:`) are dropped, rewritten or not.
   */
  transformUrl?: (url: string, key: 'href' | 'src') => string;
  /** The text is still arriving: a block whose closing fence hasn't come is incomplete. */
  streaming?: boolean;
  className?: string;
}

const FENCE = /^ {0,3}(`{3,}|~{3,})/;

/**
 * Whether the source ends inside a fenced block (its closing fence not there yet). A fence closes
 * on a line of the same character, at least as long as the one that opened it.
 */
function endsInsideFence(source: string): boolean {
  let open: string | undefined;
  for (const line of source.split('\n')) {
    const fence = FENCE.exec(line)?.[1];
    if (!fence) continue;
    if (open === undefined) open = fence;
    else if (fence[0] === open[0] && fence.length >= open.length && line.trim() === fence) {
      open = undefined;
    }
  }
  return open !== undefined;
}

/** The text of a node of the syntax tree, as written. */
function textOf(nodes: readonly ElementContent[]): string {
  return nodes
    .map((node) => {
      if (node.type === 'text') return node.value;
      if (node.type === 'element') return textOf(node.children);
      return '';
    })
    .join('');
}

/** The language of a fenced block's `<code>`, from its `language-…` class. */
function languageOf(code: Element): string | undefined {
  const classes = code.properties.className;
  if (!Array.isArray(classes)) return undefined;
  const language = classes.find((name) => String(name).startsWith('language-'));
  return language === undefined ? undefined : String(language).slice('language-'.length);
}

const isExternal = (href: string) => /^https?:\/\//i.test(href);

/**
 * A text written in Markdown, drawn with the design system: paragraphs, headings, lists, tables,
 * quotes, code (coloured by language), links and pictures, spaced by one gap rather than
 * margins. Raw HTML in the source is shown as text, never run. Pass `streaming` while the text
 * arrives, so a fenced block still being written is drawn as incomplete.
 */
export const Markdown = React.memo(function Markdown({
  children: source,
  blocks,
  renderLink,
  transformUrl,
  streaming = false,
  className,
}: MarkdownProps) {
  const openAtEnd = streaming && endsInsideFence(source);

  const components = React.useMemo<Components>(
    () => ({
      p: ({ node: _node, ...props }) => <p {...props} />,
      h1: ({ node: _node, ...props }) => <h2 className="pt-2 font-semibold text-xl" {...props} />,
      h2: ({ node: _node, ...props }) => <h3 className="pt-2 font-semibold text-lg" {...props} />,
      h3: ({ node: _node, ...props }) => <h4 className="pt-1 font-semibold text-base" {...props} />,
      h4: ({ node: _node, ...props }) => <h5 className="font-semibold" {...props} />,
      h5: ({ node: _node, ...props }) => <h6 className="font-semibold" {...props} />,
      h6: ({ node: _node, ...props }) => (
        <h6 className="font-semibold text-muted-foreground" {...props} />
      ),
      ul: ({ node: _node, className: listClassName, ...props }) => (
        <ul
          className={cn(
            'flex list-disc flex-col gap-1 pl-5 marker:text-muted-foreground',
            // A task list draws its own boxes.
            listClassName?.includes('contains-task-list') && 'list-none pl-1',
          )}
          {...props}
        />
      ),
      ol: ({ node: _node, ...props }) => (
        <ol
          className="flex list-decimal flex-col gap-1 pl-5 marker:text-muted-foreground"
          {...props}
        />
      ),
      li: ({ node: _node, ...props }) => <li className="pl-1 [&>ol]:pt-1 [&>ul]:pt-1" {...props} />,
      input: ({ node: _node, ...props }) => (
        <input {...props} className="mr-2 size-3.5 align-middle accent-primary" />
      ),
      blockquote: ({ node: _node, ...props }) => (
        <blockquote
          className="flex flex-col gap-3 border-l-2 pl-4 text-muted-foreground"
          {...props}
        />
      ),
      hr: () => <Separator />,
      strong: ({ node: _node, ...props }) => <strong className="font-semibold" {...props} />,
      del: ({ node: _node, ...props }) => (
        <del className="text-muted-foreground line-through" {...props} />
      ),
      table: ({ node: _node, ...props }) => (
        <div className="rounded-lg border">
          <Table {...props} />
        </div>
      ),
      thead: ({ node: _node, ...props }) => <TableHeader {...props} />,
      tbody: ({ node: _node, ...props }) => <TableBody {...props} />,
      tr: ({ node: _node, ...props }) => <TableRow {...props} />,
      th: ({ node: _node, ...props }) => <TableHead {...props} />,
      td: ({ node: _node, ...props }) => <TableCell className="whitespace-normal" {...props} />,
      img: ({ node: _node, src, alt }) =>
        typeof src === 'string' && src !== '' ? (
          <img
            src={src}
            alt={alt ?? ''}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="max-h-96 max-w-full rounded-lg"
          />
        ) : null,
      a: ({ node: _node, href, children }) => {
        if (!href) return <span>{children}</span>;
        const custom = renderLink?.({ href, children });
        if (custom !== undefined) return custom;
        return (
          <a
            href={href}
            {...(isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="rounded-sm font-medium underline decoration-muted-foreground/50 underline-offset-4 outline-none hover:decoration-foreground focus-ring"
          >
            {children}
          </a>
        );
      },
      code: ({ node: _node, children }) => (
        <Code className="rounded-sm bg-muted px-1 py-0.5">{children}</Code>
      ),
      pre: ({ node }) => {
        const code = node?.children.find(
          (child): child is Element => child.type === 'element' && child.tagName === 'code',
        );
        if (!code) return null;
        const text = textOf(code.children).replace(/\n$/, '');
        const language = languageOf(code);
        // Only the last block of the text can still be arriving.
        const complete = !(openAtEnd && node?.position?.end.offset === source.length);
        const render = language === undefined ? undefined : blocks?.[language];
        if (render) return <>{render({ code: text, complete })}</>;
        return <HighlightedCode code={text} language={language} highlight={complete} />;
      },
    }),
    [blocks, renderLink, openAtEnd, source.length],
  );

  return (
    <div
      data-slot="markdown"
      className={cn('flex min-w-0 flex-col gap-3 break-words text-sm leading-relaxed', className)}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={components}
        urlTransform={(url, key) =>
          defaultUrlTransform(
            transformUrl ? transformUrl(url, key === 'src' ? 'src' : 'href') : url,
          )
        }
      >
        {source}
      </ReactMarkdown>
    </div>
  );
});
