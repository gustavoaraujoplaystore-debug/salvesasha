import type { ReactNode } from 'react';
import { Index } from '@/routes/index';

/** A página inicial é reutilizada no documento, nunca desenhada nem anunciada. */
export function EntradaDiscreta({ children }: { children: ReactNode }) {
  return <><div hidden aria-hidden="true" data-entrada-principal><Index discreta /></div>{children}</>;
}
