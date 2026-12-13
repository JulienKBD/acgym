import { fileURLToPath } from 'node:url'
import { createTestHarness } from 'wrangler'
import { afterAll, beforeAll } from 'vitest'

/**
 * Lance la vraie porte d'entrée dans le vrai moteur de Cloudflare, avec un moteur Next factice.
 * Les adresses absolues choisissent le nom de domaine vu par le Worker.
 */
export function avecLaPorte(vars: Record<string, string> = {}) {
  const serveur = createTestHarness({
    root: fileURLToPath(new URL('../..', import.meta.url)),
    workers: [
      {
        config: {
          name: 'porte-test',
          main: 'src/porte/index.ts',
          compatibility_date: '2026-12-01',
          compatibility_flags: ['nodejs_compat'],
          alias: { 'moteur-next': './tests/porte/moteur-factice.ts' },
          vars,
        },
      },
    ],
  })

  beforeAll(async () => {
    await serveur.listen()
  })
  afterAll(async () => {
    await serveur.close()
  })

  // Directement au Worker : le serveur de développement, lui, réécrit certaines adresses.
  return (adresse: string, options: RequestInit = {}) =>
    serveur
      .getWorker()
      .fetch(adresse, { redirect: 'manual', ...options } as never) as unknown as Promise<Response>
}
