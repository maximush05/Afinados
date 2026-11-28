import { useEffect, useState } from 'react';

// Enrutador por hash mínimo: "#/servicios/abc" → ['servicios', 'abc'].

const read = () =>
  window.location.hash
    .replace(/^#\/?/, '')
    .split('/')
    .filter(Boolean)
    .map(decodeURIComponent);

export function useRoute(): string[] {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => {
      setRoute(read());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export const href = (...parts: string[]) => '#/' + parts.map(encodeURIComponent).join('/');

export const navigate = (...parts: string[]) => {
  window.location.hash = href(...parts).slice(1);
};

export const goBack = (fallback: string[] = []) => {
  if (window.history.length > 1) window.history.back();
  else navigate(...fallback);
};
