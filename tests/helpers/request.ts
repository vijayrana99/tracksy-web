/**
 * Request builder helpers for API integration tests.
 * Routes accept NextRequest.
 */

import { NextRequest } from 'next/server';

export function makeRequest(
    method: string,
    url: string,
    options: { body?: unknown; headers?: Record<string, string> } = {}
): NextRequest {
    const fullUrl = `http://localhost:3000${url}`;
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...options.headers,
    };
    const req = new NextRequest(fullUrl, {
        method,
        headers,
        body: options.body != null ? JSON.stringify(options.body) : undefined,
    });
    return req;
}

export function makeAuthRequest(
    method: string,
    url: string,
    token: string,
    options: { body?: unknown; headers?: Record<string, string> } = {}
): NextRequest {
    return makeRequest(method, url, {
        ...options,
        headers: {
            Authorization: `Bearer ${token}`,
            ...options.headers,
        },
    });
}
