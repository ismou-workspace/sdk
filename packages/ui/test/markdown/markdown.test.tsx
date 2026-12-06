import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Markdown } from '../../src/markdown/markdown.tsx';

afterEach(cleanup);

describe('Markdown', () => {
  it('draws tables and task lists of the GitHub flavour', () => {
    render(<Markdown>{'| Fruit | Price |\n| --- | --- |\n| Apple | 2 |\n\n- [x] Done'}</Markdown>);

    expect(screen.getByRole('table')).toBeDefined();
    expect(screen.getByRole('cell', { name: 'Apple' })).toBeDefined();
    expect(screen.getByRole('checkbox')).toHaveProperty('checked', true);
  });

  it('shows raw HTML as text and unsafe links as plain text', () => {
    render(<Markdown>{'<b>bold</b> [click](javascript:alert(1))'}</Markdown>);

    expect(document.querySelector('b')).toBeNull();
    expect(screen.getByText('click').closest('a')).toBeNull();
  });

  it('opens outside links in a new tab', () => {
    render(<Markdown>{'[Ismou](https://example.org)'}</Markdown>);

    expect(screen.getByRole('link', { name: 'Ismou' }).getAttribute('target')).toBe('_blank');
  });

  it('lets the app draw some links and rewrite addresses', () => {
    render(
      <Markdown
        transformUrl={(url) => url.replace('app:', 'https://app.example/')}
        renderLink={({ href, children }) =>
          href.startsWith('https://app.example/') ? <mark>{children}</mark> : undefined
        }
      >
        {'[report](app:report.pdf) and [site](https://example.org)'}
      </Markdown>,
    );

    expect(screen.getByText('report').tagName).toBe('MARK');
    expect(screen.getByRole('link', { name: 'site' })).toBeDefined();
  });

  it('hands fenced blocks to the renderer of their language, incomplete while arriving', () => {
    const chart = vi.fn(({ code, complete }: { code: string; complete: boolean }) => (
      <output>{`${code}|${complete}`}</output>
    ));
    const blocks = { chart };
    const { rerender } = render(
      <Markdown blocks={blocks} streaming>
        {'Here:\n\n```chart\n{"a":'}
      </Markdown>,
    );
    expect(screen.getByRole('status').textContent).toBe('{"a":|false');

    rerender(
      <Markdown blocks={blocks} streaming>
        {'Here:\n\n```chart\n{"a":1}\n```\n\nDone'}
      </Markdown>,
    );
    expect(screen.getByRole('status').textContent).toBe('{"a":1}|true');
  });

  it('shows other fenced blocks as code with their language', () => {
    render(<Markdown>{'```python\nprint(1)\n```'}</Markdown>);

    expect(screen.getByText('python')).toBeDefined();
    expect(screen.getByText('print(1)')).toBeDefined();
  });
});
