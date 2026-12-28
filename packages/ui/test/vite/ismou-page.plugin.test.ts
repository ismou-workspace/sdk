import { join } from 'node:path';
import { build } from 'vite';
import { describe, expect, it } from 'vitest';
import { ismouPage } from '../../src/vite/ismou-page.plugin.ts';

describe('ismouPage', () => {
  it('gives the built page its icon, tint, viewport and the font’s preload', async () => {
    const root = join(import.meta.dirname, 'page');
    const result = await build({
      root,
      base: '/apps/mail/',
      logLevel: 'silent',
      plugins: [ismouPage('mail')],
      build: { write: false, assetsInlineLimit: 0 },
    });
    const output = (Array.isArray(result) ? result : [result]).flatMap((r) =>
      'output' in r ? r.output : [],
    );
    const html = String(
      output.find((file) => file.fileName === 'index.html' && file.type === 'asset')?.[
        'source' as never
      ],
    );

    expect(html).toContain('<html data-tint="blue" lang="en">');
    expect(html).toMatch(
      /<link rel="icon" type="image\/svg\+xml" href="\/apps\/mail\/assets\/icon-mail-[0-9a-f]{8}\.svg">/,
    );
    expect(html).toContain('interactive-widget=resizes-content');
    expect(html).toContain('<meta name="theme-color" content="#d6e8ff">');
    expect(html).toMatch(
      /<link rel="preload" as="font" type="font\/woff2" crossorigin href="\/apps\/mail\/assets\/host-grotesk-latin-wght-normal[-\w]*\.woff2">/,
    );
    expect(output.some((file) => /icon-mail-\w+\.svg$/.test(file.fileName))).toBe(true);
  });
});
