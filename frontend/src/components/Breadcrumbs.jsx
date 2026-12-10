import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useBreadcrumb } from './BreadcrumbContext.jsx';

// Einheitliche, kleine graue Breadcrumbs direkt unter dem Header-Balken.
// Im Reader zeigt der letzte Crumb den Bibliotheks-Eintrag (CSS-Ellipsis kürzt).
export default function Breadcrumbs() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { extra } = useBreadcrumb();

  const crumbs = [{ label: t('nav.home'), to: '/library' }];
  if (extra) crumbs.push({ label: extra });
  else if (pathname.startsWith('/read/')) crumbs.push({ label: t('nav.read') });
  else if (pathname.startsWith('/admin')) crumbs.push({ label: t('nav.admin') });

  return (
    <nav className="breadcrumbs">
      {crumbs.map((c, i) => (
        <span key={i}>
          {i > 0 && <span className="crumb-sep">/</span>}
          {c.to && i < crumbs.length - 1
            ? <Link to={c.to}>{c.label}</Link>
            : <span className="crumb-current">{c.label}</span>}
        </span>
      ))}
    </nav>
  );
}
