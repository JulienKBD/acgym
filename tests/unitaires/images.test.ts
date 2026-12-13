import { describe, expect, test } from 'vitest'
import { adresseImage, LARGEURS, lireAdresse, nomPropre } from '@/images/adresses'

const photo = { filename: 'salle-ete.jpg', version: '3f2a9c1b7d4e' }

describe('adresse d’une image', () => {
  test('contient la largeur, la version du fichier et le format', () => {
    expect(adresseImage(photo, 828, 'avif')).toBe('/images/828/3f2a9c1b7d4e/salle-ete.jpg.avif')
  })

  test('se relit telle quelle, pour toutes les largeurs et les deux formats', () => {
    for (const largeur of LARGEURS) {
      for (const format of ['avif', 'webp'] as const) {
        const [, , l, version, fichier] = adresseImage(photo, largeur, format).split('/')
        const lue = lireAdresse({ largeur: l, version, fichier })
        // Cloudflare ne produit pas d'AVIF au-delà de 1 200 px.
        expect(lue).toEqual(
          format === 'avif' && largeur > 1080
            ? null
            : { largeur, version: photo.version, fichier: photo.filename, format },
        )
      }
    }
  })

  // Chaque transformation est comptée par Cloudflare : une adresse inventée ne doit rien déclencher.
  test.each([
    ['largeur libre', { largeur: '829' }],
    ['largeur collée à du texte', { largeur: '828px' }],
    ['largeur absente', { largeur: undefined }],
    ['version trop courte', { version: '3f2a' }],
    ['version en majuscules', { version: '3F2A9C1B7D4E' }],
    ['format inconnu', { fichier: 'salle-ete.jpg.png' }],
    ['original sans format', { fichier: 'salle-ete.jpg' }],
    ['type de fichier inconnu', { fichier: 'salle-ete.svg.webp' }],
    ['remontée de dossier', { fichier: '..%2Fsecret.jpg.webp' }],
    ['fichier caché', { fichier: '.env.jpg.webp' }],
  ])('refusée : %s', (_raison, changement) => {
    const bonne = { largeur: '828', version: photo.version, fichier: 'salle-ete.jpg.avif' }
    expect(lireAdresse(bonne)).not.toBeNull()
    expect(lireAdresse({ ...bonne, ...changement })).toBeNull()
  })
})

describe('nom de fichier', () => {
  test.each([
    ['Salle Été (1).JPG', 'salle-ete-1.jpg'],
    ['IMG_2043.jpeg', 'img-2043.jpeg'],
    ['  coach — œuvre & cœur.png', 'coach-oeuvre-coeur.png'],
    ['写真.webp', 'photo.webp'],
    ['../../etc/passwd.jpg', 'etc-passwd.jpg'],
    ['sans-extension', 'sans-extension'],
  ])('%s → %s', (avant, apres) => {
    expect(nomPropre(avant)).toBe(apres)
  })

  test('un nom interminable est raccourci', () => {
    expect(nomPropre(`${'a'.repeat(300)}.jpg`)).toHaveLength(84)
  })
})
