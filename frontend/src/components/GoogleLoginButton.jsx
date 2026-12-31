import { useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/getApiErrorMessage';

const GOOGLE_SCRIPT_ID = 'google-identity-services';
const GOOGLE_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

let googleScriptPromise;

const loadGoogleIdentityScript = () => {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (googleScriptPromise) return googleScriptPromise;

  googleScriptPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById(GOOGLE_SCRIPT_ID);
    const handleLoad = () => resolve();
    const handleError = () => {
      googleScriptPromise = undefined;
      reject(new Error('No se pudo cargar Google Sign-In.'));
    };

    if (existing) {
      existing.addEventListener('load', handleLoad, { once: true });
      existing.addEventListener('error', handleError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = GOOGLE_SCRIPT_ID;
    script.src = GOOGLE_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = handleLoad;
    script.onerror = handleError;
    document.head.appendChild(script);
  });

  return googleScriptPromise;
};

export default function GoogleLoginButton() {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
  const { loginWithGoogle } = useContext(AuthContext);
  const navigate = useNavigate();
  const buttonRef = useRef(null);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!clientId) return undefined;
    let active = true;

    loadGoogleIdentityScript()
      .then(() => {
        if (!active || !buttonRef.current || !window.google?.accounts?.id) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async ({ credential }) => {
            setError('');
            setIsSubmitting(true);
            try {
              await loginWithGoogle(credential);
              navigate('/');
            } catch (requestError) {
              setError(getApiErrorMessage(requestError, 'No se pudo iniciar sesión con Google. Inténtalo nuevamente.'));
            } finally {
              setIsSubmitting(false);
            }
          }
        });
        window.google.accounts.id.renderButton(buttonRef.current, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          width: 320
        });
      })
      .catch(() => {
        if (active) setError('No se pudo cargar el inicio de sesión con Google.');
      });

    return () => {
      active = false;
    };
  }, [clientId, loginWithGoogle, navigate]);

  if (!clientId) return null;

  return (
    <div className="mt-5 border-t border-sand-200 pt-5">
      <p className="mb-3 text-center text-xs font-bold uppercase tracking-[0.16em] text-graphite-400">o continúa con</p>
      <div aria-busy={isSubmitting} className="flex min-h-11 justify-center">
        <div ref={buttonRef} />
      </div>
      {error && <p role="alert" className="ui-alert-error mt-3">{error}</p>}
    </div>
  );
}
