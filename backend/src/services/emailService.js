import { config } from '../config/config.js';

const buildLink = (path, token) => {
  const base = config.emailAppUrl.replace(/\/+$/, '');
  return `${base}${path}?token=${encodeURIComponent(token)}`;
};

const send = async ({ to, subject, text }) => {
  const provider = config.emailProvider;

  if (provider === 'none') {
    return { provider, skipped: true };
  }

  if (provider === 'console') {
    if (process.env.NODE_ENV === 'production') {
      console.warn('[email] EMAIL_PROVIDER=console no registra enlaces en producción; el correo no fue enviado.');
      return { provider, skipped: true };
    }
    console.info(`[email:console] ${subject} -> ${to}\n${text}`);
    return { provider };
  }

  if (provider === 'resend') {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: config.emailFrom,
        to: [to],
        subject,
        text
      })
    });
    if (!response.ok) {
      throw new Error(`Resend respondió con estado ${response.status}.`);
    }
    return { provider };
  }

  throw new Error(`Proveedor de correo no soportado: ${provider}`);
};

export const emailService = {
  send,
  sendVerification({ to, token }) {
    const link = buildLink('/verify-email', token);
    return send({
      to,
      subject: 'Verifica tu correo en Mi Tienda',
      text: `Confirma tu correo con este enlace (válido por 24 horas): ${link}`
    });
  },
  sendPasswordReset({ to, token }) {
    const link = buildLink('/reset-password', token);
    return send({
      to,
      subject: 'Recupera tu contraseña en Mi Tienda',
      text: `Restablece tu contraseña con este enlace (válido por 1 hora): ${link}`
    });
  }
};
