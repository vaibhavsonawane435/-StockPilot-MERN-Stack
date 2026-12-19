import { createContext, useContext, useEffect, useState } from 'react';
import { get, post } from '../services/api';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(sessionStorage.getItem('stockpilot.token')));
  useEffect(() => {
    if (!sessionStorage.getItem('stockpilot.token')) return;
    get('/auth/me')
      .then(setUser)
      .catch(() => sessionStorage.removeItem('stockpilot.token'))
      .finally(() => setLoading(false));
  }, []);
  async function authenticate(mode, values) {
    const result = await post(`/auth/${mode}`, values);
    sessionStorage.setItem('stockpilot.token', result.token);
    setUser(result.user);
  }
  function logout() {
    sessionStorage.removeItem('stockpilot.token');
    setUser(null);
  }
  return (
    <AuthContext.Provider value={{ user, loading, authenticate, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
export const useAuth = () => useContext(AuthContext);
