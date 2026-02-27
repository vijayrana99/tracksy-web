import crypto from 'crypto'
import {
  SignJWT,
  jwtVerify,
  decodeJwt,
  importJWK,
  JWK,
} from 'jose'
import { config } from '../config'

const GOOGLE_JWKS_URI = 'https://www.googleapis.com/oauth2/v3/certs'
const GOOGLE_ISSUER = 'https://accounts.google.com'

interface AccessTokenPayload {
  userId: string
  email: string
}

interface GoogleTokenPayload {
  iss: string
  sub: string
  azp: string
  aud: string
  iat: number
  exp: number
  email: string
  email_verified: boolean
}

interface CachedKey {
  key: JWK
  fetchedAt: number
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000 // 6 hours
let cachedGoogleKeys: Map<string, CachedKey> = new Map()

async function getGoogleKey(kid: string): Promise<JWK | undefined> {
  const cached = cachedGoogleKeys.get(kid)
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.key
  }

  const response = await fetch(GOOGLE_JWKS_URI)
  const jwks = await response.json() as { keys: JWK[] }

  cachedGoogleKeys.clear()
  for (const key of jwks.keys) {
    if (key.kid) {
      cachedGoogleKeys.set(key.kid, { key, fetchedAt: Date.now() })
    }
  }

  return cachedGoogleKeys.get(kid)?.key
}

export async function signAccessToken(payload: AccessTokenPayload): Promise<string> {
  return new SignJWT({ userId: payload.userId, email: payload.email })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuedAt()
    .setExpirationTime(config.auth.accessExpires)
    .sign(new TextEncoder().encode(config.auth.jwtSecret))
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload> {
  const { payload } = await jwtVerify(
    token,
    new TextEncoder().encode(config.auth.jwtSecret),
    { algorithms: ['HS256'] }
  )
  return { userId: payload.userId as string, email: payload.email as string }
}

export function signRefreshToken(): string {
  return crypto.randomBytes(64).toString('hex')
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export async function verifyGoogleToken(idToken: string): Promise<{
  userId: string
  email: string
}> {
  const decoded = decodeJwt(idToken)
  
  const header = decoded as { kid?: string; alg?: string }
  if (!header.kid) {
    throw new Error('Token missing kid')
  }

  const jwk = await getGoogleKey(header.kid)
  if (!jwk) {
    throw new Error('Unable to find Google signing key')
  }

  const publicKey = await importJWK(jwk)

  const payload = await jwtVerify(idToken, publicKey, {
    algorithms: ['RS256'],
    issuer: GOOGLE_ISSUER,
    audience: config.google.clientId,
  })

  const tokenPayload = payload.payload as unknown as GoogleTokenPayload
  if (!tokenPayload.email || !tokenPayload.sub) {
    throw new Error('Invalid token payload')
  }

  return {
    userId: tokenPayload.sub,
    email: tokenPayload.email,
  }
}
