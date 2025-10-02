using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using AuthApi.DTOs;
using AuthApi.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;

namespace AuthApi.Controllers;

// Marks this class as an API controller with automatic model validation and HTTP 400 responses
[ApiController]
// Sets the route pattern to "api/Auth" (controller name replaces [controller])
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    // UserManager: Handles user creation, password hashing, and user queries
    private readonly UserManager<ApplicationUser> _userManager;
    // SignInManager: Handles password verification and sign-in logic
    private readonly SignInManager<ApplicationUser> _signInManager;
    // IConfiguration: Access to appsettings.json for JWT settings
    private readonly IConfiguration _configuration;

    // Constructor: Dependency injection automatically provides these services
    public AuthController(
        UserManager<ApplicationUser> userManager,
        SignInManager<ApplicationUser> signInManager,
        IConfiguration configuration)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _configuration = configuration;
    }

    // POST api/auth/register - Creates a new user account
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterDto registerDto)
    {
        // Check if the data passed validation rules (e.g., required fields, email format)
        if (!ModelState.IsValid)
            return BadRequest(ModelState); // Return 400 with validation errors

        // Check if email already exists
        var existingUser = await _userManager.FindByEmailAsync(registerDto.Email);
        if (existingUser != null)
            return BadRequest(new { message = "This email is already registered. Please use a different email or login." });

        // Create a new user object with the registration data
        var user = new ApplicationUser
        {
            Email = registerDto.Email,
            UserName = registerDto.Username,
            FullName = registerDto.FullName,
            DateOfBirth = registerDto.DateOfBirth.HasValue
                ? DateTime.SpecifyKind(registerDto.DateOfBirth.Value, DateTimeKind.Unspecified)
                : null
        };

        // Create the user in the database - Identity automatically hashes the password
        var result = await _userManager.CreateAsync(user, registerDto.Password);

        // If user creation failed (e.g., duplicate email, weak password)
        if (!result.Succeeded)
            return BadRequest(result.Errors); // Return 400 with error details

        // Return 200 OK with success message (no token - user must login)
        return Ok(new {
            message = "Registration successful. Please login.",
            email = user.Email,
            username = user.UserName
        });
    }

    // POST api/auth/login - Authenticates a user and returns a JWT token
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto loginDto)
    {
        // Check if the data passed validation rules
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        // Try to find a user with the provided email
        var user = await _userManager.FindByEmailAsync(loginDto.Email);
        if (user == null)
            return Unauthorized(new { message = "Invalid email or password" }); // Return 401

        // Verify the password is correct (compares hash)
        // Third parameter (false) means don't lock out the user on failed attempts
        var result = await _signInManager.CheckPasswordSignInAsync(user, loginDto.Password, false);
        if (!result.Succeeded)
            return Unauthorized(new { message = "Invalid email or password" }); // Return 401

        // Generate a JWT token for the authenticated user
        var token = GenerateJwtToken(user);

        // Return 200 OK with the token and user info
        return Ok(new AuthResponseDto
        {
            Token = token,
            Email = user.Email!,
            Username = user.UserName!,
            FullName = user.FullName
        });
    }

    // GET api/auth/users - Returns a list of all users
    [HttpGet("users")]
    public IActionResult GetUsers()
    {
        // Get all users from the database using UserManager
        var users = _userManager.Users.ToList();

        // Convert ApplicationUser objects to UserDto objects (only return necessary info)
        var userDtos = users.Select(u => new UserDto
        {
            Username = u.UserName!,
            Email = u.Email!,
            FullName = u.FullName,
            DateOfBirth = u.DateOfBirth
        }).ToList();

        // Return 200 OK with the list of users
        return Ok(userDtos);
    }

    // Private helper method to create a JWT (JSON Web Token)
    private string GenerateJwtToken(ApplicationUser user)
    {
        // Get JWT configuration from appsettings.json
        var jwtSettings = _configuration.GetSection("JwtSettings");
        var secretKey = jwtSettings["SecretKey"]; // Secret key used to sign the token
        var issuer = jwtSettings["Issuer"]; // Who created the token (your API)
        var audience = jwtSettings["Audience"]; // Who can use the token (your clients)

        // Claims: Information stored inside the token (can be read by anyone who has the token)
        var claims = new[]
        {
            // "Sub" (Subject): Unique identifier for the user
            new Claim(JwtRegisteredClaimNames.Sub, user.Id),
            // "Email": User's email address
            new Claim(JwtRegisteredClaimNames.Email, user.Email!),
            // "Jti" (JWT ID): Unique identifier for this specific token (helps prevent token replay)
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            // "Name": Username for the user
            new Claim(ClaimTypes.Name, user.UserName!)
        };

        // Create a symmetric security key from the secret key string
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey!));
        // Create signing credentials using the key and HMAC-SHA256 algorithm
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        // Create the JWT token with all the required information
        var token = new JwtSecurityToken(
            issuer: issuer, // Who created this token
            audience: audience, // Who this token is for
            claims: claims, // User information to include in the token
            expires: DateTime.UtcNow.AddHours(24), // Token expires in 24 hours
            signingCredentials: creds // How to sign the token to prevent tampering
        );

        // Convert the token object to a string that can be sent to the client
        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
