import { createContext, useReducer, useEffect, useCallback } from 'react';
import { AUTH_ACTIONS } from '../utils/constants';
import authService from '../services/authService';

export const AuthContext = createContext(null);

// ── State shape ────────────────────────────────────────────────────────────────
const initialState = {
  user: null,
  isAuthenticated: false,
  isLoading: true, // true until session check completes on app load
};

// ── Reducer ────────────────────────────────────────────────────────────────────
const authReducer = (state, action) => {
  switch (action.type) {
    case AUTH_ACTIONS.LOGIN_SUCCESS:
      return {
        ...state,
        user: action.payload,
        isAuthenticated: true,
        isLoading: false,
      };
    case AUTH_ACTIONS.LOGOUT:
      return {
        ...state,
        user: null,
        isAuthenticated: false,
        isLoading: false,
      };
    case AUTH_ACTIONS.UPDATE_USER:
      return {
        ...state,
        user: { ...state.user, ...action.payload },
      };
    case AUTH_ACTIONS.SET_LOADING:
      return { ...state, isLoading: action.payload };
    default:
      return state;
  }
};

// ── Provider ───────────────────────────────────────────────────────────────────
export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // On app load — verify existing session via httpOnly cookie
  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data } = await authService.getMe();
        dispatch({ type: AUTH_ACTIONS.LOGIN_SUCCESS, payload: data.data.user });
      } catch {
        dispatch({ type: AUTH_ACTIONS.LOGOUT });
      }
    };
    checkSession();
  }, []);

  /**
   * loginUser — calls the login API, dispatches LOGIN_SUCCESS on success.
   * @returns {{ success: boolean, message?: string }}
   */
  const loginUser = useCallback(async (email, password) => {
    try {
      const { data } = await authService.login(email, password);
      // Axios response shape: { data: { success, data: { user } } }
      dispatch({ type: AUTH_ACTIONS.LOGIN_SUCCESS, payload: data.data.user });
      return { success: true };
    } catch (err) {
      const message =
        err.response?.data?.error || err.message || 'Login failed.';
      return { success: false, message };
    }
  }, []);

  /**
   * logoutUser — calls logout API to clear server cookies, then clears local state.
   */
  const logoutUser = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore API errors — clear local state regardless
    } finally {
      dispatch({ type: AUTH_ACTIONS.LOGOUT });
    }
  }, []);

  /**
   * updateUser — merge partial updates into the stored user object
   * (e.g. after a profile edit).
   */
  const updateUser = useCallback((updates) => {
    dispatch({ type: AUTH_ACTIONS.UPDATE_USER, payload: updates });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        isLoading: state.isLoading,
        loginUser,
        logoutUser,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
