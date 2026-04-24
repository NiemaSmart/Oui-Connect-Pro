import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, saveToken, getToken, clearToken } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null = unknown, false = logged out
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const t = await getToken();
      if (!t) { setUser(false); return; }
      const me = await api.get("/auth/me");
      setUser(me);
    } catch (_) {
      await clearToken();
      setUser(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const login = async (email, password) => {
    const r = await api.post("/auth/login", { email, password });
    await saveToken(r.token);
    setUser(r.user);
    return r.user;
  };

  const register = async (nom, email, password, pays) => {
    const r = await api.post("/auth/register", { nom, email, password, pays });
    await saveToken(r.token);
    setUser(r.user);
    return r.user;
  };

  const logout = async () => {
    await clearToken();
    setUser(false);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
