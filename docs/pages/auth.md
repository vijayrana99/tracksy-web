# AI Agent Documentation: Authentication Pages

This document provides comprehensive information for AI agents working with the Login and Register pages.

---

## Overview

The authentication pages handle user sign-in and registration.

**URLs**:
- `/login` - Sign in to existing account
- `/register` - Create new account

---

## File Structure

```
app/(auth)/
├── login/
│   └── page.tsx              # Login page
├── register/
│   └── page.tsx              # Registration page

app/api/auth/
├── login/route.ts            # POST authenticate
├── register/route.ts         # POST create account
├── google/route.ts           # POST Google OAuth
├── logout/route.ts           # POST logout
├── refresh/route.ts          # POST refresh token
└── me/route.ts               # GET current user
```

---

## Login Page

### `/api/auth/login`

**POST** - Authenticate user with email/password

**Request Body**:
```typescript
{
  email: string;
  password: string;
}
```

**Response** (success):
```typescript
{
  user: {
    id: string;
    email: string;
    fullName?: string;
    avatarUrl?: string;
    emailVerified: boolean;
  };
  accessToken: string;
  refreshToken: string;
}
```

**Response** (error):
```typescript
{
  error: string;
}
```

---

## Register Page

### `/api/auth/register`

**POST** - Create new account

**Request Body**:
```typescript
{
  email: string;
  password: string;
  fullName?: string;
}
```

**Response** (success):
```typescript
{
  user: {
    id: string;
    email: string;
    fullName?: string;
  };
  accessToken: string;
  refreshToken: string;
}
```

**Validation**:
- Email: Valid format required
- Password: Minimum 8 characters
- Email must be unique

---

## Google OAuth

### `/api/auth/google`

**POST** - Authenticate/register with Google

**Request Body**:
```typescript
{
  credential: string;  // Google JWT token
}
```

**Response**: Same as login/register

---

## Token Management

### Access Token

- **Lifetime**: 15 minutes
- **Usage**: API authorization header
- **Storage**: Client memory (or HttpOnly cookie)

### Refresh Token

- **Lifetime**: 90 days
- **Usage**: Obtain new access token
- **Storage**: Client (or HttpOnly cookie)
- **Rotation**: New token issued on each refresh

### `/api/auth/refresh`

**POST** - Refresh access token

**Request Body**:
```typescript
{
  refreshToken: string;
}
```

**Response**:
```typescript
{
  accessToken: string;
  refreshToken: string;  // New refresh token (rotation)
}
```

---

## Logout

### `/api/auth/logout`

**POST** - Invalidate tokens

**Request Headers**:
- `Authorization`: Bearer token (optional)

**Request Body**:
```typescript
{
  refreshToken?: string;
}
```

**Response**:
```typescript
{ success: true }
```

---

## Current User

### `/api/auth/me`

**GET** - Get authenticated user

**Headers**:
- `Authorization`: Bearer token

**Response**:
```typescript
{
  user: {
    id: string;
    email: string;
    fullName?: string;
    avatarUrl?: string;
    emailVerified: boolean;
    timezone: string;
  };
}
```

---

## Data Flow

### Login Flow

1. User enters email/password
2. POST to `/api/auth/login`
3. On success: Store tokens, redirect to dashboard
4. On error: Show error message

### Register Flow

1. User enters email/password/fullName
2. POST to `/api/auth/register`
3. On success: Store tokens, redirect to onboarding/dashboard
4. On error: Show error message

### Token Refresh Flow

1. Access token expires
2. Client calls `/api/auth/refresh` with refresh token
3. New tokens issued
4. Retry original request

---

## Security Considerations

### Password Storage

- Passwords hashed with bcrypt (cost factor 12)
- Never stored in plaintext

### Token Security

- Tokens signed with JWT_SECRET
- Refresh tokens rotated on each use
- Tokens can be revoked via logout

### Rate Limiting

- Config values exist in `lib/config.ts`
- Implementation not yet active

---

## Database Schema

### `users` Table

```sql
users (
  id: uuid PRIMARY KEY,
  email: text NOT NULL UNIQUE,
  email_verified: timestamp,
  password_hash: text,
  full_name: text,
  avatar_url: text,
  timezone: text DEFAULT 'UTC',
  deleted_at: timestamp,
  created_at: timestamp DEFAULT NOW(),
  updated_at: timestamp DEFAULT NOW()
)
```

### `refreshTokens` Table

```sql
refresh_tokens (
  id: uuid PRIMARY KEY,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  token_hash: text NOT NULL,
  device_id: text,
  expires_at: timestamp NOT NULL,
  last_used: timestamp,
  revoked_at: timestamp,
  created_at: timestamp DEFAULT NOW()
)
-- Index on user_id
```

### `oauthAccounts` Table

```sql
oauth_accounts (
  id: uuid PRIMARY KEY,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  provider: text NOT NULL,          -- 'google', etc.
  provider_uid: text NOT NULL,
  access_token: text,
  refresh_token: text,
  token_expires_at: timestamp,
  created_at: timestamp DEFAULT NOW(),
  updated_at: timestamp DEFAULT NOW()
)
-- Unique index: (provider, provider_uid)
```

---

## Related Files

| File | Purpose |
|------|---------|
| `app/(auth)/login/page.tsx` | Login page |
| `app/(auth)/register/page.tsx` | Registration page |
| `app/api/auth/login/route.ts` | Login API |
| `app/api/auth/register/route.ts` | Register API |
| `app/api/auth/google/route.ts` | Google OAuth API |
| `app/api/auth/refresh/route.ts` | Token refresh API |
| `app/api/auth/logout/route.ts` | Logout API |
| `app/api/auth/me/route.ts` | Current user API |
| `lib/auth/jwt.ts` | JWT utilities |
| `lib/auth/middleware.ts` | Auth middleware |
