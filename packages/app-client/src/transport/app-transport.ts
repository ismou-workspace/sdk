import { appPath } from './app-path.ts';

/** What sending a multipart form needs besides the form. */
export interface UploadRequest {
  /** Called as the body goes out, with the share sent so far (0 to 1). */
  onProgress?: (sent: number) => void;
  signal?: AbortSignal;
}

/** The answer to a form sent: its status and its body, as text. */
export interface UploadResponse {
  status: number;
  text: string;
}

/**
 * How a client reaches its app's server: a web page on its own origin, with the session's
 * cookie; a native client at the app's address, with its native session as a Bearer token. One
 * per runtime (a page, a mobile app), set once with `setAppTransport` before anything is asked.
 */
export interface AppTransport {
  /**
   * The address of a path of the app (`/api/files`): what `fetch` reaches, and what a picture or
   * a link may point at. An address already made (a URL) comes back as it is.
   */
  url(path: string): string;
  /** Sends a request to a path of the app, or to an address `url` made. */
  fetch(path: string, init?: RequestInit): Promise<Response>;
  /**
   * Sends a multipart form (`POST`), telling how much of it went out: `fetch` can't tell,
   * `XMLHttpRequest` can.
   */
  upload(path: string, form: FormData, request?: UploadRequest): Promise<UploadResponse>;
}

/** An upload cancelled: an `AbortError`, as `fetch` throws one. */
function abortError(): Error {
  const error = new Error('The upload was cancelled.');
  error.name = 'AbortError';
  return error;
}

/** Sends a form with `XMLHttpRequest`, as `configure` sets it up (credentials, headers). */
export function xhrUpload(
  url: string,
  form: FormData,
  { onProgress, signal }: UploadRequest,
  configure: (request: XMLHttpRequest) => void,
): Promise<UploadResponse> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    const request = new XMLHttpRequest();
    request.open('POST', url);
    request.setRequestHeader('Accept', 'application/json');
    configure(request);
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    });
    request.addEventListener('load', () =>
      resolve({ status: request.status, text: request.responseText }),
    );
    request.addEventListener('error', () => resolve({ status: 0, text: '' }));
    request.addEventListener('abort', () => reject(signal?.reason ?? abortError()));
    signal?.addEventListener('abort', () => request.abort(), { once: true });
    request.send(form);
  });
}

/**
 * A web page's way: paths on the page's origin, under the app's base path (`appPath`), with the
 * session's cookie.
 */
export const sameOriginTransport: AppTransport = {
  url: appPath,
  fetch: (path, init) => fetch(appPath(path), { ...init, credentials: 'same-origin' }),
  upload: (path, form, request = {}) =>
    xhrUpload(appPath(path), form, request, (xhr) => {
      xhr.withCredentials = true;
    }),
};

let current: AppTransport = sameOriginTransport;

/** Sets how this runtime reaches its app (a native client's transport); a web page keeps the default. */
export function setAppTransport(transport: AppTransport): void {
  current = transport;
}

/** How this runtime reaches its app. */
export function appTransport(): AppTransport {
  return current;
}

/** The address of a path of the app, for a picture or a link (`AppTransport.url`). */
export function appUrl(path: string): string {
  return current.url(path);
}
