import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/atualizar-senha")({
  head: () => ({
    meta: [
      { title: "Nova senha — 21 Dias Mais Perto de Deus" },
      { name: "description", content: "Defina sua nova senha." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AtualizarSenha,
});

function AtualizarSenha() {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.onAuthStateChange(async (event) => {
      if (event === "PASSWORD_RECOVERY") {
        // sessão de recuperação ativa
      }
    });
  }, []);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (senha.length < 6) {
      setErro("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    setCarregando(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setCarregando(false);
    if (error) setErro(error.message);
    else {
      setMensagem("Senha atualizada com sucesso. Redirecionando...");
      setTimeout(() => navigate({ to: "/app" }), 1500);
    }
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-md px-5 py-16">
        <div className="card-soft p-6">
          <h1 className="text-2xl">Defina sua nova senha</h1>
          <form onSubmit={salvar} className="mt-6 space-y-4">
            <label className="block text-sm">
              Nova senha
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
              {carregando ? "Salvando..." : "Salvar senha"}
            </button>
          </form>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
