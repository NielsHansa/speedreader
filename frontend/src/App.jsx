import { Outlet } from 'react-router-dom';
import '@fontsource/opendyslexic/400.css';
import '@fontsource/opendyslexic/700.css';
import './styles.css';

export default function App() {
  return (
    <div className="app-shell">
      <Outlet />
    </div>
  );
}
