import { defineConfig } from 'nitro/config'

export default defineConfig({
  plugins: ['./src/ebook-cron.ts'],
  cloudflare: { wrangler: { placement: { mode: "smart" }, triggers: { crons: ['*/15 * * * *'] } } },
})
