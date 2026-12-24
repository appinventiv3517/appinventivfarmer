import { useCallback } from 'react';
import { useLocation, useNavigate, type NavigateOptions } from 'react-router-dom';
import { to } from './paths';

/** navigate() for Kisani Didi paths ('/tasks' → '/didi/tasks'). */
export function useNav() {
  const navigate = useNavigate();
  return useCallback(
    (path: string | number, options?: NavigateOptions) => {
      if (typeof path === 'number') navigate(path);
      else navigate(to(path), options);
    },
    [navigate],
  );
}

/**
 * Leaves a form for the page it was opened from, so Back doesn't show that
 * page twice. Opened directly (no page before it), it goes to `path`.
 */
export function useReturn() {
  const navigate = useNavigate();
  const { key } = useLocation();
  return useCallback((path: string) => (key === 'default' ? navigate(to(path), { replace: true }) : navigate(-1)), [navigate, key]);
}
