# AI Agent Documentation: Account Page

This document provides comprehensive information for AI agents working with the Account page.

---

## Overview

The Account page (`app/(dashboard)/account/page.tsx`) allows users to manage their profile, change passwords, view connected devices, and manage account data including export and deletion.

**URL**: `/account`

---

## File Structure

```
app/(dashboard)/account/
└── page.tsx              # Main Account page (356 lines, client component)

app/api/
├── auth/
│   ├── me/route.ts       # GET current user
│   └── logout/route.ts   # POST logout
├── account/
│   ├── route.ts          # GET account info
│   ├── profile/route.ts  # PATCH update profile
│   └── password/route.ts # POST change password
└── stats/
    └── devices/
        └── route.ts      # GET connected devices
```

---

## API Endpoints

### 1. `/api/auth/me` - Current User

**GET** - Get authenticated user info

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

### 2. `/api/account/profile` - Profile Management

**PATCH** - Update user profile

**Request Body**:
```typescript
{
  fullName?: string;
  timezone?: string;
}
```

**Response**:
```typescript
{
  user: {
    id: string;
    email: string;
    fullName?: string;
    timezone: string;
  };
}
```

---

### 3. `/api/account/password` - Change Password

**POST** - Change user password

**Request Body**:
```typescript
{
  currentPassword: string;
  newPassword: string;
}
```

**Response** (on success):
```typescript
{ success: true }
```

**Response** (on error):
```typescript
{ error: string }
```

---

### 4. `/api/stats/devices` - Connected Devices

**GET** - List all devices connected to account

**Response**:
```typescript
{
  devices: Array<{
    id: string;
    deviceId: string;
    deviceName?: string;
    userAgent?: string;
    lastSeen: string;
    createdAt: string;
  }>;
}
```

---

## Data Flow

1. **Initial Load**: Fetch user and devices in parallel:
   - `/api/auth/me` - User profile
   - `/api/stats/devices` - Connected devices
2. **State Management**:
   - `user`: Current user object
   - `devices`: Array of connected devices
   - `fullName`, `timezone`: Form field states
   - `currentPassword`, `newPassword`, `confirmPassword`: Password form states
   - Modals: Delete data, Delete account

---

## Features

### Profile Section

- **Email**: Displayed (not editable)
- **Full Name**: Editable text input
- **Timezone**: Dropdown selector
- **Save Button**: Updates profile via API

### Password Section

- **Current Password**: Required for verification
- **New Password**: Desired new password
- **Confirm Password**: Must match new password
- **Validation**: Client-side match check

### Devices Section

List of devices with:
- **Device Name**: Browser/OS identifier
- **Last Seen**: Relative timestamp
- **Created**: When first connected

### Danger Zone

- **Export Data**: Download all user data (JSON)
- **Delete Account**: Permanently delete account and all data

---

## Components

### UI Components Used

| Component | Purpose |
|-----------|---------|
| `Card` | Section containers |
| `Input` | Form fields |
| `Button` | Actions |
| `Table` | Devices list |
| `Badge` | Status indicators |
| `ConfirmModal` | Deletion confirmations |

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
  timezone: text,
  deleted_at: timestamp,        -- Soft delete
  created_at: timestamp DEFAULT NOW(),
  updated_at: timestamp DEFAULT NOW()
)
```

### `devices` Table (from extension sync)

```sql
devices (
  id: uuid PRIMARY KEY,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  device_id: text NOT NULL,
  device_name: text,
  user_agent: text,
  last_seen: timestamp,
  created_at: timestamp DEFAULT NOW()
)
-- Index on user_id, device_id
```

---

## Common Patterns

### Updating Profile

1. User modifies fullName/timezone
2. Clicks "Save Changes"
3. PATCH to `/api/account/profile`
4. On success → update local state, show success

### Changing Password

1. User enters current, new, confirm passwords
2. Client validates match
3. POST to `/api/account/password`
4. On error → show error message
5. On success → clear form, show success

### Deleting Account

1. User clicks "Delete Account"
2. Confirmation modal appears
3. User confirms deletion
4. POST to `/api/account` with DELETE method
5. Redirect to login/home

---

## Related Pages

| Page | URL | Description |
|------|-----|-------------|
| Login | `/login` | Authentication |
| Register | `/register` | New account creation |

---

## Related Files

| File | Purpose |
|------|---------|
| `app/(dashboard)/account/page.tsx` | Main Account page |
| `app/api/auth/me/route.ts` | Current user API |
| `app/api/account/profile/route.ts` | Profile update API |
| `app/api/account/password/route.ts` | Password change API |
| `app/api/stats/devices/route.ts` | Devices API |
