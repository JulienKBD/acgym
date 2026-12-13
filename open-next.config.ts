import { defineCloudflareConfig } from '@opennextjs/cloudflare/config'

// Pas de cache Next.js : les pages sont gardées par le cache de Cloudflare (docs/architecture.md, décision 1).
export default defineCloudflareConfig({})
