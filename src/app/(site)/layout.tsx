import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { anton, inter } from '../../site/polices'
import '../../site/styles.css'

export const metadata: Metadata = {
  title: "Salle de sport à L'Étang-Salé — AC GYM",
  description:
    "Musculation, cardio et cross-training à L'Étang-Salé, à La Réunion. Ouvert 7j/7, de 4h à minuit.",
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/icone.svg', type: 'image/svg+xml' },
    ],
    apple: '/icone-apple.png',
  },
}

export default function Gabarit({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" className={`${anton.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  )
}
