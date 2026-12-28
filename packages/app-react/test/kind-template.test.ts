import { ApiError, relayed } from '@ismou-workspace/app-client';
import { stubFetch } from '@ismou-workspace/app-client/testing';
import { CORE_API_PATHS, fillPath } from '@ismou-workspace/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  contentDispositionFileName,
  fetchKindTemplate,
} from '../src/entities/kind-template.api.ts';

const TEMPLATE = relayed(
  fillPath(CORE_API_PATHS.entityKindTemplate, {
    type: 'drive.item',
    appId: 'office',
    kind: 'document',
  }),
);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('kind templates', () => {
  it('fetches the template in the language spoken, named as the app names it', async () => {
    const fetchMock = stubFetch({
      [`GET ${TEMPLATE}`]: () =>
        new Response('blank', {
          headers: {
            'content-type': 'application/vnd.oasis.opendocument.text',
            'content-disposition': `attachment; filename="Document.odt"; filename*=UTF-8''Document%20vierge.odt`,
          },
        }),
    });

    const file = await fetchKindTemplate('drive.item', 'office', 'document', 'fr');

    expect(file.name).toBe('Document vierge.odt');
    expect(file.type).toBe('application/vnd.oasis.opendocument.text');
    expect(await file.text()).toBe('blank');
    const url = new URL(String(fetchMock.mock.lastCall?.[0]), 'http://web.test');
    expect(url.searchParams.get('locale')).toBe('fr');
  });

  it('names it after the kind when the app gives no name', async () => {
    stubFetch({ [`GET ${TEMPLATE}`]: () => new Response('blank') });

    const file = await fetchKindTemplate('drive.item', 'office', 'document', 'en');

    expect(file.name).toBe('document');
  });

  it('fails with the core’s reason', async () => {
    stubFetch({
      [`GET ${TEMPLATE}`]: () =>
        Response.json({ error: { message: 'Office is unreachable.' } }, { status: 502 }),
    });

    const failure = fetchKindTemplate('drive.item', 'office', 'document', 'en');

    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toThrow('Office is unreachable.');
  });
});

describe('content disposition file names', () => {
  it.each([
    ['attachment; filename="report.docx"', 'report.docx'],
    ['attachment; filename=report.docx', 'report.docx'],
    ['inline; filename="say \\"hi\\".txt"', 'say "hi".txt'],
    [`attachment; filename="r_sum_.docx"; filename*=UTF-8''r%C3%A9sum%C3%A9.docx`, 'résumé.docx'],
    [`attachment; filename="fallback.docx"; filename*=UTF-8''%E0%A4%A.docx`, 'fallback.docx'],
    ['attachment', undefined],
    [null, undefined],
  ])('reads %s', (header, name) => {
    expect(contentDispositionFileName(header)).toBe(name);
  });
});
