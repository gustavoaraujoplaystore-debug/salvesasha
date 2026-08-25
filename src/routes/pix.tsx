import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { useServerFn } from "@tanstack/react-start";
import { SiteFooter, SiteHeader, brl } from "@/components/site-chrome";
import { consultarStatusPix } from "@/lib/pagamentos.functions";

export const Route = createFileRoute("/pix")({
  head: () => ({
    meta: [
      { title: "Pagamento via Pix — 21 Dias Mais Perto de Deus" },
      { name: "description", content: "Escaneie o QR Code ou copie o código Pix para finalizar." },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: z.object({
    pedido: z.string().uuid(),
    payment: z.string(),
    qr: z.string().optional(),
    copia: z.string().optional(),
    total: z.coerce.number().int(),
  }),
  component: Pix,
});

function Pix() {
  const { pedido, payment, qr, copia, total } = useSearch({ from: "/pix" });
  const [status, setStatus] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const consultar = useServerFn(consultarStatusPix);

  useEffect(() => {
    const interval = setInterval(() => {
        consultar({ data: { paymentId: payment, pedidoId: pedido } })
          .then((r) => {
            setStatus(r.status ?? null);
            if (r.status === "approved") {
            clearInterval(interval);
            window.location.href = `/obrigado?pedido=${pedido}`;
          }
        })
        .catch(() => {});
    }, 4000);
    return () => clearInterval(interval);
  }, [payment, pedido, consultar]);

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-5 py-16 text-center">
        <h1 className="text-3xl">Finalize com Pix</h1>
        <p className="mt-2 text-muted-foreground">
          Escaneie o QR Code no app do seu banco ou copie o código abaixo.
        </p>

        <div className="card-soft mx-auto mt-8 max-w-md p-6">
          <p className="text-sm text-muted-foreground">Total a pagar</p>
          <p className="font-display text-3xl text-primary">{brl(total / 100)}</p>

          {qr ? (
            <img
              src={`data:image/png;base64,${qr}`}
              alt="QR Code Pix"
              className="mx-auto mt-6 h-64 w-64 rounded-lg"
            />
          ) : (
            <div className="mx-auto mt-6 flex h-64 w-64 items-center justify-center rounded-lg bg-secondary">
              <span className="text-muted-foreground">QR Code indisponível</span>
            </div>
          )}

          {copia ? (
            <div className="mt-6">
              <p className="text-xs text-muted-foreground">Copia e cola</p>
              <div className="mt-2 flex items-center gap-2">
                <input
                  readOnly
                  value={copia}
                  className="w-full truncate rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(copia);
                    setCopiado(true);
                    setTimeout(() => setCopiado(false), 2000);
                  }}
                  className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
                >
                  {copiado ? "Copiado" : "Copiar"}
                </button>
              </div>
            </div>
          ) : null}

          {status === "approved" ? (
            <p className="mt-6 text-green-600">Pagamento confirmado! Redirecionando...</p>
          ) : (
            <p className="mt-6 text-sm text-muted-foreground">
              Aguardando confirmação... não feche esta página.
            </p>
          )}

          <Link to="/" className="mt-8 inline-block text-sm text-primary">
            ← Voltar para o início
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
