# Testing Guide

This document explains the testing strategy, tools, and best practices used in this React authentication application.

## Table of Contents
1. [Testing Overview](#testing-overview)
2. [Testing Stack](#testing-stack)
3. [Integration Testing](#integration-testing)
4. [Mock Service Worker (MSW)](#mock-service-worker-msw)
5. [Running Tests](#running-tests)
6. [Writing Tests](#writing-tests)
7. [Best Practices](#best-practices)

---

## Testing Overview

### What is Integration Testing?

**Integration testing** tests how multiple components work together as a complete feature. Unlike unit tests that test individual functions in isolation, integration tests verify the entire user flow from UI interaction to API calls.

**Example Flow:**
```
User clicks "Login" → Form validation → API request → Redux state update → Navigation
```

### Why Integration Testing?

1. **Real-world scenarios** - Tests actual user behavior
2. **Confidence** - Ensures all parts work together correctly
3. **Refactoring safety** - Can refactor implementation without breaking tests
4. **Bug prevention** - Catches issues that unit tests miss

---

## Testing Stack

### 1. Vitest
**Purpose:** Test runner and framework

```bash
npm test              # Run tests in watch mode
npm run test:ui       # Run tests with UI
npm run test:run      # Run tests once
npm run test:coverage # Generate coverage report
```

**Why Vitest?**
- Fast (uses Vite's transform pipeline)
- Compatible with Jest API
- Built-in TypeScript support
- Watch mode with HMR

### 2. React Testing Library
**Purpose:** Render and interact with React components

**Philosophy:** Test components the way users interact with them

```tsx
// ❌ Don't test implementation details
expect(wrapper.find('.email-input')).toExist();

// ✅ Test like a user
expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
```

**Key Methods:**
- `screen.getByRole()` - Find by ARIA role
- `screen.getByLabelText()` - Find by label text
- `screen.getByText()` - Find by text content
- `userEvent.type()` - Simulate typing
- `userEvent.click()` - Simulate clicking
- `waitFor()` - Wait for async operations

### 3. Mock Service Worker (MSW)
**Purpose:** Mock API requests/responses

**How it works:**
```
Your test → HTTP request → MSW intercepts → Returns mock response
```

**Benefits:**
- Tests actual HTTP requests
- No axios/fetch mocking needed
- Same handlers for development and testing
- Network-level mocking (most realistic)

### 4. User Event
**Purpose:** Simulate user interactions realistically

```tsx
const user = userEvent.setup();
await user.type(emailInput, 'test@example.com');
await user.click(loginButton);
```

**Why not `fireEvent`?**
- `userEvent` simulates real browser behavior
- Handles focus, blur, keyboard events
- More realistic timing

---

## Integration Testing

### Test Structure

```tsx
describe('Login Integration Tests', () => {
  beforeEach(() => {
    // Reset mocks and state before each test
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('should successfully login with valid credentials', async () => {
    // 1. ARRANGE - Setup
    const user = userEvent.setup();
    renderWithProviders(<Login />);

    // 2. ACT - User interactions
    await user.type(screen.getByLabelText(/email/i), 'test@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /login/i }));

    // 3. ASSERT - Verify results
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith('Login successful!');
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
    });
    expect(localStorage.getItem('token')).toBe('mock-jwt-token-12345');
  });
});
```

### What Gets Tested?

#### ✅ DO Test:
1. **User interactions** - Typing, clicking, form submission
2. **Form validation** - Client-side validation messages
3. **API integration** - Request/response handling
4. **State management** - Redux state updates
5. **Navigation** - Route changes
6. **UI feedback** - Toast notifications, error messages
7. **Data persistence** - localStorage, sessionStorage

#### ❌ DON'T Test:
1. Implementation details (internal state, function names)
2. Third-party library internals (Redux, React Router)
3. CSS styling (unless it affects functionality)
4. Exact DOM structure

---

## Mock Service Worker (MSW)

### Setup

**1. Define Handlers** (`src/tests/mocks/handlers.ts`)

```tsx
import { http, HttpResponse } from 'msw';

export const handlers = [
  http.post('https://localhost:7038/api/auth/login', async ({ request }) => {
    const body = await request.json();

    // Mock error response
    if (body.email === 'wrong@example.com') {
      return HttpResponse.json(
        { message: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Mock success response
    return HttpResponse.json({
      token: 'mock-jwt-token',
      email: body.email,
      username: 'testuser',
      fullName: 'Test User',
    });
  }),
];
```

**2. Setup Server** (`src/tests/setup.ts`)

```tsx
import { setupServer } from 'msw/node';
import { handlers } from './mocks/handlers';

export const server = setupServer(...handlers);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

### Using MSW in Tests

**Override handlers for specific tests:**

```tsx
it('should handle server error', async () => {
  // Override the default handler
  server.use(
    http.post('*/api/auth/login', () => {
      return HttpResponse.json(
        { message: 'Server error' },
        { status: 500 }
      );
    })
  );

  // Test error handling...
});
```

### MSW Benefits

1. **Realistic** - Tests actual network requests
2. **Reusable** - Same mocks for tests and Storybook
3. **Type-safe** - Full TypeScript support
4. **Debuggable** - Can see network requests in DevTools
5. **Maintainable** - Centralized mock definitions

---

## Running Tests

### Commands

```bash
# Watch mode (recommended for development)
npm test

# Run all tests once
npm run test:run

# Run with UI
npm run test:ui

# Generate coverage report
npm run test:coverage

# Run specific test file
npm test Login.test.tsx

# Run tests matching pattern
npm test -- --grep "should successfully login"
```

### Watch Mode Tips

- **Press `a`** - Run all tests
- **Press `f`** - Run only failed tests
- **Press `t`** - Filter by test name pattern
- **Press `q`** - Quit

---

## Writing Tests

### Test Naming Convention

```tsx
// ✅ Good: Describes behavior
it('should show error message for invalid credentials', ...)

// ❌ Bad: Describes implementation
it('should call loginMutation with correct params', ...)
```

### Querying Elements

**Priority Order (most to least preferred):**

1. **getByRole** - Accessible to screen readers
   ```tsx
   screen.getByRole('button', { name: /login/i })
   screen.getByRole('heading', { name: /sign up/i })
   ```

2. **getByLabelText** - Form inputs
   ```tsx
   screen.getByLabelText(/email address/i)
   ```

3. **getByText** - Non-interactive elements
   ```tsx
   screen.getByText(/welcome back/i)
   ```

4. **getByTestId** - Last resort
   ```tsx
   screen.getByTestId('login-form')
   ```

### Async Operations

**Always use `waitFor` for async operations:**

```tsx
// ❌ Bad: Race condition
await user.click(loginButton);
expect(toast.success).toHaveBeenCalled(); // Might fail

// ✅ Good: Wait for async operation
await user.click(loginButton);
await waitFor(() => {
  expect(toast.success).toHaveBeenCalled();
});
```

### Mocking Dependencies

**React Router:**
```tsx
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});
```

**Toast Notifications:**
```tsx
vi.mock('react-toastify', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));
```

---

## Best Practices

### 1. Test User Behavior, Not Implementation

```tsx
// ❌ Testing implementation
expect(component.state.email).toBe('test@example.com');

// ✅ Testing behavior
expect(screen.getByLabelText(/email/i)).toHaveValue('test@example.com');
```

### 2. Use Accessible Queries

```tsx
// ❌ Fragile selector
screen.getByClassName('submit-btn');

// ✅ Accessible and resilient
screen.getByRole('button', { name: /login/i });
```

### 3. One Assertion Per Test (Generally)

```tsx
// ✅ Focused test
it('should show success toast on login', async () => {
  // ...
  await waitFor(() => {
    expect(toast.success).toHaveBeenCalledWith('Login successful!');
  });
});

// ✅ Another focused test
it('should navigate to dashboard on login', async () => {
  // ...
  await waitFor(() => {
    expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
  });
});
```

### 4. Clean Up After Tests

```tsx
beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});
```

### 5. Use Descriptive Test Names

```tsx
// ✅ Clear and descriptive
it('should show error message when email is already registered', ...)

// ❌ Vague
it('handles duplicate email', ...)
```

### 6. Test Edge Cases

- Empty form submission
- Invalid input formats
- Network errors
- Duplicate data
- Loading states
- Disabled states

### 7. Avoid Test Duplication

```tsx
// Use helper functions for common operations
const fillLoginForm = async (user, email, password) => {
  await user.type(screen.getByLabelText(/email/i), email);
  await user.type(screen.getByLabelText(/password/i), password);
};
```

---

## Common Patterns

### Testing Form Validation

```tsx
it('should show validation error for invalid email', async () => {
  const user = userEvent.setup();
  renderWithProviders(<Login />);

  await user.type(screen.getByLabelText(/email/i), 'invalid');
  await user.click(screen.getByRole('button', { name: /login/i }));

  await waitFor(() => {
    expect(screen.getByText(/invalid email/i)).toBeInTheDocument();
  });
});
```

### Testing API Success

```tsx
it('should successfully register new user', async () => {
  const user = userEvent.setup();
  renderWithProviders(<Signup />);

  // Fill form...
  await user.click(screen.getByRole('button', { name: /sign up/i }));

  await waitFor(() => {
    expect(toast.success).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith('/login');
  });
});
```

### Testing API Errors

```tsx
it('should show error for duplicate email', async () => {
  const user = userEvent.setup();
  renderWithProviders(<Signup />);

  await user.type(screen.getByLabelText(/email/i), 'existing@example.com');
  // Fill other fields...
  await user.click(screen.getByRole('button', { name: /sign up/i }));

  await waitFor(() => {
    expect(toast.error).toHaveBeenCalledWith(
      expect.stringContaining('already registered')
    );
  });
});
```

---

## Debugging Tests

### 1. Use `screen.debug()`

```tsx
it('should render form', () => {
  renderWithProviders(<Login />);
  screen.debug(); // Prints DOM to console
});
```

### 2. Use `screen.logTestingPlaygroundURL()`

```tsx
screen.logTestingPlaygroundURL();
// Opens interactive query selector in browser
```

### 3. Check Queries

```tsx
// If element not found, see what's available
screen.getByRole('button'); // Throws error with available roles
```

### 4. Add `await waitFor` for Timing Issues

```tsx
// If assertion fails unexpectedly
await waitFor(() => {
  expect(element).toBeInTheDocument();
}, { timeout: 3000 });
```

---

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [React Testing Library](https://testing-library.com/react)
- [MSW Documentation](https://mswjs.io/)
- [Common Testing Mistakes](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)
- [Testing Playground](https://testing-playground.com/)

---

## Summary

✅ **Integration tests** verify complete user flows
✅ **MSW** provides realistic API mocking
✅ **Test user behavior**, not implementation
✅ Use **accessible queries** (`getByRole`, `getByLabelText`)
✅ **Wait for async** operations with `waitFor`
✅ Write **descriptive** test names
✅ Test **edge cases** and error handling

Happy Testing! 🧪
