import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import api from '../services/api';
import { AuthContext } from '../context/AuthContext';
import Login from './Login';
import ForgotPassword from './ForgotPassword';
import ResetPassword from './ResetPassword';

vi.mock('../components/GoogleLoginButton', () => ({ default: () => null }));

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Password recovery', () => {
  it('shows the forgot password link on the login page', () => {
    render(
      <MemoryRouter>
        <AuthContext.Provider value={{ login: vi.fn() }}>
          <Login />
        </AuthContext.Provider>
      </MemoryRouter>
    );

    const link = screen.getByRole('link', { name: '¿Olvidaste tu contraseña?' });
    expect(link).toHaveAttribute('href', '/forgot-password');
  });

  it('requests a password reset email and shows the generic confirmation', async () => {
    const postSpy = vi.spyOn(api, 'post').mockResolvedValue({
      data: { message: 'Si el correo está registrado, recibirás un enlace.' }
    });

    render(
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Correo electrónico'), {
      target: { value: 'ana@example.com' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/auth/password-reset/request', { email: 'ana@example.com' });
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Si el correo está registrado, recibirás un enlace.');
  });

  it('validates the token and confirms the new password', async () => {
    const token = 'a'.repeat(64);
    const postSpy = vi.spyOn(api, 'post').mockResolvedValue({
      data: { message: 'Contraseña actualizada.' }
    });

    render(
      <MemoryRouter initialEntries={[`/reset-password?token=${token}`]}>
        <ResetPassword />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
      target: { value: 'NuevaPassword123!' }
    });
    fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
      target: { value: 'NuevaPassword123!' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar nueva contraseña' }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/auth/password-reset/confirm', {
        token,
        newPassword: 'NuevaPassword123!'
      });
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Contraseña actualizada.');
  });

  it('shows an invalid link message when the reset token is missing', () => {
    render(
      <MemoryRouter initialEntries={['/reset-password']}>
        <ResetPassword />
      </MemoryRouter>
    );

    expect(screen.getByRole('alert')).toHaveTextContent('El enlace de recuperación no es válido');
    expect(screen.queryByRole('button', { name: 'Guardar nueva contraseña' })).not.toBeInTheDocument();
  });
});
