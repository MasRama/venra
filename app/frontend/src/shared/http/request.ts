/** Sends one request to the server that delivered the page and reads its JSON answer. */
export type Send = <Answer>(method: string, path: string, body?: unknown) => Promise<Answer>;

/** `apiFetch` adds what every request needs, such as the CSRF token. */
export function createSend(baseUrl: string, apiFetch: typeof fetch): Send {
  const base = baseUrl.replace(/\/$/, '');
  return async (method, path, body) => {
    const form = body instanceof FormData;
    const response = await apiFetch(base + path, {
      method,
      ...(body !== undefined && { body: form ? body : JSON.stringify(body) }),
      ...(body !== undefined && !form && { headers: { 'Content-Type': 'application/json' } }),
    });
    return response.json();
  };
}

/** `?a=1&b=2` from the values that are present. */
export function queryString(values: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(values)) if (value !== undefined) query.set(name, String(value));
  return `?${query}`;
}
