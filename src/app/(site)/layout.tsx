import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { preparerOuverture } from '../../lib/ouverture'
import { promoDuJour } from '../../lib/promo'
import { jourReunion } from '../../lib/temps'
import manifeste from '../../navigateur/manifeste.json'
import { AUDIENCE } from '../../porte/entetes'
import { BarreMobile } from '../../site/composants/BarreMobile'
import { EnTete } from '../../site/composants/EnTete'
import { NoteApercu } from '../../site/composants/NoteApercu'
import { PiedDePage } from '../../site/composants/PiedDePage'
import { Promo } from '../../site/composants/Promo'
import { contenuDuSite } from '../../site/contenu'
import { anton, inter } from '../../site/polices'
import { photoDePartage } from '../../site/referencement'
import '../../site/styles.css'

// Rendues à la demande, puis gardées par le cache de Cloudflare (docs/architecture.md, décision 1).
export const dynamic = 'force-dynamic'

export const viewport: Viewport = {
  themeColor: '#0a0a0b',
  colorScheme: 'dark',
  viewportFit: 'cover',
}

export async function generateMetadata(): Promise<Metadata> {
  const site = await contenuDuSite()
  const [{ titre, description, image }, { photo }] = await Promise.all([site.seo(), site.accueil()])
  const partage = photoDePartage(image, photo)
  return {
    metadataBase: new URL(process.env.URL_SITE || 'http://localhost:3000'),
    // « ./ » : chaque page annonce sa propre adresse.
    alternates: { canonical: './' },
    openGraph: {
      type: 'website',
      locale: 'fr_FR',
      siteName: 'AC GYM',
      url: './',
      images: partage && [partage],
    },
    twitter: { card: 'summary_large_image' },
    title: titre ?? 'Salle de sport à L’Étang-Salé — AC GYM',
    description,
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: '48x48' },
        { url: '/icone.svg', type: 'image/svg+xml' },
      ],
      apple: '/icone-apple.png',
    },
  }
}

export default async function Gabarit({ children }: { children: ReactNode }) {
  const site = await contenuDuSite()
  const [club, fermetures, promo, pages] = await Promise.all([
    site.club(),
    site.fermetures(),
    site.promo(),
    site.pagesDuMenu(),
  ])
  const audience = process.env.ANALYTICS_JETON
  const ouverture = preparerOuverture(club.horaires ?? [], fermetures)

  return (
    <html lang="fr" className={`${anton.variable} ${inter.variable}`}>
      <body data-ouverture={JSON.stringify(ouverture)}>
        <a href="#contenu" className="evitement">
          Aller au contenu
        </a>
        <NoteApercu apercu={site.apercu} />
        <Promo promo={promoDuJour(promo, jourReunion(new Date()))} />
        <EnTete pages={pages} />
        <main id="contenu">{children}</main>
        <PiedDePage club={club} pages={pages} />
        <BarreMobile club={club} />
        <script type="module" src={manifeste.site} defer />
        {audience && !site.apercu && (
          <script defer src={AUDIENCE} data-cf-beacon={JSON.stringify({ token: audience })} />
        )}
      </body>
    </html>
  )
}
