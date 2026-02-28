/**
 * Edge-runtime-safe JWT helpers.
 * Uses only `jose` (Web Crypto API) — no Node.js built-ins.
 * Safe to import from middleware.ts and other Edge-runtime code.
 */
import { jwtVerify } from 'jose'

interface AccessTokenPayload {
    userId: string
    email: string
}

export async function verifyAccessTokenEdge(
    token: string,
    jwtSecret: string
): Promise<AccessTokenPayload> {
    const { payload } = await jwtVerify(
        token,
        new TextEncoder().encode(jwtSecret),
        { algorithms: ['HS256'] }
    )
    return { userId: payload.userId as string, email: payload.email as string }
}
