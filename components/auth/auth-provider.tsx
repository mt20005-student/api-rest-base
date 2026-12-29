"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authApi } from "@/lib/api/resources";
import { ApiError, AUTH_EXPIRATION_KEY, AUTH_TOKEN_KEY, AUTH_USER_KEY } from "@/lib/api/client";
import type { AuthUser } from "@/lib/api/types";

type AuthContextValue = {
  user: AuthUser | null;
  isReady: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readCachedUser(): AuthUser | null {
  try {
    const value = window.localStorage.getItem(AUTH_USER_KEY);
    if (!value) return null;
    const user: unknown = JSON.parse(value);
    if (
      user &&
      typeof user === "object" &&
      typeof (user as AuthUser).id === "number" &&
      typeof (user as AuthUser).nombre === "string" &&
      typeof (user as AuthUser).email === "string"
    ) {
      return user as AuthUser;
    }
  } catch {
    // Un caché inválido no debe impedir recuperar la sesión con el API.
  }
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [isReady, setIsReady] = useState(false);

  const logout = useCallback(() => {
    try {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
      window.localStorage.removeItem(AUTH_EXPIRATION_KEY);
      window.localStorage.removeItem(AUTH_USER_KEY);
      // Limpia el token anterior usado por versiones que guardaban sesión por pestaña.
      window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
    } catch {
      // La API seguirá rechazando las peticiones si el token ya no es válido.
    }
    setUser(null);
    setExpiresAt(null);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const session = await authApi.login(email, password);
    try {
      // La expiración se guarda primero para que las demás pestañas reciban
      // el token solo cuando la información de su vencimiento ya está disponible.
      window.localStorage.setItem(AUTH_EXPIRATION_KEY, String(session.expires_at));
      window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(session.user));
      window.localStorage.setItem(AUTH_TOKEN_KEY, session.access_token);
    } catch {
      window.localStorage.removeItem(AUTH_TOKEN_KEY);
      window.localStorage.removeItem(AUTH_EXPIRATION_KEY);
      window.localStorage.removeItem(AUTH_USER_KEY);
      throw new Error("No se pudo guardar la sesión en este navegador. Revisa la configuración de almacenamiento.");
    }
    setExpiresAt(session.expires_at);
    setUser(session.user);
  }, []);

  useEffect(() => {
    let active = true;

    const clearSession = () => {
      try {
        window.localStorage.removeItem(AUTH_TOKEN_KEY);
        window.localStorage.removeItem(AUTH_EXPIRATION_KEY);
        window.localStorage.removeItem(AUTH_USER_KEY);
        window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
      } catch {
        // Ignorar almacenamiento no disponible.
      }
      if (active) {
        setUser(null);
        setExpiresAt(null);
      }
    };

    const restoreSession = (token: string, expiration: number, cachedUser: AuthUser | null) => {
      if (expiration <= Math.floor(Date.now() / 1000)) {
        clearSession();
        return;
      }
      setExpiresAt(expiration);
      if (cachedUser) {
        setUser(cachedUser);
        setIsReady(true);
      }
      authApi.me()
        .then((currentUser) => {
          if (active && window.localStorage.getItem(AUTH_TOKEN_KEY) === token) {
            window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(currentUser));
            setUser(currentUser);
          }
        })
        .catch((error: unknown) => {
          if (
            error instanceof ApiError &&
            error.status === 401 &&
            window.localStorage.getItem(AUTH_TOKEN_KEY) === token
          ) {
            clearSession();
          }
        })
        .finally(() => {
          if (active) setIsReady(true);
        });
    };

    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage || event.key !== AUTH_TOKEN_KEY) return;
      if (!event.newValue) {
        setUser(null);
        setExpiresAt(null);
        setIsReady(true);
        return;
      }
      const expiration = Number(window.localStorage.getItem(AUTH_EXPIRATION_KEY));
      if (!Number.isFinite(expiration) || expiration <= 0) {
        clearSession();
        setIsReady(true);
        return;
      }
      restoreSession(event.newValue, expiration, readCachedUser());
    };

    window.addEventListener("auth:unauthorized", clearSession);
    window.addEventListener("storage", onStorage);

    let token: string | null = null;
    let expiration = 0;
    try {
      token = window.localStorage.getItem(AUTH_TOKEN_KEY);
      expiration = Number(window.localStorage.getItem(AUTH_EXPIRATION_KEY));
    } catch {
      // Si el navegador bloquea localStorage se requerirá volver a iniciar sesión.
    }

    if (token && Number.isFinite(expiration) && expiration > 0) {
      restoreSession(token, expiration, readCachedUser());
    } else {
      if (token) clearSession();
      setIsReady(true);
    }

    return () => {
      active = false;
      window.removeEventListener("auth:unauthorized", clearSession);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    if (expiresAt === null) return;
    const remainingMs = expiresAt * 1000 - Date.now();
    if (remainingMs <= 0) {
      logout();
      return;
    }
    const timeout = window.setTimeout(logout, Math.min(remainingMs, 2_147_000_000));
    return () => window.clearTimeout(timeout);
  }, [expiresAt, logout]);

  const value = useMemo(() => ({ user, isReady, login, logout }), [user, isReady, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return context;
}
