import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

export const Route = createFileRoute("/api/public/jobs/enviar-ebooks")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // O agendador nativo não precisa de um endpoint HTTP público.
        if (!process.env["LOVABLE_CRON_SECRET"]) return new Response(null, { status: 404 });
        const falha = await authenticateCronRequest(request);
        if (falha) return falha;
        if (!process.env["RESEND_API_KEY"]?.trim() && !process.env["LOVABLE_API_KEY"]?.trim()) {
          return new Response("Envio de e-books sem provedor configurado", { status: 503 });
        }
        const { enviarEbooksPendentes } = await import("@/lib/envio-ebook.server");
        return Response.json(await enviarEbooksPendentes());
      },
    },
  },
});
