import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const racine = (chemin: string) => fileURLToPath(new URL(chemin, import.meta.url))

const alias = { '@': racine('./src') }

export default defineConfig({
  resolve: { alias },
  test: {
    passWithNoTests: true,
    projects: [
      {
        resolve: { alias },
        test: { name: 'unitaires', include: ['tests/unitaires/**/*.test.{ts,tsx}'] },
      },
      {
        // Payload sur une base D1 neuve, en mémoire.
        resolve: {
          alias: { ...alias, '@payload-config': racine('./tests/integration/payload.config.ts') },
        },
        test: {
          name: 'integration',
          include: ['tests/integration/**/*.test.ts'],
          env: { PAYLOAD_SECRET: 'secret-de-test' },
          testTimeout: 30_000,
          hookTimeout: 60_000,
        },
      },
      {
        // La porte d'entrée, dans le vrai moteur de Cloudflare (workerd).
        resolve: { alias },
        test: { name: 'porte', include: ['tests/porte/**/*.test.ts'], hookTimeout: 60_000 },
      },
    ],
  },
})
