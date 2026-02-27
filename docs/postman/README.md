# Postman Collection - Tracksy API

## Files

- `tracksy-api-collection.json` - Complete API collection
- `tracksy-api-environment.json` - Environment variables

## How to Import

### 1. Import Collection
1. Open Postman
2. Click **Import** button (top-left)
3. Select **Upload Files**
4. Choose `tracksy-api-collection.json`

### 2. Import Environment
1. Click the **Environments** button (gear icon, top-right)
2. Click **Import**
3. Choose `tracksy-api-environment.json`

## How to Use

### 1. Select Environment
1. Click the dropdown in top-right (near gear icon)
2. Select "Tracksy API Environment"

### 2. Update Base URL (if needed)
1. Click the **Environments** button
2. Click "Tracksy API Environment"
3. Update `base_url` value (default: `http://localhost:3000`)

### 3. Run Tests

#### Option A: Run Individual Requests
1. Open a request from the collection
2. Click **Send**
3. View response in the bottom panel

#### Option B: Run Full Collection
1. Right-click on "Tracksy API" collection
2. Click **Run Collection**
3. Configure options:
   - Iterations: 1
   - Delay: 500ms
   - Enable "Save responses"
4. Click **Run**

### 4. Authentication Flow

The collection is pre-configured with test scripts that automatically:

1. **Register/Login** → Extracts tokens and saves to environment
2. **All authenticated requests** → Automatically use `{{access_token}}`
3. **Refresh token** → Updates both tokens in environment

**Manual Token Refresh:**
- Use "Refresh Token" request under Authentication folder

## Folder Structure

```
Tracksy API/
├── Authentication (6 requests)
│   ├── Register User
│   ├── Login
│   ├── Refresh Token
│   ├── Logout
│   ├── Get Current User
│   └── Google OAuth Login
│
├── Sync (2 requests)
│   ├── Sync Data
│   └── Migrate Data
│
├── Settings (7 requests)
│   ├── Get All Settings
│   ├── Update Preferences
│   ├── Update Blocked Sites
│   ├── Update Time Limits
│   ├── Update Notifications
│   ├── Update Deferrals
│   └── Update Pomodoro Settings
│
├── Stats (10 requests)
│   ├── Get Summary
│   ├── Get Heatmap
│   ├── Get Sites List
│   ├── Get Domain Stats
│   ├── Compare Periods
│   ├── Get Devices
│   ├── Delete Device
│   ├── Export Data CSV
│   ├── Export Data JSON
│   └── Delete All Data
│
├── Categories (3 requests)
│   ├── Get All Categories
│   ├── Set Category
│   └── Delete Category
│
├── Pomodoro Sessions (3 requests)
│   ├── Start Session
│   ├── Get Sessions
│   └── Update Session
│
├── Account (3 requests)
│   ├── Update Profile
│   ├── Change Password
│   └── Delete Account
│
└── Error Scenarios (6 requests)
    ├── Invalid Login - Wrong Password
    ├── Invalid Login - Nonexistent User
    ├── Unauthorized Access - No Token
    ├── Unauthorized Access - Invalid Token
    ├── Validation Error - Invalid Email
    └── Conflict - Duplicate Email
```

## Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `base_url` | API base URL | `http://localhost:3000` |
| `access_token` | JWT access token | (auto-set by auth) |
| `refresh_token` | JWT refresh token | (auto-set by auth) |
| `user_id` | Current user ID | (auto-set by auth) |
| `device_id` | Device identifier | `test-device-001` |
| `session_id` | Pomodoro session ID | (auto-set) |
| `domain` | Test domain | `example.com` |

## Test Coverage

The collection includes automated tests for:

- ✅ Status code validation
- ✅ Response structure verification
- ✅ Token extraction and storage
- ✅ Error handling (401, 403, 409, 422)
- ✅ Data validation

## Notes

- Google OAuth requires valid Google credentials
- Some requests require valid JWT tokens (auto-handled by collection)
- Device ID header required for sync endpoints
- Stats endpoints support pagination, filtering, and date ranges
