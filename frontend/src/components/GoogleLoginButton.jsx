import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const GoogleLoginButton = ({ text = 'Continue with Google', className = '' }) => {
  const googleBtnRef = useRef(null);
  const [isRendered, setIsRendered] = useState(false);
  const { loginWithGoogle } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  const getTarget = () => {
    const from = location.state?.from;
    if (!from?.pathname || ['/login', '/register', '/landing'].includes(from.pathname)) {
      return '/';
    }
    return `${from.pathname}${from.search || ''}`;
  };

  const handleCredentialResponse = async (response) => {
    try {
      if (!response.credential) {
        showToast('Google authentication failed', 'error');
        return;
      }
      await loginWithGoogle(response.credential);
      showToast('Successfully signed in with Google!', 'success');
      navigate(getTarget(), { replace: true });
    } catch (err) {
      showToast(err.response?.data?.detail || 'Google sign-in failed', 'error');
    }
  };

  useEffect(() => {
    if (!clientId) return undefined;

    let checkInterval = null;
    let attempts = 0;

    const tryRender = () => {
      attempts += 1;
      if (window.google?.accounts?.id && googleBtnRef.current) {
        try {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: handleCredentialResponse,
          });

          googleBtnRef.current.innerHTML = '';
          window.google.accounts.id.renderButton(googleBtnRef.current, {
            theme: 'outline',
            size: 'large',
            width: '100%',
            text: 'continue_with',
            shape: 'rectangular',
          });

          setTimeout(() => {
            if (googleBtnRef.current && googleBtnRef.current.children.length > 0) {
              setIsRendered(true);
            }
          }, 150);

          if (checkInterval) clearInterval(checkInterval);
        } catch (e) {
          console.error('Google button render error:', e);
        }
      } else if (attempts > 25) {
        if (checkInterval) clearInterval(checkInterval);
      }
    };

    tryRender();
    if (!window.google?.accounts?.id) {
      checkInterval = setInterval(tryRender, 150);
    }

    return () => {
      if (checkInterval) clearInterval(checkInterval);
    };
  }, [clientId]);

  const handleCustomClick = () => {
    if (!clientId) {
      showToast('Google login is not configured', 'info');
      navigate('/login');
      return;
    }

    if (window.google?.accounts?.id) {
      try {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleCredentialResponse,
        });
        window.google.accounts.id.prompt((notification) => {
          if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
            navigate('/login');
          }
        });
        return;
      } catch (e) {
        console.error('Prompt error:', e);
      }
    }

    navigate('/login');
  };

  return (
    <div className={`w-full relative flex items-center justify-center min-h-[44px] ${className}`}>
      <div
        ref={googleBtnRef}
        className={`w-full flex justify-center ${isRendered ? 'block' : 'hidden'}`}
      />

      {!isRendered && (
        <button
          type="button"
          onClick={handleCustomClick}
          className="w-full h-11 flex items-center justify-center gap-3 px-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-surface-subtle-dark hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold shadow-sm transition active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span className="truncate">{text}</span>
        </button>
      )}
    </div>
  );
};

export default GoogleLoginButton;
