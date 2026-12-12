import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

export const Route = createFileRoute("/api/public/jobs/enviar-ebooks")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const falha = await authenticateCronRequest(request);
        if (falha) return falha;
        const { enviarEbooksPendentes } = await import("@/lib/envio-ebook.server");
        return Response.json(await enviarEbooksPendentes());
      },
    },
  },
});
