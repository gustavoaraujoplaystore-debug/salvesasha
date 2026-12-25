import { defineConfig } from 'nitro/config'

export default defineConfig({
  plugins: ['./src/ebook-cron.ts'],
  cloudflare: { wrangler: { triggers: { crons: ['*/15 * * * *'] } } },
})
