import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import ProtectedRoute from '../../components/Auth/ProtectedRoute';

// Build a minimal auth context value
const makeAuthValue = (overrides = {}) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  loginUser: vi.fn(),
  logoutUser: vi.fn(),
  updateUser: vi.fn(),
  ...overrides,
});

const renderWithAuth = (authValue, initialPath = '/protected') =>
  render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route
            path="/protected"
            element={
              <ProtectedRoute>
                <div>Protected Content</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login"        element={<div>Login Page</div>} />
          <Route path="/unauthorized" element={<div>Unauthorized Page</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );

describe('ProtectedRoute', () => {
  beforeEach(() => vi.clearAllMocks());

  it('redirects to /login when not authenticated', () => {
    renderWithAuth(makeAuthValue({ isAuthenticated: false }));
    expect(screen.getByText('Login Page')).toBeInTheDocument();
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  it('renders children when authenticated', () => {
    renderWithAuth(
      makeAuthValue({
        isAuthenticated: true,
        user: { role: 'user' },
      })
    );
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('redirects to /unauthorized when role does not match', () => {
    const element = (
      <AuthContext.Provider
        value={makeAuthValue({ isAuthenticated: true, user: { role: 'user' } })}
      >
        <MemoryRouter initialEntries={['/admin-only']}>
          <Routes>
            <Route
              path="/admin-only"
              element={
                <ProtectedRoute requiredRole="admin">
                  <div>Admin Content</div>
                </ProtectedRoute>
              }
            />
            <Route path="/unauthorized" element={<div>Unauthorized Page</div>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );
    render(element);
    expect(screen.getByText('Unauthorized Page')).toBeInTheDocument();
    expect(screen.queryByText('Admin Content')).not.toBeInTheDocument();
  });

  it('renders admin content when role matches', () => {
    const element = (
      <AuthContext.Provider
        value={makeAuthValue({ isAuthenticated: true, user: { role: 'admin' } })}
      >
        <MemoryRouter initialEntries={['/admin-only']}>
          <Routes>
            <Route
              path="/admin-only"
              element={
                <ProtectedRoute requiredRole="admin">
                  <div>Admin Content</div>
                </ProtectedRoute>
              }
            />
            <Route path="/unauthorized" element={<div>Unauthorized Page</div>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    );
    render(element);
    expect(screen.getByText('Admin Content')).toBeInTheDocument();
  });
});
