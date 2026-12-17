import type { AxiosError } from 'axios';

interface ApiErrorData {
  message?: unknown;
}

export function getApiErrorMessage(
  error: unknown,
  fallback: string
): string {
  const axiosError = error as AxiosError<ApiErrorData>;
  const message = axiosError?.response?.data?.message;
  return typeof message === 'string' && message.trim() ? message : fallback;
}
