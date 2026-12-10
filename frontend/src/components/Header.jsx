import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, getToken, clearToken } from '../api.js';

// Farbloser Balken auf allen Seiten: App-Name als Home-Link,
// Admin (nur Admins), Dark-Mode-Toggle, Logout
export default function Header() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [role, setRole] = useState(null);
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    if (!getToken()) return;
    api.me()
      .then(me => { setRole(me.role); setTheme(me.theme || 'light'); })
      .catch(() => {});
  }, []);

  // Theme auf <body> anwenden
  useEffect(() => {
    document.body.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    // Persistieren als User-Setting (best effort)
    api.updateSettings({ theme: next }).catch(() => {});
  }

  function logout() {
    clearToken();
    navigate('/login');
  }

  return (
    <header className="app-bar">
      <Link to="/library" className="app-name">{t('app.name')}</Link>
      <span className="header-actions">
        {role === 'admin' && <Link to="/admin" className="admin-link">⚙️ {t('nav.admin')}</Link>}
        <button onClick={toggleTheme} className="theme-btn" title="Dark Mode umschalten">
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>
        <button onClick={logout} className="logout-btn">{t('app.logout')}</button>
      </span>
    </header>
  );
}
