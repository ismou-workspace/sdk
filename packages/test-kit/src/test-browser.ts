import { parse as parseHtml } from 'node-html-parser';
import { CookieJar } from 'tough-cookie';

const MAX_REDIRECTS = 15;

export interface VisitedPage {
  response: Response;
  url: string;
}

/**
 * A scriptless browser for HTTP-level tests: a real cookie jar (tough-cookie),
 * cross-origin redirects, and submission of auto-submitting HTML forms.
 */
export function createTestBrowser() {
  const cookies = new CookieJar();

  async function request(url: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    headers.set('origin', new URL(url).origin);
    const cookie = await cookies.getCookieString(url);
    if (cookie) headers.set('cookie', cookie);

    const response = await fetch(url, { ...init, headers, redirect: 'manual' });
    for (const setCookie of response.headers.getSetCookie()) {
      await cookies.setCookie(setCookie, url, { ignoreError: true });
    }
    return response;
  }

  /** Follows redirects across origins, returning the final response and URL. */
  async function navigate(url: string, init?: RequestInit): Promise<VisitedPage> {
    let currentUrl = url;
    let response = await request(currentUrl, init);
    for (let hops = 0; hops < MAX_REDIRECTS; hops += 1) {
      const location = response.headers.get('location');
      if (response.status < 300 || response.status >= 400 || !location) {
        return { response, url: currentUrl };
      }
      currentUrl = new URL(location, currentUrl).toString();
      response = await request(currentUrl);
    }
    throw new Error(`Too many redirects from ${url}.`);
  }

  return {
    request,
    navigate,

    sendJson(url: string, body: unknown, method = 'POST') {
      return request(url, {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
    },

    /**
     * Does what a browser does with a page that submits its first form by script:
     * posts the form's fields (plus `extraFields`) and follows the redirects.
     */
    async submitFirstForm(page: VisitedPage, extraFields: Record<string, string> = {}) {
      const form = parseHtml(await page.response.text()).querySelector('form');
      if (!form) throw new Error(`No form on ${page.url}.`);
      const fields = new URLSearchParams(extraFields);
      for (const input of form.querySelectorAll('input[name]')) {
        fields.set(input.getAttribute('name') ?? '', input.getAttribute('value') ?? '');
      }
      return navigate(new URL(form.getAttribute('action') ?? page.url, page.url).toString(), {
        method: form.getAttribute('method')?.toUpperCase() ?? 'GET',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: fields,
      });
    },
  };
}

export type TestBrowser = ReturnType<typeof createTestBrowser>;
