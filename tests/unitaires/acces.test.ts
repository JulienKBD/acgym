import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose'
import { beforeAll, describe, expect, test } from 'vitest'
import { verifierAcces, type ClesAcces } from '@/porte/acces'

const reglages = { ACCESS_EQUIPE: 'acgym', ACCESS_AUDIENCE: 'empreinte-de-l-application' }

let cles: ClesAcces
let signer: (changements?: {
  emetteur?: string
  audience?: string
  expire?: string
}) => Promise<string>
let signerAvecUneAutreCle: typeof signer

beforeAll(async () => {
  const faireSignataire = (cle: CryptoKey): typeof signer =>
    function (changements = {}) {
      return new SignJWT({ email: 'equipe@exemple.re' })
        .setProtectedHeader({ alg: 'RS256', kid: 'cle-1' })
        .setIssuedAt()
        .setIssuer(changements.emetteur ?? 'https://acgym.cloudflareaccess.com')
        .setAudience(changements.audience ?? reglages.ACCESS_AUDIENCE)
        .setExpirationTime(changements.expire ?? '1h')
        .sign(cle)
    }

  const officielle = await generateKeyPair('RS256', { extractable: true })
  const autre = await generateKeyPair('RS256', { extractable: true })
  cles = createLocalJWKSet({
    keys: [{ ...(await exportJWK(officielle.publicKey)), kid: 'cle-1', alg: 'RS256' }],
  })
  signer = faireSignataire(officielle.privateKey)
  signerAvecUneAutreCle = faireSignataire(autre.privateKey)
})

const demande = (jeton?: string, adresse = 'https://acgym.re/admin') =>
  new Request(adresse, jeton ? { headers: { 'Cf-Access-Jwt-Assertion': jeton } } : {})

describe('Cloudflare Access', () => {
  test('un jeton valide ouvre l’admin', async () => {
    expect(await verifierAcces(demande(await signer()), reglages, cles)).toBe('ok')
  })

  test('sans jeton, l’admin reste fermé', async () => {
    expect(await verifierAcces(demande(), reglages, cles)).toBe('refuse')
  })

  test('un jeton expiré est refusé', async () => {
    const jeton = await signer({ expire: '-10m' })
    expect(await verifierAcces(demande(jeton), reglages, cles)).toBe('refuse')
  })

  test('un jeton émis pour une autre application est refusé', async () => {
    const jeton = await signer({ audience: 'autre-application' })
    expect(await verifierAcces(demande(jeton), reglages, cles)).toBe('refuse')
  })

  test('un jeton émis par une autre équipe est refusé', async () => {
    const jeton = await signer({ emetteur: 'https://pirate.cloudflareaccess.com' })
    expect(await verifierAcces(demande(jeton), reglages, cles)).toBe('refuse')
  })

  test('un jeton signé par une autre clé est refusé', async () => {
    const jeton = await signerAvecUneAutreCle()
    expect(await verifierAcces(demande(jeton), reglages, cles)).toBe('refuse')
  })

  test('un jeton illisible est refusé', async () => {
    expect(await verifierAcces(demande('pas-un-jeton'), reglages, cles)).toBe('refuse')
  })

  test.each([{}, { ACCESS_EQUIPE: 'acgym' }, { ACCESS_AUDIENCE: 'x' }])(
    'réglages incomplets %o : signalé, jamais ouvert',
    async (incomplets) => {
      expect(await verifierAcces(demande(await signer()), incomplets, cles)).toBe('non-configure')
    },
  )

  test('sur l’ordinateur du développeur, Access n’existe pas : l’admin s’ouvre', async () => {
    expect(await verifierAcces(demande(undefined, 'http://localhost:8787/admin'), {}, cles)).toBe(
      'ok',
    )
  })

  test('un nom qui ressemble à localhost ne suffit pas', async () => {
    for (const adresse of ['https://localhost.pirate.re/admin', 'https://mon-localhost/admin']) {
      expect(await verifierAcces(demande(undefined, adresse), reglages, cles)).toBe('refuse')
    }
  })
})
