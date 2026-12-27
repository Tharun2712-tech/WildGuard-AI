import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token    = localStorage.getItem('wg_token');
    const username = localStorage.getItem('wg_username');
    if (token && username) {
      setUser({ username, token });
    }
    setLoading(false);
  }, []);

  const login = (token, username) => {
    localStorage.setItem('wg_token',    token);
    localStorage.setItem('wg_username', username);
    setUser({ username, token });
  };

  const logout = () => {
    localStorage.removeItem('wg_token');
    localStorage.removeItem('wg_username');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
