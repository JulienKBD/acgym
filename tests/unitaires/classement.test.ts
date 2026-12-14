import { describe, expect, test } from 'vitest'
import { classer } from '@/porte/classement'

const genre = (chemin: string) => classer(new URL(chemin, 'https://acgym.re'))

describe('classement des adresses', () => {
  test.each([
    ['/', 'page'],
    ['/formules', 'page'],
    ['/conseils/bien-debuter', 'page'],
    ['/sitemap.xml', 'page'],
    ['/administration', 'page'],
    ['/apiculture', 'page'],
    ['/admin', 'admin'],
    ['/admin/', 'admin'],
    ['/admin/collections/medias/12', 'admin'],
    ['/api', 'admin'],
    ['/api/medias', 'admin'],
    ['/api/demandes-essai', 'admin'],
    ['/actions/essai', 'action'],
    ['/images/828/3f2a9c1b7d4e/photo.jpg.avif', 'image'],
    ['/videos/3f2a9c1b7d4e/visite.mp4', 'video'],
  ])('%s → %s', (chemin, attendu) => {
    expect(genre(chemin)).toBe(attendu)
  })

  test.each([
    '/interne/taches/nettoyage',
    '/api/graphql',
    '/api/graphql-playground',
    '/_next/image?url=https://exemple.re/a.jpg',
    '/cdn-cgi/image/width=10/photo.jpg',
  ])('%s n’est jamais accessible de l’extérieur', (chemin) => {
    expect(genre(chemin)).toBe('interdit')
  })

  // Sans cette règle, une adresse d'admin déguisée passerait pour une page publique :
  // sans contrôle d'accès, et gardée en cache pour tout le monde.
  test.each([
    '/%61dmin',
    '/admin%2Fcollections',
    '//admin',
    '/formules//admin',
    '/%5Cadmin',
    '/%2561dmin',
    '/ap%69/utilisateurs',
    '/%00admin',
    '/images/%2e%2e%2fadmin',
  ])('une adresse déguisée est refusée : %s', (chemin) => {
    expect(classer(new URL(`https://acgym.re${chemin}`))).toBe('interdit')
  })

  test('un nom de photo avec espace ou accent reste accepté', () => {
    expect(genre('/api/medias/file/salle été.jpg')).toBe('admin')
    expect(genre('/images/828/3f2a9c1b7d4e/salle%20(1).jpg.avif')).toBe('image')
  })
})
