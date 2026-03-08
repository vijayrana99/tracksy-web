# API Endpoints Overview

This document provides a complete reference of all API endpoints in Tracksy Web.

---

## Base URL

```
http://localhost:3000/api
```

All endpoints require authentication unless noted otherwise.

---

## Authentication

Most endpoints require a JWT access token:

```bash
Authorization: Bearer <access_token>
```

See [Authentication](./AUTH.md) for details.

---

## Endpoints by Category

### Auth

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/auth/login` | Email/password login | No |
| POST | `/auth/register` | Create new account | No |
| POST | `/auth/google` | Google OAuth login | No |
| POST | `/auth/refresh` | Refresh access token | No |
| POST | `/auth/logout` | Invalidate tokens | Yes |
| GET | `/auth/me` | Get current user | Yes |

### Account

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/account` | Get account info | Yes |
| PATCH | `/account/profile` | Update profile | Yes |
| POST | `/account/password` | Change password | Yes |

### Stats

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/stats/summary` | Summary stats (totals, daily totals, top sites) | Yes |
| GET | `/stats/hourly` | Aggregated hourly activity | Yes |
| GET | `/stats/compare` | Compare current vs previous period | Yes |
| GET | `/stats/heatmap` | Hourly heatmap data | Yes |
| GET | `/stats/sites` | Paginated sites list | Yes |
| GET | `/stats/sites/[domain]` | Single domain details | Yes |
| GET | `/stats/domain/[domain]` | Domain stats (alternative) | Yes |
| GET | `/stats/weekly-rhythm` | Day of week patterns | Yes |
| GET | `/stats/focus` | Focus blocks + daily focus data | Yes |
| GET | `/stats/focus/deep-work` | Deep work sessions | Yes |
| GET | `/stats/focus/context-switches` | Context switches | Yes |
| GET | `/stats/goals` | Goal progress stats | Yes |
| GET | `/stats/data` | Raw activity data | Yes |
| GET | `/stats/export` | Export data (CSV) | Yes |
| GET | `/stats/devices` | List connected devices | Yes |

### Goals

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/goals` | List goals | Yes |
| POST | `/goals` | Create goal | Yes |
| PATCH | `/goals/[id]` | Update goal | Yes |
| DELETE | `/goals/[id]` | Delete goal | Yes |
| GET | `/goals/progress` | Get goal progress | Yes |

### Focus

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/focus/blocks` | List focus blocks | Yes |
| POST | `/focus/blocks` | Create focus block | Yes |
| GET | `/focus/blocks/next` | Get next scheduled block | Yes |
| PATCH | `/focus/blocks/[id]` | Update block | Yes |
| DELETE | `/focus/blocks/[id]` | Delete block | Yes |

### Categories

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/categories` | List all category assignments | Yes |
| GET | `/categories/[domain]` | Get category for domain | Yes |
| PUT/PATCH | `/categories/[domain]` | Update category for domain | Yes |

### Annotations

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/annotations` | List annotations | Yes |
| GET | `/annotations/[date]` | Get annotation for date | Yes |
| PUT/PATCH | `/annotations/[date]` | Save annotation for date | Yes |

### AI

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/ai/insights` | List AI insights | Yes |
| PATCH | `/ai/insights/[id]` | Update insight | Yes |
| GET | `/ai/suggestions` | List suggestions | Yes |
| PATCH | `/ai/suggestions/[id]` | Update suggestion | Yes |
| POST | `/ai/suggestions/evaluate` | Evaluate suggestion | Yes |
| GET | `/ai/intents` | Get user intents | Yes |
| POST | `/ai/calendar/sync` | Sync calendar data | Yes |

### Settings

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET/PATCH | `/settings` | General settings | Yes |
| GET/PATCH | `/settings/preferences` | User preferences | Yes |
| GET/PATCH | `/settings/blocked` | Blocked sites | Yes |
| GET/PATCH | `/settings/pomodoro` | Pomodoro settings | Yes |
| GET/PATCH | `/settings/notifications` | Notification settings | Yes |
| GET/PATCH | `/settings/limits` | Usage limits | Yes |
| GET/PATCH | `/settings/ai` | AI settings | Yes |

### Wellbeing

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/wellbeing/checkins` | List check-ins | Yes |
| POST | `/wellbeing/checkins` | Create check-in | Yes |

### Sync (Extension)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/sync` | Sync activity data | Device |

---

## Request/Response Formats

### Request Headers

```bash
Content-Type: application/json
Authorization: Bearer <token>
```

### Success Response

```json
{
  "data": { ... }
}
```

### Error Response

```json
{
  "error": "Error message"
}
```

### Validation Error

```json
{
  "error": "Validation failed",
  "details": [...]
}
```

---

## Query Parameters

Common parameters:

| Parameter | Type | Description |
|-----------|------|-------------|
| `from` | string | Start date (YYYY-MM-DD) |
| `to` | string | End date (YYYY-MM-DD) |
| `page` | number | Page number |
| `limit` | number | Items per page |
| `q` | string | Search query |
| `sort` | string | Sort field |
| `range` | string | Date range preset |

---

## Rate Limits

Rate limiting is configured but not yet active:

- Auth endpoints: 10/minute
- Sync endpoint: 60/minute

---

## Postman Collection

A Postman collection is available in `docs/postman/`:

- `tracksy-api-collection.json` - API requests
- `tracksy-api-environment.json` - Environment variables

Import into Postman to test APIs.
