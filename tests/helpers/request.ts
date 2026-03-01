/**
 * Request builder helpers for API integration tests.
 * Routes accept plain `Request`, not NextRequest.
 */

export function makeRequest(
    method: string,
    url: string,
    options: { body?: unknown; headers?: Record<string, string> } = {}
): Request {
    const fullUrl = `http://localhost:3000${url}`;
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...options.headers,
    };
    return new Request(fullUrl, {
        method,
        headers,
        body: options.body != null ? JSON.stringify(options.body) : undefined,
    });
}

export function makeAuthRequest(
    method: string,
    url: string,
    token: string,
    options: { body?: unknown; headers?: Record<string, string> } = {}
): Request {
    return makeRequest(method, url, {
        ...options,
        headers: {
            Authorization: `Bearer ${token}`,
            ...options.headers,
        },
    });
}
