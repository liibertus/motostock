import { createContext, useContext, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("motostock_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem("motostock_token") || null);

  const login = async (username, password) => {
    const res = await api.post("/auth/login", { username, password });
    const { token: newToken, user: userData } = res.data.data;

    localStorage.setItem("motostock_token", newToken);
    localStorage.setItem("motostock_user", JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
    return res.data;
  };

  const register = async ({ full_name, username, email, password }) => {
    const res = await api.post("/auth/register", { full_name, username, email, password });
    return res.data;
  };

  const updateUser = (updatedUserData) => {
    localStorage.setItem("motostock_user", JSON.stringify(updatedUserData));
    setUser(updatedUserData);
  };

  const logout = () => {
    localStorage.removeItem("motostock_token");
    localStorage.removeItem("motostock_user");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated: !!token, login, register, updateUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}