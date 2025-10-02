import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from './test-utils';
import Signup from '../pages/Signup';
import { toast } from 'react-toastify';

// Mock react-router-dom
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock react-toastify
vi.mock('react-toastify', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('Signup Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('should render signup form with all fields', () => {
    renderWithProviders(<Signup />);

    expect(screen.getByRole('heading', { name: /sign up/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^username$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/date of birth/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign up/i })).toBeInTheDocument();
  });

  it('should show validation errors for empty fields', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Signup />);

    const signupButton = screen.getByRole('button', { name: /sign up/i });
    await user.click(signupButton);

    await waitFor(() => {
      expect(screen.getByText(/invalid email address/i)).toBeInTheDocument();
    });
  });

  it('should show validation error for invalid email', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Signup />);

    const emailInput = screen.getByLabelText(/email address/i);
    await user.type(emailInput, 'invalidemail');

    const signupButton = screen.getByRole('button', { name: /sign up/i });
    await user.click(signupButton);

    await waitFor(() => {
      expect(screen.getByText(/invalid email address/i)).toBeInTheDocument();
    });
  });

  it('should show validation error for username with spaces', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Signup />);

    const usernameInput = screen.getByLabelText(/^username$/i);
    await user.type(usernameInput, 'user name');

    const signupButton = screen.getByRole('button', { name: /sign up/i });
    await user.click(signupButton);

    await waitFor(() => {
      expect(
        screen.getByText(/username can only contain letters and numbers/i)
      ).toBeInTheDocument();
    });
  });

  it('should show validation errors for weak password', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Signup />);

    const passwordInput = screen.getByLabelText(/password/i);
    await user.type(passwordInput, 'weak');

    const signupButton = screen.getByRole('button', { name: /sign up/i });
    await user.click(signupButton);

    await waitFor(() => {
      expect(
        screen.getByText(/password must be at least 6 characters/i)
      ).toBeInTheDocument();
    });
  });

  it('should show validation error for password without uppercase', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Signup />);

    const passwordInput = screen.getByLabelText(/password/i);
    await user.type(passwordInput, 'password123!');

    const signupButton = screen.getByRole('button', { name: /sign up/i });
    await user.click(signupButton);

    await waitFor(() => {
      expect(
        screen.getByText(/password must contain at least one uppercase letter/i)
      ).toBeInTheDocument();
    });
  });

  it('should successfully register and navigate to login', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Signup />);

    // Fill in valid form data
    await user.type(screen.getByLabelText(/email address/i), 'newuser@example.com');
    await user.type(screen.getByLabelText(/^username$/i), 'newuser');
    await user.type(screen.getByLabelText(/full name/i), 'New User');
    await user.type(screen.getByLabelText(/date of birth/i), '1990-01-01');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');

    const signupButton = screen.getByRole('button', { name: /sign up/i });
    await user.click(signupButton);

    // Wait for successful registration
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith('/login');
    });
  });

  it('should show error for duplicate email', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Signup />);

    // Fill in form with existing email
    await user.type(screen.getByLabelText(/email address/i), 'existing@example.com');
    await user.type(screen.getByLabelText(/^username$/i), 'newuser');
    await user.type(screen.getByLabelText(/full name/i), 'New User');
    await user.type(screen.getByLabelText(/date of birth/i), '1990-01-01');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');

    const signupButton = screen.getByRole('button', { name: /sign up/i });
    await user.click(signupButton);

    // Wait for error message
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining('email is already registered')
      );
    });

    // Should not navigate
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('should show error for duplicate username', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Signup />);

    // Fill in form with existing username
    await user.type(screen.getByLabelText(/email address/i), 'newuser@example.com');
    await user.type(screen.getByLabelText(/^username$/i), 'existinguser');
    await user.type(screen.getByLabelText(/full name/i), 'New User');
    await user.type(screen.getByLabelText(/date of birth/i), '1990-01-01');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');

    const signupButton = screen.getByRole('button', { name: /sign up/i });
    await user.click(signupButton);

    // Wait for error message
    await waitFor(() => {
      expect(toast.error).toHaveBeenCalled();
    });

    // Should not navigate
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('should navigate to login page when clicking login link', async () => {
    renderWithProviders(<Signup />);

    const loginLink = screen.getByText(/login/i);
    expect(loginLink).toBeInTheDocument();
    expect(loginLink).toHaveAttribute('href', '/login');
  });
});
