# Tracksy – Test Suite Implementation Walkthrough

## Overview

This document describes the comprehensive test suite implemented for the Tracksy web application. The suite covers all layers from individual validators to end-to-end flows, ensuring high reliability for core features like authentication, pomodoro tracking, stats, and data synchronization.

## Test Architecture

### Technology Stack

| Layer | Tool | Purpose |
|-------|------|---------|
| Unit Tests | Vitest | Fast execution for validators & middleware |
| Integration | Vitest + Supertest-style | Full API route testing with real DB |
| E2E | Playwright | Browser-based full flow verification |

### Database Configuration

- **Test Database**: `postgresql://postgres:postgres@localhost:5432/tracksy_test`
- **Isolation**: Each test runs against a fresh database state
- **Migrations**: Must be applied before running tests

## Test Categories

### 1. Unit Tests

**Location**: `tests/unit/`

| File | Coverage |
|------|----------|
| `validators/auth.test.ts` | Email, password, registration validation |
| `validators/domain.test.ts` | Domain format, URL, encoding validation |
| `validators/pomodoro.test.ts` | Session timing, cycle validation |
| `validators/stats.test.ts` | Date range, pagination validation |
| `middleware/requireAuth.test.ts` | Token extraction, verification |
| `middleware/rateLimit.test.ts` | Rate limit calculation, window handling |

### 2. Integration Tests

**Location**: `tests/integration/`

| Category | Files | Routes Covered |
|----------|-------|----------------|
| Auth | `register.test.ts`, `login.test.ts`, `logout.test.ts`, `refresh.test.ts`, `google.test.ts`, `me_logout.test.ts` | All auth endpoints |
| Account | `account.test.ts` | Profile, password, deletion |
| Pomodoro | `pomodoro.test.ts` | Sessions CRUD |
| Stats | `stats.test.ts`, `stats_advanced.test.ts`, `stats_mgmt.test.ts` | All stats endpoints |
| Settings | `settings.test.ts`, `settings_advanced.test.ts` | All settings endpoints |
| Categories | `categories.test.ts` | Category management |
| Sync | `sync_migrate.test.ts` | Data sync endpoints |
| Security | `security.test.ts` | Auth & authorization |
| Database | `db.test.ts` | Schema constraints |

## Test Helpers & Factories

### Factories

Located in `tests/factories/`:

- **`user.factory.ts`** - Creates test users with valid data
- **`token.factory.ts`** - Generates JWT access/refresh tokens
- **`session.factory.ts`** - Creates pomodoro sessions

### Test Helpers

Located in `tests/helpers/`:

- **`request.ts`** - Simulates API requests using Next.js Request/Response
- **`db.ts`** - Database connection utilities
- **`auth.ts`** - Authentication helpers for integration tests

## Running Tests

### Prerequisites

1. **Create test database**:
   ```bash
   psql -U postgres -c "CREATE DATABASE tracksy_test;"
   ```

2. **Run migrations**:
   ```bash
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/tracksy_test" bun run db:migrate
   ```

3. **Seed test data** (optional):
   ```bash
   DATABASE_URL="postgresql://postgres:postgres@localhost:5432/tracksy_test" bun run db:seed
   ```

### Commands

```bash
# Run all tests (unit + integration)
bun run test

# Run unit tests only
bun test tests/unit

# Run integration tests only
bun test tests/integration

# Run tests in watch mode
bun run test:watch

# Run with coverage
bun run test:coverage
```

### Environment Variables

Tests automatically configure these in `tests/setup.ts`:

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/tracksy_test"
JWT_SECRET="test-secret-key-32-chars-minimum!"
FEATURE_REGISTRATION="true"
FEATURE_GOOGLE_AUTH="true"
FEATURE_SITE_CATEGORIES="true"
FEATURE_POMODORO_SESSIONS="true"
RATE_LIMIT_AUTH_PER_MINUTE="10"
RATE_LIMIT_SYNC_PER_MINUTE="20"
```

## Test Coverage

### Current Status

```
Test Files  22 passed (22)
     Tests  159 passed (159)
  Duration  9.48s
```

### Coverage by Feature

| Feature | Unit Tests | Integration Tests |
|---------|------------|-------------------|
| Authentication | 12 | 51 |
| Authorization | 15 | 13 |
| Validators | 50 | - |
| Pomodoro | 10 | 7 |
| Stats | 11 | 12 |
| Settings | - | 7 |
| Categories | - | 3 |
| Sync | - | 4 |
| Database | - | 4 |

## Writing New Tests

### Unit Test Template

```typescript
import { describe, it, expect } from 'vitest';
import { yourValidator } from '@/lib/validators/your-validator';

describe('Your Validator', () => {
    it('should validate valid input', () => {
        const result = yourValidator.parse({ field: 'valid' });
        expect(result.field).toBe('valid');
    });

    it('should reject invalid input', () => {
        expect(() => yourValidator.parse({ field: '' }))
            .toThrow();
    });
});
```

### Integration Test Template

```typescript
import { describe, it, expect, beforeAll } from 'vitest';
import { createUser, createRequest } from 'tests/helpers';

describe('POST /api/your-endpoint', () => {
    let user: TestUser;

    beforeAll(async () => {
        user = await createUser();
    });

    it('TEST-ID: should return success for valid request', async () => {
        const request = await createRequest({
            method: 'POST',
            path: '/api/your-endpoint',
            user,
            body: { field: 'value' }
        });

        const response = await routeHandler(request);
        expect(response.status).toBe(200);
    });
});
```

### Test Naming Convention

Follow the pattern: `TEST-ID: description → expected-status`

```typescript
it('AUTH-REG-001: registers a new user successfully → 201', async () => { });
it('AUTH-LOGIN-003: invalid password returns 401', async () => { });
```

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Tests
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432

    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v1
      
      - name: Install dependencies
        run: bun install
      
      - name: Setup test database
        run: |
          PGPASSWORD=postgres psql -h localhost -U postgres -c "CREATE DATABASE tracksy_test;"
          DATABASE_URL="postgresql://postgres:postgres@localhost:5432/tracksy_test" bun run db:migrate
      
      - name: Run tests
        run: bun run test
      
      - name: Upload coverage
        uses: codecov/codecov-action@v4
```

## Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| `ECONNREFUSED` | Ensure PostgreSQL is running |
| `relation does not exist` | Run migrations: `bun run db:migrate` |
| Rate limit errors in tests | Adjust `RATE_LIMIT_AUTH_PER_MINUTE` in setup.ts |
| Token expired errors | Check JWT_SECRET matches between test and app |

### Debugging

```bash
# Run single test file
bun test tests/integration/auth/login.test.ts

# Run single test
bun test --reporter=verbose --testNamePattern "AUTH-LOGIN-001"

# Watch mode
bun test --watch
```

## Best Practices

1. **Test Isolation**: Each test should be independent and not rely on state from other tests
2. **Descriptive Names**: Use clear test IDs and descriptions
3. **Arrange-Act-Assert**: Structure tests with clear sections
4. **Mock External Services**: Avoid real HTTP calls in unit tests
5. **Use Factories**: Create test data via factories, not hardcoded values
6. **Cleanup**: Use `beforeEach`/`afterEach` for proper setup/teardown

---

**Document Version**: 1.0  
**Last Updated**: 2026-03-01  
**Maintainer**: QA Team
