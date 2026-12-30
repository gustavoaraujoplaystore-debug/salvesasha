import { createContext, useContext, lazy, Suspense, useEffect, useLayoutEffect, useRef, type ComponentProps } from "react";

export const ChaveStripe = createContext<string | undefined>(undefined);

export function usePreviaPagamento(total: number | null, moeda: import("@/lib/moedas").MoedaCampanha, mensal: boolean) {
  const publishableKey = useContext(ChaveStripe);
  if (!publishableKey || !total || !Number.isSafeInteger(total) || total < 100) return null;
  return { publishableKey, totalCentavos: total, moeda, mensal, clientSecret: "", pedidoId: "" };
}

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

/** Preload on idle or first interaction, whichever comes first. */
export function PrecarregarPagamento() {
  useEffect(() => {
    const eventos = ["pointerdown", "touchstart", "keydown", "scroll"] as const;
    let iniciou = false;
    const iniciar = () => { if (!iniciou) { iniciou = true; remover(); void carregar().catch(() => {}); } };
    const remover = () => eventos.forEach((e) => window.removeEventListener(e, iniciar));
    eventos.forEach((e) => window.addEventListener(e, iniciar, { passive: true, once: true }));
    const conexao = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (conexao?.saveData || conexao?.effectiveType?.includes("2g")) return remover;
    const idle = typeof window.requestIdleCallback === "function";
    const handle = idle ? window.requestIdleCallback(iniciar, { timeout: 1500 }) : window.setTimeout(iniciar, 600);
    return () => {
      remover();
      if (idle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
    };
  }, []);
  return null;
}

export function aquecerPagamento() {
  performance.mark?.("checkout:inicio");
  void carregar().catch(() => {
    // React.lazy retries the import when the form is mounted.
  });
}

export function PreparandoPagamento({ titulo, valor }: { titulo: string; valor: string }) {
  const painel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    painel.current?.scrollIntoView({ behavior: "instant", block: "nearest" });
  }, []);
  return (
    <div data-etapa ref={painel} role="status" className="mt-6 scroll-my-20 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center gap-3 font-semibold">
        <span aria-hidden="true" className="size-4 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />
        {titulo}
        <strong className="ms-auto">{valor}</strong>
      </div>
      <div aria-hidden="true" className="mt-5 space-y-4 motion-safe:animate-pulse">
        <div className="h-11 rounded-lg bg-muted" />
        <div className="h-3 w-1/3 rounded bg-muted" />
        <div className="h-12 rounded-lg border border-input bg-muted/50" />
        <div className="grid grid-cols-2 gap-3">
          <div className="h-12 rounded-lg border border-input bg-muted/50" />
          <div className="h-12 rounded-lg border border-input bg-muted/50" />
        </div>
        <div className="h-12 rounded-lg bg-muted" />
      </div>
    </div>
  );
}
