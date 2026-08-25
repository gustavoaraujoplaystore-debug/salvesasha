import { createFileRoute, Link, useSearch, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/entrar")({
  head: () => ({
    meta: [
      { title: "Entrar — 21 Dias Mais Perto de Deus" },
      { name: "description", content: "Acesse sua área de membros." },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: z.object({ redirect: z.string().optional() }),
  component: Entrar,
});

function Entrar() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const { redirect } = useSearch({ from: "/entrar" });
  const navigate = useNavigate();

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    setCarregando(false);
    if (error) {
      setErro(error.message === "Invalid login credentials" ? "E-mail ou senha incorretos." : error.message);
      return;
    }
    await navigate({ to: redirect && redirect.startsWith("/") ? redirect : "/app" });
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-md px-5 py-16">
        <div className="card-soft p-6">
          <h1 className="text-2xl">Entrar na sua jornada</h1>
          <p className="mt-2 text-sm text-muted-foreground">Use o mesmo e-mail da compra.</p>

          <form onSubmit={entrar} className="mt-6 space-y-4">
            <label className="block text-sm">
              E-mail
              <input
                type="email"
                required
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label className="block text-sm">
              Senha
              <input
                type="password"
                required
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
            </label>
            {erro ? <p className="text-sm text-red-600">{erro}</p> : null}
            <button
              type="submit"
              disabled={carregando}
              className="w-full rounded-full bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
            >
              {carregando ? "Entrando..." : "Entrar"}
            </button>
          </form>

          <div className="mt-4 flex justify-between text-sm">
            <Link to="/cadastrar" search={{ redirect }} className="text-primary hover:underline">
              Criar conta
            </Link>
            <Link to="/redefinir-senha" className="text-muted-foreground hover:text-primary">
              Esqueci a senha
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
