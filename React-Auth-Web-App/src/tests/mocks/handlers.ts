import { http, HttpResponse } from 'msw';

const API_BASE_URL = 'https://localhost:7038/api';

export const handlers = [
  // Mock successful login
  http.post(`${API_BASE_URL}/auth/login`, async ({ request }) => {
    const body = await request.json() as { email: string; password: string };

    // Simulate invalid credentials
    if (body.email === 'wrong@example.com') {
      return HttpResponse.json(
        { message: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Simulate successful login
    return HttpResponse.json({
      token: 'mock-jwt-token-12345',
      email: body.email,
      username: 'testuser',
      fullName: 'Test User',
    });
  }),

  // Mock successful registration
  http.post(`${API_BASE_URL}/auth/register`, async ({ request }) => {
    const body = await request.json() as {
      email: string;
      username: string;
      password: string;
      fullName: string;
      dateOfBirth: string;
    };

    // Simulate duplicate email
    if (body.email === 'existing@example.com') {
      return HttpResponse.json(
        {
          message:
            'This email is already registered. Please use a different email or login.',
        },
        { status: 400 }
      );
    }

    // Simulate duplicate username (Identity error format)
    if (body.username === 'existinguser') {
      return HttpResponse.json(
        [
          {
            code: 'DuplicateUserName',
            description: `Username '${body.username}' is already taken.`,
          },
        ],
        { status: 400 }
      );
    }

    // Simulate successful registration
    return HttpResponse.json({
      message: 'Registration successful. Please login.',
      email: body.email,
      username: body.username,
    });
  }),
];
