import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';

// ── Mock axiosInstance to control session restore behaviour ───────────────
const mockAxiosGet = vi.fn();
vi.mock('../../utils/axiosInstance', () => ({
  default: {
    get: mockAxiosGet,
    post: vi.fn(),
    interceptors: { response: { use: vi.fn() } },
  },
}));

vi.mock('../../services/authService', () => ({
  default: {
    login: vi.fn(),
    logout: vi.fn(),
  },
}));

// A simple consumer of AuthContext
import { AuthProvider } from '../../context/AuthContext';
import useAuth from '../../hooks/useAuth';

const Consumer = () => {
  const { isAuthenticated, isLoading, user } = useAuth();
  if (isLoading) return <div>Loading...</div>;
  if (isAuthenticated) return <div>Hello {user.firstName}</div>;
  return <div>Not authenticated</div>;
};

const renderWithProvider = () =>
  render(
    <MemoryRouter>
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    </MemoryRouter>
  );

describe('AuthContext — session restore', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows loading initially', () => {
    // Never resolves — stays loading
    mockAxiosGet.mockReturnValue(new Promise(() => {}));
    renderWithProvider();
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('sets isAuthenticated=true when /auth/me succeeds', async () => {
    mockAxiosGet.mockResolvedValue({
      data: { data: { user: { firstName: 'Jane', role: 'user' } } },
    });

    renderWithProvider();

    await waitFor(() => {
      expect(screen.getByText('Hello Jane')).toBeInTheDocument();
    });
  });

  it('sets isAuthenticated=false when /auth/me fails', async () => {
    mockAxiosGet.mockRejectedValue(new Error('Unauthorized'));

    renderWithProvider();

    await waitFor(() => {
      expect(screen.getByText('Not authenticated')).toBeInTheDocument();
    });
  });
});

// ── Unit test the authReducer directly via context values ─────────────────
describe('AuthContext — loginUser / logoutUser', () => {
  const authService = require('../../services/authService').default;

  it('loginUser dispatches LOGIN_SUCCESS on success', async () => {
    mockAxiosGet.mockRejectedValue({}); // no existing session

    authService.login = vi.fn().mockResolvedValue({
      data: { data: { user: { firstName: 'Bob', role: 'user' } } },
    });

    let contextValue;
    const Capture = () => {
      contextValue = useAuth();
      return null;
    };

    render(
      <MemoryRouter>
        <AuthProvider>
          <Capture />
        </AuthProvider>
      </MemoryRouter>
    );

    // Wait for initial session check to finish
    await waitFor(() => expect(contextValue.isLoading).toBe(false));

    await contextValue.loginUser('bob@example.com', 'Pass1!');

    expect(contextValue.isAuthenticated).toBe(true);
    expect(contextValue.user.firstName).toBe('Bob');
  });

  it('loginUser returns { success: false } when API throws', async () => {
    mockAxiosGet.mockRejectedValue({});

    authService.login = vi.fn().mockRejectedValue({
      response: { data: { error: 'Bad credentials' } },
    });

    let contextValue;
    const Capture = () => {
      contextValue = useAuth();
      return null;
    };

    render(
      <MemoryRouter>
        <AuthProvider>
          <Capture />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(contextValue.isLoading).toBe(false));

    const result = await contextValue.loginUser('x@x.com', 'bad');
    expect(result).toEqual({ success: false, message: 'Bad credentials' });
    expect(contextValue.isAuthenticated).toBe(false);
  });
});
