'use client'
import { useRowLabel } from '@payloadcms/ui'

type Ligne = {
  nom?: string
  titre?: string
  texte?: string
  valeur?: string
  libelle?: string
  jours?: string[]
}

/** Dans une liste repliée, « Cardio » aide plus que « Zone 01 ». */
export function NomDeLigne() {
  const { data, rowNumber } = useRowLabel<Ligne>()
  const { nom, titre, texte, valeur, libelle, jours } = data ?? {}
  const chiffre = valeur && [valeur, libelle].filter(Boolean).join(' ')
  return (
    <>{nom || titre || texte || chiffre || jours?.join(', ') || `Ligne ${(rowNumber ?? 0) + 1}`}</>
  )
}
