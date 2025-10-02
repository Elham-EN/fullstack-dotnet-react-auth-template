# ASP.NET Core Authentication API Template

A complete authentication system built with ASP.NET Core 9.0, PostgreSQL, Entity Framework Core, and JWT authentication. This template provides user registration, login, and user management functionality.

---

## Table of Contents

1. [Tech Stack](#tech-stack)
2. [Features](#features)
3. [Project Structure](#project-structure)
4. [Getting Started](#getting-started)
5. [Database Setup](#database-setup)
6. [API Endpoints](#api-endpoints)
7. [Testing with Swagger](#testing-with-swagger)
8. [How It Works](#how-it-works)
9. [Extending This Template](#extending-this-template)

---

## Tech Stack

- **Framework:** ASP.NET Core 9.0 (Web API)
- **Database:** PostgreSQL 16
- **ORM:** Entity Framework Core 9.0
- **Authentication:** ASP.NET Core Identity with JWT Bearer Tokens
- **API Documentation:** Swagger/Swashbuckle
- **Containerization:** Docker (PostgreSQL)

---

## Features

✅ User Registration with custom fields (Email, Username, Password, FullName, Date of Birth)
✅ User Login with JWT token generation
✅ Password hashing and security (via ASP.NET Core Identity)
✅ Get all users endpoint
✅ PostgreSQL database with Docker support
✅ Entity Framework Core migrations
✅ Swagger UI for API testing
✅ Fully commented code for learning purposes

---

## Project Structure

```
AuthApi/
├── Controllers/
│   └── AuthController.cs          # Authentication endpoints (register, login, get users)
├── Data/
│   └── ApplicationDbContext.cs    # EF Core DbContext with Identity
├── DTOs/
│   ├── RegisterDto.cs             # Registration request model
│   ├── LoginDto.cs                # Login request model
│   ├── AuthResponseDto.cs         # Auth response with JWT token
│   └── UserDto.cs                 # User list response model
├── Migrations/                    # EF Core database migrations
├── Models/
│   └── ApplicationUser.cs         # Custom user model (extends IdentityUser)
├── Properties/
│   └── launchSettings.json        # Application launch configuration
├── appsettings.json               # Production settings
├── appsettings.Development.json   # Development settings (connection strings, JWT config)
├── docker-compose.yml             # PostgreSQL container configuration
├── Program.cs                     # Application startup and configuration
└── AuthApi.csproj                 # Project dependencies
```

---

## Getting Started

### Prerequisites

- [.NET 9.0 SDK](https://dotnet.microsoft.com/download/dotnet/9.0)
- [Docker Desktop](https://www.docker.com/products/docker-desktop)
- Code editor (VS Code, Visual Studio, or Rider)

### Step 1: Clone or Use This Template

```bash
# If starting a new project, copy this entire AuthApi folder
```

### Step 2: Install Dependencies

```bash
cd AuthApi
dotnet restore
```

### Step 3: Start PostgreSQL Database

```bash
# Start PostgreSQL container in the background
docker-compose up -d

# Verify it's running
docker ps
```

### Step 4: Apply Database Migrations

```bash
# Create the database schema
dotnet ef database update
```

### Step 5: Run the Application

```bash
dotnet run
```

The API will start at: `https://localhost:7038`

---

## Database Setup

### PostgreSQL Configuration

The `docker-compose.yml` file configures PostgreSQL with:

- **Database Name:** `authdb`
- **Username:** `authuser`
- **Password:** `authpassword`
- **Port:** `5432`

### Connection String

Located in `appsettings.Development.json`:

```json
"ConnectionStrings": {
  "DefaultConnection": "Host=localhost;Port=5432;Database=authdb;Username=authuser;Password=authpassword"
}
```

### Managing Migrations

```bash
# Create a new migration
dotnet ef migrations add MigrationName

# Apply migrations to database
dotnet ef database update

# Remove last migration (if not applied)
dotnet ef migrations remove
```

---

## API Endpoints

### Base URL: `https://localhost:7038/api/auth`

| Method | Endpoint        | Description                          | Authentication |
|--------|-----------------|--------------------------------------|----------------|
| POST   | `/register`     | Register a new user                  | No             |
| POST   | `/login`        | Login and receive JWT token          | No             |
| GET    | `/users`        | Get list of all users                | No             |

---

### 1. Register a New User

**POST** `/api/auth/register`

**Request Body:**
```json
{
  "email": "john@example.com",
  "username": "johndoe",
  "password": "SecurePass123!",
  "fullName": "John Doe",
  "dateOfBirth": "1990-01-15"
}
```

**Response (200 OK):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "email": "john@example.com",
  "username": "johndoe",
  "fullName": "John Doe"
}
```

---

### 2. Login

**POST** `/api/auth/login`

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "SecurePass123!"
}
```

**Response (200 OK):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "email": "john@example.com",
  "username": "johndoe",
  "fullName": "John Doe"
}
```

---

### 3. Get All Users

**GET** `/api/auth/users`

**Response (200 OK):**
```json
[
  {
    "username": "johndoe",
    "email": "john@example.com",
    "fullName": "John Doe",
    "dateOfBirth": "1990-01-15T00:00:00"
  },
  {
    "username": "janedoe",
    "email": "jane@example.com",
    "fullName": "Jane Doe",
    "dateOfBirth": "1992-05-20T00:00:00"
  }
]
```

---

## Testing with Swagger

1. **Run the application:**
   ```bash
   dotnet run
   ```

2. **Open Swagger UI:**
   Navigate to: `https://localhost:7038/swagger`

3. **Test the endpoints:**
   - Click on an endpoint (e.g., POST `/api/auth/register`)
   - Click "Try it out"
   - Fill in the request body
   - Click "Execute"
   - View the response

4. **Using JWT Tokens:**
   - After login/register, copy the `token` from the response
   - Click the "Authorize" button at the top of Swagger
   - Enter: `Bearer <your-token-here>`
   - Now you can access protected endpoints (when added)

---

## How It Works

### 1. User Registration Flow

```
Client → POST /api/auth/register → AuthController
                                         ↓
                                   Validate input
                                         ↓
                                   Create ApplicationUser
                                         ↓
                                   UserManager.CreateAsync (hashes password)
                                         ↓
                                   Save to PostgreSQL
                                         ↓
                                   Generate JWT token
                                         ↓
                                   Return token + user info
```

### 2. User Login Flow

```
Client → POST /api/auth/login → AuthController
                                     ↓
                               Find user by email
                                     ↓
                               Verify password (hash comparison)
                                     ↓
                               Generate JWT token
                                     ↓
                               Return token + user info
```

### 3. JWT Token Structure

The JWT token contains:
- **Sub (Subject):** User ID
- **Email:** User's email
- **Jti (JWT ID):** Unique token identifier
- **Name:** Username
- **Expiration:** 24 hours from creation

### 4. Password Security

- Passwords are **never** stored in plain text
- ASP.NET Core Identity automatically hashes passwords using **PBKDF2**
- Hash is stored in the database
- During login, the provided password is hashed and compared

---

## Extending This Template

### Add Email Confirmation

1. **Update `RegisterDto`** - Add email confirmation token
2. **Send Email** - Use SMTP service (e.g., SendGrid, MailKit)
3. **Create Confirm Endpoint** - Verify token and activate account

### Add Refresh Tokens

1. **Create RefreshToken model** - Store refresh tokens in DB
2. **Update Login** - Return both access and refresh tokens
3. **Create Refresh Endpoint** - Exchange refresh token for new access token

### Add Password Reset

1. **Create ForgotPasswordDto** - Accept email
2. **Generate Reset Token** - Use `UserManager.GeneratePasswordResetTokenAsync`
3. **Send Email** - Send reset link
4. **Create ResetPassword Endpoint** - Verify token and update password

### Add Role-Based Authorization

1. **Configure Roles in Program.cs:**
   ```csharp
   builder.Services.AddIdentity<ApplicationUser, IdentityRole>()
       .AddRoles<IdentityRole>()
       .AddEntityFrameworkStores<ApplicationDbContext>();
   ```

2. **Assign Roles on Registration:**
   ```csharp
   await _userManager.AddToRoleAsync(user, "User");
   ```

3. **Protect Endpoints:**
   ```csharp
   [Authorize(Roles = "Admin")]
   public IActionResult AdminOnly() { }
   ```

### Add User Profile Management

1. **Create UpdateProfileDto** - Accept updated user info
2. **Create PUT endpoint** - Update user details
3. **Require Authentication** - Use `[Authorize]` attribute

### Add Two-Factor Authentication (2FA)

1. **Enable 2FA for user:**
   ```csharp
   await _userManager.SetTwoFactorEnabledAsync(user, true);
   ```

2. **Generate 2FA Code** - Use `UserManager.GenerateTwoFactorTokenAsync`
3. **Verify Code** - Use `UserManager.VerifyTwoFactorTokenAsync`

### Protect Endpoints with JWT

Add the `[Authorize]` attribute to require authentication:

```csharp
[Authorize]
[HttpGet("profile")]
public IActionResult GetProfile()
{
    // Only authenticated users can access this
    var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
    // ... get user profile
}
```

---

## JWT Configuration

Located in `appsettings.Development.json`:

```json
"JwtSettings": {
  "SecretKey": "YourSuperSecretKeyForJwtTokenGenerationMinimum32Characters!",
  "Issuer": "AuthApi",
  "Audience": "AuthApiClients"
}
```

**⚠️ Important for Production:**
- Store `SecretKey` in environment variables or Azure Key Vault
- Use a strong, randomly generated key (64+ characters)
- Never commit secrets to source control

---

## Common Issues & Solutions

### Issue: "Cannot connect to PostgreSQL"
**Solution:** Make sure Docker is running and PostgreSQL container is up:
```bash
docker-compose up -d
docker ps  # Verify container is running
```

### Issue: "Migration already applied"
**Solution:** Remove the last migration and recreate:
```bash
dotnet ef migrations remove
dotnet ef migrations add NewMigrationName
dotnet ef database update
```

### Issue: "401 Unauthorized"
**Solution:**
- Make sure you're sending the JWT token in the Authorization header
- Format: `Authorization: Bearer <your-token>`
- Token expires after 24 hours - generate a new one by logging in

### Issue: "Password too weak"
**Solution:** ASP.NET Core Identity has default password requirements:
- Minimum 6 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

---

## Learning Resources

- [ASP.NET Core Identity Documentation](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/identity)
- [JWT.io - JWT Debugger](https://jwt.io/)
- [Entity Framework Core](https://learn.microsoft.com/en-us/ef/core/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

## Next Steps

- [ ] Add email confirmation functionality
- [ ] Implement refresh tokens
- [ ] Add password reset feature
- [ ] Implement role-based authorization
- [ ] Add user profile management
- [ ] Add two-factor authentication
- [ ] Write unit tests
- [ ] Add logging with Serilog
- [ ] Deploy to production

---

## License

This template is free to use for learning and commercial projects.

---

**Happy Coding! 🚀**
