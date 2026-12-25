import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { applyCategoryOverrides } from '../data/categories';
import { applyProgramOverrides } from '../data/programs';
import { api } from '../lib/api';
import type { CategoryOverride, ProgramOverride } from '../types/platform';

const CatalogContext = createContext<{ version: number; reloadCatalog: () => Promise<void> } | null>(null);

/** Loads course edits made in the admin area. The built-in courses show until they arrive. */
export function CatalogProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);

  const reloadCatalog = useCallback(async () => {
    const catalog = await api.get<{ programs: ProgramOverride[]; categories: CategoryOverride[] }>('/catalog');
    // Categories first, because courses take their category name from them.
    applyCategoryOverrides(catalog.categories);
    applyProgramOverrides(catalog.programs);
    setVersion((prev) => prev + 1);
  }, []);

  useEffect(() => {
    reloadCatalog().catch(() => undefined);
  }, [reloadCatalog]);

  return <CatalogContext.Provider value={{ version, reloadCatalog }}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside CatalogProvider');
  return ctx;
}
