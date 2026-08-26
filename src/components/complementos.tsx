import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { PRECO_UPSELL_1, PRECO_UPSELL_2, brl } from "@/components/site-chrome";
import { CartaoForm } from "@/components/cartao-form";
import { trackPixel } from "@/components/meta-pixel";
import { dispararPurchase } from "@/lib/purchase-track";
import {
  comprarComplementoLogado,
  comprarUpsell,
  consultarStatusPix,
  contextoUpsell,
  meusComplementos,
  pixComplemento,
  pixComplementoLogado,
} from "@/lib/pagamentos.functions";
import { supabase } from "@/integrations/supabase/client";

type Complemento = "oracao30" | "diario";

type Cartao = {
  clientSecret: string;
  publishableKey: string;
  pedidoId: string;
  totalCentavos: number;
  email: string;
};

type Pix = {
  pedidoId: string;
  paymentId: string;
  totalCentavos: number;
  qrBase64: string | null;
  copiaCola: string | null;
  ticketUrl: string | null;
};


const catalogo: {
  id: Complemento;
  titulo: string;
  descricao: string;
  preco: number;
  rotulo: string;
}[] = [
  {
    id: "oracao30",
    titulo: "30 Dias de Oração",
    descricao: "Trinta dias guiados — tema, reflexão, oração, pergunta e prática.",
    preco: PRECO_UPSELL_1,
    rotulo: "Desbloquear por",
  },
  {
    id: "diario",
    titulo: "Diário de Gratidão e Reflexão",
    descricao: "30 páginas para escrever, 7 revisões semanais e retrospectiva final.",
    preco: PRECO_UPSELL_2,
    rotulo: "Desbloquear por",
  },
];

const valoresDoacao = [5, 10, 20, 50];

export function Cadeado({ aberto = false }: { aberto?: boolean }) {
  return (
    <span
      aria-hidden
      className={`inline-flex h-11 w-11 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-gold ${
        aberto ? "" : "cadeado-anim"
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
        {aberto ? (
          <path d="M7 11V7a5 5 0 0 1 9.9-1" strokeLinecap="round" />
        ) : (
          <path d="M7 11V7a5 5 0 0 1 10 0v4" strokeLinecap="round" />
        )}
        <rect x="4" y="11" width="16" height="9" rx="2" />
      </svg>
    </span>
  );
}

export function Complementos({
  pedido,
  titulo = "Complementos opcionais",
}: {
  pedido?: string | undefined;
  titulo?: string;
}) {
  const [produtos, setProdutos] = useState<string[]>([]);
  const [elegivel, setElegivel] = useState(false);
  const [logado, setLogado] = useState(false);
  const [carregando, setCarregando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [cartao, setCartao] = useState<Cartao | null>(null);
  const [pix, setPix] = useState<Pix | null>(null);
  const [pixPago, setPixPago] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const pixRef = useRef<Pix | null>(null);
  pixRef.current = pix;
  const painelRef = useRef<HTMLDivElement | null>(null);

  const [pago, setPago] = useState<string[]>([]);
  const [doacao, setDoacao] = useState(10);
  const [doacaoOutro, setDoacaoOutro] = useState("");

  useEffect(() => {
    let ativo = true;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!ativo) return;
      const temSessao = !!data.user;
      setLogado(temSessao);
      if (temSessao) {
        meusComplementos({ data: undefined })
          .then((r) => ativo && setProdutos(r.produtos))
          .catch(() => undefined);
      }
      if (pedido) {
        contextoUpsell({ data: { pedidoId: pedido } })
          .then((r) => {
            if (!ativo) return;
            setElegivel(r.elegivel);
            if (r.produtos.length) setProdutos((a) => Array.from(new Set([...a, ...r.produtos])));
          })
          .catch(() => undefined);
      }
    })();
    return () => {
      ativo = false;
    };
  }, [pedido]);

  const podeUmClique = elegivel || logado;

  async function comprar(produto: Complemento | "doacao", valorCentavos?: number) {
    setErro(null);
    setCarregando(produto);
    trackPixel("InitiateCheckout", {
      currency: "BRL",
      ...(valorCentavos ? { value: Number((valorCentavos / 100).toFixed(2)) } : {}),
      content_ids: [produto],
    });
    try {
      const resposta =
        pedido && elegivel
          ? await comprarUpsell({
              data: { pedidoOrigem: pedido, produto, ...(valorCentavos ? { valorCentavos } : {}) },
            })
          : await comprarComplementoLogado({
              data: { produto, ...(valorCentavos ? { valorCentavos } : {}) },
            });

      if (resposta.status === "ja_possui") {
        setProdutos((a) => Array.from(new Set([...a, produto])));
        return;
      }
      if (resposta.status === "pago") {
        void dispararPurchase(resposta.pedidoId);
        setPago((a) => [...a, produto]);
        if (produto !== "doacao") setProdutos((a) => Array.from(new Set([...a, produto])));
        return;
      }
      setCartao({
        clientSecret: resposta.clientSecret ?? "",
        publishableKey: resposta.publishableKey,
        pedidoId: resposta.pedidoId,
        totalCentavos: resposta.totalCentavos,
        email: resposta.email,
      });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível concluir agora.");
    } finally {
      setCarregando(null);
    }
  }

  async function pagarComPix(produto: Complemento | "doacao", valorCentavos?: number) {
    setErro(null);
    setCarregando(`pix-${produto}`);
    trackPixel("InitiateCheckout", {
      currency: "BRL",
      ...(valorCentavos ? { value: Number((valorCentavos / 100).toFixed(2)) } : {}),
      content_ids: [produto],
    });
    try {
      const resposta =
        pedido && elegivel
          ? await pixComplemento({
              data: { pedidoOrigem: pedido, produto, ...(valorCentavos ? { valorCentavos } : {}) },
            })
          : await pixComplementoLogado({
              data: { produto, ...(valorCentavos ? { valorCentavos } : {}) },
            });

      if (resposta.status === "ja_possui") {
        setProdutos((a) => Array.from(new Set([...a, produto])));
        return;
      }
      setPixPago(false);
      setPix({
        pedidoId: resposta.pedidoId,
        paymentId: resposta.paymentId,
        totalCentavos: resposta.totalCentavos,
        qrBase64: resposta.qrBase64,
        copiaCola: resposta.copiaCola,
        ticketUrl: resposta.ticketUrl,
      });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível gerar o Pix agora.");
    } finally {
      setCarregando(null);
    }
  }

  useEffect(() => {
    if (!pix || pixPago) return;
    const timer = setInterval(() => {
      const atual = pixRef.current;
      if (!atual) return;
      void consultarStatusPix({
        data: { paymentId: atual.paymentId, pedidoId: atual.pedidoId },
      })
        .then((r) => {
          if (r.status === "approved") {
            setPixPago(true);
            void dispararPurchase(atual.pedidoId);
            setTimeout(() => window.location.reload(), 1500);
          }
        })
        .catch(() => undefined);
    }, 4000);
    return () => clearInterval(timer);
  }, [pix, pixPago]);

  // Ao abrir o painel de pagamento, leva a visão até ele (evita a página "pular").
  useEffect(() => {
    if (!pix && !cartao) return;
    const el = painelRef.current;
    if (!el) return;
    const topo = el.getBoundingClientRect().top + window.scrollY - 24;
    window.scrollTo({ top: topo < 0 ? 0 : topo, behavior: "smooth" });
  }, [pix, cartao]);

  if (pix) {
    return (
      <div ref={painelRef} className="card-soft mt-8 p-6 text-left">
        <h3 className="text-xl">Pague com Pix</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Valor: {brl(pix.totalCentavos / 100)} — a liberação é automática assim que o pagamento é
          confirmado.
        </p>
        {pixPago ? (
          <p className="mt-5 rounded-2xl border border-gold bg-gold/10 p-4 text-gold">
            Pagamento confirmado! Liberando seu acesso…
          </p>
        ) : (
          <>
            {pix.qrBase64 ? (
              <img
                src={`data:image/png;base64,${pix.qrBase64}`}
                alt="QR Code Pix para pagamento do complemento"
                className="mt-5 h-56 w-56 rounded-xl border border-border bg-white p-2"
              />
            ) : null}
            {pix.copiaCola ? (
              <div className="mt-5">
                <p className="text-sm text-muted-foreground">Pix copia e cola:</p>
                <textarea
                  readOnly
                  value={pix.copiaCola}
                  className="mt-2 h-24 w-full rounded-xl border border-border bg-background p-3 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(pix.copiaCola ?? "");
                    setCopiado(true);
                    setTimeout(() => setCopiado(false), 2000);
                  }}
                  className="mt-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
                >
                  {copiado ? "Código copiado!" : "Copiar código Pix"}
                </button>
              </div>
            ) : null}
            <p className="mt-4 text-xs text-muted-foreground">Aguardando confirmação…</p>
          </>
        )}
        <button
          type="button"
          onClick={() => setPix(null)}
          className="mt-5 text-sm text-muted-foreground underline"
        >
          Voltar
        </button>
      </div>
    );
  }



  if (cartao) {
    return (
      <div ref={painelRef} className="card-soft mt-8 p-6 text-left">
        <h3 className="text-xl">Confirme o pagamento</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Valor: {brl(cartao.totalCentavos / 100)}
        </p>
        <div className="mt-5">
          <CartaoForm
            clientSecret={cartao.clientSecret}
            publishableKey={cartao.publishableKey}
            pedidoId={cartao.pedidoId}
            totalCentavos={cartao.totalCentavos}
            email={cartao.email}
            onPago={(pedidoId) => {
              void dispararPurchase(pedidoId);
              setCartao(null);
              setPago((a) => [...a, "confirmado"]);
              window.location.reload();
            }}
            onVoltar={() => setCartao(null)}
          />
        </div>
      </div>
    );
  }

  return (
    <section className="mt-12 text-left">
      <h2 className="text-2xl">{titulo}</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Compra opcional. Recusar não afeta em nada o seu acesso à jornada de 21 dias.
      </p>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {catalogo.map((item) => {
          const liberado = produtos.includes(item.id);
          return (
            <div key={item.id} className="card-soft relative p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-xl">{item.titulo}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{item.descricao}</p>
                </div>
                <Cadeado aberto={liberado} />
              </div>

              {liberado ? (
                <Link
                  to={item.id === "diario" ? "/app/diario" : "/app/$produto/$dia"}
                  {...(item.id === "diario"
                    ? {}
                    : { params: { produto: "oracao30", dia: "1" } })}
                  className="mt-5 inline-block rounded-full border border-gold px-6 py-3 text-sm text-gold"
                >
                  Acessar agora
                </Link>
              ) : podeUmClique ? (
                <>
                  <button
                    type="button"
                    onClick={() => void comprar(item.id)}
                    disabled={carregando === item.id}
                    className="mt-5 w-full rounded-full bg-primary px-6 py-3.5 font-semibold text-primary-foreground disabled:opacity-60"
                  >
                    {carregando === item.id
                      ? "Processando..."
                      : `🔓 ${item.rotulo} ${brl(item.preco)}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => void pagarComPix(item.id)}
                    disabled={carregando === `pix-${item.id}`}
                    className="mt-3 w-full rounded-full border border-gold px-6 py-3.5 font-semibold text-gold disabled:opacity-60"
                  >
                    {carregando === `pix-${item.id}`
                      ? "Gerando Pix..."
                      : `Pagar com Pix ${brl(item.preco)}`}
                  </button>
                </>

              ) : (
                <Link
                  to="/checkout"
                  search={{ upsell: item.id }}
                  className="mt-5 block rounded-full bg-primary px-6 py-3.5 text-center font-semibold text-primary-foreground"
                >
                  {`🔓 ${item.rotulo} ${brl(item.preco)}`}
                </Link>
              )}
              {!liberado && podeUmClique ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  Cartão em 1 clique (mesmo cartão da sua compra) ou Pix com liberação automática.
                </p>

              ) : null}
            </div>
          );
        })}
      </div>

      <div className="card-soft mt-5 p-6">
        <h3 className="text-xl">Contribuição voluntária 💛</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Totalmente separada da compra: você já tem tudo liberado. Se quiser, some um valor
          destinado à causa apoiada — veja{" "}
          <Link to="/transparencia" className="text-gold underline">
            como os recursos são tratados
          </Link>
          .
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {valoresDoacao.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                setDoacao(v);
                setDoacaoOutro("");
              }}
              className={`rounded-full border px-5 py-2.5 text-sm ${
                doacao === v && !doacaoOutro
                  ? "border-gold bg-gold/10 text-gold"
                  : "border-border text-muted-foreground"
              }`}
            >
              {brl(v)}
            </button>
          ))}
          <input
            value={doacaoOutro}
            onChange={(e) => setDoacaoOutro(e.target.value.replace(/[^\d]/g, ""))}
            inputMode="numeric"
            placeholder="Outro valor (R$)"
            className="w-40 rounded-full border border-border bg-background px-5 py-2.5 text-sm"
          />
        </div>
        {podeUmClique ? (
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                void comprar("doacao", (doacaoOutro ? Number(doacaoOutro) : doacao) * 100)
              }
              disabled={carregando === "doacao"}
              className="rounded-full border border-gold px-7 py-3.5 font-semibold text-gold disabled:opacity-60"
            >
              {carregando === "doacao"
                ? "Processando..."
                : `Contribuir com ${brl(doacaoOutro ? Number(doacaoOutro) : doacao)}`}
            </button>
            <button
              type="button"
              onClick={() =>
                void pagarComPix("doacao", (doacaoOutro ? Number(doacaoOutro) : doacao) * 100)
              }
              disabled={carregando === "pix-doacao"}
              className="rounded-full border border-border px-7 py-3.5 font-semibold text-muted-foreground disabled:opacity-60"
            >
              {carregando === "pix-doacao" ? "Gerando Pix..." : "Contribuir com Pix"}
            </button>
          </div>

        ) : (
          <Link
            to="/checkout"
            className="mt-4 inline-block rounded-full border border-gold px-7 py-3.5 font-semibold text-gold"
          >
            Contribuir no checkout
          </Link>
        )}
        {pago.includes("doacao") ? (
          <p className="mt-3 text-sm text-gold">Obrigado pela sua contribuição! 🙏</p>
        ) : null}
      </div>

      {erro ? <p className="mt-4 text-sm text-red-600">{erro}</p> : null}
    </section>
  );
}
