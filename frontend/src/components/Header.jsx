import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, getToken, clearToken } from '../api.js';

// Header mit Navigation: App-Titel, Admin-Link (nur Admins), Logout
export default function Header() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [role, setRole] = useState(null);

  useEffect(() => {
    if (!getToken()) return;
    api.me()
      .then(me => setRole(me.role))
      .catch(() => {});
  }, []);

  function logout() {
    clearToken();
    navigate('/login');
  }

  return (
    <header className="app-header">
      <span className="app-name">{t('app.name')}</span>
      <span className="header-actions">
        {role === 'admin' && <Link to="/admin" className="admin-link">⚙️ Admin</Link>}
        <button onClick={logout} className="logout-btn">{t('app.logout')}</button>
      </span>
    </header>
  );
}
