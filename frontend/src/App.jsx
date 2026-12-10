import { Outlet } from 'react-router-dom';
import Header from './components/Header.jsx';
import Breadcrumbs from './components/Breadcrumbs.jsx';
import { BreadcrumbProvider } from './components/BreadcrumbContext.jsx';
import '@fontsource/opendyslexic/400.css';
import '@fontsource/opendyslexic/700.css';
import './styles.css';

export default function App() {
  return (
    <BreadcrumbProvider>
      <div className="app-shell">
        <Header />
        <Breadcrumbs />
        <Outlet />
      </div>
    </BreadcrumbProvider>
  );
}
