import { createContext, useContext, useEffect, useState } from 'react'

// Who is logged in. The token and user are kept in localStorage so a refresh keeps you logged in.
const AuthContext = createContext(null);

// the saved user, or null (also when the saved text is damaged: the app must never white-screen on it)
function savedUser() {
  try {
    const user = JSON.parse(localStorage.getItem('user'));
    return user && localStorage.getItem('token') ? user : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(savedUser);

  useEffect(() => {
    // the login ended (api.js saw a 401 and dropped the token): carry on as a guest.
    // Pages that need a login then send the visitor to /login and back (components/Protected.jsx).
    const ended = () => setUser(null);
    // logged in or out in another tab: this tab follows
    const otherTab = e => { if (e.key === null || e.key === 'token' || e.key === 'user') setUser(savedUser()); };
    window.addEventListener('pf-session-ended', ended);
    window.addEventListener('storage', otherTab);
    return () => { window.removeEventListener('pf-session-ended', ended); window.removeEventListener('storage', otherTab); };
  }, []);

  function login(data) {               // data = { token, user } from the API
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
  }

  function updateUser(newUser) {
    localStorage.setItem('user', JSON.stringify(newUser));
    setUser(newUser);
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }

  const isAdmin = user?.role === 'ROLE_ADMIN';
  return (
    <AuthContext.Provider value={{ user, isAdmin, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext);
}
