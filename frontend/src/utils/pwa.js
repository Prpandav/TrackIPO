import { useState, useEffect } from 'react';

const PWA_SESSION_KEY = 'trackipo_pwa_mode';

function checkDisplayModeStandalone() {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches ||
      window.matchMedia?.('(display-mode: minimal-ui)').matches ||
      window.matchMedia?.('(display-mode: fullscreen)').matches ||
      window.navigator?.standalone === true
  );
}

/**
 * Returns true when running inside an installed PWA / Add-to-Home-Screen window.
 * Checks ?source=pwa (manifest start_url), display-mode media queries,
 * iOS navigator.standalone, and caches the result in sessionStorage so
 * subsequent in-app navigations retain PWA mode.
 */
export function isStandaloneApp() {
  if (typeof window === 'undefined') return false;

  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('source') === 'pwa') {
      sessionStorage.setItem(PWA_SESSION_KEY, '1');
      return true;
    }

    if (checkDisplayModeStandalone()) {
      sessionStorage.setItem(PWA_SESSION_KEY, '1');
      return true;
    }

    return sessionStorage.getItem(PWA_SESSION_KEY) === '1';
  } catch {
    return checkDisplayModeStandalone();
  }
}

export function useIsStandaloneApp() {
  const [standalone, setStandalone] = useState(() => isStandaloneApp());

  useEffect(() => {
    const mq = window.matchMedia?.('(display-mode: standalone)');
    if (!mq) return undefined;

    const handleChange = () => {
      if (isStandaloneApp()) {
        setStandalone(true);
      }
    };

    mq.addEventListener?.('change', handleChange);
    return () => mq.removeEventListener?.('change', handleChange);
  }, []);

  return standalone;
}
