import { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, clearToken } from '../api.js';

export default function Admin() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [me, setMe] = useState(null);
  const [users, setUsers] = useState([]);
  const [invites, setInvites] = useState([]);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteUrl, setInviteUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [armedConfirm, setArmedConfirm] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.me().then(setMe).catch(() => navigate('/login'));
  }, [navigate]);

  async function load() {
    try {
      setUsers(await fetchJson('/api/admin/users'));
      setInvites(await fetchJson('/api/admin/invites'));
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => { if (me?.role === 'admin') load(); }, [me]);

  async function fetchJson(url, opts = {}) {
    const res = await fetch(url, {
      ...opts,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('sr_token')}` },
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `HTTP ${res.status}`);
    return res.json();
  }

  async function createUser(e) {
    e.preventDefault();
    setError('');
    try {
      await fetchJson('/api/admin/users', {
        method: 'POST', body: JSON.stringify({ username: newUsername, password: newPassword }),
      });
      setNewUsername(''); setNewPassword('');
      await load();
    } catch (err) { setError(err.message); }
  }

  async function createInvite(e) {
    e.preventDefault();
    setError('');
    try {
      const inv = await fetchJson('/api/auth/invites', {
        method: 'POST', body: JSON.stringify({ username: inviteName }),
      });
      setInviteUrl(`${window.location.origin}/login?invite=${inv.token}`);
      setInviteName('');
      await load();
    } catch (err) { setError(err.message); }
  }

  // Invite-Link aus Token bauen (für Liste)
  function inviteLink(token) {
    return `${window.location.origin}/login?invite=${token}`;
  }

  // In die Zwischenablage kopieren (Safari-safe mit Fallback)
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback für ältere Safari-Versionen
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  async function revokeInvite(inviteId) {
    // Zwei-Stufen-Confirm statt window.confirm(): blockiert teils in Safari-PWA (kein Dialog, sofort false)
    if (armedConfirm !== 'invite-' + inviteId) {
      setArmedConfirm('invite-' + inviteId);
      setTimeout(() => setArmedConfirm(cur => (cur === 'invite-' + inviteId ? null : cur)), 4000);
      return;
    }
    setArmedConfirm(null);
    setError('');
    try {
      await fetchJson(`/api/admin/invites/${inviteId}`, { method: 'DELETE' });
      await load();
    } catch (err) { setError(err.message); }
  }

  async function resetPassword(userId) {
    const pw = prompt('Neues Passwort:');
    if (!pw) return;
    try {
      await fetchJson(`/api/admin/users/${userId}/password`, {
        method: 'PATCH', body: JSON.stringify({ password: pw }),
      });
    } catch (err) { setError(err.message); }
  }

  async function deleteUser(userId) {
    if (armedConfirm !== 'user-' + userId) {
      setArmedConfirm('user-' + userId);
      setTimeout(() => setArmedConfirm(cur => (cur === 'user-' + userId ? null : cur)), 4000);
      return;
    }
    setArmedConfirm(null);
    try {
      await fetchJson(`/api/admin/users/${userId}`, { method: 'DELETE' });
      await load();
    } catch (err) { setError(err.message); }
  }

  function logout() {
    clearToken();
    navigate('/login');
  }

  if (!me) return null;
  // Nicht-Admins: direkt zurück zur Bibliothek (Admin-Bereich ist nicht aufrufbar)
  if (me.role !== 'admin') {
    return <Navigate to="/library" replace />;
  }

  return (
    <div className="admin-page">
      <header className="library-header">
        <h1>Admin</h1>
        <button onClick={logout}>{t('app.logout')}</button>
      </header>
      {error && <p className="error">{error}</p>}

      <section>
        <h2>User anlegen</h2>
        <form onSubmit={createUser} className="admin-form">
          <input placeholder={t('app.username')} value={newUsername} onChange={e => setNewUsername(e.target.value)} required />
          <input type="password" placeholder={t('app.password')} value={newPassword} onChange={e => setNewPassword(e.target.value)} required />
          <button>Anlegen</button>
        </form>
      </section>

      <section>
        <h2>Invite-URL erzeugen</h2>
        <form onSubmit={createInvite} className="admin-form">
          <input placeholder={t('app.username')} value={inviteName} onChange={e => setInviteName(e.target.value)} required />
          <button>Invite erzeugen</button>
        </form>
        {inviteUrl && (
          <div className="invite-url-row">
            <p className="invite-url">{inviteUrl}</p>
            <button onClick={() => copyText(inviteUrl)}>{copied ? '✓ Kopiert' : '📋 Kopieren'}</button>
          </div>
        )}
        {invites.length > 0 && (
          <ul className="invite-list">
            {invites.map(inv => (
              <li key={inv.id}>
                <span>{inv.username} — {inv.used ? 'eingelöst' : 'offen'}</span>
                <span className="invite-actions">
                  {!inv.used && (
                    <>
                      <button onClick={() => copyText(inviteLink(inv.token))} title="Invite-Link kopieren">📋</button>
                      <button
                        className={"revoke-btn" + (armedConfirm === 'invite-' + inv.id ? ' armed' : '')}
                        onClick={() => revokeInvite(inv.id)}
                        title="Link unbrauchbar machen"
                      >{armedConfirm === 'invite-' + inv.id ? 'Sicher?' : 'Widerrufen'}</button>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2>User ({users.length})</h2>
        <ul className="user-list">
          {users.map(u => (
            <li key={u.id}>
              <span>{u.username} ({u.role})</span>
              <span>
                <button onClick={() => resetPassword(u.id)}>Passwort</button>
                <button
                  className={"delete-btn" + (armedConfirm === 'user-' + u.id ? ' armed' : '')}
                  onClick={() => deleteUser(u.id)}
                >{armedConfirm === 'user-' + u.id ? '❗' : '🗑'}</button>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
