import { createContext, useContext, useState } from 'react';

// Kontext für den dynamischen letzten Breadcrumb (z. B. Item-Titel im Reader)
const Ctx = createContext({ extra: null, setExtra: () => {} });

export function BreadcrumbProvider({ children }) {
  const [extra, setExtra] = useState(null);
  return <Ctx.Provider value={{ extra, setExtra }}>{children}</Ctx.Provider>;
}

export function useBreadcrumb() {
  return useContext(Ctx);
}
