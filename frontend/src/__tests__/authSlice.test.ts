import authReducer, { loginSuccess, logout, setUser, clearError } from '@/store/slices/authSlice';
import { setAccessToken } from '@/services/api.client';
import { User } from '@/types';

jest.mock('@/services/api.client', () => ({
  setAccessToken: jest.fn(),
}));

const user: User = {
  id: 'u_1',
  email: 'alice@example.com',
  name: 'Alice',
  isActive: true,
  isVerified: true,
  subscriptionTier: 'FREE',
  meetingCountThisMonth: 0,
  meetingCountResetAt: null,
  subscriptionExpiresAt: null,
  accountType: 'self',
  organizationId: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const initialState = {
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  error: 'boom',
};

describe('authSlice', () => {
  it('loginSuccess sets user, token, authenticated and clears error', () => {
    const state = authReducer(initialState, loginSuccess({ user, token: 'tok_123' }));

    expect(state.user).toEqual(user);
    expect(state.token).toBe('tok_123');
    expect(state.isAuthenticated).toBe(true);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
    expect(setAccessToken).toHaveBeenCalledWith('tok_123');
  });

  it('logout clears user, token, authenticated and error', () => {
    const loggedIn = authReducer(initialState, loginSuccess({ user, token: 'tok_123' }));
    const state = authReducer(loggedIn, logout());

    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(state.error).toBeNull();
    expect(setAccessToken).toHaveBeenLastCalledWith(null);
  });

  it('setUser updates user and marks authenticated without touching token', () => {
    const state = authReducer(initialState, setUser({ ...user, email: 'bob@example.com' }));

    expect(state.user?.email).toBe('bob@example.com');
    expect(state.isAuthenticated).toBe(true);
    expect(state.token).toBeNull();
  });

  it('clearError clears error only', () => {
    const state = authReducer(initialState, clearError());

    expect(state.error).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(state.user).toBeNull();
  });

  it('returns initial state for unknown action', () => {
    const state = authReducer(undefined, { type: '@@INIT' } as any);

    expect(state.user).toBeNull();
    expect(state.token).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });
});
