import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../context/AuthContext';
import LoginForm from '../../components/Auth/LoginForm';

// Mock axiosInstance used by AuthContext (checkSession) and authService
vi.mock('../../utils/axiosInstance', () => ({
  default: {
    get: vi.fn().mockRejectedValue({ response: { data: { error: 'Not auth' } } }),
    post: vi.fn(),
    interceptors: {
      response: { use: vi.fn() },
    },
  },
}));

// Mock authService
vi.mock('../../services/authService', () => ({
  default: {
    login: vi.fn(),
    logout: vi.fn(),
    getMe: vi.fn(),
  },
}));

const renderLoginForm = () =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <LoginForm />
      </AuthProvider>
    </MemoryRouter>
  );

describe('LoginForm', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders email and password fields', () => {
    renderLoginForm();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('shows validation error for empty submission', async () => {
    renderLoginForm();
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
    });
  });

  it('shows validation error for invalid email', async () => {
    renderLoginForm();
    await userEvent.type(screen.getByLabelText(/email address/i), 'notanemail');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText(/invalid email/i)).toBeInTheDocument();
    });
  });

  it('shows "Register" link', () => {
    renderLoginForm();
    expect(screen.getByRole('link', { name: /register/i })).toBeInTheDocument();
  });

  it('shows "Forgot password?" link', () => {
    renderLoginForm();
    expect(screen.getByRole('link', { name: /forgot password/i })).toBeInTheDocument();
  });

  it('renders Google sign-in button', () => {
    renderLoginForm();
    expect(screen.getByRole('button', { name: /continue with google/i })).toBeInTheDocument();
  });
});
