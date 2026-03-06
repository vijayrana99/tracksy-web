# Tracksy Web - Setup & Installation Guide

This guide covers setting up the Tracksy Web application for development.

---

## Prerequisites

| Requirement | Version | Notes |
|-------------|---------|-------|
| Node.js | 18+ | LTS recommended |
| PostgreSQL | 14+ | Database |
| pnpm | 8+ | Package manager |

---

## Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/vijayrana99/tracksy-web.git
cd tracksy-web
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Database Setup

#### Option A: Local PostgreSQL

```bash
# Create database
createdb tracksy_dev

# Update .env with connection string
DATABASE_URL="postgresql://user:pass@localhost:5432/tracksy_dev"
```

#### Option B: Docker

```bash
docker run --name tracksy-db \
  -e POSTGRES_DB=tracksy_dev \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  -d postgres:14
```

### 4. Environment Variables

Create a `.env` file:

```bash
# Copy example
cp .env.example .env
```

See [Environment Variables](./ENVIRONMENT.md) for required variables.

### 5. Database Migration

```bash
# Generate and push migrations
pnpm db:generate
pnpm db:push
```

### 6. Start Development Server

```bash
pnpm dev
```

The app will be available at `http://localhost:3000`

---

## Available Scripts

| Script | Description |
|--------|-------------|
| `pnpm dev` | Start development server |
| `pnpm build` | Build for production |
| `pnpm start` | Start production server |
| `pnpm lint` | Run ESLint |
| `pnpm db:generate` | Generate DB migrations |
| `pnpm db:push` | Push schema to database |
| `pnpm db:studio` | Open Drizzle Studio |

---

## Project Structure

```
tracksy-web/
├── app/                    # Next.js App Router
│   ├── (auth)/            # Auth pages (login, register)
│   ├── (dashboard)/       # Protected dashboard pages
│   └── api/              # API routes
├── components/            # React components
│   ├── ui/               # Base UI components
│   ├── analytics/         # Analytics components
│   └── ...
├── lib/                   # Business logic
│  /               # Database ( ├── dbDrizzle)
│   ├── auth/             # Authentication
│   ├── utils/            # Utilities
│   └── validators/       # Zod schemas
├── docs/                  # Documentation
└── public/               # Static assets
```

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| Framework | Next.js 15 (App Router) |
| UI | React 19, Tailwind CSS |
| Database | PostgreSQL |
| ORM | Drizzle |
| Validation | Zod |
| Auth | JWT (jose) |
| Charts | Recharts |

---

## Development Workflow

### Making Changes

1. Create a feature branch: `git checkout -b feature/my-feature`
2. Make changes
3. Run linter: `pnpm lint`
4. Test locally
5. Commit and push

### Database Changes

1. Modify schema in `lib/db/schema.ts`
2. Generate migration: `pnpm db:generate`
3. Push to DB: `pnpm db:push`
4. Test the changes

---

## Testing

### Unit Tests

```bash
# Run tests (if configured)
pnpm test
```

### Manual Testing

1. Register a new account
2. Configure browser extension
3. Browse the web
4. Verify data appears in dashboard

---

## Deployment

### Vercel (Recommended)

```bash
# Install Vercel CLI
pnpm i -g vercel

# Deploy
vercel
```

### Environment Variables for Production

Set these in Vercel dashboard:
- `DATABASE_URL` - Production database
- `JWT_SECRET` - Secure random string
- `GOOGLE_CLIENT_ID` - Google OAuth
- `GOOGLE_CLIENT_SECRET` - Google OAuth

---

## Common Issues

### "Database connection refused"

Ensure PostgreSQL is running:
```bash
# Docker
docker start tracksy-db

# Local
pg_ctl -D /usr/local/var/postgres start
```

### "Migration failed"

Check DATABASE_URL is correct and database exists:
```bash
psql $DATABASE_URL -c "SELECT 1"
```

### "JWT_SECRET is required"

Set the variable in `.env`:
```
JWT_SECRET=your-secret-key-here
```

---

## Next Steps

- [Environment Variables](./ENVIRONMENT.md)
- [Database Schema](./DATABASE.md)
- [API Endpoints](./API.md)
- [Authentication](./AUTH.md)
