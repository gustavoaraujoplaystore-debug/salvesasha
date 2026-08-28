import { Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

export const PRECO_PRINCIPAL = 19.9;
export const PRECO_UPSELL_1 = 14.9;
export const PRECO_UPSELL_2 = 9.9;

export function brl(valor: number) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function SiteHeader() {
  const [autenticado, setAutenticado] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setAutenticado(!!data.user));
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "USER_UPDATED" || event === "INITIAL_SESSION") {
        setAutenticado(true);
      }
      if (event === "SIGNED_OUT") setAutenticado(false);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
        <Link to="/" className="font-display text-base leading-tight font-semibold text-primary">
          21 Dias
          <span className="block text-[0.65rem] tracking-[0.18em] text-muted-foreground uppercase">
            Mais perto de Deus
          </span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <Link to="/" hash="como-funciona" className="hover:text-primary">
            Como funciona
          </Link>
          <Link to="/" hash="conteudo" className="hover:text-primary">
            Os 21 dias
          </Link>
          <Link to="/doacao" className="font-medium text-gold hover:text-primary">
            Doe para o Nepal
          </Link>
          <Link to="/transparencia" className="hover:text-primary">
            Transparência
          </Link>
          {autenticado ? (
            <Link to="/app" className="hover:text-primary">
              Minha jornada
            </Link>
          ) : null}
        </nav>
        <div className="flex items-center gap-3">
          {autenticado ? (
            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              className="text-sm text-muted-foreground hover:text-primary"
            >
              Sair
            </button>
          ) : (
            <Link to="/entrar" className="text-sm text-muted-foreground hover:text-primary">
              Entrar
            </Link>
          )}
          <Link
            to="/doacao"
            className="hidden rounded-full border border-cause px-4 py-2 text-sm font-semibold text-cause shadow-soft transition hover:bg-cause hover:text-cause-foreground sm:inline-block"
          >
            Doe para o Nepal
          </Link>
          <Link
            to="/checkout"
            className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            Começar
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-secondary/60">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 text-sm md:grid-cols-3">
        <div>
          <p className="font-display text-lg text-primary">21 Dias Mais Perto de Deus</p>
          <p className="mt-2 text-muted-foreground">
            Um momento por dia para fortalecer sua caminhada com Deus.
          </p>
        </div>
        <div className="flex flex-col gap-2 text-muted-foreground">
          <Link to="/transparencia" className="hover:text-primary">
            Transparência da campanha
          </Link>
          <Link to="/termos" className="hover:text-primary">
            Termos de uso
          </Link>
          <Link to="/privacidade" className="hover:text-primary">
            Política de privacidade
          </Link>
          <Link to="/reembolso" className="hover:text-primary">
            Política de reembolso
          </Link>
        </div>
        <div className="text-muted-foreground">
          <p>
            Produto digital. A compra do e-book não é uma doação. A contribuição para a causa é
            voluntária, opcional e cobrada separadamente.
          </p>
          <p className="mt-3">
            Este material é um recurso de reflexão e devoção pessoal e não substitui aconselhamento
            pastoral, psicológico, médico ou profissional.
          </p>
        </div>
      </div>
    </footer>
  );
}

export function Secao({
  id,
  titulo,
  chapeu,
  children,
  className = "",
  as = "h2",
}: {
  id?: string;
  titulo?: string;
  chapeu?: string;
  children: ReactNode;
  className?: string;
  as?: "h1" | "h2";
}) {
  const Heading = as === "h1" ? "h1" : "h2";
  return (
    <section id={id} className={`mx-auto max-w-6xl px-5 py-16 md:py-20 ${className}`}>
      {chapeu ? (
        <p className="text-xs tracking-[0.22em] text-muted-foreground uppercase">{chapeu}</p>
      ) : null}
      {titulo ? (
        <>
          <Heading className="mt-3 max-w-2xl text-3xl md:text-4xl">{titulo}</Heading>
          <div className="rule-gold mt-5" />
        </>
      ) : null}
      <div className="mt-8">{children}</div>
    </section>
  );
}

export function Progresso({ valor, total }: { valor: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((valor / total) * 100);
  return (
    <div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-gold transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {valor} de {total} concluídos · {pct}%
      </p>
    </div>
  );
}
