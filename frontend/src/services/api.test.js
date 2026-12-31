import { afterEach, describe, expect, it } from 'vitest';
import api from './api';

const originalAdapter = api.defaults.adapter;

afterEach(() => {
  api.defaults.adapter = originalAdapter;
  localStorage.clear();
  delete api.defaults.headers.common.Authorization;
});

describe('api client', () => {
  it('adds the current token from localStorage to each request', async () => {
    let captured;
    api.defaults.adapter = async (config) => {
      captured = config;
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    };

    localStorage.setItem('token', 'first-token');
    await api.get('/payments/orders/order-1/status');
    expect(captured.headers.get('Authorization')).toBe('Bearer first-token');

    localStorage.setItem('token', 'second-token');
    await api.get('/payments/orders/order-1/status');
    expect(captured.headers.get('Authorization')).toBe('Bearer second-token');
  });

  it('does not add Authorization when there is no stored token', async () => {
    let captured;
    api.defaults.adapter = async (config) => {
      captured = config;
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    };

    await api.get('/products');

    expect(captured.headers.get('Authorization')).toBeUndefined();
  });
});
