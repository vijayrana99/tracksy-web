# Authentication

This document describes the authentication system in Tracksy Web.

---

## Overview

Tracksy uses JWT-based authentication with refresh token rotation.

---

## Token Types

### Access Token

- **Purpose**: Authorize API requests
- **Lifetime**: Configurable via `JWT_ACCESS_EXPIRES` env var (default: 720m / 12 hours)
- **Storage**: HttpOnly cookie (recommended)

### Refresh Token

- **Purpose**: Obtain new access tokens
- **Lifetime**: 90 days (configurable via `JWT_REFRESH_EXPIRES`)
- **Storage**: Client storage
- **Rotation**: New token issued on each use

---

## Authentication Flow

### Login

```
1. User submits email/password
2. Server validates credentials
3. Server generates access + refresh tokens
4. Server stores refresh token (hashed)
5. Tokens returned to client
6. Client stores tokens
7. Client redirects to dashboard
```

### Authenticated Request

```
1. Client includes access token
2. Server validates token
3. Server processes request
4. Response returned
```

### Token Refresh

```
1. Access token expires
2. Client sends refresh token
3. Server validates refresh token
4. Server generates new tokens
5. Server rotates refresh token
6. New tokens returned
7. Client retries original request
```

### Logout

```
1. Client requests logout
2. Server revokes refresh token
3. Client clears stored tokens
4. Redirect to login
```

---

## Implementation

### JWT Signing

Located: `lib/auth/jwt.ts`

```typescript
import { SignJWT, jwtVerify } from 'jose'

const secret = new TextEncoder().encode(process.env.JWT_SECRET)

async function createToken(payload: object) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(secret)
}

async function verifyToken(token: string) {
  const { payload } = await jwtVerify(token, secret)
  return payload
}
```

### Auth Middleware

Located: `lib/auth/middleware.ts`

```typescript
import { verifyAccessToken } from '@/lib/auth/jwt'

export async function requireAuth(headers: Headers) {
  const auth = headers.get('authorization')
  if (!auth?.startsWith('Bearer ')) {
    throw new Error('Unauthorized')
  }
  
  const token = auth.slice(7)
  const payload = await verifyAccessToken(token)
  
  return { userId: payload.userId }
}
```

---

## Protected Routes

Most API routes use the middleware:

```typescript
// app/api/example/route.ts
import { requireAuth } from '@/lib/auth/middleware'

export async function GET(request: Request) {
  const { userId } = await requireAuth(request.headers)
  // ...
}
```

---

## Security Considerations

### Current (Development)

- Tokens stored in client memory/localStorage
- Susceptible to XSS attacks

### Recommended (Production)

Use HttpOnly cookies:

```typescript
// Server sets cookie
response.cookies.set('access_token', token, {
  httpOnly: true,
  secure: true,
  sameSite: 'strict',
  maxAge: 15 * 60, // 15 minutes
  path: '/',
})
```

### Secrets Management

Never commit secrets. Use environment variables:

```
JWT_SECRET=<secure-random-string>
```

---

## Google OAuth

### Setup

1. Create project in Google Cloud Console
2. Enable Google+ API / People API
3. Create OAuth 2.0 credentials
4. Set redirect URI: `/api/auth/google/callback`

### Flow

```
1. User clicks "Sign in with Google"
2. Redirect to Google OAuth
3. User grants permissions
4. Google redirects with code
5. Server exchanges code for tokens
6. Server creates/finds user
7. Issue Tracksy tokens
```

---

## Password Security

- Passwords hashed with bcrypt (cost factor 12)
- Never stored in plaintext
- Password requirements: minimum 8 characters

---

## File Reference

| File | Purpose |
|------|---------|
| `lib/auth/jwt.ts` | JWT sign/verify |
| `lib/auth/middleware.ts` | Auth middleware |
| `lib/auth/password.ts` | Password hashing |
| `app/api/auth/*/route.ts` | Auth API routes |

---

## Common Issues

### "Token expired"

Client should automatically refresh using refresh token.

### "Invalid token"

Token may be:
- Malformed
- Expired
- Revoked

User should re-login.

### "Unauthorized"

Missing or invalid Authorization header.
