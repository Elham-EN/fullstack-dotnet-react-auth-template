# Authentication Workflow

This document explains the complete authentication flow in this fullstack application, from frontend to backend and back.

## Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Registration Flow](#registration-flow)
3. [Login Flow](#login-flow)
4. [Protected Routes](#protected-routes)
5. [Logout Flow](#logout-flow)
6. [State Management](#state-management)
7. [Security Considerations](#security-considerations)
8. [Troubleshooting](#troubleshooting)

---

## Architecture Overview

### Technology Stack

**Frontend (React + TypeScript)**
- **UI Framework:** React 19 with Material-UI (MUI)
- **State Management:** Redux Toolkit + RTK Query
- **Form Handling:** React Hook Form
- **Validation:** Zod
- **Routing:** React Router v7
- **Notifications:** React Toastify

**Backend (ASP.NET Core 9.0)**
- **Framework:** ASP.NET Core Web API
- **Database:** PostgreSQL 16
- **ORM:** Entity Framework Core 9.0
- **Authentication:** ASP.NET Core Identity + JWT
- **API Docs:** Swagger/OpenAPI

### Communication Flow

```
┌─────────────┐         HTTPS          ┌──────────────┐
│   React     │ ◄──────────────────────►│  ASP.NET     │
│  (Port      │   JSON (JWT Tokens)    │   Core API   │
│   5173)     │                        │ (Port 7038)  │
└─────────────┘                        └──────────────┘
       │                                       │
       │                                       │
       ▼                                       ▼
┌─────────────┐                        ┌──────────────┐
│ localStorage│                        │  PostgreSQL  │
│  (JWT Token)│                        │  (User Data) │
└─────────────┘                        └──────────────┘
```

---

## Registration Flow

### Step-by-Step Process

#### 1. User Fills Registration Form
**Location:** `React-Auth-Web-App/src/pages/Signup.tsx`

**Form Fields:**
- Email (validated: must be valid email format)
- Username (validated: alphanumeric only, no spaces)
- Full Name (validated: minimum 2 characters)
- Date of Birth (date input)
- Password (validated: min 6 chars, uppercase, lowercase, number, special char)

**Client-Side Validation (Zod):**
```typescript
const signupSchema = z.object({
  email: z.string().email("Invalid email address"),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .regex(/^[a-zA-Z0-9]+$/, "Username can only contain letters and numbers"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  dateOfBirth: z.string().min(1, "Date of birth is required"),
});
```

#### 2. Form Submission
**Triggered by:** User clicks "Sign Up" button

**Process:**
```
User clicks "Sign Up"
    ↓
React Hook Form validates with Zod schema
    ↓
If valid → Dispatch RTK Query mutation
    ↓
HTTP POST request to API
```

#### 3. API Request
**Endpoint:** `POST https://localhost:7038/api/auth/register`

**Request Body:**
```json
{
  "email": "user@example.com",
  "username": "johndoe",
  "password": "Password123!",
  "fullName": "John Doe",
  "dateOfBirth": "1990-01-15"
}
```

**Request Headers:**
```
Content-Type: application/json
Origin: http://localhost:5173
```

#### 4. Backend Processing
**Location:** `AuthApi/Controllers/AuthController.cs` → `Register` method

**Steps:**

1. **Check duplicate email:**
   ```csharp
   var existingUser = await _userManager.FindByEmailAsync(registerDto.Email);
   if (existingUser != null)
       return BadRequest(new { message = "This email is already registered..." });
   ```

2. **Create user object:**
   ```csharp
   var user = new ApplicationUser
   {
       Email = registerDto.Email,
       UserName = registerDto.Username,
       FullName = registerDto.FullName,
       DateOfBirth = DateTime.SpecifyKind(registerDto.DateOfBirth.Value, DateTimeKind.Unspecified)
   };
   ```

3. **Save to database:**
   ```csharp
   var result = await _userManager.CreateAsync(user, registerDto.Password);
   ```
   - Identity **automatically hashes** password using PBKDF2
   - Validates password complexity
   - Checks for duplicate username

4. **Return response:**
   ```json
   {
     "message": "Registration successful. Please login.",
     "email": "user@example.com",
     "username": "johndoe"
   }
   ```

#### 5. Frontend Response Handling

**Success (200 OK):**
```typescript
const result = await register(data).unwrap();
toast.success(result.message);
navigate('/login'); // Redirect to login page
```

**Error (400 Bad Request):**
```typescript
catch (error) {
  const errorMessage = error?.data?.message || "Registration failed";
  toast.error(errorMessage); // Show error toast
}
```

### Registration Flow Diagram

```
┌────────────────────────────────────────────────────────┐
│                    USER REGISTRATION                    │
└────────────────────────────────────────────────────────┘

User fills form
    ↓
Client-side validation (Zod)
    ↓ (if valid)
POST /api/auth/register
    ↓
Backend checks duplicate email
    ↓ (if unique)
Backend checks duplicate username (Identity)
    ↓ (if unique)
Password hashed (PBKDF2)
    ↓
User saved to PostgreSQL
    ↓
Success response → Frontend
    ↓
Show success toast
    ↓
Navigate to /login
```

---

## Login Flow

### Step-by-Step Process

#### 1. User Fills Login Form
**Location:** `React-Auth-Web-App/src/pages/Login.tsx`

**Form Fields:**
- Email (validated: must be valid email)
- Password (validated: minimum 6 characters)

**Client-Side Validation:**
```typescript
const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
```

#### 2. Form Submission
**Triggered by:** User clicks "Login" button

#### 3. API Request
**Endpoint:** `POST https://localhost:7038/api/auth/login`

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "Password123!"
}
```

#### 4. Backend Processing
**Location:** `AuthApi/Controllers/AuthController.cs` → `Login` method

**Steps:**

1. **Find user by email:**
   ```csharp
   var user = await _userManager.FindByEmailAsync(loginDto.Email);
   if (user == null)
       return Unauthorized(new { message = "Invalid email or password" });
   ```

2. **Verify password:**
   ```csharp
   var result = await _signInManager.CheckPasswordSignInAsync(user, loginDto.Password, false);
   if (!result.Succeeded)
       return Unauthorized(new { message = "Invalid email or password" });
   ```
   - Compares **hashed passwords**
   - Uses constant-time comparison (prevents timing attacks)

3. **Generate JWT token:**
   ```csharp
   var token = GenerateJwtToken(user);
   ```

**JWT Token Structure:**
```json
{
  "header": {
    "alg": "HS256",
    "typ": "JWT"
  },
  "payload": {
    "sub": "user-id-guid",
    "email": "user@example.com",
    "jti": "unique-token-id",
    "name": "johndoe",
    "exp": 1735689600
  },
  "signature": "..."
}
```

**Token Configuration:**
- **Algorithm:** HMAC-SHA256
- **Expiration:** 24 hours
- **Issuer:** AuthApi
- **Audience:** AuthApiClients
- **Secret Key:** Configured in `appsettings.Development.json`

4. **Return response:**
   ```json
   {
     "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
     "email": "user@example.com",
     "username": "johndoe",
     "fullName": "John Doe"
   }
   ```

#### 5. Frontend Response Handling

**Location:** `React-Auth-Web-App/src/pages/Login.tsx`

**Success:**
```typescript
const result = await login(data).unwrap();

// 1. Update Redux state
dispatch(setCredentials({
  user: {
    email: result.email,
    username: result.username,
    fullName: result.fullName,
  },
  token: result.token,
}));

// 2. Store token in localStorage
localStorage.setItem('token', result.token);

// 3. Show success message
toast.success('Login successful!');

// 4. Navigate to dashboard
navigate('/dashboard');
```

**Error:**
```typescript
catch (error) {
  toast.error(error?.data?.message || 'Login failed. Please try again.');
}
```

### Login Flow Diagram

```
┌────────────────────────────────────────────────────────┐
│                      USER LOGIN                         │
└────────────────────────────────────────────────────────┘

User enters credentials
    ↓
Client-side validation (Zod)
    ↓ (if valid)
POST /api/auth/login
    ↓
Backend finds user by email
    ↓ (if found)
Backend verifies password hash
    ↓ (if correct)
Generate JWT token
    ↓
Return token + user info
    ↓
Frontend stores token in localStorage
    ↓
Frontend updates Redux state
    ↓
Show success toast
    ↓
Navigate to /dashboard
```

---

## Protected Routes

### How Protection Works

**Location:** `React-Auth-Web-App/src/components/ProtectedRoute.tsx`

```typescript
const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};
```

### Route Configuration

**Location:** `React-Auth-Web-App/src/App.tsx`

```typescript
<Routes>
  <Route path="/" element={<Navigate to="/dashboard" />} />
  <Route path="/login" element={<Login />} />
  <Route path="/signup" element={<Signup />} />
  <Route
    path="/dashboard"
    element={
      <ProtectedRoute>
        <Dashboard />
      </ProtectedRoute>
    }
  />
</Routes>
```

### Authentication Check Flow

```
User navigates to /dashboard
    ↓
ProtectedRoute checks Redux state
    ↓
Is isAuthenticated === true?
    ↓                          ↓
  Yes                         No
    ↓                          ↓
Render Dashboard        Redirect to /login
```

### Token Persistence

**On App Load:**

```typescript
// Redux initial state checks localStorage
const initialState: AuthState = {
  user: null,
  token: localStorage.getItem('token') || null,
  isAuthenticated: !!localStorage.getItem('token'),
};
```

This allows users to remain logged in after page refresh.

---

## Logout Flow

### Step-by-Step Process

**Location:** `React-Auth-Web-App/src/pages/Dashboard.tsx`

```typescript
const handleLogout = () => {
  // 1. Dispatch logout action
  dispatch(logout());

  // 2. Show feedback
  toast.success('Logged out successfully');

  // 3. Navigate to login
  navigate('/login');
};
```

### Redux Logout Action

**Location:** `React-Auth-Web-App/src/store/authSlice.ts`

```typescript
logout: (state) => {
  state.user = null;
  state.token = null;
  state.isAuthenticated = false;
  localStorage.removeItem('token'); // Clear token
},
```

### Logout Flow Diagram

```
User clicks "Logout" button
    ↓
Dispatch logout() action
    ↓
Clear Redux state (user, token, isAuthenticated)
    ↓
Remove token from localStorage
    ↓
Show logout toast
    ↓
Navigate to /login
```

---

## State Management

### Redux Store Structure

```typescript
{
  auth: {
    user: {
      email: string;
      username: string;
      fullName: string;
    } | null,
    token: string | null,
    isAuthenticated: boolean
  },
  authApi: {
    // RTK Query cache
    queries: { ... },
    mutations: { ... }
  }
}
```

### State Flow

**Login:**
```
API Response → setCredentials → Redux State → localStorage
```

**App Load:**
```
localStorage → Redux Initial State → UI
```

**Logout:**
```
User Action → logout → Redux State → localStorage (remove)
```

### RTK Query API Service

**Location:** `React-Auth-Web-App/src/store/authApi.ts`

```typescript
export const authApi = createApi({
  reducerPath: 'authApi',
  baseQuery: fetchBaseQuery({ baseUrl: API_BASE_URL }),
  endpoints: (builder) => ({
    register: builder.mutation<RegisterResponse, RegisterRequest>({ ... }),
    login: builder.mutation<LoginResponse, LoginRequest>({ ... }),
  }),
});
```

**Benefits:**
- Automatic loading states
- Caching
- Automatic refetching
- TypeScript types

---

## Security Considerations

### 1. Password Security

**Frontend:**
- ✅ Never log passwords
- ✅ Use `type="password"` inputs
- ✅ Validate complexity before sending

**Backend:**
- ✅ Hash passwords with PBKDF2 (ASP.NET Core Identity default)
- ✅ Never store plain text passwords
- ✅ Use constant-time comparison
- ✅ Enforce password complexity

### 2. JWT Token Security

**Storage:**
- ⚠️ Currently: `localStorage` (vulnerable to XSS)
- ✅ Better: `httpOnly` cookies (prevents XSS)
- ✅ Best: `httpOnly` + `Secure` + `SameSite` cookies

**Token Expiration:**
- ✅ Tokens expire after 24 hours
- ⚠️ No refresh token (user must re-login)

**Recommendations:**
```typescript
// TODO: Implement refresh tokens
// TODO: Move to httpOnly cookies
// TODO: Add token rotation
```

### 3. CORS Configuration

**Current Setup:**
```csharp
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp", policy =>
    {
        policy.WithOrigins("http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});
```

**Production:**
- Use specific allowed origins
- Enable HTTPS only
- Restrict allowed methods if possible

### 4. HTTPS

**Development:**
- Backend: `https://localhost:7038`
- Frontend: `http://localhost:5173`

**Production:**
- Both should use HTTPS
- Enforce HSTS headers
- Use valid SSL certificates

### 5. Input Validation

**Frontend (Zod):**
- Email format
- Password complexity
- Username restrictions

**Backend (Data Annotations + Identity):**
- Model validation
- SQL injection prevention (EF Core parameterized queries)
- XSS prevention (automatic encoding)

### 6. Error Messages

**Security Best Practice:**
```csharp
// ❌ Don't reveal user existence
return Unauthorized(new { message = "User not found" });

// ✅ Use generic messages
return Unauthorized(new { message = "Invalid email or password" });
```

---

## Troubleshooting

### Common Issues

#### 1. CORS Errors
**Symptom:** "Access to fetch blocked by CORS policy"

**Solution:**
- Check backend CORS configuration
- Verify frontend origin matches allowed origins
- Ensure `UseCors()` is called before `UseAuthorization()`

#### 2. Token Not Persisting
**Symptom:** User logged out after page refresh

**Solution:**
- Check localStorage has token
- Verify Redux initial state reads from localStorage
- Check for JavaScript errors clearing storage

#### 3. 401 Unauthorized
**Symptom:** API returns 401 on protected endpoints

**Solution:**
- Verify token is included in request headers
- Check token hasn't expired
- Validate JWT configuration matches

#### 4. Database Connection Errors
**Symptom:** "Cannot connect to PostgreSQL"

**Solution:**
```bash
# Check PostgreSQL is running
docker ps

# Start PostgreSQL
cd AuthApi && docker-compose up -d

# Verify connection string in appsettings.Development.json
```

#### 5. Migration Errors
**Symptom:** "The model has changed since last migration"

**Solution:**
```bash
cd AuthApi
dotnet ef migrations add FixModelChanges
dotnet ef database update
```

---

## Summary

### Authentication Flow Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    COMPLETE AUTH FLOW                        │
└─────────────────────────────────────────────────────────────┘

1. REGISTRATION
   User → Form → Validation → API → Hash Password → DB
   → Success Message → Redirect to Login

2. LOGIN
   User → Form → Validation → API → Verify Password
   → Generate JWT → Return Token → Store in localStorage
   → Update Redux → Navigate to Dashboard

3. PROTECTED ROUTES
   User navigates → Check isAuthenticated → Allow or Redirect

4. LOGOUT
   User clicks → Clear Redux → Clear localStorage
   → Redirect to Login
```

### Key Takeaways

✅ **Registration:** Validate → Hash → Store → Redirect to Login
✅ **Login:** Validate → Verify → Generate JWT → Store → Redirect
✅ **Protection:** Check Redux state → Allow or Redirect
✅ **Logout:** Clear state → Clear storage → Redirect
✅ **Security:** Hash passwords, validate input, use HTTPS, expire tokens

---

For more information, see:
- [Testing Guide](React-Auth-Web-App/TESTING.md)
- [Backend README](AuthApi/README.md)
- [CLAUDE.md](CLAUDE.md)
