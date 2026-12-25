import type { NitroAppPlugin } from "nitro/types";

const ebooks: NitroAppPlugin = (app) => {
  app.hooks!.hook("cloudflare:scheduled", async ({ controller }) => {
    if (controller.cron !== "*/15 * * * *") return;
    if (!process.env["RESEND_API_KEY"]?.trim() && !process.env["LOVABLE_API_KEY"]?.trim()) {
      console.warn("ebook-cron: sem provedor de e-mail");
      return;
    }
    const { enviarEbooksPendentes } = await import("./lib/envio-ebook.server");
    console.info("ebook-cron", await enviarEbooksPendentes());
  });
};
export default ebooks;
