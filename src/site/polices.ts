import { Anton, Inter } from 'next/font/google'

// Téléchargées pendant la construction, puis servies par notre domaine : rien ne part chez Google.
export const anton = Anton({
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
  variable: '--police-titre',
})

export const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--police-texte' })
