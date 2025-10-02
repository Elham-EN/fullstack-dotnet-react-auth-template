# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a fullstack authentication system with an ASP.NET Core 9.0 backend API and a React + TypeScript frontend, demonstrating JWT-based authentication with PostgreSQL database.

**Solution Structure:**
- `AuthApi/` - ASP.NET Core Web API (backend)
- `React-Auth-Web-App/` - React + Vite + TypeScript (frontend)
- `auth_v1.sln` - Visual Studio solution file (contains only AuthApi project)

## Backend (AuthApi)

### Tech Stack
- ASP.NET Core 9.0 Web API
- PostgreSQL 16 with Entity Framework Core 9.0
- ASP.NET Core Identity for user management
- JWT Bearer authentication
- Swagger/Swashbuckle for API documentation

### Development Commands

**Database:**
```bash
# Start PostgreSQL container (required before running the API)
cd AuthApi
docker-compose up -d

# Verify PostgreSQL is running
docker ps

# Stop PostgreSQL
docker-compose down
```

**Migrations:**
```bash
cd AuthApi
# Create new migration
dotnet ef migrations add MigrationName

# Apply migrations to database
dotnet ef database update

# Remove last migration (if not applied)
dotnet ef migrations remove
```

**Build & Run:**
```bash
cd AuthApi
# Restore dependencies
dotnet restore

# Build
dotnet build

# Run the API (starts at https://localhost:7038)
dotnet run

# Access Swagger UI
# Navigate to: https://localhost:7038/swagger
```

**Solution-level commands:**
```bash
# Build entire solution
dotnet build auth_v1.sln

# Run from solution root
dotnet run --project AuthApi/AuthApi.csproj
```

### Architecture

**Key Components:**
- `Program.cs` - Application startup, configures services (DbContext, Identity, JWT, CORS)
- `ApplicationDbContext` - EF Core context, inherits from `IdentityDbContext<ApplicationUser>`
- `ApplicationUser` - Custom user model extending `IdentityUser` with `FullName` and `DateOfBirth`

**Authentication Flow:**
1. User registers/logs in via `AuthController`
2. `UserManager<ApplicationUser>` handles user creation and password verification
3. `SignInManager<ApplicationUser>` validates credentials
4. JWT token generated with claims (Sub=UserId, Email, Name, Jti)
5. Token expires in 24 hours (configured in `GenerateJwtToken` method)

**Database Configuration:**
- Connection string in `appsettings.Development.json`
- Database: `authdb`, User: `authuser`, Password: `authpassword`
- Port: 5432 (PostgreSQL default)

**API Endpoints:**
- `POST /api/auth/register` - User registration (returns JWT token)
- `POST /api/auth/login` - User login (returns JWT token)
- `GET /api/auth/users` - Get all users (currently unprotected)

**DTOs Pattern:**
- Request DTOs: `RegisterDto`, `LoginDto`
- Response DTOs: `AuthResponseDto`, `UserDto`
- Located in `DTOs/` folder

### Important Notes

**JWT Configuration:**
- Settings in `appsettings.Development.json` under `JwtSettings`
- SecretKey must be minimum 32 characters for HMAC-SHA256
- Token validation configured in `Program.cs` (issuer, audience, lifetime, signing key)

**Identity Configuration:**
- Default password requirements: min 6 chars, uppercase, lowercase, number, special char
- Password hashing uses PBKDF2 (ASP.NET Core Identity default)
- Configured with `AddIdentity<ApplicationUser, IdentityRole>()` in `Program.cs`

**Adding Protected Endpoints:**
Use `[Authorize]` attribute and access user claims via `User.FindFirst(ClaimTypes.NameIdentifier)?.Value`

## Frontend (React-Auth-Web-App)

### Tech Stack
- React 19.1.1 with TypeScript 5.9
- Vite 7.1 (build tool)
- Material-UI (MUI) for UI components
- Redux Toolkit for state management
- React Router for navigation
- React Hook Form for forms
- React Toastify for notifications

### Development Commands

```bash
cd React-Auth-Web-App

# Install dependencies
npm install

# Run dev server (with HMR)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

### Current State

The React app is currently a Vite template placeholder (displays Vite + React logos with counter). It has all the necessary dependencies installed for building the authentication UI:
- MUI components for UI
- Redux Toolkit for auth state management
- React Router for routing
- React Hook Form for login/register forms

**Expected Integration:**
- Forms will call AuthApi endpoints at `https://localhost:7038/api/auth`
- Store JWT token in Redux state or localStorage
- Include token in Authorization header: `Bearer <token>`

## Common Development Workflow

1. **Start PostgreSQL:**
   ```bash
   cd AuthApi && docker-compose up -d
   ```

2. **Run Backend:**
   ```bash
   cd AuthApi && dotnet run
   ```

3. **Run Frontend:**
   ```bash
   cd React-Auth-Web-App && npm run dev
   ```

4. **Test API with Swagger:**
   Navigate to `https://localhost:7038/swagger`

## Database Migrations

When modifying `ApplicationUser` or adding new entities:
1. Create migration: `dotnet ef migrations add DescriptiveName`
2. Review generated migration in `Migrations/` folder
3. Apply to database: `dotnet ef database update`
4. If migration fails, remove it: `dotnet ef migrations remove`

## Key Differences from Standard Setup

- Solution file only includes AuthApi project (React app is separate)
- No CORS configuration in current `Program.cs` (may need to add for frontend integration)
- JWT token returned immediately on registration (no email confirmation)
- No refresh token implementation
- GET /users endpoint is unprotected (consider adding `[Authorize]` attribute)
