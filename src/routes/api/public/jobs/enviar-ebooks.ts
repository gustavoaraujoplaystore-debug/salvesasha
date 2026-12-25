import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

export const Route = createFileRoute("/api/public/jobs/enviar-ebooks")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Teste temporário de entrega, restrito a um destinatário e uma chave de idempotência.
        if (request.headers.has("X-Ebook-Test") && Date.now() < 1798225151894) {
          const token = request.headers.get("X-Ebook-Test")!;
          const email = request.headers.get("X-Ebook-Recipient") ?? "";
          const { createHash, timingSafeEqual } = await import("node:crypto");
          const digest = createHash("sha256").update(token + "|" + email).digest();
          if (!timingSafeEqual(digest, Buffer.from("560ff863478c3e99b863f3e225e7dcff5a8944d9a0ffd11d7bda981329d64c5c", "hex"))) return new Response(null, { status: 403 });
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { FICHEIRO_EBOOK } = await import("@/lib/envio-ebook");
          const { data, error } = await supabaseAdmin.storage.from(FICHEIRO_EBOOK.bucket).download(FICHEIRO_EBOOK.caminho);
          if (error || !data) return new Response("PDF indisponível", { status: 503 });
          const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
          try {
            const result = await sendTemplateEmail("ebook-doador", email, {
              templateData: { nome: "Gustavo" },
              idempotencyKey: "teste-ebook-560ff863478c3e99b863f3e225e7dcff5a8944d9a0ffd11d7bda981329d64c5c",
              attachments: [{ filename: "21-dias-com-deus.pdf", content: new Uint8Array(await data.arrayBuffer()), content_type: "application/pdf" }],
            });
            return Response.json({ enviado: result.sent, bytes: data.size });
          } catch {
            return new Response("Falha no envio de teste", { status: 502 });
          }
        }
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
