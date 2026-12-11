import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, setToken } from '../api.js';

// Registrierung per Invite-Link: Username ist vorgegeben (aus dem Invite),
// der User setzt nur sein Passwort.
export default function Register() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') || '';

  const [username, setUsername] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Username aus dem Invite vorab laden (Anzeige "Registrierung für X")
  useState(() => {
    if (!token) { setError(t('register.invalid')); return; }
    fetch(`/api/auth/invite-info?token=${encodeURIComponent(token)}`)
      .then(r => r.json())
      .then(d => {
        if (d.username) { setUsername(d.username); setLoaded(true); }
        else setError(t('register.invalid'));
      })
      .catch(() => setError(t('register.invalid')));
  });

  async function submit(e) {
    e.preventDefault();
    if (password !== password2) { setError(t('register.mismatch')); return; }
    setBusy(true); setError('');
    try {
      const { token: jwt } = await api.register(token, password);
      setToken(jwt);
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
        <p className="register-hint">
          {loaded ? t('register.for', { username }) : token ? t('register.loading') : t('register.invalid')}
        </p>
        <input
          type="password" placeholder={t('register.password')} value={password}
          onChange={e => setPassword(e.target.value)} autoComplete="new-password" required minLength={8}
        />
        <input
          type="password" placeholder={t('register.password2')} value={password2}
          onChange={e => setPassword2(e.target.value)} autoComplete="new-password" required minLength={8}
        />
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={busy || !loaded}>{t('register.create')}</button>
      </form>
    </div>
  );
}
