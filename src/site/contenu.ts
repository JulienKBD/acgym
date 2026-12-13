import { headers } from 'next/headers'
import { getPayload } from 'payload'
import { cache } from 'react'
import config from '../payload.config'
import { ouvrirLecture } from './lecture'

/** Le contenu de la page en cours. Le gabarit et la page partagent la même lecture. */
export const contenuDuSite = cache(async () =>
  ouvrirLecture(await getPayload({ config }), await headers()),
)
