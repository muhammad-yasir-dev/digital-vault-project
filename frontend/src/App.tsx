import { useState } from 'react'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Unlock from './pages/Unlock'
import { LanguageProvider } from './i18n';

function App() {
  const [token, setToken] = useState<string | null>(
    localStorage.getItem('vault_token')
  );
  const [user, setUser] = useState<any>(
    JSON.parse(localStorage.getItem('vault_user') || 'null')
  );

  const handleLogin = (newToken: string, newUser: any) => {
    setToken(newToken);
    setUser(newUser);
  };

  const handleLogout = () => {
    localStorage.removeItem('vault_token');
    localStorage.removeItem('vault_user');
    localStorage.removeItem('master_password');
    setToken(null);
    setUser(null);
  };

  // Check if this is a nominee unlock link
  if (window.location.pathname === '/unlock') {
    return <Unlock />;
  }

  if (!token || !user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
  <LanguageProvider>
    <Dashboard user={user} onLogout={handleLogout} />
  </LanguageProvider>
);
}

export default App;