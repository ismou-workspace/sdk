import * as React from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { linkStyles } from '../act/link.tsx';
import { cn } from '../lib/cn.ts';
import { CodeAnswer } from './code-answer.tsx';
import { SourceChip } from './source-chip.tsx';

export interface TextSource {
  /** The address as the text links to it. */
  url: string;
  /** The site's name. */
  name: string;
  /** The site's icon. */
  icon?: string | undefined;
}

export interface RichTextProps {
  /** Markdown. Raw HTML in it is shown as text, never run. */
  children: string;
  /** A link to one of these is drawn as its pill. */
  sources?: readonly TextSource[];
  className?: string;
}

const heading = 'font-medium';
const list = 'grid gap-2 pl-6';

/** A long answer: headings, lists, bold, and its sources in the sentence. */
export const RichText = React.memo(function RichText({
  children,
  sources,
  className,
}: RichTextProps) {
  const components = React.useMemo<Components>(
    () => ({
      h1: ({ node: _node, ...props }) => <h3 className={heading} {...props} />,
      h2: ({ node: _node, ...props }) => <h3 className={heading} {...props} />,
      h3: ({ node: _node, ...props }) => <h4 className={heading} {...props} />,
      ul: ({ node: _node, ...props }) => <ul className={cn(list, 'list-disc')} {...props} />,
      ol: ({ node: _node, ...props }) => <ol className={cn(list, 'list-decimal')} {...props} />,
      strong: ({ node: _node, ...props }) => <b className="font-medium" {...props} />,
      a: ({ node: _node, href = '', children: words }) => {
        const source = sources?.find((candidate) => candidate.url === href);
        return source ? (
          <SourceChip name={source.name} href={href} icon={source.icon} />
        ) : (
          <a href={href} target="_blank" rel="noreferrer noopener" className={linkStyles}>
            {words}
          </a>
        );
      },
      pre: ({ node, children: inside }) => {
        const code = node?.children[0];
        if (code?.type !== 'element') return <pre>{inside}</pre>;
        const classes = code.properties.className;
        const language = Array.isArray(classes)
          ? classes.map(String).find((name) => name.startsWith('language-'))
          : undefined;
        const source = code.children.map((child) => ('value' in child ? child.value : '')).join('');
        return (
          <CodeAnswer
            code={source.replace(/\n$/, '')}
            language={language?.slice('language-'.length)}
          />
        );
      },
      code: ({ node: _node, ...props }) => (
        <code className="rounded-word bg-mist-deep px-1 font-mono text-code" {...props} />
      ),
      table: ({ node: _node, ...props }) => (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse tabular-nums" {...props} />
        </div>
      ),
      th: ({ node: _node, ...props }) => (
        <th className="border-line border-b py-2 pr-5 text-left font-normal text-grey" {...props} />
      ),
      td: ({ node: _node, ...props }) => (
        <td className="border-line border-b py-2 pr-5" {...props} />
      ),
      img: ({ node: _node, alt, ...props }) => (
        <img alt={alt} className="max-w-full rounded-inner" {...props} />
      ),
    }),
    [sources],
  );
  return (
    <div className={cn('grid min-w-0 grid-cols-1 gap-3 wrap-anywhere', className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
});
