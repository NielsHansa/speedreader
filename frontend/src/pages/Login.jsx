import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, setToken } from '../api.js';

export default function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Invite-Link? → weiter zur Registrierung
  useEffect(() => {
    const invite = searchParams.get('invite');
    if (invite) navigate(`/register?token=${encodeURIComponent(invite)}`, { replace: true });
  }, [searchParams, navigate]);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { token } = await api.login(username, password);
      setToken(token);
      navigate('/library');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-page">
      <form onSubmit={submit} className="login-card">
        <h1>{t('app.name')}</h1>
        <input
          type="text" placeholder={t('app.username')} value={username}
          onChange={e => setUsername(e.target.value)} autoComplete="username" required
        />
        <input
          type="password" placeholder={t('app.password')} value={password}
          onChange={e => setPassword(e.target.value)} autoComplete="current-password" required
        />
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={busy}>{t('app.login')}</button>
      </form>
    </div>
  );
}
