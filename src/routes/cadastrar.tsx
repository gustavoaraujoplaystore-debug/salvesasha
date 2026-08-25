import { createFileRoute, Link, useSearch, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { useServerFn } from "@tanstack/react-start";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { supabase } from "@/integrations/supabase/client";
import { garantirAcessosAposCadastro } from "@/lib/pagamentos.functions";

export const Route = createFileRoute("/cadastrar")({
  head: () => ({
    meta: [
      { title: "Criar conta — 21 Dias Mais Perto de Deus" },
      { name: "description", content: "Crie sua conta para acessar o conteúdo." },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: z.object({ redirect: z.string().optional() }),
  component: Cadastrar,
});

function Cadastrar() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const { redirect } = useSearch({ from: "/cadastrar" });
  const navigate = useNavigate();
  const garantir = useServerFn(garantirAcessosAposCadastro);

  async function cadastrar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setMensagem(null);
    if (senha.length < 6) {
      setErro("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    setCarregando(true);
    const { error, data } = await supabase.auth.signUp({
      email,
      password: senha,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) {
      setCarregando(false);
      setErro(error.message);
      return;
    }

    if (data.session) {
      try {
        await garantir({ data: undefined });
      } catch {
        // não bloqueia o cadastro
      }
      await navigate({ to: redirect && redirect.startsWith("/") ? redirect : "/app" });
    } else {
      setMensagem("Enviamos um link de confirmação para o seu e-mail. Verifique a caixa de entrada.");
    }
    setCarregando(false);
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-md px-5 py-16">
        <div className="card-soft p-6">
          <h1 className="text-2xl">Criar sua conta</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Use o mesmo e-mail da compra para liberar o acesso automaticamente.
          </p>

          <form onSubmit={cadastrar} className="mt-6 space-y-4">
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
            {mensagem ? <p className="text-sm text-green-600">{mensagem}</p> : null}
            <button
              type="submit"
              disabled={carregando}
              className="w-full rounded-full bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
            >
              {carregando ? "Criando..." : "Criar conta"}
            </button>
          </form>

          <p className="mt-4 text-sm">
            Já tem conta?{" "}
            <Link to="/entrar" search={{ redirect }} className="text-primary hover:underline">
              Entrar
            </Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
