import type { ReactNode } from 'react'
import { RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import type { Article, Photo as PhotoDuClub } from '../../payload-types'
import { estAffichable, Photo } from './Photo'

type Lien = {
  linkType?: 'custom' | 'internal' | null
  url?: string | null
  doc?: { value?: unknown } | null
}

/** Un site en https, un email, un téléphone ou une page d'ici. Rien d'autre ne devient un lien. */
const ADRESSE_SURE = /^(?:https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i

function adresseDuLien({ linkType, url, doc }: Lien): string | undefined {
  if (linkType !== 'internal') return url && ADRESSE_SURE.test(url) ? url : undefined
  // Un article supprimé, ou encore en brouillon, n'arrive ici que sous la forme d'un numéro.
  const article = doc?.value as Partial<Article> | number | undefined
  return typeof article === 'object' && article?.slug ? `/conseils/${article.slug}` : undefined
}

const conversions: JSXConvertersFunction = ({ defaultConverters }) => {
  const lien = (fields: Lien, contenu: ReactNode) => {
    const href = adresseDuLien(fields)
    return href ? <a href={href}>{contenu}</a> : <>{contenu}</>
  }
  return {
    ...defaultConverters,
    link: ({ node, nodesToJSX }) => lien(node.fields as Lien, nodesToJSX({ nodes: node.children })),
    autolink: ({ node, nodesToJSX }) =>
      lien(node.fields as Lien, nodesToJSX({ nodes: node.children })),
    paragraph: ({ node, nodesToJSX }) =>
      node.children.length > 0 ? <p>{nodesToJSX({ nodes: node.children })}</p> : null,
    heading: ({ node, nodesToJSX }) => {
      const Titre = node.tag === 'h3' ? 'h3' : 'h2'
      return <Titre>{nodesToJSX({ nodes: node.children })}</Titre>
    },
    list: ({ node, nodesToJSX }) => {
      const Liste = node.tag === 'ol' ? 'ol' : 'ul'
      return <Liste>{nodesToJSX({ nodes: node.children })}</Liste>
    },
    listitem: ({ node, nodesToJSX }) => <li>{nodesToJSX({ nodes: node.children })}</li>,
    quote: ({ node, nodesToJSX }) => (
      <blockquote>{nodesToJSX({ nodes: node.children })}</blockquote>
    ),
    upload: ({ node }) => {
      const photo = node.value as unknown as PhotoDuClub | number
      return estAffichable(photo) ? (
        <div className="photo-club rounded-carte">
          <Photo photo={photo} tailles="(min-width: 768px) 42rem, 100vw" />
        </div>
      ) : null
    },
  }
}

/** Le texte d'un article, sans aucun style en ligne : la CSP des pages publiques les refuse. */
export const TexteArticle = ({ contenu }: { contenu: Article['contenu'] }) => (
  <RichText data={contenu as never} converters={conversions} disableContainer />
)
