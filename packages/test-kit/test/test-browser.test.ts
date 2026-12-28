import { Hono } from 'hono';
import { setCookie } from 'hono/cookie';
import { afterEach, describe, expect, it } from 'vitest';
import { createTestBrowser } from '../src/test-browser.ts';
import { startTestServer, type TestServer } from '../src/test-server.ts';

let server: TestServer | undefined;
afterEach(() => server?.close());

const startServer = async (app: Hono) => {
  server = await startTestServer(() => app.fetch);
  return server.url;
};

describe('createTestBrowser', () => {
  it('keeps cookies between requests', async () => {
    const url = await startServer(
      new Hono()
        .get('/set', (context) => {
          setCookie(context, 'token', 'abc', { path: '/' });
          return context.body(null, 204);
        })
        .get('/read', (context) => context.text(context.req.header('cookie') ?? '')),
    );
    const browser = createTestBrowser();
    await browser.request(`${url}/set`);
    expect(await (await browser.request(`${url}/read`)).text()).toBe('token=abc');
  });

  it('follows redirects to the final page', async () => {
    const url = await startServer(
      new Hono()
        .get('/start', (context) => context.redirect('/middle'))
        .get('/middle', (context) => context.redirect('/end'))
        .get('/end', (context) => context.text('arrived')),
    );
    const page = await createTestBrowser().navigate(`${url}/start`);
    expect(page.url).toBe(`${url}/end`);
    expect(await page.response.text()).toBe('arrived');
  });

  it('submits the first form with its hidden fields', async () => {
    const url = await startServer(
      new Hono()
        .get('/form', (context) =>
          context.html(
            '<form method="post" action="/submit"><input type="hidden" name="xsrf" value="t0k3n"></form>',
          ),
        )
        .post('/submit', async (context) => context.json(await context.req.parseBody())),
    );
    const browser = createTestBrowser();
    const result = await browser.submitFirstForm(await browser.navigate(`${url}/form`), {
      confirm: 'yes',
    });
    expect(await result.response.json()).toEqual({ confirm: 'yes', xsrf: 't0k3n' });
  });
});
