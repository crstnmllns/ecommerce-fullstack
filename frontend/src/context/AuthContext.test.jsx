import { useContext } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { AuthContext, AuthProvider } from './AuthContext';
import api from '../services/api';

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

afterEach(() => {
  delete api.defaults.headers.common.Authorization;
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('AuthProvider', () => {
  it('clears loading state and the expired session after a 401', async () => {
    localStorage.setItem('token', 'expired-token');
    vi.spyOn(api, 'get').mockRejectedValue({ response: { status: 401 } });

    const { result } = renderHook(() => useContext(AuthContext), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toBeNull();
    expect(result.current.authError).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
    expect(api.defaults.headers.common.Authorization).toBeUndefined();
  });

  it('logs in with a Google credential and stores the session', async () => {
    const user = { id: 'g1', name: 'Ana Google', email: 'ana@example.com', role: 'user' };
    const postSpy = vi.spyOn(api, 'post').mockResolvedValue({ data: { token: 'google-token', user } });

    const { result } = renderHook(() => useContext(AuthContext), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.loginWithGoogle('google-credential');
    });

    expect(postSpy).toHaveBeenCalledWith('/auth/google', { credential: 'google-credential' });
    expect(localStorage.getItem('token')).toBe('google-token');
    expect(api.defaults.headers.common.Authorization).toBe('Bearer google-token');
    expect(result.current.user).toEqual(user);
  });

  it('allows retrying session verification after a network error', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem('token', 'valid-token');
    const user = { id: 'u1', name: 'Ada', email: 'ada@example.com', role: 'user' };
    const getSpy = vi.spyOn(api, 'get')
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValueOnce({ data: { user } });

    const { result } = renderHook(() => useContext(AuthContext), { wrapper });

    await waitFor(() => expect(result.current.authError).toMatch(/conexión/i));
    expect(result.current.isLoading).toBe(false);

    act(() => result.current.retryAuth());

    await waitFor(() => expect(result.current.user).toEqual(user));
    expect(result.current.authError).toBeNull();
    expect(getSpy).toHaveBeenCalledTimes(2);
    consoleError.mockRestore();
  });
});
