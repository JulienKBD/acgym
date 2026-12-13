import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import type { Photo as PhotoDuClub } from '@/payload-types'
import { Photo } from '@/site/composants/Photo'

const photo = (valeurs: Partial<PhotoDuClub> = {}): PhotoDuClub => ({
  id: 1,
  alt: 'Espace musculation',
  cadrage: 'centre',
  version: '0123456789ab',
  filename: 'salle.jpg',
  width: 1600,
  height: 900,
  createdAt: '',
  updatedAt: '',
  ...valeurs,
})

const rendre = (valeurs: Partial<PhotoDuClub> = {}, options: object = {}) =>
  renderToStaticMarkup(<Photo photo={photo(valeurs)} tailles="100vw" {...options} />)

/** Les largeurs proposées au navigateur pour un format. */
const largeurs = (html: string, format: 'avif' | 'webp') => {
  const liste = new RegExp(`<source type="image/${format}" srcSet="([^"]+)"`).exec(html)?.[1] ?? ''
  return [...liste.matchAll(/(\d+)w/g)].map(([, largeur]) => Number(largeur))
}

describe('photo', () => {
  test('propose de l’AVIF, puis du WebP, aux largeurs que le site sait fabriquer', () => {
    const html = rendre()
    expect(html.indexOf('image/avif')).toBeLessThan(html.indexOf('image/webp'))
    expect(html).toContain('/images/640/0123456789ab/salle.jpg.avif 640w')
    expect(largeurs(html, 'avif')).toEqual([320, 480, 640, 828, 1080])
    expect(largeurs(html, 'webp')).toEqual([320, 480, 640, 828, 1080, 1440])
  })

  test('n’agrandit jamais une petite photo', () => {
    expect(largeurs(rendre({ width: 891, height: 1020 }), 'webp')).toEqual([320, 480, 640, 828])
    expect(largeurs(rendre({ width: 200, height: 100 }), 'webp')).toEqual([320])
  })

  test('réserve sa place dans la page et décrit ce qu’on voit', () => {
    const html = rendre({ width: 891, height: 1020 })
    expect(html).toContain('width="891" height="1020"')
    expect(html).toContain('alt="Espace musculation"')
  })

  test('une photo de décor est ignorée par les lecteurs d’écran', () => {
    expect(rendre({}, { decor: true })).toContain('alt=""')
  })

  test('attend d’être visible pour se charger, sauf si elle est prioritaire', () => {
    expect(rendre()).toContain('loading="lazy"')
    const prioritaire = rendre({}, { prioritaire: true })
    expect(prioritaire).not.toContain('loading=')
    expect(prioritaire).toContain('fetchPriority="high"')
  })

  test.each([
    ['centre', 'object-center'],
    ['haut', 'object-top'],
    ['gauche', 'object-left'],
  ] as const)('cadrage « %s »', (cadrage, classe) => {
    expect(rendre({ cadrage })).toContain(classe)
  })

  test.each([null, undefined, 12, photo({ version: null }), photo({ filename: null })])(
    'sans photo exploitable, rien ne s’affiche',
    (valeur) => {
      expect(renderToStaticMarkup(<Photo photo={valeur} tailles="100vw" />)).toBe('')
    },
  )
})
