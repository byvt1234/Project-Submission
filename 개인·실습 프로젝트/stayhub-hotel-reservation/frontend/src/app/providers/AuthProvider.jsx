import { createContext, useCallback, useEffect, useMemo, useState } from 'react';

import * as authApi from '../../features/auth/api/authApi.js';

const TOKEN_KEY = 'stayhub_access_token';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(Boolean(token));

  const saveSession = useCallback((data) => {
    localStorage.setItem(TOKEN_KEY, data.accessToken);
    setToken(data.accessToken);
    setUser(data.user);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    if (!token) {
      setIsInitializing(false);
      return;
    }

    authApi
      .getMe(token)
      .then((result) => setUser(result.data.user))
      .catch(clearSession)
      .finally(() => setIsInitializing(false));
  }, [token, clearSession]);

  const signup = useCallback(
    async (values) => {
      const result = await authApi.signup(values);
      saveSession(result.data);
      return result;
    },
    [saveSession],
  );

  const login = useCallback(
    async (values) => {
      const result = await authApi.login(values);
      saveSession(result.data);
      return result;
    },
    [saveSession],
  );

  const logout = useCallback(async () => {
    try {
      if (token) await authApi.logout(token);
    } finally {
      clearSession();
    }
  }, [token, clearSession]);

  const value = useMemo(
    () => ({ token, user, isAuthenticated: Boolean(token && user), isInitializing, signup, login, logout }),
    [token, user, isInitializing, signup, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
