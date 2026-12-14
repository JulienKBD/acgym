import {
  APIError,
  ValidationError,
  type Access,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionBeforeOperationHook,
  type CollectionConfig,
  type PayloadRequest,
} from 'payload'
import { administrateur, champAdministrateur, masqueSauf } from '../acces'

/** Chacun gère son propre compte, l'administrateur les gère tous. */
const soiMeme: Access = (args) =>
  administrateur(args) || (args.req.user ? { id: { equals: args.req.user.id } } : false)

async function compter(req: PayloadRequest, autreQue?: number | string) {
  const { totalDocs } = await req.payload.count({
    collection: 'utilisateurs',
    where: autreQue ? { role: { equals: 'admin' }, id: { not_equals: autreQue } } : {},
    req,
  })
  return totalDocs
}

async function exigerUnAutreAdmin(req: PayloadRequest, id: number | string) {
  if (await compter(req, id)) return
  throw new APIError('Il doit rester au moins un administrateur.', 400, undefined, true)
}

const LONGUEUR_MINIMALE = 12

/** Création, changement ou réinitialisation : Payload, lui, se contente de 3 caractères. */
const exigerUnMotDePasseLong: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  const { password } = (args as { data?: { password?: string } }).data ?? {}
  if (operation === 'login' || !password || password.length >= LONGUEUR_MINIMALE) return
  const message = `Choisis au moins ${LONGUEUR_MINIMALE} caractères. Une petite phrase convient très bien.`
  throw new ValidationError({ errors: [{ path: 'password', message }] }, req.t)
}

const premierCompteAdmin: CollectionBeforeChangeHook = async ({ data, operation, req }) =>
  operation === 'create' && (await compter(req)) === 0 ? { ...data, role: 'admin' } : data

const garderUnAdmin: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation === 'update' && originalDoc?.role === 'admin' && data.role !== 'admin') {
    await exigerUnAutreAdmin(req, originalDoc.id)
  }
  return data
}

const refuserDeSupprimerLeDernier: CollectionBeforeDeleteHook = ({ id, req }) =>
  exigerUnAutreAdmin(req, id)

export const Utilisateurs: CollectionConfig = {
  slug: 'utilisateurs',
  labels: { singular: 'Compte', plural: 'Comptes de l’équipe' },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'role', 'updatedAt'],
    group: 'Réglages',
    hidden: masqueSauf('admin'),
    description:
      'Pour ajouter une personne : crée son compte ici, puis ajoute son adresse dans Cloudflare Access.',
  },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    tokenExpiration: 2 * 60 * 60,
    // La session reste dans un cookie que les scripts ne peuvent pas lire.
    removeTokenFromResponses: true,
    forgotPassword: {
      generateEmailSubject: () => 'Choisis un nouveau mot de passe',
      // Sans adresse de site déclarée, Payload enverrait un lien sans nom de domaine. Le nom reçu est
      // sûr : Cloudflare ne route que nos domaines.
      generateEmailHTML: ({ req, token } = {}) => {
        const lien = new URL(`/admin/reset/${token}`, req?.url)
        lien.host = req?.headers.get('Host') ?? lien.host
        return `<p>Quelqu’un, sans doute toi, a demandé un nouveau mot de passe pour le site d’AC GYM.</p>
<p><a href="${lien.href}">Choisir mon mot de passe</a></p>
<p>Ce lien marche pendant une heure. Si ce n’était pas toi, ne fais rien : ton mot de passe ne change pas.</p>`
      },
    },
    cookies: { sameSite: 'Lax', secure: process.env.NODE_ENV === 'production' },
  },
  access: {
    read: soiMeme,
    update: soiMeme,
    create: administrateur,
    delete: administrateur,
    unlock: administrateur,
  },
  hooks: {
    beforeOperation: [exigerUnMotDePasseLong],
    beforeChange: [premierCompteAdmin, garderUnAdmin],
    beforeDelete: [refuserDeSupprimerLeDernier],
  },
  fields: [
    {
      name: 'role',
      label: 'Rôle',
      type: 'select',
      required: true,
      defaultValue: 'accueil',
      options: [
        { value: 'accueil', label: 'Accueil : planning, avis, questions, articles, essais' },
        { value: 'gerant', label: 'Gérant : tout le contenu, y compris les prix et les promos' },
        { value: 'admin', label: 'Administrateur : tout, y compris les comptes' },
      ],
      access: { update: champAdministrateur },
    },
  ],
}
