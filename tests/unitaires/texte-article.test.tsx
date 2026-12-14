import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import type { Article } from '@/payload-types'
import { TexteArticle } from '@/site/composants/TexteArticle'

const texte = (text: string, format = 0) => ({ type: 'text', text, format, version: 1 })
const bloc = (type: string, children: object[], reste: object = {}) => ({
  type,
  version: 1,
  children,
  ...reste,
})
const lien = (fields: object) => bloc('link', [texte('ici')], { fields })
const rendre = (...children: object[]) =>
  renderToStaticMarkup(
    <TexteArticle contenu={{ root: bloc('root', children) } as unknown as Article['contenu']} />,
  )

test('titres, listes, citations et gras', () => {
  const html = rendre(
    bloc('heading', [texte('Bien dormir')], { tag: 'h2' }),
    bloc('paragraph', [texte('Huit heures', 1)]),
    bloc('list', [bloc('listitem', [texte('Calme')], { value: 1 })], {
      tag: 'ul',
      listType: 'bullet',
    }),
    bloc('quote', [texte('Dors.')]),
  )
  expect(html).toContain('<h2>Bien dormir</h2>')
  expect(html).toContain('<strong>Huit heures</strong>')
  expect(html).toMatch(/<li[^>]*>Calme<\/li>/)
  expect(html).toContain('<blockquote>Dors.</blockquote>')
  // La CSP des pages publiques refuse les styles en ligne.
  expect(html).not.toContain('style=')
})

test('un lien vers un autre article mène à sa page', () => {
  const html = rendre(
    lien({
      linkType: 'internal',
      doc: { relationTo: 'articles', value: { id: 2, slug: 'manger' } },
    }),
  )
  expect(html).toContain('<a href="/conseils/manger">ici</a>')
})

test('un lien vers un article encore en brouillon redevient du texte', () => {
  expect(rendre(lien({ linkType: 'internal', doc: { relationTo: 'articles', value: 2 } }))).toBe(
    'ici',
  )
})

test.each([
  ['https://exemple.re', true],
  ['mailto:contact@exemple.re', true],
  ['tel:+262692123456', true],
  ['/essai', true],
  ['javascript:alert(1)', false],
  ['data:text/html,x', false],
  ['//exemple.re', false],
])('lien écrit à la main : %s', (url, garde) => {
  expect(rendre(lien({ linkType: 'custom', url })).includes('<a ')).toBe(garde)
})

test('une photo dans le texte passe par les images du site', () => {
  const photo = {
    id: 1,
    alt: 'Barre',
    cadrage: 'centre',
    version: '0123456789ab',
    filename: 'a.jpg',
    width: 900,
    height: 600,
  }
  const html = rendre({
    type: 'upload',
    version: 3,
    relationTo: 'medias',
    value: photo,
    fields: {},
  })
  expect(html).toContain('/images/640/0123456789ab/a.jpg.webp')
  expect(html).toContain('alt="Barre"')
})
