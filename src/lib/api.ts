export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const embedded = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { 'X-SSR-Client': 'web' };
  if (embedded) headers['X-SSR-Embedded'] = '1';
  const isFile = body instanceof Blob;
  if (body !== undefined) headers['Content-Type'] = isFile ? 'application/octet-stream' : 'application/json';

  let response: Response;
  try {
    response = await fetch(`/api${url}`, {
      method,
      headers,
      credentials: 'same-origin',
      body: body === undefined ? undefined : isFile ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'No connection. Please check your internet and try again.');
  }
  const data = await response.json().catch(() => null);
  // The screens are newer than the server that answers them.
  if (response.status === 404 && data?.error === 'Endpoint not found.') {
    throw new ApiError(
      404,
      import.meta.env.DEV
        ? 'The website server is an older version. Replace server.ts and the server folder, stop the running server with Ctrl+C, and start it again.'
        : 'The website is being updated. Please try again in a few minutes.'
    );
  }
  // The host answered instead of our server, so the screens are online without a server behind them.
  if (data === null && [404, 405].includes(response.status)) {
    throw new ApiError(response.status, 'The website server is not running on this hosting yet.');
  }
  if (!response.ok || data === null) {
    throw new ApiError(
      response.status,
      data?.error || 'Something went wrong. Please try again.',
      data?.fieldErrors
    );
  }
  return data as T;
}

export const api = {
  get: <T>(url: string) => request<T>('GET', url),
  post: <T>(url: string, body: unknown = {}) => request<T>('POST', url, body),
  put: <T>(url: string, body: unknown) => request<T>('PUT', url, body),
  patch: <T>(url: string, body: unknown) => request<T>('PATCH', url, body),
  del: <T>(url: string) => request<T>('DELETE', url),
};

export function errorText(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';
}
