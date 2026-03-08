# Environment Variables

This document lists all environment variables used in Tracksy Web.

---

## Required Variables

### Database

| Variable | Type | Description |
|----------|------|-------------|
| `DATABASE_URL` | string | PostgreSQL connection string |

Example: `postgresql://user:password@host:5432/database`

---

### Authentication

| Variable | Type | Description |
|----------|------|-------------|
| `JWT_SECRET` | string | Secret key for signing JWT tokens |
| `JWT_ACCESS_EXPIRES` | string | Access token expiry (default: 720m / 12h) |
| `JWT_REFRESH_EXPIRES` | string | Refresh token expiry (default: 90d) |

**Duration format:** `15m` | `1h` | `24h` | `7d` | `90d`

Generate a secure secret:
```bash
openssl rand -base64 32
```

---

### Google OAuth

| Variable | Type | Description |
|----------|------|-------------|
| `GOOGLE_CLIENT_ID` | string | Google Cloud OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | string | Google Cloud OAuth client secret |

To obtain these:
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create credentials → OAuth 2.0 Client ID
3. Add authorized redirect URI: `http://localhost:3000/api/auth/google/callback`

---

## Optional Variables

### App Configuration

| Variable | Type | Default | Description |
|----------|------|---------|-------------|
| `NODE_ENV` | string | 'development' | Environment |
| `PORT` | number | 3000 | Server port |
| `APP_URL` | string | 'http://localhost:3000' | App base URL |

### Rate Limiting

| Variable | Type | Default | Description |
|----------|------|---------|-------------|
| `RATE_LIMIT_AUTH_PER_MINUTE` | number | 10 | Auth endpoints |
| `RATE_LIMIT_SYNC_PER_MINUTE` | number | 60 | Sync endpoint |

Note: Rate limiting is configured but not yet implemented.

---

### AI & OpenAI

| Variable | Type | Description |
|----------|------|-------------|
| `OPENAI_API_KEY` | string | OpenAI API key for AI features |

---

### Email (Future)

| Variable | Type | Description |
|----------|------|-------------|
| `SMTP_HOST` | string | SMTP server host |
| `SMTP_PORT` | number | SMTP server port |
| `SMTP_USER` | string | SMTP username |
| `SMTP_PASS` | string | SMTP password |
| `EMAIL_FROM` | string | From email address |

---

## Example .env File

```bash
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/tracksy_dev"

# Auth
JWT_SECRET="your-secure-secret-key-here"
JWT_ACCESS_EXPIRES="24h"
JWT_REFRESH_EXPIRES="90d"

# Google OAuth
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# App
NODE_ENV="development"
PORT=3000

# Rate Limits
RATE_LIMIT_AUTH_PER_MINUTE=10
RATE_LIMIT_SYNC_PER_MINUTE=60

# OpenAI (optional)
# OPENAI_API_KEY="sk-..."
```

---

## Configuration Loading

Environment variables are loaded via `lib/config.ts`:

```typescript
import { config } from '@/lib/config'

// Usage
const jwtSecret = config.auth.jwtSecret
const dbUrl = config.database.url
```

---

## Development vs Production

### Development

- Can use mock/fallback values for some configs
- Debug logging enabled
- Hot reload active

### Production

- All secrets must be set
- Debug disabled
- Secure cookies only
- Rate limiting active (when implemented)

---

## Security Notes

1. **Never commit secrets** - Add `.env` to `.gitignore`
2. **Use different secrets** for production vs development
3. **Rotate secrets** periodically
4. **Use HTTPS** in production
5. **Restrict DATABASE_URL** - Use minimal permissions
