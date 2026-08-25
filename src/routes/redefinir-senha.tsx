import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/redefinir-senha")({
  head: () => ({
    meta: [
      { title: "Redefinir senha — 21 Dias Mais Perto de Deus" },
      { name: "description", content: "Receba um link para redefinir sua senha." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: RedefinirSenha,
});

function RedefinirSenha() {
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setMensagem(null);
    setCarregando(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/atualizar-senha`,
    });
    setCarregando(false);
    if (error) setErro(error.message);
    else setMensagem("Enviamos o link de redefinição para o seu e-mail.");
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-md px-5 py-16">
        <div className="card-soft p-6">
          <h1 className="text-2xl">Redefinir senha</h1>
          <form onSubmit={enviar} className="mt-6 space-y-4">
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
            {erro ? <p className="text-sm text-red-600">{erro}</p> : null}
            {mensagem ? <p className="text-sm text-green-600">{mensagem}</p> : null}
            <button
              type="submit"
              disabled={carregando}
              className="w-full rounded-full bg-primary py-3 font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60"
            >
              {carregando ? "Enviando..." : "Enviar link"}
            </button>
          </form>
          <p className="mt-4 text-sm">
            <Link to="/entrar" className="text-primary hover:underline">
              Voltar para o login
            </Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
