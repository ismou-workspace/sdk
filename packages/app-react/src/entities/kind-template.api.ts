import { fetchResponse, relayed, withQuery } from '@ismou-workspace/app-client';
import { CORE_API_PATHS, fillPath } from '@ismou-workspace/contracts';

/**
 * The file name a `Content-Disposition` header gives (`filename*`, RFC 5987, before `filename`);
 * `undefined` without one.
 */
export function contentDispositionFileName(header: string | null): string | undefined {
  if (!header) return undefined;
  const extended = /filename\*\s*=\s*([^;]+)/i.exec(header)?.[1]?.trim();
  if (extended) {
    const encoded = extended.slice(extended.indexOf("''") + 2).replace(/^"|"$/g, '');
    try {
      return decodeURIComponent(encoded) || undefined;
    } catch {
      // A malformed encoding: the plain `filename` may still do.
    }
  }
  const plain = /filename\s*=\s*("((?:[^"\\]|\\.)*)"|[^;]+)/i.exec(header);
  const name = plain?.[2]?.replace(/\\(.)/g, '$1') ?? plain?.[1]?.trim();
  return name || undefined;
}

/**
 * The blank template an app offers for new entities of a kind (`hasTemplate`), in the language
 * spoken when the app has one per language: a file, named as the app names it (its extension
 * is the one new entities take).
 */
export async function fetchKindTemplate(
  type: string,
  appId: string,
  kind: string,
  locale: string,
  signal?: AbortSignal,
): Promise<File> {
  const path = relayed(fillPath(CORE_API_PATHS.entityKindTemplate, { type, appId, kind }));
  const response = await fetchResponse(withQuery(path, { locale }), { signal, accept: '*/*' });
  const blob = await response.blob();
  const name = contentDispositionFileName(response.headers.get('content-disposition')) ?? kind;
  return new File([blob], name, { type: blob.type });
}
