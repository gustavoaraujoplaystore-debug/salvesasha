import { lazy, Suspense, useEffect, type ComponentProps } from "react";

const carregar = () => import("./cartao-form");
const Formulario = lazy(() => carregar().then((m) => ({ default: m.CartaoForm })));

/** Payment form loaded on demand, so pages that only might open it do not download Stripe up front. */
export function CartaoForm(props: ComponentProps<typeof Formulario>) {
  return (
    <Suspense fallback={<div role="status" aria-busy="true" className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <Formulario {...props} />
    </Suspense>
  );
}

/** Starts fetching the payment form at the visitor's first touch, scroll or key press, so it is ready by the time they donate. */
export function PrecarregarPagamento() {
  useEffect(() => {
    const eventos = ["pointerdown", "touchstart", "keydown", "scroll"] as const;
    const iniciar = () => { remover(); void carregar(); };
    const remover = () => eventos.forEach((e) => window.removeEventListener(e, iniciar));
    eventos.forEach((e) => window.addEventListener(e, iniciar, { passive: true, once: true }));
    return remover;
  }, []);
  return null;
}
