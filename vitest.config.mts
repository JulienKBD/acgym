import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const racine = (chemin: string) => fileURLToPath(new URL(chemin, import.meta.url))

const alias = {
  '@payload-config': racine('./src/payload.config.ts'),
  '@': racine('./src'),
}

export default defineConfig({
  resolve: { alias },
  test: {
    passWithNoTests: true,
    projects: [
      {
        resolve: { alias },
        test: { name: 'unitaires', include: ['tests/unitaires/**/*.test.ts'] },
      },
      {
        // Payload sur une base D1 neuve, en mémoire.
        resolve: { alias },
        test: {
          name: 'integration',
          include: ['tests/integration/**/*.test.ts'],
          env: { LIAISONS: 'memoire', PAYLOAD_SECRET: 'secret-de-test' },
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
