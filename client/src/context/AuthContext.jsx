import { createContext, useEffect, useMemo, useState } from "react";
import {
  loginRequest,
  meRequest,
  registerRequest,
} from "../services/auth.service";
import { ROLES, TOKEN_STORAGE_KEY } from "../utils/constants";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_STORAGE_KEY) || null
  );
  // True while we check an existing token on first load.
  const [initializing, setInitializing] = useState(Boolean(token));

  const storeSession = (nextToken) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setToken(nextToken);
  };

  const clearSession = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setProfile(null);
  };

  const loadCurrentUser = async () => {
    const data = await meRequest();
    setUser(data.user);
    setProfile(data.profile);
    return data.user;
  };

  // On refresh, restore the session from the stored token.
  useEffect(() => {
    if (!token) {
      setInitializing(false);
      return;
    }

    let cancelled = false;

    const restore = async () => {
      try {
        const data = await meRequest();
        if (!cancelled) {
          setUser(data.user);
          setProfile(data.profile);
        }
      } catch {
        if (!cancelled) clearSession();
      } finally {
        if (!cancelled) setInitializing(false);
      }
    };

    restore();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const login = async (credentials) => {
    const data = await loginRequest(credentials);
    storeSession(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (values) => {
    const data = await registerRequest(values);
    storeSession(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => clearSession();

  const value = useMemo(
    () => ({
      user,
      profile,
      token,
      initializing,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === ROLES.ADMIN,
      isProvider: user?.role === ROLES.PROVIDER,
      login,
      register,
      logout,
      refreshProfile: loadCurrentUser,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, profile, token, initializing]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
