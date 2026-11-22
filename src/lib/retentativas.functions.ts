import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type ContextoAdmin = {
  supabase: SupabaseClient<Database>;
  userId: string;
};

async function exigirAdmin(context: ContextoAdmin) {
  const { data: admin, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "admin",
  });
  if (error || !admin) throw new Error("Acesso restrito ao administrador.");
}

export const listarCobrancasComErro = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await exigirAdmin(context);
    const { listarCobrancasPendentes } = await import("./retentativas.server");
    return listarCobrancasPendentes();
  });

export const gerarLinkCobranca = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ pedidoId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await exigirAdmin(context);
    const { gerarLinkRetentativa } = await import("./retentativas.server");
    return { retryUrl: await gerarLinkRetentativa(data.pedidoId) };
  });

export const tentarCobrancaNovamente = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ pedidoId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await exigirAdmin(context);
    const { tentarNovamenteComCartao } = await import("./retentativas.server");
    return tentarNovamenteComCartao(data.pedidoId);
  });

const tokenInput = z.object({ token: z.string().min(40).max(4096) });

export const obterRetentativa = createServerFn({ method: "POST" })
  .inputValidator((input) => tokenInput.parse(input))
  .handler(async ({ data }) => {
    const { obterResumoRetentativa } = await import("./retentativas.server");
    return obterResumoRetentativa(data.token);
  });

export const prepararRetentativa = createServerFn({ method: "POST" })
  .inputValidator((input) => tokenInput.parse(input))
  .handler(async ({ data }) => {
    const { prepararRetentativaPorToken } = await import("./retentativas.server");
    return prepararRetentativaPorToken(data.token);
  });
